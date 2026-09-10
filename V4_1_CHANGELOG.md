# Ajeebha V4.1 — Competitive Completion Pass

Base: V4 release `527ee263061d` (tags `v4-release`, `v4-checkpoint-before-v4-1-2026-09-02`). Branch: `claude/ajeebha-v4-takeover-b8bce2`. Date: 2026-09-03.

## Gameplay and abilities (canonical rules unchanged)

- Canonical auction, locked V table (5→1 hints = 1→5 points), 30s thinking, 5s **أجيبها!** window, spoken answers, host judgment, negative scores, and all recovery behavior preserved exactly; verified by the full regression matrix.
- **«نزيدها +٢»** replaces the mathematically false name «دبل النقاط». Effect unchanged (+2 correct / −1 wrong): balance preserved, name now equals effect.
- **«وقت زيادة»** (extraTime) replaces the blind player ability «غيّر الهدف»: +15 seconds, once per match, controlling team, thinking window only. Usable in 100% of matches by construction (every round passes through a thinking window). Target replacement/skip stays available as host recovery tools.
- **«الأولوية لنا»** timing made explicit everywhere: it cancels the next legal **أجيبها!** window, with the in-stage stamp «التلميح القادم لنا — بلا نافذة أجيبها!».
- **«تلميح زيادة»** unchanged; the button never renders when no further hint exists.
- Legacy saves (V1–V4) migrate: any save holding a retired ability enters the existing safe reselection flow before play resumes.

## Match-stage redesign

- **أجيبها! (§10):** the 5-second window is no longer a separate page. The current hint stays frozen and dimmed behind an in-stage confrontation panel showing challenger, +V / −1 stakes, and the countdown, with exactly two actions: «أجيبها!» / «كمّلوا». Reduced-motion drops the sweep/entry animations.
- **Host judgment (§11):** one screen, two host interactions — one of four large outcome cards (each previews both teams' score deltas; timed-out slots disable impossible outcomes) plus one confirmation. Accepted variants and English aliases moved into a host-only disclosure; nothing answer-adjacent leaks to the public stage.
- **Spoken answers (§11):** both commitments live in the same stage; the single host action is «تمّت الإجابة». The official answer appears only after both commitments.
- **Result beat (§12):** one equation (previous ± delta = total), «المجموع الجديد:» readable (the middot that read as ٤٠ is gone), winner/why/±/total/answer readable in one glance; host correction no longer collides with the options menu.
- **Television floor (§13):** primary in-match decisions scale to ≥36px at 1080p; status text raised; critical text (hint, timer, scores, team names, V) all ≥28px at 1080p.
- **Mobile host (§14):** 44px minimum touch targets in host controls; safe-area handling preserved; menu placement fixed after a regression caught by the visual matrix.

## Arabic copy audit (§7, §8, §17)

- «ننسحب — المزاد لكم» withdrawal; «استخدم تلميحًا احتياطيًا» (correct accusative) everywhere including FAQ; «التلميح يتحضّر» retained (no forced duration, «التلميح جاهز» immediate).
- Administrative phrases removed: «ابدأوا القرار», «ابدأوا وقت الإجابة», «ثبّت إجابة الفريق الأول/الثاني».
- Hero claim corrected: «تلميحات أقل، نقاط أكثر.» (V locks at auction; hints never raise it). Ability marketing line updated to the four V4.1 abilities. Content stats updated to 405/2025.

## Content (§16)

- Bank expanded from 225 to **405 reviewed targets (45 per category, 2,025 hints)** in three editorial batches with the V4.1 voice guide: hard→easy progression, varied openings, hint 5 revealing without naming, an explicit payoff fact per target, per-target ar.wikipedia source; **دين وإسلاميات** additions limited to universally established facts with respectful phrasing.
- Validation gates raised: exactly 405 targets, 45/category, cross-target alias collisions blocked, answer-leak scan clean, media integrity clean.
- The verified 78-target local media bank is preserved untouched; the media coverage floor is set to that bank (19%) under the recorded `V4_MEDIA_DISTRIBUTION_EXCEPTION`. The deterministic 100-schedule simulation still yields **85% media-rich rounds and 0 consecutive text-only pairs** because scheduling prefers media targets.
- `commercialApproval` remains **blocked-pending-media-and-license-closure**: reaching the §16 media distribution (audio/video/logo percentages, ≥60% of targets with two non-text hints) requires separately sourced, licensed media batches — the one honest remaining content gate.

## Launch (§20)

- Installable PWA icons: PNG 192/512 (any) + maskable 192/512 (safe-zone) + 180px `apple-touch-icon`, rasterized from the brand card-stack SVG (`scripts/generate-pwa-icons.mjs`); manifest and `index.html` wired.
- Privacy-safe product events: 18-event typed schema (setup, phase/round durations, hints revealed, أجيبها! shown/used/successful, abilities, media failures/fallbacks, host recovery, match completion) — ids/enums/numbers only, never team names or answers. Local ring-buffer adapter (500 events) + host-tools JSON export. An external provider needs only one additional adapter (the sole remaining analytics integration step).
- Metadata already Ajeebha-branded; the service host/repo rename remains blocked on account access (external blocker).

## Verification

- `npm run typecheck`, `npm run lint`, `npm test` (191 tests), `npm run build`, `npm run e2e` (29 Playwright tests incl. 6-viewport visual/axe/overflow/RTL/reduced-motion matrix), `npm run test:offline`, `npm run test:offline-manifest`, `npm run verify:v4` — all green.
- Coverage: 98.29% statements / 91.73% branches / 98.66% lines (no regression from the V4 baseline).
- Human playtest: **honestly pending** — see the one-page script in `V4_PLAYTEST_PROTOCOL.md`.
