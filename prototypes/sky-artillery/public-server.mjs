import { pathToFileURL } from 'node:url';
import { createOnlineServer } from './online-server.mjs';

export function createPublicServer(origin = 'https://arcade-x.netlify.app') {
  return createOnlineServer(undefined, async (req, res, url, serveGame) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Origin');
    if (url.pathname === '/health' && ['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end('ok');
    }
    if (url.pathname !== '/api/sky' || req.headers.origin !== origin) {
      res.writeHead(403);
      return res.end();
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '600',
      });
      return res.end();
    }
    await serveGame(req, res, url.pathname);
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  createPublicServer().listen(Number(process.env.PORT ?? 3000), '0.0.0.0');
}
