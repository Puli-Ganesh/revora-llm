# Revora-LLM: Vercel portfolio preview

This optional mode runs the dashboard and a real read-only Node.js API function in one Vercel project. It uses a generated, non-personal model-catalog snapshot; it does not call LLM providers, store accounts or API keys, perform inference, or persist changes. A banner identifies preview mode. Leave the flag unset to use the original full application with a persistent backend instead.

## Vercel deployment

1. Extract this archive and copy the updated contents into the root of the existing Git repository. Commit and push to main. Do not commit node_modules, build outputs or .env.
2. Open the existing frontend Vercel project, not the separate server project.
3. Set Root Directory to the repository root (empty or ./), Framework Preset to Vite, Build Command to `npm run check:deploy && npm run build -w client`, Output Directory to `client/dist`, and Install Command to `npm ci --include=optional --include=dev`.
4. Under Settings > Environment Variables, set `VITE_DEMO_MODE=true` for Production and Preview. The flag is intentionally public and is needed at build time and function runtime. Remove any old `VITE_API_BASE_URL` setting from this preview project.
5. Redeploy the new commit without using the existing build cache. The root api/demo.mjs function is deployed alongside the frontend; vercel.json routes API requests to it. The former separate server deployment is not required in preview mode.
6. Visit the frontend's /api/ping. Expect JSON containing status "ok", mode "demo", readOnly true, liveProviders false. Then open the frontend domain; the portfolio banner and model catalog should be visible.

## Local verification

```sh
npm ci --include=optional --include=dev
npm run check:deploy
node --test scripts/demo-api.test.mjs
npm exec -w client -- vitest run src/lib/api.test.ts src/components/demo-preview.test.tsx src/components/auth-gate.login-identifier.test.tsx
```

Build with VITE_DEMO_MODE=true set in the environment, then run:

```sh
npm run build -w client
node scripts/serve-demo.mjs
```

Open http://127.0.0.1:4180/ and http://127.0.0.1:4180/api/ping. On Windows PowerShell, set the build flag first with `$env:VITE_DEMO_MODE = "true"`.

The snapshot is generated from a fresh in-memory local database with no real provider credentials. It can be recreated using `node --import tsx scripts/generate-demo-snapshot.mts`. Use the original deployment guide for actual inference, credentials, configuration changes, and storage.

Verification for this archive: dependency install, deployment preflight/build, targeted handler/API/auth tests and jsdom dashboard render passed locally. The Vercel account has not been changed; actual remote deployment is still required.
