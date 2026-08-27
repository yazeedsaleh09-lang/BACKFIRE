"""Retrieve target-specific, freely licensed V3 media from Wikimedia Commons.

Discovery and provenance use the Commons API. Each selected raster/thumbnail is
stored locally under an answer-safe id; originals remain at their source. The
script also resolves supplemental Arabic Wikipedia citations to canonical pages.
"""

from __future__ import annotations

import html
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image, ImageEnhance, ImageFilter, ImageOps


WORKSPACE = Path(__file__).resolve().parents[1]
OUTPUT_ROOT = WORKSPACE / "public" / "v3-media" / "web"
MANIFEST_PATH = WORKSPACE / "ASSET_MANIFEST.json"
RESEARCH_PATH = WORKSPACE / "CONTENT_RESEARCH.json"
EXPANDED_PATH = WORKSPACE / "src" / "content" / "expanded.ts"
USER_AGENT = "AjeebhaV3ContentAudit/1.0 (research client; https://openai.com/)"
RETRIEVED_AT = "2026-08-26"
FORCE_REFRESH: set[str] = set()
SOURCE_QUERY_OVERRIDES = {
    "football-al-nassr": "نادي النصر السعودي",
    "football-al-ittihad": "نادي الاتحاد السعودي",
    "football-penalty-kick": "ركلة جزاء كرة القدم",
    "saudi-kingdom-centre": "مركز المملكة الرياض",
    "screen-breaking-bad": "اختلال ضال مسلسل",
    "screen-the-office": "المكتب مسلسل أمريكي",
    "screen-interstellar": "بين النجوم فيلم",
    "screen-up": "فوق فيلم 2009",
    "screen-money-heist": "لا كاسا دي بابل",
    "screen-stranger-things": "أشياء غريبة مسلسل",
    "screen-rashash": "رشاش مسلسل",
    "brands-lego": "مجموعة ليغو",
    "food-hummus": "حمص بطحينة",
    "food-burger": "همبرغر",
    "general-lion": "أسد حيوان",
    "general-honeybee": "نحل العسل",
    "islamic-hajj": "الحج في الإسلام",
}

