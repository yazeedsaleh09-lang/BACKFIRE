# Ajeebha V3 Release Checklist

This checklist is the release gate for the single Ajeebha core loop: auction, progressive hints, risk, answer, Ajeebha interruption, opponent opportunity, scoring, and result.

## Current Snapshot

- Branch observed by the verification agent: `codex/ajeebha-visual-redesign`
- Baseline SHA observed before this verification pass: `561ad8d2d5c86d1d03b9816935a03df7216754c3`
- Working tree state at inspection: dirty, with active V2/V3 work already present
- Git remote evidence at inspection: `git remote -v` returned no configured remotes
- Known live rollback URL from the repository snapshot: `https://backfire-uo3j.onrender.com/`

## Required Local Gates

- [x] `node scripts/v3-release-audit.mjs`
- [x] `npm run lint`
- [x] `npm run typecheck`
- [x] `npm test`
- [x] `npm run test:coverage`
- [x] `npm run content:validate`
- [x] `npm run build`
- [x] `npm run test:offline`
- [x] `npx playwright test e2e/game.spec.ts`
- [x] `npx playwright test e2e/visual.spec.ts`
- [x] `git diff --check`
- [x] secret scan across changed files
- [x] manual screenshot review of `artifacts/v3-visual-release`

## Product Gates

- [x] Exactly one game: the core Ajeebha match loop
- [x] Two teams select exactly two single-use abilities each
- [x] Category appears before auction without exposing answer-bearing hint content
- [x] Lower bid wins and locks the score value
- [x] First hint appears only after auction lock
- [x] Two-second protected reading state disables answer and interruption actions
- [x] `أجيبها!` freezes play, grants one opponent attempt, and scores value minus one on success
- [x] Failed `أجيبها!` costs exactly one point and resumes the same hint state
- [x] Active-team miss opens `الفرصة للفريق الآخر`
- [x] The opponent opportunity does not happen after a failed prior interruption in the same round
- [x] Abilities are named and timed as V3: `الأولوية لنا`, `تلميح زيادة`, `راجع جوابك`, `غيّر الهدف`, `دبل النقاط`
- [x] Undo, redo, refresh recovery, manual correction, pause, volume, fullscreen, restart, and skip recovery behave without duplicate scoring

## Content And Media Gates

- [x] 9 categories
- [x] 225 targets total
- [x] At least 25 targets per category
- [x] Exactly 5 ordered hints per target
- [x] 1,125 hints total
- [x] At least 30% of targets include functional media
- [x] At least 5 media targets per category
- [x] Functional examples of image, progressive image, logo, audio, video, and mixed hint targets
- [x] All media paths are local and present in `public`
- [x] Media alternatives are answer-safe and do not leak through filenames, alt text, captions, controls, or metadata
- [x] Sources and per-hint verification records are present

## Visual And Accessibility Gates

- [x] 1920x1080 screenshot review
- [x] 1440x900 screenshot review
- [x] 1366x768 screenshot review
- [x] 1280x720 screenshot review
- [x] Tablet fallback screenshot review
- [x] Mobile fallback screenshot review
- [x] Axe reports no violations on release screens and all six viewport shells
- [x] Keyboard controls use native buttons/inputs; setup path and visible focus verified
- [x] Visible focus is present
- [x] Reduced motion keeps all state transitions usable
- [x] Ajeebha Ghroob loads from local files in the browser
- [x] No horizontal overflow or accidental game-stage scroll at release viewports

## Release Gates

- [x] Review full diff for scope creep and unrelated files
- [x] Confirm rollback branches and baseline references remain recoverable
- [x] Commit a single clear V3 release commit
- [ ] Push the V3 branch without force push
- [ ] Deploy the tested commit to the existing Render service only
- [ ] Verify deployed commit SHA matches the tested commit
- [ ] Complete one full live match on production
- [ ] Verify production media, font, sound, refresh recovery, offline behavior, PWA install state, and responsive screens
