# Ajeebha V4 Content Review

## Verified bank

- 9 categories × 25 targets = 225 targets.
- 5 ordered hints per target = 1,125 hints.
- 1,125 per-hint verification records and 247 source records.
- All referenced runtime files are local; no broken references or known answer leaks.

The exact hint-level distribution and deterministic 1,000-round schedule simulation are in [V4_CONTENT_REPORT.json](V4_CONTENT_REPORT.json). Current selection produces 85% rounds with at least two non-text hints and no consecutive text-only pair in the simulation.

## V4_MEDIA_DISTRIBUTION_EXCEPTION

The global bank remains 76% text. Image/progressive-image, logo, audio, video, and mixed proportions do not yet meet the V4 editorial target ranges. This exception is explicitly reviewed because filling the gap requires hundreds of real licensed assets plus factual, difficulty, fallback, answer-safety, and provenance review. Adding irrelevant, fabricated, hotlinked, or unlicensed media would lower quality and violate the same prompt.

Decision:

- Retain the verified V3 media bank.
- Prefer media-rich targets and prevent adjacent text-only rounds where alternatives exist.
- Expand media only in separately reviewed category batches.
- Keep commercial approval blocked until the distribution and licensing work closes.

## Human validation

No new human session occurred in this execution. Instrumentation records bids, outcome combinations, Ajeebha use/success, abilities, fallbacks, reports, and match duration inputs needed for three future 4–8-player sessions. Synthetic results must not be presented as human validation.
