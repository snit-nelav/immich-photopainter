"""Cycle entry point: ``python -m photopainter``.

Flags:
  --dry-run             write a preview to /tmp instead of pushing the panel
  --force-asset <UUID>  pick this specific asset (skips the random rotation)
  --clear               send a clear screen and exit
  --ignore-schedule     bypass the active-hours and interval check
  --purge-cache         evict cached copies if the SD card is low on space, and exit
"""
from __future__ import annotations

import argparse
import fcntl
import logging
import logging.handlers
import os
import random
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

# Every-minute cron tick with no flag: decide "too early" before importing
# the heavy modules below (~2.7 s CPU on a Pi Zero 2 W vs ~0.3 s). See
# photopainter/quick.py; it can only skip, never trigger a refresh.
if __name__ == "__main__" and len(sys.argv) == 1:
    from photopainter.quick import quick_skip
    _reason = quick_skip(
        Path(os.environ.get("PHOTOPAINTER_CONFIG", "/etc/photopainter/config.yaml")),
        Path("/var/lib/photopainter/last_status.json"),
    )
    if _reason:
        print(f"{datetime.now():%Y-%m-%d %H:%M:%S},000 INFO photopainter.main: skip: {_reason}",
              file=sys.stderr)
        sys.exit(0)

from photopainter.config import load_config, Config
from photopainter import events_log
from photopainter.events_log import log_event
from photopainter.rotation import Rotation, slot_key
from photopainter.scheduler import should_refresh_now, write_last_status
from photopainter import image_processor
from photopainter.display import Display, WaveshareDisplay, MockDisplay
from photopainter.sources.base import Asset
from photopainter.sources.immich import ImmichSource
from photopainter.sources.local import LocalSource
from photopainter.sources.cached import CachingSource
from photopainter.cache import AssetCache

# Paths live on the persistent /var/lib volume so a reboot does NOT wipe the
# refresh lock or the preview file (both /run and /tmp are tmpfs on Trixie).
LOCK_PATH = Path("/var/lib/photopainter/refresh.lock")
LAST_STATUS_PATH = Path("/var/lib/photopainter/last_status.json")
PREVIEW_PATH = Path("/var/lib/photopainter/preview.png")
CONFIG_PATH = Path(os.environ.get("PHOTOPAINTER_CONFIG", "/etc/photopainter/config.yaml"))

MAX_PROCESS_RETRIES = 3


def setup_logging(cfg: Config) -> None:
    level_str = os.environ.get("PHOTOPAINTER_LOG_LEVEL", cfg.logging.level)
    level = getattr(logging, level_str.upper(), logging.INFO)
    root = logging.getLogger()
    root.setLevel(level)
    for h in list(root.handlers):
        root.removeHandler(h)
    fmt = logging.Formatter("%(asctime)s %(levelname)s %(name)s: %(message)s")
    sh = logging.StreamHandler()
    sh.setFormatter(fmt)
    root.addHandler(sh)
    try:
        cfg.logging.path.parent.mkdir(parents=True, exist_ok=True)
        fh = logging.handlers.WatchedFileHandler(cfg.logging.path)
        fh.setFormatter(fmt)
        root.addHandler(fh)
    except OSError as exc:
        logging.warning("file logging disabled: %s", exc)


def acquire_lock() -> int:
    LOCK_PATH.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(LOCK_PATH, os.O_RDWR | os.O_CREAT, 0o644)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return fd
    except BlockingIOError:
        os.close(fd)
        raise


def build_source(cfg: Config):
    """Return a source that quacks like CachingSource (exposes `fallback_used`).

    Local uploads need no caching layer (the file is already on disk), so we
    return the LocalSource directly with a synthetic fallback_used=False — the
    downstream code only checks this flag, never the cache itself.
    """
    if cfg.sources.active == "local":
        src = LocalSource(cfg.sources.local.path)
        # Duck-type the attribute expected by cycle() and _resolve_error_badge.
        src.fallback_used = False  # type: ignore[attr-defined]
        return src
    if cfg.sources.active == "immich":
        icfg = cfg.sources.immich
        upstream = ImmichSource(
            base_url=icfg.base_url,
            api_key=icfg.api_key,
            album_id=icfg.album_id,
            timeout_seconds=icfg.timeout_seconds,
        )
        cache = AssetCache(cfg.cache.path)
        return CachingSource(upstream, cache)
    raise NotImplementedError(f"source '{cfg.sources.active}' not implemented yet")


