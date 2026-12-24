// Checks the built site: internal links, anchors and assets exist, and pages
// have the basics. `node check.mjs --online` also checks the external links.
import fs from 'node:fs';
import path from 'node:path';

const dist = path.join(import.meta.dirname, 'dist'), errors = [];
const { redirects } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'vercel.json'), 'utf8'));
const pages = Object.fromEntries(fs.readdirSync(dist).filter(f => f.endsWith('.html')).map(f => [f, fs.readFileSync(path.join(dist, f), 'utf8')]));
const external = new Set(redirects.map(r => r.destination).filter(d => d.startsWith('http')));

for (const [f, html] of Object.entries(pages)) {
  const bad = m => errors.push(`${f}: ${m}`);
  if (/\{\{|undefined/.test(html)) bad('unfilled template');
  if ((html.match(/<h1/g) || []).length !== 1) bad('needs exactly one h1');
  for (const img of html.match(/<img[^>]*>/g) || []) if (!/ alt="/.test(img)) bad(`no alt text: ${img}`);
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) bad(`duplicate id ${id}`);
  for (const [, raw] of html.matchAll(/ (?:href|src|poster)="([^"]+)"/g)) {
    const u = raw.replaceAll('&amp;', '&');
    if (u.startsWith('data:')) continue;
    if (/^https?:/.test(u)) { if (/^https:/.test(u)) external.add(u); continue; }
    const [p, hash] = u.split('#');
    const target = p === '' ? f : p === '/' ? 'index.html' : path.extname(p) ? p.slice(1) : p.slice(1) + '.html';
    if (!fs.existsSync(path.join(dist, target))) { if (!redirects.some(r => r.source === p)) bad(`broken link ${u}`); }
    else if (hash && !(pages[target] || '').includes(` id="${hash}"`)) bad(`no #${hash} in ${target}`);
  }
}
if (process.argv.includes('--online')) {
  const list = [...external].filter(u => !/^https:\/\/fonts\.(googleapis|gstatic)\.com$/.test(u) && !u.endsWith('.git'));
  await Promise.all(list.map(async u => {
    try {
      const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(20000) });
      console.log(r.status, u); if (r.status === 404 || r.status >= 500) errors.push(`${r.status} ${u}`);
    } catch (e) { errors.push(`${u}: ${e.message}`); }
  }));
}
console.log(errors.length ? errors.join('\n') : `${Object.keys(pages).length} pages OK`);
process.exit(errors.length ? 1 : 0);
