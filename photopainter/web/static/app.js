// photopainter — vanilla JS UI. No localStorage / cookies: every preference
// (including the language) is persisted server-side in config.yaml.
//
// Structure: six views behind hash routes (#now, #photos, #looks, #schedule,
// #software, #history); restart / shut down live in a persistent power menu. All settings are edited locally and committed by ONE Save bar
// (POST /api/config with the full patch), which lists what is unsaved, offers
// Discard, and guards against closing the tab with pending changes.
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const I18N = {
  en: {
    "language": "Language",
    "a11y.skip": "Skip to content",
    "header.subtitle": "Your photo frame",
    "nav.aria": "Sections",
    "nav.now": "Now showing",
    "nav.photos": "Photos",
    "nav.looks": "Frame & display",
    "nav.schedule": "Schedule",
    "nav.software": "Software",
    "nav.history": "History",
    "nav.group.care": "Maintenance",
    "nav.short.now": "Home",
    "nav.short.photos": "Photos",
    "nav.short.looks": "Display",
    "nav.short.schedule": "Schedule",
    "nav.short.more": "More",
    "badge.problem": "Problem",
    "badge.unsaved": "Not saved",
    "badge.update": "New",
    "more.title": "More options",
    "more.immich": "Copies kept on the frame",
    "more.looks": "Photos in the other direction, band colour, colours and sharpness",

    // Power menu (top right)
    "power.label": "Power",
    "options.label": "Options",
    "wifi.title": "Wi-Fi",
    "wifi.rescan": "Search again",
    "wifi.btn": "Wi-Fi: {ssid}, {level}",
    "wifi.btn_off": "Wi-Fi: not connected",
    "wifi.level1": "weak signal",
    "wifi.level2": "fair signal",
    "wifi.level3": "good signal",
    "wifi.connected": "Connected",
    "wifi.weak_hint": "The frame is far from the router: photos may load slowly. Moving it closer or adding a Wi-Fi repeater helps.",
    "wifi.not_connected": "The frame is not connected to Wi-Fi.",
    "wifi.others": "Other networks",
    "wifi.searching": "Searching for networks…",
    "wifi.none": "No other network found.",
    "wifi.saved_tag": "Saved",
    "wifi.open_tag": "Open",
    "wifi.password": "Password",
    "wifi.show_password": "Show the password",
    "wifi.connect": "Connect",
    "wifi.cancel": "Cancel",
    "wifi.pw_short": "At least 8 characters.",
    "wifi.enterprise": "Company networks (user name + password) are not supported.",
    "wifi.leave_warn": "The frame will leave “{cur}”. Afterwards this page only works from a phone or computer on “{ssid}”.",
    "wifi.connecting": "Connecting to “{ssid}”… up to 1 minute.",
    "wifi.lost": "The frame no longer answers on this network. That is expected if it joined “{ssid}”: connect this phone to “{ssid}”, then open {url}",
    "wifi.ok": "Connected to “{ssid}”.",
    "wifi.err.wrong_password": "Wrong password. Check it and try again.",
    "wifi.err.not_found": "“{ssid}” is out of range.",
    "wifi.err.no_ip": "Joined “{ssid}” but the router gave no address.",
    "wifi.err.timeout": "“{ssid}” did not answer in time.",
    "wifi.err.failed": "Could not connect to “{ssid}”.",
    "wifi.err.invalid": "Invalid network name or password.",
    "wifi.restored": "The frame is back on “{prev}”.",
    "wifi.saved_title": "Saved networks",
    "wifi.forget": "Forget",
    "wifi.forget_confirm": "Forget “{ssid}”? The frame will no longer join it by itself.",
    "wifi.unavailable": "Wi-Fi settings are not available on this frame.",
    "options.save_note": "Language and colour are kept when you click Save. Vacation mode applies at once.",
    "vacation.label": "Vacation mode",
    "vacation.hint": "When on, the photo no longer changes and stays on the frame.",
    "vacation.banner_title": "Vacation mode is on",
    "vacation.banner_text": "The photo no longer changes: the one on the frame stays until you resume. “Show another photo now” still works.",
    "vacation.resume": "Resume the photo changes",
    "vacation.on_fb": "Vacation mode on: the photo will no longer change.",
    "vacation.off_fb": "Photo changes resumed.",
    "summary.paused": "paused (vacation mode)",
    "round.paused": "Paused",
    "maintenance.help": "The last photo stays on screen in both cases.",
    "maintenance.reboot": "Restart the frame",
    "maintenance.reboot_desc": "If something seems stuck. About 1 minute.",
    "maintenance.shutdown": "Shut down the frame",
    "maintenance.shutdown_desc": "Before unplugging it.",
    "maintenance.reboot_confirm": "Restart the frame now?\n\nThis page will be unreachable for about a minute.",
    "maintenance.shutdown_confirm": "Shut the frame down now?\n\nIt will stop changing photos until it is unplugged and plugged in again.",
    "maintenance.rebooting": "Restarting… reload this page in about a minute.",
    "maintenance.shutting_down": "Shutting down… you can unplug the frame in about 30 seconds.",

    // Home
    "now.title": "On the frame right now",
    "status.loading": "Loading…",
    "status.ok": "Working normally",
    "status.offline": "Photo server unreachable",
    "status.problem": "Needs attention",
    "status.never_run": "Nothing has been shown yet. The first photo will appear at the next change.",
    "status.corrupted": "The frame's last report could not be read. Try “Show another photo now”.",
    "status.shown_at": "On display since {date}",
    "status.taken_on": "Taken on {date}",
    "status.fallback": "The frame is showing a copy it kept, because it could not reach the photo server. Check the Internet connection.",
    "status.no_assets": "There is no photo to show. Add photos, or choose an album that contains photos.",
    "status.no_assets_link": "Go to Photos",
    "status.failed": "The last photo change did not work.",
    "status.failed_hint": "Tried {date}. Try “Show another photo now”. If it happens again, look at the History.",
    "status.history_link": "Open the History",
    "status.untitled": "Untitled photo",
    "status.details": "Technical details",
    "status.no_preview": "No preview yet. It will appear after the next photo change.",
    "next.refresh": "Next photo around {date}.",
    "actions.refresh": "Show another photo now",
    "actions.close": "Close",
    "summary.title": "Your settings",
    "summary.photos": "Photos",
    "summary.schedule": "When it changes",
    "summary.software": "Software",
    "summary.change": "Change",
    "summary.see": "See",
    "summary.local": "{n} photo(s) sent to the frame",
    "summary.local_empty": "No photo on the frame yet",
    "summary.immich": "Immich album “{album}”",
    "summary.immich_none": "No Immich album chosen yet",
    "summary.every": "Every {n} min",
    "summary.all_hours": "day and night",
    "summary.day_hours": "from 8:00 to 22:00",
    "summary.no_hours": "never: every hour is switched off",
    "summary.some_hours": "at the hours you chose",
    "summary.version": "Version {v}",
    "summary.up_to_date": "up to date",
    "summary.update_available": "a new version is available",
    "summary.pinned": "kept on an earlier version",

    // Photos
    "photos.title": "Choose the photos",
    "source.question": "Where do the photos come from?",
    "source.local.tab": "Photos I send to the frame",
    "source.local.desc": "From this phone or computer.",
    "source.immich.tab": "An Immich album",
    "source.immich.desc": "From your Immich photo server.",
    "source.apply_note": "This choice takes effect when you save.",
    "local.title": "Photos on the frame",
    "local.add": "Add photos",
    "local.drop_hint": "Drop photos here, or tap to choose them",
    "local.formats": "Photos from a phone or camera (JPG, PNG, HEIC…), up to 50 MB each.",
    "local.select_all": "Select all",
    "local.deselect_all": "Deselect all",
    "local.delete": "Delete",
    "local.delete_n": "Delete {n}",
    "local.download": "Download",
    "local.download_n": "Download {n}",
    "disk.title": "SD card",
    "disk.photos": "Photos",
    "disk.free_short": "{free} free",
    "disk.system": "System",
    "disk.of": "{free} free out of {total}",
    "disk.low": "The card is almost full.",
    "local.storage": "Space used on the frame",
    "local.storage_title": "{free} free, {pct}% used",
    "local.storage_full": "The frame's memory is almost full ({pct}%). Delete some photos before adding more.",
    "local.delete_confirm": "Delete {n} photo(s) from the frame?\n\nThis cannot be undone. Download them first if you want to keep a copy.",
    "local.deleted": "{n} photo(s) deleted.",
    "local.download_failed": "The download did not work (error {status}). Try again with fewer photos.",
    "local.cell_label": "{name}",
    "local.upload.title": "Sending photos…",
    "local.upload.done_title": "Photos sent",
    "local.upload.uploaded": "added",
    "local.upload.ignored": "skipped",
    "local.upload.reason.unsupported_format": "this kind of file is not supported",
    "local.upload.reason.too_large": "larger than 50 MB",
    "local.upload.reason.invalid_image": "not a readable photo",
    "local.upload.reason.invalid_filename": "invalid file name",
    "local.upload.reason.already_exists": "already on the frame",
    "local.upload.reason.save_failed": "could not be saved (memory full?)",
    "local.upload.reason.unknown": "rejected",
    "round.title": "Photo cycle",
    "round.in": "{total} photos in {dur}",
    "round.pending": "Known at the next change",
    "round.never": "No active hours",
    "round.aria": "{shown} of {total} photos shown",
    "round.reset": "Start over",
    "round.reset_short": "Restart",
    "round.in_title": "All {total} photos take about {dur}",
    "round.reset_confirm": "Start the cycle over? Every photo can be shown again, including recent ones.",
    "round.dur.min": "{m}\u00a0min",
    "round.dur.h": "{h}\u00a0h",
    "round.dur.d": "{d}\u00a0d",
    "round.dur.year": "over a year",
    "immich.title": "Connection to Immich",
    "immich.hint": "Server address and access key — set up once",
    "source.url": "Immich server address",
    "source.api_key": "Access key (API key)",
    "source.api_key_tuto.summary": "How do I create an access key in Immich?",
    "source.api_key_tuto.step1": "In Immich, click your avatar (top right), then Account Settings.",
    "source.api_key_tuto.step2": "Open “API Keys”, then “New API Key”, and name it “photopainter”.",
    "source.api_key_tuto.step3": "Tick only these permissions:",
    "source.api_key_tuto.step3_note": "No write or admin permission is needed.",
    "source.api_key_tuto.step4": "Click Create, then copy the key (it is shown only once).",
    "source.api_key_tuto.step5": "Paste it above, save, then reload the list of albums.",
    "source.album": "Album to display",
    "source.album_placeholder": "Choose an album",
    "source.reload_albums": "Reload the list of albums",
    "fb.albums_loading": "Loading the albums…",
    "fb.albums_found": "{n} albums found.",
    "fb.albums_fail": "The albums could not be listed. Open “Connection to Immich” below, check the address and the key, save, then reload the list.",
    "cache.title": "Copies kept on the frame",
    "cache.intro": "The frame keeps a light copy of every photo of the album, so it keeps working when Immich can't be reached. Nothing to set: copies only make room if the card gets full, and your photos sent to the frame always come first.",
    "cache.max_size": "Maximum space for copies",
    "unit.gb": "GB",
    "cache.clear": "Delete the copies",
    "cache.clear_help": "Your photos stay safe in Immich.",
    "cache.clear_confirm": "Delete all the copies kept on the frame?\n\nYour photos stay in Immich; the next ones will simply be downloaded again.",
    "cache.cleared": "Copies deleted: {n} files, {mb} MB freed.",
    "fb.cache_status": "Currently <b>{used}</b> for {count} photos.",

    // Frame & display
    "looks.title": "The frame and how photos look",
    "orientation.title": "How is the frame hung on the wall?",
    "orientation.help": "Pick the drawing that matches your frame. The small tab marks the same edge of the frame in every drawing. If photos appear upside down, pick the other drawing of the same shape.",
    "orientation.o0": "Upright",
    "orientation.o90": "Wide",
    "orientation.o180": "Upright, turned over",
    "orientation.o270": "Wide, turned over",
    "display.compatible": "How should photos fill the frame?",
    "display.compatible_help": "For photos in the same direction as the frame (most of them).",
    "display.inverted": "Photos in the other direction",
    "display.inverted_help": "For example a wide photo on an upright frame.",
    "display.fill": "Fill the frame",
    "display.fill_desc": "Edges trimmed a little",
    "display.fill_inv_desc": "A large part is cut off",
    "display.square": "Square",
    "display.square_desc": "Plain bands above and below",
    "display.original": "Whole photo",
    "display.original_desc": "Nothing cut, plain bands",
    "display.bg_color": "Colour of the bands",
    "display.bg_note": "Used by “Square” and “Whole photo”.",
    "display.white": "White",
    "display.black": "Black",
    "enhance.title": "Colours and sharpness",
    "enhance.help": "The colour screen looks a little dull. Raising these slightly helps. 1.00 means unchanged.",
    "enhance.brightness": "Brightness",
    "enhance.saturation": "Colour intensity",
    "enhance.sharpness": "Sharpness",
    "enhance.live_preview": "Save and try on the frame",
    "enhance.reset": "Back to 1.00",
    "enhance.live_help": "Saves all your changes, then redraws the current photo (about 25 seconds).",
    "enhance.live_preview_running": "Saved. The frame is redrawing the photo; look at it in about 25 seconds.",

    // Schedule
    "schedule.title": "When the photo changes",
    "frequency.title": "Show a new photo every",
    "calendar.title": "At what times of day?",
    "calendar.preset_all": "Day and night",
    "calendar.preset_all_desc": "At any hour",
    "calendar.preset_day": "Daytime only",
    "calendar.preset_day_desc": "From 8:00 to 22:00, every day",
    "calendar.preset_custom": "My own hours",
    "calendar.preset_custom_desc": "Choose hour by hour",
    "calendar.help": "Tap a square to switch that hour on or off, or drag across the grid to switch a whole block at once (on a phone: press and hold, then drag). Tap a day or an hour to switch the whole row or column.",
    "calendar.all_on": "Switch all on",
    "calendar.all_off": "Switch all off",
    "calendar.legend_on": "Photo changes",
    "calendar.legend_off": "No change",
    "calendar.scroll": "Swipe sideways to see every hour.",
    "calendar.summary_all": "The photo may change at any hour.",
    "calendar.summary_day": "The photo changes from 8:00 to 22:00; the frame stays still at night.",
    "calendar.summary_none": "Every hour is switched off: the photo will never change by itself. Switch some hours on.",
    "calendar.summary_some": "The photo may change during {n} of the 168 hours of the week.",
    "calendar.toggle_row": "Switch the whole of {day}",
    "calendar.toggle_col": "Switch {h}:00 on every day",
    "calendar.cell": "{day} {h}:00",
    "calendar.day_mon": "Mon",
    "calendar.day_tue": "Tue",
    "calendar.day_wed": "Wed",
    "calendar.day_thu": "Thu",
    "calendar.day_fri": "Fri",
    "calendar.day_sat": "Sat",
    "calendar.day_sun": "Sun",

    // Software
    "software.title": "Software",
    "updates.title": "Updates",
    "updates.running": "Installed version: <b>{v}</b>",
    "updates.auto": "Update automatically every night at 2:00",
    "updates.auto_help": "On: the frame installs new versions by itself at night. Off: it only checks, and tells you here.",
    "updates.up_to_date": "The frame is up to date",
    "updates.checked_at": "Last checked {date}.",
    "updates.never_checked": "Not checked yet",
    "updates.available": "A new version is available: {v}",
    "accent.label": "Colour",
    "accent.help": "Colour of the buttons and selections on this page. Click Save to keep it.",
    "accent.lime": "Lime",
    "accent.mint": "Mint",
    "accent.teal": "Teal",
    "accent.sky": "Sky blue",
    "accent.blue": "Blue",
    "accent.violet": "Violet",
    "accent.pink": "Pink",
    "accent.red": "Red",
    "accent.orange": "Orange",
    "accent.yellow": "Yellow",
    "updates.checking": "Checking for a new version…",
    "updates.updating": "Installing the new version…",
    "updates.check": "Check for updates",
    "updates.apply": "Install the new version",
    "updates.apply_confirm": "Install version {v} now?\n\nThe settings page will be unavailable for a minute or two, then reload by itself. The photo on the frame is not affected.",
    "updates.apply_latest": "Return to the latest version",
    "updates.apply_latest_confirm": "Return to the latest version ({v})?\n\nThe frame will install the newest version and resume its automatic updates. The settings page will be unavailable for a minute or two, then reload by itself.",
    "updates.pinned": "Kept on version {n} ({date})",
    "updates.pinned_sub": "Automatic updates are paused until you choose “Return to the latest version”.",
    "updates.version_label": "Version {n} — {date}",
    "updates.version_current": " (in use)",
    "updates.versions.title": "Go back to an earlier version",
    "updates.versions.hint": "If a new version causes a problem",
    "updates.versions.help": "The frame then stays on that version and stops updating automatically until you choose “Return to the latest version”.",
    "updates.versions.label": "Version to restore",
    "updates.versions.restore": "Restore this version",
    "updates.versions.loading": "Loading the list of versions…",
    "updates.versions.empty": "No earlier version is available yet.",
    "updates.versions.unreachable": "GitHub could not be reached to list the earlier versions. Check the Internet connection and try again later.",
    "updates.versions.error": "The list of versions could not be loaded ({err}).",
    "updates.versions.confirm": "Restore “{label}”?\n\nThe frame will install this earlier version and stay on it: it will no longer update automatically until you click “Return to the latest version”. The settings page will be unavailable for a minute or two, then reload by itself.",
    "updates.not_installed": "The updater isn't installed on this frame yet. Run the installation script (install.sh) again to enable updates.",
    "updates.msg.fetch_failed": "GitHub could not be reached to check for updates (no Internet connection?). The frame will try again tonight.",
    "updates.msg.updated": "The last update was installed successfully ({date}).",
    "updates.msg.rolled_back": "The new version failed its self-test, so the previous version was put back. Nothing to do on your side.",
    "updates.msg.lock_busy": "The frame was busy changing the photo, so the update was postponed. Try again in a few minutes.",
    "updates.msg.rollback_failed": "The update failed and the previous version could not be put back automatically. The frame needs help: copy the History and send it to whoever installed the frame.",
    "updates.msg.no_source_clone": "The updater can't find its copy of the program. Run the installation script (install.sh) again.",
    "updates.msg.error": "The updater reported a problem. Look at the History.",
    "updates.already_running": "A check or an update is already running…",
    "updates.start_failed": "It could not start: {err}",
    "updates.check_done": "Check complete.",
    "updates.check_timeout": "The check is taking longer than expected; the result will appear here later.",
    "updates.overlay_title": "Updating",
    "updates.overlay_wait": "Installing. This page will reload by itself when it's done, usually within one or two minutes. Please don't unplug the frame.",
    "updates.overlay_offline": "The settings page is restarting… this is normal.",
    "updates.overlay_done": "✓ Done. Reloading the page…",
    "updates.overlay_uptodate": "Nothing to install: the frame is already up to date.",
    "updates.overlay_timeout": "This is taking longer than expected. Reload this page in a few minutes to see the result.",
    "updates.elapsed": "Time elapsed: {t}",

    // History
    "logs.title": "History",
    "logs.help": "Everything the frame did recently, newest first, kept for 14 days. If you need help, copy it and send it to whoever installed the frame.",
    "logs.loadmore": "Show older entries",
    "logs.clear": "Clear the history",
    "logs.cleared": "History cleared.",
    "logs.no_logs": "(nothing yet)",
    "logs.loading": "Loading…",
    "logs.no_more": "This is the whole history.",
    "logs.confirm_clear": "Clear the whole history? This cannot be undone.",

    // Save bar
    "save.region": "Save",
    "save": "Save changes",
    "save.discard": "Discard",
    "save.dirty_in": "Not saved yet: {list}",
    "save.clean": "All changes are saved",
    "save.discard_confirm": "Discard your unsaved changes ({list})? The settings go back to what is saved on the frame.",
    "save.discarded": "Changes discarded.",
    "save.leave": "You have unsaved changes.",
    "save.part.language": "Language and colour",
    "fb.saved": "Saved.",
    "fb.saving": "Saving…",
    "fb.working": "Working…",
    "fb.error": "Something went wrong: {err}. Check that the frame is switched on and connected, then try again.",
    "fb.refresh_started": "A new photo is on its way. It appears on the frame in about 25 seconds.",
    "fb.refresh_new_photo": "A new photo will appear in about 25 seconds.",
    "fb.refresh_redraw": "The photo is being redrawn with the new settings (about 25 seconds).",
    "fb.load_error": "The settings could not be loaded ({err}). Check that the frame is switched on, then reload this page.",
  },
  fr: {
    "language": "Langue",
    "a11y.skip": "Aller au contenu",
    "header.subtitle": "Votre cadre photo",
    "nav.aria": "Rubriques",
    "nav.now": "En ce moment",
    "nav.photos": "Photos",
    "nav.looks": "Cadre et affichage",
    "nav.schedule": "Horaires",
    "nav.software": "Logiciel",
    "nav.history": "Historique",
    "nav.group.care": "Entretien",
    "nav.short.now": "Accueil",
    "nav.short.photos": "Photos",
    "nav.short.looks": "Affichage",
    "nav.short.schedule": "Horaires",
    "nav.short.more": "Plus",
    "badge.problem": "Problème",
    "badge.unsaved": "Non enregistré",
    "badge.update": "Nouveau",
    "more.title": "Plus d'options",
    "more.immich": "Copies gardées sur le cadre",
    "more.looks": "Photos dans l'autre sens, couleur des bandes, couleurs et netteté",

    "power.label": "Marche/arrêt",
    "options.label": "Options",
    "wifi.title": "Wi-Fi",
    "wifi.rescan": "Rechercher à nouveau",
    "wifi.btn": "Wi-Fi : {ssid}, {level}",
    "wifi.btn_off": "Wi-Fi : non connecté",
    "wifi.level1": "signal faible",
    "wifi.level2": "signal moyen",
    "wifi.level3": "bon signal",
    "wifi.connected": "Connecté",
    "wifi.weak_hint": "Le cadre est loin de la box : les photos peuvent arriver lentement. Le rapprocher ou ajouter un répéteur Wi-Fi aide.",
    "wifi.not_connected": "Le cadre n'est connecté à aucun Wi-Fi.",
    "wifi.others": "Autres réseaux",
    "wifi.searching": "Recherche des réseaux…",
    "wifi.none": "Aucun autre réseau trouvé.",
    "wifi.saved_tag": "Enregistré",
    "wifi.open_tag": "Ouvert",
    "wifi.password": "Mot de passe",
    "wifi.show_password": "Afficher le mot de passe",
    "wifi.connect": "Se connecter",
    "wifi.cancel": "Annuler",
    "wifi.pw_short": "8 caractères minimum.",
    "wifi.enterprise": "Les réseaux d'entreprise (identifiant + mot de passe) ne sont pas pris en charge.",
    "wifi.leave_warn": "Le cadre va quitter « {cur} ». Ensuite, cette page ne marchera que depuis un téléphone ou un ordinateur connecté à « {ssid} ».",
    "wifi.connecting": "Connexion à « {ssid} »… jusqu'à 1 minute.",
    "wifi.lost": "Le cadre ne répond plus sur ce réseau. C'est normal s'il a rejoint « {ssid} » : connectez ce téléphone à « {ssid} », puis ouvrez {url}",
    "wifi.ok": "Connecté à « {ssid} ».",
    "wifi.err.wrong_password": "Mot de passe incorrect. Vérifiez-le et réessayez.",
    "wifi.err.not_found": "« {ssid} » est hors de portée.",
    "wifi.err.no_ip": "« {ssid} » rejoint, mais la box n'a pas donné d'adresse.",
    "wifi.err.timeout": "« {ssid} » n'a pas répondu à temps.",
    "wifi.err.failed": "Impossible de se connecter à « {ssid} ».",
    "wifi.err.invalid": "Nom de réseau ou mot de passe invalide.",
    "wifi.restored": "Le cadre est revenu sur « {prev} ».",
    "wifi.saved_title": "Réseaux enregistrés",
    "wifi.forget": "Oublier",
    "wifi.forget_confirm": "Oublier « {ssid} » ? Le cadre ne s'y connectera plus tout seul.",
    "wifi.unavailable": "Les réglages Wi-Fi ne sont pas disponibles sur ce cadre.",
    "options.save_note": "La langue et la couleur sont conservées quand vous cliquez sur Enregistrer. Le mode vacances s'applique tout de suite.",
    "vacation.label": "Mode vacances",
    "vacation.hint": "Activé, la photo ne change plus et reste affichée sur le cadre.",
    "vacation.banner_title": "Mode vacances activé",
    "vacation.banner_text": "La photo ne change plus : celle du cadre reste affichée jusqu'à la reprise. « Afficher une autre photo maintenant » fonctionne toujours.",
    "vacation.resume": "Reprendre le défilement",
    "vacation.on_fb": "Mode vacances activé : la photo ne changera plus.",
    "vacation.off_fb": "Défilement des photos repris.",
    "summary.paused": "en pause (mode vacances)",
    "round.paused": "En pause",
    "maintenance.help": "La dernière photo reste affichée dans les deux cas.",
    "maintenance.reboot": "Redémarrer le cadre",
    "maintenance.reboot_desc": "Si quelque chose semble bloqué. Environ 1 minute.",
    "maintenance.shutdown": "Éteindre le cadre",
    "maintenance.shutdown_desc": "Avant de le débrancher.",
    "maintenance.reboot_confirm": "Redémarrer le cadre maintenant ?\n\nCette page sera injoignable pendant environ une minute.",
    "maintenance.shutdown_confirm": "Éteindre le cadre maintenant ?\n\nIl ne changera plus de photo jusqu'à ce qu'il soit débranché puis rebranché.",
    "maintenance.rebooting": "Redémarrage… rechargez cette page dans une minute environ.",
    "maintenance.shutting_down": "Extinction… vous pourrez débrancher le cadre dans 30 secondes environ.",

    "now.title": "En ce moment sur le cadre",
    "status.loading": "Chargement…",
    "status.ok": "Tout fonctionne",
    "status.offline": "Serveur photo injoignable",
    "status.problem": "À vérifier",
    "status.never_run": "Rien n'a encore été affiché. La première photo apparaîtra au prochain changement.",
    "status.corrupted": "Le dernier compte rendu du cadre est illisible. Essayez « Afficher une autre photo ».",
    "status.shown_at": "Affichée depuis le {date}",
    "status.taken_on": "Prise le {date}",
    "status.fallback": "Le cadre affiche une copie qu'il avait gardée, car il n'a pas pu joindre le serveur photo. Vérifiez la connexion Internet.",
    "status.no_assets": "Aucune photo à afficher. Ajoutez des photos, ou choisissez un album qui en contient.",
    "status.no_assets_link": "Aller dans Photos",
    "status.failed": "Le dernier changement de photo n'a pas abouti.",
    "status.failed_hint": "Tentative du {date}. Essayez « Afficher une autre photo ». Si cela se reproduit, consultez l'Historique.",
    "status.history_link": "Ouvrir l'Historique",
    "status.untitled": "Photo sans titre",
    "status.details": "Détails techniques",
    "status.no_preview": "Pas encore d'aperçu. Il apparaîtra au prochain changement de photo.",
    "next.refresh": "Prochaine photo vers {date}.",
    "actions.refresh": "Afficher une autre photo",
    "actions.close": "Fermer",
    "summary.title": "Vos réglages",
    "summary.photos": "Photos",
    "summary.schedule": "Changement de photo",
    "summary.software": "Logiciel",
    "summary.change": "Modifier",
    "summary.see": "Voir",
    "summary.local": "{n} photo(s) envoyée(s) sur le cadre",
    "summary.local_empty": "Aucune photo sur le cadre pour l'instant",
    "summary.immich": "Album Immich « {album} »",
    "summary.immich_none": "Aucun album Immich choisi",
    "summary.every": "Toutes les {n} min",
    "summary.all_hours": "jour et nuit",
    "summary.day_hours": "de 8 h à 22 h",
    "summary.no_hours": "jamais : toutes les heures sont désactivées",
    "summary.some_hours": "aux heures que vous avez choisies",
    "summary.version": "Version {v}",
    "summary.up_to_date": "à jour",
    "summary.update_available": "une nouvelle version est disponible",
    "summary.pinned": "maintenu sur une version antérieure",

    "photos.title": "Choisir les photos",
    "source.question": "D'où viennent les photos ?",
    "source.local.tab": "Les photos que j'envoie au cadre",
    "source.local.desc": "Depuis ce téléphone ou cet ordinateur.",
    "source.immich.tab": "Un album Immich",
    "source.immich.desc": "Depuis votre serveur de photos Immich.",
    "source.apply_note": "Ce choix prend effet quand vous enregistrez.",
    "local.title": "Photos sur le cadre",
    "local.add": "Ajouter des photos",
    "local.drop_hint": "Déposez des photos ici, ou touchez pour les choisir",
    "local.formats": "Photos de téléphone ou d'appareil photo (JPG, PNG, HEIC…), 50 Mo maximum chacune.",
    "local.select_all": "Tout sélectionner",
    "local.deselect_all": "Tout désélectionner",
    "local.delete": "Supprimer",
    "local.delete_n": "Supprimer {n}",
    "local.download": "Télécharger",
    "local.download_n": "Télécharger {n}",
    "disk.title": "Carte SD",
    "disk.photos": "Photos",
    "disk.free_short": "{free} libres",
    "disk.system": "Système",
    "disk.of": "{free} libres sur {total}",
    "disk.low": "La carte est presque pleine.",
    "local.storage": "Espace utilisé sur le cadre",
    "local.storage_title": "{free} libres, {pct} % utilisés",
    "local.storage_full": "La mémoire du cadre est presque pleine ({pct} %). Supprimez des photos avant d'en ajouter.",
    "local.delete_confirm": "Supprimer {n} photo(s) du cadre ?\n\nC'est définitif. Téléchargez-les d'abord si vous voulez en garder une copie.",
    "local.deleted": "{n} photo(s) supprimée(s).",
    "local.download_failed": "Le téléchargement n'a pas fonctionné (erreur {status}). Réessayez avec moins de photos.",
    "local.cell_label": "{name}",
    "local.upload.title": "Envoi des photos…",
    "local.upload.done_title": "Photos envoyées",
    "local.upload.uploaded": "ajoutée(s)",
    "local.upload.ignored": "ignorée(s)",
    "local.upload.reason.unsupported_format": "ce type de fichier n'est pas pris en charge",
    "local.upload.reason.too_large": "plus de 50 Mo",
    "local.upload.reason.invalid_image": "photo illisible",
    "local.upload.reason.invalid_filename": "nom de fichier invalide",
    "local.upload.reason.already_exists": "déjà sur le cadre",
    "local.upload.reason.save_failed": "enregistrement impossible (mémoire pleine ?)",
    "local.upload.reason.unknown": "refusée",
    "round.title": "Défilement",
    "round.in": "{total} photos en {dur}",
    "round.pending": "Connu au prochain changement",
    "round.never": "Aucune heure active",
    "round.aria": "{shown} photos affichées sur {total}",
    "round.reset": "Repartir de zéro",
    "round.reset_short": "Recommencer",
    "round.in_title": "Les {total} photos passent en {dur} environ",
    "round.reset_confirm": "Recommencer le défilement ? Toutes les photos pourront de nouveau passer, y compris les plus récentes.",
    "round.dur.min": "{m}\u00a0min",
    "round.dur.h": "{h}\u00a0h",
    "round.dur.d": "{d}\u00a0j",
    "round.dur.year": "plus d'un an",
    "immich.title": "Connexion à Immich",
    "immich.hint": "Adresse du serveur et clé d'accès — à régler une seule fois",
    "source.url": "Adresse du serveur Immich",
    "source.api_key": "Clé d'accès (clé API)",
    "source.api_key_tuto.summary": "Comment créer une clé d'accès dans Immich ?",
    "source.api_key_tuto.step1": "Dans Immich, cliquez sur votre avatar (en haut à droite), puis sur Account Settings.",
    "source.api_key_tuto.step2": "Ouvrez « API Keys », puis « New API Key », et nommez-la « photopainter ».",
    "source.api_key_tuto.step3": "Cochez uniquement ces autorisations :",
    "source.api_key_tuto.step3_note": "Aucune autorisation d'écriture ou d'administration n'est nécessaire.",
    "source.api_key_tuto.step4": "Cliquez sur Create, puis copiez la clé (elle n'est affichée qu'une fois).",
    "source.api_key_tuto.step5": "Collez-la ci-dessus, enregistrez, puis rechargez la liste des albums.",
    "source.album": "Album à afficher",
    "source.album_placeholder": "Choisissez un album",
    "source.reload_albums": "Recharger la liste des albums",
    "fb.albums_loading": "Chargement des albums…",
    "fb.albums_found": "{n} albums trouvés.",
    "fb.albums_fail": "Impossible de lister les albums. Ouvrez « Connexion à Immich » ci-dessous, vérifiez l'adresse et la clé, enregistrez, puis rechargez la liste.",
    "cache.title": "Copies gardées sur le cadre",
    "cache.intro": "Le cadre garde une copie légère de chaque photo de l'album : il continue de fonctionner si Immich est injoignable. Rien à régler : les copies ne libèrent de la place que si la carte se remplit, et vos photos envoyées au cadre passent toujours en premier.",
    "cache.max_size": "Espace maximum pour les copies",
    "unit.gb": "Go",
    "cache.clear": "Supprimer les copies",
    "cache.clear_help": "Vos photos restent en sécurité dans Immich.",
    "cache.clear_confirm": "Supprimer toutes les copies gardées sur le cadre ?\n\nVos photos restent dans Immich ; les prochaines seront simplement téléchargées à nouveau.",
    "cache.cleared": "Copies supprimées : {n} fichiers, {mb} Mo libérés.",
    "fb.cache_status": "Actuellement <b>{used}</b> pour {count} photos.",

    "looks.title": "Le cadre et l'aspect des photos",
    "orientation.title": "Comment le cadre est-il accroché ?",
    "orientation.help": "Choisissez le dessin qui correspond à votre cadre. Le petit ergot plein marque le même bord du cadre sur chaque dessin. Si les photos apparaissent à l'envers, choisissez l'autre dessin de même forme.",
    "orientation.o0": "En hauteur",
    "orientation.o90": "En largeur",
    "orientation.o180": "En hauteur, retourné",
    "orientation.o270": "En largeur, retourné",
    "display.compatible": "Comment les photos remplissent-elles le cadre ?",
    "display.compatible_help": "Pour les photos dans le même sens que le cadre (la plupart).",
    "display.inverted": "Photos dans l'autre sens",
    "display.inverted_help": "Par exemple une photo en largeur sur un cadre en hauteur.",
    "display.fill": "Remplir le cadre",
    "display.fill_desc": "Bords un peu rognés",
    "display.fill_inv_desc": "Une grande partie est coupée",
    "display.square": "Carré",
    "display.square_desc": "Bandes unies au-dessus et en dessous",
    "display.original": "Photo entière",
    "display.original_desc": "Rien de coupé, bandes unies",
    "display.bg_color": "Couleur des bandes",
    "display.bg_note": "Utilisée par « Carré » et « Photo entière ».",
    "display.white": "Blanc",
    "display.black": "Noir",
    "enhance.title": "Couleurs et netteté",
    "enhance.help": "L'écran couleur rend les teintes un peu ternes. Augmenter légèrement ces valeurs aide. 1,00 signifie inchangé.",
    "enhance.brightness": "Luminosité",
    "enhance.saturation": "Intensité des couleurs",
    "enhance.sharpness": "Netteté",
    "enhance.live_preview": "Enregistrer et essayer sur le cadre",
    "enhance.reset": "Revenir à 1,00",
    "enhance.live_help": "Enregistre toutes vos modifications, puis redessine la photo actuelle (environ 25 secondes).",
    "enhance.live_preview_running": "Enregistré. Le cadre redessine la photo ; regardez-le dans 25 secondes environ.",

    "schedule.title": "Quand la photo change",
    "frequency.title": "Afficher une nouvelle photo toutes les",
    "calendar.title": "À quels moments de la journée ?",
    "calendar.preset_all": "Jour et nuit",
    "calendar.preset_all_desc": "À toute heure",
    "calendar.preset_day": "En journée seulement",
    "calendar.preset_day_desc": "De 8 h à 22 h, tous les jours",
    "calendar.preset_custom": "Mes propres horaires",
    "calendar.preset_custom_desc": "Heure par heure",
    "calendar.help": "Touchez une case pour activer ou désactiver cette heure, ou glissez sur la grille pour changer tout un bloc d'un coup (sur téléphone : appui long, puis glissez). Touchez un jour ou une heure pour toute la ligne ou la colonne.",
    "calendar.all_on": "Tout activer",
    "calendar.all_off": "Tout désactiver",
    "calendar.legend_on": "La photo change",
    "calendar.legend_off": "Pas de changement",
    "calendar.scroll": "Faites glisser sur le côté pour voir toutes les heures.",
    "calendar.summary_all": "La photo peut changer à toute heure.",
    "calendar.summary_day": "La photo change de 8 h à 22 h ; le cadre reste immobile la nuit.",
    "calendar.summary_none": "Toutes les heures sont désactivées : la photo ne changera jamais d'elle-même. Activez quelques heures.",
    "calendar.summary_some": "La photo peut changer pendant {n} des 168 heures de la semaine.",
    "calendar.toggle_row": "Inverser toute la journée du {day}",
    "calendar.toggle_col": "Inverser {h} h tous les jours",
    "calendar.cell": "{day} {h} h",
    "calendar.day_mon": "Lun",
    "calendar.day_tue": "Mar",
    "calendar.day_wed": "Mer",
    "calendar.day_thu": "Jeu",
    "calendar.day_fri": "Ven",
    "calendar.day_sat": "Sam",
    "calendar.day_sun": "Dim",

    "software.title": "Logiciel",
    "updates.title": "Mises à jour",
    "updates.running": "Version installée : <b>{v}</b>",
    "updates.auto": "Mettre à jour automatiquement chaque nuit à 2 h",
    "updates.auto_help": "Activé : le cadre installe lui-même les nouvelles versions la nuit. Désactivé : il vérifie seulement, et vous prévient ici.",
    "updates.up_to_date": "Le cadre est à jour",
    "updates.checked_at": "Dernière vérification le {date}.",
    "updates.never_checked": "Pas encore vérifié",
    "updates.available": "Une nouvelle version est disponible : {v}",
    "accent.label": "Couleur",
    "accent.help": "Couleur des boutons et des sélections de cette page. Cliquez sur Enregistrer pour la garder.",
    "accent.lime": "Lime",
    "accent.mint": "Menthe",
    "accent.teal": "Turquoise",
    "accent.sky": "Bleu ciel",
    "accent.blue": "Bleu",
    "accent.violet": "Violet",
    "accent.pink": "Rose",
    "accent.red": "Rouge",
    "accent.orange": "Orange",
    "accent.yellow": "Jaune",
    "updates.checking": "Recherche d'une nouvelle version…",
    "updates.updating": "Installation de la nouvelle version…",
    "updates.check": "Rechercher des mises à jour",
    "updates.apply": "Installer la nouvelle version",
    "updates.apply_confirm": "Installer la version {v} maintenant ?\n\nLa page de réglages sera indisponible une à deux minutes, puis se rechargera d'elle-même. La photo affichée n'est pas concernée.",
    "updates.apply_latest": "Revenir à la dernière version",
    "updates.apply_latest_confirm": "Revenir à la dernière version ({v}) ?\n\nLe cadre installera la version la plus récente et reprendra ses mises à jour automatiques. La page de réglages sera indisponible une à deux minutes, puis se rechargera d'elle-même.",
    "updates.pinned": "Maintenu sur la version {n} ({date})",
    "updates.pinned_sub": "Les mises à jour automatiques sont suspendues jusqu'à ce que vous choisissiez « Revenir à la dernière version ».",
    "updates.version_label": "Version {n} — {date}",
    "updates.version_current": " (en service)",
    "updates.versions.title": "Revenir à une version précédente",
    "updates.versions.hint": "Si une nouvelle version pose problème",
    "updates.versions.help": "Le cadre reste alors sur cette version et ne se met plus à jour automatiquement, jusqu'à ce que vous choisissiez « Revenir à la dernière version ».",
    "updates.versions.label": "Version à restaurer",
    "updates.versions.restore": "Restaurer cette version",
    "updates.versions.loading": "Chargement de la liste des versions…",
    "updates.versions.empty": "Aucune version antérieure n'est encore disponible.",
    "updates.versions.unreachable": "Impossible de joindre GitHub pour lister les versions antérieures. Vérifiez la connexion Internet et réessayez plus tard.",
    "updates.versions.error": "Impossible de charger la liste des versions ({err}).",
    "updates.versions.confirm": "Restaurer « {label} » ?\n\nLe cadre installera cette version antérieure et restera dessus : il ne se mettra plus à jour automatiquement tant que vous n'aurez pas cliqué sur « Revenir à la dernière version ». La page de réglages sera indisponible une à deux minutes, puis se rechargera d'elle-même.",
    "updates.not_installed": "Le programme de mise à jour n'est pas encore installé sur ce cadre. Relancez le script d'installation (install.sh) pour l'activer.",
    "updates.msg.fetch_failed": "Impossible de joindre GitHub pour vérifier les mises à jour (pas de connexion Internet ?). Le cadre réessaiera cette nuit.",
    "updates.msg.updated": "La dernière mise à jour s'est bien installée ({date}).",
    "updates.msg.rolled_back": "La nouvelle version n'a pas passé son autotest : la version précédente a été remise en place. Rien à faire de votre côté.",
    "updates.msg.lock_busy": "Le cadre était occupé à changer de photo : la mise à jour a été reportée. Réessayez dans quelques minutes.",
    "updates.msg.rollback_failed": "La mise à jour a échoué et la version précédente n'a pas pu être remise en place automatiquement. Le cadre a besoin d'aide : copiez l'Historique et envoyez-le à la personne qui a installé le cadre.",
    "updates.msg.no_source_clone": "Le programme de mise à jour ne trouve pas sa copie du logiciel. Relancez le script d'installation (install.sh).",
    "updates.msg.error": "Le programme de mise à jour a signalé un problème. Consultez l'Historique.",
    "updates.already_running": "Une vérification ou une mise à jour est déjà en cours…",
    "updates.start_failed": "Le démarrage a échoué : {err}",
    "updates.check_done": "Vérification terminée.",
    "updates.check_timeout": "La vérification prend plus de temps que prévu ; le résultat s'affichera ici plus tard.",
    "updates.overlay_title": "Mise à jour",
    "updates.overlay_wait": "Installation en cours. Cette page se rechargera d'elle-même une fois terminé, en général en une à deux minutes. Merci de ne pas débrancher le cadre.",
    "updates.overlay_offline": "La page de réglages redémarre… c'est normal.",
    "updates.overlay_done": "✓ Terminé. Rechargement de la page…",
    "updates.overlay_uptodate": "Rien à installer : le cadre est déjà à jour.",
    "updates.overlay_timeout": "Cela prend plus de temps que prévu. Rechargez cette page dans quelques minutes pour voir le résultat.",
    "updates.elapsed": "Temps écoulé : {t}",

    "logs.title": "Historique",
    "logs.help": "Tout ce que le cadre a fait récemment, du plus récent au plus ancien, conservé 14 jours. Si vous avez besoin d'aide, copiez-le et envoyez-le à la personne qui a installé le cadre.",
    "logs.loadmore": "Afficher les plus anciens",
    "logs.clear": "Effacer l'historique",
    "logs.cleared": "Historique effacé.",
    "logs.no_logs": "(rien pour l'instant)",
    "logs.loading": "Chargement…",
    "logs.no_more": "L'historique est affiché en entier.",
    "logs.confirm_clear": "Effacer tout l'historique ? C'est définitif.",

    "save.region": "Enregistrement",
    "save": "Enregistrer",
    "save.discard": "Annuler",
    "save.dirty_in": "Pas encore enregistré : {list}",
    "save.clean": "Tout est enregistré",
    "save.discard_confirm": "Annuler vos modifications non enregistrées ({list}) ? Les réglages reviennent à ce qui est enregistré sur le cadre.",
    "save.discarded": "Modifications annulées.",
    "save.leave": "Vous avez des modifications non enregistrées.",
    "save.part.language": "Langue et couleur",
    "fb.saved": "Enregistré.",
    "fb.saving": "Enregistrement…",
    "fb.working": "En cours…",
    "fb.error": "Un problème est survenu : {err}. Vérifiez que le cadre est allumé et connecté, puis réessayez.",
    "fb.refresh_started": "Une nouvelle photo arrive. Elle apparaîtra sur le cadre dans 25 secondes environ.",
    "fb.refresh_new_photo": "Une nouvelle photo apparaîtra dans 25 secondes environ.",
    "fb.refresh_redraw": "La photo est redessinée avec les nouveaux réglages (environ 25 secondes).",
    "fb.load_error": "Impossible de charger les réglages ({err}). Vérifiez que le cadre est allumé, puis rechargez cette page.",
  },
};

