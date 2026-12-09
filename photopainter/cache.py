"""Local on-disk cache of Immich photos — reduced "display copies", sized
automatically.

What is stored: not the original, but a display copy (see
image_processor.make_display_copy): orientation applied, HEIC converted,
downscaled so the short side is 800 px — no crop, no colour adjustment, no
dithering. That is enough for every frame rotation and display mode
(the panel is 800 px on its long side), so nothing visible is lost, and a
photo weighs ~150-300 KB instead of several MB.

How big it gets: no fixed limit. The cache keeps every photo of the album,
and only evicts the least recently used copies when free space on the SD card
would drop below RESERVE_BYTES. Photos the user sends to the frame (Local
source) take priority: the upload path calls ensure_free() first, which
evicts cached copies to make room — never the user's photos.

Each copy is "<asset_id>.jpg"; the file mtime is the access time (touched on
read), so LRU eviction orders files by mtime ascending. Leftover "*.bin"
originals from older versions are deleted on first use.
"""
from __future__ import annotations

import logging
import os
import shutil
from pathlib import Path

logger = logging.getLogger(__name__)

# Always keep this much free on the SD card (system, logs, updates, photos
# sent to the frame).
RESERVE_BYTES = 2 * 1024 ** 3
SUFFIX = ".jpg"


class AssetCache:
    def __init__(self, path: Path, reserve_bytes: int = RESERVE_BYTES) -> None:
        self.path = path
        self.reserve_bytes = reserve_bytes
        self.path.mkdir(parents=True, exist_ok=True)
        self._drop_legacy_originals()

    def _drop_legacy_originals(self) -> None:
        """Older versions cached full originals as *.bin (~4 MB each)."""
        for f in self.path.glob("*.bin"):
            try:
                f.unlink()
            except OSError:
                pass

    def _file_for(self, asset_id: str) -> Path:
        safe = "".join(c for c in asset_id if c.isalnum() or c == "-")
        return self.path / f"{safe}{SUFFIX}"

    def _files(self) -> list[Path]:
        return list(self.path.glob(f"*{SUFFIX}"))

    def has(self, asset_id: str) -> bool:
        return self._file_for(asset_id).exists()

    def get(self, asset_id: str) -> bytes | None:
        f = self._file_for(asset_id)
        if not f.exists():
            return None
        # Touch mtime so this asset becomes the most-recently used.
        try:
            os.utime(f, None)
        except OSError:
            pass
        return f.read_bytes()

    def put(self, asset_id: str, data: bytes) -> None:
        self.ensure_free(len(data))
        f = self._file_for(asset_id)
        tmp = f.with_suffix(f.suffix + ".tmp")
        tmp.write_bytes(data)
        tmp.replace(f)
        logger.debug("cache put %s (%d bytes)", asset_id[:8], len(data))

    def list_ids(self) -> list[str]:
        return [f.stem for f in self._files()]

    def total_size(self) -> int:
        return sum(f.stat().st_size for f in self._files())

    def file_count(self) -> int:
        return len(self._files())

    def free_bytes(self) -> int:
        return shutil.disk_usage(self.path).free

    def ensure_free(self, extra_bytes: int = 0) -> tuple[int, int]:
        """Evict least-recently-used copies until the card has at least
        reserve + extra_bytes free (or the cache is empty).
        Returns (files_removed, bytes_freed)."""
        need = self.reserve_bytes + max(0, extra_bytes)
        free = self.free_bytes()
        if free >= need:
            return (0, 0)
        files = sorted(self._files(), key=lambda f: f.stat().st_mtime)
        removed = freed = 0
        for f in files:
            if free >= need:
                break
            try:
                size = f.stat().st_size
                f.unlink()
            except OSError as exc:
                logger.warning("cache evict: failed on %s (%s)", f.name, exc)
                continue
            free += size
            removed += 1
            freed += size
        if removed:
            logger.info("cache: evicted %d copies (%.1f MB) to keep %.1f GB free",
                        removed, freed / 1024 / 1024, need / 1024 ** 3)
        return (removed, freed)

    # Nightly maintenance (cron --purge-cache): same rule as on write.
    purge_excess = ensure_free

    def clear_all(self) -> tuple[int, int]:
        """Remove every cached copy. Returns (files_removed, bytes_freed)."""
        removed = 0
        freed = 0
        for f in self._files():
            try:
                size = f.stat().st_size
                f.unlink()
                removed += 1
                freed += size
            except OSError as exc:
                logger.warning("cache clear: failed on %s (%s)", f.name, exc)
        return (removed, freed)


def gb_to_bytes(gb: float) -> int:
    return int(gb * 1024 * 1024 * 1024)
