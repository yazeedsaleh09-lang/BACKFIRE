# Ajeebha V3 content contract

The runtime contract lives in `src/content/schema.ts`; `src/content/validation.ts` is the executable release gate. The machine-readable result is `CONTENT_METRICS.json`.

## Bank shape

V3 contains exactly nine categories, 25 targets per category, 225 targets in total, and five ordered hints per target (1,125 hints). `order` and `difficultyOrder` both run from 1 to 5: hint 1 is the hardest and hint 5 is the easiest.

Each `Target` contains:

- a stable, answer-safe `id` and `categoryId`;
- `primaryAnswer` plus one or more `acceptedAnswers` aliases;
- optional explicitly rejected answers;
- a five-item `clues` tuple kept only as the text fallback and legacy engine bridge;
- a canonical five-item typed `hints` tuple;
- a post-answer fact, difficulty, sensitivity, and target-level source URLs.

Every `HintV3` contains:

- `order`, `difficultyOrder`, `type`, and useful Arabic `text`;
- one or more `sourceIds` that resolve in `contentBankV3.sources`;
- `media` for every non-text type.

A source may verify more than one statement about one target. “1,125 per-hint verification records” therefore means that all 1,125 hints explicitly reference a known source record; it does not mean 1,125 unique URLs.

## Playable hint types

`HintType` is a closed seven-value union:

| Type | Gameplay meaning |
| --- | --- |
| `text` | Arabic progressive fact only. |
| `image` | One real, locally stored image shown with the accompanying text. |
| `progressive-image` | Five distinct crops of one real source image, from tight/blurred to broad/clear, one at every hint. |
| `logo` | A genuine locally stored mark, presented without an answer-bearing filename or accessible label. |
| `audio` | A short 2–10 second local sound sample with a text fallback. |
| `video` | A short 2–10 second local motion sample with a text fallback. |
| `mixed` | A real image and its Arabic text are intentionally shown together in the same hint; neither is decorative and both contribute to solving. |

Media is part of the hint logic, not category decoration. A target counts toward media coverage only when at least one of its five playable hints has a non-text type.

## Media contract

`HintMediaV3` requires:

- `assetId` and an answer-safe local `assetPath` under `/v3-media/`;
- an optional local `fallbackAsset` and optional `durationMs`;
- a reveal treatment and stage metadata;
- an answer-safe Arabic `alt` and operational fallback text;
- `preload: 'round'` and `offline: true` in the current bank.

Progressive images use five distinct, nondestructive derived files. Other media has one reveal stage. Original user files are never overwritten; downloaded source media remains represented by exact provenance in `ASSET_MANIFEST.json`. Public paths use opaque ids (`u###`, `w###`, `a###`, `v###`) so paths, alternate text, fallbacks, and embedded metadata cannot disclose an answer.

## Validation gates

`validateV3Content` fails the release for:

- any count other than 225 targets, 25 targets per category, or five ordered hints per target;
- duplicate target ids, duplicate primary answers, missing aliases, empty or repeated hints;
- accepted-answer aliases that overlap another target, or post-answer copy that repeats a hint verbatim;
- missing/unknown per-hint source ids;
- a non-text type without media, or a text type carrying media;
- paths outside `/v3-media/`, missing offline/accessibility declarations, broken local files, or answer-bearing visible metadata;
- a progressive target without five distinct stages;
- fewer than five functional media targets in any category;
- overall media coverage below 30%;
- any of the seven hint types having zero playable examples.

The byte-integrity test additionally checks local file existence, format signatures, answer-safe filenames, metadata scans, target connections, and 2–10 second audio/video bounds. The current validator result is recorded in `CONTENT_METRICS.json`.

## Compatibility boundary

Game code may continue reading `target.clues[index]` as a safe text fallback while V3-aware presentation reads `target.hints[index]`. New presentation behavior must use the typed hint object; new content must not infer media from filenames or from the legacy tuple.