// The server stamps the saved language / colour on <html> (no flash on load).
let currentLang = document.documentElement.lang === "fr" ? "fr" : "en";
let currentInterval = 15;
let currentRotation = 0;
let currentBg = "white";
let savedConfig = null;       // last GET /api/config, used by Discard
let initialPatch = null;      // collectPatch() at last load/save, for dirty diff
let lastStatus = null;        // last /api/status payload
let lastUpdate = null;        // last /api/update payload
let updateBusy = false;       // true while a check/apply poll loop runs
let allowUnload = false;      // set before a programmatic reload
let vacation = false;         // scheduling.paused as saved on the frame

const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function t(key, vars = {}) {
  const dict = I18N[currentLang] || I18N.en;
  let s = dict[key] || I18N.en[key] || key;
  for (const [k, v] of Object.entries(vars)) s = s.replaceAll("{" + k + "}", v);
  return s;
}

function applyI18n() {
  document.documentElement.lang = currentLang;
  $$("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  $$("[data-i18n-title]").forEach(el => { el.title = t(el.dataset.i18nTitle); });
  if (typeof renderWifiButton === "function") renderWifiButton();
  $("#lang-select").value = currentLang;
  setDocTitle();
}

async function jget(url) { const r = await fetch(url, { cache: "no-store" }); if (!r.ok) throw new Error(`${url} → ${r.status}`); return r.json(); }
async function jpost(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  if (!r.ok) { const txt = await r.text(); throw new Error(`${url} → ${r.status} ${txt}`); }
  return r.json();
}
// POST that never throws on HTTP errors: returns {ok, status, body}.
async function jpostRaw(url, body) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
  const data = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body: data };
}
const sleep = (ms) => new Promise(res => setTimeout(res, ms));