# Arabic search is the preferred discovery path, but a handful of short or
# transliterated answers reliably resolve to a namesake, adaptation, character,
# or disambiguation page. Keep these exact, target-level secondary references
# deterministic instead of accepting a superficially similar first search hit.
DIRECT_SOURCE_OVERRIDES = {
    "football-al-nassr": {
        "title": "Al Nassr FC",
        "url": "https://en.wikipedia.org/wiki/Al_Nassr_FC",
    },
    "football-al-ittihad": {
        "title": "Al-Ittihad Club (Jeddah)",
        "url": "https://en.wikipedia.org/wiki/Al-Ittihad_Club_(Jeddah)",
    },
    "football-penalty-kick": {
        "title": "Penalty kick (association football)",
        "url": "https://en.wikipedia.org/wiki/Penalty_kick_(association_football)",
    },
    "saudi-kingdom-centre": {
        "title": "Kingdom Centre",
        "url": "https://en.wikipedia.org/wiki/Kingdom_Centre",
    },
    "screen-money-heist": {
        "title": "Money Heist",
        "url": "https://en.wikipedia.org/wiki/Money_Heist",
    },
    "screen-breaking-bad": {
        "title": "Breaking Bad",
        "url": "https://en.wikipedia.org/wiki/Breaking_Bad",
    },
    "screen-the-office": {
        "title": "The Office (American TV series)",
        "url": "https://en.wikipedia.org/wiki/The_Office_(American_TV_series)",
    },
    "screen-interstellar": {
        "title": "Interstellar (film)",
        "url": "https://en.wikipedia.org/wiki/Interstellar_(film)",
    },
    "screen-up": {
        "title": "Up (2009 film)",
        "url": "https://en.wikipedia.org/wiki/Up_(2009_film)",
    },
    "screen-stranger-things": {
        "title": "Stranger Things",
        "url": "https://en.wikipedia.org/wiki/Stranger_Things",
    },
    "screen-rashash": {
        "title": "Rashash (TV series)",
        "url": "https://en.wikipedia.org/wiki/Rashash_(TV_series)",
    },
    "games-god-of-war": {
        "title": "God of War (franchise)",
        "url": "https://en.wikipedia.org/wiki/God_of_War_(franchise)",
    },
    "games-sonic": {
        "title": "Sonic the Hedgehog",
        "url": "https://en.wikipedia.org/wiki/Sonic_the_Hedgehog",
    },
    "games-league-of-legends": {
        "title": "League of Legends",
        "url": "https://en.wikipedia.org/wiki/League_of_Legends",
    },
    "games-super-nintendo": {
        "title": "Super Nintendo Entertainment System",
        "url": "https://en.wikipedia.org/wiki/Super_Nintendo_Entertainment_System",
    },
    "anime-sailor-moon": {
        "title": "Sailor Moon",
        "url": "https://en.wikipedia.org/wiki/Sailor_Moon",
    },
    "anime-akira": {
        "title": "Akira (1988 film)",
        "url": "https://en.wikipedia.org/wiki/Akira_(1988_film)",
    },
    "anime-cowboy-bebop": {
        "title": "Cowboy Bebop",
        "url": "https://en.wikipedia.org/wiki/Cowboy_Bebop",
    },
    "brands-lego": {
        "title": "Lego",
        "url": "https://en.wikipedia.org/wiki/Lego",
    },
    "food-hummus": {
        "title": "Hummus",
        "url": "https://en.wikipedia.org/wiki/Hummus",
    },
    "food-burger": {
        "title": "Hamburger",
        "url": "https://en.wikipedia.org/wiki/Hamburger",
    },
    "general-lion": {
        "title": "Lion",
        "url": "https://en.wikipedia.org/wiki/Lion",
    },
    "general-honeybee": {
        "title": "Western honey bee",
        "url": "https://en.wikipedia.org/wiki/Western_honey_bee",
    },
    "islamic-hajj": {
        "title": "Hajj",
        "url": "https://en.wikipedia.org/wiki/Hajj",
    },
}

