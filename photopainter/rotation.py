"""Round-based photo rotation, sliced by source context.

Every photo of the current context is shown exactly once per *round*, in
random order. Once nothing is left, a new round starts and everything is
eligible again. A photo that cannot be decoded (e.g. a HEIC file Pillow
cannot read) is marked *skipped* for the round, so it never blocks the
rotation or burns retries on every cycle.

State lives in one JSON file, one slot per context:

    "local"                  the Local source
    "immich:<album_uuid>"    a given Immich album

    {"slots": {"<slot>": {"shown": [ids], "skipped": [ids], "total": 531,
                          "last": "<id>", "started_at": iso}}}

Rounds are not numbered: only the progress of the current round matters
(a "round" key left by older versions is ignored and dropped).

The cycle (cron) and the web UI (reset button, source/album switch) both
write this file, so every read-modify-write holds an exclusive flock on a
sidecar lock file — a reset done while a cycle is running is never lost.
"""
from __future__ import annotations

import contextlib
import fcntl
import json
import logging
import random
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator

logger = logging.getLogger(__name__)

DEFAULT_PATH = Path("/var/lib/photopainter/rotation.json")


def slot_key(source_active: str, immich_album_id: str = "") -> str:
    """Stable key identifying the current photo context."""
    if source_active == "immich":
        return f"immich:{immich_album_id}"
    return source_active


def _now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _empty_slot(total: int | None = None, last: str | None = None) -> dict:
    return {"shown": [], "skipped": [], "total": total,
            "last": last, "started_at": _now()}


@contextlib.contextmanager
def _locked_state(path: Path) -> Iterator[dict]:
    """Yield the whole state dict under an exclusive lock, persist it on exit."""
    path.parent.mkdir(parents=True, exist_ok=True)
    lock_path = path.with_suffix(path.suffix + ".lock")
    with open(lock_path, "a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        state: dict = {"slots": {}}
        if path.exists():
            try:
                raw = json.loads(path.read_text(encoding="utf-8"))
                if isinstance(raw, dict) and isinstance(raw.get("slots"), dict):
                    state = raw
            except (json.JSONDecodeError, OSError) as exc:
                logger.warning("rotation: state unreadable (%s), starting empty", exc)
        yield state
        state["updated_at"] = _now()
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_text(json.dumps(state, indent=2), encoding="utf-8")
        tmp.replace(path)


def _slot(state: dict, key: str) -> dict:
    slot = state["slots"].get(key)
    if not isinstance(slot, dict):
        slot = _empty_slot()
        state["slots"][key] = slot
    slot.setdefault("shown", [])
    slot.setdefault("skipped", [])
    slot.pop("round", None)
    return slot


class Rotation:
    def __init__(self, slot: str, path: Path = DEFAULT_PATH) -> None:
        self.slot = slot
        self.path = path

    def sync_pool(self, asset_ids: list[str]) -> None:
        """Align the round with the current album / folder content.

        Records the pool size (shown as N / total in the UI) and forgets the
        photos that were removed from the source since they were shown or
        skipped, so the "shown" counter only ever counts photos that still
        exist. Photos added mid-round need nothing: they are simply not done
        yet, so they are eligible in the current round.
        """
        pool = set(asset_ids)
        with _locked_state(self.path) as state:
            slot = _slot(state, self.slot)
            slot["total"] = len(pool)
            slot["shown"] = [a for a in slot["shown"] if a in pool]
            slot["skipped"] = [a for a in slot["skipped"] if a in pool]

    def pick(self, candidates: list[str], allow_new_round: bool = True) -> str:
        """Uniform random pick among the candidates not yet done this round.

        When every candidate is done and allow_new_round is True, a new round
        starts (the photo shown last is excluded from the first draw so the
        round boundary never repeats it back-to-back). With
        allow_new_round=False (cache fallback: the pool is only a subset of
        the album), the round is left untouched and any candidate may win.
        """
        if not candidates:
            raise ValueError("pick() needs at least one candidate")
        with _locked_state(self.path) as state:
            slot = _slot(state, self.slot)
            done = set(slot["shown"]) | set(slot["skipped"])
            remaining = [c for c in candidates if c not in done]
            if remaining:
                return random.choice(remaining)
            if not allow_new_round:
                return random.choice(candidates)
            last = slot.get("last")
            state["slots"][self.slot] = _empty_slot(slot.get("total"), last)
            logger.info("rotation: slot %s round complete, starting a new one", self.slot)
            pool = [c for c in candidates if c != last] or candidates
            return random.choice(pool)

    def mark_shown(self, asset_id: str) -> None:
        with _locked_state(self.path) as state:
            slot = _slot(state, self.slot)
            if asset_id not in slot["shown"]:
                slot["shown"].append(asset_id)
            if asset_id in slot["skipped"]:
                slot["skipped"].remove(asset_id)
            slot["last"] = asset_id

    def mark_skipped(self, asset_id: str) -> None:
        """Unreadable asset: count it as done for this round, retry next round."""
        with _locked_state(self.path) as state:
            slot = _slot(state, self.slot)
            if asset_id not in slot["skipped"] and asset_id not in slot["shown"]:
                slot["skipped"].append(asset_id)


def status(slot: str, path: Path = DEFAULT_PATH) -> dict:
    """Progress of the current round for one slot (read-only)."""
    with _locked_state(path) as state:
        s = state["slots"].get(slot)
        if not isinstance(s, dict):
            return {"shown": 0, "skipped": 0, "total": None, "started_at": None}
        return {
            "shown": len(s.get("shown", [])),
            "skipped": len(s.get("skipped", [])),
            "total": s.get("total"),
            "started_at": s.get("started_at"),
        }


def reset(slot: str | None = None, path: Path = DEFAULT_PATH) -> None:
    """Start a fresh round for one slot, or for every slot when slot is None.

    The known pool size is kept, so the UI can still show "0 of N" right
    after a reset instead of an unknown total until the next cycle.
    """
    with _locked_state(path) as state:
        keys = list(state["slots"]) if slot is None else [slot]
        for key in keys:
            old = state["slots"].get(key)
            total = old.get("total") if isinstance(old, dict) else None
            state["slots"][key] = _empty_slot(total)