def _canvas_size(cfg: Config) -> tuple[int, int]:
    """Return the logical canvas size (w, h) given the physical frame rotation.
    Portrait for 0/180, landscape for 90/270."""
    if cfg.display.rotation in (0, 180):
        return cfg.display.canvas_width, cfg.display.canvas_height
    return cfg.display.canvas_height, cfg.display.canvas_width


def _wifi_link_up(iface: str = "wlan0") -> bool:
    """True if the Pi's Wi-Fi interface is associated to an access point.
    Read straight from sysfs so it is essentially free."""
    try:
        return Path(f"/sys/class/net/{iface}/operstate").read_text().strip() == "up"
    except OSError:
        return False


def _resolve_error_badge(source: CachingSource) -> tuple[bool, str]:
    """Decide whether to overlay an error badge on the photo and which one.

    Rules (evaluated every cycle, no extra refresh forced just for the icon):
      - "wifi"  : the Wi-Fi link itself is down (interface not associated).
                  Reserved strictly for the radio layer.
      - "alert" : everything else — Immich unreachable despite Wi-Fi up
                  (source.fallback_used), or any ERROR / non-Wi-Fi WARNING
                  logged in events.log since the last cycle_ok.
      - none    : healthy state.
    """
    if not _wifi_link_up():
        return True, "wifi"
    if source.fallback_used:
        return True, "alert"
    if events_log.has_alert_since_last_ok():
        return True, "alert"
    return False, "wifi"


def _try_process(
    source: CachingSource,
    cfg: Config,
    asset: Asset,
    canvas_w: int,
    canvas_h: int,
) -> tuple[bytes, "Image.Image"] | None:  # type: ignore[name-defined]
    """Download + process one asset. Returns (raw, rendered) on success, None on failure."""
    log = logging.getLogger("photopainter.cycle")
    try:
        raw = source.download(asset.id)
    except Exception as exc:
        log.warning("download failed for %s: %s", asset.id, exc)
        return None
    show_badge, badge_kind = _resolve_error_badge(source)
    try:
        rendered = image_processor.process(
            raw, canvas_w, canvas_h,
            cfg.display.rotation,
            cfg.display.compatible_mode,
            cfg.display.inverted_mode,
            cfg.display.background_color,
            cfg.display.brightness,
            cfg.display.saturation,
            cfg.display.sharpness,
            show_error_badge=show_badge,
            error_badge_kind=badge_kind,
        )
    except Exception as exc:
        log.warning("image processing failed for %s: %s", asset.id, exc)
        return None
    return raw, rendered