function locale() { return currentLang === "fr" ? "fr-FR" : "en-GB"; }
function fmtSeconds(s) { s = Math.round(s); if (s < 60) return s + " s"; return Math.floor(s/60) + " min " + (s%60) + " s"; }
function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" });
}
function fmtDay(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleDateString(locale(), { dateStyle: "long" });
}
function fmtTime(iso) {
  const d = new Date(iso);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay ? d.toLocaleTimeString(locale(), { timeStyle: "short" }) : fmtDate(iso);
}
function fmtBytes(b) {
  const u = currentLang === "fr" ? ["o", "Ko", "Mo", "Go"] : ["B", "KB", "MB", "GB"];
  const num = (v, d) => v.toLocaleString(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });
  if (b < 1024) return b + " " + u[0];
  if (b < 1024*1024) return num(b/1024, 1) + " " + u[1];
  if (b < 1024*1024*1024) return num(b/1024/1024, 1) + " " + u[2];
  return num(b/1024/1024/1024, 2) + " " + u[3];
}

function escapeHtml(str) {
  if (str == null) return "";
  return String(str).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" }[c]));
}

// Feedback next to the control that triggered it. `kind`: "ok" | "error" | undefined.
function setFeedback(el, text, kind) {
  if (!el) return;
  el.textContent = text || "";
  el.classList.toggle("is-error", kind === "error" || kind === true);
  el.classList.toggle("is-ok", kind === "ok");
}
function errText(e) { return t("fb.error", { err: e && e.message ? e.message : String(e) }); }

// ======================================================================
// Routing — one view at a time, kept in the URL hash
// ======================================================================
const VIEWS = ["now", "photos", "looks", "schedule", "software", "history"];
const VIEW_ALIASES = { system: "software" };   // older bookmarks

