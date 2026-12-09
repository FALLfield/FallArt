"""Resolve public FallArt IDs against current and historical input filenames."""
import re
from pathlib import Path


def canonical_id(value):
    match = re.fullmatch(r'(?:FA|STY)-(\d{3})', value)
    if not match:
        raise ValueError(f'Invalid style ID: {value!r} (expected FA-NNN)')
    return 'FA-' + match[1]


def aliases(value):
    sid = canonical_id(value)
    return sid, 'STY-' + sid[3:]


def card_path(root, sid):
    for name in aliases(sid):
        matches = sorted(Path(root).glob(f'*{name}_*.md'))
        if matches:
            return matches[0]
    raise FileNotFoundError(f'No card for {sid} in {root}')


def reference_images(root, sid):
    for name in aliases(sid):
        images = sorted(p for p in (Path(root) / name).glob('r*.*')
                        if p.is_file() and p.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'})
        if images:
            return images
    raise FileNotFoundError(f'No reference images for {sid} in {root}')