# All selections are semantically tied to the target. Queries deliberately ask
# for real photos, objects, venues, or genuine marks rather than AI substitutes.
MEDIA_PLAN = (
    # football
    ("football-salem-al-dawsari", "Salem Al-Dawsari Saudi football", "progressive-image"),
    ("football-al-hilal", "Al Hilal SFC", "progressive-image"),
    ("football-real-madrid", "Real Madrid Santiago Bernabeu", "progressive-image"),
    ("football-world-cup", "FIFA World Cup trophy", "progressive-image"),
    ("football-cristiano-ronaldo", "Cristiano Ronaldo Portugal football", "progressive-image"),
    ("football-barcelona", "FC Barcelona Camp Nou", "image"),
    ("football-saudi-national-team", "Saudi Arabia national football team", "mixed"),
    # saudi
    ("saudi-hegra", "Hegra Mada'in Salih Saudi Arabia", "progressive-image"),
    ("saudi-diriyah", "At-Turaif Diriyah Saudi Arabia", "progressive-image"),
    ("saudi-jeddah", "intitle:Jeddah skyline Corniche", "progressive-image"),
    ("saudi-ardah", "Saudi Ardah dance", "progressive-image"),
    ("saudi-king-fahd-fountain", "King Fahd Fountain Jeddah", "progressive-image"),
    ("saudi-vision-2030", "Saudi Vision 2030 logo", "logo"),
    ("saudi-neom", "NEOM Saudi Arabia logo", "logo"),
    ("saudi-king-abdulaziz", "intitle:Ibn Saud portrait", "image"),
    # screen
    ("screen-breaking-bad", "intitle:Breaking Bad Albuquerque", "progressive-image"),
    ("screen-game-of-thrones", "Game of Thrones Dubrovnik filming location", "progressive-image"),
    ("screen-friends", "Central Perk Friends set", "progressive-image"),
    ("screen-the-office", "The Office Scranton sign", "progressive-image"),
    ("screen-interstellar", "black hole accretion disk NASA", "progressive-image"),
    ("screen-inception", "spinning top", "image"),
    ("screen-godfather", "Bar Vitelli Savoca Godfather", "mixed"),
    # games
    ("games-zelda", "The Legend of Zelda cosplay Link", "progressive-image"),
    ("games-fortnite", "Fortnite cosplay", "progressive-image"),
    ("games-playstation", "Sony PlayStation console", "progressive-image"),
    ("games-ea-fc", "EA Sports FC video game", "progressive-image"),
    ("games-call-of-duty", "Call of Duty video game event", "progressive-image"),
    ("games-last-of-us", "The Last of Us cosplay", "image"),
    ("games-god-of-war", "God of War Kratos cosplay", "mixed"),
    ("games-elden-ring", "Elden Ring cosplay", "image"),
    # anime
    ("anime-naruto", "Naruto cosplay", "progressive-image"),
    ("anime-attack-on-titan", "Attack on Titan cosplay", "progressive-image"),
    ("anime-demon-slayer", "Demon Slayer cosplay", "progressive-image"),
    ("anime-death-note", "Death Note cosplay", "progressive-image"),
    ("anime-fullmetal", "Fullmetal Alchemist cosplay", "progressive-image"),
    ("anime-jujutsu-kaisen", "Jujutsu Kaisen cosplay", "image"),
    ("anime-my-hero-academia", "My Hero Academia cosplay", "mixed"),
    # brands
    ("brands-apple", "Apple logo SVG", "logo"),
    ("brands-nike", "Nike swoosh logo SVG", "logo"),
    ("brands-adidas", "Adidas logo SVG", "logo"),
    ("brands-coca-cola", "Coca-Cola logo SVG", "logo"),
    ("brands-mcdonalds", "McDonald's golden arches logo SVG", "logo"),
    ("brands-starbucks", "intitle:Starbucks logo", "logo"),
    ("brands-ikea", "IKEA logo SVG", "logo"),
    ("brands-toyota", "Toyota logo SVG", "logo"),
    # food
    ("food-kabsa", "Kabsa Saudi dish", "progressive-image"),
    ("food-mandi", "Mandi rice dish", "progressive-image"),
    ("food-shawarma", "Shawarma vertical rotisserie", "progressive-image"),
    ("food-falafel", "Falafel plate", "progressive-image"),
    ("food-hummus", "Hummus plate", "progressive-image"),
    ("food-pizza", "Neapolitan pizza", "image"),
    ("food-dates", "dates fruit palm", "mixed"),
    # general
    ("general-earth", "Earth full disk NASA", "progressive-image"),
    ("general-moon", "intitle:Full Moon lunar disk", "progressive-image"),
    ("general-sun", "intitle:Sun Solar Dynamics Observatory", "progressive-image"),
    ("general-mars", "intitle:Mars true color planet", "progressive-image"),
    ("general-jupiter", "intitle:Jupiter planet Great Red Spot", "progressive-image"),
    ("general-nile", "Nile river satellite NASA", "image"),
    ("general-everest", "Mount Everest", "mixed"),
    # islamic
    ("islamic-kaaba", "Kaaba Mecca", "progressive-image"),
    ("islamic-hajj", "Hajj pilgrims Arafat", "progressive-image"),
    ("islamic-umrah", "Umrah pilgrims Kaaba", "progressive-image"),
    ("islamic-quran", "intitle:Quran open book", "progressive-image"),
    ("islamic-prayer", "intitle:Muslims praying mosque", "progressive-image"),
    ("islamic-arafat", "Mount Arafat", "image"),
    ("islamic-hira", "Cave Hira Jabal al-Nour", "mixed"),
)


