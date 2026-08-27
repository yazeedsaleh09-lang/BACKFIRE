"""Build consistent local 16:9 WebP covers for the category grid."""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageEnhance, ImageOps


ROOT = Path(__file__).resolve().parents[1]
USER_SOURCES = Path(r"C:\Users\yazed\Pictures\v3")
OUTPUT = ROOT / "public" / "category-photos"
REVIEW_OUTPUT = ROOT / "artifacts" / "asset-review" / "category-covers.webp"

SOURCES = {
    "football": (USER_SOURCES / "d235b0fc9e60464918c18933037955c1.jpg", (0.5, 0.5), True),
    "saudi": (USER_SOURCES / "a61d57d3d6a9e1d7cdcd9b6538bfd1a9.jpg", (0.5, 0.5), True),
    "screen": (USER_SOURCES / "481bd0ab343ca2a4c0929771175b2206.jpg", (0.5, 0.28), True),
    "games": (USER_SOURCES / "9713cf1cd128ce88550b15149d69eee3.jpg", (0.5, 0.5), True),
    "anime": (USER_SOURCES / "ce5480b8b074653e91aa54e9ddd6bc29.jpg", (0.5, 0.45), True),
    "brands": (USER_SOURCES / "69e1b22de02ec4d50a37a58551246a2c.jpg", (0.5, 0.43), False),
    "food": (USER_SOURCES / "تنزيل.png", (0.5, 0.35), False),
    "general": (USER_SOURCES / "2c3c1bc9783da4dc5c7a0027badc0056.jpg", (0.5, 0.5), True),
    "islamic": (USER_SOURCES / "3de9f805c2089acc4d202147c5560be5.jpg", (0.5, 0.4), True),
}


def grade_photo(image: Image.Image) -> Image.Image:
    """Apply a restrained shared grade without making the photography synthetic."""

    image = ImageEnhance.Contrast(image).enhance(1.08)
    image = ImageEnhance.Color(image).enhance(0.96)
    return ImageEnhance.Sharpness(image).enhance(1.04)


def build_cover(
    source: Path,
    size: tuple[int, int],
    centering: tuple[float, float],
    is_photo: bool,
) -> Image.Image:
    with Image.open(source) as opened:
        image = ImageOps.exif_transpose(opened).convert("RGB")
        image = ImageOps.fit(
            image,
            size,
            method=Image.Resampling.LANCZOS,
            centering=centering,
        )
        return grade_photo(image) if is_photo else image


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for category_id, (source, centering, is_photo) in SOURCES.items():
        if not source.exists():
            raise FileNotFoundError(f"Missing source for {category_id}: {source}")
        for width, height, quality in ((1280, 720, 84), (640, 360, 82)):
            cover = build_cover(source, (width, height), centering, is_photo)
            destination = OUTPUT / f"{category_id}-{width}.webp"
            cover.save(destination, "WEBP", quality=quality, method=6)
            print(f"wrote {destination.relative_to(ROOT)} ({width}x{height})")

    review = Image.new("RGB", (960, 540), "#071b34")
    for index, category_id in enumerate(SOURCES):
        with Image.open(OUTPUT / f"{category_id}-640.webp") as cover:
            tile = cover.resize((320, 180), Image.Resampling.LANCZOS)
            review.paste(tile, ((index % 3) * 320, (index // 3) * 180))
    REVIEW_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    review.save(REVIEW_OUTPUT, "WEBP", quality=88, method=6)
    print(f"wrote {REVIEW_OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
