# 📷 Immich photopainter

<p align="center">
  <img src="docs/demo.jpg" alt="photopainter in the wild" width="450">
</p>

> 🖼️ A plug-and-play e-paper photo frame for the **Waveshare PhotoPainter ACCE** kit (7.3″ Spectra 6 color e-paper + Raspberry Pi Zero 2 W) that displays random photos from one of your **Immich** albums on the LAN, or from a **Local upload** library you drop directly into the web UI.

Everything — album, refresh frequency, orientation, display mode, language — is set from a **web UI hosted on the Pi**. No SSH, no YAML files to edit.

> Throughout this guide, `<your-host>` is **the hostname you set in Raspberry Pi Imager** (e.g. `photopainter`, `myframe` — whatever you chose). On most home networks you'll reach the Pi at `http://<your-host>.local/`. If that doesn't resolve, use the Pi's IP instead (find it in your router's DHCP list).

![status: works](https://img.shields.io/badge/status-works-brightgreen)
![license: MIT](https://img.shields.io/badge/license-MIT-blue)
![pi: zero 2 w](https://img.shields.io/badge/pi-zero%202%20w-c51a4a)

---

## ✨ Features

- 🗂️ **Two photo sources** — an **Immich** album on your LAN, or a **Local** library you upload through the web UI (drag-and-drop, JPG / PNG / WEBP / HEIC, auto-resized to fit the frame). Switch between them in one click; each source keeps its own state, no mixing.
- 🎲 **Fair random rotation** refreshed every **5–60 min** (configurable), checked every minute so the photo changes on time. Every photo is shown **exactly once, in random order, before any photo comes back** — whatever the album size. A compact **Photo cycle** card in the menu shows how many photos have gone by (*176 / 574*), how long the whole set takes with your schedule (e.g. *13 d 13 h*, updated live while you edit the schedule) and a **Restart** button; switching source or album restarts the cycle automatically. Rounds are not numbered: only the current one matters.
- 🔄 **Rotation 0° / 90° / 180° / 270°** — hang the frame portrait, landscape, upside-down… the canvas adapts.
- 🎨 **Per-orientation display modes** — **fill** (crop to frame), **square** (1:1 centered), or **original** (full photo with bands). Bands color: white or black.
- 🎚️ **Colours and sharpness** sliders (brightness / saturation / sharpness) with a **Save and try on the frame** button to iterate on the panel without leaving the UI.
- 🗓️ **Weekly activity calendar (7×24)** — click any hour-cell to toggle it on/off, drag to switch a whole rectangle at once, click a day label to flip the whole row, click an hour label to flip the whole column. Silent slots cost nothing on e-paper.
- 💾 **Automatic Immich cache, nothing to set** — the frame keeps a light copy of every album photo (orientation applied, HEIC converted, short side 800 px, no crop or colour change — ~200 KB instead of several MB), so it keeps cycling when Immich is offline. Copies only make room when the SD card gets full (2 GB always kept free), and photos sent to the frame always win over them. The Local source needs no cache (its photos already live on the Pi).
- 📏 **SD card** at a glance (bottom of the menu): free space and one thin bar — system in grey, photos (yours + Immich copies) in your highlight colour.
- 🚨 **At-a-glance error badge** in the bottom-left corner of the photo: a wifi-off pictogram when the radio link is down, an alert-triangle for any other problem (Immich unreachable, crashes, …). Vanishes automatically once a cycle succeeds again.
- 📊 **Now showing** page with the live preview, filename + EXIF capture date and a plain-language status, plus a **History** page (structured events, paginated, one-click clear) for troubleshooting.
- 🏖️ **Vacation mode** — one switch in the **Options** menu (top-right) freezes the frame on the current photo: scheduled changes stop at once (no Save needed) until you switch it back, and an amber banner on *Now showing* reminds you it is on, with a **Resume the photo changes** button. *Show another photo* still works.
- 🛠️ **Remote restart / shutdown** of the Pi from the **Power** menu (top-right) — no SSH needed.
- 📡 **Wi-Fi from the web UI, like on a phone** — a signal icon in the top bar (3 levels; amber when weak, red when disconnected) opens the network menu: the current network and its signal, the other networks by strength (lock, *Saved* tag), tap one to join it (password field with show/hide only when needed), forget saved networks. If joining fails (wrong password, out of range…), the frame goes back to its previous network by itself; if it works on a network your phone is not on, the page tells you where to find the frame.
- 📶 **Copes with a weak Wi-Fi** — Wi-Fi power save is turned off (it causes drops far from the router), a watchdog restarts the Wi-Fi radio when the router or DNS stops answering for ~10 min while the Pi still looks connected (logged in **History** as `wifi_reconnect` / `wifi_recovered`, with the signal level), photo downloads get a longer timeout, and the system journal is kept across reboots for diagnosis.
- 🔁 **Survives reboots** — refresh lock and live preview live on persistent storage, the frame picks up automatically on power-up.
- 📱 **HEIC (iPhone) photos supported** — in an Immich album or dropped into the Local tab, they are converted on the fly with libheif.
- 🔄 **Updates from the UI** — every night at 02:00 the frame pulls the latest `main` from GitHub, reinstalls itself, checks it still works and rolls back automatically if not (switch it off to only be notified). **Check for updates** / **Install the new version** buttons, and a one-click **return to an earlier version** if a release misbehaves. Frames you set up for family stay current with zero intervention.
- 🌈 **Floyd-Steinberg dithering** against the native Spectra 6 palette — better color rendition than the stock Waveshare driver.
- 🧭 **Built for non-technical users** — section menu (left on desktop, bottom tabs on phones), one main action per screen, pictograms for orientation and display modes, high-contrast text, advanced settings behind *More options*, explicit Save / Discard, and a choice of 10 highlight colours (lime, mint, teal, sky blue, blue, violet, pink, red, orange, yellow).
- 🌍 **Bilingual UI** (🇬🇧 / 🇫🇷), every preference persisted server-side (no cookies, no localStorage).
- 🔒 **LAN-only** by design (no auth needed, no cloud, no analytics).

---

## 📦 What you need

| | |
|---|---|
| 🧩 | **Waveshare PhotoPainter ACCE** kit (panel + HAT, assembled) |
| 🥧 | **Raspberry Pi Zero 2 W** (64-bit, 512 MB RAM) |
| 💾 | **microSD card ≥ 8 GB** from a real brand (SanDisk, Samsung, Kingston, Lexar) |
| 🔌 | A **USB-C charger** (a phone charger works) |
| 🏠 | A self-hosted **Immich** server reachable on your LAN (both the **v2.x** and **v3.x** lines are supported) — *optional*, you can also just drag-and-drop photos into the Local tab |
| 💻 | A computer with **Raspberry Pi Imager** installed |

---

## 🚀 Install

### 1️⃣ Flash the SD card

Open **Raspberry Pi Imager** → pick **Raspberry Pi OS Lite (64-bit)** → click the ⚙️ icon and set:

- **Hostname** : anything you want (`photopainter`, `myframe`…). Remember it — that's your `<your-host>`.
- **Username / password** : pick whatever you'll remember.
- **Wi-Fi** : your home SSID + password, the right country.
- **SSH** : ✅ enabled (password auth).
- **Locale** : your timezone + keyboard layout.

Click **Write** and wait.

### 2️⃣ Pre-enable SPI on the SD

Once the card is flashed, a partition called **`bootfs`** appears in your Finder / File Explorer. Open it and:

1. 📝 Open the file **`config.txt`** with any text editor (TextEdit, Notepad, VS Code…).
2. 🔍 Find the line that says **`#dtparam=spi=on`** (around line 8).
3. ✂️ Delete the **`#`** at the beginning so it becomes **`dtparam=spi=on`**.
4. 💾 Save the file.
5. ⏏️ Eject the **`bootfs`** volume safely (right-click → Eject).

### 3️⃣ Boot the Pi

Slide the SD into the Pi, plug the USB-C **into the HAT's port** (not the Pi's), and wait **~3 minutes** for the first boot (the Pi reboots itself once during cloud-init).

### 4️⃣ Install photopainter

```bash
ssh <your-user>@<your-host>.local
git clone https://github.com/snit-nelav/immich-photopainter.git
cd immich-photopainter
sudo ./install.sh
```

The install script takes care of everything (drivers, the [PWR_PIN patch](#-pitfalls), cron, the web service). ☕

### 5️⃣ Configure from the web UI

Open **`http://<your-host>.local/`** (or `http://<pi-ip>/`) on any device on your LAN. The page is bilingual (🇬🇧 / 🇫🇷) and built for non-technical users: black background, large readable text, one main action per screen, and everything rarely needed tucked behind **More options**.

- 🧭 **Navigation** — a menu on the left on a computer, a tab bar at the bottom on a phone. Each section has its own address (`#photos`, `#schedule`…), so the browser's back button and reloads keep your place. Small markers in the menu flag what needs attention: a problem, unsaved changes, an available update.
- 📡 **Wi-Fi**, ⚙️ **Options** and ⏻ **Power** (top-right, on every screen; icons only on a phone). *Wi-Fi*: signal level, network list, join / forget a network. *Options* holds the **Vacation mode** switch (applied at once; an amber mark on the button while it is on), the **language** and the page's highlight **colour** (previewed instantly, kept with **Save**; the browser tab icon follows it). *Power*: **Restart** / **Shut down** the frame, each with a confirmation.
- 🎲 **Photo cycle** and 📏 **SD card** — two small cards at the bottom of the left menu (in *More* on a phone). *Photo cycle*: photos already shown out of the total of the selected source, a thin progress bar, the time the whole set takes (estimated from the change interval and the active hours, live while you edit them; full sentence on hover) and a **Restart** pill. *SD card*: free space and a bar — system in grey, photos in your highlight colour (details on hover).
- 💾 **Save / Discard bar** — settings are only applied when you hit **Save**; the bar says exactly which sections have unsaved changes, **Discard** puts everything back, and the browser warns you before closing the tab with pending changes.

The sections:

1. 🏠 **Now showing** (landing page) — the photo currently on the frame, a clear *Working normally* / *Needs attention* status, the **Show another photo** button, when the next photo is due, and a summary (photos, schedule, software) with *Change* links. Technical timings sit under *Technical details*.

2. 🖼️ **Photos** — first the question *Where do the photos come from?*:
   - **Photos I send to the frame** — drag-and-drop or pick photos (JPG / PNG / WEBP / HEIC, max 50 MB each, auto-resized). The library is a grid: tap photos to select them, then **Download** (ZIP) or **Delete**. Duplicates (same file name) are skipped.
   - **An Immich album** — pick the **album**. The connection (Immich address + access key, with a built-in tutorial listing the 3 permissions `album.read`, `asset.read`, `asset.download`) is under *Connection to Immich*, opened automatically until it is set up.

     > 🔌 Album photos are listed through Immich's `POST /api/search/metadata` endpoint, which works on both the **v2.x** and **v3.x** server lines.
   - **More options** (Immich) — *Copies kept on the frame* (how much they take, and a button to delete them).

3. 🖼️ **Frame & display** — *How is the frame hung on the wall?* (4 drawn pictograms: upright, sideways, and both upside-down) and *How should photos fill the frame?* (3 pictograms: fill the frame, square, whole photo). **More options**: the mode for photos in the other orientation, the bands colour, and *Colours and sharpness* (brightness / saturation / sharpness sliders with **Save and try on the frame**).

4. 🕑 **Schedule** — how often the photo changes (`5 / 10 / 15 / 20 / 30 / 45 / 60 min`) and three quick choices: *Day and night*, *Daytime 8:00–22:00*, or *My own hours*, which reveals the 7×24 grid (tap a cell, a day or an hour to toggle it, or drag across the grid to switch a whole block — the first square decides whether the block turns on or off; on a phone, press and hold, then drag).

5. 🔄 **Software** — the installed version and whether an update is available (the page checks GitHub by itself every time you open it), **Check for updates** and **Install the new version**, and the *Update automatically every night at 2:00* switch (off = the frame only checks and tells you). **More options**: *Go back to an earlier version* — restores an archived release and keeps the frame on it (no automatic update) until you click **Return to the latest version**.

6. 📜 **History** — the activity log (newest first, *Show older entries*, *Clear*), for troubleshooting.

Hit **Save**. A first photo appears on the panel within a minute. 🎉

That's it — the frame refreshes on its own from now on, and updates itself every night at 02:00 from this repo's `main` branch (log: `/var/log/photopainter/update.log`; the outcome also shows up in **History** as `auto_update`). If something breaks, a small **🚨 error badge** appears in the bottom-left of the photo (wifi-off icon for radio problems, alert-triangle for everything else); it vanishes on its own as soon as a cycle succeeds again.

---

## 🚧 Pitfalls

Two things will trip up the unwary. The install script handles both for you, just so you know:

- ⚡ **`PWR_PIN = 27` (not 18)** — the generic [`waveshareteam/e-Paper`](https://github.com/waveshareteam/e-Paper) repo defaults to GPIO 18, but the PhotoPainter ACCE HAT uses **GPIO 27**. Skip the patch and the screen stays blank with `init()` silently returning 0.
- 💾 **Counterfeit SD cards** — fake cards corrupt ext4 within hours. Buy a real branded card. The install script warns you if it spots one.

---

## 📄 License

[MIT](LICENSE).
