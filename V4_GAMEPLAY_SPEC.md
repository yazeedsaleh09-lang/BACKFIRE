# Ajeebha V4 Gameplay Specification

## Canonical state flow

`roundIntro → auction → bidLocked → hintLoading → mainAttempt → ajeebhaWindow? → hintLoading | spokenAnswerFirst → spokenAnswerSecond → hostJudgment → roundResult → roundIntro | results`

Compatibility-only V3 phases can be loaded for recovery but are never created by a new V4 match. New snapshots use `version: 4`.

## State ownership

- `auction` owns turn, current bid, and last bidder.
- `round` owns locked V, revealed/pending/next hint, legal actor, timers, media pause, verbal commitment flow, verdicts, fallback log, score ledger, and used abilities.
- `processedEventIds` makes actions idempotent.
- `history` stores deliberate state transitions; timer and media readiness events do not create undo entries.
- `metrics` stores bids, resolutions, abilities, Ajeebha outcomes, opportunities, fallback/report data, and final statistics.

## Timer precedence

Thinking starts at 30 only after `HINT_READY`. `MEDIA_BUFFERING` freezes it and `MEDIA_PLAYABLE` resumes it. Host menus pause active states. A legal user action accepted before a later tick wins; once a timer transition is committed, an action illegal in the new state is rejected. Answer timers are 10 seconds and the Ajeebha decision is 5 seconds.

## Judgment contract

`LOCK_FIRST_ANSWER` and `LOCK_SECOND_ANSWER` record commitments without answer text. `MARK_ANSWER` is legal only in `hostJudgment`. The host marks first and second and presses one confirmation. `CONFIRM_JUDGMENT` calculates immutable deltas from the locked V and applies them once.

## Media and fallback

The application shell is installed separately from match media. The service worker caches only current and next target assets for an active match, defers activation, tolerates quota failure, and cleans old caches only after match end. A preflight failure before hint one can use `USE_BACKUP_TARGET`; later failures use `HINT_FAILED` at the same position. No fallback exposes answer-bearing metadata.

## Persistence and migration

The V4 key is `ajeebha.match.v4`. Active recovered states return paused. V1–V3 keys are migrated without silently destroying data. Retired abilities are removed and require `SELECT_MIGRATION_ABILITY`. Reports and recent target history remain local and can be exported/reset by the host.

## Tie-breaks

`NEXT_ROUND` creates a full unused-target sudden-death round while scores are tied. Ownership continues fairly, the non-owner opens the auction, used abilities remain used, and score/event history remains intact.
