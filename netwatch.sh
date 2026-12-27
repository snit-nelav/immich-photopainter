#!/usr/bin/env bash
# photopainter-netwatch — Wi-Fi watchdog, run by root cron every 5 min
# (installed by install.sh as /usr/local/sbin/photopainter-netwatch).
#
# A frame far from the router can stay "associated" to the Wi-Fi while
# nothing goes through any more (DNS fails for hours, Immich unreachable),
# and only a reboot brought it back. This script checks that the router
# answers and that DNS resolves; after 2 failed checks in a row (~10 min) it
# switches the Wi-Fi radio off and on again, at most once every 15 min.
# Every action lands in the History (events.log) with the signal level.
set -u

IFACE=wlan0
# Root-only state, reset at boot (a reboot also resets the Wi-Fi).
STATE=/run/photopainter-netwatch.state
EVENTS=/var/log/photopainter/events.log
CONFIG=/etc/photopainter/config.yaml
FAILS_BEFORE_ACTION=2        # consecutive failed checks (cron every 5 min)
MIN_SECONDS_BETWEEN_ACTIONS=900

[[ -d /sys/class/net/$IFACE ]] || exit 0
command -v nmcli >/dev/null || exit 0

now=$(date +%s)
fails=0; last_action=0
# Parsed, never sourced: this script runs as root.
if [[ -f $STATE ]]; then
    read -r fails last_action < "$STATE" || true
    [[ $fails =~ ^[0-9]+$ ]] || fails=0
    [[ $last_action =~ ^[0-9]+$ ]] || last_action=0
fi

signal_dbm() { awk -v i="$IFACE:" '$1==i {gsub(/\./,"",$4); print $4}' /proc/net/wireless; }

event() {  # level msg reason
    local sig; sig=$(signal_dbm)
    # Never leave a root-owned events.log behind (the app must keep writing it).
    [[ -f $EVENTS ]] || { touch "$EVENTS"; chown --reference="$(dirname "$EVENTS")" "$EVENTS"; }
    printf '{"ts": "%s", "level": "%s", "msg": "%s", "reason": "%s", "failed_checks": %d, "signal_dbm": %s}\n' \
        "$(date -u +%Y-%m-%dT%H:%M:%S+00:00)" "$1" "$2" "$3" "$fails" "${sig:-null}" >> "$EVENTS"
}

# The host to resolve: the Immich server when it is a name, else github.com
# (needed for the nightly update anyway).
host=$(sed -n 's#^[[:space:]]*base_url:[[:space:]]*["'\'']\{0,1\}https\{0,1\}://\([^/:"'\'']*\).*#\1#p' "$CONFIG" 2>/dev/null | head -1)
[[ -z $host || $host =~ ^[0-9.]+$ || $host == *.local ]] && host=github.com

reason=""
gw=$(ip -4 route show default dev "$IFACE" 2>/dev/null | awk '{print $3; exit}')
if [[ -z $gw ]]; then
    reason="no_route"
elif ! ping -c 2 -W 3 -q "$gw" >/dev/null 2>&1; then
    reason="router_unreachable"
elif ! getent ahosts "$host" >/dev/null 2>&1; then
    reason="dns_failed"
fi

if [[ -z $reason ]]; then
    (( fails > 0 )) && event INFO wifi_recovered ok
    fails=0
else
    fails=$((fails + 1))
    if (( fails >= FAILS_BEFORE_ACTION && now - last_action >= MIN_SECONDS_BETWEEN_ACTIONS )); then
        event WARNING wifi_reconnect "$reason"
        nmcli radio wifi off; sleep 5; nmcli radio wifi on
        last_action=$now
        # Power save must stay off after the radio restart (see install.sh).
        sleep 20
        command -v iw >/dev/null && iw dev "$IFACE" set power_save off 2>/dev/null
        [[ -x /usr/sbin/iwconfig ]] && /usr/sbin/iwconfig "$IFACE" power off 2>/dev/null
    fi
fi

printf '%d %d\n' "$fails" "$last_action" > "$STATE"
