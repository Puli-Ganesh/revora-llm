// Capture only public catalog/empty-state responses from a fresh in-memory DB.
// Never call provider endpoints, read a real database, or export credentials.
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
process.env.NODE_ENV = 'test';
process.env.ENCRYPTION_KEY = randomBytes(32).toString('hex');
const { initDb, getDb } = await import('../server/src/db/index.js');
const { createApp } = await import('../server/src/app.js');
const { createUser, createSession } = await import('../server/src/services/auth.js');
initDb(':memory:');
const user = createUser('snapshot@example.invalid', randomBytes(32).toString('hex'));
const token = createSession(user.userId);
const app = createApp();
const server = app.listen(0, '127.0.0.1');
if (!server.listening) await new Promise<void>((resolve, reject) => {server.once('listening', resolve); server.once('error', reject)});
const addr = server.address();
if (!addr || typeof addr === 'string') throw new Error('No localhost address');
const origin = 'http://127.0.0.1:' + addr.port;
// All routes below are local catalog, stats or empty-state reads, not inference.
const paths = [
  '/api/profiles', '/api/profiles/active', '/api/fallback',
  '/api/fallback/routing', '/api/fallback/token-usage', '/api/fallback/rate-limit-usage',
  '/api/fallback/penalty-inspector', '/api/fallback/quota-forecast',
  '/api/models', '/api/keys', '/api/keys/providers', '/api/health',
  '/api/embeddings', '/api/embeddings/usage', '/api/media',
  '/api/media/usage?modality=image', '/api/media/usage?modality=video',
  '/api/media/usage?modality=audio', '/api/media/usage?modality=transcription',
  '/api/analytics/summary?range=30d', '/api/analytics/by-platform?range=30d',
  '/api/analytics/by-client?range=30d', '/api/analytics/timeline?range=30d',
  '/api/analytics/by-model?range=30d', '/api/analytics/by-key?range=30d',
  '/api/analytics/errors?range=30d', '/api/analytics/error-distribution?range=30d',
  '/api/analytics/requests?range=30d', '/api/cache/stats',
  '/api/conversations', '/api/client-profiles', '/api/logs',
  '/api/premium', '/api/compression/stats', '/api/settings/version',
  '/api/settings/unify', '/api/settings/fusion', '/api/settings/compression',
  '/api/settings/enable-mcp', '/api/settings/anthropic-map', '/api/settings/gemini-map',
  '/api/settings/agent-compatibility', '/api/settings/url-tokens',
  '/api/settings/output-limit', '/api/settings/guardrails', '/api/settings/headroom',
  '/api/settings/task-weight-share'
];
const snapshot: Record<string, unknown> = {};
try {
  for (const p of paths) {
    const response = await fetch(origin + p, {headers:{Authorization:'Bearer '+token}});
    if (!response.ok) { console.warn(p, response.status); continue; }
    const payload = await response.json();
    const u = new URL(p, origin);
    const key = u.pathname + (u.pathname === '/api/media/usage' ? '?modality=' + u.searchParams.get('modality') : '');
    snapshot[key] = payload;
  }
  // Do not include any generated unified key, session or credential.
  snapshot['/api/settings/api-key'] = {apiKey:''};
  snapshot['/api/settings/update-check'] = {enabled:false};
  snapshot['/api/auth/status'] = {needsSetup:false, authenticated:false, email:null, demo:true};
  snapshot['/api/auth/me'] = {email:null, demo:true};
  const output = JSON.stringify(snapshot, null, 2);
  if (output.includes(token) || output.includes(process.env.ENCRYPTION_KEY!) || output.includes('snapshot@example.invalid'))
    throw new Error('Snapshot must not contain generated credentials or account identity');
  writeFileSync(new URL('../demo/snapshot.mjs', import.meta.url),
    '// Public catalog and empty-state response snapshot. No live accounts or API keys.\nexport default ' + output + ';\n');
  console.log('Snapshot captured:', Object.keys(snapshot).length, 'read-only endpoints');
} finally {
  await new Promise<void>(resolve=>server.close(()=>resolve()));
  getDb().close?.();
}
