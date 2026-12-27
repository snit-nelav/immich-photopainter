#!/usr/bin/env bash
# photopainter install script — Raspberry Pi OS Lite 64-bit (Bookworm / Trixie).
# Run on a freshly-imaged Pi:
#   git clone https://github.com/snit-nelav/immich-photopainter.git
#   cd immich-photopainter
#   sudo ./install.sh
#
# Idempotent: safe to re-run. Also re-run by /usr/local/sbin/photopainter-update
# (update.sh in this repo) when GitHub `main` has new commits (see step 12).
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
USER_NAME="${SUDO_USER:-$USER}"

if [[ $EUID -ne 0 ]]; then
    echo "This script must be run as root (sudo)." >&2
    exit 1
fi

# Run as root without sudo (systemd-run, a root shell…), SUDO_USER is empty
# and everything would be installed for root: files, web service, crontab.
if [[ "$USER_NAME" == "root" ]]; then
    echo "Run it with sudo from the frame's user (sudo ./install.sh), or set SUDO_USER=<user>." >&2
    exit 1
fi

echo "==> Installing photopainter as user '$USER_NAME' from $REPO_DIR"

# --- 0. SD sanity check (warning only) ---
if [[ -f /sys/block/mmcblk0/device/manfid ]]; then
    manfid="$(cat /sys/block/mmcblk0/device/manfid)"
    if [[ "$manfid" == "0x000000" ]]; then
        echo "WARNING: SD manfid is 0x000000 (likely counterfeit). Real IDs: 0x1b Samsung, 0x03 SanDisk, 0x27 Kingston, 0x28 Lexar."
        echo "Continuing, but ext4 corruption is likely."
        sleep 3
    fi
fi

# --- 1. SPI ---
raspi-config nonint do_spi 0 || true

# --- 2. APT deps ---
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y \
    python3-pil python3-numpy python3-pydantic python3-spidev \
    python3-gpiozero python3-yaml python3-requests python3-rpi-lgpio \
    python3-flask gunicorn python3-cairosvg \
    git logrotate cron curl
# HEIC (iPhone) photos: Pillow can't read them, image_processor converts them
# with libheif's heif-dec. Decoder only — skip the recommended encoders.
apt-get install -y --no-install-recommends libheif-examples libheif-plugin-libde265

# --- 3. Waveshare e-Paper lib + PWR_PIN patch ---
EPAPER_DIR=/opt/e-Paper
if [[ ! -d "$EPAPER_DIR" ]]; then
    # Clone into a temp dir and rename at the end: an interrupted clone (power
    # glitch, reboot) must not leave a half-populated $EPAPER_DIR that the
    # `-d` check above would then skip forever.
    EPAPER_TMP="${EPAPER_DIR}.partial"
    rm -rf "$EPAPER_TMP"
    git clone --depth 1 https://github.com/waveshareteam/e-Paper.git "$EPAPER_TMP"
    rm -rf "$EPAPER_TMP/Arduino" "$EPAPER_TMP/Arduino_R4" \
           "$EPAPER_TMP/STM32" "$EPAPER_TMP/E-paper_Separate_Program" "$EPAPER_TMP/.git" || true
    mv "$EPAPER_TMP" "$EPAPER_DIR"
fi
# PhotoPainter ACCE uses GPIO 27 for PWR, the upstream lib defaults to GPIO 18.
sed -i 's/PWR_PIN  = 18/PWR_PIN  = 27/g' \
    "$EPAPER_DIR/RaspberryPi_JetsonNano/python/lib/waveshare_epd/epdconfig.py"

PY_VER="$(python3 -c 'import sys; print(f"python{sys.version_info.major}.{sys.version_info.minor}")')"
PTH_DIR="/usr/local/lib/${PY_VER}/dist-packages"
mkdir -p "$PTH_DIR"
echo "$EPAPER_DIR/RaspberryPi_JetsonNano/python/lib" > "$PTH_DIR/waveshare-epd.pth"

# --- 4. Code -> /opt/photopainter ---
mkdir -p /opt/photopainter
# Fresh copy of the package so modules deleted upstream don't linger.
rm -rf /opt/photopainter/photopainter
cp -r "$REPO_DIR/photopainter" /opt/photopainter/
install -m 0755 "$REPO_DIR/refresh.sh" /opt/photopainter/refresh.sh
# The updater runs as root: install it root-owned outside the user-writable
# /opt/photopainter. `install` writes a new inode, so replacing it while it
# runs (during an update) is safe.
install -o root -g root -m 0755 "$REPO_DIR/update.sh" /usr/local/sbin/photopainter-update
rm -f /opt/photopainter/update.sh
# Wi-Fi watchdog (step 13), root-owned for the same reason.
install -o root -g root -m 0755 "$REPO_DIR/netwatch.sh" /usr/local/sbin/photopainter-netwatch
# Wi-Fi menu of the web UI (list / connect / forget), root-owned too.
install -o root -g root -m 0755 "$REPO_DIR/wifi_helper.py" /usr/local/sbin/photopainter-wifi
cp "$REPO_DIR/config.yaml.example" /opt/photopainter/
chown -R "$USER_NAME:$USER_NAME" /opt/photopainter

