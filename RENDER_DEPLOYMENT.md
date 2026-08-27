# Render Deployment Notes

The release must use the existing Render service. Do not create a replacement service while publishing V3.

## Evidence Found Locally

- `git remote -v` returned no configured remotes during this verification pass.
- No `render.yaml` or `.render` directory was present in the repository at inspection time.
- The rollback capture identifies the previous public deployment as `https://backfire-uo3j.onrender.com/`.
- `server.mjs` serves the built `dist` directory and reads `PORT`, which is compatible with Render Web Service runtime injection.

## Safe Existing-Service Path

1. Identify the existing Render service that owns `https://backfire-uo3j.onrender.com/` from Render dashboard or an authenticated Render CLI/API session.
2. Confirm whether that service deploys from Git or from a manual deploy flow.
3. If Git-based, configure the repository remote locally before release and push the tested V3 branch without force push.
4. Set the existing Render service build command to `npm ci && npm run build`.
5. Set the existing Render service start command to `npm start`.
6. Keep the same service name, environment, domain, and production URL unless the owner explicitly approves a service change.
7. Trigger a deploy only after every local gate in `RELEASE_CHECKLIST.md` passes.
8. Verify the deployed commit SHA in Render matches the tested SHA.
9. Smoke test production at the live URL: landing, setup, category selection, auction, hint reveal, answer, interruption, opponent opportunity, final result, refresh recovery, media loading, font loading, sound, PWA shell, and offline navigation.

## Current Blocker For Automated Deployment

This workspace currently has no Git remote configured, and no Render credentials or service manifest are available to this verification lane. Deployment should remain blocked until the parent agent has a verified remote and an authenticated path to the existing Render service.
