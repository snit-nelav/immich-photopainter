#!/usr/bin/env python3
"""photopainter-wifi — the only privileged Wi-Fi entry point of the web UI.

Installed root-owned by install.sh as /usr/local/sbin/photopainter-wifi; the
web service (unprivileged) may run it through sudo, nothing else of
NetworkManager (whose polkit rules ask for auth outside a desktop session).

    photopainter-wifi list [--rescan]   JSON: current link + networks in range
    photopainter-wifi connect           stdin JSON {"ssid", "password"?}
    photopainter-wifi forget            stdin JSON {"ssid"}

Secrets reach this helper on stdin (never in the web service's command
lines or logs). nmcli itself still gets the password as an argument for the
second it runs; on this single-user appliance only root and the frame's user
could see it, and the latter typed it.

`connect` is the delicate one: the frame may be switching away from the very
network the browser uses. It remembers the active connection first and, if
the new one fails (wrong password, out of range, no DHCP…), deletes the
half-created profile, restores a changed password and brings the previous
network back, so a typo can't leave the frame offline. Its progress goes to
/var/lib/photopainter/wifi_status.json, which the UI polls.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone

IFACE = "wlan0"
STATUS_PATH = "/var/lib/photopainter/wifi_status.json"
EVENTS_PATH = "/var/log/photopainter/events.log"
WAIT_S = 45  # nmcli --wait for one activation


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def nmcli(*args: str, timeout: int = WAIT_S + 15) -> subprocess.CompletedProcess:
    return subprocess.run(["nmcli", *args], capture_output=True, text=True, timeout=timeout)


def split_terse(line: str) -> list[str]:
    """Split one `nmcli -t` line on unescaped ':' and unescape the fields."""
    out, cur, esc = [], [], False
    for ch in line:
        if esc:
            cur.append(ch)
            esc = False
        elif ch == "\\":
            esc = True
        elif ch == ":":
            out.append("".join(cur))
            cur = []
        else:
            cur.append(ch)
    out.append("".join(cur))
    return out


def level_from_dbm(dbm: int | None) -> int:
    """0 = no link, 1 = weak, 2 = fair, 3 = good (same scale as the UI)."""
    if dbm is None:
        return 0
    if dbm >= -60:
        return 3
    if dbm >= -70:
        return 2
    return 1


def level_from_percent(pct: int) -> int:
    # nmcli SIGNAL is a 0-100 quality; ~ -60 dBm ≈ 70 %, -70 dBm ≈ 50 %.
    return 3 if pct >= 70 else 2 if pct >= 50 else 1


def current_dbm() -> int | None:
    try:
        with open("/proc/net/wireless") as f:
            for line in f:
                parts = line.split()
                if parts and parts[0] == f"{IFACE}:":
                    return int(float(parts[3]))
    except (OSError, ValueError, IndexError):
        pass
    return None


def saved_wifi() -> list[dict]:
    """Saved Wi-Fi profiles: [{uuid, name, ssid, active}]."""
    r = nmcli("-t", "-f", "NAME,UUID,TYPE,ACTIVE", "connection", "show")
    out = []
    for line in r.stdout.splitlines():
        f = split_terse(line)
        if len(f) < 4 or f[2] != "802-11-wireless":
            continue
        s = nmcli("-t", "-g", "802-11-wireless.ssid", "connection", "show", f[1])
        out.append({"uuid": f[1], "name": f[0], "ssid": s.stdout.strip(), "active": f[3] == "yes"})
    return out


def active_wifi() -> dict | None:
    return next((c for c in saved_wifi() if c["active"]), None)


def ip_address() -> str | None:
    r = subprocess.run(["ip", "-4", "-o", "addr", "show", IFACE], capture_output=True, text=True)
    m = re.search(r"inet (\d+\.\d+\.\d+\.\d+)", r.stdout)
    return m.group(1) if m else None


def cmd_list(rescan: bool) -> dict:
    r = nmcli("-t", "-f", "IN-USE,SSID,SIGNAL,SECURITY", "device", "wifi", "list",
              "ifname", IFACE, "--rescan", "yes" if rescan else "auto", timeout=40)
    saved = saved_wifi()
    known = {c["ssid"] for c in saved}
    active = next((c for c in saved if c["active"]), None)
    nets: dict[str, dict] = {}
    for line in r.stdout.splitlines():
        f = split_terse(line)
        if len(f) < 4 or not f[1]:
            continue  # hidden networks have no SSID
        ssid, sec = f[1], f[3].strip()
        try:
            pct = int(f[2])
        except ValueError:
            pct = 0
        prev = nets.get(ssid)
        if prev and prev["signal"] >= pct:
            continue  # same SSID on several access points / bands: keep the best
        nets[ssid] = {
            "ssid": ssid,
            "signal": pct,
            "level": level_from_percent(pct),
            "secure": sec not in ("", "--"),
            "enterprise": "802.1X" in sec,
            "known": ssid in known,
            "active": bool(active and active["ssid"] == ssid),
        }
    dbm = current_dbm() if active else None
    current = None
    if active:
        current = {"ssid": active["ssid"], "signal_dbm": dbm, "level": level_from_dbm(dbm), "ip": ip_address()}
        nets.setdefault(active["ssid"], {"ssid": active["ssid"], "signal": 0, "level": current["level"],
                                         "secure": True, "enterprise": False, "known": True, "active": True})
        # One scale for the link in use: the live level (icon), not the scan's.
        if current["level"]:
            nets[active["ssid"]]["level"] = current["level"]
    networks = sorted(nets.values(), key=lambda n: (not n["active"], not n["known"], -n["signal"]))
    return {"current": current, "networks": networks,
            "saved": [{"ssid": c["ssid"], "active": c["active"]} for c in saved]}


def write_status(**data) -> None:
    data["ts"] = now_iso()
    tmp = STATUS_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f)
    os.chmod(tmp, 0o644)
    os.replace(tmp, STATUS_PATH)


def event(level: str, msg: str, **fields) -> None:
    line = json.dumps({"ts": now_iso(), "level": level, "msg": msg, **fields})
    try:
        new = not os.path.exists(EVENTS_PATH)
        with open(EVENTS_PATH, "a", encoding="utf-8") as f:
            f.write(line + "\n")
        if new:  # never leave a root-owned events.log (the app writes it too)
            st = os.stat(os.path.dirname(EVENTS_PATH))
            os.chown(EVENTS_PATH, st.st_uid, st.st_gid)
    except OSError:
        pass


def classify(text: str) -> str:
    t = text.lower()
    if "no network with ssid" in t or "not found" in t:
        return "not_found"
    if any(k in t for k in ("secrets were required", "password", "psk", "802-1x", "supplicant", "wrong", "(7)")):
        return "wrong_password"
    if "ip configuration" in t or "dhcp" in t:
        return "no_ip"
    if "timeout" in t or "timed out" in t:
        return "timeout"
    return "failed"


def read_stdin_json() -> dict:
    try:
        data = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        data = {}
    return data if isinstance(data, dict) else {}


def valid_ssid(ssid) -> bool:
    return isinstance(ssid, str) and 1 <= len(ssid.encode()) <= 32 and "\n" not in ssid


def cmd_connect(data: dict) -> int:
    ssid = data.get("ssid")
    password = data.get("password") or ""
    if not valid_ssid(ssid) or not isinstance(password, str) or len(password) > 64:
        write_status(state="failed", ssid=str(ssid)[:32], error="invalid")
        return 2
    write_status(state="connecting", ssid=ssid)

    before = {c["uuid"] for c in saved_wifi()}
    prev = active_wifi()
    saved = next((c for c in saved_wifi() if c["ssid"] == ssid), None)
    old_psk = None

    if saved and password:
        # Known network with a new password (it changed on the router).
        old_psk = nmcli("-s", "-g", "802-11-wireless-security.psk", "connection", "show", saved["uuid"]).stdout.strip()
        nmcli("connection", "modify", saved["uuid"], "802-11-wireless-security.psk", password)
    if saved:
        r = nmcli("--wait", str(WAIT_S), "connection", "up", saved["uuid"])
    else:
        args = ["--wait", str(WAIT_S), "device", "wifi", "connect", ssid, "ifname", IFACE]
        if password:
            args += ["password", password]
        r = nmcli(*args)

    act = active_wifi()
    if r.returncode == 0 and act and act["ssid"] == ssid:
        write_status(state="connected", ssid=ssid, ip=ip_address())
        event("INFO", "wifi_connected", ssid=ssid, previous=prev["ssid"] if prev else None,
              signal_dbm=current_dbm())
        return 0

    error = classify(r.stderr + r.stdout)
    # Undo: drop the profile nmcli just created, put a changed password back.
    for c in saved_wifi():
        if c["uuid"] not in before:
            nmcli("connection", "delete", c["uuid"])
    if saved and old_psk:
        nmcli("connection", "modify", saved["uuid"], "802-11-wireless-security.psk", old_psk)
    restored = None
    now_active = active_wifi()
    if prev and now_active and now_active["uuid"] == prev["uuid"]:
        # nmcli gave up before leaving the old network (e.g. SSID not found):
        # nothing to restore, and re-activating it would drop the link.
        restored = prev["ssid"]
    elif prev and prev["ssid"] != ssid:
        rr = nmcli("--wait", str(WAIT_S), "connection", "up", prev["uuid"])
        restored = prev["ssid"] if rr.returncode == 0 else None
        if rr.returncode != 0:
            # Let NetworkManager pick any saved network by itself.
            nmcli("device", "connect", IFACE)
    write_status(state="failed", ssid=ssid, error=error, restored=restored)
    event("WARNING", "wifi_connect_failed", ssid=ssid, error=error, restored=restored)
    return 1


def cmd_forget(data: dict) -> int:
    ssid = data.get("ssid")
    if not valid_ssid(ssid):
        print(json.dumps({"error": "invalid"}))
        return 2
    victims = [c for c in saved_wifi() if c["ssid"] == ssid]
    if any(c["active"] for c in victims):
        print(json.dumps({"error": "active"}))
        return 1
    for c in victims:
        nmcli("connection", "delete", c["uuid"])
    if victims:
        event("INFO", "wifi_forgotten", ssid=ssid)
    print(json.dumps({"status": "ok", "removed": len(victims)}))
    return 0


def main(argv: list[str]) -> int:
    if os.geteuid() != 0:
        print("must run as root (sudo)", file=sys.stderr)
        return 1
    cmd = argv[1] if len(argv) > 1 else ""
    if cmd == "list":
        print(json.dumps(cmd_list("--rescan" in argv[2:])))
        return 0
    if cmd == "connect":
        return cmd_connect(read_stdin_json())
    if cmd == "forget":
        return cmd_forget(read_stdin_json())
    print(__doc__, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main(sys.argv))
