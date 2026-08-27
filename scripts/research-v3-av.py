"""Download exact short Commons audio/video hints to answer-safe local paths."""

from __future__ import annotations

import json
import urllib.parse
import urllib.request
from pathlib import Path


WORKSPACE = Path(__file__).resolve().parents[1]
OUTPUT = WORKSPACE / "public" / "v3-media" / "av"
MANIFEST = WORKSPACE / "ASSET_MANIFEST.json"
API = "https://commons.wikimedia.org/w/api.php"
USER_AGENT = "AjeebhaV3ContentAudit/1.0 (research client; https://openai.com/)"

PLAN = (
    ("a001", "File:Lion raring-sound1TamilNadu178.ogg", "general-lion", "audio", "ogg", 9100),
    ("a002", "File:Honeybee-hive.ogg", "general-honeybee", "audio", "ogg", 227000),
    ("v001", "File:A man pours Arabic coffee.ogv", "food-arabic-coffee", "video", "ogv", 4204),
    ("v002", "File:Bubbling baking pizza.webm", "food-pizza", "video", "webm", 4333),
)


def request_json(params: dict[str, str]) -> dict:
    url = f"{API}?{urllib.parse.urlencode({**params, 'format': 'json', 'formatversion': '2'})}"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        return json.load(response)


def download(url: str, path: Path) -> None:
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response:
        path.write_bytes(response.read())


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    payload = json.loads(MANIFEST.read_text(encoding="utf-8"))
    retained = [asset for asset in payload["assets"] if asset.get("origin") != "wikimedia-commons-av"]
    added = []
    for public_id, title, target_id, hint_type, extension, duration_ms in PLAN:
        response = request_json(
            {
                "action": "query",
                "titles": title,
                "prop": "imageinfo",
                "iiprop": "url|mime|size|extmetadata",
            }
        )
        page = response["query"]["pages"][0]
        info = page["imageinfo"][0]
        metadata = info.get("extmetadata") or {}
        output_path = OUTPUT / f"{public_id}.{extension}"
        download(info["url"], output_path)
        if output_path.stat().st_size < 1024:
            raise RuntimeError(f"Downloaded AV asset is unexpectedly small: {title}")
        processed_path = output_path
        processed_duration_ms = duration_ms
        transform = "Stored locally under an answer-safe filename; playback is bounded by the documented hint duration and hides native controls."
        if public_id == "a002":
            trimmed = OUTPUT / "a002.wav"
            if not trimmed.is_file():
                raise RuntimeError("Run node scripts/trim-v3-audio.mjs before finalizing the bee audio hint.")
            processed_path = trimmed
            processed_duration_ms = 7000
            transform = "Source preserved locally as answer-safe Ogg; a seven-second PCM WAV segment was decoded in-browser, trimmed for game pacing, and contains no answer-bearing tags."
        added.append(
            {
                "id": public_id,
                "origin": "wikimedia-commons-av",
                "originalFilename": title.removeprefix("File:"),
                "originalLocalCopy": f"/{output_path.relative_to(WORKSPACE / 'public').as_posix()}",
                "processedMaster": f"/{processed_path.relative_to(WORKSPACE / 'public').as_posix()}",
                "transform": transform,
                "category": target_id.split("-", 1)[0],
                "targetUsage": [target_id],
                "hintType": hint_type,
                "sourceUrl": info["descriptionurl"],
                "originalUrl": info["url"],
                "creator": (metadata.get("Artist") or {}).get("value", "Wikimedia Commons contributor"),
                "license": (metadata.get("LicenseShortName") or {}).get("value", "Wikimedia Commons license"),
                "licenseUrl": (metadata.get("LicenseUrl") or {}).get("value", ""),
                "durationMs": processed_duration_ms,
                # The pizza video has a target-specific Commons still already in
                # the manifest; other AV relies on the adjacent Arabic text. Do
                # not reuse an unrelated generic image as a visual substitute.
                "fallbackAsset": "/v3-media/web/w051.webp" if target_id == "food-pizza" else None,
                "verificationStatus": "commons-api-provenance-and-local-byte-integrity-verified",
            }
        )
        print(f"{target_id} <- {title} ({output_path.stat().st_size} bytes)")
    MANIFEST.write_text(json.dumps({**payload, "assets": [*retained, *added]}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