# --- 5. System directories ---
# /var/lib/photopainter holds the refresh lock, the preview PNG, the
# last-status file and the photo rotation state. /var/lib/photopainter/local
# holds photos uploaded via the Local source tab. All persistent storage so a
# reboot or a /tmp wipe doesn't lose them.
mkdir -p /etc/photopainter /var/lib/photopainter /var/lib/photopainter/local \
         /var/log/photopainter /var/cache/photopainter
chown "$USER_NAME:$USER_NAME" /etc/photopainter /var/lib/photopainter \
    /var/lib/photopainter/local /var/log/photopainter /var/cache/photopainter

# --- 6. Initial config (do not overwrite) ---
if [[ ! -f /etc/photopainter/config.yaml ]]; then
    cp "$REPO_DIR/config.yaml.example" /etc/photopainter/config.yaml
    chown "$USER_NAME:$USER_NAME" /etc/photopainter/config.yaml
    chmod 640 /etc/photopainter/config.yaml
fi

# --- 7. systemd unit ---
sed "s/^User=.*/User=$USER_NAME/; s/^Group=.*/Group=$USER_NAME/" \
    "$REPO_DIR/systemd/photopainter-web.service" \
    > /etc/systemd/system/photopainter-web.service
systemctl daemon-reload
systemctl enable photopainter-web.service

# --- 8. Crontab (1-min ticks all day, nightly cache purge, refresh at boot) ---
# Cron fires every minute around the clock (so a photo changes at most a
# minute late; a "too early" tick costs ~0.3 s, see photopainter/quick.py);
# the Python scheduler decides
# whether to actually refresh based on the user's 7×24 activity calendar
# and the configured interval. Hard-coding hours here would override the
# UI calendar, so we don't.
CRON_REFRESH='* * * * * /opt/photopainter/refresh.sh >> /var/log/photopainter/cron.log 2>&1'
CRON_PURGE='0 0 * * * cd /opt/photopainter && /usr/bin/python3 -m photopainter --purge-cache >> /var/log/photopainter/cron.log 2>&1'
CRON_BOOT='@reboot sleep 30 && /opt/photopainter/refresh.sh --ignore-schedule >> /var/log/photopainter/cron.log 2>&1'
# `crontab -l` fails when no crontab exists and `grep -v` exits 1 when it
# outputs nothing (fresh Pi): both must be tolerated under `set -e -o pipefail`.
({ sudo -u "$USER_NAME" crontab -l 2>/dev/null || true; } \
    | grep -vE 'photopainter/refresh.sh|--purge-cache' || true ;
 echo "$CRON_REFRESH" ; echo "$CRON_PURGE" ; echo "$CRON_BOOT") \
    | sudo -u "$USER_NAME" crontab -

# --- 9. logrotate (daily, 14-day retention — events.log can grow on busy days) ---
cat > /etc/logrotate.d/photopainter <<EOF
/var/log/photopainter/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 0640 $USER_NAME $USER_NAME
}
EOF

# --- 10. Allow gunicorn (running as $USER_NAME) to call /sbin/shutdown
#         without a password, so the Reboot / Shutdown buttons work.
#         Scoped narrowly to just that one binary. ---
cat > /etc/sudoers.d/010-photopainter-shutdown <<EOF
$USER_NAME ALL=(root) NOPASSWD: /usr/sbin/shutdown, /sbin/shutdown
EOF
chmod 0440 /etc/sudoers.d/010-photopainter-shutdown
visudo -c -f /etc/sudoers.d/010-photopainter-shutdown >/dev/null

# --- 11. gunicorn binds on port 80 via AmbientCapabilities (in the unit) ---

# --- 12. Updates: shallow clone of GitHub main + nightly run at 02:00 ---
# photopainter-update fetches main into this clone; when there are new
# commits (and updates.auto is on, or the UI asked for it) it re-runs this
# script from there, health-checks, and rolls back on failure.
REPO_URL=https://github.com/snit-nelav/immich-photopainter.git
SRC_DIR=/opt/photopainter-src
if [[ ! -d "$SRC_DIR/.git" ]]; then
    rm -rf "$SRC_DIR" "$SRC_DIR.partial"
    if git clone --depth 1 --branch main "$REPO_URL" "$SRC_DIR.partial"; then
        mv "$SRC_DIR.partial" "$SRC_DIR"
    else
        echo "WARNING: could not clone $REPO_URL — auto-update stays off until install.sh is re-run online."
    fi
