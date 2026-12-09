#!/bin/bash
# photopainter updater — installed root-owned as /usr/local/sbin/photopainter-update.
#
#   photopainter-update            nightly run (cron 02:00): check, then update
#                                  only if `updates.auto` is on in config.yaml
#   photopainter-update --check    check only (web UI "Check for updates")
#   photopainter-update --manual   check + update now, whatever updates.auto says
#                                  (web UI "Update now"); also leaves a pinned
#                                  archived version and returns to main
#   photopainter-update --install release-YYYY-MM-DD-vX.Y.Z
#                                  roll back to an archived release branch and
#                                  pin it: nightly runs then only check, until
#                                  --manual brings the frame back to main
#
# An update = fetch GitHub `main` into /opt/photopainter-src, then, holding
# the refresh lock (no panel refresh mid-update), check out the new commit,
# re-run install.sh and health-check (modules import, config loads, web UI
# answers HTTP 200). A failed health check rolls back to the previous commit.
#
# State for the web UI: /var/lib/photopainter/update_status.json
# Log: /var/log/photopainter/update.log (cron) + events log (auto_update…).
#
# The whole body sits in main(): bash reads a script while running it, and
# install.sh replaces this very file during an update.
set -uo pipefail

SRC_DIR=/opt/photopainter-src
APP_DIR=/opt/photopainter
LOCK_PATH=/var/lib/photopainter/refresh.lock
STATUS_PATH=/var/lib/photopainter/update_status.json
BRANCH=main

log() { echo "$(date -Is) $*"; }

as_user_py() {
    # Run a python snippet as the frame's user, from the installed code.
    (cd "$APP_DIR" && sudo -u "$USER_NAME" python3 -c "$@")
}

event() {
    # event LEVEL message key=value…  (best effort, never fails the update)
    as_user_py '
import sys
from photopainter.events_log import log_event
log_event(sys.argv[1], sys.argv[2], **dict(a.split("=", 1) for a in sys.argv[3:]))
' "$@" || true
}

version_at() {
    # __version__ of the photopainter package at a given commit.
    git -C "$SRC_DIR" show "$1:photopainter/__init__.py" 2>/dev/null \
        | sed -n 's/^__version__ *= *"\(.*\)"/\1/p'
}

