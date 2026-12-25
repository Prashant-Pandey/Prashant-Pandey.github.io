/* ==========================================================================
   Prashant Pandey — Agentic AI Portfolio Client Runtime (Zero Dependencies)
   - Equal-segment SVG morphing topology hero (GPU-friendly, pause/reduced-motion)
   - Multi-Agent Orchestration Tracer
   - Three-Tier AI Code-Enforcement Harness State Machine
   - Module Federation Before/After Scrubber
   - Theme polarity toggle + one-click email copy
   ========================================================================== */

(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const lowCore = typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2;

  /* ------------------------------------------------------------------------
     1. Theme Polarity Toggle (Drafting Light <-> Night Blueprint)
     ------------------------------------------------------------------------ */
  const themeBtn = document.querySelector('[data-theme-toggle]');
  const root = document.documentElement;

  const updateThemeLabel = () => {
    if (!themeBtn) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    const label = themeBtn.querySelector('[data-theme-label]');
    if (label) label.textContent = isDark ? 'Blueprint' : 'Drafting';
    themeBtn.setAttribute('aria-pressed', String(isDark));
    themeBtn.setAttribute('aria-label', isDark ? 'Switch to Drafting Light theme' : 'Switch to Night Blueprint theme');
  };

  if (themeBtn) {
    updateThemeLabel();
    themeBtn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try {
        localStorage.setItem('pp-theme', next);
      } catch (_) {}
      updateThemeLabel();
    });
  }

  /* ------------------------------------------------------------------------
     2. One-Click Email Copy with Morphing Feedback
     ------------------------------------------------------------------------ */
  const liveRegion = document.getElementById('sr-announcer');
  const announce = (msg) => {
    if (!liveRegion) return;
    liveRegion.textContent = '';
    requestAnimationFrame(() => { liveRegion.textContent = msg; });
  };

  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    const email = btn.getAttribute('data-copy-email') || '';
    const original = btn.innerHTML;
    let timer = null;

    btn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
        } else {
          const ta = document.createElement('textarea');
          ta.value = email;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
        btn.classList.add('is-copied');
        btn.textContent = '✓ Copied';
        announce(`Copied ${email} to clipboard.`);
        clearTimeout(timer);
        timer = setTimeout(() => {
          btn.classList.remove('is-copied');
          btn.innerHTML = original;
        }, 2200);
      } catch (_) {
        announce(`Email address is ${email}.`);
      }
    });
  });

  /* ------------------------------------------------------------------------
     3. Equal-Segment SVG Morphing Hero Topology
     All 4 states share EXACT topology:
       - outer: 1 move + 8 cubic Bezier segments (48 coords + M x,y = 50 numbers)
       - inner: 4 cubic segments (24 coords + M x,y = 26 numbers)
       - nodes: 5 construction pins positioned in viewBox (0..400, 0..360)
     ------------------------------------------------------------------------ */
  const STATES = [
    {
      id: 'plan',
      label: '01 · PLAN',
      contract: 'goal -> DAG{tasks}',
      concurrency: '1x Planner',
      gate: 'Schema Lock',
      // Tight diamond/octagonal root blueprint
      outer: [
        200, 48,
        245, 48, 290, 82, 304, 128,
        318, 174, 304, 224, 268, 264,
        238, 296, 214, 312, 200, 312,
        186, 312, 162, 296, 132, 264,
        96, 224, 82, 174, 96, 128,
        110, 82, 155, 48, 200, 48,
        200, 48, 200, 48, 200, 48,
        200, 48, 200, 48, 200, 48
      ],
      inner: [
        200, 88,
        200, 118, 200, 146, 200, 176,
        200, 208, 142, 220, 122, 246,
        142, 216, 258, 216, 278, 246,
        258, 220, 200, 208, 200, 282
      ],
      pins: [
        { x: 200, y: 64, label: 'GOAL', tone: 'signal' },
        { x: 200, y: 174, label: 'PLANNER', tone: 'cobalt' },
        { x: 112, y: 244, label: 'TASK A', tone: '' },
        { x: 288, y: 244, label: 'TASK B', tone: '' },
        { x: 200, y: 300, label: 'SPEC', tone: '' }
      ]
    },
    {
      id: 'dispatch',
      label: '02 · DISPATCH',
      contract: 'scheduler -> N workers',
      concurrency: '4x Parallel',
      gate: 'Isolated Scope',
      // Wide symmetric fan-out envelope
      outer: [
        200, 44,
        262, 44, 338, 86, 356, 138,
        366, 168, 366, 210, 350, 248,
        330, 294, 266, 314, 200, 314,
        134, 314, 70, 294, 50, 248,
        34, 210, 34, 168, 44, 138,
        62, 86, 138, 44, 200, 44,
        200, 44, 200, 44, 200, 44,
        200, 44, 200, 44, 200, 44
      ],
      inner: [
        200, 74,
        120, 108, 88, 146, 78, 198,
        108, 154, 162, 136, 162, 224,
        198, 136, 238, 136, 238, 224,
        278, 136, 312, 154, 322, 198
      ],
      pins: [
        { x: 200, y: 60, label: 'SCHEDULER', tone: 'cobalt' },
        { x: 76, y: 202, label: 'W1', tone: 'signal' },
        { x: 158, y: 226, label: 'W2', tone: 'signal' },
        { x: 242, y: 226, label: 'W3', tone: 'signal' },
        { x: 324, y: 202, label: 'W4', tone: 'signal' }
      ]
    },
    {
      id: 'verify',
      label: '03 · VERIFY',
      contract: 'judge -> exit-2 / pass',
      concurrency: 'Bounded Loop',
      gate: 'Attempt Cap',
      // Crisp hexagonal guardrail chamber
      outer: [
        200, 42,
        258, 72, 312, 104, 328, 128,
        328, 174, 328, 212, 314, 240,
        276, 276, 236, 304, 200, 318,
        164, 304, 124, 276, 86, 240,
        72, 212, 72, 174, 72, 128,
        88, 104, 142, 72, 200, 42,
        200, 42, 200, 42, 200, 42,
        200, 42, 200, 42, 200, 42
      ],
      inner: [
        200, 96,
        262, 96, 286, 138, 286, 180,
        286, 222, 250, 260, 200, 260,
        150, 260, 114, 222, 114, 180,
        114, 138, 138, 96, 200, 96
      ],
      pins: [
        { x: 200, y: 80, label: 'LINT FLOOR', tone: '' },
        { x: 200, y: 180, label: 'JUDGE', tone: 'signal' },
        { x: 96, y: 180, label: 'EXIT-2', tone: 'signal' },
        { x: 304, y: 180, label: 'EXEMPLAR', tone: 'cobalt' },
        { x: 200, y: 276, label: 'CAP: 3', tone: 'cobalt' }
      ]
    },
    {
      id: 'deliver',
      label: '04 · DELIVER',
      contract: 'merge -> verified artifact',
      concurrency: 'Conflict-Free',
      gate: 'Approved',
      // Precision architectural square plate
      outer: [
        200, 56,
        252, 56, 314, 56, 326, 76,
        326, 126, 326, 224, 326, 276,
        314, 304, 252, 304, 200, 304,
        148, 304, 86, 304, 74, 276,
        74, 224, 74, 126, 74, 76,
        86, 56, 148, 56, 200, 56,
        200, 56, 200, 56, 200, 56,
        200, 56, 200, 56, 200, 56
      ],
      inner: [
        116, 112,
        172, 112, 228, 112, 284, 112,
        284, 152, 284, 202, 284, 248,
        228, 248, 172, 248, 116, 248,
        116, 202, 116, 152, 116, 112
      ],
      pins: [
        { x: 132, y: 122, label: 'CONTRACTS', tone: 'cobalt' },
        { x: 268, y: 122, label: 'DIFF OK', tone: 'cobalt' },
        { x: 200, y: 180, label: 'MERGED', tone: 'signal' },
        { x: 132, y: 244, label: 'TRACE', tone: '' },
        { x: 268, y: 244, label: 'SHIP', tone: 'signal' }
      ]
    }
  ];

  const coordsToPath = (arr, closed = false) => {
    let d = `M ${arr[0].toFixed(1)} ${arr[1].toFixed(1)}`;
    for (let i = 2; i < arr.length; i += 6) {
      d += ` C ${arr[i].toFixed(1)} ${arr[i + 1].toFixed(1)}, ${arr[i + 2].toFixed(1)} ${arr[i + 3].toFixed(1)}, ${arr[i + 4].toFixed(1)} ${arr[i + 5].toFixed(1)}`;
    }
    return closed ? `${d} Z` : d;
  };

  const easeOutTech = (t) => 1 - Math.pow(1 - t, 3);

  const stage = document.getElementById('morph-stage');
  if (stage) {
    const outerPath = stage.querySelector('[data-morph-outer]');
    const innerPath = stage.querySelector('[data-morph-inner]');
    const pinsWrap = stage.querySelector('[data-morph-pins]');
    const stateLabel = stage.querySelector('[data-morph-label]');
    const progressFill = stage.querySelector('[data-morph-progress]');
    const pauseBtn = stage.querySelector('[data-morph-pause]');
    const tabs = Array.from(stage.querySelectorAll('[data-morph-tab]'));
    const telContract = stage.querySelector('[data-tel="contract"]');
    const telConc = stage.querySelector('[data-tel="concurrency"]');
    const telGate = stage.querySelector('[data-tel="gate"]');
    const heroSvg = stage.querySelector('.morph-svg');

    let currentIndex = 0;
    let currentOuter = STATES[0].outer.slice();
    let currentInner = STATES[0].inner.slice();
    let currentPins = STATES[0].pins.map((p) => ({ x: p.x, y: p.y }));

    let isPaused = prefersReduced || lowCore;
    let isVisible = true;
    let isHovered = false;
    let morphRaf = null;
    let cycleStart = performance.now();
    let cycleRaf = null;
    const CYCLE_MS = 3800;
    const MORPH_MS = 820;

    // Build reusable pin DOM elements once
    const pinEls = STATES[0].pins.map((p) => {
      const el = document.createElement('span');
      el.className = 'pin-node';
      el.innerHTML = `<span class="pin-dot" aria-hidden="true"></span><span class="pin-text"></span>`;
      pinsWrap.appendChild(el);
      return el;
    });

    const applyPinStyles = (state) => {
      state.pins.forEach((p, idx) => {
        const el = pinEls[idx];
        el.className = 'pin-node' + (p.tone ? ` is-${p.tone}` : '');
        const txt = el.querySelector('.pin-text');
        if (txt) txt.textContent = p.label;
      });
    };

    const renderFrame = (outer, inner, pins) => {
      outerPath.setAttribute('d', coordsToPath(outer, true));
      innerPath.setAttribute('d', coordsToPath(inner, false));
      const rect = pinsWrap.getBoundingClientRect();
      const w = rect.width || 400;
      const h = rect.height || 360;
      pins.forEach((p, idx) => {
        const px = (p.x / 400) * w;
        const py = (p.y / 360) * h;
        pinEls[idx].style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      });
    };

    const updateMetaUI = (index) => {
      const s = STATES[index];
      if (stateLabel) stateLabel.textContent = s.label;
      if (telContract) telContract.textContent = s.contract;
      if (telConc) telConc.textContent = s.concurrency;
      if (telGate) telGate.textContent = s.gate;
      tabs.forEach((t, i) => {
        t.setAttribute('aria-selected', String(i === index));
      });
      applyPinStyles(s);
    };

    const goToState = (nextIndex, instant = false) => {
      const target = STATES[nextIndex];
      currentIndex = nextIndex;
      updateMetaUI(nextIndex);
      cycleStart = performance.now();

      cancelAnimationFrame(morphRaf);
      if (instant || prefersReduced) {
        currentOuter = target.outer.slice();
        currentInner = target.inner.slice();
        currentPins = target.pins.map((p) => ({ x: p.x, y: p.y }));
        renderFrame(currentOuter, currentInner, currentPins);
        return;
      }

      const startOuter = currentOuter.slice();
      const startInner = currentInner.slice();
      const startPins = currentPins.map((p) => ({ x: p.x, y: p.y }));
      const startTime = performance.now();

      const tick = (now) => {
        const raw = Math.min(1, (now - startTime) / MORPH_MS);
        const k = easeOutTech(raw);
        for (let i = 0; i < currentOuter.length; i++) {
          currentOuter[i] = startOuter[i] + (target.outer[i] - startOuter[i]) * k;
        }
        for (let i = 0; i < currentInner.length; i++) {
          currentInner[i] = startInner[i] + (target.inner[i] - startInner[i]) * k;
        }
        for (let i = 0; i < currentPins.length; i++) {
          currentPins[i].x = startPins[i].x + (target.pins[i].x - startPins[i].x) * k;
          currentPins[i].y = startPins[i].y + (target.pins[i].y - startPins[i].y) * k;
        }
        renderFrame(currentOuter, currentInner, currentPins);
        if (raw < 1) {
          morphRaf = requestAnimationFrame(tick);
        }
      };
      morphRaf = requestAnimationFrame(tick);
    };

    const updatePauseBtn = () => {
      if (!pauseBtn) return;
      pauseBtn.textContent = isPaused ? 'Play' : 'Pause';
      pauseBtn.setAttribute('aria-pressed', String(isPaused));
    };

    const cycleTick = (now) => {
      if (!isPaused && !isHovered && isVisible) {
        const elapsed = now - cycleStart;
        const pct = Math.min(1, elapsed / CYCLE_MS);
        if (progressFill) progressFill.style.transform = `scaleX(${pct.toFixed(3)})`;
        if (elapsed >= CYCLE_MS) {
          goToState((currentIndex + 1) % STATES.length);
        }
      } else {
        cycleStart = now;
      }
      cycleRaf = requestAnimationFrame(cycleTick);
    };

    // Initial render
    updateMetaUI(0);
    renderFrame(currentOuter, currentInner, currentPins);
    updatePauseBtn();

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => {
        goToState(idx);
      });
    });

    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        isPaused = !isPaused;
        updatePauseBtn();
      });
    }

    stage.addEventListener('mouseenter', () => { isHovered = true; });
    stage.addEventListener('mouseleave', () => { isHovered = false; });
    stage.addEventListener('focusin', () => { isHovered = true; });
    stage.addEventListener('focusout', () => { isHovered = false; });

    // Resize sync for overlay pins
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => renderFrame(currentOuter, currentInner, currentPins)).observe(pinsWrap);
    }

    // Pause animation when hero scrolls offscreen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      }, { threshold: 0.05 }).observe(stage);
    }

    // Subtle fine-pointer parallax (±6px GPU translate3d)
    if (finePointer && !prefersReduced && heroSvg) {
      stage.addEventListener('pointermove', (e) => {
        const r = stage.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        heroSvg.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 8).toFixed(1)}px, 0)`;
      });
      stage.addEventListener('pointerleave', () => {
        heroSvg.style.transform = 'translate3d(0, 0, 0)';
      });
    }

    if (!prefersReduced) {
      cycleRaf = requestAnimationFrame(cycleTick);
    }
  }

  /* ------------------------------------------------------------------------
     4. Showcase 01: Multi-Agent Orchestration Tracer
     ------------------------------------------------------------------------ */
  const tracer = document.getElementById('showcase-tracer');
  if (tracer) {
    const steps = Array.from(tracer.querySelectorAll('[data-trace-step]'));
    const contractEl = tracer.querySelector('[data-trace-json]');
    const statusEl = tracer.querySelector('[data-trace-status]');
    const conflictBtn = tracer.querySelector('[data-trace-conflict]');
    const runBtn = tracer.querySelector('[data-trace-run]');

    let activeStep = 0;
    let conflictMode = false;
    let runTimer = null;

    const payloads = [
      {
        status: 'DAG Planned · 3 Tasks',
        tone: 'ok',
        json: `{
  "stage": "planner",
  "contract_version": "1.0",
  "tasks": [
    { "id": "T1", "scope": "schema", "depends_on": [] },
    { "id": "T2", "scope": "ui-view", "depends_on": ["T1"] },
    { "id": "T3", "scope": "edge-headers", "depends_on": [] }
  ]
}`
      },
      {
        status: 'Parallel Dispatch · 2 Lanes',
        tone: '',
        json: `{
  "stage": "scheduler",
  "parallel_batch": ["T1", "T3"],
  "queued": ["T2"],
  "isolation": "scoped-file-manifest"
}`
      },
      {
        status: 'Workers Executing',
        tone: '',
        json: `{
  "stage": "workers",
  "worker_1": { "task": "T1", "status": "ok", "files": ["site.json"] },
  "worker_2": { "task": "T3", "status": "ok", "files": ["_headers"] }
}`
      },
      {
        status: 'Schema & Scope Verified',
        tone: 'ok',
        json: `{
  "stage": "reviewer",
  "checks": { "contract_valid": true, "scope_leak": false },
  "decision": "advance_to_aggregator"
}`
      },
      {
        status: 'Conflict-Free Merge',
        tone: 'ok',
        json: `{
  "stage": "aggregator",
  "overlapping_paths": [],
  "contradictions": 0,
  "result": "ready_for_commit"
}`
      }
    ];

    const conflictPayload = {
      status: 'Conflict Detected · Blocked',
      tone: 'conflict',
      json: `{
  "stage": "aggregator",
  "overlapping_paths": ["src/data/site.json"],
  "contradictions": 1,
  "detail": "Worker 1 and Worker 2 modified 'metaDescription'",
  "action": "halt_merge_and_escalate"
}`
    };

    const renderTracer = () => {
      steps.forEach((btn, idx) => {
        btn.classList.toggle('is-active', idx === activeStep);
        btn.classList.toggle('is-done', idx < activeStep);
        btn.setAttribute('aria-pressed', String(idx === activeStep));
      });
      const data = conflictMode && activeStep === 4 ? conflictPayload : payloads[activeStep];
      contractEl.textContent = data.json;
      statusEl.textContent = data.status;
      statusEl.className = 'status-pill' + (data.tone === 'conflict' ? ' is-conflict' : data.tone === 'ok' ? ' is-ok' : '');
    };

    steps.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        clearInterval(runTimer);
        activeStep = idx;
        renderTracer();
      });
    });

    if (conflictBtn) {
      conflictBtn.addEventListener('click', () => {
        conflictMode = !conflictMode;
        conflictBtn.setAttribute('aria-pressed', String(conflictMode));
        conflictBtn.textContent = conflictMode ? 'Conflict: On' : 'Inject Conflict';
        activeStep = 4;
        renderTracer();
      });
    }

    if (runBtn) {
      runBtn.addEventListener('click', () => {
        clearInterval(runTimer);
        activeStep = 0;
        renderTracer();
        runTimer = setInterval(() => {
          if (activeStep >= steps.length - 1) {
            clearInterval(runTimer);
            return;
          }
          activeStep += 1;
          renderTracer();
        }, 550);
      });
    }

    renderTracer();
  }

  /* ------------------------------------------------------------------------
     5. Showcase 02: Three-Tier AI Code-Enforcement Harness
     ------------------------------------------------------------------------ */
  const harness = document.getElementById('showcase-harness');
  if (harness) {
    const scenarios = {
      clean: {
        summary: 'All gates passed · 0 retries · merged automatically',
        gates: [
          { state: 'pass', verdict: 'PASS (0.2s)', detail: 'Types, lint rules, and forbidden-pattern checks succeeded.' },
          { state: 'pass', verdict: 'PASS (1/3)', detail: 'Matches blessed micro-frontend exemplar contract.' },
          { state: 'skipped', verdict: 'SKIPPED', detail: 'No escalation needed; human review stays unblocked.' }
        ]
      },
      drift: {
        summary: 'exit-2 hook intercepted pattern drift · retried with exemplar',
        gates: [
          { state: 'pass', verdict: 'PASS (0.2s)', detail: 'Syntax and ESLint floor passed.' },
          { state: 'block', verdict: 'EXIT-2 (2/3)', detail: 'Cross-remote import violated boundary; exemplar injected for retry.' },
          { state: 'skipped', verdict: 'STANDBY', detail: 'Escalates automatically if attempt 3 fails.' }
        ]
      },
      escalate: {
        summary: 'Attempt cap reached (3/3) · escalated to Senior-Dev Gate',
        gates: [
          { state: 'pass', verdict: 'PASS (0.2s)', detail: 'Static lint floor passed on generated diff.' },
          { state: 'block', verdict: 'CAP HIT (3/3)', detail: 'Repeated exit-2 failure on shared runtime API contract.' },
          { state: 'escalate', verdict: 'ESCALATED', detail: 'Structured diff + failure trace queued for human sign-off.' }
        ]
      }
    };

    const buttons = Array.from(harness.querySelectorAll('[data-scenario]'));
    const cards = Array.from(harness.querySelectorAll('[data-gate-idx]'));
    const summaryEl = harness.querySelector('[data-harness-summary]');

    const renderScenario = (key) => {
      const s = scenarios[key];
      if (!s) return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-scenario') === key)));
      s.gates.forEach((g, idx) => {
        const card = cards[idx];
        if (!card) return;
        card.className = `gate-card is-${g.state}`;
        const v = card.querySelector('.gate-verdict');
        const d = card.querySelector('.gate-detail');
        if (v) v.textContent = g.verdict;
        if (d) d.textContent = g.detail;
      });
      if (summaryEl) summaryEl.textContent = s.summary;
    };

    buttons.forEach((b) => {
      b.addEventListener('click', () => renderScenario(b.getAttribute('data-scenario')));
    });

    renderScenario('clean');
  }

  /* ------------------------------------------------------------------------
     6. Showcase 03: Module Federation Before/After Scrubber
     ------------------------------------------------------------------------ */
  const scrubberRange = document.querySelector('[data-scrubber-range]');
  const scrubberAfter = document.querySelector('[data-scrubber-after]');
  const scrubberPct = document.querySelector('[data-scrubber-pct]');
  if (scrubberRange && scrubberAfter) {
    const updateScrub = () => {
      const val = Number(scrubberRange.value);
      scrubberAfter.style.clipPath = `inset(0 0 0 ${val}%)`;
      if (scrubberPct) scrubberPct.textContent = `${val}%`;
    };
    scrubberRange.addEventListener('input', updateScrub);
    updateScrub();
  }
})();
