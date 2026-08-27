"""Create inspection-only contact sheets for the researched V3 still media."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageOps


WORKSPACE = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((WORKSPACE / "ASSET_MANIFEST.json").read_text(encoding="utf-8"))
OUTPUT = WORKSPACE / "artifacts" / "v3-media-review"


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    assets = [asset for asset in MANIFEST["assets"] if asset["processedMaster"].endswith(".webp")]
    per_sheet = 30
    for sheet_index in range(0, len(assets), per_sheet):
        batch = assets[sheet_index:sheet_index + per_sheet]
        sheet = Image.new("RGB", (1500, 5 * 220), "#081826")
        draw = ImageDraw.Draw(sheet)
        for index, asset in enumerate(batch):
            column = index % 6
            row = index // 6
            x = column * 250
            y = row * 220
            path = WORKSPACE / "public" / asset["processedMaster"].lstrip("/")
            with Image.open(path) as image:
                tile = ImageOps.fit(image.convert("RGB"), (240, 170), Image.Resampling.LANCZOS)
            sheet.paste(tile, (x + 5, y + 5))
            label = f"{asset['id']} {asset['targetUsage'][0]}"
            draw.text((x + 8, y + 180), label[:38], fill="#fff3dc")
        output = OUTPUT / f"contact-{sheet_index // per_sheet + 1}.webp"
        sheet.save(output, "WEBP", quality=86, method=6)
        print(output)


if __name__ == "__main__":
    main()

