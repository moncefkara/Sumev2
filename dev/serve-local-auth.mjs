import { createServer } from 'node:https';
import { createReadStream, readFileSync } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { handleAuth } from '../server/sume-auth.mjs';
import './build-static.mjs';

const origin = 'https://localhost:4443';
const project = 'https://dpxrnonypoyzabzjiafx.supabase.co';
if (process.env.SUME_AUTH_PROJECT_URL && process.env.SUME_AUTH_PROJECT_URL !== project) {
  throw new Error('This owner preview may connect only to sume-dev.');
}
if (process.env.SUME_APP_ORIGIN && process.env.SUME_APP_ORIGIN !== origin) {
  throw new Error('The owner preview requires the exact localhost HTTPS origin.');
}
if (process.env.VERCEL) throw new Error('This launcher is for local use only.');
const env = { ...process.env, SUME_APP_ORIGIN: origin, SUME_LOCAL_AUTH_TEST: '1' };
const root = await realpath('dist');
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
  '.avif': 'image/avif', '.gif': 'image/gif', '.json': 'application/json',
};

const server = createServer({
  key: readFileSync('.sume-local/localhost-key.pem'),
  cert: readFileSync('.sume-local/localhost.pem'),
}, async (incoming, outgoing) => {
  outgoing.setHeader('Cache-Control', 'no-store');
  outgoing.setHeader('Referrer-Policy', 'no-referrer');
  outgoing.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (incoming.headers.host !== 'localhost:4443') {
      outgoing.writeHead(421).end();
      return;
    }
    const url = new URL(incoming.url, origin);
    if (url.origin !== origin) {
      outgoing.writeHead(403).end();
      return;
    }
    if (url.pathname === '/api/auth') {
      const request = new Request(url, {
        method: incoming.method, headers: incoming.headers,
        ...(['GET', 'HEAD'].includes(incoming.method) ? {} : { body: Readable.toWeb(incoming), duplex: 'half' }),
      });
      const response = await handleAuth(request, env, { peer: incoming.socket.remoteAddress });
      for (const [name, value] of response.headers) {
        if (name !== 'set-cookie') outgoing.setHeader(name, value);
      }
      const cookies = response.headers.getSetCookie();
      if (cookies.length) outgoing.setHeader('Set-Cookie', cookies);
      outgoing.writeHead(response.status).end(await response.text());
      return;
    }
    if (!['GET', 'HEAD'].includes(incoming.method)) {
      outgoing.writeHead(405).end();
      return;
    }
    const path = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const requested = await realpath(resolve(root, `.${path}`));
    if (!requested.startsWith(root + sep) || !(await stat(requested)).isFile()) {
      outgoing.writeHead(404).end();
      return;
    }
    outgoing.setHeader('Content-Type', types[extname(requested)] || 'application/octet-stream');
    outgoing.writeHead(200);
    if (incoming.method === 'HEAD') outgoing.end();
    else createReadStream(requested).on('error', () => outgoing.destroy()).pipe(outgoing);
  } catch {
    if (!outgoing.headersSent) outgoing.writeHead(404).end();
    else outgoing.destroy();
  }
});

server.listen(4443, '127.0.0.1', () => {
  const configured = ['SUME_AUTH_PROJECT_URL', 'SUME_AUTH_PUBLISHABLE_KEY', 'SUME_AUTH_SERVER_KEY',
    'SUME_SESSION_ENCRYPTION_KEY', 'SUME_RATE_SECRET'].every((key) => Boolean(env[key]));
  console.log(`SUME preview: ${origin}/account.html`);
  console.log(configured ? 'sume-dev configuration loaded; verify it through the account flow.'
    : 'Website is running; authentication is unavailable until the sume-dev configuration is installed.');
});