function currentView() {
  let h = location.hash.replace(/^#/, "");
  h = VIEW_ALIASES[h] || h;
  return VIEWS.includes(h) ? h : "now";
}

function setDocTitle() {
  document.title = t("nav." + currentView()) + " · photopainter";
}

function route(userInitiated) {
  const v = currentView();
  $$(".view").forEach(el => { el.hidden = el.dataset.view !== v; });
  $$(".nav-item[data-view], .menu-item[data-view]").forEach(a => {
    if (a.dataset.view === v) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  // On phones, Software and History sit behind "More".
  $(".nav-more").classList.toggle("is-current", v === "software" || v === "history");
  closePopovers();
  setDocTitle();
  if (userInitiated) {
    window.scrollTo({ top: 0, behavior: "auto" });
    const title = document.querySelector(`#view-${v} .view-title`);
    if (title) title.focus({ preventScroll: true });
  }
}
window.addEventListener("hashchange", () => route(true));

// ======================================================================
// Now showing
// ======================================================================
const STATUS_OK = new Set(["success", "success_fallback"]);

function statusNeedsAttention(s) {
  return !!s && s.status !== "never_run" && !STATUS_OK.has(s.status);
}

const ICON = (id) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;

function statusPill(kind, text) {
  const icon = kind === "ok" ? "i-ok" : kind === "offline" ? "i-wifi-off" : "i-alert";
  const cls = kind === "ok" ? "is-ok" : kind === "offline" ? "is-warn" : "is-error";
  return `<p class="status-pill ${cls}">${ICON(icon)}<span>${escapeHtml(text)}</span></p>`;
}

// The preview PNG is written by the cycle only after the e-paper panel has
// finished refreshing (~30-60 s). A new status timestamp therefore means a new
// preview is ready: reload it whenever the timestamp moves, whatever triggered
// the cycle (button, save, schedule).
let lastStatusTs = null;
function renderStatus(s) {
  const ts = s && s.timestamp;
  if (ts && lastStatusTs !== null && ts !== lastStatusTs) showPreview();
  if (ts) lastStatusTs = ts;
  lastStatus = s;
  const body = $("#status-body");
  const next = $("#next-refresh");
  next.textContent = "";
  $("#status-tech").innerHTML = "";
  if (!s) { body.innerHTML = `<p class="status-line">${t("status.loading")}</p>`; renderBadges(); return; }
  if (s.status === "never_run") {
    body.innerHTML = `<p class="status-msg">${t("status.never_run")}</p>`;
    renderBadges(); return;
  }
  if (s.status === "corrupted") {
    body.innerHTML = statusPill("error", t("status.problem")) + `<p class="status-msg">${t("status.corrupted")}</p>`;
    renderBadges(); return;
  }

  const d = s.durations || {};
  const tech = `fetch ${fmtSeconds(d.fetch_list||0)} · download ${fmtSeconds(d.download||0)} · process ${fmtSeconds(d.process||0)} · display ${fmtSeconds(d.display||0)}`;
  const techBlock = `
    <details class="status-tech">
      <summary>${t("status.details")}</summary>
      <p>status: ${escapeHtml(s.status)}<br>${s.filename ? "" : "asset: " + escapeHtml(s.asset_id || "—") + "<br>"}${tech}</p>
    </details>`;

  if (STATUS_OK.has(s.status)) {
    const name = s.filename ? escapeHtml(s.filename) : escapeHtml(s.asset_id ? s.asset_id.slice(0, 8) : t("status.untitled"));
    const taken = s.date_taken ? `<p class="status-line">${t("status.taken_on", { date: escapeHtml(fmtDay(s.date_taken)) })}</p>` : "";
    const offline = s.status === "success_fallback";
    body.innerHTML = `
      ${offline ? statusPill("offline", t("status.offline")) : statusPill("ok", t("status.ok"))}
      <p class="status-name">${name}</p>
      ${taken}
      <p class="status-line">${t("status.shown_at", { date: escapeHtml(fmtDate(s.timestamp)) })}</p>
      ${offline ? `<p class="status-line">${t("status.fallback")}</p>` : ""}`;
  } else if (s.status === "no_assets") {
    body.innerHTML = statusPill("error", t("status.problem"))
      + `<p class="status-msg">${t("status.no_assets")}</p>`
      + `<p class="status-more"><a class="link" href="#photos">${t("status.no_assets_link")}</a></p>`;
  } else {
    body.innerHTML = statusPill("error", t("status.problem")) + `
      <p class="status-msg">${t("status.failed")}</p>
      <p class="status-line">${t("status.failed_hint", { date: escapeHtml(fmtDate(s.timestamp)) })}</p>
      <p class="status-more"><a class="link" href="#history">${t("status.history_link")}</a></p>`;
  }

  $("#status-tech").innerHTML = techBlock;
  if (s.timestamp && currentInterval && !vacation) {
    const nextAt = nextPhotoAt(s.timestamp);
    if (nextAt && nextAt > new Date()) next.textContent = t("next.refresh", { date: fmtTime(nextAt.toISOString()), interval: currentInterval });
  }
  renderBadges();
}

// Poll /api/status until a cycle newer than `sinceTs` has finished (or the
// timeout). renderStatus() then reloads the preview by itself.
async function waitForNewCycle(sinceTs, timeoutMs = 240000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 4000));
    try {
      const s = await jget("/api/status");
      renderStatus(s);
      if (s && s.timestamp && s.timestamp !== sinceTs) return true;
    } catch (e) { /* keep waiting */ }
  }
  return false;
}

async function showPreview() {
  const img = $("#preview"), empty = $("#preview-empty");
  try {
    const r = await fetch("/api/preview?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) throw new Error("preview " + r.status);
    const blob = await r.blob();
    // Revoke any previous objectURL so we don't leak memory across reloads.
    if (img.dataset.blobUrl) URL.revokeObjectURL(img.dataset.blobUrl);
    const url = URL.createObjectURL(blob);
    img.dataset.blobUrl = url;
    img.src = url;
    img.alt = (lastStatus && lastStatus.filename) || t("now.title");
    img.style.display = "block";
    empty.style.display = "none";
  } catch (e) {
    img.style.display = "none";
    empty.style.display = "flex";
    empty.textContent = t("status.no_preview");
  }
}

// "At a glance" rows on the landing view: current (possibly unsaved) state
// of each area, with a link to change it.
function renderSummary() {
  const src = getRadio("source-active") || "immich";
  const photos = $("#sum-photos");
  let photosWarn = false;
  if (src === "local") {
    const n = localState.files.length;
    photos.textContent = n ? t("summary.local", { n }) : t("summary.local_empty");
    photosWarn = n === 0;
  } else {
    const sel = $("#immich-album");
    const opt = sel.selectedOptions && sel.selectedOptions[0];
    if (sel.value && opt) photos.textContent = t("summary.immich", { album: opt.textContent });
    else if (sel.value) photos.textContent = t("summary.immich", { album: sel.value });
    else { photos.textContent = t("summary.immich_none"); photosWarn = true; }
  }
  photos.classList.toggle("is-error", photosWarn);

  const on = activeHours.reduce((acc, row) => acc + row.filter(Boolean).length, 0);
  const preset = detectPreset();
  const when = preset === "all" ? t("summary.all_hours") : preset === "day" ? t("summary.day_hours")
    : on === 0 ? t("summary.no_hours") : t("summary.some_hours", { n: on });
  const sched = $("#sum-schedule");
  sched.textContent = vacation ? t("summary.paused") : t("summary.every", { n: currentInterval }) + ", " + when;
  sched.classList.toggle("is-error", vacation || on === 0);

  const sw = $("#sum-software");
  const u = lastUpdate;
  if (!u) { sw.textContent = "—"; sw.classList.remove("is-error"); return; }
  let txt = t("summary.version", { v: u.running_version || "—" });
  if (u.pinned) txt += " · " + t("summary.pinned");
  else if (u.available) txt += " · " + t("summary.update_available");
  else if (u.checked_at) txt += " · " + t("summary.up_to_date");
  sw.textContent = txt;
  sw.classList.toggle("is-error", updateNeedsHelp(u));
}

// ======================================================================
// Attention badges in the navigation
// ======================================================================
function updateNeedsHelp(u) {
  if (!u || u.updater_installed === false) return false;
  return u.state === "error" || u.message === "rollback_failed" || u.message === "no_source_clone";
}

function setBadge(view, kind) {
  $$(`[data-badge-for="${view}"]`).forEach(el => {
    el.hidden = !kind;
    el.textContent = kind ? t("badge." + kind) : "";
    el.classList.toggle("is-problem", kind === "problem");
    el.classList.toggle("is-unsaved", kind === "unsaved");
    // "Not saved" is long: shown as an amber dot (text kept for screen readers).
    el.title = kind ? t("badge." + kind) : "";
  });
}

function renderBadges() {
  const dirty = new Set(dirtySections());
  const u = lastUpdate || {};
  const src = getRadio("source-active");
  const photosProblem = src === "immich" && !$("#immich-album").value && !!initialPatch;
  setBadge("now", statusNeedsAttention(lastStatus) ? "problem" : null);
  setBadge("photos", dirty.has("photos") ? "unsaved" : photosProblem ? "problem" : null);
  setBadge("looks", dirty.has("looks") ? "unsaved" : null);
  setBadge("schedule", dirty.has("schedule") ? "unsaved" : null);
  const updAvail = u.available && !u.pinned && u.updater_installed !== false && u.state !== "updating";
  const sw = updateNeedsHelp(u) ? "problem" : dirty.has("software") ? "unsaved" : updAvail ? "update" : null;
  setBadge("software", sw);
  setBadge("history", null);
  setBadge("more", sw);
}

// ======================================================================
// Settings form state
// ======================================================================
function renderPills(containerId, values, current, suffix, setter) {
  const c = $("#" + containerId);
  c.innerHTML = "";
  for (const v of values) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = v + (suffix || "");
    b.dataset.value = v;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(v === current));
    if (v === current) b.classList.add("active");
    b.onclick = () => {
      setter(v);
      c.querySelectorAll("button").forEach(x => {
        const on = +x.dataset.value === v;
        x.classList.toggle("active", on);
        x.setAttribute("aria-checked", String(on));
      });
      updateDirty();
    };
    c.appendChild(b);
  }
}

// Frame orientation as drawings of the frame on the wall (radio semantics).
function renderOrientation(values, current) {
  const c = $("#rotation-buttons");
  c.innerHTML = "";
  for (const v of values) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "picto-body";
    b.dataset.value = v;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(v === current));
    const label = I18N.en["orientation.o" + v] ? t("orientation.o" + v) : v + "°";
    b.innerHTML = `<svg class="picto-svg" aria-hidden="true"><use href="#o-${v}"/></svg>`
      + `<span class="picto-title">${escapeHtml(label)}</span><span class="picto-desc">${v}°</span>`;
    b.onclick = () => {
      currentRotation = v;
      c.querySelectorAll("button").forEach(x => x.setAttribute("aria-checked", String(+x.dataset.value === v)));
      updateDirty();
    };
    c.appendChild(b);
  }
}

function bindBg(current) {
  currentBg = current;
  const paint = () => $("#bg-buttons").querySelectorAll("button").forEach(x => {
    const on = x.dataset.value === currentBg;
    x.classList.toggle("active", on);
    x.setAttribute("aria-pressed", String(on));
  });
  $("#bg-buttons").querySelectorAll("button").forEach(b => {
    b.onclick = () => { currentBg = b.dataset.value; paint(); updateDirty(); };
  });
  paint();
}

function setRadio(name, value) { $$(`input[name="${name}"]`).forEach(i => { i.checked = (i.value === value); }); }
function getRadio(name) { const sel = document.querySelector(`input[name="${name}"]:checked`); return sel ? sel.value : null; }

function collectPatch() {
  const activeSourceRadio = document.querySelector('input[name="source-active"]:checked');
  return {
    sources: {
      active: activeSourceRadio ? activeSourceRadio.value : "immich",
      immich: {
        base_url: $("#immich-url").value.trim(),
        api_key: $("#immich-api-key").value.trim(),
        album_id: $("#immich-album").value,
      },
    },
    display: {
      rotation: currentRotation,
      compatible_mode: getRadio("compatible_mode") || "fill",
      inverted_mode: getRadio("inverted_mode") || "original",
      background_color: currentBg,
      brightness: parseFloat($("#brightness").value),
      saturation: parseFloat($("#saturation").value),
      sharpness: parseFloat($("#sharpness").value),
    },
    scheduling: {
      refresh_interval_minutes: currentInterval,
      // Send a deep copy so toggling cells after a save doesn't mutate the patch.
      active_hours: activeHours.map(row => row.slice()),
    },
    ui: { language: currentLang, accent: currentAccent },
    updates: { auto: $("#updates-auto").checked },
  };
}

// Which view owns each top-level config section (for badges + the save bar).
const SECTION_VIEW = { sources: "photos", display: "looks", scheduling: "schedule", updates: "software", ui: "language" };

function dirtySections() {
  if (!initialPatch) return [];
  const cur = collectPatch();
  const out = [];
  for (const k of Object.keys(cur)) {
    if (JSON.stringify(cur[k]) !== JSON.stringify(initialPatch[k])) {
      const v = SECTION_VIEW[k] || k;
      if (!out.includes(v)) out.push(v);
    }
  }
  return out;
}

function sectionName(v) { return v === "language" ? t("save.part.language") : t("nav." + v); }

function markSaved() {
  initialPatch = JSON.parse(JSON.stringify(collectPatch()));
  updateDirty();
}

function updateDirty() {
  renderRound();   // the cycle duration follows the schedule being edited
  const bar = $("#save-bar");
  const btn = $("#btn-save");
  const state = $("#save-state");
  const sections = dirtySections();
  const dirty = sections.length > 0;
  btn.disabled = !dirty;
  btn.classList.toggle("dirty", dirty);
  bar.classList.toggle("is-dirty", dirty);
  if (!initialPatch) { state.textContent = ""; state.classList.remove("is-clean"); }
  else if (dirty) {
    state.textContent = t("save.dirty_in", { list: sections.map(sectionName).join(", ") });
    state.classList.remove("is-clean");
  } else {
    state.textContent = t("save.clean");
    state.classList.add("is-clean");
  }
  renderBadges();
  renderSummary();
  renderCalSummary();
}

// Briefly show the bar on phones (where it hides when clean) to confirm a save.
function flashSaveBar() {
  const bar = $("#save-bar");
  bar.classList.add("is-flash");
  clearTimeout(flashSaveBar.timer);
  flashSaveBar.timer = setTimeout(() => {
    bar.classList.remove("is-flash");
    setFeedback($("#save-feedback"), "");
  }, 6000);
}

window.addEventListener("beforeunload", (e) => {
  if (allowUnload || dirtySections().length === 0) return;
  e.preventDefault();
  e.returnValue = t("save.leave");
  return e.returnValue;
});

// ======================================================================
// Activity calendar
// ======================================================================
const DAY_KEYS = ["calendar.day_mon", "calendar.day_tue", "calendar.day_wed",
                  "calendar.day_thu", "calendar.day_fri", "calendar.day_sat",
                  "calendar.day_sun"];
let activeHours = Array.from({ length: 7 }, () => Array(24).fill(true));

function renderCalendar() {
  const root = $("#calendar");
  // Keep keyboard focus on the same control across re-renders.
  const focused = document.activeElement && root.contains(document.activeElement)
    ? document.activeElement.dataset.key : null;
  root.innerHTML = "";
  const corner = document.createElement("div");
  corner.className = "cal-corner";
  root.appendChild(corner);
  // Hour header — click toggles the whole column
  for (let h = 0; h < 24; h++) {
    const c = document.createElement("button");
    c.type = "button";
    c.className = "cal-hour";
    c.textContent = String(h);
    c.dataset.key = "h" + h;
    c.title = t("calendar.toggle_col", { h });
    c.setAttribute("aria-label", c.title);
    c.onclick = ((hour) => () => toggleColumn(hour))(h);
    root.appendChild(c);
  }
  // 7 rows
  for (let d = 0; d < 7; d++) {
    const dayName = t(DAY_KEYS[d]);
    const day = document.createElement("button");
    day.type = "button";
    day.className = "cal-day";
    day.textContent = dayName;
    day.dataset.key = "d" + d;
    day.title = t("calendar.toggle_row", { day: dayName });
    day.setAttribute("aria-label", day.title);
    day.onclick = ((dayIdx) => () => toggleRow(dayIdx))(d);
    root.appendChild(day);
    for (let h = 0; h < 24; h++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cal-cell";
      cell.dataset.d = d;
      cell.dataset.h = h;
      cell.dataset.key = `c${d}-${h}`;
      cell.setAttribute("aria-label", t("calendar.cell", { day: dayName, h }));
      cell.setAttribute("aria-pressed", String(!!activeHours[d][h]));
      if (activeHours[d][h]) cell.classList.add("active");
      cell.onclick = () => {
        if (calDrag.swallowClick) { calDrag.swallowClick = false; return; }
        activeHours[d][h] = !activeHours[d][h];
        cell.classList.toggle("active", activeHours[d][h]);
        cell.setAttribute("aria-pressed", String(activeHours[d][h]));
        updateDirty();
      };
      root.appendChild(cell);
    }
  }
  if (focused) {
    const el = root.querySelector(`[data-key="${focused}"]`);
    if (el) el.focus();
  }
}

