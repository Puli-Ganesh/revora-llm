# Revora-LLM deployment and build repair

## Portfolio preview mode

For a read-only portfolio preview on one Vercel project, see [DEMO_DEPLOYMENT.md](DEMO_DEPLOYMENT.md). The existing full backend setup below is for actual provider access and persistent data.

## What changed

- Removed the Windows-only **direct** dependency `lightningcss-win32-x64-msvc`. The package is still in the lockfile as an **optional transitive** native variant, alongside Linux and other OS variants. Do not remove those optional entries by hand.
- Updated the existing lockfile without upgrading unrelated packages. The root package still contains the original dependency declarations, other than the Windows-specific direct dependency.
- Added `npm run check:deploy` and wired it into the Vercel build so an incompatible mandatory native package is caught early.
- Added a root Vercel configuration to build and serve the React dashboard.
- Centralized dashboard API URLs and the connection snippets. JSON requests, streaming chat, dictation and file downloads can use an external HTTPS gateway. Default same-origin/local behavior remains unchanged.
- The original Express backend, CLI, desktop code, provider integrations, assets, license and other source files remain present. No real credentials or deployed service URLs were introduced.

## Install locally

From the repository root with Node 22 or 24 and npm 10+:

```bash
npm ci --include=optional --include=dev
npm run check:deploy
npm run build
```

For development, copy `.env.example` to `.env` and configure its values (generate a new real encryption key or leave that value unset in development). Run `npm run dev`. The dashboard normally uses Vite's same-origin API proxy. Do not commit the .env file.

## Deploy the dashboard to Vercel

The repository root must be the Vercel Root Directory (not `client/`), because the workspaces share the root lockfile. The checked-in `vercel.json` sets:

| Setting | Value |
| --- | --- |
| Framework | Vite |
| Install command | npm ci --include=optional --include=dev |
| Build command | npm run check:deploy && npm run build -w client |
| Output directory | client/dist |
| Node.js | 22.x or 24.x |

For a working remote dashboard, create this **public build-time** environment variable under Vercel > Settings > Environment Variables:

```dotenv
VITE_API_BASE_URL=https://your-running-gateway.example.com
```

Replace the example URL with the real HTTPS backend origin; **do not** include `/api`, `/v1`, a token or a key. Never store secrets in `VITE_*` variables. If the variable is missing, the static dashboard can build, but its API operations will not work on Vercel. After setting/changing it, redeploy.

Upload/commit the updated source files (including the root package.json, package-lock.json and vercel.json) and redeploy without the old build cache.

## Run the backend on a persistent host

The original backend is a long-running Express service using a local SQLite database and scheduled key health checks, model sync and backups. Vercel Functions have an ephemeral filesystem, so do not use them to persist this database.

Use a persistent host (for example a DigitalOcean VPS, Railway persistent volume or Render persistent disk). The repository already includes a Dockerfile and docker-compose.yml for running the complete stack, including serving the dashboard directly. Alternatively run `npm ci`, `npm run build`, then `npm run start -w server` with these server-only environment settings:

```dotenv
NODE_ENV=production
HOST=0.0.0.0
PORT=3001
FREEAPI_DB_PATH=/app/server/data/freellmapi.db
DASHBOARD_ORIGINS=https://your-dashboard.vercel.app
ENCRYPTION_KEY=<generate-and-store-a-real-64-character-hex-key>
```

Generate the encryption key once with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and store it securely on the backend. Keep it stable across deployments so stored provider keys remain decryptable. Adjust the database path to the actual persistent disk mount, configure the host-provided port if required, and use HTTPS through your hosting service/reverse proxy. Set `DASHBOARD_ORIGINS` to your exact Vercel dashboard origin (multiple origins separated by commas; no trailing slash). The backend logs contain the first-run setup code when no account exists.

For security, configure the host firewall/reverse proxy, keep provider keys and encryption secrets on the server, and do not expose private DB files. Confirm `GET /api/ping` on the backend returns JSON, then open the Vercel dashboard and validate sign-in, keys, and the Playground. Existing users must retain their persistent database and encryption key.

## Packaging

This source archive excludes .git metadata, node_modules, build output, local runtime data and real .env files. Copy the source over the existing checkout rather than replacing its .git directory. The original upstream licensing and attribution files are preserved.

## Verification performed on the updated source

Tested on Linux x64, Node 24.24.0 and npm 11.21.3:

- Clean `npm ci --include=optional`: passed (838 packages installed); LightningCSS, better-sqlite3 and Sharp loaded successfully.
- `npm run check:deploy`: passed; no mandatory OS/CPU/libc-constrained packages remain in the root lock.
- Full server + CLI + frontend `npm run build`: passed.
- Vercel-equivalent dashboard build with an example HTTPS backend origin: passed; output contained `client/dist/index.html` and the configured origin.
- Backend local-only smoke: SQLite in-memory startup, dashboard HTML, API health JSON, configured CORS, disallowed CORS origin, OPTIONS preflight and protected API all passed.
- Client suite first pass: 377/378 tests passed; one existing chart rendering test hit its 5-second timeout while jobs ran concurrently. The targeted rerun (chart + API routing + unified key components) passed all 14 tests with one worker. i18n validation passed for 60 locales / 1,152 keys.
- Full server suite was not completed because an external provider network call was blocked during testing. No actual Vercel deployment, production backend connection or live provider credentials were tested.
- Vite reports a non-fatal existing large-chunk warning. The build nevertheless completed.
