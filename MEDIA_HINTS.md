# Playable media hints

V3 media is a game mechanic inside the existing auction → progressive hints → answer flow. It does not introduce a separate mode and it does not count category art or ambient UI sound as content coverage.

## Reveal semantics

- **Progressive image:** the same real subject is revealed through five pre-rendered stages. Stage 1 is the tightest and most obscured; stage 5 is the broadest and clearest. All five stages use distinct local files and follow the hint order.
- **Image:** one real image appears at the target’s media hint with the Arabic text still available.
- **Logo:** one genuine local mark appears through a masked or monochrome treatment. The public id and accessibility copy never name the brand.
- **Audio:** a short answer-bearing sound plays without a title-bearing control label. The current lion and honeybee samples are 9.1 and 7 seconds.
- **Video:** a short visual action plays from a local file. The Arabic-coffee and pizza samples are 4.204 and 4.333 seconds.
- **Mixed:** text and a real image are deliberately presented together in one hint. “Mixed” means the image and wording are complementary solving information rendered at the same time; it is not an image used as decoration behind a text question.

Non-progressive media appears once, currently at hint 3. Progressive images appear at all five hint stages. All media uses `preload: 'round'` so the upcoming target can load without delaying setup or downloading the full bank at match start.

## Offline and failure handling

All paths are under `/v3-media/`; remote source URLs exist only in the private provenance documents and never in runtime hint records. The service worker can cache the local files, and restored rounds refer to the same opaque asset id and stage path.

Every playable item has:

- useful Arabic hint text;
- an answer-safe alternate description;
- a host-facing fallback message;
- `offline: true`;
- a locally decoded file verified by format signature.

If an image, audio clip, or video cannot decode, the presentation should announce the fallback and continue with the text without altering timers, scoring, answer ownership, or the number of remaining hints. Reduced-motion presentation may show a still fallback or native paused frame; it must not suppress the textual hint.

## Asset pipeline

- `scripts/process-v3-media.py` processes the nine authorized user files without overwriting the originals.
- `scripts/research-v3-media.py` retrieves freely licensed target-specific stills/logos through the Wikimedia Commons API and records exact provenance.
- `scripts/research-v3-av.py` retrieves the four short-form source recordings.
- `scripts/trim-v3-audio.mjs` creates the seven-second honeybee excerpt while retaining the downloaded source locally.
- `scripts/generate-content-media-map.py` produces the sanitized client map; audio/video records intentionally take precedence over a still assigned to the same target.
- `scripts/generate-content-metrics.py` emits the release-audit evidence in `CONTENT_METRICS.json`.

`ASSET_MANIFEST.json` is the authoritative asset ledger. `src/content/media-map.generated.ts` is intentionally smaller: it exposes only opaque ids, local paths, stages, optional fallbacks/durations, and playable types to the browser.

## Answer-leak controls

Public files are named only with opaque ids (`u###`, `w###`, `a###`, `v###`). Processing strips image metadata, and integrity tests scan audio/video bytes for answer strings. Alternate text describes the interaction generically rather than identifying the subject. The validator rejects an answer token found in a public media path, alternate description, or fallback string.

## Current inventory

- 78 playable media targets out of 225 (34.67%).
- At least eight media targets in each category; the required minimum is five.
- 79 manifest assets: 9 user-supplied, 66 Commons still/logo, and 4 Commons audio/video.
- 454 local files referenced across masters, responsive derivatives, progressive stages, and AV sources.
- Zero missing references and zero detected answer leaks in the current metrics artifact.