// ----- Drag to paint a rectangle of hours -----
// The first square decides the action (UX convention of When2meet / Google
// Calendar availability): starting on an "off" square switches the whole
// rectangle on, starting on an "on" square switches it off. Squares already
// in the target state stay as they are (no checkerboard). The rectangle is
// previewed live and applied on release; Esc cancels. Mouse/pen: drag right
// away. Touch: long-press (~350 ms) then drag, so a plain swipe still scrolls
// the grid sideways.
const calDrag = { active: false, armed: false, start: null, cur: null, mode: true, timer: null, x: 0, y: 0, swallowClick: false };

function calCellAt(x, y) {
  const el = document.elementFromPoint(x, y);
  return el && el.classList && el.classList.contains("cal-cell") && $("#calendar").contains(el) ? el : null;
}
function calRect() {
  const a = calDrag.start, b = calDrag.cur || calDrag.start;
  return { d0: Math.min(a.d, b.d), d1: Math.max(a.d, b.d), h0: Math.min(a.h, b.h), h1: Math.max(a.h, b.h) };
}
function calPreview() {
  const r = calDrag.active ? calRect() : null;
  $$("#calendar .cal-cell").forEach(c => {
    const d = +c.dataset.d, h = +c.dataset.h;
    const inside = r && d >= r.d0 && d <= r.d1 && h >= r.h0 && h <= r.h1;
    c.classList.toggle("drag-on", !!inside && calDrag.mode);
    c.classList.toggle("drag-off", !!inside && !calDrag.mode);
  });
}
function calBegin() {
  calDrag.active = true;
  $("#calendar").classList.add("is-dragging");
  calPreview();
}
function calEnd(apply) {
  clearTimeout(calDrag.timer);
  const wasActive = calDrag.active;
  if (wasActive && apply) {
    const r = calRect();
    for (let d = r.d0; d <= r.d1; d++) for (let h = r.h0; h <= r.h1; h++) activeHours[d][h] = calDrag.mode;
  }
  calDrag.active = false; calDrag.armed = false; calDrag.start = calDrag.cur = null;
  $("#calendar").classList.remove("is-dragging");
  if (wasActive) {
    // The pointerup is followed by a click on the start square: ignore it.
    calDrag.swallowClick = true;
    setTimeout(() => { calDrag.swallowClick = false; }, 400);
    renderCalendar();
    syncPresetUI(false);
    updateDirty();
  }
}
function setupCalendarDrag() {
  const root = $("#calendar");
  root.addEventListener("pointerdown", (e) => {
    const cell = e.target.closest(".cal-cell");
    if (!cell || e.button > 0) return;
    const d = +cell.dataset.d, h = +cell.dataset.h;
    Object.assign(calDrag, { armed: true, active: false, start: { d, h }, cur: { d, h },
                             mode: !activeHours[d][h], x: e.clientX, y: e.clientY });
    if (e.pointerType === "touch") {
      calDrag.timer = setTimeout(() => { if (calDrag.armed) { calBegin(); if (navigator.vibrate) navigator.vibrate(10); } }, 350);
    } else {
      e.preventDefault();   // no text selection / focus jump while dragging
    }
  });
  window.addEventListener("pointermove", (e) => {
    if (!calDrag.armed) return;
    if (!calDrag.active) {
      const moved = Math.hypot(e.clientX - calDrag.x, e.clientY - calDrag.y) > 6;
      if (!moved) return;
      if (e.pointerType === "touch") { calEnd(false); return; }   // a swipe: let the grid scroll
      calBegin();
    }
    const cell = calCellAt(e.clientX, e.clientY);
    if (cell) {
      const d = +cell.dataset.d, h = +cell.dataset.h;
      if (!calDrag.cur || calDrag.cur.d !== d || calDrag.cur.h !== h) { calDrag.cur = { d, h }; calPreview(); }
    }
  });
  window.addEventListener("pointerup", () => { if (calDrag.armed) calEnd(true); });
  window.addEventListener("pointercancel", () => { if (calDrag.armed) calEnd(false); });
  // Once a touch drag has started, stop the page / grid from scrolling.
  root.addEventListener("touchmove", (e) => { if (calDrag.active) e.preventDefault(); }, { passive: false });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && calDrag.armed) { calEnd(false); calPreview(); }
  });
  // Touch long-press would otherwise open the context menu / text callout.
  root.addEventListener("contextmenu", (e) => { if (e.target.closest(".cal-cell")) e.preventDefault(); });
}

const isDaytime = (row) => row.every((on, h) => on === (h >= 8 && h < 22));

// Which quick choice matches the current hours: "all", "day" or "custom".
function detectPreset() {
  if (activeHours.every(row => row.every(Boolean))) return "all";
  if (activeHours.every(isDaytime)) return "day";
  return "custom";
}

// Show the hour grid only for "My own hours"; the grid is a power tool.
function syncPresetUI(fromData) {
  if (fromData) setRadio("hours-preset", detectPreset());
  $("#calendar-custom").hidden = getRadio("hours-preset") !== "custom";
}

function renderCalSummary() {
  const el = $("#cal-summary");
  if (!el) return;
  const on = activeHours.reduce((acc, row) => acc + row.filter(Boolean).length, 0);
  const preset = detectPreset();
  el.textContent = preset === "all" ? t("calendar.summary_all")
    : preset === "day" ? t("calendar.summary_day")
    : on === 0 ? t("calendar.summary_none")
    : t("calendar.summary_some", { n: on });
  el.classList.toggle("is-error", on === 0);
}

function toggleRow(d) {
  // If every cell in the row is already active, clear it; otherwise set it.
  const allOn = activeHours[d].every(Boolean);
  const target = !allOn;
  for (let h = 0; h < 24; h++) activeHours[d][h] = target;
  renderCalendar();
  updateDirty();
}

function toggleColumn(h) {
  const allOn = activeHours.every(row => row[h]);
  const target = !allOn;
  for (let d = 0; d < 7; d++) activeHours[d][h] = target;
  renderCalendar();
  updateDirty();
}

function setAllCalendar(value) {
  activeHours = Array.from({ length: 7 }, () => Array(24).fill(value));
  renderCalendar();
  updateDirty();
}

function setDaytimeCalendar() {
  // Active from 8:00 to 22:00 (cells 8..21), every day.
  activeHours = Array.from({ length: 7 }, () => Array.from({ length: 24 }, (_, h) => h >= 8 && h < 22));
  renderCalendar();
  updateDirty();
}

function bindDirtyInputs() {
  ["#immich-url", "#immich-api-key", "#immich-album",
   "#brightness", "#saturation", "#sharpness", "#updates-auto"].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener("input", updateDirty);
    if (el) el.addEventListener("change", updateDirty);
  });
  $$('input[type="radio"]').forEach(r => r.addEventListener("change", updateDirty));
}

// ======================================================================
// Immich, cache, rotation
// ======================================================================
async function loadAlbums(autoSelect) {
  const fb = $("#albums-feedback");
  setFeedback(fb, t("fb.albums_loading"));
  try {
    const data = await jget("/api/sources/immich/albums");
    const sel = $("#immich-album");
    const keep = autoSelect || sel.value || data.selected || "";
    sel.innerHTML = "";
    const ph = document.createElement("option");
    ph.value = "";
    ph.dataset.i18n = "source.album_placeholder";
    ph.textContent = t("source.album_placeholder");
    sel.appendChild(ph);
    for (const a of data.albums) {
      const o = document.createElement("option");
      o.value = a.id; o.textContent = `${a.name} (${a.count})`;
      sel.appendChild(o);
    }
    sel.value = keep;
    if (sel.value !== keep) sel.value = data.selected || "";
    setFeedback(fb, t("fb.albums_found", { n: data.albums.length }), "ok");
  } catch (e) {
    setFeedback(fb, t("fb.albums_fail", { err: e.message }), "error");
  }
  updateDirty();
}

async function loadCacheInfo() {
  try {
    const c = await jget("/api/cache/info");
    $("#cache-info").innerHTML = t("fb.cache_status", {
      used: fmtBytes(c.used_bytes),
      count: c.file_count,
    });
  } catch (e) { $("#cache-info").textContent = "✗ " + e.message; }
}

// ----- "Photo cycle" (sidebar on desktop, "More" menu on phones) -----
// Progress of the current round for the saved source, and how long the
// photos take to go by with the schedule being edited (unsaved values too).
let roundInfo = null;   // /api/rotation "current": {shown, skipped, total}
async function loadRotation() {
  try { roundInfo = (await jget("/api/rotation")).current || null; } catch (e) { return; }
  renderRound();
}

// Mirror of scheduler.should_refresh_now: from startMs, a change fires at the
// first active moment, then every `interval` minutes while the hour is active
// (an inactive hour is skipped to the next active one). Returns the minutes
// covered by `count` photos (first change → end of the last photo's turn),
// or null when no hour of the week is active.
// When the next photo should show up, as the frame will actually do it:
// cron ticks every minute, the scheduler fires once (interval - 60 s) has
// elapsed since the last photo (scheduler.SCHEDULER_TOLERANCE_SECONDS), only
// in an active hour, and drawing takes about a minute. Uses the settings
// saved on the frame, not unsaved edits.
function nextPhotoAt(tsIso) {
  const MIN = 60e3, HOUR = 3600e3;
  const sch = (savedConfig && savedConfig.scheduling) || {};
  const interval = sch.refresh_interval_minutes || currentInterval;
  const hours = sch.active_hours || activeHours;
  if (!interval || !hours || !hours.some(row => row.some(Boolean))) return null;
  let tick = Math.ceil((new Date(tsIso).getTime() + interval * MIN - MIN) / MIN) * MIN;
  const active = ms => { const d = new Date(ms); return hours[(d.getDay() + 6) % 7][d.getHours()]; };
  for (let guard = 0; !active(tick); guard++) {
    if (guard > 200) return null;
    tick = Math.floor(tick / HOUR) * HOUR + HOUR;  // next whole hour, DST-safe
  }
  return new Date(tick + MIN);
}

function cycleMinutes(count, intervalMin, hours, startMs) {
  if (!count || !(intervalMin > 0)) return 0;
  if (!hours.some(row => row.some(Boolean))) return null;
  const HOUR = 3600e3, step = intervalMin * 60e3;
  const active = ms => { const d = new Date(ms); return hours[(d.getDay() + 6) % 7][d.getHours()]; };
  let tms = startMs, first = null;
  for (let k = 0; k < count; k++) {
    for (let guard = 0; !active(tms); guard++) {
      if (guard > 200) return null;
      // Next whole hour on the absolute clock: DST-safe (setMinutes(0) on the
      // repeated autumn hour would jump back and loop).
      tms = Math.floor(tms / HOUR) * HOUR + HOUR;
    }
    if (first === null) first = tms;
    tms += step;
  }
  return (tms - first) / 60e3;
}

// Two units at most: "25 min", "3 h 25 min", "2 j 13 h", "45 j", "plus d'un an".
function fmtDuration(min) {
  if (min >= 365 * 1440) return t("round.dur.year");
  if (min >= 30 * 1440) return t("round.dur.d", { d: Math.round(min / 1440) });
  if (min >= 1440) {
    const hTot = Math.round(min / 60), d = Math.floor(hTot / 24), h = hTot % 24;
    return [t("round.dur.d", { d }), h ? t("round.dur.h", { h }) : ""].filter(Boolean).join(" ");
  }
  const m5 = min < 60 ? Math.max(5, Math.ceil(min / 5) * 5) : Math.round(min / 5) * 5;
  const h = Math.floor(m5 / 60), m = m5 % 60;
  return [h ? t("round.dur.h", { h }) : "", m ? t("round.dur.min", { m }) : ""].filter(Boolean).join(" ");
}

// Compact sidebar block shared by "Photo cycle" and "SD card":
//   Title ............ value
//   ▓▓▓▓░░░░░░░░░░░░░░  (thin bar)
//   one short line                     [action]
function sideBlock({ title, value, bar, barLabel, line, lineTitle, lineWarn, action }) {
  return `<div class="side-head"><p class="side-title">${escapeHtml(title)}</p><p class="side-value">${escapeHtml(value || "")}</p></div>
    <div class="side-bar${bar ? "" : " is-pending"}" role="img" aria-label="${escapeHtml(barLabel || "")}">${bar || ""}</div>
    <div class="side-foot"><p class="side-line${lineWarn ? " is-warn" : ""}"${lineTitle ? ` title="${escapeHtml(lineTitle)}"` : ""}>${escapeHtml(line || "")}${lineTitle ? `<span class="sr-only"> — ${escapeHtml(lineTitle)}</span>` : ""}</p>${action || ""}</div>`;
}

function renderRound() {
  const r = roundInfo;
  const num = n => Number(n).toLocaleString(locale());
  let html = "";
  if (r && r.total == null) {
    html = sideBlock({ title: t("round.title"), line: t("round.pending") });
  } else if (r && r.total > 0) {
    const total = r.total;
    const done = Math.min(total, (r.shown || 0) + (r.skipped || 0));
    const pct = done > 0 ? `max(${((done / total) * 100).toFixed(2)}%, 4px)` : "0";
    // From the next change: last change + interval, or now if already due.
    const last = lastStatus && lastStatus.timestamp ? new Date(lastStatus.timestamp).getTime() : 0;
    const start = Math.max(Date.now(), last + currentInterval * 60e3);
    const all = cycleMinutes(total, currentInterval, activeHours, start);
    const vars = { shown: num(done), total: num(total) };
    html = sideBlock({
      title: t("round.title"),
      value: `${num(done)} / ${num(total)}`,
      bar: `<span class="side-seg round-done" style="width:${pct}"></span>`,
      barLabel: t("round.aria", vars),
      // Just the duration under the bar (full sentence on hover / for screen
      // readers), so the restart pill gets the room.
      line: vacation ? t("round.paused") : all === null ? t("round.never") : fmtDuration(all),
      lineTitle: vacation || all === null ? "" : t("round.in_title", { total: num(total), dur: fmtDuration(all) }),
      lineWarn: vacation || all === null,
      action: done > 0
        ? `<button type="button" class="side-pill round-reset" title="${escapeHtml(t("round.reset"))}"><svg class="icon" aria-hidden="true"><use href="#i-restart"/></svg><span>${escapeHtml(t("round.reset_short"))}</span></button>`
        : "",
    });
  }
  // Called on every schedule edit and every 30 s: only touch the DOM when the
  // content changed (keeps focus on the button, no flicker).
  if (html === renderRound.last) return;
  renderRound.last = html;
  $$(".round-mount").forEach(m => { m.innerHTML = html; });
}

async function resetRound() {
  if (!confirm(t("round.reset_confirm"))) return;
  try {
    await jpost("/api/rotation/reset", {});
    await loadRotation();
  } catch (e) { alert(errText(e)); }
}

