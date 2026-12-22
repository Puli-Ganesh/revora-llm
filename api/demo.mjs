// Vercel serverless API for an explicitly enabled, PUBLIC, read-only preview.
// It never imports the production gateway, provider client, or SQLite database.
import snapshot from '../demo/snapshot.mjs';

export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const send = (status, payload) => res.status(status).json(payload);

  if (process.env.VITE_DEMO_MODE !== 'true') {
    return send(503, { error: { type: 'demo_disabled', message: 'Demo API is disabled. Configure the real gateway or explicitly enable the public preview.' } });
  }

  res.setHeader('X-Revora-Mode', 'demo');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return send(403, { error: { type: 'demo_read_only', message: 'This portfolio preview is read-only. Live provider calls, credentials and database writes are not enabled.' } });
  }

  const url = new URL(req.url || '/', 'https://preview.invalid');
  const query = req.query ?? {};
  const first = (v) => Array.isArray(v) ? v[0] : v;
  // Vercel rewrites supply the original API route as a query parameter.
  // The URL pathname fallback also makes local integration tests straightforward.
  const route = first(query.route) ?? url.searchParams.get('route');
  const inference = first(query.inference) ?? url.searchParams.get('inference');
  if (inference != null || url.pathname.startsWith('/v1/')) {
    return send(403, { error: { type: 'demo_read_only', message: 'Live LLM inference is disabled in this read-only portfolio preview.' } });
  }
  const path = route == null ? url.pathname : '/api/' + String(route).replace(/^\/+/, '');
  if (path === '/api/ping') {
    return send(200, { status: 'ok', mode: 'demo', readOnly: true, liveProviders: false, timestamp: new Date().toISOString() });
  }
  let key = path;
  if (path === '/api/media/usage') {
    const modality = first(query.modality) ?? url.searchParams.get('modality') ?? 'image';
    key += '?modality=' + modality;
  }
  if (Object.prototype.hasOwnProperty.call(snapshot, key)) {
    return send(200, snapshot[key]);
  }
  return send(404, { error: { type: 'demo_unavailable', message: 'This endpoint is not available in the read-only preview.' } });
}
