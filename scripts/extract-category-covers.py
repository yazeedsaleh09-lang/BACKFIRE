"""Extract the nine approved category collage cards from the locked reference
screens/categories-locked.png (ASSET-LOCK sha256 98257b66…) into clean production
covers. The baked label text and selection circle inside each card's ivory strip are
filled with the strip's own ivory so the live DOM label never sits on printed text
(ASSET-POLICY). The locked reference bytes are never modified."""
from pathlib import Path
import hashlib
import numpy as np
from PIL import Image

PKG = Path(r'C:/Users/yazed/Downloads/Ajeebha-V5-Fixed/Ajeebha-V5-Identity-Completion')
SRC = PKG / 'screens' / 'categories-locked.png'
OUT = Path('public/category-covers')
OUT.mkdir(parents=True, exist_ok=True)

digest = hashlib.sha256(SRC.read_bytes()).hexdigest()
assert digest == '98257b66410efc2a1e26ff68432da859ee61ad8dd04c948a8f92c0441a7353c4', digest

ref = np.array(Image.open(SRC).convert('RGB')).astype(np.int16)
# card rectangles measured from the locked reference (column runs / row runs of non-paper pixels)
cols = [(1103, 1586), (597, 1074), (86, 568)]     # RTL: right, middle, left
rows = [(274, 427), (455, 607), (633, 786)]
ids = [['saudi', 'football', 'screen'], ['games', 'anime', 'brands'], ['food', 'general', 'islamic']]
W, H = 484, 156

def ivory(px):
    r, g, b = px[..., 0], px[..., 1], px[..., 2]
    return (r > 198) & (g > 192) & (b > 182) & ((r - b) < 48)

def erode(mask, steps):
    inner = mask.copy()
    for _ in range(steps):
        e = inner.copy()
        e[1:, :] &= inner[:-1, :]; e[:-1, :] &= inner[1:, :]
        e[:, 1:] &= inner[:, :-1]; e[:, :-1] &= inner[:, 1:]
        inner = e
    return inner

def fill_holes(mask):
    """Return pixels enclosed by `mask` (True region) that are not connected to the border."""
    h, w = mask.shape
    outside = ~mask
    reach = np.zeros_like(mask)
    reach[0, :] = outside[0, :]; reach[-1, :] = outside[-1, :]
    reach[:, 0] = outside[:, 0]; reach[:, -1] = outside[:, -1]
    while True:
        grown = reach.copy()
        grown[1:, :] |= reach[:-1, :]; grown[:-1, :] |= reach[1:, :]
        grown[:, 1:] |= reach[:, :-1]; grown[:, :-1] |= reach[:, 1:]
        grown &= outside
        if np.array_equal(grown, reach):
            break
        reach = grown
    return outside & ~reach

for r, (y0, y1) in enumerate(rows):
    for c, (x0, x1) in enumerate(cols):
        cid = ids[r][c]
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        card = ref[cy - H // 2: cy + H // 2, cx - W // 2: cx + W // 2].copy()
        # label strip lives in the bottom-right corner (RTL start); search a generous window
        win = card[H - 70:H, W - 290:W]
        strip = ivory(win)
        # keep only the ivory component touching the window's right/bottom edge region
        holes = fill_holes(strip)
        tone = np.median(win[strip], axis=0)
        # flatten the whole strip interior (ivory + text/circle holes), keeping the torn 3px rim,
        # so no anti-aliased remnant of the printed label survives under the live DOM label
        interior = erode(strip | holes, 3)
        rng = np.random.default_rng(7)
        noise = rng.integers(-3, 4, size=(interior.sum(), 3))
        win[interior] = np.clip(tone + noise, 0, 255)
        card[H - 70:H, W - 290:W] = win
        img = Image.fromarray(card.astype(np.uint8))
        img.save(OUT / f'{cid}.png', optimize=True)
        img.save(OUT / f'{cid}.webp', quality=90, method=6)
        print(cid, 'strip px', int(strip.sum()), 'flattened', int(interior.sum()), 'tone', tone.astype(int).tolist())
print('done', sorted(p.name for p in OUT.iterdir()))
