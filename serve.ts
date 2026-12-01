// Ember Moth — a tiny static server for local development and for the
// screenshot driver. It serves only the files under game/ beside this
// file, on http://localhost:8080 by default.
//
//   node serve.ts [--port 8124]

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const gameDir = join(root, 'game');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function portFromArgs() {
  const at = process.argv.indexOf('--port');
  const raw = at >= 0 ? Number(process.argv[at + 1]) : 8080;
  return Number.isSafeInteger(raw) && raw > 0 && raw < 65536 ? raw : 8080;
}

const server = createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') rel = '/index.html';
    const file = normalize(join(gameDir, rel));
    if (!file.startsWith(gameDir) || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('not found\n');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('server error\n');
  }
});

const port = portFromArgs();
server.listen(port, '127.0.0.1', () => {
  console.log(`ember-moth dev server: http://127.0.0.1:${port}/`);
});
