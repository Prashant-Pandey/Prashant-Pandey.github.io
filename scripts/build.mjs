import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/site.json'), 'utf8'));

// Reset dist/
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });

// Helper: HTML escaping
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

// Helper: content hash
const sha8 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 8);

// Helper: generate tiny deterministic paper-grain PNG (64x64 quantized grayscale, ~2-3 KB)
function generateGrainPng(size = 64) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };

  // Deterministic LCG quantized grain (compresses cleanly into ~2-3 KB)
  let seed = 421996;
  const levels = [0, 64, 128, 192, 255];
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return levels[(seed >>> 24) % levels.length];
  };

  const raw = Buffer.alloc(size * (size + 1));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size + 1);
    raw[rowStart] = 0; // no filter
    for (let x = 0; x < size; x++) {
      raw[rowStart + 1 + x] = rand();
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 0; // grayscale
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

// 1. Static grain PNG
const grainBuf = generateGrainPng(64);
const grainFile = `grain.${sha8(grainBuf)}.png`;
fs.writeFileSync(path.join(DIST, 'assets', grainFile), grainBuf);

// 2. Self-hosted fonts (only emit @font-face if files exist in public/fonts/)
const fontSpecs = [
  { file: 'newsreader-latin.woff2', family: 'Newsreader', weight: '400 600', style: 'normal' },
  { file: 'ibm-plex-sans-latin.woff2', family: 'IBM Plex Sans', weight: '400 600', style: 'normal' },
  { file: 'ibm-plex-mono-latin.woff2', family: 'IBM Plex Mono', weight: '400 500', style: 'normal' }
];
let fontFaceCss = '';
const fontPreloads = [];
for (const spec of fontSpecs) {
  const srcPath = path.join(ROOT, 'public/fonts', spec.file);
  if (fs.existsSync(srcPath)) {
    const outDir = path.join(DIST, 'assets/fonts');
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(srcPath, path.join(outDir, spec.file));
    fontFaceCss += `@font-face{font-family:"${spec.family}";src:url("/assets/fonts/${spec.file}") format("woff2");font-weight:${spec.weight};font-style:${spec.style};font-display:swap;}\n`;
    fontPreloads.push(`<link rel="preload" as="font" type="font/woff2" href="/assets/fonts/${spec.file}" crossorigin />`);
  }
}

// 3. CSS & JS assets (content-hashed for immutable caching)
const rawCss = fontFaceCss + fs.readFileSync(path.join(ROOT, 'src/styles/main.css'), 'utf8')
  .replace('var(--grain-url, none)', `url("/assets/${grainFile}")`);
const cssHash = sha8(Buffer.from(rawCss));
const cssFile = `style.${cssHash}.css`;
fs.writeFileSync(path.join(DIST, 'assets', cssFile), rawCss);

const rawJs = fs.readFileSync(path.join(ROOT, 'src/scripts/app.js'), 'utf8');
const jsHash = sha8(Buffer.from(rawJs));
const jsFile = `app.${jsHash}.js`;
fs.writeFileSync(path.join(DIST, 'assets', jsFile), rawJs);

// 4. Copy favicons & manifest
if (fs.existsSync(path.join(ROOT, 'favicons'))) {
  fs.cpSync(path.join(ROOT, 'favicons'), path.join(DIST, 'favicons'), { recursive: true });
}
if (fs.existsSync(path.join(ROOT, 'site.webmanifest'))) {
  fs.copyFileSync(path.join(ROOT, 'site.webmanifest'), path.join(DIST, 'site.webmanifest'));
}

// 5. Crisp 1200x630 SVG Open Graph card (no external avatar dependency)
const ogSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F6F4EF"/>
  <g stroke="#D4CFC3" stroke-width="1">
    <line x1="64" y1="64" x2="1136" y2="64"/>
    <line x1="64" y1="566" x2="1136" y2="566"/>
    <line x1="64" y1="64" x2="64" y2="566"/>
    <line x1="1136" y1="64" x2="1136" y2="566"/>
    <line x1="780" y1="64" x2="780" y2="566"/>
  </g>
  <rect x="104" y="128" width="10" height="10" fill="#C8431A"/>
  <text x="128" y="138" font-family="ui-monospace, Menlo, monospace" font-size="18" letter-spacing="2" fill="#66625A">PRASHANT PANDEY · AGENTIC AI SOLUTIONS</text>
  <text x="104" y="250" font-family="Georgia, serif" font-size="60" fill="#141413">Architecting reliable</text>
  <text x="104" y="320" font-family="Georgia, serif" font-size="60" fill="#141413">multi-agent systems</text>
  <text x="104" y="390" font-family="Georgia, serif" font-size="60" fill="#141413">that ship to production.</text>
  <text x="104" y="485" font-family="ui-monospace, Menlo, monospace" font-size="20" fill="#3E3C37">prashantpandey.dev</text>
  <text x="104" y="518" font-family="ui-monospace, Menlo, monospace" font-size="17" fill="#66625A">prashantpandey0122@gmail.com</text>
  <g fill="none" stroke="#1E4D7B" stroke-width="2">
    <polygon points="958,190 1068,254 1068,376 958,440 848,376 848,254"/>
    <circle cx="958" cy="315" r="56" stroke="#C8431A"/>
    <line x1="958" y1="190" x2="958" y2="259"/>
    <line x1="958" y1="371" x2="958" y2="440"/>
  </g>
</svg>`;
fs.writeFileSync(path.join(DIST, 'og-image.svg'), ogSvg);

// 6. JSON-LD Person Schema with identity disambiguation
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: DATA.identity.name,
  jobTitle: DATA.identity.role,
  url: DATA.identity.canonicalUrl,
  email: `mailto:${DATA.identity.email}`,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Charlotte',
    addressRegion: 'NC',
    addressCountry: 'US'
  },
  sameAs: DATA.identity.sameAs,
  knowsAbout: [
    'Agentic AI Solutions',
    'Multi-Agent Orchestration',
    'Model Context Protocol (MCP)',
    'AI Guardrails and Code-Enforcement Harnesses',
    'Webpack Module Federation',
    'TypeScript',
    'React',
    'Cloudflare Workers'
  ],
  alumniOf: DATA.education.map((e) => ({
    '@type': 'CollegeOrUniversity',
    name: e.institution
  })),
  description: DATA.identity.disambiguation
};

// Theme bootstrap inline script (zero FOUC)
const themeInitScript = `<script>(function(){try{var t=localStorage.getItem('pp-theme');if(t==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();</script>`;

// Crosshair ticks helper
const ticksHtml = `<span class="tick tick-tl" aria-hidden="true"></span><span class="tick tick-tr" aria-hidden="true"></span><span class="tick tick-bl" aria-hidden="true"></span><span class="tick tick-br" aria-hidden="true"></span>`;

// Render interactive showcase markup per flagship project
function renderShowcase(project) {
  if (project.showcaseType === 'tracer') {
    const names = ['Planner', 'Scheduler', 'Workers', 'Reviewer', 'Aggregator'];
    return `
      <div class="project-interactive" id="showcase-tracer">
        <div class="showcase-bar">
          <span class="showcase-label">Interactive · Request &amp; Contract Tracer</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" data-trace-run>Simulate Run</button>
            <button type="button" class="btn btn-secondary btn-sm" data-trace-conflict aria-pressed="false">Inject Conflict</button>
          </div>
        </div>
        <div class="tracer-lanes" role="group" aria-label="Pipeline stages">
          ${names.map((n, i) => `
            <button type="button" class="tracer-step${i === 0 ? ' is-active' : ''}" data-trace-step="${i}" aria-pressed="${i === 0}">
              <span class="tracer-step-num">0${i + 1}</span>
              <span class="tracer-step-name">${n}</span>
            </button>
          `).join('')}
        </div>
        <div class="tracer-status-row">
          <span>Typed output contract</span>
          <span class="status-pill is-ok" data-trace-status>DAG Planned · 3 Tasks</span>
        </div>
        <pre class="tracer-contract" data-trace-json aria-live="polite"></pre>
      </div>`;
  }

  if (project.showcaseType === 'statemachine') {
    return `
      <div class="project-interactive" id="showcase-harness">
        <div class="showcase-bar">
          <span class="showcase-label">Interactive · Three-Tier Gate Explorer</span>
          <div class="scenario-tabs" role="group" aria-label="Sample diff scenarios">
            <button type="button" class="scenario-btn" data-scenario="clean" aria-pressed="true">Clean Pattern</button>
            <button type="button" class="scenario-btn" data-scenario="drift" aria-pressed="false">Pattern Drift</button>
            <button type="button" class="scenario-btn" data-scenario="escalate" aria-pressed="false">Attempt Cap Hit</button>
          </div>
        </div>
        <div class="gates-grid">
          <div class="gate-card is-pass" data-gate-idx="0">
            <span class="gate-title">01 · Lint Floor</span>
            <span class="gate-verdict">PASS</span>
            <p class="gate-detail"></p>
          </div>
          <div class="gate-card is-pass" data-gate-idx="1">
            <span class="gate-title">02 · Judge-Agent</span>
            <span class="gate-verdict">PASS</span>
            <p class="gate-detail"></p>
          </div>
          <div class="gate-card is-skipped" data-gate-idx="2">
            <span class="gate-title">03 · Senior-Dev Gate</span>
            <span class="gate-verdict">SKIPPED</span>
            <p class="gate-detail"></p>
          </div>
        </div>
        <div class="tracer-status-row">
          <span class="mono" data-harness-summary aria-live="polite">All gates passed</span>
        </div>
      </div>`;
  }

  return `
    <div class="project-interactive" id="showcase-scrubber">
      <div class="showcase-bar">
        <span class="showcase-label">Interactive · Architecture Comparison</span>
        <span class="mono" style="font-size:0.7rem;color:var(--ink-meta);">Split: <strong data-scrubber-pct>50%</strong></span>
      </div>
      <div class="scrubber-stage">
        <div class="scrubber-pane" aria-hidden="true">
          <div>
            <p class="scrub-col-title">Before · Monolith Release</p>
            <div class="scrub-block is-mono">Coupled Single Bundle</div>
            <div class="scrub-block is-mono">Full-App CI Deploy Gate</div>
            <div class="scrub-block is-mono">Shared Release Bottleneck</div>
          </div>
          <div>
            <p class="scrub-col-title">Impact</p>
            <div class="scrub-block">Slower team cadence</div>
            <div class="scrub-block">Larger initial payload</div>
          </div>
        </div>
        <div class="scrubber-pane scrubber-pane-after" data-scrubber-after>
          <div>
            <p class="scrub-col-title">After · Module Federation</p>
            <div class="scrub-block is-mfe">Remote A · Independent Deploy</div>
            <div class="scrub-block is-mfe">Remote B · Lazy Loaded</div>
            <div class="scrub-block is-mfe">Metadata-Driven UI APIs</div>
          </div>
          <div>
            <p class="scrub-col-title">Reported Outcomes</p>
            <div class="scrub-block is-mfe">~80% faster deploys</div>
            <div class="scrub-block is-mfe">25% bundle size cut · 70% server-driven</div>
          </div>
        </div>
      </div>
      <label class="scrubber-control">
        <span>After</span>
        <input type="range" class="scrubber-range" min="0" max="100" value="50" data-scrubber-range aria-label="Compare monolith before and Module Federation after architecture" />
        <span>Before</span>
      </label>
    </div>`;
}

// 7. Build dist/index.html
const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(DATA.identity.metaTitle)}</title>
  <meta name="description" content="${esc(DATA.identity.metaDescription)}" />
  <meta name="author" content="${esc(DATA.identity.name)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="${esc(DATA.identity.canonicalUrl)}" />
  <link rel="alternate" type="text/plain" title="LLM-readable dossier" href="/llms.txt" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${esc(DATA.identity.name)}" />
  <meta property="og:title" content="${esc(DATA.identity.metaTitle)}" />
  <meta property="og:description" content="${esc(DATA.identity.metaDescription)}" />
  <meta property="og:url" content="${esc(DATA.identity.canonicalUrl)}" />
  <meta property="og:image" content="${esc(DATA.identity.canonicalUrl)}og-image.svg" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(DATA.identity.metaTitle)}" />
  <meta name="twitter:description" content="${esc(DATA.identity.metaDescription)}" />
  <meta name="twitter:image" content="${esc(DATA.identity.canonicalUrl)}og-image.svg" />

  <meta name="theme-color" content="#F6F4EF" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#11151B" media="(prefers-color-scheme: dark)" />
  <link rel="apple-touch-icon" sizes="180x180" href="/favicons/apple-touch-icon.png" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicons/favicon-32x32.png" />
  <link rel="icon" type="image/png" sizes="16x16" href="/favicons/favicon-16x16.png" />
  <link rel="manifest" href="/site.webmanifest" />

  ${fontPreloads.join('\n  ')}
  ${themeInitScript}
  <link rel="stylesheet" href="/assets/${cssFile}" />
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <header class="site-header">
    <div class="page-shell header-inner">
      <a class="brand-mark" href="/">
        <span class="brand-glyph" aria-hidden="true">PP</span>
        <span>${esc(DATA.identity.name)}</span>
      </a>
      <nav class="site-nav" aria-label="Primary navigation">
        <a class="nav-link" href="#work">Systems</a>
        <a class="nav-link" href="#capabilities">Stack</a>
        <a class="nav-link" href="#experience">Background</a>
        <a class="nav-link" href="/resume.html">Resume</a>
        <a class="nav-link" href="#contact">Contact</a>
        <button type="button" class="theme-btn" data-theme-toggle aria-pressed="false" aria-label="Switch to Night Blueprint theme">
          <span class="theme-swatch" aria-hidden="true"></span>
          <span data-theme-label>Drafting</span>
        </button>
      </nav>
    </div>
  </header>

  <main id="main-content">
    <!-- HERO -->
    <section class="hero" aria-labelledby="hero-title">
      <div class="page-shell hero-grid">
        <div class="hero-copy">
          <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${esc(DATA.identity.eyebrow)}</p>
          <h1 id="hero-title" class="hero-headline">${esc(DATA.identity.headline)}</h1>
          <p class="hero-subhead">${esc(DATA.identity.subhead)}</p>
          <div class="proof-bar" aria-label="Core engineering focus">
            ${DATA.proofBar.map((item) => `<span class="proof-bar-item">${esc(item)}</span>`).join('')}
          </div>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#work">View Flagship Systems</a>
            <button type="button" class="btn btn-secondary" data-copy-email="${esc(DATA.identity.email)}">Copy Email</button>
            <a class="btn btn-quiet" href="/resume.html">Print Resume</a>
          </div>
          <p class="hero-meta-line">
            Direct: <a href="mailto:${esc(DATA.identity.email)}">${esc(DATA.identity.email)}</a> ·
            <a href="${esc(DATA.identity.github)}" rel="me noopener">GitHub</a> ·
            <a href="${esc(DATA.identity.linkedin)}" rel="me noopener">LinkedIn</a> ·
            <a href="/llms.txt">llms.txt</a>
          </p>
        </div>

        <div class="hero-stage-wrap">
          <figure class="morph-plate crosshair-box" id="morph-stage" style="margin:0;">
            ${ticksHtml}
            <div class="plate-header">
              <span class="plate-state-label" data-morph-label>01 · PLAN</span>
              <div class="plate-controls">
                <button type="button" class="plate-toggle" data-morph-pause aria-pressed="false">Pause</button>
              </div>
            </div>
            <div class="morph-progress" aria-hidden="true"><div class="morph-progress-fill" data-morph-progress></div></div>
            <div class="morph-viewport">
              <svg class="morph-svg" viewBox="0 0 400 360" role="img" aria-label="Interactive diagram morphing across Plan, Dispatch, Verify, and Deliver multi-agent orchestration states">
                <path data-morph-outer fill="var(--cobalt-soft)" stroke="var(--cobalt)" stroke-width="1.5"/>
                <path data-morph-inner fill="none" stroke="var(--signal)" stroke-width="1.5" stroke-dasharray="5 4"/>
              </svg>
              <div class="morph-layer-pins" data-morph-pins aria-hidden="true"></div>
            </div>
            <div class="plate-tabs" role="tablist" aria-label="Orchestration states">
              <button type="button" role="tab" class="plate-tab" data-morph-tab="0" aria-selected="true">01 Plan</button>
              <button type="button" role="tab" class="plate-tab" data-morph-tab="1" aria-selected="false">02 Dispatch</button>
              <button type="button" role="tab" class="plate-tab" data-morph-tab="2" aria-selected="false">03 Verify</button>
              <button type="button" role="tab" class="plate-tab" data-morph-tab="3" aria-selected="false">04 Deliver</button>
            </div>
            <figcaption class="plate-telemetry">
              <div class="telemetry-cell">Contract<strong data-tel="contract">goal -&gt; DAG{tasks}</strong></div>
              <div class="telemetry-cell">Execution<strong data-tel="concurrency">1x Planner</strong></div>
              <div class="telemetry-cell">Control<strong data-tel="gate">Schema Lock</strong></div>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- FLAGSHIP SYSTEMS -->
    <section class="section" id="work" aria-labelledby="work-title">
      <div class="page-shell">
        <div class="section-header">
          <div class="section-title-group">
            <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>01 · Flagship Architecture</p>
            <h2 id="work-title" class="section-title">Production agentic systems &amp; platform foundations</h2>
          </div>
          <p class="section-aside">Each case pairs an interactive architectural model with the real constraints, failure modes mitigated, and concrete outcomes.</p>
        </div>

        <div class="projects-stack">
          ${DATA.flagshipProjects.map((p) => `
            <article class="project-card crosshair-box" id="${esc(p.id)}">
              ${ticksHtml}
              <div class="project-top">
                <div class="project-info">
                  <div class="project-index-row">
                    <span class="project-index">${esc(p.index)}</span>
                    <span>${esc(p.category)}</span>
                  </div>
                  <h3 class="project-title">${esc(p.title)}</h3>
                  <p class="project-summary">${esc(p.summary)}</p>
                  <ul class="project-arch">
                    ${p.architecture.map((line) => `<li>${esc(line)}</li>`).join('')}
                  </ul>
                  <div class="tag-row">
                    ${p.stack.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
                  </div>
                </div>
                ${renderShowcase(p)}
              </div>
              <div class="proof-strip" aria-label="Engineering proof">
                <div class="proof-cell">
                  <span class="proof-cell-label">Constraint / Trade-off</span>
                  <p>${esc(p.proof.constraint)}</p>
                </div>
                <div class="proof-cell">
                  <span class="proof-cell-label">Failure Mode Mitigated</span>
                  <p>${esc(p.proof.failureMode)}</p>
                </div>
                <div class="proof-cell">
                  <span class="proof-cell-label">Outcome</span>
                  <p>${esc(p.proof.outcome)}</p>
                </div>
              </div>
            </article>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- CAPABILITIES -->
    <section class="section" id="capabilities" aria-labelledby="cap-title">
      <div class="page-shell">
        <div class="section-header">
          <div class="section-title-group">
            <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>02 · Technical Stack</p>
            <h2 id="cap-title" class="section-title">Systems toolkit across AI orchestration &amp; web platforms</h2>
          </div>
        </div>
        <div class="two-col-grid">
          ${DATA.capabilities.map((c) => `
            <div class="cap-card crosshair-box">
              ${ticksHtml}
              <div class="cap-header">
                <h3 class="cap-title">${esc(c.group)}</h3>
                <span class="mono" style="font-size:0.72rem;color:var(--signal-text);">${esc(c.code)}</span>
              </div>
              <ul class="cap-list">
                ${c.items.map((item) => `<li>${esc(item)}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- EXPERIENCE & CREDENTIALS -->
    <section class="section" id="experience" aria-labelledby="exp-title">
      <div class="page-shell">
        <div class="section-header">
          <div class="section-title-group">
            <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>03 · Background</p>
            <h2 id="exp-title" class="section-title">Delivery track record &amp; verified credentials</h2>
          </div>
        </div>
        <div class="two-col-grid">
          <div class="exp-col">
            ${DATA.experience.map((e) => `
              <article class="ledger-card crosshair-box">
                ${ticksHtml}
                <div class="ledger-head">
                  <h3 class="ledger-role">${esc(e.role)}</h3>
                  <span class="ledger-period">${esc(e.period)}</span>
                </div>
                <p class="ledger-org">${esc(e.company)} · ${esc(e.location)}</p>
                <ul class="ledger-bullets">
                  ${e.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}
                </ul>
              </article>
            `).join('')}
          </div>
          <div class="edu-col">
            <div class="ledger-card crosshair-box">
              ${ticksHtml}
              <div class="ledger-head">
                <h3 class="ledger-role">Credentials</h3>
                <span class="ledger-period">Earned</span>
              </div>
              <ul class="ledger-bullets">
                ${DATA.credentials.map((cr) => `<li><strong>${esc(cr.name)}</strong> — ${esc(cr.issuer)}</li>`).join('')}
              </ul>
            </div>
            <div class="ledger-card crosshair-box">
              ${ticksHtml}
              <div class="ledger-head">
                <h3 class="ledger-role">Education</h3>
                <span class="ledger-period">Degrees</span>
              </div>
              <ul class="ledger-bullets">
                ${DATA.education.map((ed) => `<li><strong>${esc(ed.degree)}</strong> — ${esc(ed.institution)} (${esc(ed.period)})</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CONTACT -->
    <section class="contact-section" id="contact" aria-labelledby="contact-title">
      <div class="page-shell">
        <div class="contact-panel crosshair-box">
          ${ticksHtml}
          <div class="contact-copy">
            <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>04 · Contact</p>
            <h2 id="contact-title">Building reliable agentic workflows? Let&apos;s talk systems.</h2>
            <p>Available for technical leadership conversations, architecture reviews, and production Agentic AI engineering engagements.</p>
          </div>
          <div class="contact-actions">
            <div class="contact-email-box">
              <a class="email-display" href="mailto:${esc(DATA.identity.email)}">${esc(DATA.identity.email)}</a>
              <button type="button" class="btn btn-primary" data-copy-email="${esc(DATA.identity.email)}">Copy Email</button>
            </div>
            <p class="hero-meta-line">
              <a href="${esc(DATA.identity.github)}" rel="me noopener">GitHub</a> ·
              <a href="${esc(DATA.identity.linkedin)}" rel="me noopener">LinkedIn</a> ·
              <a href="/resume.html">Print-Friendly Resume</a>
            </p>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="page-shell footer-inner">
      <span>© ${new Date().getFullYear()} ${esc(DATA.identity.name)} · ${esc(DATA.identity.location)}</span>
      <div class="footer-links">
        <a href="/llms.txt">Machine Dossier (/llms.txt)</a>
        <a href="/resume.html">Resume</a>
        <a href="${esc(DATA.identity.github)}" rel="me noopener">GitHub</a>
        <a href="${esc(DATA.identity.linkedin)}" rel="me noopener">LinkedIn</a>
        <a href="/sitemap.xml">Sitemap</a>
      </div>
    </div>
  </footer>

  <div id="sr-announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>
  <script type="module" src="/assets/${jsFile}"></script>
</body>
</html>
`;
fs.writeFileSync(path.join(DIST, 'index.html'), indexHtml);

// 8. Print-friendly HTML Resume (/resume.html) from the same source of truth
const resumeHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Resume — ${esc(DATA.identity.name)}</title>
  <meta name="description" content="Print-friendly resume for ${esc(DATA.identity.name)} — ${esc(DATA.identity.role)}." />
  <link rel="canonical" href="${esc(DATA.identity.canonicalUrl)}resume.html" />
  <link rel="alternate" type="text/plain" href="/llms.txt" />
  ${themeInitScript}
  <link rel="stylesheet" href="/assets/${cssFile}" />
</head>
<body class="resume-body">
  <div class="resume-toolbar">
    <a class="btn btn-secondary btn-sm" href="/">← Back to Portfolio</a>
    <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">Print / Save PDF</button>
  </div>
  <main class="resume-sheet">
    <header style="border-bottom:1px solid var(--rule);padding-bottom:16px;margin-bottom:20px;">
      <h1 style="font-family:var(--font-serif);margin:0 0 6px;font-size:2rem;font-weight:500;">${esc(DATA.identity.name)}</h1>
      <p style="margin:0 0 8px;color:var(--signal-text);font-family:var(--font-mono);font-size:0.8rem;">${esc(DATA.identity.role)}</p>
      <p class="mono" style="margin:0;font-size:0.75rem;color:var(--ink-meta);">
        ${esc(DATA.identity.location)} · ${esc(DATA.identity.email)} · ${esc(DATA.identity.canonicalUrl)} · github.com/Prashant-Pandey · linkedin.com/in/prashantpandey22
      </p>
    </header>

    <section style="margin-bottom:20px;">
      <h2 class="eyebrow" style="margin-bottom:10px;">Flagship Systems</h2>
      ${DATA.flagshipProjects.map((p) => `
        <div style="margin-bottom:12px;">
          <strong>${esc(p.title)}</strong>
          <p style="margin:4px 0 0;font-size:0.9rem;color:var(--ink-secondary);">${esc(p.summary)} ${esc(p.proof.outcome)}</p>
        </div>
      `).join('')}
    </section>

    <section style="margin-bottom:20px;">
      <h2 class="eyebrow" style="margin-bottom:10px;">Experience</h2>
      ${DATA.experience.map((e) => `
        <div style="margin-bottom:14px;">
          <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
            <strong>${esc(e.role)} — ${esc(e.company)}</strong>
            <span class="mono" style="font-size:0.75rem;color:var(--ink-meta);">${esc(e.period)}</span>
          </div>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:0.9rem;color:var(--ink-secondary);">
            ${e.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
    </section>

    <section style="margin-bottom:20px;">
      <h2 class="eyebrow" style="margin-bottom:10px;">Capabilities</h2>
      ${DATA.capabilities.map((c) => `
        <p style="margin:0 0 6px;font-size:0.9rem;color:var(--ink-secondary);"><strong>${esc(c.group)}:</strong> ${esc(c.items.join(', '))}</p>
      `).join('')}
    </section>

    <section>
      <h2 class="eyebrow" style="margin-bottom:10px;">Education &amp; Credentials</h2>
      <ul style="margin:0;padding-left:18px;font-size:0.9rem;color:var(--ink-secondary);">
        ${DATA.education.map((ed) => `<li><strong>${esc(ed.degree)}</strong>, ${esc(ed.institution)} (${esc(ed.period)})</li>`).join('')}
        ${DATA.credentials.map((cr) => `<li><strong>${esc(cr.name)}</strong>, ${esc(cr.issuer)}</li>`).join('')}
      </ul>
    </section>
  </main>
</body>
</html>
`;
fs.writeFileSync(path.join(DIST, 'resume.html'), resumeHtml);

// 9. Simple 404.html
fs.writeFileSync(path.join(DIST, '404.html'), `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>404 — ${esc(DATA.identity.name)}</title>
  <meta name="robots" content="noindex" />
  ${themeInitScript}
  <link rel="stylesheet" href="/assets/${cssFile}" />
</head>
<body>
  <main class="page-shell" style="padding-block:96px;">
    <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>404 · Not Found</p>
    <h1 style="font-family:var(--font-serif);font-size:2.4rem;margin:12px 0;">This page does not exist.</h1>
    <p style="color:var(--ink-secondary);margin-bottom:24px;">Return to the portfolio or inspect the machine-readable dossier.</p>
    <div class="hero-actions">
      <a class="btn btn-primary" href="/">Return Home</a>
      <a class="btn btn-secondary" href="/llms.txt">View /llms.txt</a>
    </div>
  </main>
</body>
</html>
`);

// 10. Generate /llms.txt from Single Source of Truth (neutral factual parity)
const llmsTxt = `# ${DATA.identity.name}

> ${DATA.identity.role} — ${DATA.identity.location}
> Last updated: ${DATA.lastUpdated}

## Identity Disambiguation
${DATA.identity.disambiguation}

## Primary Links & Exclusive Contact
- Canonical Website: ${DATA.identity.canonicalUrl}
- Print-Friendly Resume: ${DATA.identity.canonicalUrl}resume.html
- GitHub: ${DATA.identity.github}
- LinkedIn: ${DATA.identity.linkedin}
- Email (exclusive public contact): ${DATA.identity.email}

## Focus Summary
${DATA.identity.subhead}

## Flagship Systems & Engineering Trade-offs
${DATA.flagshipProjects.map((p) => `### ${p.index}. ${p.title}
Category: ${p.category}
Summary: ${p.summary}
Architecture:
${p.architecture.map((a) => `- ${a}`).join('\n')}
Constraint / Trade-off: ${p.proof.constraint}
Failure Mode Mitigated: ${p.proof.failureMode}
Outcome: ${p.proof.outcome}
Stack: ${p.stack.join(', ')}`).join('\n\n')}

## Technical Capabilities
${DATA.capabilities.map((c) => `### ${c.group}
${c.items.map((i) => `- ${i}`).join('\n')}`).join('\n\n')}

## Experience
${DATA.experience.map((e) => `### ${e.role} — ${e.company} (${e.location}, ${e.period})
${e.highlights.map((h) => `- ${h}`).join('\n')}`).join('\n\n')}

## Education
${DATA.education.map((ed) => `- ${ed.degree}, ${ed.institution} (${ed.period})`).join('\n')}

## Earned Credentials
${DATA.credentials.map((cr) => `- ${cr.name} — ${cr.issuer}`).join('\n')}
`;
fs.writeFileSync(path.join(DIST, 'llms.txt'), llmsTxt);

// 11. robots.txt (crawl permissions + Sitemap only)
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *
Allow: /

Sitemap: ${DATA.identity.canonicalUrl}sitemap.xml
`);

// 12. sitemap.xml
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${DATA.identity.canonicalUrl}</loc>
    <lastmod>${DATA.lastUpdated}</lastmod>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${DATA.identity.canonicalUrl}resume.html</loc>
    <lastmod>${DATA.lastUpdated}</lastmod>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${DATA.identity.canonicalUrl}llms.txt</loc>
    <lastmod>${DATA.lastUpdated}</lastmod>
    <priority>0.7</priority>
  </url>
</urlset>
`);

// 13. Cloudflare Workers static-assets _headers
fs.writeFileSync(path.join(DIST, '_headers'), `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/llms.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/robots.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=3600

/og-image.svg
  Content-Type: image/svg+xml; charset=utf-8
  Cache-Control: public, max-age=86400
`);

// 14. Cloudflare _redirects (clean apex & legacy path safety)
fs.writeFileSync(path.join(DIST, '_redirects'), `/index.html / 301
/resume/Prashant-Pandey-Resume.pdf /resume.html 301
`);

// Summary report
const cssGz = zlib.gzipSync(rawCss).length;
const jsGz = zlib.gzipSync(rawJs).length;
const htmlGz = zlib.gzipSync(indexHtml).length;
console.log(`Build complete -> dist/`);
console.log(`  HTML: ${(indexHtml.length / 1024).toFixed(1)} KB (${(htmlGz / 1024).toFixed(1)} KB gz)`);
console.log(`  CSS : ${(rawCss.length / 1024).toFixed(1)} KB (${(cssGz / 1024).toFixed(1)} KB gz) -> /assets/${cssFile}`);
console.log(`  JS  : ${(rawJs.length / 1024).toFixed(1)} KB (${(jsGz / 1024).toFixed(1)} KB gz) -> /assets/${jsFile}`);
console.log(`  Grain PNG: ${(grainBuf.length / 1024).toFixed(1)} KB -> /assets/${grainFile}`);
console.log(`  Fonts self-hosted: ${fontPreloads.length}/${fontSpecs.length} (drop .woff2 into public/fonts/ to enable)`);
