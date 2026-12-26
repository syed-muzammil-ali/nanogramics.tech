import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadEnvFile} from './scripts/load-env.mjs';
import {POST as posPost} from './api/pos.js';
import {POST as inquiryPost} from './api/inquiries.js';
import {getPool} from './api/_db.js';
import {chatPost, leadPost, configGet, voicePost} from './receptionist/server.mjs';

const appRoot = path.dirname(fileURLToPath(import.meta.url));
await loadEnvFile(path.join(appRoot, '.env.local'));

const root = path.join(appRoot, 'dist');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2'
};
function sendJson(res, status, payload) {
  res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache'});
  res.end(JSON.stringify(payload));
}

async function readBody(req, max = 1_000_000) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > max) throw Object.assign(new Error('Request body is too large.'), {status: 413});
  }
  return body;
}

async function sendWebResponse(res, response) {
  res.writeHead(response.status, Object.fromEntries(response.headers.entries()));
  res.end(Buffer.from(await response.arrayBuffer()));
}

async function serveStatic(pathname, res) {
  const servicePage = pathname.match(/^\/services\/([a-z0-9-]+)\/?$/i);
  const staticPath = pathname === '/'
    ? '/index.html'
    : servicePage
      ? `/services/${servicePage[1]}/index.html`
    : (pathname === '/pos' || pathname === '/pos/'
      ? '/pos/index.html'
      : (pathname === '/admin' || pathname === '/admin/' ? '/admin/index.html' : pathname));
  const target = path.resolve(root, '.' + staticPath);
  if (!target.startsWith(root + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const body = await readFile(target);
  res.writeHead(200, {'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-cache'});
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/api/health') {
      const databaseConfigured = Boolean(process.env.DATABASE_URL);
      if (!databaseConfigured) {
        sendJson(res, 200, {ok: true, databaseConfigured, databaseConnected: false});
        return;
      }
      const db = await getPool();
      await db.query('SELECT 1');
      sendJson(res, 200, {ok: true, databaseConfigured, databaseConnected: true});
      return;
    }
    if (pathname === '/api/config' && req.method === 'GET') {
      await sendWebResponse(res, await configGet());
      return;
    }
    if (pathname === '/api/voice/session' && req.method === 'POST') {
      const body = await readBody(req, 100_000);
      const request = new Request('http://localhost' + pathname, {
        method: 'POST', headers: {'Content-Type': 'application/sdp'}, body
      });
      await sendWebResponse(res, await voicePost(request));
      return;
    }
    if (req.method === 'POST' && (pathname === '/api/chat' || pathname === '/api/leads')) {
      const body = await readBody(req);
      const request = new Request('http://localhost' + pathname, {
        method: 'POST',
        headers: {'Content-Type': req.headers['content-type'] || 'application/json'},
        body
      });
      await sendWebResponse(res, await (pathname === '/api/chat' ? chatPost : leadPost)(request));
      return;
    }
    if (pathname === '/api/inquiries' && req.method === 'POST') {
      const body = await readBody(req, 16_384);
      const request = new Request('http://localhost/api/inquiries', {
        method: 'POST',
        headers: {'Content-Type': req.headers['content-type'] || 'application/json'},
        body
      });
      await sendWebResponse(res, await inquiryPost(request));
      return;
    }
    if (pathname === '/api/pos' && req.method === 'POST') {
      const body = await readBody(req);
      const request = new Request(`http://${req.headers.host || 'localhost'}/api/pos`, {
        method: 'POST',
        headers: {
          'Content-Type': req.headers['content-type'] || 'application/json',
          'Origin': req.headers.origin || '',
          'Cookie': req.headers.cookie || ''
        },
        body
      });
      await sendWebResponse(res, await posPost(request));
      return;
    }
    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, {ok: false, error: 'API route not found.'});
      return;
    }
    await serveStatic(pathname, res);
  } catch (error) {
    if (error.code === 'ENOENT') {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const status = error.status || 500;
    if (status === 500) console.error(error);
    sendJson(res, status, {ok: false, error: status === 500 ? 'Server error.' : error.message});
  }
});

const port = Number.parseInt(process.env.PORT || '4173', 10);
const host = process.env.HOST || '0.0.0.0';

server.listen(port, host, () => {
  const databaseStatus = process.env.DATABASE_URL ? 'PostgreSQL enabled' : 'PostgreSQL not configured';
  console.log(`Nanogramics website listening on ${host}:${port} (${databaseStatus})`);
});
