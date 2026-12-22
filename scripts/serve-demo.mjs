// Local-only integration preview of the built dashboard and the same handler
// that Vercel invokes. Run after building with VITE_DEMO_MODE=true.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import handler from '../api/demo.mjs';

const root = fileURLToPath(new URL('../client/dist/', import.meta.url));
process.env.VITE_DEMO_MODE = 'true';
const mime = {'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.json':'application/json'};
const server = http.createServer((req,res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  if (/^\/(?:api|v1)(?:\/|$)/.test(url.pathname)) {
    res.status = code => {res.statusCode=code;return res};
    res.json = body => {res.end(JSON.stringify(body));return res};
    return handler(req,res);
  }
  let candidate;
  try {candidate=path.resolve(root, '.'+decodeURIComponent(url.pathname))} catch {res.writeHead(400);return res.end()}
  if (!candidate.startsWith(root) && candidate!==root.slice(0,-1)) {res.writeHead(403);return res.end()}
  if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) candidate=path.join(root,'index.html');
  res.setHeader('Content-Type',mime[path.extname(candidate)] ?? 'application/octet-stream');
  res.setHeader('Cache-Control','no-store');
  fs.createReadStream(candidate).pipe(res);
});
server.listen(Number(process.env.DEMO_PORT ?? 4180),'127.0.0.1',()=>console.log('Demo preview listening on localhost:',server.address().port));