function setSliderLabel(k, v) {
  $("#" + k + "-val").textContent = (+v).toLocaleString(locale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ======================================================================
// Loading and applying the configuration
// ======================================================================
// Push a /api/config payload into the form. Used by the initial load, after
// a save, and by Discard.
function applyConfig(cfg) {
  const meta = cfg._meta || {};
  const s = cfg.sources, d = cfg.display, sch = cfg.scheduling, ca = cfg.cache, ui = cfg.ui || {};
  const up = cfg.updates || {};

  // Language comes from the server, not localStorage
  currentLang = (ui.language === "fr") ? "fr" : "en";
  applyI18n();
  applyAccent(ui.accent || "lime");

  const activeSource = (s && s.active) || "immich";
  setRadio("source-active", activeSource);
  showSourcePanel(activeSource);

  $("#immich-url").value = s.immich.base_url || "";
  $("#immich-api-key").value = s.immich.api_key || "";
  // Not set up yet: show the connection fields instead of hiding them.
  if (!s.immich.base_url || !s.immich.api_key) $("#adv-immich-connection").open = true;
  const albumSel = $("#immich-album");
  if (s.immich.album_id && [...albumSel.options].some(o => o.value === s.immich.album_id)) albumSel.value = s.immich.album_id;
  else if (!s.immich.album_id) albumSel.value = "";

  currentInterval = sch.refresh_interval_minutes;
  currentRotation = d.rotation;
  renderPills("interval-buttons", meta.allowed_intervals || [5,10,15,20,30,45,60], currentInterval, " min", v => currentInterval = v);
  renderOrientation(meta.allowed_rotations || [0,90,180,270], currentRotation);

  // Activity calendar — copy server-side matrix into our local state.
  if (Array.isArray(sch.active_hours) && sch.active_hours.length === 7) {
    activeHours = sch.active_hours.map(row => row.slice());
  } else {
    activeHours = Array.from({ length: 7 }, () => Array(24).fill(true));
  }
  renderCalendar();
  syncPresetUI(true);

  setRadio("compatible_mode", d.compatible_mode);
  setRadio("inverted_mode", d.inverted_mode);
  bindBg(d.background_color);

  for (const k of ["brightness", "saturation", "sharpness"]) {
    const sl = $("#" + k);
    const val = (d[k] != null) ? d[k] : 1;
    sl.value = val;
    setSliderLabel(k, val);
    sl.oninput = e => { setSliderLabel(k, e.target.value); updateDirty(); };
  }


  // Vacation mode is saved on its own (POST /api/pause), never by Save.
  vacation = !!sch.paused;
  renderVacation();

  // Nightly auto-update toggle (defaults to on when the key is missing).
  $("#updates-auto").checked = up.auto !== false;

  rerenderDynamicTexts();
}

// `keepEdits`: used by the delayed reload after a save/refresh. If the user
// has started editing again in the meantime, their edits are kept and only
// the read-only parts (status, preview, lists) are refreshed.
async function loadAll(keepEdits) {
  const cfg = await jget("/api/config");
  savedConfig = cfg;
  const preserve = keepEdits === true && dirtySections().length > 0;
  if (!preserve) applyConfig(cfg);

  renderStatus(await jget("/api/status"));
  loadCacheInfo();
  loadRotation();
  loadUpdate().then(autoCheckUpdates);
  await loadAlbums(preserve ? $("#immich-album").value : (cfg.sources.immich.album_id || ""));
  await loadLocalFiles();
  showPreview();
  loadLogs({ append: false });

  if (!preserve) markSaved();
  else updateDirty();
}

// Texts built in JS that must follow the language.
function rerenderDynamicTexts() {
  renderCalendar();
  renderStatus(lastStatus);
  renderUpdate();
  if (updateVersions) renderVersionOptions();
  updateLocalActions();
  for (const k of ["brightness", "saturation", "sharpness"]) setSliderLabel(k, $("#" + k).value);
  if (initialPatch) { loadCacheInfo(); renderRound(); renderDisk(); }
  updateDirty();
}

// ======================================================================
// Local library (upload / select / delete / download bulk)
// ======================================================================
const localState = {
  files: [],            // [{name, size, mtime}]
  selected: new Set(),  // Set<string>
  disk: null,           // {total, used, free}
};
const STORAGE_WARN_THRESHOLD = 0.85;  // turn the SD bar red above 85% used

async function loadLocalFiles() {
  try {
    const r = await jget("/api/local/list");
    localState.files = r.files || [];
    localState.disk = r.disk || null;
    loadDisk();
    // Drop selection entries for files that no longer exist server-side.
    for (const name of [...localState.selected]) {
      if (!localState.files.find(f => f.name === name)) localState.selected.delete(name);
    }
    renderLocalGrid();
  } catch (e) {
    console.warn("loadLocalFiles failed", e);
  }
}

function renderLocalGrid() {
  const grid = $("#local-grid");
  const zone = $("#drop-zone");
  if (!grid) return;
  grid.innerHTML = "";
  const hasPhotos = localState.files.length > 0;
  zone.classList.toggle("has-photos", hasPhotos);
  grid.classList.toggle("hidden", !hasPhotos);
  for (const f of localState.files) {
    const sel = localState.selected.has(f.name);
    const cell = document.createElement("div");
    cell.className = "local-cell" + (sel ? " selected" : "");
    cell.dataset.name = f.name;
    cell.title = `${f.name}\n${fmtBytes(f.size)}`;
    cell.setAttribute("role", "checkbox");
    cell.setAttribute("aria-checked", String(sel));
    cell.setAttribute("aria-label", t("local.cell_label", { name: f.name }));
    cell.tabIndex = 0;
    cell.innerHTML = `<img src="/api/local/files/${encodeURIComponent(f.name)}" alt="" loading="lazy" draggable="false"><div class="check" aria-hidden="true">✓</div>`;
    cell.addEventListener("click", (e) => {
      // Cells sit inside the drop-zone; stop the click so a select stays a
      // select instead of opening the file picker.
      e.stopPropagation();
      toggleLocalCell(f.name);
    });
    cell.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault(); e.stopPropagation();
        toggleLocalCell(f.name);
        const again = grid.querySelector(`[data-name="${CSS.escape(f.name)}"]`);
        if (again) again.focus();
      }
    });
    grid.appendChild(cell);
  }
  updateLocalActions();
}

function toggleLocalCell(name) {
  if (localState.selected.has(name)) localState.selected.delete(name);
  else localState.selected.add(name);
  renderLocalGrid();
}

function updateLocalActions() {
  const n = localState.selected.size;
  const total = localState.files.length;
  const allSelected = total > 0 && n === total;
  const btn = $("#btn-local-select-all");
  btn.textContent = allSelected ? t("local.deselect_all") : t("local.select_all");
  btn.disabled = total === 0;
  // Action buttons say exactly what they will act on.
  $("#local-delete-label").textContent = n ? t("local.delete_n", { n }) : t("local.delete");
  $("#local-download-label").textContent = n ? t("local.download_n", { n }) : t("local.download");
  $("#btn-local-delete").disabled = n === 0;
  $("#btn-local-download").disabled = n === 0;
  renderSummary();
}

// ----- "Space on the card" (sidebar on desktop, "More" menu on phones) -----
// One bar for the whole SD card: system (grey) / photos sent to the frame
// (white) / Immich copies (accent colour) / free (empty).
let diskInfo = null;
async function loadDisk() {
  try { diskInfo = await jget("/api/storage"); } catch (e) { return; }
  renderDisk();
}
function renderDisk() {
  const d = diskInfo;
  let html = "";
  if (d && d.total) {
    // Tiny but non-empty parts still get a visible sliver.
    const pct = v => v > 0 ? `max(${((v / d.total) * 100).toFixed(2)}%, 4px)` : "0";
    const low = d.free / d.total < (1 - STORAGE_WARN_THRESHOLD);
    // Two colours only: grey = not photos, accent = photos (yours + Immich copies).
    const parts = [["system", d.system], ["photos", (d.local || 0) + (d.cache || 0)]];
    html = sideBlock({
      title: t("disk.title"),
      value: t("disk.free_short", { free: fmtBytes(d.free) }),
      bar: parts.map(([k, v]) => `<span class="side-seg disk-${k}" style="width:${pct(v)}" title="${escapeHtml(t("disk." + k) + " · " + fmtBytes(v))}"></span>`).join(""),
      barLabel: t("disk.of", { free: fmtBytes(d.free), total: fmtBytes(d.total) }),
      line: low ? t("disk.low") : "",
      lineWarn: low,
    });
  }
  $$(".disk-mount").forEach(m => { m.innerHTML = html; });
}

function toggleLocalSelectAll() {
  if (localState.selected.size === localState.files.length) localState.selected.clear();
  else localState.files.forEach(f => localState.selected.add(f.name));
  renderLocalGrid();
}

async function deleteLocalSelection() {
  const names = [...localState.selected];
  if (names.length === 0) return;
  if (!confirm(t("local.delete_confirm", { n: names.length }))) return;
  try {
    const r = await jpost("/api/local/delete", { filenames: names });
    localState.selected.clear();
    await loadLocalFiles();
    alertInline(t("local.deleted", { n: r.count != null ? r.count : names.length }), "ok");
  } catch (e) {
    alertInline(errText(e), "error");
  }
}

// Feedback for the local library (delete, download) under its toolbar.
function alertInline(text, kind) {
  const fb = $("#local-feedback");
  setFeedback(fb, text, kind);
  clearTimeout(alertInline.timer);
  alertInline.timer = setTimeout(() => setFeedback(fb, ""), 6000);
}

async function downloadLocalSelection() {
  const names = [...localState.selected];
  if (names.length === 0) return;
  if (names.length === 1) {
    const a = document.createElement("a");
    a.href = `/api/local/files/${encodeURIComponent(names[0])}?download=1`;
    a.download = names[0];
    document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  const r = await fetch("/api/local/download_bulk", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ filenames: names }),
  });
  if (!r.ok) { alertInline(t("local.download_failed", { status: r.status }), "error"); return; }
  const blob = await r.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "photopainter-local.zip";
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

async function handleUploadFiles(fileList) {
  if (!fileList || fileList.length === 0) return;
  const overlay = $("#upload-overlay");
  const title = $("#upload-title");
  const progress = $("#upload-progress");
  const doneEl = $("#upload-done");
  const ignoredEl = $("#upload-ignored");
  const errs = $("#upload-errors");
  const close = $("#upload-close");
  overlay.classList.remove("hidden");
  title.textContent = t("local.upload.title");
  close.classList.add("hidden");
  progress.max = fileList.length;
  progress.value = 0;
  doneEl.textContent = "0";
  ignoredEl.textContent = "0";
  errs.innerHTML = "";
  let done = 0, ignored = 0;
  for (const file of fileList) {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const r = await fetch("/api/local/upload", { method: "POST", body: fd });
      const j = await r.json().catch(() => ({}));
      if (j.uploaded) {
        done++;
      } else {
        ignored++;
        const reasonKey = "local.upload.reason." + (j.reason || "unknown").split(":")[0];
        const reasonTxt = I18N[currentLang][reasonKey] || j.reason || t("local.upload.reason.unknown");
        const li = document.createElement("li");
        li.textContent = `${file.name}: ${reasonTxt}`;
        errs.appendChild(li);
      }
    } catch (e) {
      ignored++;
      const li = document.createElement("li");
      li.textContent = `${file.name}: ${e.message}`;
      errs.appendChild(li);
    }
    doneEl.textContent = String(done);
    ignoredEl.textContent = String(ignored);
    progress.value = done + ignored;
  }
  title.textContent = t("local.upload.done_title");
  close.classList.remove("hidden");
  close.focus();
  await loadLocalFiles();
}

function setupLocalTab() {
  const zone = $("#drop-zone");
  const input = $("#local-file-input");
  if (!zone || !input) return;
  zone.addEventListener("click", () => input.click());
  zone.addEventListener("keydown", (e) => {
    if (e.target !== zone) return;
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); }
  });
  $("#btn-local-add").addEventListener("click", () => input.click());
  input.addEventListener("change", () => {
    handleUploadFiles(input.files);
    input.value = "";
  });
  ["dragenter", "dragover"].forEach(ev => zone.addEventListener(ev, e => {
    e.preventDefault();
    zone.classList.add("dragging");
  }));
  ["dragleave", "drop"].forEach(ev => zone.addEventListener(ev, e => {
    e.preventDefault();
    zone.classList.remove("dragging");
  }));
  zone.addEventListener("drop", e => {
    if (e.dataTransfer && e.dataTransfer.files.length) handleUploadFiles(e.dataTransfer.files);
  });
  $("#btn-local-select-all").addEventListener("click", toggleLocalSelectAll);
  $("#btn-local-delete").addEventListener("click", deleteLocalSelection);
  $("#btn-local-download").addEventListener("click", downloadLocalSelection);
  $("#upload-close").addEventListener("click", () => $("#upload-overlay").classList.add("hidden"));
}

// ======================================================================
// Logs
// ======================================================================
let logsOldestTs = null;

function fmtLogEntry(e) {
  const ts = e.ts ? new Date(e.ts).toLocaleString(locale(), {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }) : "?";
  const lvl = (e.level || "").padEnd(5);
  const msg = e.msg || "";
  const extras = Object.entries(e)
    .filter(([k]) => !["ts", "level", "msg"].includes(k))
    .map(([k, v]) => `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`)
    .join(" ");
  return `[${ts}] ${lvl} ${msg}${extras ? " " + extras : ""}`;
}

async function loadLogs({ append } = { append: false }) {
  const area = $("#logs-area");
  const fb = $("#logs-feedback");
  const more = $("#btn-logs-loadmore");
  if (!area) return;
  setFeedback(fb, t("logs.loading"));
  let url = "/api/logs?limit=100";
  if (append && logsOldestTs) url += "&before=" + encodeURIComponent(logsOldestTs);
  try {
    const data = await jget(url);
    const lines = (data.entries || []).map(fmtLogEntry).join("\n");
    if (append) {
      area.value = area.value + (area.value ? "\n" : "") + lines;
    } else {
      area.value = lines || t("logs.no_logs");
    }
    // Track the oldest entry seen so the next "Load more" knows where to continue from.
    if (data.entries && data.entries.length) {
      logsOldestTs = data.entries[data.entries.length - 1].ts;
    }
    more.disabled = !data.has_more;
    setFeedback(fb, data.has_more ? "" : t("logs.no_more"));
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  }
}

$("#btn-logs-loadmore").onclick = () => loadLogs({ append: true });

$("#btn-logs-clear").onclick = async () => {
  if (!confirm(t("logs.confirm_clear"))) return;
  const fb = $("#logs-feedback");
  try {
    await jpost("/api/logs/clear");
    logsOldestTs = null;
    await loadLogs({ append: false });
    setFeedback(fb, t("logs.cleared"), "ok");
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  }
};

// ======================================================================
// Updates
// ======================================================================
const UPDATE_ERROR_MESSAGES = new Set(["rollback_failed", "no_source_clone"]);
const UPDATE_WARN_MESSAGES = new Set(["fetch_failed", "rolled_back", "lock_busy"]);

// Human text for an updater `message`, with a generic fallback for unknown codes.
function updateMsg(code, vars) {
  const key = "updates.msg." + (code || "error");
  return t(key in I18N.en ? key : "updates.msg.error", vars || {});
}

// Archived versions are git branches named release-YYYY-MM-DD-vX.Y.Z.
let updateVersions = null;    // last /api/update/versions list, or null
function parseRev(name) {
  const m = /^release-(\d{4})-(\d{2})-(\d{2})-v(\d+\.\d+\.\d+)$/.exec(name || "");
  if (!m) return { n: name || "?", date: null };
  return { n: m[4], date: `${m[1]}-${m[2]}-${m[3]}` };
}
function fmtPlainDate(ymd) {
  // "2026-12-09" as a calendar date (no timezone shift).
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd || "");
  if (!m) return ymd || "—";
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale(), { dateStyle: "medium" });
}
function versionInfo(name) {
  const known = (updateVersions || []).find(v => v.name === name);
  const parsed = parseRev(name);
  return {
    n: known && known.version ? known.version : parsed.n,
    date: fmtPlainDate((known && known.date) || parsed.date),
  };
}

// Don't trust a stale "available" flag: if the newest version is the one
// already running (same commit or same version), the frame is up to date.
function normalizeUpdate(u) {
  if (u && u.available && !u.pinned
      && ((u.latest_commit && u.latest_commit === u.current_commit)
          || (u.latest_version && u.latest_version === u.running_version))) {
    u.available = false;
  }
  return u;
}
async function getUpdate() { return normalizeUpdate(await jget("/api/update")); }

