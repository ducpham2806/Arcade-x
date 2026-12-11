import { createHash, createHmac } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createOnlineServer } from './online-server.mjs';

const gamePath = '/sky-artillery/';
const accessPath = '/beta-access';
const credentialPattern = /^[A-Za-z0-9_-]{43}$/;
const invitePattern = /^(?:[A-Za-z0-9_-]{43}|[A-Za-z0-9+/]{43}=)$/;
const mime = new Map(Object.entries({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json',
}));
const hash = text => createHash('sha256').update(text).digest('base64url');

// Only the app root or a valid room URL can be a post-login destination.
function destination(value) {
  const room = /^\/sky-artillery\/(?:\?room=([a-f0-9]{6}))?$/i.exec(value ?? '');
  return room ? gamePath + (room[1] ? `?room=${room[1].toUpperCase()}` : '') : '/';
}

function page(res, status, body, headOnly = false) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(headOnly ? undefined : body);
}

function login(res, target, rejected = false, headOnly = false) {
  page(res, rejected ? 401 : 200, `<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Pháo Đài Gió · Beta kín</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 1rem; background: #101e25; color: #f1f7f1; font: 1rem system-ui, sans-serif; }
  main { width: min(100%, 26rem); padding: 1.5rem; border: 1px solid #587671; border-radius: 1rem; background: #192e37; }
  h1 { margin: 0 0 1rem; font-size: 1.5rem; }
  form { display: grid; gap: 0.75rem; }
  input, button { min-height: 44px; padding: 0.5rem 0.75rem; border: 1px solid #a3c8b9; border-radius: 0.5rem; font: inherit; }
  input { width: 100%; }
  button { background: #b1e4c6; color: #102924; font-weight: 700; cursor: pointer; }
  :focus-visible { outline: 3px solid #ffca85; outline-offset: 3px; }
  p { margin: 0; color: #ffca85; }
</style>
<main><h1>Pháo Đài Gió · Beta kín</h1><form method="post" action="${accessPath}">
<input type="hidden" name="next" value="${target}">
<label for="invite">Mã mời beta</label> <input id="invite" name="invite" type="password" required maxlength="44" autocomplete="off">
<button type="submit">Vào beta</button>${rejected ? '<p role="alert">Mã mời không hợp lệ.</p>' : ''}</form></main></html>`, headOnly);
}

async function readForm(req) {
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers['content-type'] ?? '')) return null;
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024) return null;
    chunks.push(chunk);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString());
}

export async function createBetaServer({ inviteCodes, origin, launcherDir, insecureLocal = false }) {
  const url = new URL(origin);
  const loopback = ['localhost', '127.0.0.1'].includes(url.hostname);
  if (origin !== url.origin || (url.protocol !== 'https:' && !(insecureLocal && loopback && url.protocol === 'http:'))) {
    throw new Error('SKY_BETA_ORIGIN must be an HTTPS origin (HTTP is available on loopback for local tests).');
  }
  const cookieName = url.protocol === 'https:' ? '__Host-arcadex-sky-beta' : 'arcadex-sky-beta';
  const codes = (inviteCodes ?? '').split(',').map(code => code.trim());
  if (codes.length > 32 || codes.some(code => !invitePattern.test(code)) || new Set(codes).size !== codes.length) {
    throw new Error('SKY_BETA_INVITES requires 1–32 distinct random 32-byte Base64 or Base64URL codes.');
  }
  const sessions = new Map(codes.map(code => [hash(code), createHmac('sha256', code).update('arcadex-sky-beta-session').digest('base64url')]));
  const validCookies = new Set([...sessions.values()].map(hash));
  const root = resolve(launcherDir);
  if (!(await stat(resolve(root, 'index.html'))).isFile()) throw new Error('Build the beta launcher before starting the server.');

  return createOnlineServer(undefined, async (req, res, requestUrl, serveGame) => {
    const { pathname, search } = requestUrl;
    const isRead = req.method === 'GET' || req.method === 'HEAD';
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (pathname === '/health' && isRead) {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end(req.method === 'HEAD' ? undefined : 'ok');
    }
    if (pathname === accessPath && req.method === 'POST') {
      if (req.headers.origin !== origin) return page(res, 403, 'Yêu cầu cần gửi từ trang beta.');
      const form = await readForm(req);
      const next = destination(form?.get('next'));
      const invite = form?.get('invite')?.trim();
      const token = invitePattern.test(invite ?? '') ? sessions.get(hash(invite)) : undefined;
      if (!token) return login(res, next, true);
      const secure = url.protocol === 'https:' ? '; Secure' : '';
      res.writeHead(303, { Location: next, 'Set-Cookie': `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secure}` });
      return res.end();
    }
    const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    if (!credentialPattern.test(cookie ?? '') || !validCookies.has(hash(cookie))) {
      if (isRead && (pathname === '/' || pathname === gamePath)) return login(res, destination(pathname + search), false, req.method === 'HEAD');
      if (pathname === '/api/sky') {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'Cần mã mời beta. Mở lại sảnh để nhập mã.' }));
      }
      return page(res, 404, 'Không tìm thấy.', req.method === 'HEAD');
    }
    if (pathname === '/api/sky') {
      if (req.method !== 'POST' || req.headers.origin !== origin) {
        res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ error: 'Yêu cầu cần gửi từ trang beta.' }));
      }
      return serveGame(req, res, pathname);
    }
    if (pathname.startsWith(gamePath)) return serveGame(req, res, pathname.slice(gamePath.length - 1));
    if (!isRead) return page(res, 404, 'Không tìm thấy.');
    const file = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
    const contentType = mime.get(extname(file));
    if (!file.startsWith(root + sep) || !contentType) return page(res, 404, 'Không tìm thấy.', req.method === 'HEAD');
    const info = await stat(file).catch(error => {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
      throw error;
    });
    if (!info?.isFile()) return page(res, 404, 'Không tìm thấy.', req.method === 'HEAD');
    res.writeHead(200, { 'Content-Type': contentType, 'Content-Length': info.size });
    if (req.method === 'HEAD') return res.end();
    const body = createReadStream(file);
    body.on('error', () => res.destroy());
    res.on('close', () => body.destroy());
    body.pipe(res);
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const port = Number(process.env.PORT ?? 3200);
  const origin = process.env.SKY_BETA_ORIGIN ?? process.env.RENDER_EXTERNAL_URL ?? `http://127.0.0.1:${port}`;
  const insecureLocal = process.env.SKY_BETA_LOCAL === '1';
  const server = await createBetaServer({ inviteCodes: process.env.SKY_BETA_INVITES, origin, insecureLocal,
    launcherDir: fileURLToPath(new URL('../../.sky-beta/', import.meta.url)) });
  server.listen(port, insecureLocal ? '127.0.0.1' : '0.0.0.0', () => console.log('Pháo Đài Gió beta server ready'));
}
