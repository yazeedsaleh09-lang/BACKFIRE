# Ajeebha V4 Release Checklist

## Baseline and implementation

- [x] Starting `main`/`origin/main`: `8ab50377253bbcc21f36a39b82663476f506ba57`.
- [x] Rollback refs preserved: `codex/ajeebha-v3-release-2026-08-31` and V3 checkpoint.
- [x] V3 bank: 225 targets, 1,125 hints; baseline coverage 97.35% statements / 91.51% branches.
- [x] Explicit V4 spoken-answer state machine, scoring, timers, abilities, fallback, migration, reporting, recency, tie-break, PWA, launch routes, and SEO implemented.
- [x] `راجع جوابك` retired with safe migration reselection.

## Automated gates

- [x] Lint and strict typecheck.
- [x] 175 unit/integration tests; 98.45% statements / 91.87% branches, above the V3 baseline.
- [x] 23 content tests plus the three-test V4 distribution/simulation report.
- [x] Production build, local server/range smoke, offline shell, PWA manifest/update contracts, and media budgets.
- [x] Playwright 29/29: complete 6/8/10-round matches, active-match PWA update deferral, browser-error guards, and Axe/RTL/overflow/focus/reduced-motion checks across six viewport classes.
- [x] Dependency audit (zero vulnerabilities), secret/focused-test/terminology scans, provenance-record audit, and `git diff --check`.
- [ ] Docker integration (Docker is not installed in the execution environment; server integration tests and local production smoke passed).
- [ ] Deployed SHA match and live production smoke after `main` is pushed.

## External product/commercial gates

- [ ] Three human sessions with 4–8 players, including one new host.
- [ ] Physical iPhone Safari and television-browser validation.
- [ ] Ghroob web/commercial license evidence or licensed replacement.
- [ ] Original license evidence or replacements for nine category covers.
- [ ] Reviewed media expansion closes the global V4 mix gap.

The unchecked external items must never be reported as passed. They block commercial approval but do not erase completed engineering evidence.
