"""Reference-vs-implementation evidence: side-by-side, 50% overlay, and abs-diff heat map per screen.
Usage: python scripts/compare-fidelity.py [after-dir] [out-dir]
Each reference is compared at its own viewport (1672x941 unless noted)."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageOps

PKG = Path(r'C:/Users/yazed/Downloads/Ajeebha-V5-Fixed/Ajeebha-V5-Identity-Completion')
AFTER = Path(sys.argv[1] if len(sys.argv) > 1 else 'artifacts/v5-fidelity/after')
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else 'artifacts/v5-fidelity/compare')
OUT.mkdir(parents=True, exist_ok=True)

PAIRS = [
    ('screens/home-hero.png', 'ref-home.png', 'home-hero'),
    ('screens/setup-teams.png', 'ref-teams.png', 'setup-teams'),
    ('screens/categories-locked.png', 'ref-categories.png', 'categories'),
    ('screens/setup-abilities.png', 'ref-abilities.png', 'setup-abilities'),
    ('screens/auction.png', 'ref-auction.png', 'auction'),
    ('screens/image-hint.png', 'ref-image-hint.png', 'image-hint'),
    ('screens/text-hint.png', 'ref-text-hint.png', 'text-hint'),
    ('screens/challenge.png', 'ref-challenge.png', 'challenge'),
    ('screens/judgment.png', 'ref-judgment-selected.png', 'judgment'),
    ('screens/result.png', 'ref-result.png', 'result'),
    ('screens/how-to-play.jpeg', 'ref-how-to.png', 'how-to-play'),
    ('screens/home-below-hero.png', 'ref-home-full.png', 'home-below-hero'),
]

def load(path):
    return Image.open(path).convert('RGB')

rows = []
for ref_rel, cap_name, label in PAIRS:
    ref_path, cap_path = PKG / ref_rel, AFTER / cap_name
    if not cap_path.exists():
        rows.append((label, 'MISSING capture', ''))
        continue
    ref, cap = load(ref_path), load(cap_path)
    if label == 'how-to-play':
        # owner screenshot is 1290 wide; scale it to the 1672 frame (header cropped in the owner shot)
        ref = ref.resize((1672, round(ref.height * 1672 / ref.width)), Image.LANCZOS)
    if label == 'home-below-hero':
        # reference is the page below the hero at 1065px width; compare against the full-page capture
        # scaled to the same width, starting where the hero ends
        cap = cap.resize((ref.width, round(cap.height * ref.width / cap.width)), Image.LANCZOS)
        hero_h = round(941 * ref.width / 1672)
        cap = cap.crop((0, hero_h, ref.width, min(cap.height, hero_h + ref.height)))
    w, h = ref.size
    cap_c = ImageOps.pad(cap, (w, h), color=(255, 0, 255), centering=(0, 0)) if cap.size != (w, h) else cap
    side = Image.new('RGB', (w * 2 + 20, h), (255, 0, 255))
    side.paste(ref, (0, 0)); side.paste(cap_c, (w + 20, 0))
    side.resize((side.width // 2, side.height // 2), Image.LANCZOS).save(OUT / f'{label}-side.png')
    Image.blend(ref, cap_c, 0.5).save(OUT / f'{label}-overlay.png')
    diff = ImageChops.difference(ref, cap_c)
    arr = np.array(diff).astype(np.int16).sum(axis=2)
    mean = float(arr.mean()) / 3
    heat = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert('L')
    ImageOps.colorize(heat, black=(247, 245, 239), white=(139, 52, 52)).save(OUT / f'{label}-diff.png')
    rows.append((label, f'{cap.size[0]}x{cap.size[1]} vs ref {w}x{h}', f'mean abs diff {mean:.1f}/255'))

for row in rows:
    print(' | '.join(row))