def api_json(endpoint: str, params: dict[str, str], retries: int = 5) -> dict[str, Any]:
    query = urllib.parse.urlencode({**params, "format": "json", "formatversion": "2"})
    request = urllib.request.Request(f"{endpoint}?{query}", headers={"User-Agent": USER_AGENT})
    time.sleep(0.8)
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                return json.load(response)
        except Exception:
            if attempt + 1 == retries:
                raise
            time.sleep(10 * (attempt + 1))
    raise RuntimeError("unreachable")


def download(url: str, path: Path, retries: int = 5) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    time.sleep(0.8)
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                path.write_bytes(response.read())
            return
        except Exception:
            if attempt + 1 == retries:
                raise
            time.sleep(10 * (attempt + 1))


def clean_markup(value: str | None) -> str:
    if not value:
        return ""
    return re.sub(r"<[^>]+>", "", html.unescape(value)).strip()


def commons_candidate(query: str) -> dict[str, Any]:
    payload = api_json(
        "https://commons.wikimedia.org/w/api.php",
        {
            "action": "query",
            "generator": "search",
            "gsrsearch": query,
            "gsrnamespace": "6",
            "gsrlimit": "8",
            "prop": "imageinfo",
            "iiprop": "url|mime|size|extmetadata",
            "iiurlwidth": "1280",
        },
    )
    candidates = []
    for page in payload.get("query", {}).get("pages", []):
        info = (page.get("imageinfo") or [{}])[0]
        mime = info.get("mime", "")
        thumb = info.get("thumburl") or info.get("url")
        metadata = info.get("extmetadata") or {}
        license_name = clean_markup((metadata.get("LicenseShortName") or {}).get("value"))
        if not thumb or not mime.startswith("image/"):
            continue
        if mime in {"image/gif", "image/tiff"}:
            continue
        if not license_name or "fair use" in license_name.lower():
            continue
        candidates.append(
            {
                "pageTitle": page.get("title", ""),
                "pageUrl": info.get("descriptionurl") or f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(page.get('title', '').replace(' ', '_'))}",
                "downloadUrl": thumb,
                "originalUrl": info.get("url"),
                "width": info.get("thumbwidth") or info.get("width"),
                "height": info.get("thumbheight") or info.get("height"),
                "mime": mime,
                "license": license_name,
                "licenseUrl": clean_markup((metadata.get("LicenseUrl") or {}).get("value")),
                "creator": clean_markup((metadata.get("Artist") or {}).get("value")) or "Wikimedia Commons contributor",
                "credit": clean_markup((metadata.get("Credit") or {}).get("value")),
            }
        )
    if not candidates:
        raise RuntimeError(f"No usable Commons result for: {query}")
    return candidates[0]


def normalize_image(path: Path) -> Image.Image:
    with Image.open(path) as image:
        oriented = ImageOps.exif_transpose(image)
        if oriented.mode in {"RGBA", "LA"} or "transparency" in oriented.info:
            rgba = oriented.convert("RGBA")
            background = Image.new("RGBA", rgba.size, "#fff7e8")
            background.alpha_composite(rgba)
            normalized = background.convert("RGB")
        else:
            normalized = oriented.convert("RGB")
    normalized = ImageEnhance.Contrast(normalized).enhance(1.035)
    normalized = ImageEnhance.Color(normalized).enhance(0.97)
    normalized.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
    return normalized


def save_webp(image: Image.Image, path: Path, quality: int = 84) -> None:
    image.save(path, "WEBP", quality=quality, method=6, exif=b"", icc_profile=None)