function renderUpdate(u) {
  if (u) lastUpdate = u;
  u = lastUpdate;
  const ver = $("#update-version");
  const st = $("#update-status");
  const note = $("#update-note");
  const apply = $("#btn-update-apply");
  const check = $("#btn-update-check");
  if (!u) { ver.textContent = ""; st.textContent = ""; note.classList.add("hidden"); renderBadges(); return; }

  $("#footer-version").textContent = "photopainter " + (u.running_version || "");
  ver.innerHTML = t("updates.running", { v: escapeHtml(u.running_version || "—") });

  // Headline + icon colour (accent = up to date, amber = new version, red = problem)
  const icon = $("#update-icon");
  const iconKind = updateNeedsHelp(u) || u.updater_installed === false ? "is-error"
    : u.available || u.pinned ? "is-warn" : u.checked_at ? "is-ok" : "";
  icon.setAttribute("class", "icon update-icon " + iconKind);
  icon.innerHTML = `<use href="#${iconKind === "is-ok" ? "i-ok" : iconKind === "is-error" ? "i-alert" : "i-software"}"/>`;
  st.classList.remove("update-busy");
  if (u.state === "checking") {
    st.textContent = t("updates.checking");
    st.classList.add("update-busy");
  } else if (u.state === "updating") {
    st.textContent = t("updates.updating");
    st.classList.add("update-busy");
  } else if (u.pinned) {
    const vi = versionInfo(u.pinned);
    st.innerHTML = escapeHtml(t("updates.pinned", vi))
      + `<span class="subject">${escapeHtml(t("updates.pinned_sub"))}</span>`;
  } else if (u.available) {
    const v = u.latest_version || u.latest_commit || "?";
    st.textContent = t("updates.available", { v });
  } else if (u.checked_at) {
    st.innerHTML = escapeHtml(t("updates.up_to_date"))
      + `<span class="subject">${escapeHtml(t("updates.checked_at", { date: fmtDate(u.checked_at) }))}</span>`;
  } else {
    st.textContent = t("updates.never_checked");
  }

  // Secondary note: updater missing, or the last run's outcome.
  let noteText = "", noteErr = false;
  if (u.updater_installed === false) {
    noteText = t("updates.not_installed"); noteErr = true;
  } else if (u.state !== "checking" && u.state !== "updating") {
    if (u.message === "updated") noteText = t("updates.msg.updated", { date: fmtDate(u.updated_at) });
    else if (u.message && (UPDATE_ERROR_MESSAGES.has(u.message) || UPDATE_WARN_MESSAGES.has(u.message))) {
      noteText = updateMsg(u.message);
      noteErr = UPDATE_ERROR_MESSAGES.has(u.message);
    } else if (u.state === "error") { noteText = t("updates.msg.error"); noteErr = true; }
  }
  note.textContent = noteText;
  note.classList.toggle("hidden", !noteText);
  note.classList.toggle("is-error", noteErr);
  note.classList.toggle("is-ok", !noteErr && u.message === "updated" && !!noteText);

  const running = u.state === "checking" || u.state === "updating";
  const usable = u.updater_installed !== false;
  check.disabled = !usable || running || updateBusy;
  // While pinned, the primary button means "return to the latest version" and
  // is always offered; otherwise it only appears when an update is available.
  apply.textContent = u.pinned ? t("updates.apply_latest") : t("updates.apply");
  apply.classList.toggle("hidden", !((u.available || u.pinned) && usable));
  apply.disabled = running || updateBusy;
  renderVersionControls();
  renderBadges();
  renderSummary();
}

function renderVersionControls() {
  const sel = $("#update-version-select");
  const btn = $("#btn-update-install");
  const u = lastUpdate || {};
  const running = u.state === "checking" || u.state === "updating";
  const hasList = !!(updateVersions && updateVersions.length);
  sel.disabled = !hasList || updateBusy;
  btn.disabled = !hasList || !sel.value || sel.value === u.pinned
    || u.updater_installed === false || running || updateBusy;
}

function renderVersionOptions() {
  const sel = $("#update-version-select");
  const pinned = lastUpdate && lastUpdate.pinned;
  const prev = sel.value;
  sel.innerHTML = "";
  for (const v of updateVersions || []) {
    const o = document.createElement("option");
    o.value = v.name;
    const vi = versionInfo(v.name);
    o.textContent = t("updates.version_label", vi) + (v.name === pinned ? t("updates.version_current") : "");
    sel.appendChild(o);
  }
  if (prev && (updateVersions || []).some(v => v.name === prev)) sel.value = prev;
  else if (pinned && (updateVersions || []).some(v => v.name === pinned)) sel.value = pinned;
  renderVersionControls();
}

async function loadVersions() {
  const fb = $("#update-versions-feedback");
  setFeedback(fb, t("updates.versions.loading"));
  try {
    const r = await fetch("/api/update/versions", { cache: "no-store" });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      updateVersions = null;
      renderVersionOptions();
      if (r.status === 502 || data.error === "github_unreachable") setFeedback(fb, t("updates.versions.unreachable"));
      else setFeedback(fb, t("updates.versions.error", { err: data.error || ("HTTP " + r.status) }), "error");
      return;
    }
    updateVersions = Array.isArray(data.versions) ? data.versions : [];
    if (lastUpdate && "pinned" in data) lastUpdate.pinned = data.pinned;
    renderVersionOptions();
    renderUpdate();
    setFeedback(fb, updateVersions.length ? "" : t("updates.versions.empty"));
  } catch (e) {
    setFeedback(fb, t("updates.versions.error", { err: e.message }), "error");
  }
}

async function loadUpdate() {
  try { renderUpdate(await getUpdate()); } catch (e) { /* non-blocking */ }
}

function startErrorText(res) {
  if (res.status === 409) return null;  // already running: just follow it
  const b = res.body || {};
  return t("updates.start_failed", { err: b.details || b.error || ("HTTP " + res.status) });
}

// Opening the page checks GitHub by itself (a check takes ~1 s; the 1-minute
// guard only avoids double checks on quick reloads), so a new version shows
// up without anyone having to click "Check for updates".
let autoChecked = false;
async function autoCheckUpdates() {
  if (autoChecked) return;
  autoChecked = true;
  let u;
  try { u = await getUpdate(); } catch (e) { return; }
  if (u.updater_installed === false || u.state === "checking" || u.state === "updating") return;
  const age = u.checked_at ? Date.now() - new Date(u.checked_at).getTime() : Infinity;
  if (age > 60 * 1000) checkUpdates(true);
}

async function checkUpdates(silent) {
  const fb = $("#update-feedback");
  const prevStamp = lastUpdate ? lastUpdate.updated_at : null;
  updateBusy = true;
  renderUpdate();
  setFeedback(fb, "");
  try {
    let res;
    try { res = await jpostRaw("/api/update/check"); }
    catch (e) { setFeedback(fb, t("updates.start_failed", { err: e.message }), "error"); return; }
    if (!res.ok) {
      const err = startErrorText(res);
      if (err) { setFeedback(fb, err, "error"); return; }
      setFeedback(fb, t("updates.already_running"));
    }
    renderUpdate(Object.assign({}, lastUpdate, { state: "checking" }));
    const deadline = Date.now() + 2 * 60 * 1000;
    while (Date.now() < deadline) {
      await sleep(3000);
      let u;
      try { u = await getUpdate(); } catch (e) { continue; }
      // The updater rewrites updated_at on every state change; a fresh stamp
      // with a settled state means this run is over.
      const settled = u.state !== "checking" && u.state !== "updating";
      if (settled && u.updated_at !== prevStamp) {
        updateBusy = false;
        renderUpdate(u);
        if (!silent) {
          setFeedback(fb, t("updates.check_done"), "ok");
          setTimeout(() => setFeedback(fb, ""), 6000);
        }
        return;
      }
      renderUpdate(u);
    }
    setFeedback(fb, t("updates.check_timeout"));
  } finally {
    updateBusy = false;
    loadUpdate();
  }
}

async function applyUpdate() {
  const u = lastUpdate || {};
  const v = u.latest_version || u.latest_commit || "?";
  const key = u.pinned ? "updates.apply_latest_confirm" : "updates.apply_confirm";
  if (!confirm(t(key, { v }))) return;
  await runInstall("/api/update/apply", {}, true);
}

async function installVersion() {
  const ref = $("#update-version-select").value;
  if (!ref) return;
  const label = t("updates.version_label", versionInfo(ref));
  if (!confirm(t("updates.versions.confirm", { label }))) return;
  await runInstall("/api/update/install", { ref }, false);
}

// Start an install (latest or archived ref) and follow it until it settles.
// `latestMode`: an idle + not-available state with no message means "nothing
// to install" — only meaningful when heading for the latest version.
async function runInstall(url, body, latestMode) {
  const u = lastUpdate || {};
  const overlay = $("#update-overlay");
  const text = $("#update-overlay-text");
  const elapsed = $("#update-overlay-elapsed");
  const close = $("#update-overlay-close");
  const progress = $("#update-progress");
  const prevStamp = u.updated_at || null;
  const started = Date.now();
  const finish = (msg, isError) => {
    text.textContent = msg;
    text.classList.toggle("is-error", !!isError);
    progress.classList.add("hidden");
    close.classList.remove("hidden");
    close.focus();
    updateBusy = false;
    loadUpdate();
  };

  updateBusy = true;
  renderUpdate();
  overlay.classList.remove("hidden");
  progress.classList.remove("hidden");
  close.classList.add("hidden");
  text.classList.remove("is-error");
  text.textContent = t("updates.overlay_wait");
  elapsed.textContent = "";
  const tick = setInterval(() => {
    elapsed.textContent = t("updates.elapsed", { t: fmtSeconds((Date.now() - started) / 1000) });
  }, 1000);

  try {
    let res;
    try { res = await jpostRaw(url, body); }
    catch (e) { finish(t("updates.start_failed", { err: e.message }), true); return; }
    if (!res.ok) {
      const err = startErrorText(res);
      if (err) { finish(err, true); return; }
    }

    // The web service restarts mid-update: fetch errors are expected and
    // simply mean "keep waiting".
    const deadline = Date.now() + 10 * 60 * 1000;
    while (Date.now() < deadline) {
      await sleep(3000);
      let s;
      try { s = await getUpdate(); }
      catch (e) { text.textContent = t("updates.overlay_offline"); continue; }
      lastUpdate = s;
      text.textContent = t("updates.overlay_wait");
      if (s.updated_at === prevStamp) continue;
      if (s.state === "error") {
        finish(updateMsg(s.message), true);
        return;
      }
      if (s.state !== "idle") continue;
      if (s.message === "updated") {
        text.textContent = t("updates.overlay_done");
        progress.classList.add("hidden");
        clearInterval(tick);
        allowUnload = true;
        setTimeout(() => location.reload(), 2000);
        return;
      }
      if (s.message) {
        // rolled_back, lock_busy, fetch_failed…
        finish(updateMsg(s.message), UPDATE_ERROR_MESSAGES.has(s.message));
        return;
      }
      if (latestMode && !s.available && !s.pinned) { finish(t("updates.overlay_uptodate"), false); return; }
      // idle + available + no message: fetched, now waiting for the lock.
    }
    finish(t("updates.overlay_timeout"), false);
  } finally {
    clearInterval(tick);
  }
}

$("#btn-update-check").onclick = () => checkUpdates(false);
$("#btn-update-apply").onclick = applyUpdate;
$("#btn-update-install").onclick = installVersion;
$("#update-version-select").onchange = renderVersionControls;
// Archived versions are fetched only when the area is unfolded.
$("#update-versions").addEventListener("toggle", (e) => { if (e.target.open) loadVersions(); });
$("#update-overlay-close").onclick = () => $("#update-overlay").classList.add("hidden");

// ======================================================================
// Save / Discard and other actions
// ======================================================================
$("#btn-save").onclick = async () => {
  if ($("#btn-save").disabled) return;
  const fb = $("#save-feedback");
  setFeedback(fb, t("fb.saving"));
  try {
    const res = await jpost("/api/config", collectPatch());
    let msg = t("fb.saved");
    if (res.refresh === "new_photo") msg += " " + t("fb.refresh_new_photo");
    else if (res.refresh === "redraw") msg += " " + t("fb.refresh_redraw");
    markSaved();
    setFeedback(fb, msg, "ok");
    flashSaveBar();
    // Reload the server's view of the config (masked key, album list…). When
    // a refresh was triggered, wait for it so the preview is up to date.
    if (res.refresh === "new_photo" || res.refresh === "redraw") {
      const since = lastStatusTs;
      waitForNewCycle(since).then(() => loadAll(true));
    } else await loadAll();
  } catch (e) { setFeedback(fb, errText(e), "error"); flashSaveBar(); }
};

$("#btn-discard").onclick = () => {
  const sections = dirtySections();
  if (!sections.length || !savedConfig) return;
  if (!confirm(t("save.discard_confirm", { list: sections.map(sectionName).join(", ") }))) return;
  applyConfig(savedConfig);
  updateDirty();
  setFeedback($("#save-feedback"), t("save.discarded"), "ok");
  flashSaveBar();
};

$("#btn-refresh").onclick = async () => {
  const fb = $("#action-feedback");
  const btn = $("#btn-refresh");
  setFeedback(fb, t("fb.working"));
  btn.disabled = true;
  try {
    const since = lastStatusTs;
    const r = await jpost("/api/refresh");
    setFeedback(fb, t("fb.refresh_started", { pid: r.pid }), "ok");
    await waitForNewCycle(since);
    setFeedback(fb, "");
    btn.disabled = false;
  } catch (e) { setFeedback(fb, errText(e), "error"); btn.disabled = false; }
};

// "Save and try on the frame": save the config + force a redraw on the
// current photo so the user can iterate on enhancement sliders. _force_redraw
// makes the server trigger the cycle even when the sliders' value did not change.
$("#btn-live-preview").onclick = async () => {
  const fb = $("#live-preview-feedback");
  setFeedback(fb, t("fb.saving"));
  try {
    const patch = collectPatch();
    patch._force_redraw = true;
    const since = lastStatusTs;
    await jpost("/api/config", patch);
    markSaved();
    setFeedback(fb, t("enhance.live_preview_running"), "ok");
    await waitForNewCycle(since);
    loadAll(true);
    setFeedback(fb, "");
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  }
};

$("#btn-enhance-reset").onclick = () => {
  for (const k of ["brightness", "saturation", "sharpness"]) {
    $("#" + k).value = 1;
    setSliderLabel(k, 1);
  }
  updateDirty();
};

$("#btn-cache-clear").onclick = async () => {
  if (!confirm(t("cache.clear_confirm"))) return;
  const fb = $("#cache-feedback");
  try {
    const r = await jpost("/api/cache/clear");
    setFeedback(fb, t("cache.cleared", { n: r.removed, mb: (r.freed_bytes / 1024 / 1024).toFixed(1) }), "ok");
    loadCacheInfo();
    loadDisk();
    setTimeout(() => { setFeedback(fb, ""); }, 6000);
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  }
};

$("#btn-reload-albums").onclick = () => loadAlbums();

// The cycle block is re-rendered often: one delegated handler for both mounts.
document.addEventListener("click", e => {
  if (e.target.closest(".round-reset")) resetRound();
});

$("#btn-cal-all").onclick = () => setAllCalendar(true);
$("#btn-cal-none").onclick = () => setAllCalendar(false);

// Quick choices for the hours. "My own hours" only reveals the grid.
$$('input[name="hours-preset"]').forEach(r => r.addEventListener("change", () => {
  if (!r.checked) return;
  if (r.value === "all") setAllCalendar(true);
  else if (r.value === "day") setDaytimeCalendar();
  syncPresetUI(false);
}));

// ----- Vacation mode: applied at once, independent of the Save bar -----
function renderVacation() {
  $("#btn-vacation").setAttribute("aria-checked", String(vacation));
  // Visible on the closed Options button too: the frame is frozen on purpose.
  $("#btn-options").classList.toggle("is-vacation", vacation);
  $("#options-flag").hidden = !vacation;
  $("#vacation-banner").hidden = !vacation;
  renderStatus(lastStatus);
  renderSummary();
  renderRound();
}
async function setVacation(on) {
  const btn = $("#btn-vacation"), resume = $("#btn-vacation-resume");
  const fb = $("#reboot-feedback");
  btn.disabled = resume.disabled = true;
  try {
    const r = await jpost("/api/pause", { paused: on });
    vacation = !!r.paused;
    // Keep Discard from bringing back the old state.
    if (savedConfig && savedConfig.scheduling) savedConfig.scheduling.paused = vacation;
    renderVacation();
    setFeedback(fb, t(vacation ? "vacation.on_fb" : "vacation.off_fb"), "ok");
    clearTimeout(setVacation.timer);
    setVacation.timer = setTimeout(() => setFeedback(fb, ""), 5000);
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  } finally {
    btn.disabled = resume.disabled = false;
  }
}
$("#btn-vacation").onclick = () => setVacation(!vacation);
$("#btn-vacation-resume").onclick = () => setVacation(false);

// ----- Wi-Fi menu (top bar): like a phone's Wi-Fi screen -----
// The current network first, then the others by signal; tap one to open it
// in place (password field only when needed). Switching is done by the root
// helper in the background with an automatic return to the previous network
// on failure; the page polls /api/wifi/status and explains when it loses the
// frame because the frame joined a network this phone is not on.
let wifiLink = null;          // {ssid, signal_dbm, level} from /api/wifi/link
let wifiData = null;          // last /api/wifi payload
let wifiOpen = null;          // SSID whose row is expanded
let wifiJob = null;           // {ssid, prev, startedAt, lastSeen, timer, lost}
let wifiMsg = null;           // {kind, text} shown above the list
let wifiScanning = false;

function wifiLevelText(level) { return t("wifi.level" + Math.max(1, Math.min(3, level || 1))); }

