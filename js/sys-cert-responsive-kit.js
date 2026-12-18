/* ==========================================================================
   PART 51 (v2.0): OpsCommand 360 — ITIL 4 Responsive Shell & Touch Lab Kit
   Pure ITIL 4 + Application Support Edition:
     - Registers Hub 9 ("🎓 ITIL 4 Foundation & App Support") across Parts 51–56
     - Pinch-zoom viewport fix + Phone (<640px), Tablet (640–1024px) & Desktop CSS
     - Thumb-zone Mobile Quick-Dock + Study Text Scaler
     - Universal Tap-or-Drag Slot Lab Engine (window.OpsCertKit.mountSlotLab)
     - Built-in ITIL 4 App Support 4-Concept Warmup Lab
   File: js/sys-cert-responsive-kit.js
   Exposes: window.OpsCertKit
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'sys-cert-responsive-kit';
  const HUB_ID = 'hub9';
  const LS_PREFS = 'ops360_cert_resp_prefs_v1';

  const ROADMAP_PARTS = [
    { part: '51', id: 'sys-cert-responsive-kit',     name: 'Responsive Shell & Touch Lab Kit' },
    { part: '52', id: 'cert-exam-engine',            name: 'ITIL 4 Timed Exam & Leitner Engine' },
    { part: '53', id: 'cert-itil4-blueprint',        name: 'ITIL 4 Foundation 100% Mastery Vault' },
    { part: '54', id: 'cert-itil4-mocks',            name: 'ITIL 4 Official Mock Suite (160 Qs)' },
    { part: '55', id: 'cert-itil4-appsupport-labs',  name: 'ITIL 4 App Support Scenario Labs' },
    { part: '56', id: 'cert-readiness-command',      name: 'ITIL 4 Readiness Command Center' },
    { part: '57', id: 'cert-itil4-pocket-cram',      name: 'Mobile Audio Cram & Trap Blitzer' },
    { part: '58', id: 'cert-itil4-capstone-sim',     name: 'P1 Outage Branching Capstone' },
    { part: '59', id: 'cert-itil4-interview-studio', name: 'App Support Interview & Comms Lab' },
    { part: '60', id: 'cert-itil4-exam-tactics',     name: 'PeopleCert Stem & Strike-Through Lab' }
  ];

  const DEFAULT_PREFS = { mobileDock: true, touchTargets: true, textScale: 'md', forceDockPreview: false };

  let activeContainer = null;
  let activeCtx = null;
  let onResizeBound = null;
  let lastTier = null;

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadPrefs() {
    try { return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(LS_PREFS) || '{}') || {}) }; }
    catch { return { ...DEFAULT_PREFS }; }
  }

  function savePrefs(patch) {
    const next = { ...loadPrefs(), ...patch };
    try { localStorage.setItem(LS_PREFS, JSON.stringify(next)); } catch {}
    applyGlobalPreferences(next);
    return next;
  }

  function ensureCertHub() {
    const om = window.OpsModules;
    if (!om) return HUB_ID;
    const hubs = om.hubs;
    const hubMeta = {
      id: HUB_ID,
      key: HUB_ID,
      range: '51–60',
      icon: '🎓',
      name: 'ITIL 4 Foundation & App Support',
      title: 'ITIL 4 Foundation & App Support',
      label: 'ITIL 4 Foundation & App Support',
      short: 'ITIL 4',
      desc: 'Pure ITIL 4 Foundation Exam Mastery, 160-Q Mocks & Application Support Scenario Labs'
    };

    if (Array.isArray(hubs)) {
      const idx = hubs.findIndex((h) => h && (h.id === HUB_ID || h.key === HUB_ID));
      if (idx >= 0) hubs[idx] = { ...hubs[idx], ...hubMeta };
      else {
        const sample = hubs[hubs.length - 1] || {};
        const entry = { ...sample, ...hubMeta };
        if (typeof sample.order === 'number') entry.order = sample.order + 1;
        hubs.push(entry);
      }
      return HUB_ID;
    }

    if (hubs && typeof hubs === 'object') {
      const sampleKey = Object.keys(hubs).pop();
      const sample = sampleKey ? hubs[sampleKey] : {};
      hubs[HUB_ID] = (typeof sample === 'string') ? '🎓 ITIL 4 Foundation & App Support' : { ...sample, ...hubMeta };
      return HUB_ID;
    }
    return 'hub8';
  }

  function registerCertModule(meta, impl) {
    const om = window.OpsModules;
    if (!om) return false;
    const targetHub = ensureCertHub();
    const manifestEntry = {
      part: String(meta.part || '51'),
      id: meta.id,
      file: meta.file || `${meta.id}.js`,
      hub: meta.hub || targetHub,
      icon: meta.icon || '🎓',
      name: meta.name || meta.id,
      ai: Boolean(meta.ai),
      roles: Array.isArray(meta.roles) ? meta.roles : ['specialist', 'lead', 'exec'],
      desc: meta.desc || ''
    };
    if (Array.isArray(om.manifest)) {
      const idx = om.manifest.findIndex((m) => m.id === manifestEntry.id);
      if (idx >= 0) om.manifest[idx] = manifestEntry;
      else om.manifest.push(manifestEntry);
    }
    if (typeof om.register === 'function') {
      om.register(manifestEntry.id, impl);
      return true;
    }
    return false;
  }

  function fixViewportMeta() {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'viewport'; document.head.appendChild(meta); }
    const desired = 'width=device-width, initial-scale=1.0, viewport-fit=cover';
    if (meta.getAttribute('content') !== desired) meta.setAttribute('content', desired);
    return desired;
  }

  function getDeviceInfo() {
    const w = window.innerWidth || document.documentElement.clientWidth || 1024;
    const h = window.innerHeight || document.documentElement.clientHeight || 768;
    const tier = w < 640 ? 'phone' : (w <= 1024 ? 'tablet' : 'desktop');
    const coarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || 'ontouchstart' in window);
    return { width: w, height: h, tier, coarse, orientation: w >= h ? 'landscape' : 'portrait' };
  }

  function injectGlobalResponsiveStyles() {
    if (document.getElementById('ops-cert-resp-css')) return;
    const style = document.createElement('style');
    style.id = 'ops-cert-resp-css';
    style.textContent = `
      :root { --cert-scale: 1; }
      html[data-cert-scale="sm"] { --cert-scale: 0.94; }
      html[data-cert-scale="md"] { --cert-scale: 1; }
      html[data-cert-scale="lg"] { --cert-scale: 1.1; }

      .crk-wrap, .cert-mod-root { display: flex; flex-direction: column; gap: 14px; width: 100%; font-size: calc(13.5px * var(--cert-scale)); box-sizing: border-box; }
      .crk-card { border-radius: 14px; background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm); overflow: hidden; }
      .crk-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle); font-weight: 800; font-size: 13.5px; }
      .crk-card-body { padding: 15px 16px; display: flex; flex-direction: column; gap: 12px; }
      .crk-grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .crk-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
      .crk-grid-4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }

      .crk-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 800; font-family: var(--font-mono); white-space: nowrap; }
      .crk-b-ok    { background: rgba(16, 185, 129, 0.18); color: var(--status-ok, #10b981); }
      .crk-b-info  { background: rgba(56, 189, 248, 0.18); color: var(--status-info, #38bdf8); }
      .crk-b-warn  { background: rgba(245, 158, 11, 0.20); color: var(--status-warn, #f59e0b); }
      .crk-b-crit  { background: rgba(244, 63, 94, 0.20); color: var(--status-crit, #f43f5e); }
      .crk-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .crk-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 13px; border-radius: 10px; border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary); font-size: 12.5px; font-weight: 700; cursor: pointer; white-space: nowrap; transition: border-color 140ms ease; }
      .crk-btn:hover:not(:disabled) { border-color: var(--accent-primary); }
      .crk-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; }
      .crk-btn.ok { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .crk-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.45); color: var(--status-crit); }
      .crk-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .pbq-engine { display: flex; flex-direction: column; gap: 12px; }
      .pbq-bank { display: flex; flex-wrap: wrap; gap: 8px; padding: 11px 12px; border-radius: 12px; background: var(--bg-elevated); border: 1.5px dashed var(--border-strong); }
      .pbq-token { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border-radius: 9px; border: 1.5px solid var(--border-strong); background: var(--bg-surface); color: var(--text-primary); font-family: var(--font-mono); font-size: 12px; font-weight: 800; cursor: grab; user-select: none; touch-action: manipulation; }
      .pbq-token.selected { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.18); box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.35); transform: translateY(-1px); }
      .pbq-token.used { opacity: 0.45; }
      .pbq-slots { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .pbq-slot { display: flex; flex-direction: column; gap: 6px; padding: 11px 12px; border-radius: 11px; background: var(--bg-elevated); border: 1.5px solid var(--border-subtle); cursor: pointer; touch-action: manipulation; }
      .pbq-slot:hover, .pbq-slot.drag-over { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.08); }
      .pbq-slot.is-correct { border-color: var(--status-ok, #10b981); background: rgba(16, 185, 129, 0.12); }
      .pbq-slot.is-wrong   { border-color: var(--status-crit, #f43f5e); background: rgba(244, 63, 94, 0.12); }
      .pbq-slot-drop { min-height: 36px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 5px 10px; border-radius: 8px; border: 1px dashed var(--border-strong); background: var(--bg-surface); font-family: var(--font-mono); font-size: 12px; }

      .cert-scroll-x { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: 10px; }

      .ops-mobile-dock {
        display: none; position: fixed; left: 0; right: 0; bottom: 0; z-index: 9920;
        background: var(--bg-surface, #0f172a); border-top: 1px solid var(--border-strong);
        padding: 6px 8px calc(6px + env(safe-area-inset-bottom, 0px));
        box-shadow: 0 -6px 24px rgba(2, 6, 23, 0.25); justify-content: space-around; align-items: center; gap: 4px;
      }
      .ops-mobile-dock button { flex: 1; min-height: 44px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 1px solid transparent; border-radius: 10px; background: transparent; color: var(--text-secondary); font-size: 10.5px; font-weight: 750; cursor: pointer; padding: 4px 2px; touch-action: manipulation; }
      .ops-mobile-dock button .dock-ico { font-size: 16px; line-height: 1; }
      .ops-mobile-dock button:hover, .ops-mobile-dock button.active { color: var(--accent-primary); background: rgba(14, 165, 233, 0.12); border-color: rgba(14, 165, 233, 0.35); }
      html[data-cert-dock-preview="1"] .ops-mobile-dock { display: flex; }
      html[data-cert-dock-preview="1"] body { padding-bottom: 68px; }

      @media (max-width: 1024px) { .crk-grid-4, .crk-grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      @media (max-width: 767px) {
        html.ops-cert-dock-on[data-cert-dock="1"] .ops-mobile-dock { display: flex; }
        html.ops-cert-dock-on[data-cert-dock="1"] #mobileBottomNav { display: none !important; }
        html.ops-cert-dock-on[data-cert-dock="1"] body { padding-bottom: calc(68px + env(safe-area-inset-bottom, 0px)); }
        html[data-cert-dock-preview="1"] #mobileBottomNav { display: none !important; }
        .crk-grid-2, .crk-grid-3, .pbq-slots { grid-template-columns: 1fr; }
        .trl-subtabs, .avc-pills, .avc-depth-pills, .air-tabs { flex-wrap: nowrap !important; overflow-x: auto; -webkit-overflow-scrolling: touch; padding-bottom: 4px; max-width: 100%; }
        table { display: block; overflow-x: auto; -webkit-overflow-scrolling: touch; max-width: 100%; }
      }
      @media (max-width: 639px) {
        .crk-grid-4 { grid-template-columns: 1fr; }
        input[type="text"], input[type="search"], input[type="password"], input[type="number"], select, textarea { font-size: 16px !important; }
        html[data-cert-touch="1"] .crk-btn, html[data-cert-touch="1"] .pbq-token, html[data-cert-touch="1"] .avc-opt, html[data-cert-touch="1"] .trl-stab { min-height: 44px; }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureMobileDock() {
    if (document.getElementById('opsMobileCertDock')) return;
    const dock = document.createElement('nav');
    dock.id = 'opsMobileCertDock';
    dock.className = 'ops-mobile-dock';
    dock.setAttribute('aria-label', 'Mobile Quick Navigation');
    dock.innerHTML = `
      <button type="button" data-dock-go="ops-home"><span class="dock-ico">🏠</span><span>Home</span></button>
      <button type="button" data-dock-go="kb-video-academy"><span class="dock-ico">🎬</span><span>Videos</span></button>
      <button type="button" data-dock-go="itil-cmd"><span class="dock-ico">🎓</span><span>ITIL 4</span></button>
      <button type="button" data-dock-go="ai-copilot"><span class="dock-ico">✨</span><span>AI Tutor</span></button>
      <button type="button" data-dock-go="top"><span class="dock-ico">⬆️</span><span>Top</span></button>
    `;
    dock.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.dockGo;
        if (target === 'top') {
          document.getElementById('moduleStage')?.scrollTo({ top: 0, behavior: 'smooth' });
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        if (target === 'ai-copilot') {
          if (window.OpsCopilot?.open) window.OpsCopilot.open('', 'tutor');
          else window.OpsModules?.open?.('itil-ai-router');
          return;
        }
        if (target === 'itil-cmd') {
          const preferred = ['cert-readiness-command', 'cert-itil4-mocks', 'cert-itil4-blueprint', 'cert-exam-engine', MODULE_ID];
          const hit = preferred.find((id) => window.OpsModules?.isLoaded?.(id));
          window.OpsModules?.open?.(hit || MODULE_ID);
          return;
        }
        window.OpsModules?.open?.(target);
      });
    });
    document.body.appendChild(dock);
  }

  function syncDockContext(modId) {
    const id = String(modId || window.OpsModules?.getActiveId?.() || '');
    const isStudyView = id === 'kb-video-academy' || id.startsWith('cert-') || id === MODULE_ID;
    document.documentElement.classList.toggle('ops-cert-dock-on', isStudyView);
  }

  function applyGlobalPreferences(prefsIn) {
    const prefs = prefsIn || loadPrefs();
    document.documentElement.dataset.certScale = prefs.textScale || 'md';
    document.documentElement.dataset.certDock = prefs.mobileDock ? '1' : '0';
    document.documentElement.dataset.certTouch = prefs.touchTargets ? '1' : '0';
    document.documentElement.dataset.certDockPreview = prefs.forceDockPreview ? '1' : '0';
    ensureMobileDock();
    syncDockContext();
  }

  function mountSlotLab(container, config) {
    if (!container || !config) return null;
    const tokens = Array.isArray(config.tokens) ? config.tokens : [];
    const slots = Array.isArray(config.slots) ? config.slots : [];
    const state = { selectedTokenId: null, placed: {}, graded: false };
    const tokenById = (id) => tokens.find((t) => t.id === id);

    function render() {
      const usedSet = new Set(Object.values(state.placed).filter(Boolean));
      const score = slots.reduce((n, s) => n + (state.placed[s.id] === s.expectedTokenId ? 1 : 0), 0);

      container.innerHTML = `
        <div class="pbq-engine">
          <div style="font-size:12px;color:var(--text-secondary);">
            <strong>How to interact:</strong> On <strong>Phone/Tablet</strong>, tap a tile below, then tap a target slot. On <strong>Desktop</strong>, drag-and-drop OR click-to-place. Tap a filled slot to clear it.
          </div>
          <div class="pbq-bank" role="list" aria-label="Answer Tiles">
            ${tokens.map((t) => {
              const isUsed = !config.allowReuse && usedSet.has(t.id);
              const isSel = state.selectedTokenId === t.id;
              return `<button type="button" class="pbq-token ${isSel ? 'selected' : ''} ${isUsed ? 'used' : ''}" draggable="${!isUsed}" data-pbq-tok="${esc(t.id)}" aria-pressed="${isSel}">${esc(t.label)}</button>`;
            }).join('')}
          </div>
          <div class="pbq-slots">
            ${slots.map((s) => {
              const placedId = state.placed[s.id] || '';
              const placedTok = tokenById(placedId);
              const ok = state.graded && placedId === s.expectedTokenId;
              const bad = state.graded && placedId !== s.expectedTokenId;
              return `
                <div class="pbq-slot ${ok ? 'is-correct' : ''} ${bad ? 'is-wrong' : ''}" data-pbq-slot="${esc(s.id)}">
                  <div style="font-weight:750;font-size:12.5px;">${esc(s.prompt)}</div>
                  <div class="pbq-slot-drop">
                    <span>${placedTok ? esc(placedTok.label) : (state.selectedTokenId ? 'Tap here to place selected tile…' : 'Drop or tap tile…')}</span>
                    ${placedTok ? `<span style="font-size:10.5px;opacity:0.7;">✕</span>` : ''}
                  </div>
                  ${state.graded && bad ? `<div style="font-size:11px;color:var(--status-ok);">Expected: <strong>${esc(tokenById(s.expectedTokenId)?.label || s.expectedTokenId)}</strong>${s.rationale ? ` — ${esc(s.rationale)}` : ''}</div>` : ''}
                  ${state.graded && ok && s.rationale ? `<div style="font-size:11px;color:var(--status-ok);">✓ ${esc(s.rationale)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="crk-btn primary" data-pbq-grade="1">✓ Check Answers</button>
              <button type="button" class="crk-btn" data-pbq-reset="1">↻ Reset Lab</button>
            </div>
            ${state.graded
              ? `<span class="crk-badge ${score === slots.length ? 'crk-b-ok' : 'crk-b-warn'}">SCORE: ${score}/${slots.length} (${Math.round((score / Math.max(1, slots.length)) * 100)}%)</span>`
              : `<span style="font-size:11.5px;color:var(--text-muted);">${Object.values(state.placed).filter(Boolean).length}/${slots.length} slots filled</span>`}
          </div>
        </div>
      `;

      container.querySelectorAll('[data-pbq-tok]').forEach((btn) => {
        const tid = btn.dataset.pbqTok;
        btn.addEventListener('click', () => { state.graded = false; state.selectedTokenId = state.selectedTokenId === tid ? null : tid; render(); });
        btn.addEventListener('dragstart', (e) => { state.selectedTokenId = tid; e.dataTransfer?.setData('text/plain', tid); });
      });

      container.querySelectorAll('[data-pbq-slot]').forEach((slotEl) => {
        const sid = slotEl.dataset.pbqSlot;
        const assign = (tid) => {
          if (!tid) return;
          state.graded = false;
          if (!config.allowReuse) Object.keys(state.placed).forEach((k) => { if (state.placed[k] === tid) delete state.placed[k]; });
          state.placed[sid] = tid;
          state.selectedTokenId = null;
          render();
        };
        slotEl.addEventListener('click', () => {
          if (state.selectedTokenId) assign(state.selectedTokenId);
          else if (state.placed[sid]) { state.graded = false; delete state.placed[sid]; render(); }
        });
        slotEl.addEventListener('dragover', (e) => { e.preventDefault(); slotEl.classList.add('drag-over'); });
        slotEl.addEventListener('dragleave', () => slotEl.classList.remove('drag-over'));
        slotEl.addEventListener('drop', (e) => { e.preventDefault(); slotEl.classList.remove('drag-over'); assign(e.dataTransfer?.getData('text/plain') || state.selectedTokenId); });
      });

      container.querySelector('[data-pbq-grade]')?.addEventListener('click', () => {
        state.graded = true;
        const finalScore = slots.reduce((n, s) => n + (state.placed[s.id] === s.expectedTokenId ? 1 : 0), 0);
        config.onGraded?.({ score: finalScore, total: slots.length, passed: finalScore === slots.length });
        render();
      });
      container.querySelector('[data-pbq-reset]')?.addEventListener('click', () => {
        state.placed = {}; state.selectedTokenId = null; state.graded = false; render();
      });
    }

    render();
    return { reset: () => { state.placed = {}; state.selectedTokenId = null; state.graded = false; render(); } };
  }

  function renderUI() {
    if (!activeContainer) return;
    const prefs = loadPrefs();
    const dev = getDeviceInfo();
    const viewportContent = document.querySelector('meta[name="viewport"]')?.getAttribute('content') || '';
    const zoomFixed = !/maximum-scale=1/i.test(viewportContent);
    const loadedCount = ROADMAP_PARTS.filter((p) => window.OpsModules?.isLoaded?.(p.id) || p.id === MODULE_ID).length;

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">📱 Part 51 (v2.0): ITIL 4 Cross-Device Responsive Shell &amp; Touch Kit</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-ok">PURE ITIL 4 + APP SUPPORT</span>
              <span class="crk-badge crk-b-info">${esc(dev.tier.toUpperCase())} · ${dev.width}×${dev.height}</span>
              <span class="crk-badge ${zoomFixed ? 'crk-b-ok' : 'crk-b-warn'}">${zoomFixed ? '✓ PINCH-ZOOM ON' : 'ZOOM LOCKED'}</span>
            </div>
          </div>
          <div class="crk-card-body">
            <div class="crk-grid-4">
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">ACTIVE DEVICE</div><strong style="font-size:15px;text-transform:capitalize;">${esc(dev.tier)} (${esc(dev.orientation)})</strong></div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">INPUT MODE</div><strong style="font-size:15px;">${dev.coarse ? '👆 Touch + Mouse' : '🖱️ Mouse + Keys'}</strong></div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">ITIL 4 SUITE</div><strong style="font-size:15px;">${loadedCount} / ${ROADMAP_PARTS.length} Parts</strong></div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">TARGET EXAM</div><strong style="font-size:14px;">ITIL 4 Foundation</strong></div>
            </div>

            <div class="crk-grid-2">
              <div style="padding:12px;border-radius:11px;background:var(--bg-elevated);display:flex;flex-direction:column;gap:10px;">
                <strong>⚙️ Phone &amp; Tablet Study Controls</strong>
                <label style="display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;"><span>Mobile Thumb-Zone Bottom Dock (&lt;768px)</span><input type="checkbox" id="crkDockChk" ${prefs.mobileDock ? 'checked' : ''} /></label>
                <label style="display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;"><span>44px Touch Targets &amp; Anti-Zoom 16px Inputs</span><input type="checkbox" id="crkTouchChk" ${prefs.touchTargets ? 'checked' : ''} /></label>
                <label style="display:flex;justify-content:space-between;align-items:center;gap:10px;cursor:pointer;"><span>Preview Mobile Bottom Dock on Desktop</span><input type="checkbox" id="crkPreviewChk" ${prefs.forceDockPreview ? 'checked' : ''} /></label>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <span>Study Text Size:</span>
                  <div style="display:flex;gap:5px;">
                    ${['sm', 'md', 'lg'].map((sz) => `<button type="button" class="crk-btn ${prefs.textScale === sz ? 'primary' : ''}" style="padding:5px 11px;" data-crk-scale="${sz}">${sz.toUpperCase()}</button>`).join('')}
                  </div>
                </div>
              </div>

              <div style="padding:12px;border-radius:11px;background:var(--bg-elevated);display:flex;flex-direction:column;gap:6px;">
                <strong>🎓 Pure ITIL 4 + Application Support Suite (Parts 51–${50 + ROADMAP_PARTS.length})</strong>
                <div style="display:flex;flex-direction:column;gap:5px;">
                  ${ROADMAP_PARTS.map((p) => {
                    const ready = Boolean(window.OpsModules?.isLoaded?.(p.id) || p.id === MODULE_ID);
                    return `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding:5px 8px;border-radius:7px;background:var(--bg-surface);">
                        <span><strong>P${p.part}</strong> · ${esc(p.name)}</span>
                        <button type="button" class="crk-btn ${ready ? 'ok' : ''}" style="padding:2px 8px;font-size:10.5px;" data-crk-go="${p.id}" ${ready ? '' : 'disabled'}>${ready ? 'Open →' : 'Missing'}</button>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="crk-card">
          <div class="crk-card-head">
            <span>🧪 Quick Touch/Drag Warmup — ITIL 4 Core Application Support Definitions</span>
            <span class="crk-badge crk-b-info">Phone &amp; Desktop Verified</span>
          </div>
          <div class="crk-card-body"><div id="crkDemoPbqMount"></div></div>
        </section>
      </div>
    `;

    activeContainer.querySelector('#crkDockChk')?.addEventListener('change', (e) => { savePrefs({ mobileDock: e.target.checked }); renderUI(); });
    activeContainer.querySelector('#crkTouchChk')?.addEventListener('change', (e) => { savePrefs({ touchTargets: e.target.checked }); renderUI(); });
    activeContainer.querySelector('#crkPreviewChk')?.addEventListener('change', (e) => { savePrefs({ forceDockPreview: e.target.checked }); renderUI(); });
    activeContainer.querySelectorAll('[data-crk-scale]').forEach((b) => b.addEventListener('click', () => { savePrefs({ textScale: b.dataset.crkScale }); renderUI(); }));
    activeContainer.querySelectorAll('[data-crk-go]').forEach((b) => b.addEventListener('click', () => window.OpsModules?.open?.(b.dataset.crkGo)));

    mountSlotLab(activeContainer.querySelector('#crkDemoPbqMount'), {
      tokens: [
        { id: 'inc',  label: 'Incident' },
        { id: 'prob', label: 'Problem' },
        { id: 'ke',   label: 'Known Error' },
        { id: 'req',  label: 'Service Request' }
      ],
      slots: [
        { id: 's1', prompt: 'An unplanned interruption to an application or reduction in its quality', expectedTokenId: 'inc', rationale: 'Restored as quickly as possible by Incident Management.' },
        { id: 's2', prompt: 'A cause, or potential cause, of one or more application incidents', expectedTokenId: 'prob', rationale: 'Investigated by Problem Management to reduce incident likelihood and impact.' },
        { id: 's3', prompt: 'A problem that has been analyzed (often with a workaround) but NOT yet resolved', expectedTokenId: 'ke', rationale: 'Tracked in the KEDB under Error Control until permanently fixed.' },
        { id: 's4', prompt: 'A pre-defined, user-initiated request for standard access, info, or action', expectedTokenId: 'req', rationale: 'Fulfilled via standardized self-service workflows in Service Request Management.' }
      ],
      onGraded: (res) => activeCtx?.toast?.(res.passed ? '✅ 4/4! ITIL 4 Touch & Drag Lab Engine verified.' : `Scored ${res.score}/${res.total} — review rationales below.`)
    });
  }

  fixViewportMeta();
  injectGlobalResponsiveStyles();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => applyGlobalPreferences(loadPrefs()));
  else applyGlobalPreferences(loadPrefs());
  window.OpsBus?.on?.('module:mounted', (p) => syncDockContext(p?.id));

  window.OpsCertKit = {
    version: '2.0-itil4-responsive',
    HUB_ID,
    ROADMAP_PARTS,
    registerModule: registerCertModule,
    mountSlotLab,
    getDeviceInfo,
    getPrefs: loadPrefs,
    setPrefs: savePrefs,
    esc
  };

  registerCertModule({
    part: '51',
    id: MODULE_ID,
    file: 'sys-cert-responsive-kit.js',
    hub: HUB_ID,
    icon: '📱',
    name: 'Responsive Shell & Touch Lab Kit',
    ai: false,
    roles: ['specialist', 'lead', 'exec'],
    desc: 'Phone/tablet/desktop responsive upgrades, pinch-zoom fix, mobile quick-dock & touch-safe ITIL 4 lab engine.'
  }, {
    mount(container, ctx) {
      activeContainer = container;
      activeCtx = ctx;
      lastTier = getDeviceInfo().tier;
      renderUI();
      if (!onResizeBound) {
        onResizeBound = () => {
          if (!activeContainer) return;
          const nextTier = getDeviceInfo().tier;
          if (nextTier !== lastTier) { lastTier = nextTier; renderUI(); }
        };
        window.addEventListener('resize', onResizeBound);
      }
    },
    unmount() {
      if (onResizeBound) { window.removeEventListener('resize', onResizeBound); onResizeBound = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();