def stage(image: Image.Image, step: int) -> Image.Image:
    width, height = image.size
    side = min(width, height)
    ratios = (0.20, 0.32, 0.48, 0.70, 1.0)
    crop = max(96, round(side * ratios[step - 1]))
    left = max(0, (width - crop) // 2)
    top = max(0, (height - crop) // 2)
    frame = image.crop((left, top, left + crop, top + crop)).resize((960, 960), Image.Resampling.LANCZOS)
    if step == 1:
        frame = frame.filter(ImageFilter.GaussianBlur(10))
    elif step == 2:
        frame = frame.filter(ImageFilter.GaussianBlur(5))
    return frame


def research_media(existing_assets: list[dict[str, Any]]) -> list[dict[str, Any]]:
    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    output = []
    failures = []
    existing_by_target = {
        asset.get("targetUsage", [None])[0]: asset
        for asset in existing_assets
        if asset.get("origin") == "wikimedia-commons" and asset.get("targetUsage")
    }
    for index, (target_id, query, hint_type) in enumerate(MEDIA_PLAN, start=1):
        public_id = f"w{index:03d}"
        cached = existing_by_target.get(target_id)
        if cached and target_id not in FORCE_REFRESH and (WORKSPACE / "public" / cached["processedMaster"].lstrip("/")).is_file():
            output.append(cached)
            print(f"[{index}/{len(MEDIA_PLAN)}] cached {target_id}")
            continue
        try:
            selected = commons_candidate(query)
            temp = OUTPUT_ROOT / f".{public_id}.source"
            download(selected["downloadUrl"], temp)
            image = normalize_image(temp)
            temp.unlink(missing_ok=True)
            master = OUTPUT_ROOT / f"{public_id}.webp"
            save_webp(image, master, 86)
            stages = []
            for step in range(1, 6):
                output_path = OUTPUT_ROOT / f"{public_id}-s{step}.webp"
                save_webp(stage(image, step), output_path)
                stages.append(f"/{output_path.relative_to(WORKSPACE / 'public').as_posix()}")
            asset_record = {
                    "id": public_id,
                    "origin": "wikimedia-commons",
                    "originalFilename": selected["pageTitle"].removeprefix("File:"),
                    "originalPath": None,
                    "originalDimensions": {"width": selected["width"], "height": selected["height"]},
                    "originalSha256": None,
                    "processedMaster": f"/{master.relative_to(WORKSPACE / 'public').as_posix()}",
                    "responsiveVariants": [],
                    "progressiveStages": stages,
                    "transform": "Commons 1280px derivative; EXIF normalized; RGB; restrained contrast/color normalization; metadata stripped; answer-safe WebP master and five nondestructive crop/blur stages.",
                    "category": target_id.split("-", 1)[0],
                    "targetUsage": [target_id],
                    "hintType": hint_type,
                    "sourceUrl": selected["pageUrl"],
                    "originalUrl": selected["originalUrl"],
                    "creator": selected["creator"],
                    "credit": selected["credit"],
                    "license": selected["license"],
                    "licenseUrl": selected["licenseUrl"],
                    "verificationStatus": "commons-api-provenance-and-local-decode-verified",
                }
            output.append(asset_record)
            # Preserve expensive network progress so a transient failure can be
            # resumed without losing already verified selections.
            partial = [asset for asset in existing_assets if asset.get("origin") == "user-supplied"] + output
            MANIFEST_PATH.write_text(json.dumps({"version": 3, "generatedAt": RETRIEVED_AT, "assets": partial}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"[{index}/{len(MEDIA_PLAN)}] {target_id} <- {selected['pageTitle']}")
        except Exception as error:
            failures.append({"targetId": target_id, "query": query, "error": str(error)})
            print(f"FAILED {target_id}: {error}")
    if failures:
        (WORKSPACE / "artifacts").mkdir(exist_ok=True)
        (WORKSPACE / "artifacts" / "v3-media-failures.json").write_text(json.dumps(failures, ensure_ascii=False, indent=2), encoding="utf-8")
        raise RuntimeError(f"Media research failed for {len(failures)} targets")
    retained = [asset for asset in existing_assets if asset.get("origin") in {"user-supplied", "wikimedia-commons-av"}]
    return retained + output


def supplemental_targets() -> list[tuple[str, str]]:
    source = EXPANDED_PATH.read_text(encoding="utf-8")
    return [(f"{category}-{slug}", answer) for category, slug, answer in re.findall(r"seed\('([^']+)', '([^']+)', '([^']+)'", source)]


def resolve_arabic_sources() -> dict[str, dict[str, str]]:
    resolved: dict[str, dict[str, str]] = {}
    failures = []
    targets = supplemental_targets()
    for index, (target_id, answer) in enumerate(targets, start=1):
        payload = api_json(
            "https://ar.wikipedia.org/w/api.php",
            {
                "action": "query",
                "list": "search",
                "srsearch": answer,
                "srnamespace": "0",
                "srlimit": "1",
            },
        )
        results = payload.get("query", {}).get("search", [])
        if not results:
            failures.append({"targetId": target_id, "answer": answer})
            continue
        title = results[0]["title"]
        resolved[target_id] = {
            "title": title,
            "url": f"https://ar.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}",
            "publisher": "ويكيبيديا العربية",
            "sourceType": "reputable-secondary",
            "retrievedAt": RETRIEVED_AT,
        }
        if index % 25 == 0:
            print(f"Resolved {index}/{len(targets)} supplemental citations")
    if failures:
        raise RuntimeError(f"Could not resolve {len(failures)} supplemental citations: {failures[:5]}")
    return resolved


def repair_ambiguous_sources(sources: dict[str, dict[str, str]]) -> dict[str, dict[str, str]]:
    repaired = dict(sources)
    for target_id, query in SOURCE_QUERY_OVERRIDES.items():
        if target_id in DIRECT_SOURCE_OVERRIDES:
            continue
        payload = api_json(
            "https://ar.wikipedia.org/w/api.php",
            {"action": "query", "list": "search", "srsearch": query, "srnamespace": "0", "srlimit": "1"},
        )
        results = payload.get("query", {}).get("search", [])
        if not results:
            raise RuntimeError(f"Could not repair ambiguous citation for {target_id}: {query}")
        title = results[0]["title"]
        repaired[target_id] = {
            "title": title,
            "url": f"https://ar.wikipedia.org/wiki/{urllib.parse.quote(title.replace(' ', '_'))}",
            "publisher": "ويكيبيديا العربية",
            "sourceType": "reputable-secondary",
            "retrievedAt": RETRIEVED_AT,
        }
        print(f"Resolved override {target_id} -> {title}")
    for target_id, source in DIRECT_SOURCE_OVERRIDES.items():
        repaired[target_id] = {
            **source,
            "publisher": "Wikipedia",
            "sourceType": "reputable-secondary",
            "retrievedAt": RETRIEVED_AT,
        }
        print(f"Applied exact source {target_id} -> {source['title']}")
    return repaired


def main() -> None:
    existing = {"version": 3, "generatedAt": RETRIEVED_AT, "assets": []}
    if MANIFEST_PATH.is_file():
        existing = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    assets = research_media(existing.get("assets", []))
    if RESEARCH_PATH.is_file():
        cached_sources = json.loads(RESEARCH_PATH.read_text(encoding="utf-8")).get("targets", {})
    else:
        cached_sources = {}
    sources = cached_sources if len(cached_sources) == 180 else resolve_arabic_sources()
    sources = repair_ambiguous_sources(sources)
    MANIFEST_PATH.write_text(json.dumps({"version": 3, "generatedAt": RETRIEVED_AT, "assets": assets}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    RESEARCH_PATH.write_text(json.dumps({"version": 3, "generatedAt": RETRIEVED_AT, "targets": sources}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"webAssets": len(assets) - 9, "resolvedSources": len(sources)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
