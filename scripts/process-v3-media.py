"""Normalize user-supplied V3 artwork without modifying the originals.

Outputs answer-safe WebP files plus a private repository manifest. The public
filenames and embedded metadata never contain target answers.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps


WORKSPACE = Path(__file__).resolve().parents[1]
SOURCE_ROOT = Path(r"C:\Users\yazed\Pictures\v3")
OUTPUT_ROOT = WORKSPACE / "public" / "v3-media" / "user"
MANIFEST_PATH = WORKSPACE / "ASSET_MANIFEST.json"

USER_ASSETS = (
    ("2c3c1bc9783da4dc5c7a0027badc0056.jpg", "general", "general-library", (0.50, 0.48)),
    ("3de9f805c2089acc4d202147c5560be5.jpg", "islamic", "islamic-prophets-mosque", (0.49, 0.56)),
    ("481bd0ab343ca2a4c0929771175b2206.jpg", "screen", "screen-cinema", (0.52, 0.36)),
    ("69e1b22de02ec4d50a37a58551246a2c.jpg", "brands", "brands-gucci", (0.56, 0.54)),
    ("9713cf1cd128ce88550b15149d69eee3.jpg", "games", "games-super-nintendo", (0.50, 0.50)),
    ("a61d57d3d6a9e1d7cdcd9b6538bfd1a9.jpg", "saudi", "saudi-tuwaiq", (0.50, 0.55)),
    ("ce5480b8b074653e91aa54e9ddd6bc29.jpg", "anime", "anime-one-piece", (0.48, 0.48)),
    ("d235b0fc9e60464918c18933037955c1.jpg", "football", "football-lionel-messi", (0.54, 0.55)),
    ("تنزيل.png", "food", "food-sushi", (0.50, 0.50)),
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def normalize(image: Image.Image) -> Image.Image:
    normalized = ImageOps.exif_transpose(image).convert("RGB")
    normalized = ImageEnhance.Contrast(normalized).enhance(1.04)
    normalized = ImageEnhance.Color(normalized).enhance(0.96)
    return normalized


def contain(image: Image.Image, maximum: int) -> Image.Image:
    result = image.copy()
    result.thumbnail((maximum, maximum), Image.Resampling.LANCZOS)
    return result


def crop_ratio(image: Image.Image, ratio: float, focal: tuple[float, float]) -> Image.Image:
    width, height = image.size
    crop_size = max(96, round(min(width, height) * ratio))
    center_x = round(width * focal[0])
    center_y = round(height * focal[1])
    left = min(max(0, center_x - crop_size // 2), width - crop_size)
    top = min(max(0, center_y - crop_size // 2), height - crop_size)
    return image.crop((left, top, left + crop_size, top + crop_size)).resize((960, 960), Image.Resampling.LANCZOS)


def cover(image: Image.Image, width: int, focal: tuple[float, float]) -> Image.Image:
    height = round(width * 9 / 16)
    return ImageOps.fit(
        image,
        (width, height),
        method=Image.Resampling.LANCZOS,
        centering=focal,
    )


def save_webp(image: Image.Image, path: Path, quality: int = 82) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", quality=quality, method=6, exif=b"", icc_profile=None)


def main() -> None:
    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    manifest = []
    for index, (filename, category, target_id, focal) in enumerate(USER_ASSETS, start=1):
        source = SOURCE_ROOT / filename
        if not source.is_file():
            raise FileNotFoundError(f"Missing required V3 user asset: {source}")
        with Image.open(source) as raw:
            original_dimensions = raw.size
            normalized = normalize(raw)

        public_id = f"u{index:03d}"
        master = contain(normalized, 1600)
        master_path = OUTPUT_ROOT / f"{public_id}.webp"
        save_webp(master, master_path, quality=86)

        responsive_paths = []
        for width in (640, 1280):
            output = OUTPUT_ROOT / f"{public_id}-{width}.webp"
            save_webp(cover(normalized, width, focal), output)
            responsive_paths.append(f"/{output.relative_to(WORKSPACE / 'public').as_posix()}")

        stages = []
        for stage, ratio in enumerate((0.18, 0.30, 0.46, 0.68, 1.0), start=1):
            frame = crop_ratio(normalized, ratio, focal)
            if stage == 1:
                frame = frame.filter(ImageFilter.GaussianBlur(radius=10))
            elif stage == 2:
                frame = frame.filter(ImageFilter.GaussianBlur(radius=5))
            output = OUTPUT_ROOT / f"{public_id}-s{stage}.webp"
            save_webp(frame, output, quality=84)
            stages.append(f"/{output.relative_to(WORKSPACE / 'public').as_posix()}")

        manifest.append(
            {
                "id": public_id,
                "origin": "user-supplied",
                "originalFilename": filename,
                "originalPath": str(source),
                "originalDimensions": {"width": original_dimensions[0], "height": original_dimensions[1]},
                "originalSha256": sha256(source),
                "processedMaster": f"/{master_path.relative_to(WORKSPACE / 'public').as_posix()}",
                "responsiveVariants": responsive_paths,
                "progressiveStages": stages,
                "transform": "EXIF orientation normalized; RGB conversion; restrained contrast/color normalization; metadata stripped; WebP master, 16:9 responsive covers, and five nondestructive crop/blur stages.",
                "category": category,
                "targetUsage": [target_id],
                "sourceUrl": None,
                "licenseStatus": "User supplied and explicitly authorized for this V3 project; upstream creator/license not independently established.",
                "verificationStatus": "decoded-and-processed",
            }
        )

    existing = {"version": 3, "generatedAt": "2026-08-26", "assets": []}
    if MANIFEST_PATH.is_file():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    web_assets = [asset for asset in existing.get("assets", []) if asset.get("origin") != "user-supplied"]
    payload = {"version": 3, "generatedAt": "2026-08-26", "assets": [*manifest, *web_assets]}
    MANIFEST_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # Escape the Arabic workspace path for Windows consoles using a legacy
    # active code page; the manifest itself remains UTF-8 Arabic-capable JSON.
    print(json.dumps({"processed": len(manifest), "output": str(OUTPUT_ROOT)}, ensure_ascii=True))


if __name__ == "__main__":
    main()