write_status() {
    # write_status key=value…  — merged into the JSON status file.
    python3 - "$STATUS_PATH" "$@" <<'PY' || true
import json, sys
from datetime import datetime, timezone
path, pairs = sys.argv[1], sys.argv[2:]
try:
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
except (OSError, ValueError):
    data = {}
for pair in pairs:
    key, _, val = pair.partition("=")
    data[key] = {"true": True, "false": False}.get(val, val)
data["updated_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
tmp = path + ".tmp"
with open(tmp, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)
import os
os.chmod(tmp, 0o644)
os.replace(tmp, path)
PY
}

health_check() {
    sleep 5
    as_user_py '
import photopainter.__main__, photopainter.web.app
from photopainter.config import load_config
load_config()
' || return 1
    systemctl is-active --quiet photopainter-web.service || return 1
    curl -fsS -o /dev/null --max-time 20 http://localhost/ || return 1
}

reinstall() {
    (cd "$SRC_DIR" && SUDO_USER="$USER_NAME" bash ./install.sh) || return 1
    # Older install.sh versions only `start` the web service: restart it here
    # so the health check always exercises the code just installed.
    systemctl daemon-reload
    systemctl restart photopainter-web.service
}

pinned_ref() {
    python3 -c 'import json,sys
try: print(json.load(open(sys.argv[1])).get("pinned") or "")
except Exception: print("")' "$STATUS_PATH"
}

install_archived() {
    # Roll back to (and pin) an archived release branch.
    local ref="$1"
    if [[ ! "$ref" =~ ^release-[0-9]{4}-[0-9]{2}-[0-9]{2}-v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
        log "invalid ref: $ref"
        exit 2
    fi
    write_status state=checking message=
    if ! git fetch --depth 1 --quiet origin "refs/heads/$ref"; then
        log "fetch $ref failed"
        write_status state=idle message=fetch_failed
        exit 1
    fi
    OLD="$(git rev-parse HEAD)"
    NEW="$(git rev-parse FETCH_HEAD)"
    apply_commit "install-$ref" "pinned=$ref" available=true
}

apply_commit() {
    # apply_commit TRIGGER extra_status_pairs…  — switch to $NEW (lock, reinstall,
    # health check, rollback to $OLD on failure). Exits.
    local trigger="$1"; shift
    exec 9>"$LOCK_PATH"
    if ! flock -w 600 9; then
        log "refresh lock busy for 10 min, giving up"
        write_status state=idle message=lock_busy
        exit 0
    fi
    write_status state=updating message=
    git reset --hard --quiet "$NEW"
    if reinstall && health_check; then
        log "switched to ${NEW:0:7} ($trigger)"
        # available=false first: --install passes available=true after it
        # (a pinned older version still has a newer one on main).
        write_status state=idle message=updated available=false \
            current_commit="${NEW:0:7}" current_version="$(version_at "$NEW")" "$@"
        event INFO auto_update "from=${OLD:0:7}" "to=${NEW:0:7}" "trigger=$trigger"
        exit 0
    fi
    log "${NEW:0:7} failed health check, rolling back to ${OLD:0:7}"
    git reset --hard --quiet "$OLD"
    if reinstall && health_check; then
        log "rollback OK (${OLD:0:7})"
        write_status state=idle message=rolled_back
        event ERROR auto_update_rolled_back "from=${OLD:0:7}" "to=${NEW:0:7}"
    else
        log "ROLLBACK FAILED, manual intervention needed"
        write_status state=error message=rollback_failed
        event ERROR auto_update_rollback_failed "from=${OLD:0:7}" "to=${NEW:0:7}"
    fi
    exit 1
}

main() {
    local mode="${1:-nightly}"
    case "$mode" in
        nightly|--check|--manual|--install) ;;
        *) echo "usage: $0 [--check|--manual|--install release-YYYY-MM-DD-vX.Y.Z]" >&2; exit 2 ;;
    esac
    if [[ $EUID -ne 0 ]]; then
        echo "must run as root" >&2
        exit 1
    fi
    USER_NAME="$(stat -c %U "$APP_DIR")"
    if [[ ! -d "$SRC_DIR/.git" ]]; then
        log "no git clone at $SRC_DIR, re-run install.sh"
        write_status state=error message=no_source_clone
        exit 1
    fi
    cd "$SRC_DIR"

    if [[ "$mode" == --install ]]; then
        install_archived "${2:-}"
    fi

    write_status state=checking message=
    if ! git fetch --depth 1 --quiet origin "$BRANCH"; then
        log "fetch failed (offline?)"
        write_status state=idle message=fetch_failed
        [[ "$mode" == nightly ]] && event WARNING auto_update_fetch_failed
        exit 0
    fi
    OLD="$(git rev-parse HEAD)"
    NEW="$(git rev-parse FETCH_HEAD)"
    available=false
    [[ "$OLD" != "$NEW" ]] && available=true
    write_status state=idle message= available="$available" \
        current_commit="${OLD:0:7}" current_version="$(version_at "$OLD")" \
        latest_commit="${NEW:0:7}" latest_version="$(version_at "$NEW")" \
        latest_subject="$(git log -1 --format=%s "$NEW")" \
        checked_at="$(date -Is)"

    PINNED="$(pinned_ref)"
    if [[ "$available" == false ]]; then
        log "up to date (${OLD:0:7})"
        [[ "$mode" == --manual && -n "$PINNED" ]] && write_status pinned=
        exit 0
    fi
    if [[ "$mode" == --check ]]; then
        log "update available ${OLD:0:7} -> ${NEW:0:7} (check only)"
        exit 0
    fi
    if [[ "$mode" == nightly && -n "$PINNED" ]]; then
        log "update available, but frozen on $PINNED: not installing"
        exit 0
    fi
    if [[ "$mode" == nightly ]]; then
        auto="$(as_user_py 'from photopainter.config import load_config; print(load_config().updates.auto)' 2>/dev/null)"
        if [[ "$auto" != "True" ]]; then
            log "update available ${OLD:0:7} -> ${NEW:0:7}, auto-update off: not installing"
            exit 0
        fi
    fi
    log "update ${OLD:0:7} -> ${NEW:0:7} ($mode)"
    apply_commit "${mode#--}" pinned=
}

main "$@"
