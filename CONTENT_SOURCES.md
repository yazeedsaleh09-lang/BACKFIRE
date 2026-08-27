# Ajeebha Content Source Status

Current content is an honest opening bank, not a fabricated 225-target corpus.

## Current Bank

- 9 categories.
- 45 targets.
- 225 clues.
- Existing target data remains in `src/content/categories/*`.
- V2 contract and validation live in `src/content/schema.ts` and `src/content/validation.ts`.
- `adaptLegacyContent` preserves the current bank as legacy-adapted V2 content and keeps completion below 100% until clue-level evidence and full metadata are added.

## Source Quality Notes

Strongest current categories:

- `saudi`: UNESCO, Founding Day, and official heritage pages.
- `islamic`: QuranEnc and Dorar references, with respectful sensitivity flags.
- `food`: Saudipedia and Culinary Arts Commission references.
- `general`: Saudipedia, MOFA, and NASA references.

Needs stricter clue-level review before being marked fully verified:

- `anime`: `ANIME_CONTENT_SOURCES.md` documents target-level sources, but individual clues are not yet mapped to exact evidence ids.
- `games`: official game pages exist, but some clues are broad product knowledge rather than pinpointed claim support.
- `brands`: official company pages exist, but visual identity and slogan clues should be reviewed carefully for trademark and wording accuracy.
- `screen`: some sources are streaming or industry pages that may change; retrieved dates and exact supported claims should be recorded.

## Current-fact safeguards

The Ronaldo target includes both FIFA's current 2026 goal-record source and its historical five-editions source. Because the six-editions claim depends on an active tournament record, keep its verification date visible in the future V2 record and re-check the current FIFA source before each content release.

## Path To Full V2 Verification

1. Keep the current 45 targets as the seed set.
2. Add source records with retrieval dates and publisher metadata.
3. Map every clue and fact to one or more source ids.
4. Add ambiguity notes and risk flags per target.
5. Add answer-collision review for aliases and rejected answers.
6. Add local media records only when license and accessibility metadata are complete.
7. Promote targets from `reviewed` to `verified` only after the validator reaches 100% content completion and reviewer notes are resolved.
