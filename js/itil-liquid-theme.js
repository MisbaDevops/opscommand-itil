/* ==========================================================================
   OpsCommand 360 — True Optical Light Liquid Glass Engine (v4.0)
   1. Procedural Convex Glass Normal Map + SVG Chromatic Prism Refraction Filter
   2. Real-Time 60fps Fluid Caustic Light-Field Canvas (3 Light Crystal Presets)
   3. Spring-Physics Stretchy Liquid-Droplet Hover Lens (Squish & Glide)
   4. Interactive Water Ripple Shockwaves + Card Sunlight Specular Glint
   File: js/itil-liquid-theme.js
   ========================================================================== */
(function () {
  'use strict';

  const THEME_LS_KEY = 'ops360_theme_v1';
  const PRESET_LS_KEY = 'ops360_liquid_preset_v1';

  const THEMES = [
    { id: 'dark', icon: '🌙', label: 'Dark' },
    { id: 'light', icon: '☀️', label: 'Light' },
    { id: 'liquid', icon: '💧', label: 'Liquid' }
  ];

  // 3 Luminous Light Liquid Glass Crystal Environments (click 💧 again to cycle!)
  const LIQUID_PRESETS = [
    {
      id: 'glacier',
      name: 'Glacier Prism',
      base: ['#cfe4ff', '#e7f1ff', '#d4f3fa'],
      ribbons: [
        { color: 'rgba(14, 165, 233, 0.52)', r: 0.42, sp: 0.28, ph: 0.0 },
        { color: 'rgba(59, 130, 246, 0.48)', r: 0.38, sp: 0.22, ph: 1.7 },
        { color: 'rgba(139, 92, 246, 0.38)', r: 0.36, sp: 0.31, ph: 3.1 },
        { color: 'rgba(6, 182, 212, 0.48)',  r: 0.40, sp: 0.25, ph: 4.6 },
        { color: 'rgba(255, 255, 255, 0.85)', r: 0.32, sp: 0.19, ph: 2.3 }
      ],
      ringColor: 'rgba(255, 255, 255, 0.48)'
    },
    {
      id: 'aurora',
      name: 'Pearl Aurora',
      base: ['#e4ddff', '#eff4ff', '#d6f7f0'],
      ribbons: [
        { color: 'rgba(168, 85, 247, 0.42)', r: 0.40, sp: 0.27, ph: 0.4 },
        { color: 'rgba(236, 72, 153, 0.30)', r: 0.36, sp: 0.24, ph: 2.0 },
        { color: 'rgba(20, 184, 166, 0.40)', r: 0.42, sp: 0.21, ph: 3.8 },
        { color: 'rgba(56, 189, 248, 0.45)', r: 0.38, sp: 0.30, ph: 5.1 },
        { color: 'rgba(255, 255, 255, 0.88)', r: 0.30, sp: 0.18, ph: 1.1 }
      ],
      ringColor: 'rgba(255, 255, 255, 0.52)'
    },
    {
      id: 'champagne',
      name: 'Champagne Opal',
      base: ['#f5e6d8', '#f2f4fc', '#d8eef8'],
      ribbons: [
        { color: 'rgba(251, 146, 60, 0.36)', r: 0.40, sp: 0.24, ph: 0.8 },
        { color: 'rgba(56, 189, 248, 0.44)', r: 0.42, sp: 0.29, ph: 2.5 },
        { color: 'rgba(244, 114, 182, 0.30)', r: 0.36, sp: 0.22, ph: 4.1 },
        { color: 'rgba(99, 102, 241, 0.32)', r: 0.38, sp: 0.26, ph: 5.4 },
        { color: 'rgba(255, 255, 255, 0.90)', r: 0.34, sp: 0.17, ph: 1.6 }
      ],
      ringColor: 'rgba(255, 255, 255, 0.56)'
    }
  ];

  const LENS_TARGET_SELECTOR = [
    '.ws-tab',
    '.role-btn',
    '.filter-chip',
    '.mob-btn',
    '.lg-theme-btn',
    '.air-tab',
    '.lfd-tab',
    '.rbg-tab',
    '.diag-tab',
    '.tkq-pill',
    '.tks-mode-btn',
    '.tks-rtab',
    '.ait-tab',
    '.sla-tab',
    '.mcf-tab',
    '.svc-tab',
    '.uxp-htab',
    '.uxp-nav-ctl-btn',
    '.mod-link',
    '#authQuickUsers button'
  ].join(',');

  const RIPPLE_TARGET_SELECTOR = [
    'button',
    '.ws-tab',
    '.mod-card',
    '.kpi-card',
    '.tkq-kcard',
    '.svc-offer-card',
    '.lfd-vendor-card'
  ].join(',');

  const GLINT_CARD_SELECTOR = '.mod-card, .kpi-card, .hero-banner';

  let activePresetIdx = Math.max(0, LIQUID_PRESETS.findIndex((p) => p.id === localStorage.getItem(PRESET_LS_KEY)));

  /* ------------------------------------------------------------------------
     1. PROCEDURAL CONVEX GLASS NORMAL MAP + SVG CHROMATIC REFRACTION FILTER
     Generates an optical rounded-droplet displacement map (flat/clear center
     for razor-sharp text + steep refractive glass meniscus around the rim!)
     ------------------------------------------------------------------------ */
  function buildConvexLensDataUrl(size = 256) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let py = 0; py < size; py++) {
      const v = (py / (size - 1)) * 2 - 1; // [-1, 1]
      for (let px = 0; px < size; px++) {
        const u = (px / (size - 1)) * 2 - 1; // [-1, 1]

        // Squircle / rounded-capsule radial coordinate
        const r4 = Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4);
        const r = Math.pow(r4, 0.25);

        let mag = 0;
        if (r > 0.001 && r < 0.995) {
          if (r < 0.56) {
            // Ultra-gentle central magnification so text stays 100% sharp
            mag = (r / 0.56) * 0.08;
          } else {
            // Steep curved liquid meniscus bevel (0.56 -> 0.94), smooth taper to 0 at 0.995
            const t = (r - 0.56) / 0.435;
            const bell = Math.sin(Math.min(1, t) * Math.PI);
            mag = 0.08 + Math.pow(bell, 1.35) * 0.92;
          }
        }

        // Direction vector pointing radially outward from center
        const len = Math.hypot(u, v) || 1;
        const dx = (u / len) * mag;
        const dy = (v / len) * mag;

        const idx = (py * size + px) * 4;
        data[idx]     = Math.max(0, Math.min(255, Math.round(128 + dx * 126))); // R -> X displacement
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 126))); // G -> Y displacement
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function injectOpticalSvgFilters() {
    if (document.getElementById('lgSvgDefs')) return;
    const mapUrl = buildConvexLensDataUrl(256);

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.id = 'lgSvgDefs';
    svg.setAttribute('aria-hidden', 'true');

    // True RGB Chromatic Dispersion + Convex Lens Refraction Filter
    svg.innerHTML = `
      <defs>
        <filter id="lg-droplet-lens" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
          <feImage href="${mapUrl}" x="0%" y="0%" width="100%" height="100%" preserveAspectRatio="none" result="lensMap" />

          <!-- Red Channel (stronger outer bend -> prism edge) -->
          <feDisplacementMap in="SourceGraphic" in2="lensMap" scale="24" xChannelSelector="R" yChannelSelector="G" result="dispR" />
          <feColorMatrix in="dispR" type="matrix"
            values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="onlyR" />

          <!-- Green Channel (center refractive index) -->
          <feDisplacementMap in="SourceGraphic" in2="lensMap" scale="19" xChannelSelector="R" yChannelSelector="G" result="dispG" />
          <feColorMatrix in="dispG" type="matrix"
            values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="onlyG" />

          <!-- Blue Channel (tighter inner bend -> cyan/violet prism rim) -->
          <feDisplacementMap in="SourceGraphic" in2="lensMap" scale="14" xChannelSelector="R" yChannelSelector="G" result="dispB" />
          <feColorMatrix in="dispB" type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="onlyB" />

          <!-- Recombine exact RGB channels without brightness washout -->
          <feBlend in="onlyR" in2="onlyG" mode="screen" result="rg" />
          <feBlend in="rg" in2="onlyB" mode="screen" result="refractRGB" />
        </filter>
      </defs>
    `;
    document.body.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     2. REAL-TIME 60FPS FLUID CAUSTIC LIGHT-FIELD CANVAS
     Renders vivid light ribbons & crystal caustic rings behind transparent
     glass so you literally SEE the glass refracting and glowing!
     Pauses automatically at 0% CPU whenever Dark or Light theme is active.
     ------------------------------------------------------------------------ */
  let fluidCanvas = null;
  let fluidCtx = null;
  let fluidRaf = 0;
  let fluidRunning = false;
  let fluidMouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
  let fluidPulses = []; // Click shockwaves in the fluid light-field

  function ensureFluidCanvas() {
    if (fluidCanvas) return fluidCanvas;
    fluidCanvas = document.createElement('canvas');
    fluidCanvas.id = 'lgFluidCanvas';
    fluidCanvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(fluidCanvas, document.body.firstChild);
    fluidCtx = fluidCanvas.getContext('2d', { alpha: false });
    resizeFluidCanvas();
    window.addEventListener('resize', resizeFluidCanvas, { passive: true });
    return fluidCanvas;
  }

  function resizeFluidCanvas() {
    if (!fluidCanvas) return;
    // Smart 0.45x GPU scale -> ultra-silky fluid gradients at 60fps (<1% CPU)
    const scale = window.innerWidth <= 900 ? 0.32 : 0.45;
    fluidCanvas.width = Math.max(320, Math.round(window.innerWidth * scale));
    fluidCanvas.height = Math.max(220, Math.round(window.innerHeight * scale));
  }

  function drawFluidFrame(nowMs) {
    if (!fluidRunning || !fluidCtx) return;
    const t = nowMs * 0.001;
    const w = fluidCanvas.width;
    const h = fluidCanvas.height;
    const ctx = fluidCtx;
    const preset = LIQUID_PRESETS[activePresetIdx] || LIQUID_PRESETS[0];

    // Smoothly follow pointer for parallax depth
    fluidMouse.x += (fluidMouse.tx - fluidMouse.x) * 0.04;
    fluidMouse.y += (fluidMouse.ty - fluidMouse.y) * 0.04;
    const px = (fluidMouse.x - 0.5) * w * 0.08;
    const py = (fluidMouse.y - 0.5) * h * 0.08;

    // 1. Luminous Light Crystal Base Gradient
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, preset.base[0]);
    bg.addColorStop(0.5, preset.base[1]);
    bg.addColorStop(1, preset.base[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 2. Flowing Iridescent Liquid Light Orbs
    const maxDim = Math.max(w, h);
    preset.ribbons.forEach((orb, i) => {
      const cx = w * (0.5 + 0.38 * Math.sin(t * orb.sp + orb.ph)) + px * (i % 2 === 0 ? 1 : -0.7);
      const cy = h * (0.5 + 0.36 * Math.cos(t * (orb.sp * 0.85) + orb.ph * 1.3)) + py * (i % 2 === 0 ? 0.8 : -0.8);
      const rad = maxDim * orb.r;
      const g = ctx.createRadialGradient(cx, cy, rad * 0.04, cx, cy, rad);
      g.addColorStop(0, orb.color);
      g.addColorStop(0.55, orb.color.replace(/[\d.]+\)$/, '0.16)'));
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Sculpted Caustic Light Ribbons (gives glass edges crisp lines to refract!)
    ctx.save();
    ctx.lineCap = 'round';
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      const yBase = h * (0.22 + r * 0.28);
      for (let x = -20; x <= w + 20; x += Math.max(24, w / 14)) {
        const wave =
          Math.sin(x * 0.008 + t * (0.55 + r * 0.18) + r * 1.9) * (h * 0.11) +
          Math.cos(x * 0.015 - t * 0.35 + r) * (h * 0.04);
        const y = yBase + wave + py * 0.45;
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineWidth = Math.max(14, maxDim * 0.028);
      ctx.strokeStyle = r === 1 ? 'rgba(255, 255, 255, 0.52)' : 'rgba(56, 189, 248, 0.24)';
      ctx.stroke();
    }

    // 4. Crisp Floating Crystal Caustic Rings
    for (let k = 0; k < 4; k++) {
      const rx = w * (0.18 + k * 0.22) + Math.sin(t * 0.4 + k * 2) * w * 0.05 + px * 0.5;
      const ry = h * (0.28 + (k % 2) * 0.44) + Math.cos(t * 0.35 + k * 1.5) * h * 0.06 + py * 0.5;
      const rad = maxDim * (0.09 + (k % 3) * 0.035);
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = preset.ringColor;
      ctx.stroke();
    }

    // 5. Interactive Click Shockwave Pulses in the Fluid Background
    for (let i = fluidPulses.length - 1; i >= 0; i--) {
      const p = fluidPulses[i];
      const age = (nowMs - p.born) / 900;
      if (age >= 1) { fluidPulses.splice(i, 1); continue; }
      const ease = 1 - Math.pow(1 - age, 3);
      const rad = maxDim * 0.24 * ease + 10;
      ctx.beginPath();
      ctx.arc(p.nx * w, p.ny * h, rad, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1.5, 6 * (1 - age));
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.65 * (1 - age)).toFixed(3)})`;
      ctx.stroke();
    }
    ctx.restore();

    fluidRaf = requestAnimationFrame(drawFluidFrame);
  }

  function syncFluidEngine() {
    const isLiquid = getTheme() === 'liquid' && !document.hidden && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isLiquid) {
      ensureFluidCanvas();
      if (!fluidRunning) {
        fluidRunning = true;
        fluidRaf = requestAnimationFrame(drawFluidFrame);
      }
    } else {
      fluidRunning = false;
      if (fluidRaf) { cancelAnimationFrame(fluidRaf); fluidRaf = 0; }
    }
  }

  document.addEventListener('visibilitychange', syncFluidEngine);

  /* ------------------------------------------------------------------------
     3. 3-THEME MANAGER + LIQUID PRESET CYCLER
     ------------------------------------------------------------------------ */
  function getTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || localStorage.getItem(THEME_LS_KEY) || 'dark';
    return THEMES.some((t) => t.id === cur) ? cur : 'dark';
  }

  function setTheme(themeId, silent = false) {
    const prev = getTheme();
    const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'liquid';

    // Clicking 💧 while already in Liquid Glass cycles the 3 bright crystal backdrops!
    if (valid === 'liquid' && prev === 'liquid' && !silent) {
      activePresetIdx = (activePresetIdx + 1) % LIQUID_PRESETS.length;
      const p = LIQUID_PRESETS[activePresetIdx];
      localStorage.setItem(PRESET_LS_KEY, p.id);
      window.OpsModules?.toast(`💧 Liquid Glass Backdrop: ${p.name}`, 2000);
      return;
    }

    document.documentElement.setAttribute('data-theme', valid);
    localStorage.setItem(THEME_LS_KEY, valid);

    document.querySelectorAll('.lg-theme-dock .lg-theme-btn').forEach((btn) => {
      const isAct = btn.dataset.lgTheme === valid;
      btn.classList.toggle('active', isAct);
      btn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });

    syncFluidEngine();
    window.OpsBus?.emit('theme:changed', { theme: valid });

    if (!silent) {
      if (valid === 'liquid') {
        const p = LIQUID_PRESETS[activePresetIdx];
        window.OpsModules?.toast(`💧 Liquid Glass ON (${p.name}) — click 💧 again to switch backdrop.`, 2400);
      } else {
        const label = THEMES.find((t) => t.id === valid)?.label || valid;
        window.OpsModules?.toast(`Switched to ${label} Theme.`, 1600);
      }
    }
  }

  function buildThemeDock(id) {
    const dock = document.createElement('div');
    dock.id = id;
    dock.className = 'lg-theme-dock';
    dock.setAttribute('role', 'group');
    dock.setAttribute('aria-label', 'Workspace Theme Switcher');
    dock.innerHTML = THEMES.map((t) => `
      <button type="button" class="lg-theme-btn" data-lg-theme="${t.id}" title="${t.id === 'liquid' ? 'Liquid Glass Theme (click again to cycle Glacier / Aurora / Opal)' : 'Switch to ' + t.label + ' Theme'}">
        <span>${t.icon}</span><span class="lg-t-lbl">${t.label}</span>
      </button>
    `).join('');
    dock.querySelectorAll('.lg-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => setTheme(btn.dataset.lgTheme));
    });
    return dock;
  }

  function mountThemeDocks() {
    const topBtn = document.getElementById('themeToggleBtn');
    if (topBtn && !document.getElementById('lgTopThemeDock')) {
      topBtn.insertAdjacentElement('beforebegin', buildThemeDock('lgTopThemeDock'));
    }
    const authBtn = document.getElementById('authThemeBtn');
    if (authBtn && !document.getElementById('lgAuthThemeDock')) {
      authBtn.insertAdjacentElement('beforebegin', buildThemeDock('lgAuthThemeDock'));
    }
    if (document.getElementById('lgTopThemeDock') || document.getElementById('lgAuthThemeDock')) {
      document.body.classList.add('lg-dock-mounted');
    }
    setTheme(getTheme(), true);
  }

  /* ------------------------------------------------------------------------
     4. SPRING-PHYSICS STRETCHY WATER-DROPLET HOVER LENS (iOS 26 PHYSICS)
     Real velocity-based liquid squish & stretch as the droplet glides!
     ------------------------------------------------------------------------ */
  let lensEl = null;
  let activeTarget = null;
  let hideTimer = null;
  let springRaf = 0;

  const sp = {
    x: 0, y: 0, w: 60, h: 36,
    tx: 0, ty: 0, tw: 60, th: 36,
    vx: 0, vy: 0, vw: 0, vh: 0,
    visible: false,
    pressed: false,
    initialized: false
  };

  function ensureLens() {
    if (lensEl) return lensEl;
    lensEl = document.createElement('div');
    lensEl.id = 'lgHoverLens';
    lensEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(lensEl);
    return lensEl;
  }

  function stepSpring() {
    const k = 0.24; // Spring stiffness (snappy & responsive)
    const d = 0.68; // Viscous liquid damping (gentle elastic settle)

    sp.vx = (sp.vx + (sp.tx - sp.x) * k) * d;
    sp.vy = (sp.vy + (sp.ty - sp.y) * k) * d;
    sp.vw = (sp.vw + (sp.tw - sp.w) * k) * d;
    sp.vh = (sp.vh + (sp.th - sp.h) * k) * d;

    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.w += sp.vw;
    sp.h += sp.vh;

    // Liquid stretch in direction of glide velocity!
    const speedX = Math.min(0.16, Math.abs(sp.vx) * 0.0085);
    const speedY = Math.min(0.14, Math.abs(sp.vy) * 0.0085);
    const pressScale = sp.pressed ? 0.93 : 1;
    const sx = (1 + speedX - speedY * 0.35) * pressScale;
    const sy = (1 + speedY - speedX * 0.35) * pressScale;

    if (lensEl) {
      lensEl.style.width = `${Math.max(18, sp.w).toFixed(1)}px`;
      lensEl.style.height = `${Math.max(18, sp.h).toFixed(1)}px`;
      lensEl.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
    }

    const settled =
      Math.abs(sp.tx - sp.x) < 0.25 &&
      Math.abs(sp.ty - sp.y) < 0.25 &&
      Math.abs(sp.tw - sp.w) < 0.25 &&
      Math.abs(sp.th - sp.h) < 0.25 &&
      Math.abs(sp.vx) < 0.15 &&
      Math.abs(sp.vy) < 0.15;

    if (!settled) {
      springRaf = requestAnimationFrame(stepSpring);
    } else {
      springRaf = 0;
      if (lensEl) {
        lensEl.style.width = `${sp.tw}px`;
        lensEl.style.height = `${sp.th}px`;
        lensEl.style.transform = `translate3d(${sp.tx}px, ${sp.ty}px, 0) scale(${pressScale})`;
      }
    }
  }

  function kickSpring() {
    if (!springRaf) springRaf = requestAnimationFrame(stepSpring);
  }

  function aimLensAt(el) {
    if (!el || !document.body.contains(el)) { hideLens(); return; }
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) { hideLens(); return; }

    const lens = ensureLens();
    const isMenuRow = el.classList.contains('mod-link');
    const padX = isMenuRow ? 4 : 8;
    const padY = isMenuRow ? 3 : 6;

    sp.tx = rect.left - padX;
    sp.ty = rect.top - padY;
    sp.tw = rect.width + padX * 2;
    sp.th = rect.height + padY * 2;
    lens.style.borderRadius = isMenuRow ? '13px' : '999px';

    // Snap immediately on first reveal so it doesn't fly in from (0,0)
    if (!sp.visible || !sp.initialized) {
      sp.x = sp.tx; sp.y = sp.ty; sp.w = sp.tw; sp.h = sp.th;
      sp.vx = sp.vy = sp.vw = sp.vh = 0;
      sp.initialized = true;
    }

    sp.visible = true;
    lens.classList.add('visible');
    kickSpring();
  }

  function hideLens() {
    activeTarget = null;
    sp.visible = false;
    sp.pressed = false;
    lensEl?.classList.remove('visible');
  }

  function initElasticDroplet() {
    document.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'touch') return;
      const target = e.target?.closest?.(LENS_TARGET_SELECTOR);
      if (!target || target.disabled) return;
      if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
      if (activeTarget === target) return;
      activeTarget = target;
      aimLensAt(target);
    }, { passive: true });

    document.addEventListener('pointerout', (e) => {
      if (!activeTarget) return;
      if (e.relatedTarget?.closest?.(LENS_TARGET_SELECTOR)) return;
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        if (activeTarget && !activeTarget.matches(':hover')) hideLens();
      }, 95);
    }, { passive: true });

    // Lightweight pointer tracking for Fluid Parallax & Card Sunlight Glint
    let lastGlintCard = null;
    document.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (fluidRunning) {
        fluidMouse.tx = e.clientX / Math.max(1, window.innerWidth);
        fluidMouse.ty = e.clientY / Math.max(1, window.innerHeight);
      }
      if (getTheme() === 'liquid') {
        const card = e.target?.closest?.(GLINT_CARD_SELECTOR);
        if (lastGlintCard && lastGlintCard !== card) {
          lastGlintCard.style.setProperty('--lgx', '-300px');
          lastGlintCard.style.setProperty('--lgy', '-300px');
        }
        if (card) {
          const r = card.getBoundingClientRect();
          card.style.setProperty('--lgx', `${Math.round(e.clientX - r.left)}px`);
          card.style.setProperty('--lgy', `${Math.round(e.clientY - r.top)}px`);
          lastGlintCard = card;
        }
      }
    }, { passive: true });

    window.addEventListener('scroll', hideLens, { capture: true, passive: true });
    window.addEventListener('resize', hideLens, { passive: true });
    document.addEventListener('mouseleave', hideLens);
  }

  /* ------------------------------------------------------------------------
     5. WATER RIPPLE SHOCKWAVE ENGINE (CLICK / TAP)
     ------------------------------------------------------------------------ */
  function spawnWaterRipple(el, clientX, clientY) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const clip = document.createElement('div');
    clip.className = 'lg-ripple-clip';
    clip.style.left = `${rect.left}px`;
    clip.style.top = `${rect.top}px`;
    clip.style.width = `${rect.width}px`;
    clip.style.height = `${rect.height}px`;
    clip.style.borderRadius = getComputedStyle(el).borderRadius || '16px';

    const size = Math.max(rect.width, rect.height) * 2.1;
    const relX = Number.isFinite(clientX) ? clientX - rect.left : rect.width / 2;
    const relY = Number.isFinite(clientY) ? clientY - rect.top : rect.height / 2;

    const ring1 = document.createElement('span');
    ring1.className = 'lg-ripple-wave';
    ring1.style.cssText = `left:${relX}px;top:${relY}px;width:${size}px;height:${size}px;`;

    const ring2 = document.createElement('span');
    ring2.className = 'lg-ripple-wave ring-2';
    ring2.style.cssText = `left:${relX}px;top:${relY}px;width:${size * 0.82}px;height:${size * 0.82}px;`;

    clip.appendChild(ring1);
    clip.appendChild(ring2);
    document.body.appendChild(clip);

    setTimeout(() => clip.remove(), 820);
  }

  function initWaterRipples() {
    document.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      // Trigger fluid background pulse when in Liquid Glass mode
      if (fluidRunning) {
        fluidPulses.push({
          nx: e.clientX / Math.max(1, window.innerWidth),
          ny: e.clientY / Math.max(1, window.innerHeight),
          born: performance.now()
        });
        if (fluidPulses.length > 5) fluidPulses.shift();
      }

      // Elastic press squish on droplet lens
      const lensTarget = e.target?.closest?.(LENS_TARGET_SELECTOR);
      if (lensTarget && !lensTarget.disabled) {
        if (e.pointerType === 'touch') {
          aimLensAt(lensTarget);
          setTimeout(hideLens, 360);
        } else if (sp.visible) {
          sp.pressed = true;
          kickSpring();
          setTimeout(() => { sp.pressed = false; kickSpring(); }, 150);
        }
      }

      // Water shockwave ripple on button/tab/card
      const rippleTarget = e.target?.closest?.(RIPPLE_TARGET_SELECTOR);
      if (rippleTarget && !rippleTarget.disabled) {
        spawnWaterRipple(rippleTarget, e.clientX, e.clientY);
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     6. PUBLIC API & BOOTSTRAP
     ------------------------------------------------------------------------ */
  window.OpsTheme = {
    themes: THEMES.map((t) => t.id),
    presets: LIQUID_PRESETS.map((p) => p.name),
    get: getTheme,
    set: setTheme,
    nextPreset: () => setTheme('liquid')
  };

  function bootLiquidTheme() {
    injectOpticalSvgFilters();
    mountThemeDocks();
    initElasticDroplet();
    initWaterRipples();

    window.OpsBus?.on('theme:changed', (p) => {
      if (!p?.theme) return;
      document.querySelectorAll('.lg-theme-dock .lg-theme-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.lgTheme === p.theme);
      });
      syncFluidEngine();
    });

    window.OpsBus?.on('auth:unlocked', () => {
      setTimeout(() => { mountThemeDocks(); hideLens(); }, 40);
    });

    window.OpsBus?.on('module:mounted', () => hideLens());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootLiquidTheme);
  } else {
    bootLiquidTheme();
  }
})();

/* ==========================================================================
   Optical Realism Upgrade: Flat-Center Bevel-Only Lens Map + Dynamic Glare
   ========================================================================== */
(function () {
  'use strict';

  function buildRealisticBevelMap(w = 256, h = 128) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;

    // Flat optical window in the center (zero text distortion); bevel only on outer rim
    const flatX = 0.86;
    const flatY = 0.74;

    for (let py = 0; py < h; py++) {
      const v = (py / (h - 1)) * 2 - 1;
      const av = Math.abs(v);
      for (let px = 0; px < w; px++) {
        const u = (px / (w - 1)) * 2 - 1;
        const au = Math.abs(u);

        let dx = 0;
        let dy = 0;

        if (au > flatX && au < 0.995) {
          const tx = (au - flatX) / (0.995 - flatX);
          dx = Math.sign(u) * Math.sin(tx * Math.PI);
        }
        if (av > flatY && av < 0.995) {
          const ty = (av - flatY) / (0.995 - flatY);
          dy = Math.sign(v) * Math.sin(ty * Math.PI);
        }

        const idx = (py * w + px) * 4;
        data[idx]     = Math.max(0, Math.min(255, Math.round(128 + dx * 124)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + dy * 124)));
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    return c.toDataURL('image/png');
  }

  function upgradeDropletOptics() {
    const svg = document.getElementById('lgSvgDefs');
    if (!svg) return;
    const mapUrl = buildRealisticBevelMap(256, 128);
    // Clean single-pass optical refraction (no RGB smear or alpha washout over text)
    svg.innerHTML = `
      <defs>
        <filter id="lg-droplet-lens" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
          <feImage href="${mapUrl}" x="0%" y="0%" width="100%" height="100%" preserveAspectRatio="none" result="bevelMap" />
          <feDisplacementMap in="SourceGraphic" in2="bevelMap" scale="6.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    `;
  }

  // Shift the top specular glass glint smoothly with the mouse cursor
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const lens = document.getElementById('lgHoverLens');
    if (!lens || !lens.classList.contains('visible')) return;
    const rect = lens.getBoundingClientRect();
    if (rect.width < 10) return;
    const pct = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
    lens.style.setProperty('--glare-x', `${pct.toFixed(1)}%`);
  }, { passive: true });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(upgradeDropletOptics, 30));
  } else {
    setTimeout(upgradeDropletOptics, 30);
  }
})();