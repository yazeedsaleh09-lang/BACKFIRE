# Ajeebha V4 Media Runtime

## Playback contract

- The host preflight verifies the current hint before `HINT_READY` starts the 30-second timer.
- Buffering emits `MEDIA_BUFFERING`; the timer remains frozen until `MEDIA_PLAYABLE`.
- Audio/video pauses on Ajeebha, host options, explicit pause, spoken commitments, judgment, and fallback selection.
- Replay restarts the current clip from zero and never reveals filename/title metadata.
- Autoplay failure leaves controls available and does not consume time.

## Fallback

Before hint one, the host can replace the entire target with a same-category/same-difficulty unused text-safe target while preserving bid and V. After reveal, only the text fallback at the same position is legal. Fallback text must be comparable in difficulty and must not describe the failed image literally.

## PWA and budgets

Installation caches the application shell, identity, fonts, and small audio UI cues—not the full content bank. During a match, the service worker receives only current and next-target asset URLs. Quota denial is non-fatal, waiting updates stay deferred, and obsolete caches are cleaned only at a match-safe endpoint.

Operational budgets: still image ≤ 500 KB where practical; audio ≤ 15 seconds/500 KB; video ≤ 12 seconds/2 MB; no autoplay dependency; fixed image/video dimensions to prevent CLS. Physical Safari/TV validation remains an external-device gate; Chromium emulation is not claimed as equivalent.
