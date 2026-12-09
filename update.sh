#!/bin/bash
# photopainter nightly auto-update — run as root at 02:00 by
# /etc/cron.d/photopainter-update (installed by install.sh).
#
#   1. fetch GitHub `main` into the clone at /opt/photopainter-src
#   2. nothing new -> exit
#   3. otherwise, holding the refresh lock (no panel refresh mid-update),
#      check out the new commit and re-run install.sh (idempotent)
#   4. health check: modules import, config loads, web UI answers HTTP 200
#   5. health check KO -> roll back to the previous commit and reinstall
#
# Outcome is written to /var/log/photopainter/update.log and to the events
# log shown in the web UI (auto_update / auto_update_rolled_back / …).
#
# The whole body sits in main(): bash reads a script while running it, and
# install.sh replaces this very file during an update.
set -uo pipefail

SRC_DIR=/opt/photopainter-src
APP_DIR=/opt/photopainter
LOCK_PATH=/var/lib/photopainter/refresh.lock
BRANCH=main

log() { echo "$(date -Is) $*"; }

event() {
    # event LEVEL message key=value…  (best effort, never fails the update)
    (cd "$APP_DIR" && sudo -u "$USER_NAME" python3 -c '
import sys
from photopainter.events_log import log_event
log_event(sys.argv[1], sys.argv[2], **dict(a.split("=", 1) for a in sys.argv[3:]))
' "$@") || true
}

health_check() {
    sleep 5
    (cd "$APP_DIR" && sudo -u "$USER_NAME" python3 -c '
import photopainter.__main__, photopainter.web.app
from photopainter.config import load_config
load_config()
') || return 1
    systemctl is-active --quiet photopainter-web.service || return 1
    curl -fsS -o /dev/null --max-time 20 http://localhost/ || return 1
}

reinstall() {
    (cd "$SRC_DIR" && SUDO_USER="$USER_NAME" bash ./install.sh)
}

main() {
    if [[ $EUID -ne 0 ]]; then
        echo "update.sh must run as root" >&2
        exit 1
    fi
    USER_NAME="$(stat -c %U "$APP_DIR")"
    cd "$SRC_DIR" || { log "no git clone at $SRC_DIR, re-run install.sh"; exit 1; }

    if ! git fetch --depth 1 --quiet origin "$BRANCH"; then
        log "fetch failed (offline?), will retry tomorrow"
        event WARNING auto_update_fetch_failed
        exit 0
    fi
    OLD="$(git rev-parse HEAD)"
    NEW="$(git rev-parse FETCH_HEAD)"
    if [[ "$OLD" == "$NEW" ]]; then
        log "up to date (${OLD:0:7})"
        exit 0
    fi
    log "update ${OLD:0:7} -> ${NEW:0:7}"

    # Wait for an in-flight refresh, then keep the lock so cron / UI refreshes
    # skip while the code is being replaced.
    exec 9>"$LOCK_PATH"
    if ! flock -w 600 9; then
        log "refresh lock busy for 10 min, will retry tomorrow"
        exit 0
    fi

    git reset --hard --quiet "$NEW"
    if reinstall && health_check; then
        log "update OK (${NEW:0:7})"
        event INFO auto_update "from=${OLD:0:7}" "to=${NEW:0:7}"
        exit 0
    fi

    log "update ${NEW:0:7} failed health check, rolling back to ${OLD:0:7}"
    git reset --hard --quiet "$OLD"
    if reinstall && health_check; then
        log "rollback OK (${OLD:0:7})"
        event ERROR auto_update_rolled_back "from=${OLD:0:7}" "to=${NEW:0:7}"
    else
        log "ROLLBACK FAILED, manual intervention needed"
        event ERROR auto_update_rollback_failed "from=${OLD:0:7}" "to=${NEW:0:7}"
    fi
    exit 1
}

main "$@"
