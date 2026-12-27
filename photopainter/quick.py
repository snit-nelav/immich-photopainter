"""Fast "nothing to do" check for the every-minute cron tick.

Cron runs ``python -m photopainter`` every minute; most ticks only find that
the interval has not elapsed yet. Importing the whole package (pydantic
config models, Pillow/numpy, requests…) costs ~2.7 s of CPU on a Pi Zero 2 W,
so ``__main__`` calls :func:`quick_skip` first, with nothing but PyYAML and
the scheduler loaded (~0.3 s).

It reads the three keys the decision needs straight from the YAML. Anything
unexpected (missing or legacy keys, odd types, unreadable file) returns
``None`` and the normal path decides, with full validation and migration:
this shortcut may only ever *skip*, never refresh on its own.
"""
from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from photopainter.scheduler import should_refresh_now


def _valid_hours(hours) -> bool:
    return (isinstance(hours, list) and len(hours) == 7
            and all(isinstance(row, list) and len(row) == 24
                    and all(isinstance(c, bool) for c in row) for row in hours))


def quick_skip(config_path: Path, status_path: Path) -> str | None:
    """Reason to skip this tick, or None when the full path must run."""
    try:
        import yaml
        with open(config_path, encoding="utf-8") as f:
            raw = yaml.safe_load(f) or {}
        sch = raw.get("scheduling") or {}
        if not isinstance(sch, dict) or "pause_enabled" in sch:
            return None  # legacy config: let load_config migrate it
        if sch.get("paused") is True:
            return "vacation mode (photo changes paused)"
        interval = sch.get("refresh_interval_minutes")
        hours = sch.get("active_hours")
        if not isinstance(interval, int) or isinstance(interval, bool) or interval <= 0:
            return None
        if not _valid_hours(hours):
            return None
        do_refresh, reason = should_refresh_now(datetime.now(timezone.utc), hours, interval, status_path)
        return None if do_refresh else reason
    except Exception:
        return None
