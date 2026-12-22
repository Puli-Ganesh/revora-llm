# Revora-LLM — standalone frontend preview

This Vite/React project is the browser-only edition of the original Revora-LLM dashboard. It contains the original dashboard screens, model catalog, filters and navigation, with a clearly marked local sample chat. It deliberately does not contain a running gateway, serverless function, database, real authentication, provider credentials or inference. The model metadata and empty-state values come from the previous public demo snapshot. No backend environment variables are needed, and old values of VITE_DEMO_MODE or VITE_API_BASE_URL do not affect the preview. The local data adapter makes no HTTP API calls.

## Deploy to Vercel

Prefer a new repository containing only the files in this archive, or replace the old repository's tracked source files after keeping a copy of your full backend project. When replacing the old source, commit deletions of the old `server/`, `api/`, `cli/`, `desktop/`, Docker files and old `.github/workflows/` entries as well. Merely copying on top of the old project will leave unwanted workflows/functions in Git. Do not delete your Git repository history or existing production backend data.

Import/connect the frontend project with these settings:

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root directory | ./ (repository root) |
| Install command | npm ci --include=optional --include=dev |
| Build command | npm run check:deploy && npm run build -w client |
| Output directory | client/dist |
| Node.js | 22.x or 24.x |
| Environment variables | None required |

These build settings are also in vercel.json. Redeploy the new commit. The frontend project is the only Vercel project needed for this portfolio. The old server Vercel project, if still linked to the repository, may continue to publish a failing check independently. Disconnect its Git integration or leave it attached to the original full backend repository if you still need it. No server redeploy is needed. Do not remove or disconnect a backend used by a live service without checking first. For a single-page application, the root Vercel rewrite serves the app on direct navigation. There are deliberately no /api or /v1 functions.

## Local development

```sh
npm ci --include=optional --include=dev
npm run dev
```

Production build:

```sh
npm run check:deploy
npm run build
npm run preview
```

Use the URL Vite prints. The dashboard can also be hosted from the generated client/dist folder on a static host with SPA fallback. No npm run dev on a backend, database, API key or secret is necessary.

## Verification

The Linux install, platform dependency check, TypeScript + Vite production build, and focused frontend tests pass. The jsdom integration test disables all network fetches, loads the home/model catalog despite deliberately setting old conflicting backend variables, navigates eleven dashboard routes, and sends a local sample chat. The local sample is not an actual model completion. API exports, provider/credential writes and live inference are disabled. Chat is session-only and analytics are empty-state fixtures. The full persistent backend remains available in the previous original project archive, not this independent frontend archive.

```sh
npm exec -w client -- vitest run src/lib/api.test.ts src/components/demo-preview.test.tsx
```

Deploying to your Vercel account and checking the live production URL remains a separate step. The existing source's license is retained in LICENSE.
