# Ajeebha V4 Changelog

## Gameplay

- Replaced typed/automatic answer entry with two timed spoken commitments and host judgment.
- Added explicit 30-second thinking, 5-second Ajeebha decision, and two 10-second answer stages.
- Locked both normal and Ajeebha scoring matrices, including negative scores and both-correct priority.
- Removed `راجع جوابك`; added safe ability reselection for migrated saves.
- Added whole-target backup before hint one and same-position fallback after reveal.
- Added offline question-report queue/export and recent-target reset.

## Reliability

- Added V4 snapshot migration, paused refresh recovery, score idempotency, undo/redo, and repeated sudden death.
- Changed PWA install caching to shell-only and match-scoped media with deferred service-worker activation.
- Media buffering now pauses thinking time.

## Experience and website

- Added dedicated spoken-answer and host-judgment screens, responsive mobile/short-height fixes, and updated Arabic copy.
- Added FAQ, About, Support, Privacy, Terms, Media Policy, install/offline/maintenance/recovery, and branded 404 routes.
- Added canonical/OG metadata, share card, sitemap, robots, and manifest shortcuts.

## Content

- Added a deterministic hint-level distribution and 1,000-round selection report.
- Scheduler prefers media-rich targets, avoids consecutive text-only rounds when possible, and uses oldest valid recent fallback.
- Global V4 media ratios and commercial licensing remain explicitly blocked; no unreviewed assets were added.
