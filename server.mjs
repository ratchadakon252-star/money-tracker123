// Serves the built app (dist/) when AI Studio publishes it to Cloud Run.
// Plain Node, no packages, no API: all data goes straight from the browser to Firebase.
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), 'dist');
const port = Number(process.env.PORT ?? 3000);
// Cloud Run needs 0.0.0.0. On your own computer set HOST=127.0.0.1.
const host = process.env.HOST ?? '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  // Google sign-in opens a popup that must be able to report back.
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

async function fileFor(urlPath) {
  let p;
  try {
    p = decodeURIComponent(urlPath.split('?')[0] ?? '/');
  } catch {
    return null;
  }
  // Block "../" tricks: the final path must stay inside dist/.
  const full = normalize(join(root, p));
  if (full !== root && !full.startsWith(root + sep)) return null;
  try {
    const s = await stat(full);
    if (s.isFile()) return full;
  } catch {
    /* not found */
  }
  return undefined;
}

function cacheFor(file) {
  if (file.endsWith(`${sep}sw.js`) || file.endsWith('.html') || file.endsWith('.webmanifest')) return 'no-cache';
  if (file.includes(`${sep}assets${sep}`)) return 'public, max-age=31536000, immutable';
  return 'public, max-age=3600';
}

function send(res, file, status = 200) {
  res.writeHead(status, {
    ...BASE_HEADERS,
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': cacheFor(file),
  });
  createReadStream(file).pipe(res);
}

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { ...BASE_HEADERS, Allow: 'GET, HEAD' }).end();
    return;
  }
  const url = req.url ?? '/';
  if (url === '/healthz') {
    res.writeHead(200, { ...BASE_HEADERS, 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  const file = await fileFor(url);
  if (file === null) {
    res.writeHead(400, BASE_HEADERS).end();
    return;
  }
  if (file) return send(res, file);
  // A missing file with an extension is a real 404; anything else is an app page.
  if (extname(url.split('?')[0] ?? '')) {
    res.writeHead(404, BASE_HEADERS).end();
    return;
  }
  send(res, join(root, 'index.html'));
}).listen(port, host, () => {
  console.log(`money-tracker on http://${host}:${port}`);
});
