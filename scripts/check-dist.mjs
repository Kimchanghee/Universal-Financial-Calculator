// Fails the build when a published page or bundle points at a file that is not in dist/.
// (2026-12-22: finoracalc.tech was republished without assets/App-*.js and locales/, so every page showed "Something went wrong".)
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] || 'dist');
const files = fs.readdirSync(dist, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => fs.statSync(path.join(dist, f)).isFile());
const has = u => {
  const p = decodeURI(u.split(/[?#]/)[0]).replace(/^\//, '');
  return [p, p + '.html', path.posix.join(p, 'index.html')].some(c => files.includes(c));
};
const missing = new Set();
let refs = 0;
const need = (from, url) => { refs += 1; if (!has(url)) missing.add(`${from} -> ${url}`); };

for (const f of files) {
  if (f.endsWith('.html')) {
    const s = fs.readFileSync(path.join(dist, f), 'utf8');
    for (const m of s.matchAll(/(?:src|href)="(\/(?!\/)[^"]*)"/g)) need(f, m[1]);
    for (const m of s.matchAll(/content="https:\/\/finoracalc\.tech(\/[^"]*\.(?:png|svg|jpg|webp))"/g)) need(f, m[1]);
  } else if (/^assets\/.*\.js$/.test(f)) {
    const s = fs.readFileSync(path.join(dist, f), 'utf8');
    for (const m of s.matchAll(/(?:import\(|from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g)) need(f, '/assets/' + m[1]);
    if (s.includes('/locales/')) need(f, '/locales/en.json');
  }
}
// Files that no page links to but that search engines request (IndexNow key, Search Console token, crawl files).
for (const f of fs.readdirSync(process.env.PUBLIC_DIR || path.join(dist, '..', 'public')).filter(f => /\.(txt|html)$/.test(f) && f !== 'discover.html')) need('public/', '/' + f);
need('crawl files', '/sitemap.xml'); need('crawl files', '/404.html');
for (const m of fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/finoracalc\.tech([^<]*)<\/loc>/g)) need('sitemap.xml', m[1]);
if (missing.size) { console.error('missing files:\n' + [...missing].join('\n')); process.exit(1); }
console.log(`check-dist: ${files.length} files, ${refs} references, 0 missing`);
