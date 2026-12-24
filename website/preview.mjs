// Serves dist/ with the redirects, headers and clean URLs from vercel.json, so
// problems such as a blocked script show up before deploying.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const dist = path.join(import.meta.dirname, 'dist'), port = +(process.env.PORT || 4173);
const v = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'vercel.json'), 'utf8'));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.xml': 'application/xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };

http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // upgrade-insecure-requests would break plain-http localhost in some browsers.
  for (const h of v.headers) if (new RegExp(`^${h.source}$`).test(p)) h.headers.forEach(x => res.setHeader(x.key, x.value.replace('; upgrade-insecure-requests', '')));
  const r = v.redirects.find(r => r.source === p);
  if (r) return res.writeHead(307, { Location: r.destination }).end();
  if (p.endsWith('.html')) return res.writeHead(308, { Location: p.replace(/(\/index)?\.html$/, '') || '/' }).end();
  let f = path.join(dist, p === '/' ? 'index.html' : p), status = 200;
  if (!f.startsWith(dist)) return res.writeHead(400).end();
  if (!path.extname(f)) f += '.html';
  if (!fs.existsSync(f)) { f = path.join(dist, '404.html'); status = 404; }
  const size = fs.statSync(f).size, range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  const start = range ? +range[1] : 0, end = range && range[2] ? +range[2] : size - 1;
  res.setHeader('Content-Length', end - start + 1);
  if (range) { status = 206; res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`); }
  res.writeHead(status);
  fs.createReadStream(f, { start, end }).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