fi
cat > /etc/cron.d/photopainter-update <<EOF
# photopainter: nightly update check at 02:00, installs only if updates.auto is on
0 2 * * * root /usr/local/sbin/photopainter-update >> /var/log/photopainter/update.log 2>&1
EOF
chmod 0644 /etc/cron.d/photopainter-update

# The web UI's "Check for updates" / "Update now" buttons start the updater
# as a transient systemd unit (so it survives the web service restart that
# install.sh performs). Only these command lines are allowed; the archived
# branch name passed to --install is validated by the updater itself.
cat > /etc/sudoers.d/011-photopainter-update <<EOF
$USER_NAME ALL=(root) NOPASSWD: /usr/bin/systemd-run --unit=photopainter-update --collect /usr/local/sbin/photopainter-update --manual, /usr/bin/systemd-run --unit=photopainter-update-check --collect /usr/local/sbin/photopainter-update --check, /usr/bin/systemd-run --unit=photopainter-update --collect /usr/local/sbin/photopainter-update --install release-*
EOF
chmod 0440 /etc/sudoers.d/011-photopainter-update
visudo -c -f /etc/sudoers.d/011-photopainter-update >/dev/null

# --- 13. Wi-Fi robustness: no power save, watchdog, persistent journal ---
# A frame hung far from the router sits around -75..-80 dBm. The Pi Zero 2 W
# Wi-Fi power save then causes drops and stalls (SSH, web UI, Immich), so it
# is turned off for every Wi-Fi network (2 = disable). A few tens of mA, on
# mains power. Applied now too, without dropping the link.
if [[ -d /etc/NetworkManager/conf.d ]]; then
    cat > /etc/NetworkManager/conf.d/photopainter-wifi-powersave-off.conf <<EOF
# photopainter: Wi-Fi power save causes drops on a weak signal (install.sh step 13)
[connection]
wifi.powersave = 2
EOF
fi
if [[ -x /usr/sbin/iwconfig ]]; then /usr/sbin/iwconfig wlan0 power off 2>/dev/null || true; fi
if command -v iw >/dev/null; then iw dev wlan0 set power_save off 2>/dev/null || true; fi

# Watchdog: if the router or DNS stops answering for ~10 min while the Pi
# still looks connected, restart the Wi-Fi radio (max once / 15 min).
cat > /etc/cron.d/photopainter-netwatch <<EOF
# photopainter: Wi-Fi watchdog, see /usr/local/sbin/photopainter-netwatch
*/5 * * * * root /usr/local/sbin/photopainter-netwatch >/dev/null 2>&1
EOF
chmod 0644 /etc/cron.d/photopainter-netwatch

# Raspberry Pi OS keeps the system journal in RAM only, so the Wi-Fi drops
# that led to a reboot were lost with it. Keep it on the SD card, capped at
# 50 MB to spare the card.
mkdir -p /etc/systemd/journald.conf.d
cat > /etc/systemd/journald.conf.d/50-photopainter-persistent.conf <<EOF
# photopainter: keep the journal across reboots for diagnosis (install.sh step 13)
[Journal]
Storage=persistent
SystemMaxUse=50M
EOF
mkdir -p /var/log/journal
systemctl restart systemd-journald || true
# A restart alone keeps writing to /run until the next boot: move it now.
journalctl --flush || true

# The web UI's Wi-Fi menu: NetworkManager asks polkit auth outside a desktop
# session, so the web service may run the root helper, and only these
# sub-commands (connect / forget read their arguments on stdin).
cat > /etc/sudoers.d/012-photopainter-wifi <<EOF
$USER_NAME ALL=(root) NOPASSWD: /usr/local/sbin/photopainter-wifi list, /usr/local/sbin/photopainter-wifi list --rescan, /usr/local/sbin/photopainter-wifi connect, /usr/local/sbin/photopainter-wifi forget
EOF
chmod 0440 /etc/sudoers.d/012-photopainter-wifi
visudo -c -f /etc/sudoers.d/012-photopainter-wifi >/dev/null

# --- 14. (Re)start: restart, not start, so a re-run loads the new code ---
systemctl restart photopainter-web.service
sleep 2

HOST="$(hostname)"
IP="$(hostname -I | awk '{print $1}')"

if ! systemctl is-active --quiet photopainter-web.service; then
    echo "WARNING: photopainter-web.service did not start. Check 'journalctl -u photopainter-web -n 50'."
fi

echo
echo "===================================================================="
echo " photopainter installed."
echo
echo " Open the web UI from any device on your LAN:"
echo "   http://${HOST}.local/      (mDNS)"
echo "   http://${IP}/              (direct IP)"
echo
echo " Fill in the Immich URL + API key, pick an album, save."
echo "===================================================================="
