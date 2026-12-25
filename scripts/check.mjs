import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST = path.join(process.cwd(), 'dist');
const DATA = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/site.json'), 'utf8'));

let failures = 0;
const fail = (msg) => { console.error(`FAIL: ${msg}`); failures++; };
const pass = (msg) => { console.log(`PASS: ${msg}`); };

const required = ['index.html', 'resume.html', '404.html', 'llms.txt', 'robots.txt', 'sitemap.xml', '_headers', '_redirects', 'og-image.svg'];
for (const f of required) {
  if (!fs.existsSync(path.join(DIST, f))) fail(`Missing dist/${f}`);
}
if (failures === 0) pass('All required dist/ artifacts present');

// Legacy contact purge check across all text outputs
const textFiles = [];
const walk = (dir) => {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(html|txt|xml|css|js|svg|webmanifest)$/.test(ent.name)) textFiles.push(p);
  }
};
walk(DIST);

for (const file of textFiles) {
  const body = fs.readFileSync(file, 'utf8');
  for (const bad of DATA.excludedLegacy) {
    if (body.includes(bad)) fail(`Legacy token "${bad}" leaked in ${path.relative(DIST, file)}`);
  }
}
pass(`Scanned ${textFiles.length} output files — zero legacy tokens leaked`);

// Parity check: /llms.txt contains email, canonical, github, linkedin, and all flagship titles
const llms = fs.readFileSync(path.join(DIST, 'llms.txt'), 'utf8');
for (const needle of [DATA.identity.email, DATA.identity.canonicalUrl, DATA.identity.github, DATA.identity.linkedin]) {
  if (!llms.includes(needle)) fail(`/llms.txt missing ${needle}`);
}
for (const p of DATA.flagshipProjects) {
  if (!llms.includes(p.title)) fail(`/llms.txt missing project "${p.title}"`);
}
pass('/llms.txt factual parity verified against site.json');

// Asset budget check
const assets = fs.readdirSync(path.join(DIST, 'assets'));
const jsFile = assets.find((f) => f.endsWith('.js'));
const cssFile = assets.find((f) => f.endsWith('.css'));
const grainFile = assets.find((f) => f.startsWith('grain.'));

const jsGz = zlib.gzipSync(fs.readFileSync(path.join(DIST, 'assets', jsFile))).length;
const cssGz = zlib.gzipSync(fs.readFileSync(path.join(DIST, 'assets', cssFile))).length;
const grainBytes = fs.statSync(path.join(DIST, 'assets', grainFile)).size;

if (jsGz > 20 * 1024) fail(`JS gzipped ${jsGz} B exceeds 20 KB budget`);
else pass(`JS gzipped budget OK: ${(jsGz / 1024).toFixed(2)} KB (cap: 20 KB)`);

if (cssGz > 16 * 1024) fail(`CSS gzipped ${cssGz} B exceeds 16 KB budget`);
else pass(`CSS gzipped budget OK: ${(cssGz / 1024).toFixed(2)} KB (cap: 16 KB)`);

if (grainBytes > 6 * 1024) fail(`Grain PNG ${grainBytes} B exceeds 6 KB budget`);
else pass(`Grain PNG budget OK: ${(grainBytes / 1024).toFixed(2)} KB`);

// Check index.html SEO/disambiguation tags
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
for (const tag of ['rel="canonical"', 'application/ld+json', 'property="og:title"', 'rel="alternate" type="text/plain"', '<h1>', '<h1 ']) {
  if (tag === '<h1>' && html.includes('<h1 ')) continue;
  if (tag === '<h1 ' && html.includes('<h1>')) continue;
  if (!html.includes(tag)) fail(`index.html missing ${tag}`);
}
pass('Semantic HTML, OG, canonical, JSON-LD, and llms.txt discovery link verified');

if (failures > 0) process.exit(1);
console.log('All checks passed.');
