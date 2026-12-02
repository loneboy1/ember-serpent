// serve.ts — a tiny static server for play-testing the game locally.
// Serves game/ at http://localhost:8080/ ; screenshots are staged with
// ?shot=<name>&seed=<n> (see game/src/shots.js and shots.json).
// Run: node serve.ts
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';

const ROOT = new URL('./game/', import.meta.url).pathname;
const PORT = 8080;

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    let path = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    if (path.includes('..')) {
      res.writeHead(400);
      res.end('bad path');
      return;
    }
    const body = await readFile(join(ROOT, path));
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

server.listen(PORT, () => {
  console.log(`EMBER SERPENT at http://localhost:${PORT}/`);
  console.log('Shots: ?shot=start | ?shot=play | ?shot=frenzy | ?shot=end (&seed=1)');
});
