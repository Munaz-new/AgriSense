"""Render and cache transparent-composited leaf & lesion spot highlight overlays."""
from io import BytesIO
from pathlib import Path
import sys
from threading import Lock

from PIL import Image, ImageOps

_OVERLAY_LOCKS: dict[str, Lock] = {}
_OVERLAY_LOCKS_GUARD = Lock()
_SEGMENTER = None


def _get_lock(obs_id: str) -> Lock:
    with _OVERLAY_LOCKS_GUARD:
        lock = _OVERLAY_LOCKS.get(obs_id)
        if lock is None:
            lock = Lock()
            _OVERLAY_LOCKS[obs_id] = lock
        return lock


def _get_segmenter():
    global _SEGMENTER
    if _SEGMENTER is None:
        repository = str(Path(__file__).resolve().parents[2])
        if repository not in sys.path:
            sys.path.insert(0, repository)
        from model.agrisense_model.segmentation import TomatoSeveritySegmenter

        _SEGMENTER = TomatoSeveritySegmenter()
    return _SEGMENTER


def safe_upload_path(upload_dir: Path, image_path: str) -> Path | None:
    if not image_path:
        return None
    relative = image_path.removeprefix('/uploads/').lstrip('/')
    base = upload_dir.resolve()
    candidate = (base / relative).resolve()
    try:
        candidate.relative_to(base)
    except ValueError:
        return None
    if not candidate.is_file():
        return None
    return candidate


def get_or_create_lesion_overlay(
    overlay_dir: Path,
    upload_dir: Path,
    observation_id: str,
    image_path: str,
    disease: str | None,
) -> Path | None:
    source_path = safe_upload_path(upload_dir, image_path)
    if source_path is None:
        return None

    safe_id = ''.join(ch for ch in observation_id if ch.isalnum() or ch in ('-', '_'))
    if not safe_id:
        return None
    target = overlay_dir / f'{safe_id}.png'

    with _get_lock(safe_id):
        if target.is_file() and target.stat().st_size > 0:
            return target
        raw = source_path.read_bytes()
        with Image.open(BytesIO(raw)) as opened:
            rgb = ImageOps.exif_transpose(opened).convert('RGB')
        # Cap dimensions slightly for fast rendering on very large uploads while preserving aspect ratio.
        rgb.thumbnail((960, 960), Image.Resampling.LANCZOS)
        segmenter = _get_segmenter()
        leaf_mask, _ = segmenter.segment_leaf(rgb)
        lesion_mask, _ = segmenter.segment_lesions(rgb, leaf_mask, disease=disease)
        overlay = segmenter.generate_overlay(rgb, leaf_mask, lesion_mask)
        composited = Image.alpha_composite(rgb.convert('RGBA'), overlay).convert('RGB')
        overlay_dir.mkdir(parents=True, exist_ok=True)
        tmp = target.with_suffix('.tmp.png')
        composited.save(tmp, format='PNG', optimize=True)
        tmp.replace(target)
        return target