function renderWifiButton() {
  const btn = $("#btn-wifi");
  if (!btn) return;
  const l = wifiLink;
  const level = l && l.ssid ? (l.level || 1) : 0;
  btn.dataset.level = String(level);
  const label = level ? t("wifi.btn", { ssid: l.ssid, level: wifiLevelText(level) }) : t("wifi.btn_off");
  btn.title = label;
  $("#wifi-label").textContent = label;
}

async function loadWifiLink() {
  try { wifiLink = await jget("/api/wifi/link"); } catch { /* frame unreachable: keep the last state */ }
  renderWifiButton();
}

function wifiBars(level, cls = "") {
  return `<svg class="icon wifi-bars ${cls}" viewBox="0 0 24 24" aria-hidden="true" data-level="${level}">
    <path class="wb3" d="M2.5 9a14 14 0 0 1 19 0"/><path class="wb2" d="M5.8 12.6a9.3 9.3 0 0 1 12.4 0"/>
    <path class="wb1" d="M9.1 16.2a4.6 4.6 0 0 1 5.8 0"/><circle class="wb0" cx="12" cy="19.5" r="1.3"/></svg>`;
}

function renderWifi() {
  const body = $("#wifi-body");
  if (!body) return;
  const d = wifiData;
  let html = "";
  if (wifiMsg) html += `<p class="wifi-msg is-${wifiMsg.kind}" role="status">${escapeHtml(wifiMsg.text)}</p>`;
  if (!d) {
    body.innerHTML = html + `<p class="wifi-empty">${escapeHtml(t(wifiScanning ? "wifi.searching" : "wifi.unavailable"))}</p>`;
    return;
  }
  const cur = d.current;
  if (cur) {
    html += `<div class="wifi-current">
      ${wifiBars(cur.level || 1)}
      <span class="wifi-current-text"><span class="wifi-ssid">${escapeHtml(cur.ssid)}</span>
      <span class="wifi-sub"><svg class="icon wifi-check" aria-hidden="true"><use href="#i-check"/></svg>${escapeHtml(t("wifi.connected"))} · ${escapeHtml(wifiLevelText(cur.level))}${cur.signal_dbm != null ? ` <span class="wifi-dbm">(${cur.signal_dbm} dBm)</span>` : ""}</span></span>
    </div>`;
    if (cur.level === 1) html += `<p class="wifi-hint">${escapeHtml(t("wifi.weak_hint"))}</p>`;
  } else {
    html += `<p class="wifi-msg is-warn">${escapeHtml(t("wifi.not_connected"))}</p>`;
  }

  html += `<p class="wifi-section">${escapeHtml(t("wifi.others"))}${wifiScanning ? ` <span class="wifi-spin" aria-hidden="true"></span>` : ""}</p>`;
  const others = (d.networks || []).filter(n => !n.active);
  if (!others.length) {
    html += `<p class="wifi-empty">${escapeHtml(t(wifiScanning ? "wifi.searching" : "wifi.none"))}</p>`;
  } else {
    html += `<ul class="wifi-list">` + others.map(n => wifiRow(n, cur)).join("") + `</ul>`;
  }

  const saved = (d.saved || []).filter(s => !s.active);
  if (saved.length) {
    html += `<details class="wifi-saved"><summary>${escapeHtml(t("wifi.saved_title"))} (${saved.length})</summary><ul>` +
      saved.map(s => `<li><span class="wifi-ssid">${escapeHtml(s.ssid)}</span>
        <button type="button" class="btn btn-secondary btn-small wifi-forget" data-ssid="${escapeHtml(s.ssid)}">${escapeHtml(t("wifi.forget"))}</button></li>`).join("") +
      `</ul></details>`;
  }
  // Keep the password the user is typing across re-renders (rescan results).
  const pw = body.querySelector(".wifi-pw-input");
  const keep = pw ? { ssid: pw.dataset.ssid, value: pw.value, focus: document.activeElement === pw, type: pw.type } : null;
  body.innerHTML = html;
  if (keep) {
    const again = [...body.querySelectorAll(".wifi-pw-input")].find(i => i.dataset.ssid === keep.ssid);
    if (again) { again.value = keep.value; again.type = keep.type; if (keep.focus) again.focus(); }
  }
}

function wifiRow(n, cur) {
  const open = wifiOpen === n.ssid;
  const busy = wifiJob && wifiJob.ssid === n.ssid;
  const tags = (n.known ? `<span class="wifi-tag">${escapeHtml(t("wifi.saved_tag"))}</span>` : "") +
    (!n.secure ? `<span class="wifi-tag">${escapeHtml(t("wifi.open_tag"))}</span>` : "");
  let panel = "";
  if (open) {
    const id = "wifi-pw-" + btoa(unescape(encodeURIComponent(n.ssid))).replace(/[^A-Za-z0-9]/g, "");
    if (busy) {
      panel = `<p class="wifi-progress"><span class="wifi-spin" aria-hidden="true"></span>${escapeHtml(t("wifi.connecting", { ssid: n.ssid }))}</p>`;
    } else if (n.enterprise) {
      panel = `<p class="wifi-hint">${escapeHtml(t("wifi.enterprise"))}</p>`;
    } else {
      const needPw = n.secure && !n.known;
      panel = `<form class="wifi-form" data-ssid="${escapeHtml(n.ssid)}" novalidate>
        ${needPw ? `<label class="wifi-pw-label" for="${id}">${escapeHtml(t("wifi.password"))}</label>
        <div class="wifi-pw">
          <input id="${id}" class="wifi-pw-input" data-ssid="${escapeHtml(n.ssid)}" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" minlength="8" maxlength="64" required>
          <button type="button" class="wifi-eye" aria-pressed="false" title="${escapeHtml(t("wifi.show_password"))}"><svg class="icon" aria-hidden="true"><use href="#i-eye"/></svg><span class="sr-only">${escapeHtml(t("wifi.show_password"))}</span></button>
        </div>` : ""}
        ${cur ? `<p class="wifi-hint">${escapeHtml(t("wifi.leave_warn", { cur: cur.ssid, ssid: n.ssid }))}</p>` : ""}
        <div class="wifi-actions">
          <button type="button" class="btn btn-secondary wifi-cancel">${escapeHtml(t("wifi.cancel"))}</button>
          <button type="submit" class="btn btn-primary">${escapeHtml(t("wifi.connect"))}</button>
        </div>
      </form>`;
    }
  }
  return `<li class="wifi-item${open ? " is-open" : ""}">
    <button type="button" class="wifi-row" data-ssid="${escapeHtml(n.ssid)}" aria-expanded="${open}">
      ${wifiBars(n.level)}
      <span class="wifi-ssid">${escapeHtml(n.ssid)}</span>${tags}
      ${n.secure ? `<svg class="icon wifi-lock" aria-hidden="true"><use href="#i-lock"/></svg>` : ""}
    </button>${panel}</li>`;
}

async function loadWifi(rescan) {
  if (rescan) { wifiScanning = true; renderWifi(); }
  try {
    wifiData = await jget("/api/wifi" + (rescan ? "?rescan=1" : ""));
    if (wifiData.current) wifiLink = { ssid: wifiData.current.ssid, signal_dbm: wifiData.current.signal_dbm, level: wifiData.current.level };
    renderWifiButton();
  } catch { if (!wifiData) wifiData = null; }
  if (rescan) wifiScanning = false;
  renderWifi();
}

function openWifiMenu() {
  wifiMsg = wifiJob ? wifiMsg : null;
  renderWifi();
  // Cached list at once, then a fresh scan (a few seconds).
  loadWifi(false).then(() => loadWifi(true));
}

async function startWifiConnect(ssid, password) {
  const prev = wifiData && wifiData.current ? wifiData.current.ssid : null;
  wifiMsg = null;
  try {
    const r = await jpost("/api/wifi/connect", { ssid, password });
    wifiJob = { ssid, prev, startedAt: r.started_at, lastSeen: Date.now(), lost: false };
  } catch (e) {
    wifiMsg = { kind: "error", text: errText(e) };
    renderWifi();
    return;
  }
  renderWifi();
  pollWifiJob();
}

async function pollWifiJob() {
  const job = wifiJob;
  if (!job) return;
  let st = null;
  try {
    st = await jget("/api/wifi/status");
    job.lastSeen = Date.now();
  } catch { /* the frame is switching, or gone to the other network */ }
  if (st && st.ssid === job.ssid && st.ts >= job.startedAt && (st.state === "connected" || st.state === "failed")) {
    wifiJob = null;
    if (st.state === "connected") {
      wifiOpen = null;
      wifiMsg = { kind: "ok", text: t("wifi.ok", { ssid: job.ssid }) };
    } else {
      const key = "wifi.err." + (st.error || "failed");
      let text = t(I18N.en[key] ? key : "wifi.err.failed", { ssid: job.ssid });
      if (st.restored && st.restored !== job.ssid) text += " " + t("wifi.restored", { prev: st.restored });
      wifiMsg = { kind: "error", text };
    }
    await loadWifi(false);
    loadWifiLink();
    if (st.state === "failed" && st.error === "wrong_password") {
      const input = [...$$(".wifi-pw-input")].find(i => i.dataset.ssid === job.ssid);
      if (input) { input.select(); input.focus(); }
    }
    return;
  }
  // No answer for 20 s: most likely the frame joined the new network.
  if (!job.lost && Date.now() - job.lastSeen > 20000) {
    job.lost = true;
    wifiMsg = { kind: "warn", text: t("wifi.lost", { ssid: job.ssid, url: `${location.protocol}//${location.host}/` }) };
    renderWifi();
  }
  // Keep polling for 3 minutes: a failed attempt brings the frame back here.
  if (Date.now() - job.lastSeen < 180000) setTimeout(pollWifiJob, 2000);
}

$("#wifi-menu").addEventListener("click", async (e) => {
  // Clicks re-render the menu: the clicked node is then detached and the
  // document-level "click outside" handler would close the menu.
  e.stopPropagation();
  const row = e.target.closest(".wifi-row");
  if (row) {
    if (wifiJob) return;
    wifiOpen = wifiOpen === row.dataset.ssid ? null : row.dataset.ssid;
    wifiMsg = null;
    renderWifi();
    const input = [...$$(".wifi-pw-input")].find(i => i.dataset.ssid === wifiOpen);
    if (input) input.focus();
    return;
  }
  if (e.target.closest(".wifi-cancel")) { wifiOpen = null; wifiMsg = null; renderWifi(); return; }
  const eye = e.target.closest(".wifi-eye");
  if (eye) {
    const input = eye.parentElement.querySelector("input");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    input.focus();
    return;
  }
  const forget = e.target.closest(".wifi-forget");
  if (forget) {
    const ssid = forget.dataset.ssid;
    if (!confirm(t("wifi.forget_confirm", { ssid }))) return;
    try { await jpost("/api/wifi/forget", { ssid }); } catch (err) { wifiMsg = { kind: "error", text: errText(err) }; }
    loadWifi(false);
  }
});
$("#wifi-menu").addEventListener("submit", (e) => {
  const form = e.target.closest(".wifi-form");
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector(".wifi-pw-input");
  const pw = input ? input.value : "";
  if (input && pw.length < 8) {
    wifiMsg = { kind: "error", text: t("wifi.pw_short") };
    renderWifi();
    const again = [...$$(".wifi-pw-input")].find(i => i.dataset.ssid === form.dataset.ssid);
    if (again) again.focus();
    return;
  }
  startWifiConnect(form.dataset.ssid, pw);
});
$("#btn-wifi-rescan").onclick = (e) => { e.stopPropagation(); if (!wifiScanning) loadWifi(true); };

// ----- Popover menus: power (top right) and "More" (phone tab bar) -----
function closePopovers(except) {
  [["#btn-power", "#power-menu"], ["#btn-nav-more", "#more-menu"], ["#btn-options", "#options-menu"], ["#btn-wifi", "#wifi-menu"]].forEach(([b, m]) => {
    if (m === except) return;
    $(m).hidden = true;
    $(b).setAttribute("aria-expanded", "false");
  });
}
function togglePopover(btnSel, menuSel) {
  const menu = $(menuSel);
  const open = menu.hidden;
  closePopovers(menuSel);
  menu.hidden = !open;
  $(btnSel).setAttribute("aria-expanded", String(open));
  if (open) { const first = menu.querySelector("button, a"); if (first) first.focus(); }
}
$("#btn-power").onclick = (e) => { e.stopPropagation(); togglePopover("#btn-power", "#power-menu"); };
$("#btn-options").onclick = (e) => { e.stopPropagation(); togglePopover("#btn-options", "#options-menu"); };
$("#btn-wifi").onclick = (e) => {
  e.stopPropagation();
  togglePopover("#btn-wifi", "#wifi-menu");
  if (!$("#wifi-menu").hidden) openWifiMenu();
};
$("#btn-nav-more").onclick = (e) => { e.stopPropagation(); togglePopover("#btn-nav-more", "#more-menu"); };
document.addEventListener("click", (e) => {
  if (!e.target.closest(".popover")) closePopovers();
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const wasPower = !$("#power-menu").hidden, wasMore = !$("#more-menu").hidden, wasOptions = !$("#options-menu").hidden;
  const wasWifi = !$("#wifi-menu").hidden;
  closePopovers();
  if (wasWifi) $("#btn-wifi").focus();
  else if (wasOptions) $("#btn-options").focus();
  else if (wasPower) $("#btn-power").focus();
  else if (wasMore) $("#btn-nav-more").focus();
});

$("#btn-reboot").onclick = async () => {
  closePopovers();
  if (!confirm(t("maintenance.reboot_confirm"))) return;
  const fb = $("#reboot-feedback");
  setFeedback(fb, t("maintenance.rebooting"));
  try {
    await jpost("/api/reboot");
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  }
};

$("#btn-shutdown").onclick = async () => {
  closePopovers();
  if (!confirm(t("maintenance.shutdown_confirm"))) return;
  const fb = $("#reboot-feedback");
  setFeedback(fb, t("maintenance.shutting_down"));
  try {
    await jpost("/api/shutdown");
  } catch (e) {
    setFeedback(fb, errText(e), "error");
  }
};

// Accent colour: previews instantly, saved like any other setting (shown as
// "Language and colour" in the save bar).
let currentAccent = document.documentElement.dataset.accent || "lime";
function applyAccent(name) {
  currentAccent = name;
  document.documentElement.dataset.accent = name;
  $$('input[name="accent"]').forEach(r => { r.checked = r.value === name; });
  updateFavicon();
}

// Favicon (designed with Codex): a frame holding a tiny landscape, drawn in
// the chosen accent colour, so the browser tab matches the page.
const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0b0b0b"/><rect x="12" y="14" width="40" height="36" rx="4" fill="none" stroke="ACCENT" stroke-width="4"/><circle cx="24" cy="26" r="4" fill="#ffffff"/><path d="M18 44 31 30 39 38 46 31V44Z" fill="ACCENT"/></svg>`;
function updateFavicon() {
  const link = document.getElementById("favicon");
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  if (!link || !accent) return;
  link.href = "data:image/svg+xml," + encodeURIComponent(FAVICON_SVG.replaceAll("ACCENT", accent));
}
$$('input[name="accent"]').forEach(r => r.addEventListener("change", () => {
  if (!r.checked) return;
  applyAccent(r.value);
  updateDirty();
}));

// Language change previews instantly and is saved like any other setting
// (it shows up as "Language" in the save bar).
$("#lang-select").onchange = (e) => {
  currentLang = e.target.value;
  applyI18n();
  rerenderDynamicTexts();
};

// Source choice: the radio is the source of truth ("active source"); the
// matching settings panel is shown below. Takes effect on Save.
function showSourcePanel(name) {
  $$(".source-panel").forEach(p => { p.hidden = p.dataset.panel !== name; });
}

$$('input[name="source-active"]').forEach(r => {
  r.addEventListener("change", () => {
    if (!r.checked) return;
    showSourcePanel(r.value);
    updateDirty();
  });
});

// ======================================================================
// Boot
// ======================================================================
bindDirtyInputs();
setupCalendarDrag();
setupLocalTab();
applyI18n();
route(false);
renderStatus(null);
loadWifiLink();
loadAll().catch(e => {
  $("#status-body").innerHTML = `<p class="status-state is-error">${escapeHtml(t("status.problem"))}</p><p class="status-msg">${escapeHtml(t("fb.load_error", { err: e.message }))}</p>`;
});
setInterval(() => {
  jget("/api/status").then(renderStatus).catch(() => {});
  loadRotation();
  if (!updateBusy) loadUpdate();
  loadDisk();
  loadWifiLink();
}, 30000);