def cycle(cfg: Config, display: Display, force_asset: str | None = None) -> int:
    log = logging.getLogger("photopainter.cycle")
    rotation = Rotation(slot_key(cfg.sources.active, cfg.sources.immich.album_id))
    timings: dict[str, float] = {}

    t = time.perf_counter()
    source = build_source(cfg)
    all_assets = source.list_assets()
    timings["fetch_list"] = time.perf_counter() - t
    if source.fallback_used:
        log.warning("DEGRADED MODE: upstream unreachable, drawing from cache (%d assets)", len(all_assets))
        log_event("WARNING", "degraded_mode", reason="upstream_unreachable", cache_assets=len(all_assets))

    images = [a for a in all_assets if a.type == "IMAGE"]
    if not images:
        log.error("no IMAGE assets available (neither upstream nor cache)")
        log_event("ERROR", "no_assets")
        write_last_status(LAST_STATUS_PATH, "", timings, "no_assets")
        return 2
    if not source.fallback_used:
        rotation.sync_pool([a.id for a in images])

    canvas_w, canvas_h = _canvas_size(cfg)

    chosen: Asset | None = None
    rendered = None
    attempted_ids: set[str] = set()

    if force_asset:
        cands = [a for a in images if a.id == force_asset]
        if not cands:
            # The "redraw" path (rotation / display mode / enhancement edit) asks
            # to re-render the same asset that was last shown. After a source
            # switch (e.g. Immich → Local), the last asset id is no longer in
            # the current pool; fall back to a fresh pick instead of failing.
            log.warning("forced asset %s not in current source, falling back to a rotation pick", force_asset)
            force_asset = None
        else:
            chosen = cands[0]
            t = time.perf_counter()
            result = _try_process(source, cfg, chosen, canvas_w, canvas_h)
            timings.setdefault("download", 0.0)
            timings.setdefault("process", time.perf_counter() - t)
            if result is None:
                log.error("forced asset %s could not be processed", force_asset)
                write_last_status(LAST_STATUS_PATH, force_asset, timings, "force_asset_process_failed")
                return 4
            _, rendered = result
    if not force_asset and rendered is None:
        # Try up to MAX_PROCESS_RETRIES different assets if download/decode fails.
        for attempt in range(1, MAX_PROCESS_RETRIES + 1):
            pool = [a for a in images if a.id not in attempted_ids]
            if not pool:
                log.warning("no more candidate assets to try (after %d attempts)", attempt - 1)
                break
            # Round-based rotation: uniform pick among the photos not shown
            # yet this round; a new round starts once every photo is done.
            # In degraded mode the pool is only the cache, so never close the
            # round on that subset.
            chosen_id = rotation.pick([a.id for a in pool], allow_new_round=not source.fallback_used)
            candidate = next(a for a in pool if a.id == chosen_id)
            attempted_ids.add(candidate.id)
            log.info("attempt %d/%d: %s (%s)", attempt, MAX_PROCESS_RETRIES, candidate.id, candidate.filename or "n/a")
            t_attempt = time.perf_counter()
            result = _try_process(source, cfg, candidate, canvas_w, canvas_h)
            if result is not None:
                _, rendered = result
                chosen = candidate
                timings.setdefault("download", 0.0)
                timings["process"] = time.perf_counter() - t_attempt
                break
            # Unreadable (e.g. HEIC) or failed download: done for this round,
            # so it stops eating one retry on every single cycle.
            rotation.mark_skipped(candidate.id)
            log_event("WARNING", "asset_skipped", asset_id=candidate.id[:8], filename=candidate.filename or None)
        # Fallback: if all retries failed, draw from local cache directly.
        if rendered is None:
            log.warning("all %d attempts failed, falling back to local cache for the next picture", MAX_PROCESS_RETRIES)
            cache = AssetCache(cfg.cache.path)
            cache_pool = [aid for aid in cache.list_ids() if aid not in attempted_ids]
            if not cache_pool:
                log.error("no usable asset in cache either, giving up this cycle")
                write_last_status(LAST_STATUS_PATH, "", timings, "image_failed_after_retries")
                return 0
            cache_id = rotation.pick(cache_pool, allow_new_round=False)
            chosen = Asset(id=cache_id, type="IMAGE", filename="from_cache_fallback")
            t = time.perf_counter()
            try:
                raw = cache.get(cache_id)
                if raw is None:
                    raise RuntimeError("cache file disappeared between list and get")
                # All retries failed, we are pulling straight from the cache.
                # The badge kind depends on whether the failure is on the
                # radio layer (Wi-Fi off) or higher up (Immich KO or other).
                show_badge, badge_kind = _resolve_error_badge(source)
                rendered = image_processor.process(
                    raw, canvas_w, canvas_h,
                    cfg.display.rotation, cfg.display.compatible_mode,
                    cfg.display.inverted_mode, cfg.display.background_color,
                    cfg.display.brightness, cfg.display.saturation, cfg.display.sharpness,
                    show_error_badge=show_badge,
                    error_badge_kind=badge_kind,
                )
            except Exception as exc:
                log.error("cache fallback failed: %s", exc)
                log_event("ERROR", "cache_fallback_failed", asset_id=cache_id[:8], error=str(exc))
                write_last_status(LAST_STATUS_PATH, cache_id, timings, f"cache_fallback_failed: {exc}")
                return 0
            log_event("WARNING", "all_retries_failed_using_cache", asset_id=cache_id[:8])
            timings["process"] = time.perf_counter() - t

    assert chosen is not None and rendered is not None

    t = time.perf_counter()
    try:
        display.push(rendered, cfg.display.rotation)
    except Exception as exc:
        log.error("display push failed: %s", exc)
        log_event("ERROR", "display_failed", asset_id=chosen.id[:8], error=str(exc))
        write_last_status(LAST_STATUS_PATH, chosen.id, timings, f"display_failed: {exc}")
        return 5
    timings["display"] = time.perf_counter() - t
    log.info("display push completed in %.2fs", timings["display"])

    # Only update the live preview after a successful hardware push so it always
    # reflects what is actually on the panel.
    if not isinstance(display, MockDisplay):
        try:
            PREVIEW_PATH.parent.mkdir(parents=True, exist_ok=True)
            rendered.save(PREVIEW_PATH, format="PNG")
        except OSError as exc:
            log.warning("preview save failed: %s", exc)

    rotation.mark_shown(chosen.id)
    status = "success_fallback" if source.fallback_used else "success"
    write_last_status(
        LAST_STATUS_PATH, chosen.id, timings, status,
        filename=chosen.filename or None,
        date_taken=chosen.date_taken,
    )
    total = sum(timings.values())
    log.info("cycle OK (total %.2fs, status=%s)", total, status)
    log_event(
        "INFO", "cycle_ok",
        asset_id=chosen.id[:8],
        filename=chosen.filename or None,
        duration_s=round(total, 2),
        from_cache=source.fallback_used,
    )
    return 0


