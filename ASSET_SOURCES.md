# Ajeebha Asset Sources and Provenance

`ASSET_MANIFEST.json` is the row-level source of truth for shipped hint assets: local path, source page/original URL, creator, license, transformation, and target usage. The V4 audit must keep it consistent with runtime references.

## Verified hint assets

- 66 real still/logo assets from Wikimedia Commons.
- 4 local audio/video derivatives from Wikimedia Commons.
- Optimized copies are local; no runtime hotlinks.
- Public filenames and metadata are neutral and answer-safe.
- The two short videos ship as 960px H.264 MP4 derivatives (268 KB and 300 KB) for Safari compatibility; the seven-second hive clue ships as a 48 kbps Opus derivative (39 KB). Original Commons downloads remain preserved locally and attributed in the manifest.

## User-provided category covers

The nine source files supplied from `C:\Users\yazed\Pictures\v3` were transformed into local 1280×720 and 640×360 WebP covers by `scripts/process-category-assets.py`. They cover football, Saudi Arabia, screen, games, anime, brands, food, general knowledge, and Islamic topics. Metadata was stripped and crops were reviewed.

Permission status: project-owner supplied/approved for the existing project, but original creator and license evidence were not independently verified. These records are present—not omitted—but status remains `unknown for commercial distribution`; commercial approval is blocked until evidence or licensed replacements exist.

## Generated identity assets

The wordmark, UI geometry, icons, offline shell, and `public/og-card.svg` are project-created vector/UI assets and do not imitate third-party logos. Factual/brand/game targets use only real attributable media; no fake third-party logo is generated.
