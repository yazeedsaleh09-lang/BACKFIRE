# Ajeebha V4 Render Deployment

## Existing service

- Git remote: `https://github.com/yazeedsaleh09-lang/BACKFIRE.git`.
- Current public URL/canonical: `https://backfire-uo3j.onrender.com/`.
- Runtime: `node server.mjs`; production assets are built with `npm run build`.
- The root route serves the production app shell, and static-history fallback is provided by the existing server/Docker configuration.

## Release procedure

1. Run every local engineering gate and review the diff.
2. Commit the V4 branch, fetch origin, and verify `main` remains the tested ancestor.
3. Push the V4 branch normally, fast-forward local `main`, then push `main` without force.
4. Wait for the existing Render service; verify the deployed SHA and health response.
5. Run production route/PWA/media smoke tests and one synthetic full match.
6. Keep rollback refs and the prior GitHub redirect intact.

Do not create a replacement paid service. Repository/service rename occurs only after stable deployment and credential/name availability. If unavailable, preserve current URLs and record the manual step. Commercial promotion remains blocked by the licensing and human-validation items in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md).