def purge_cache(cfg: Config) -> int:
    log = logging.getLogger("photopainter.purge")
    cache = AssetCache(cfg.cache.path)
    before_count, before_size = cache.file_count(), cache.total_size()
    removed, freed = cache.purge_excess()
    log.info(
        "purge: %d->%d files (-%d), %.2f->%.2f MB (freed %.2f MB)",
        before_count, cache.file_count(), removed,
        before_size / 1024 / 1024, cache.total_size() / 1024 / 1024, freed / 1024 / 1024,
    )
    if removed:
        log_event("INFO", "cache_purge", removed=removed, freed_mb=round(freed / 1024 / 1024, 1))
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="photopainter")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--force-asset")
    ap.add_argument("--clear", action="store_true")
    ap.add_argument("--ignore-schedule", action="store_true")
    ap.add_argument("--purge-cache", action="store_true")
    args = ap.parse_args(argv)

    try:
        cfg = load_config(CONFIG_PATH)
    except Exception as exc:
        print(f"invalid config: {exc}", file=sys.stderr)
        return 1
    setup_logging(cfg)
    log = logging.getLogger("photopainter.main")

    if args.purge_cache:
        return purge_cache(cfg)

    try:
        lock_fd = acquire_lock()
    except BlockingIOError:
        log.info("another refresh is in progress (lock held), exit 0")
        return 0
    except (PermissionError, OSError) as exc:
        # Should never happen now that the lock lives on /var/lib, but if it
        # does we want a visible trace instead of a silent crash.
        log.error("could not acquire lock: %s", exc)
        log_event("ERROR", "lock_failed", error=str(exc))
        try:
            write_last_status(LAST_STATUS_PATH, "", {}, f"lock_failed: {exc}")
        except Exception:
            pass
        return 1

    try:
        if args.clear:
            display: Display = MockDisplay() if args.dry_run else WaveshareDisplay()
            display.clear()
            return 0

        if not args.ignore_schedule and not args.force_asset:
            if cfg.scheduling.paused:
                log.info("skip: vacation mode (photo changes paused)")
                return 0
            do_refresh, reason = should_refresh_now(
                datetime.now(timezone.utc),
                cfg.scheduling.active_hours,
                cfg.scheduling.refresh_interval_minutes,
                LAST_STATUS_PATH,
            )
            if not do_refresh:
                log.info("skip: %s", reason)
                return 0
            log.info("refresh allowed: %s", reason)

        display = MockDisplay() if args.dry_run else WaveshareDisplay()
        return cycle(cfg, display, args.force_asset)
    finally:
        try:
            os.close(lock_fd)
        except Exception:
            pass


def _record_crash(exc: BaseException) -> None:
    """Last-ditch status write so an unexpected crash still shows up in /api/status."""
    try:
        import traceback as _tb
        write_last_status(LAST_STATUS_PATH, "", {},
                          f"crash: {exc.__class__.__name__}: {exc}")
        log_event("ERROR", "crash", error=f"{exc.__class__.__name__}: {exc}")
        # Keep a tail of the traceback alongside the regular log for debug.
        try:
            log = logging.getLogger("photopainter.crash")
            log.error("uncaught: %s", _tb.format_exc())
        except Exception:
            pass
    except Exception:
        pass


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except BaseException as exc:
        _record_crash(exc)
        sys.exit(1)
