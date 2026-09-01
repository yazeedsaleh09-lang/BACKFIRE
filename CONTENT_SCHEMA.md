# Ajeebha V4 Content Contract

The runtime target model remains compatible with the verified V3 bank while V4 adds operational rules around it.

## Target

- Stable unique `id`, `categoryId`, `difficulty`, and sensitivity.
- `primaryAnswer`, at least one accepted variant, optional rejected common answers.
- Exactly five ordered hints and exactly five answer-safe text fallbacks.
- Fact and authoritative source URLs.
- Content version captured in reports and fallback logs.

## Hint

- Position/order 1–5 and difficulty order 1–5.
- Type: text, image, progressive-image, logo, audio, video, or mixed.
- Answer-safe player text and source IDs.
- Optional local media record with neutral asset path, safe alt, same-position fallback, reveal treatment, preload policy, offline flag, and duration where applicable.

## Media provenance

Every shipped asset record must include local path, original/source URL, creator, license/permission status, transformation, and in-product usage. Unknown/incompatible license is valid as an audit state but blocks commercial approval.

## Validation gates

9 categories; at least 25 targets each; at least 225 total; exactly 1,125 hints in the current bank; unique IDs; complete accepted answers/sources; local referenced files; same-position fallback; answer-safe filename/alt/caption/metadata; no recent-history deadlock; and an explicit reviewed exception when the global V4 media distribution is outside target.
