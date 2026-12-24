// Builds the static site into dist/. No dependencies: `node build.mjs`.
//
// Settings come from config.json. Two can also be set as environment variables
// in Vercel (Project › Settings › Environment Variables), which win:
//   SITE_URL              https://ninedeck.app
//   BUY_ME_A_COFFEE_URL   https://buymeacoffee.com/<name>
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = import.meta.dirname, src = path.join(root, 'src'), out = path.join(root, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const env = process.env;

function httpsUrl(value, name) {
  if (!value) return '';
  let u;
  try { u = new URL(value); } catch { throw new Error(`${name} is not a valid address: ${value}`); }
  if (u.protocol !== 'https:') throw new Error(`${name} must start with https://`);
  return u.href.replace(/\/$/, '');
}
// Vercel provides its production domain (a custom one once added) at build time.
const site = httpsUrl(env.SITE_URL || cfg.siteUrl, 'SITE_URL')
  || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`)
  || 'http://localhost:4173';
const coffee = httpsUrl(env.BUY_ME_A_COFFEE_URL || cfg.buyMeACoffee, 'BUY_ME_A_COFFEE_URL');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
fs.cpSync(path.join(src, 'static'), out, { recursive: true });

// Assets get a content hash in their name, so they can be cached forever.
const assets = {};
for (const f of fs.readdirSync(path.join(src, 'assets'))) {
  if (f.startsWith('.')) continue;
  const data = fs.readFileSync(path.join(src, 'assets', f));
  const { name, ext } = path.parse(f);
  assets[f] = `/assets/${name}.${createHash('sha256').update(data).digest('hex').slice(0, 10)}${ext}`;
  fs.writeFileSync(path.join(out, assets[f]), data);
}

const esc = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const latest = `${cfg.repo}/releases/latest/download`;
const vars = {
  site, coffee: esc(coffee), repo: cfg.repo, version: cfg.version, year: cfg.releaseDate.slice(0, 4),
  releaseDate: cfg.releaseDate,
  releaseDay: new Date(cfg.releaseDate + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
  dlWin: `${latest}/NineDeck-Setup.exe`, dlWinPortable: `${latest}/NineDeck.exe`, dlMac: `${latest}/NineDeck-macOS.zip`, dlSums: `${latest}/SHA256SUMS.txt`,
};
function fill(text, extra, file) {
  return text
    .replace(/\{\{#if (\w+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g, (_, k, a, b = '') => ({ ...vars, ...extra }[k] ? a : b))
    .replace(/\{\{asset ([\w.-]+)\}\}/g, (_, f) => { if (!assets[f]) throw new Error(`${file}: no asset ${f}`); return assets[f]; })
    .replace(/\{\{(\w+)\}\}/g, (_, k) => { const v = { ...vars, ...extra }[k]; if (v === undefined) throw new Error(`${file}: unknown {{${k}}}`); return v; });
}

const layout = fs.readFileSync(path.join(src, 'layout.html'), 'utf8');
const urls = [];
for (const f of fs.readdirSync(path.join(src, 'pages')).filter(f => f.endsWith('.html')).sort()) {
  const [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(fs.readFileSync(path.join(src, 'pages', f), 'utf8'));
  const meta = JSON.parse(head), name = f.slice(0, -5);
  const url = site + (name === 'index' ? '/' : `/${name}`);
  const page = { title: esc(meta.title), description: esc(meta.description), url, canonical: url, gift: '', home: name === 'index' ? '1' : '', noindex: meta.noindex ? '1' : '' };
  page.content = fill(body, page, f);
  fs.writeFileSync(path.join(out, f), fill(layout, page, 'layout.html'));
  if (!meta.noindex) urls.push(url);

  // /gift is the home page with its own link preview; it always shows the present (see season.js).
  if (name === 'index') {
    const gift = { ...page, title: 'A Christmas present for your keyboard', description: 'Open it to see what your number pad can do. Free for Windows and macOS.', url: `${site}/gift`, gift: '1' };
    fs.writeFileSync(path.join(out, 'gift.html'), fill(layout, gift, 'layout.html'));
  }
}

fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);

console.log(`built ${urls.length} pages for ${site}`);
console.log(coffee ? `Buy Me a Coffee: ${coffee}` : 'Buy Me a Coffee: not set yet, the button says "coming soon"');
if (env.VERCEL && site.includes('localhost')) throw new Error('no production address: set SITE_URL');
