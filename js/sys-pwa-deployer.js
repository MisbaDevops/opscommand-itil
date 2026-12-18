/* ==========================================================================
   PART 50: OpsCommand 360 — Offline PWA, Backup & Deployment Suite (50/50)
   File: js/sys-pwa-deployer.js
   Exposes: window.OpsDeployer (alias: window.OpsPWA) — Hub 8: 5/5 FINALE
   Registers: OpsModules.register('sys-pwa-deployer', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '50')?.id) ||
    'sys-pwa-deployer';
  const VAULT_NS = 'sys_pwa_deployer';
  const LS_KEY = 'ops360_deployer_v1';

  const KNOWN_VAULT_NAMESPACES = [
    'ops_profile',
    'ops_notes',
    'ops_ai_gateway',
    'itil_cab_bridge',
    'itil_kedb_bridge',
    'itil_kb_drafts',
    'lead_coaching_bridge',
    'academy_studio_v1',
    'kb_sop_studio',
    'kb_rag_copilot',
    'kb_incident_sim',
    'kb_itil_drills',
    'sys_floating_copilot',
    'sys_workflow_automator',
    'sys_report_publisher',
    'sys_ux_accessibility',
    'sys_pwa_deployer'
  ];

  const CORE_APIS = [
    { key: 'OpsModules',              label: 'Part 01 Master Shell' },
    { key: 'OpsVault',                label: 'Part 02 Encrypted Vault' },
    { key: 'OpsAI',                   label: 'Part 03 AI Gateway' },
    { key: 'OpsBus',                  label: 'Part 04 Event Bus' },
    { key: 'OpsGuard',                label: 'Part 05 Security Guard' },
    { key: 'OpsKB',                   label: 'Part 41 Dual-Track KB' },
    { key: 'OpsRAG',                  label: 'Part 42 In-Browser RAG' },
    { key: 'OpsIncidentSim',          label: 'Part 43 Outage Simulator' },
    { key: 'OpsDrills',               label: 'Part 44 ITIL & De-Esc Lab' },
    { key: 'OpsAcademy',              label: 'Part 45 Video Studio (12x)' },
    { key: 'OpsCopilot',              label: 'Part 46 Floating Copilot' },
    { key: 'OpsAutomator',            label: 'Part 47 Rule Automator' },
    { key: 'OpsPublisher',            label: 'Part 48 Report Publisher' },
    { key: 'OpsWallboard',            label: 'Part 49 NOC & WCAG Studio' },
    { key: 'OpsDeployer',             label: 'Part 50 PWA & Deployer' },
    { key: 'OpsExamEngine',           label: 'Part 52 ITIL 4 Exam Engine' },
    { key: 'OpsITIL4Mocks',            label: 'Part 54 ITIL 4 Mock Exams' },
    { key: 'OpsCertCommand',          label: 'Part 60 Cert Command Hub' }
  ];

  const SECRET_FIELD_RE = /^(apiKey|apikey|token|gistToken|pat|secret|password|supadataKey|supadata|geminiKey|groqKey|openrouterKey|openaiKey|anthropicKey|bearer)$/i;
  const SECRET_LS_KEY_RE = /^(ops360_ai_router_cfg|ops360_gist_sync_cfg|ops360_transcript_src_cfg|aipm_transcript_fetch_cfg)/i;

  function redactSecretsDeep(val, keyHint = '', counters = { redacted: 0 }) {
    if (typeof val === 'string') {
      if (SECRET_FIELD_RE.test(keyHint) && val.trim()) {
        counters.redacted++;
        return '[REDACTED_SECRET]';
      }
      return val;
    }
    if (Array.isArray(val)) {
      return val.map((item) => redactSecretsDeep(item, keyHint, counters));
    }
    if (val && typeof val === 'object') {
      const out = {};
      Object.entries(val).forEach(([k, v]) => {
        if ((keyHint === 'keys' || keyHint === 'apiKeys' || k === 'apiKey' || SECRET_FIELD_RE.test(k)) && typeof v === 'string' && v.trim()) {
          counters.redacted++;
          out[k] = '[REDACTED_SECRET]';
        } else {
          out[k] = redactSecretsDeep(v, k, counters);
        }
      });
      return out;
    }
    return val;
  }

  function sanitizeLocalStorageBackupValue(key, rawValue, counters) {
    if (rawValue == null) return rawValue;
    if (!SECRET_LS_KEY_RE.test(key) && !/(api_?key|token|secret|password)/i.test(key)) {
      return rawValue;
    }
    try {
      const parsed = JSON.parse(rawValue);
      if (parsed && typeof parsed === 'object') {
        return JSON.stringify(redactSecretsDeep(parsed, key, counters));
      }
    } catch {}
    if (String(rawValue).trim()) {
      counters.redacted++;
      return '[REDACTED_SECRET]';
    }
    return rawValue;
  }

  function isLeadAuthorized() {
    const user = window.OpsModules?.getUser?.() || window.OpsAuth?.getUser?.();
    return Boolean(user && user.role === 'lead');
  }

  function guardDeployerAction(ctx, perm = 'ticket:bulk_actions', msg = 'Team Lead permissions required for deployment or restore actions.') {
    if (window.OpsGuard?.guardAction) {
      if (window.OpsGuard.guardAction(perm, msg)) return true;
    } else if (isLeadAuthorized()) {
      return true;
    }
    ctx?.toast?.(`🔒 Read-only: ${msg}`);
    return false;
  }

  /* ------------------------------------------------------------------------
     1. HOISTED RUNTIME STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let deferredInstallPrompt = null;
  let installListenerWired = false;

  let store = {
    appName: 'OpsCommand 360',
    shortName: 'OpsCmd360',
    version: '1.0.0-GA',
    themeColor: '#0ea5e9',
    bgColor: '#050a14',
    swCacheName: 'opscommand360-v1-ga',
    lastBackupAt: '',
    lastAuditAt: '',
    lastAuditScore: 0
  };

  const ui = {
    tab: 'readiness',      // 'readiness' | 'pwa' | 'backup' | 'deploy'
    codePreview: 'sw',     // 'sw' | 'manifest' | 'icon' | 'html'
    deployTarget: 'lan',   // 'lan' | 'github' | 'netlify' | 'vercel' | 'docker'
    hubFilter: 'ALL',
    auditResult: null,
    swStatus: { supported: 'serviceWorker' in navigator, registered: false, state: 'Checking…', cacheCount: 0 },
    storageEst: { usageMB: 0, quotaMB: 0, lsKB: 0, lsKeys: 0 },
    restorePreview: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS / LIGHT / DARK CSS (pwa- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('pwa-styles')) return;
    const style = document.createElement('style');
    style.id = 'pwa-styles';
    style.textContent = `
      .pwa-wrap { display: flex; flex-direction: column; gap: 18px; max-width: 1460px; margin: 0 auto; }
      .pwa-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 20px 24px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .pwa-header h2 { margin: 0 0 5px; font-size: 20px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .pwa-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
      .pwa-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      .pwa-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 13px; }
      .pwa-stat {
        padding: 15px 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim);
      }
      .pwa-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .pwa-stat-val { font-family: var(--font-display); font-size: 22px; font-weight: 800; margin: 4px 0 2px; }
      .pwa-stat-sub { font-size: 11.5px; color: var(--text-secondary); }

      .pwa-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .pwa-tab {
        padding: 8px 15px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .pwa-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .pwa-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .pwa-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden;
      }
      .pwa-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 13px 18px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 13.5px; font-weight: 700;
      }
      .pwa-card-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 13px; }

      .pwa-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; align-items: start; }
      .pwa-mod-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 9px; }

      .pwa-mod-tile {
        padding: 10px 12px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 8px;
        cursor: pointer; transition: border-color 140ms ease, transform 140ms var(--ease-spring);
      }
      .pwa-mod-tile:hover { border-color: var(--accent-primary); transform: translateY(-1px); }
      .pwa-mod-tile.live { border-left: 3px solid var(--status-ok); }
      .pwa-mod-tile.pending { border-left: 3px solid var(--status-warn); opacity: 0.85; }

      .pwa-code {
        margin: 0; padding: 13px 15px; border-radius: 11px;
        background: #070d19; color: #e2e8f0; border: 1px solid rgba(56, 189, 248, 0.25);
        font-family: var(--font-mono); font-size: 11.5px; line-height: 1.55;
        overflow-x: auto; max-height: 410px; overflow-y: auto; white-space: pre;
      }

      .pwa-input, .pwa-select {
        width: 100%; padding: 8px 11px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; outline: none;
      }
      .pwa-input:focus, .pwa-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.16);
      }

      .pwa-btn {
        display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 9px;
        border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary);
        font-size: 12px; font-weight: 650; cursor: pointer; white-space: nowrap;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .pwa-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); }
      .pwa-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .pwa-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; box-shadow: var(--accent-glow); }
      .pwa-btn.ok      { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .pwa-btn.danger  { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.42); color: var(--status-crit); }
      .pwa-btn.sm      { padding: 4px 8px; font-size: 11px; border-radius: 7px; }

      .pwa-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10.5px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .pwa-b-ok    { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .pwa-b-warn  { background: rgba(245, 158, 11, 0.20); color: var(--status-warn); }
      .pwa-b-crit  { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .pwa-b-info  { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .pwa-b-ai    { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .pwa-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .pwa-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .pwa-bar-fill  { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 260ms ease; }

      .pwa-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

      @media (max-width: 980px) {
        .pwa-grid-2 { grid-template-columns: 1fr; }
      }
      @media (max-width: 760px) {
        .pwa-header { padding: 15px; }
        .pwa-header h2 { font-size: 17px; }
        .pwa-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .pwa-row-2 { grid-template-columns: 1fr; }
        .pwa-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .pwa-tabs::-webkit-scrollbar { display: none; }
        .pwa-tab { flex-shrink: 0; white-space: nowrap; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE & UTILITY HELPERS
     ------------------------------------------------------------------------ */
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function copyText(text) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(String(text || '')).catch(() => {});
    }
  }

  function isSecureOriginForPwa() {
    const proto = window.location.protocol;
    const host = window.location.hostname;
    return proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    let saved = null;
    if (window.OpsVault) {
      try { saved = await window.OpsVault.ns(VAULT_NS).get('deployer_state_v1'); } catch {}
    }
    if (!saved) {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch {}
    }
    if (saved && typeof saved === 'object') {
      store = { ...store, ...saved };
    }
  }

  async function persist() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(store)); } catch {}
    if (window.OpsVault) {
      try { await window.OpsVault.ns(VAULT_NS).set('deployer_state_v1', store, { pinned: true }); } catch {}
    }
  }

  /* ------------------------------------------------------------------------
     4. 50-MODULE LIVE RELEASE AUDIT & DIAGNOSTIC SUITE
     ------------------------------------------------------------------------ */
  function isModuleRegistered(mod) {
    const om = window.OpsModules;
    if (!om || !mod) return false;
    if (typeof om.isLoaded === 'function' && om.isLoaded(mod.id)) return true;
    if (typeof om.has === 'function' && om.has(mod.id)) return true;
    if (typeof om.isRegistered === 'function' && om.isRegistered(mod.id)) return true;
    if (om.registry instanceof Map && om.registry.has(mod.id)) return true;
    if (om.registry && typeof om.registry === 'object' && om.registry[mod.id]) return true;
    if (om._registry instanceof Map && om._registry.has(mod.id)) return true;
    if (om.handlers && om.handlers[mod.id]) return true;
    if (mod.loaded === true || mod.status === 'live') return true;
    // Fallback: inspect sidebar DOM badge if manifest doesn't expose internal map
    const navEl = document.querySelector(`[data-module="${mod.id}"], [data-module-id="${mod.id}"], [data-id="${mod.id}"]`);
    if (navEl && (navEl.classList.contains('is-live') || navEl.querySelector('.dot-live, .status-live'))) return true;
    return false;
  }

  function discoverLocalAssets() {
    const set = new Set(['./', './index.html', './manifest.webmanifest', './opscommand-icon.svg']);
    document.querySelectorAll('link[rel="stylesheet"][href]').forEach((lnk) => {
      const href = lnk.getAttribute('href') || '';
      if (href && !/^https?:\/\//i.test(href) && !href.startsWith('data:')) {
        set.add(href.startsWith('./') ? href : `./${href.replace(/^\//, '')}`);
      }
    });
    document.querySelectorAll('script[src]').forEach((sc) => {
      const src = sc.getAttribute('src') || '';
      if (src && !/^https?:\/\//i.test(src) && !src.startsWith('data:')) {
        set.add(src.startsWith('./') ? src : `./${src.replace(/^\//, '')}`);
      }
    });
    return Array.from(set);
  }

  function run50ModuleAudit() {
    const manifest = (window.OpsModules?.manifest || []).slice().sort((a, b) => Number(a.part) - Number(b.part));
    const localAssets = discoverLocalAssets();
    const loadedScriptCount = document.querySelectorAll('script[src]').length;

    const moduleRows = manifest.map((m) => {
      const live = isModuleRegistered(m);
      return {
        part: String(m.part).padStart(2, '0'),
        id: m.id,
        title: m.title || m.name || m.id,
        hub: m.hub || m.group || `Hub ${Math.ceil(Number(m.part) / 7)}`,
        icon: m.icon || '◆',
        live
      };
    });

    const effectiveLive = moduleRows.filter((r) => r.live).length;

    const apiChecks = CORE_APIS.map((a) => ({
      ...a,
      ok: Boolean(window[a.key])
    }));
    const apisOk = apiChecks.filter((a) => a.ok).length;

    const academy12 = [
      'OpsAcadCore', 'OpsAcadSyllabus', 'OpsAcadVideosITIL', 'OpsAcadVideosSRE',
      'OpsAcadSync', 'OpsAcadPlayer', 'OpsAcadPlaylist', 'OpsAcadPicks',
      'OpsAcadChapters', 'OpsAcadNotes', 'OpsAcadTutor', 'OpsAcademy'
    ].every((k) => Boolean(window[k]));

    const secureOrigin = isSecureOriginForPwa();
    const checks = [
      { id: 'REL-01', name: `${manifest.length}-Module Manifest Integrity`, pass: manifest.length >= 50 && effectiveLive >= manifest.length, detail: `${effectiveLive}/${manifest.length} modules actively registered in OpsModules shell.` },
      { id: 'REL-02', name: `Core Cross-Hub API Bridge (${apiChecks.length}x)`, pass: apisOk === apiChecks.length, detail: `${apisOk}/${apiChecks.length} core platform APIs online across Hubs 1–9.` },
      { id: 'REL-03', name: 'Part 45 Video Studio (12 Modules)', pass: academy12,                   detail: academy12 ? 'All 12 Cinema Studio + 3-Month/12-Week Roadmap modules online.' : 'One or more Part 45 sub-modules missing.' },
      { id: 'REL-04', name: 'Local Asset Pre-Cache Inventory',   pass: localAssets.length >= 10,    detail: `Auto-discovered ${localAssets.length} local HTML/CSS/JS assets for offline Service Worker caching.` },
      { id: 'REL-05', name: 'PWA Secure Context (HTTPS/Local)',  pass: secureOrigin,                detail: secureOrigin ? `Running on PWA-ready origin (${window.location.origin}).` : `Opened via ${window.location.protocol} — serve via localhost or HTTPS to activate Service Worker & YouTube embeds.` },
      { id: 'REL-06', name: 'Vault & Offline Storage Ready',     pass: Boolean(window.OpsVault),    detail: window.OpsVault ? 'IndexedDB OpsVault + localStorage dual persistence active.' : 'localStorage fallback active.' }
    ];

    const passedChecks = checks.filter((c) => c.pass).length;
    const score = Math.round((passedChecks / checks.length) * 100);

    const result = {
      auditedAt: new Date().toISOString(),
      score,
      passedChecks,
      totalChecks: checks.length,
      manifestTotal: manifest.length,
      liveCount: effectiveLive,
      apisOk,
      apisTotal: apiChecks.length,
      academy12,
      localAssetCount: localAssets.length,
      secureOrigin,
      checks,
      apiChecks,
      moduleRows
    };

    ui.auditResult = result;
    store.lastAuditAt = result.auditedAt;
    store.lastAuditScore = score;
    persist();
    window.OpsGuard?.log?.('deployer:audit', `${manifest.length}-Module Release Audit completed -> ${score}% (${passedChecks}/${checks.length} checks, ${apisOk}/${apiChecks.length} APIs).`, 'info');
    return result;
  }

  /* ------------------------------------------------------------------------
     5. AUTO-DISCOVERED PWA ARTIFACT GENERATORS (MANIFEST / SW.JS / SVG ICON)
     ------------------------------------------------------------------------ */
  function generateManifestJson() {
    return JSON.stringify({
      name: `${store.appName} — ITIL v4 & SRE Command Platform`,
      short_name: store.shortName,
      description: '50-module offline-first ITIL v4, Technical Product Support, SRE Observability, AI Copilot & 3-Month Video Learning Studio.',
      start_url: './index.html',
      scope: './',
      display: 'standalone',
      orientation: 'any',
      theme_color: store.themeColor,
      background_color: store.bgColor,
      categories: ['productivity', 'developer', 'education', 'business'],
      icons: [
        { src: './opscommand-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
      ],
      shortcuts: [
        { name: 'AI Video Learning Studio', short_name: 'Academy', url: './index.html#kb-video-academy' },
        { name: 'Floating AI Copilot',      short_name: 'Copilot', url: './index.html#sys-floating-copilot' },
        { name: '24/7 NOC Wallboard',       short_name: 'NOC TV',  url: './index.html#sys-ux-accessibility' }
      ]
    }, null, 2);
  }

  function generateServiceWorkerJs() {
    const assets = discoverLocalAssets();
    const assetLines = assets.map((a) => `  '${a.replace(/'/g, "\\'")}'`).join(',\n');
    return `/* ==========================================================================
   OpsCommand 360 — Offline PWA Service Worker (${store.version})
   Generated by Part 50 (sys-pwa-deployer.js) • Save as ./sw.js in project root
   ========================================================================== */
const CACHE_NAME = '${store.swCacheName}';
const PRECACHE_URLS = [
${assetLines}
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Always bypass external APIs (OpenAI, Gemini, YouTube IFrame/RSS, CORS proxies)
  if (url.origin !== self.location.origin) return;

  // Stale-While-Revalidate for local HTML / CSS / JS assets
  event.respondWith(
    caches.match(req).then((cached) => {
      const netFetch = fetch(req)
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached || caches.match('./index.html'));
      return cached || netFetch;
    })
  );
});
`;
  }

  function generateAppIconSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f172a"/>
      <stop offset="55%" stop-color="#1e1b4b"/>
      <stop offset="100%" stop-color="${store.themeColor}"/>
    </linearGradient>
    <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#a855f7"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="168" fill="none" stroke="url(#ring)" stroke-width="26" stroke-dasharray="840 160" stroke-linecap="round"/>
  <circle cx="256" cy="256" r="112" fill="rgba(15,23,42,0.72)" stroke="#38bdf8" stroke-width="8"/>
  <text x="256" y="276" text-anchor="middle" fill="#f8fafc" font-family="Segoe UI,system-ui,sans-serif" font-size="94" font-weight="900">360</text>
  <text x="256" y="328" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-size="26" font-weight="800" letter-spacing="4">OPSCOMMAND</text>
</svg>`;
  }

  function generateHeadSnippet() {
    return `<!-- Add inside <head> of index.html for Full Installable PWA Support -->
<link rel="manifest" href="./manifest.webmanifest" />
<link rel="icon" type="image/svg+xml" href="./opscommand-icon.svg" />
<meta name="theme-color" content="${store.themeColor}" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="${store.shortName}" />`;
  }

  /* ------------------------------------------------------------------------
     6. LIVE SERVICE WORKER & STORAGE INSPECTOR
     ------------------------------------------------------------------------ */
  async function inspectEnvironment() {
    // 1. localStorage footprint
    let lsBytes = 0;
    let lsKeys = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        const v = localStorage.getItem(k) || '';
        lsBytes += (k.length + v.length) * 2;
        lsKeys++;
      }
    } catch {}
    ui.storageEst.lsKB = Math.round(lsBytes / 1024);
    ui.storageEst.lsKeys = lsKeys;

    // 2. IndexedDB / Quota API estimate
    if (navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        ui.storageEst.usageMB = Number(((est.usage || 0) / (1024 * 1024)).toFixed(2));
        ui.storageEst.quotaMB = Math.round((est.quota || 0) / (1024 * 1024));
      } catch {}
    }

    // 3. Service Worker status
    if (!('serviceWorker' in navigator)) {
      ui.swStatus = { supported: false, registered: false, state: 'Unsupported', cacheCount: 0 };
      return;
    }
    if (!isSecureOriginForPwa()) {
      ui.swStatus = { supported: true, registered: false, state: 'Needs localhost/HTTPS', cacheCount: 0 };
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration('./');
      const cacheKeys = typeof caches !== 'undefined' ? await caches.keys() : [];
      ui.swStatus = {
        supported: true,
        registered: Boolean(reg),
        state: reg?.active ? 'ACTIVE & CACHING' : reg?.installing ? 'INSTALLING' : reg ? 'REGISTERED' : 'Not registered yet',
        cacheCount: cacheKeys.length
      };
    } catch {
      ui.swStatus = { supported: true, registered: false, state: 'Unavailable', cacheCount: 0 };
    }
  }

  async function registerLiveServiceWorker() {
    if (!('serviceWorker' in navigator)) return { ok: false, msg: 'Service Workers are not supported in this browser.' };
    if (!isSecureOriginForPwa()) {
      return { ok: false, msg: 'Opened via file:// — run "python -m http.server 8080" and open http://localhost:8080/index.html first.' };
    }
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      await inspectEnvironment();
      window.OpsGuard?.log?.('deployer:sw_registered', `Registered Service Worker ./sw.js (scope: ${reg.scope}).`, 'info');
      return { ok: true, msg: '✅ Registered ./sw.js — offline caching is now active!' };
    } catch (err) {
      return { ok: false, msg: `⚠️ Save the generated sw.js in your root folder first (${err.message}).` };
    }
  }

  async function unregisterAndPurgeSw() {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      await inspectEnvironment();
      return { ok: true, msg: '🧹 Unregistered Service Workers and purged offline caches.' };
    } catch (err) {
      return { ok: false, msg: `⚠️ Could not purge caches: ${err.message}` };
    }
  }

  /* ------------------------------------------------------------------------
     7. ZERO-LOSS FULL PLATFORM BACKUP & RESTORE (LOCALSTORAGE + OPSVAULT)
     ------------------------------------------------------------------------ */
  async function exportFullBackup() {
    const lsDump = {};
    const counters = { redacted: 0 };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        // Scrub API keys, GitHub PATs & Supadata tokens before serialization
        lsDump[k] = sanitizeLocalStorageBackupValue(k, localStorage.getItem(k), counters);
      }
    } catch {}

    const vaultDump = {};
    if (window.OpsVault) {
      if (typeof window.OpsVault.listAll === 'function') {
        try {
          const all = await window.OpsVault.listAll();
          (all?.records || []).forEach((rec) => {
            if (!rec || !rec.ns || !rec.key) return;
            if (!vaultDump[rec.ns]) vaultDump[rec.ns] = {};
            vaultDump[rec.ns][rec.key] = redactSecretsDeep(rec.value, rec.key, counters);
          });
        } catch {}
      }
      if (typeof window.OpsVault.ns === 'function') {
        for (const ns of KNOWN_VAULT_NAMESPACES) {
          if (vaultDump[ns]) continue;
          try {
            const items = await window.OpsVault.ns(ns).list();
            if (Array.isArray(items) && items.length) {
              vaultDump[ns] = {};
              for (const item of items) {
                if (item?.key) vaultDump[ns][item.key] = redactSecretsDeep(item.value, item.key, counters);
              }
            }
          } catch {}
        }
      }
    }

    const bundle = {
      schema: 'opscommand360-backup-v1',
      version: store.version,
      exportedAt: new Date().toISOString(),
      origin: window.location.origin,
      redactedSecretFields: counters.redacted,
      localStorageKeys: Object.keys(lsDump).length,
      vaultNamespaces: Object.keys(vaultDump).length,
      localStorage: lsDump,
      opsVault: vaultDump
    };

    store.lastBackupAt = bundle.exportedAt;
    await persist();
    window.OpsGuard?.log?.('deployer:backup', `Exported Zero-Loss Platform Backup (${bundle.localStorageKeys} LS keys, ${bundle.vaultNamespaces} Vault namespaces).`, 'info');
    return bundle;
  }

  async function importFullBackup(bundle) {
    if (!bundle || bundle.schema !== 'opscommand360-backup-v1') {
      throw new Error('File is not a valid OpsCommand 360 backup (.json).');
    }
    let lsRestored = 0;
    let vaultRestored = 0;

    if (bundle.localStorage && typeof bundle.localStorage === 'object') {
      Object.entries(bundle.localStorage).forEach(([k, v]) => {
        try {
          if (typeof v === 'string') {
            localStorage.setItem(k, v);
            lsRestored++;
          }
        } catch {}
      });
    }

    if (bundle.opsVault && typeof bundle.opsVault === 'object' && window.OpsVault?.ns) {
      for (const [ns, kv] of Object.entries(bundle.opsVault)) {
        if (!kv || typeof kv !== 'object') continue;
        const nsApi = window.OpsVault.ns(ns);
        for (const [k, val] of Object.entries(kv)) {
          try {
            await nsApi.set(k, val, { pinned: true });
            vaultRestored++;
          } catch {}
        }
      }
    }

    window.OpsGuard?.log?.('deployer:restore', `Restored Platform Backup (${lsRestored} LS keys, ${vaultRestored} Vault items).`, 'warn');
    return { lsRestored, vaultRestored };
  }

  /* ------------------------------------------------------------------------
     8. DEPLOYMENT TARGET CONFIGS (LAN MOBILE / GITHUB / NETLIFY / VERCEL / DOCKER)
     ------------------------------------------------------------------------ */
  function getDeployPreset(target) {
    const map = {
      lan: {
        title: 'Local Desktop + Phone Testing Over Wi-Fi (Zero Build Tools)',
        filename: 'start-local-server.txt',
        steps: [
          'Open PowerShell / Terminal inside your project folder (e.g. F:\\opscommand-itil).',
          'Run the Python or Node server bound to 0.0.0.0 so both your PC and mobile phone on the same Wi-Fi can connect.',
          'Open http://localhost:8080/index.html on PC (enables native YouTube embeds + Service Worker), or http://<YOUR-PC-IP>:8080/index.html on mobile.'
        ],
        code: `# Option A: Python 3 (Zero installs needed on Windows/macOS/Linux)
cd F:\\opscommand-itil
python -m http.server 8080 --bind 0.0.0.0

# Option B: Node.js npx serve
npx serve -s . -l 8080

# Find your PC LAN IP on Windows (to test on mobile phone):
ipconfig | findstr /i "IPv4"`
      },
      github: {
        title: 'GitHub Pages (100% Free HTTPS + Auto PWA Installable)',
        filename: 'deploy-github-pages.sh',
        steps: [
          'Save manifest.webmanifest, sw.js, and opscommand-icon.svg in your repo root.',
          'Push your folder to a GitHub repository (main branch).',
          'Go to Repo Settings → Pages → Deploy from Branch (main / root) → Save. Live HTTPS URL activates in ~60 seconds.'
        ],
        code: `git init
git add .
git commit -m "Release OpsCommand 360 v1.0 GA (50/50 Modules + Offline PWA)"
git branch -M main
git remote add origin https://github.com/<YOUR-USER>/opscommand-360.git
git push -u origin main`
      },
      netlify: {
        title: 'Netlify Zero-Config Deploy (netlify.toml)',
        filename: 'netlify.toml',
        steps: [
          'Save netlify.toml in your project root alongside index.html.',
          'Drag-and-drop your entire folder onto https://app.netlify.com/drop (instant HTTPS PWA) or connect your Git repo.'
        ],
        code: `[build]
  publish = "."

[[headers]]
  for = "/sw.js"
  [headers.values]
    Cache-Control = "no-cache, no-store, must-revalidate"
    Service-Worker-Allowed = "/"

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "SAMEORIGIN"
    X-Content-Type-Options = "nosniff"
    Referrer-Policy = "strict-origin-when-cross-origin"`
      },
      vercel: {
        title: 'Vercel Edge Static Deploy (vercel.json)',
        filename: 'vercel.json',
        steps: [
          'Save vercel.json in your project root.',
          'Run "npx vercel --prod" inside F:\\opscommand-itil for an instant global HTTPS edge URL.'
        ],
        code: `{
  "cleanUrls": true,
  "headers": [
    {
      "source": "/sw.js",
      "headers": [
        { "key": "Cache-Control", "value": "no-cache, no-store, must-revalidate" }
      ]
    },
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" }
      ]
    }
  ]
}`
      },
      docker: {
        title: 'Self-Hosted Enterprise Container (Dockerfile — Nginx Alpine)',
        filename: 'Dockerfile',
        steps: [
          'Save Dockerfile in your project root.',
          'Build and run the lightweight (~25MB) Nginx Alpine image on any internal VPC, Kubernetes pod, or corporate intranet.'
        ],
        code: `FROM nginx:1.27-alpine
COPY . /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]

# Build & Run:
# docker build -t opscommand360:1.0 .
# docker run -d -p 8080:80 --name opscommand360 opscommand360:1.0`
      }
    };
    return map[target] || map.lan;
  }

  function exportReleaseCertificateMd(aud) {
    return [
      `# OpsCommand 360 — ${aud.manifestTotal}-Module GA Release Readiness Certificate`,
      `**Version:** ${store.version} | **Audited:** ${new Date(aud.auditedAt).toLocaleString()} | **Score:** ${aud.score}% (${aud.passedChecks}/${aud.totalChecks})`,
      `**Origin:** ${window.location.origin || window.location.protocol}`,
      '',
      `## Automated Verification Checks`,
      ...aud.checks.map((c) => `- [${c.pass ? 'x' : ' '}] **${c.id} — ${c.name}:** ${c.detail}`),
      '',
      `## Core Cross-Hub APIs (${aud.apisOk}/${aud.apisTotal})`,
      ...aud.apiChecks.map((a) => `- ${a.ok ? '✅' : '⚠️'} \`window.${a.key}\` — ${a.label}`),
      '',
      `## ${aud.manifestTotal}-Module Manifest Summary`,
      `Total Manifest Modules: **${aud.manifestTotal}** | Local Pre-Cache Assets Discovered: **${aud.localAssetCount}**`,
      '',
      `---`,
      `_Generated offline by Part 50: OpsCommand 360 PWA & Deployment Suite._`
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     9. MAIN UI RENDERER (4 SUB-TABS)
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    await inspectEnvironment();
    if (!activeContainer) return;
    run50ModuleAudit();
    const aud = ui.auditResult;
    const isReadOnly = !isLeadAuthorized();

    activeContainer.innerHTML = `
      <div class="pwa-wrap">
        <!-- HEADER -->
        <section class="pwa-header">
          <div>
            <h2>
              🚀 Offline PWA, Backup &amp; Deployment Suite
              <span class="pwa-badge pwa-b-ok">HUB 8 • 5/5 FINALE</span>
              <span class="pwa-badge pwa-b-ai">${aud.liveCount} / ${aud.manifestTotal} PLATFORM LIVE</span>
            </h2>
            <p>Audit all ${aud.manifestTotal} OpsCommand 360 modules, generate an auto-discovered offline PWA (<code>sw.js</code> + <code>manifest.webmanifest</code>), back up <strong>OpsVault</strong> (with automatic secret redaction), and deploy anywhere.</p>
          </div>
          <div class="pwa-toolbar">
            ${deferredInstallPrompt ? `<button type="button" class="btn-primary" id="pwaInstallNativeBtn">📲 Install Desktop / Mobile App</button>` : ''}
            <button type="button" class="btn-secondary" id="pwaQuickBackupBtn">💾 Full Vault Backup .json</button>
            <button type="button" class="btn-secondary" id="pwaExportCertBtn">📜 Release Cert .md</button>
            <button type="button" class="btn-primary" id="pwaRunAuditTopBtn">🧪 Run ${aud.manifestTotal}-Module Audit</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="pwa-stats">
          <div class="pwa-stat">
            <div class="pwa-stat-lbl">Release Readiness</div>
            <div class="pwa-stat-val" style="color:${aud.score >= 83 ? 'var(--status-ok)' : 'var(--status-warn)'};">${aud.score}%</div>
            <div class="pwa-stat-sub">${aud.passedChecks}/${aud.totalChecks} GA gates passed</div>
          </div>
          <div class="pwa-stat">
            <div class="pwa-stat-lbl">${aud.manifestTotal}-Module Platform</div>
            <div class="pwa-stat-val" style="color:var(--accent-primary);">${aud.liveCount} / ${aud.manifestTotal}</div>
            <div class="pwa-stat-sub">${aud.apisOk}/${aud.apisTotal} core cross-hub APIs live</div>
          </div>
          <div class="pwa-stat">
            <div class="pwa-stat-lbl">Service Worker PWA</div>
            <div class="pwa-stat-val" style="font-size:16px;margin-top:7px;color:${ui.swStatus.registered ? 'var(--status-ok)' : 'var(--status-info)'};">${esc(ui.swStatus.state)}</div>
            <div class="pwa-stat-sub">${aud.localAssetCount} local assets auto-discovered</div>
          </div>
          <div class="pwa-stat">
            <div class="pwa-stat-lbl">Browser Vault Storage</div>
            <div class="pwa-stat-val">${ui.storageEst.lsKB} KB</div>
            <div class="pwa-stat-sub">${ui.storageEst.lsKeys} LS keys${ui.storageEst.quotaMB ? ` • ${ui.storageEst.usageMB}/${ui.storageEst.quotaMB}MB IDB` : ''}</div>
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="pwa-tabs">
          <button type="button" class="pwa-tab ${ui.tab === 'readiness' ? 'active' : ''}" data-pwa-tab="readiness">🏁 ${aud.manifestTotal}-Module GA Readiness</button>
          <button type="button" class="pwa-tab ${ui.tab === 'pwa' ? 'active' : ''}" data-pwa-tab="pwa">📱 Offline PWA &amp; Service Worker</button>
          <button type="button" class="pwa-tab ${ui.tab === 'backup' ? 'active' : ''}" data-pwa-tab="backup">💾 Zero-Loss Backup &amp; Restore</button>
          <button type="button" class="pwa-tab ${ui.tab === 'deploy' ? 'active' : ''}" data-pwa-tab="deploy">☁️ Cloud &amp; Mobile LAN Deploy</button>
        </div>

        ${ui.tab === 'readiness' ? renderReadinessTab(aud) : ''}
        ${ui.tab === 'pwa' ? renderPwaTab(aud) : ''}
        ${ui.tab === 'backup' ? renderBackupTab() : ''}
        ${ui.tab === 'deploy' ? renderDeployTab() : ''}
      </div>
    `;

    wireEvents(ctx, aud);
  }

  /* ------------------------------------------------------------------------
     TAB 1: 50-MODULE GA READINESS & 8-HUB MATRIX
     ------------------------------------------------------------------------ */
  function renderReadinessTab(aud) {
    const hubs = ['ALL', ...Array.from(new Set(aud.moduleRows.map((m) => m.hub)))];
    const visibleMods = ui.hubFilter === 'ALL'
      ? aud.moduleRows
      : aud.moduleRows.filter((m) => m.hub === ui.hubFilter);

    return `
      <div style="display:flex;flex-direction:column;gap:15px;">
        <div class="pwa-grid-2">
          <!-- AUTOMATED RELEASE GATES -->
          <section class="pwa-card">
            <div class="pwa-card-head">
              <span>🧪 Automated GA Release Gates (${aud.passedChecks}/${aud.totalChecks})</span>
              <span class="pwa-badge ${aud.score >= 83 ? 'pwa-b-ok' : 'pwa-b-warn'}">${aud.score}% READY</span>
            </div>
            <div class="pwa-card-body" style="gap:8px;">
              <div class="pwa-bar-track"><div class="pwa-bar-fill" style="width:${aud.score}%;"></div></div>
              ${aud.checks.map((c) => `
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:9px 11px;border-radius:10px;background:var(--bg-elevated);border-left:3px solid ${c.pass ? 'var(--status-ok)' : 'var(--status-warn)'};font-size:12px;">
                  <div>
                    <strong>${esc(c.id)}: ${esc(c.name)}</strong>
                    <div style="color:var(--text-secondary);font-size:11.5px;margin-top:2px;">${esc(c.detail)}</div>
                  </div>
                  <span class="pwa-badge ${c.pass ? 'pwa-b-ok' : 'pwa-b-warn'}">${c.pass ? 'PASS' : 'ACTION'}</span>
                </div>
              `).join('')}
            </div>
          </section>

          <!-- CORE CROSS-HUB API BRIDGE -->
          <section class="pwa-card">
            <div class="pwa-card-head">
              <span>🔌 Core Cross-Hub API Bridge (${aud.apisOk}/${aud.apisTotal})</span>
              <span class="pwa-badge ${aud.apisOk === aud.apisTotal ? 'pwa-b-ok' : 'pwa-b-warn'}">${aud.apisOk === aud.apisTotal ? 'ALL ONLINE' : 'CHECK SCRIPTS'}</span>
            </div>
            <div class="pwa-card-body" style="gap:6px;max-height:390px;overflow-y:auto;">
              ${aud.apiChecks.map((a) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 11px;border-radius:9px;background:var(--bg-elevated);font-size:12px;">
                  <div>
                    <code style="color:var(--accent-primary);font-weight:700;">window.${esc(a.key)}</code>
                    <span style="color:var(--text-secondary);margin-left:6px;">${esc(a.label)}</span>
                  </div>
                  <span class="pwa-badge ${a.ok ? 'pwa-b-ok' : 'pwa-b-crit'}">${a.ok ? 'ONLINE' : 'MISSING'}</span>
                </div>
              `).join('')}
            </div>
          </section>
        </div>

        <!-- INTERACTIVE MODULE INVENTORY -->
        <section class="pwa-card">
          <div class="pwa-card-head">
            <span>🏛️ Complete ${aud.manifestTotal}-Module Platform Directory (Click Any Module to Launch)</span>
            <select id="pwaHubFltSel" class="pwa-select" style="width:auto;min-width:170px;padding:5px 10px;">
              ${hubs.map((h) => `<option value="${esc(h)}" ${ui.hubFilter === h ? 'selected' : ''}>${h === 'ALL' ? `All Hubs (${aud.moduleRows.length})` : esc(h)}</option>`).join('')}
            </select>
          </div>
          <div class="pwa-card-body">
            <div class="pwa-mod-grid">
              ${visibleMods.map((m) => `
                <div class="pwa-mod-tile ${m.live ? 'live' : 'pending'}" role="button" tabindex="0" data-pwa-open="${esc(m.id)}" title="Open Part ${esc(m.part)}: ${esc(m.title)}">
                  <div style="min-width:0;display:flex;align-items:center;gap:8px;">
                    <span class="pwa-badge pwa-b-info" style="font-size:10px;">P${esc(m.part)}</span>
                    <div style="min-width:0;">
                      <div style="font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.icon)} ${esc(m.title)}</div>
                      <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);">${esc(m.id)}</div>
                    </div>
                  </div>
                  <span style="font-size:11px;color:var(--accent-primary);font-weight:800;flex-shrink:0;">↗</span>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TAB 2: OFFLINE PWA BUNDLE GENERATOR & LIVE SW REGISTRATION
     ------------------------------------------------------------------------ */
  function renderPwaTab(aud) {
    const codeMap = {
      sw:       { label: 'sw.js (Auto-Discovered Pre-Cache)', filename: 'sw.js',                mime: 'application/javascript', content: generateServiceWorkerJs() },
      manifest: { label: 'manifest.webmanifest',              filename: 'manifest.webmanifest', mime: 'application/manifest+json', content: generateManifestJson() },
      icon:     { label: 'opscommand-icon.svg',               filename: 'opscommand-icon.svg',  mime: 'image/svg+xml', content: generateAppIconSvg() },
      html:     { label: 'index.html <head> PWA Tags',        filename: 'pwa-head-tags.html',   mime: 'text/html', content: generateHeadSnippet() }
    };
    const activeDoc = codeMap[ui.codePreview] || codeMap.sw;

    return `
      <div class="pwa-grid-2">
        <!-- LEFT: APP IDENTITY & LIVE SERVICE WORKER CONTROLS -->
        <section class="pwa-card">
          <div class="pwa-card-head">
            <span>⚙️ PWA Identity &amp; Live Service Worker Engine</span>
            <span class="pwa-badge ${ui.swStatus.registered ? 'pwa-b-ok' : 'pwa-b-info'}">${esc(ui.swStatus.state)}</span>
          </div>
          <div class="pwa-card-body">
            ${!aud.secureOrigin ? `
              <div style="padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.38);font-size:12px;line-height:1.5;">
                ⚠️ <strong>Opened via <code>file://</code>:</strong> You can download all 3 PWA files right now, then serve via <code>python -m http.server 8080</code> (<code>http://localhost:8080</code>) or HTTPS to register <code>sw.js</code> and install the app!
              </div>
            ` : ''}

            <div class="pwa-row-2">
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">App Name</label>
                <input type="text" id="pwaAppNameInp" class="pwa-input" value="${esc(store.appName)}" ${isLeadAuthorized() ? '' : 'disabled'} />
              </div>
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Short Name (Home Screen)</label>
                <input type="text" id="pwaShortNameInp" class="pwa-input" value="${esc(store.shortName)}" ${isLeadAuthorized() ? '' : 'disabled'} />
              </div>
            </div>

            <div class="pwa-row-2">
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">SW Cache Key (Bump on Release)</label>
                <input type="text" id="pwaCacheNameInp" class="pwa-input" style="font-family:var(--font-mono);" value="${esc(store.swCacheName)}" ${isLeadAuthorized() ? '' : 'disabled'} />
              </div>
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Theme Color</label>
                <input type="color" id="pwaThemeColInp" class="pwa-input" style="height:37px;padding:3px;" value="${esc(store.themeColor)}" ${isLeadAuthorized() ? '' : 'disabled'} />
              </div>
            </div>

            <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
              <strong style="font-size:12px;">1-Click Download Required Root Files (Place next to <code>index.html</code>)</strong>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="pwa-btn primary sm" id="pwaDlSwBtn">⬇ sw.js (${aud.localAssetCount} files)</button>
                <button type="button" class="pwa-btn sm" id="pwaDlManBtn">⬇ manifest.webmanifest</button>
                <button type="button" class="pwa-btn sm" id="pwaDlIconBtn">⬇ opscommand-icon.svg</button>
              </div>
            </div>

            <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
              <strong style="font-size:12px;">Live Browser Registration Controls</strong>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="pwa-btn ok sm" id="pwaRegSwBtn" ${isLeadAuthorized() ? '' : 'disabled title="Team Lead only"'}>⚡ Register ./sw.js Now</button>
                <button type="button" class="pwa-btn danger sm" id="pwaPurgeSwBtn" ${isLeadAuthorized() ? '' : 'disabled title="Team Lead only"'}>🧹 Unregister &amp; Clear Caches</button>
              </div>
            </div>
          </div>
        </section>

        <!-- RIGHT: AUTO-GENERATED CODE INSPECTOR -->
        <section class="pwa-card">
          <div class="pwa-card-head">
            <span>🧾 Auto-Generated Artifact Preview</span>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button type="button" class="pwa-btn sm ${ui.codePreview === 'sw' ? 'primary' : ''}" data-pwa-code="sw">sw.js</button>
              <button type="button" class="pwa-btn sm ${ui.codePreview === 'manifest' ? 'primary' : ''}" data-pwa-code="manifest">manifest</button>
              <button type="button" class="pwa-btn sm ${ui.codePreview === 'icon' ? 'primary' : ''}" data-pwa-code="icon">icon.svg</button>
              <button type="button" class="pwa-btn sm ${ui.codePreview === 'html' ? 'primary' : ''}" data-pwa-code="html">&lt;head&gt;</button>
            </div>
          </div>
          <div class="pwa-card-body">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:12px;color:var(--accent-primary);">${esc(activeDoc.label)}</strong>
              <div style="display:flex;gap:6px;">
                <button type="button" class="pwa-btn sm" id="pwaCopyDocBtn">📋 Copy</button>
                <button type="button" class="pwa-btn primary sm" id="pwaDlDocBtn">⬇ Download ${esc(activeDoc.filename)}</button>
              </div>
            </div>
            <pre class="pwa-code">${esc(activeDoc.content)}</pre>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TAB 3: ZERO-LOSS FULL PLATFORM BACKUP & RESTORE
     ------------------------------------------------------------------------ */
  function renderBackupTab() {
    const prev = ui.restorePreview;
    return `
      <div class="pwa-grid-2">
        <section class="pwa-card">
          <div class="pwa-card-head">
            <span>💾 Export Zero-Loss Platform Snapshot</span>
            <span class="pwa-badge pwa-b-ok">Portable .json</span>
          </div>
          <div class="pwa-card-body">
            <p style="margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.55;">
              Exports every <strong>OpsCommand 360</strong> workspace state in one file: your <strong>Part 45 Kept Video Vault</strong>, timestamped study notes, 12-week syllabus checkboxes, <strong>Part 46 Copilot macros</strong>, <strong>Part 47 ITIL rules</strong>, <strong>Part 48 report archive</strong>, and <strong>Part 49 WCAG settings</strong>.
            </p>
            <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);font-size:12px;display:flex;flex-direction:column;gap:5px;">
              <div><strong>LocalStorage Footprint:</strong> ${ui.storageEst.lsKeys} keys (${ui.storageEst.lsKB} KB)</div>
              <div><strong>Tracked OpsVault Namespaces:</strong> ${KNOWN_VAULT_NAMESPACES.length} namespaces</div>
              <div><strong>Last Export:</strong> ${store.lastBackupAt ? new Date(store.lastBackupAt).toLocaleString() : 'Never backed up yet'}</div>
            </div>
            <div>
              <button type="button" class="btn-primary" id="pwaExportFullBtn">💾 Download Complete OpsCommand 360 Backup (.json)</button>
            </div>
          </div>
        </section>

        <section class="pwa-card">
          <div class="pwa-card-head">
            <span>📥 Restore Backup Snapshot (Migrate Device / Browser)</span>
            <span class="pwa-badge pwa-b-warn">Verified Schema</span>
          </div>
          <div class="pwa-card-body">
            <p style="margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.55;">
              Moving from desktop <code>localhost</code> to your mobile phone, GitHub Pages, or a new laptop? Select a previously exported <code>opscommand360-backup-*.json</code> file below to preview and restore safely.
            </p>
            <label class="pwa-btn" style="${isLeadAuthorized() ? 'cursor:pointer;' : 'opacity:0.5;cursor:not-allowed;'}align-self:flex-start;">
              📂 Choose Backup .json File
              <input type="file" id="pwaRestoreFileInp" accept=".json" hidden ${isLeadAuthorized() ? '' : 'disabled'} />
            </label>

            ${prev ? `
              <div style="padding:12px 14px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--accent-primary);display:flex;flex-direction:column;gap:8px;font-size:12px;">
                <strong style="color:var(--accent-primary);">✓ Valid OpsCommand 360 Backup Ready</strong>
                <div>Exported: <strong>${new Date(prev.exportedAt).toLocaleString()}</strong> &bull; Version: <strong>${esc(prev.version)}</strong></div>
                <div>Contains: <strong>${prev.localStorageKeys}</strong> LocalStorage entries &bull; <strong>${prev.vaultNamespaces}</strong> OpsVault namespaces</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                  <button type="button" class="pwa-btn primary sm" id="pwaConfirmRestoreBtn" ${isLeadAuthorized() ? '' : 'disabled title="Team Lead only"'}>⚡ Restore &amp; Reload Platform</button>
                  <button type="button" class="pwa-btn sm" id="pwaCancelRestoreBtn">Cancel</button>
                </div>
              </div>
            ` : ''}
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TAB 4: CLOUD & MOBILE LAN DEPLOYMENT PLAYBOOKS
     ------------------------------------------------------------------------ */
  function renderDeployTab() {
    const preset = getDeployPreset(ui.deployTarget);
    const targets = [
      { id: 'lan',     label: '📱 Local PC + Mobile LAN' },
      { id: 'github',  label: '🐙 GitHub Pages (Free HTTPS)' },
      { id: 'netlify', label: '⚡ Netlify Drop' },
      { id: 'vercel',  label: '▲ Vercel Edge' },
      { id: 'docker',  label: '🐳 Docker / Nginx' }
    ];

    return `
      <section class="pwa-card">
        <div class="pwa-card-head">
          <span>☁️ Static Cloud &amp; Mobile LAN Deployment Playbooks</span>
          <div style="display:flex;flex-wrap:wrap;gap:5px;">
            ${targets.map((t) => `
              <button type="button" class="pwa-btn sm ${ui.deployTarget === t.id ? 'primary' : ''}" data-dep-target="${t.id}">${t.label}</button>
            `).join('')}
          </div>
        </div>
        <div class="pwa-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong style="font-size:14.5px;">${esc(preset.title)}</strong>
            <div style="display:flex;gap:6px;">
              <button type="button" class="pwa-btn sm" id="pwaCopyDepBtn">📋 Copy Config</button>
              <button type="button" class="pwa-btn primary sm" id="pwaDlDepBtn">⬇ Download ${esc(preset.filename)}</button>
            </div>
          </div>

          <ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:var(--text-secondary);line-height:1.55;">
            ${preset.steps.map((s) => `<li>${esc(s)}</li>`).join('')}
          </ol>

          <pre class="pwa-code">${esc(preset.code)}</pre>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     10. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, aud) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-pwa-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.pwaTab; renderUI(ctx); });
    });

    q('pwaRunAuditTopBtn')?.addEventListener('click', () => {
      const res = run50ModuleAudit();
      ctx.toast(`🧪 ${res.manifestTotal}-Module GA Audit Complete: ${res.score}% (${res.passedChecks}/${res.totalChecks} checks passed)!`);
      renderUI(ctx);
    });

    q('pwaExportCertBtn')?.addEventListener('click', () => {
      const res = run50ModuleAudit();
      downloadFile(exportReleaseCertificateMd(res), `opscommand360-ga-release-cert-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast(`📜 Downloaded ${res.manifestTotal}-Module Release Readiness Certificate (.md)!`);
    });

    q('pwaInstallNativeBtn')?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      ctx.toast(choice?.outcome === 'accepted' ? '🎉 OpsCommand 360 installed as standalone app!' : 'Install dismissed.');
      renderUI(ctx);
    });

    const doFullBackup = async () => {
      const bundle = await exportFullBackup();
      downloadFile(JSON.stringify(bundle, null, 2), `opscommand360-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast(`💾 Exported full backup (${bundle.localStorageKeys} LS keys + ${bundle.vaultNamespaces} Vault namespaces)!`);
      renderUI(ctx);
    };
    q('pwaQuickBackupBtn')?.addEventListener('click', doFullBackup);
    q('pwaExportFullBtn')?.addEventListener('click', doFullBackup);

    // Readiness Tab
    q('pwaHubFltSel')?.addEventListener('change', (e) => { ui.hubFilter = e.target.value; renderUI(ctx); });
    activeContainer.querySelectorAll('[data-pwa-open]').forEach((tile) => {
      const go = () => {
        const modId = tile.dataset.pwaOpen;
        const meta = window.OpsModules?.manifest?.find((m) => m.id === modId);
        const role = (window.OpsModules?.getUser?.() || window.OpsAuth?.getUser?.())?.role;
        if (meta && Array.isArray(meta.roles) && role && !meta.roles.includes(role)) {
          ctx.toast('🔒 Module is restricted for your current role.');
          return;
        }
        window.OpsModules?.open?.(modId);
      };
      tile.addEventListener('click', go);
      tile.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });

    // PWA Tab
    q('pwaAppNameInp')?.addEventListener('change', async (e) => { if (!guardDeployerAction(ctx)) { renderUI(ctx); return; } store.appName = e.target.value.trim() || 'OpsCommand 360'; await persist(); renderUI(ctx); });
    q('pwaShortNameInp')?.addEventListener('change', async (e) => { if (!guardDeployerAction(ctx)) { renderUI(ctx); return; } store.shortName = e.target.value.trim() || 'OpsCmd360'; await persist(); renderUI(ctx); });
    q('pwaCacheNameInp')?.addEventListener('change', async (e) => { if (!guardDeployerAction(ctx)) { renderUI(ctx); return; } store.swCacheName = e.target.value.trim() || 'opscommand360-v1-ga'; await persist(); renderUI(ctx); });
    q('pwaThemeColInp')?.addEventListener('change', async (e) => { if (!guardDeployerAction(ctx)) { renderUI(ctx); return; } store.themeColor = e.target.value; await persist(); renderUI(ctx); });

    activeContainer.querySelectorAll('[data-pwa-code]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.codePreview = btn.dataset.pwaCode; renderUI(ctx); });
    });

    q('pwaDlSwBtn')?.addEventListener('click', () => {
      downloadFile(generateServiceWorkerJs(), 'sw.js', 'application/javascript');
      ctx.toast('⬇ Downloaded sw.js — save next to index.html.');
    });
    q('pwaDlManBtn')?.addEventListener('click', () => {
      downloadFile(generateManifestJson(), 'manifest.webmanifest', 'application/manifest+json');
      ctx.toast('⬇ Downloaded manifest.webmanifest — save next to index.html.');
    });
    q('pwaDlIconBtn')?.addEventListener('click', () => {
      downloadFile(generateAppIconSvg(), 'opscommand-icon.svg', 'image/svg+xml');
      ctx.toast('⬇ Downloaded opscommand-icon.svg — save next to index.html.');
    });

    q('pwaCopyDocBtn')?.addEventListener('click', () => {
      const txt = ui.codePreview === 'sw' ? generateServiceWorkerJs()
        : ui.codePreview === 'manifest' ? generateManifestJson()
        : ui.codePreview === 'icon' ? generateAppIconSvg()
        : generateHeadSnippet();
      copyText(txt);
      ctx.toast('📋 Copied artifact to clipboard!');
    });

    q('pwaDlDocBtn')?.addEventListener('click', () => {
      if (ui.codePreview === 'sw') downloadFile(generateServiceWorkerJs(), 'sw.js', 'application/javascript');
      else if (ui.codePreview === 'manifest') downloadFile(generateManifestJson(), 'manifest.webmanifest', 'application/manifest+json');
      else if (ui.codePreview === 'icon') downloadFile(generateAppIconSvg(), 'opscommand-icon.svg', 'image/svg+xml');
      else downloadFile(generateHeadSnippet(), 'pwa-head-tags.html', 'text/html');
      ctx.toast('⬇ Downloaded artifact!');
    });

    q('pwaRegSwBtn')?.addEventListener('click', async () => {
      if (!guardDeployerAction(ctx, 'ticket:bulk_actions', 'Only Team Lead can register the Service Worker.')) return;
      const r = await registerLiveServiceWorker();
      ctx.toast(r.msg);
      renderUI(ctx);
    });

    q('pwaPurgeSwBtn')?.addEventListener('click', async () => {
      if (!guardDeployerAction(ctx, 'vault:wipe_unpinned', 'Only Team Lead can unregister Service Workers & purge caches.')) return;
      const r = await unregisterAndPurgeSw();
      ctx.toast(r.msg);
      renderUI(ctx);
    });

    // Backup Restore Tab
    q('pwaRestoreFileInp')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !guardDeployerAction(ctx, 'vault:wipe_unpinned', 'Only Team Lead can restore full platform backups.')) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (parsed.schema !== 'opscommand360-backup-v1') throw new Error('Invalid backup schema');
        ui.restorePreview = parsed;
        ctx.toast(`📂 Loaded valid backup from ${new Date(parsed.exportedAt).toLocaleDateString()}. Review and click Restore.`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`⚠️ Could not read backup file: ${err.message}`);
      }
    });

    q('pwaCancelRestoreBtn')?.addEventListener('click', () => { ui.restorePreview = null; renderUI(ctx); });
    q('pwaConfirmRestoreBtn')?.addEventListener('click', async () => {
      if (!ui.restorePreview || !guardDeployerAction(ctx, 'vault:wipe_unpinned', 'Only Team Lead can restore full platform backups.')) return;
      try {
        const res = await importFullBackup(ui.restorePreview);
        ui.restorePreview = null;
        ctx.toast(`✅ Restored ${res.lsRestored} LocalStorage keys & ${res.vaultRestored} Vault items! Reloading…`);
        setTimeout(() => window.location.reload(), 900);
      } catch (err) {
        ctx.toast(`⚠️ Restore failed: ${err.message}`);
      }
    });

    // Deploy Tab
    activeContainer.querySelectorAll('[data-dep-target]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.deployTarget = btn.dataset.depTarget; renderUI(ctx); });
    });

    q('pwaCopyDepBtn')?.addEventListener('click', () => {
      copyText(getDeployPreset(ui.deployTarget).code);
      ctx.toast('📋 Copied deployment config / commands!');
    });

    q('pwaDlDepBtn')?.addEventListener('click', () => {
      const p = getDeployPreset(ui.deployTarget);
      downloadFile(p.code, p.filename, 'text/plain');
      ctx.toast(`⬇ Downloaded ${p.filename}!`);
    });
  }

  /* ------------------------------------------------------------------------
     11. GLOBAL INSTALL PROMPT HOOK, API EXPOSURE & MODULE REGISTRATION
     ------------------------------------------------------------------------ */
  function attachInstallHook() {
    if (installListenerWired) return;
    installListenerWired = true;
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (activeContainer) renderUI(activeCtx);
    });
  }

  const OpsDeployer = {
    run50ModuleAudit,
    discoverLocalAssets,
    generateManifestJson,
    generateServiceWorkerJs,
    generateAppIconSvg,
    registerLiveServiceWorker,
    unregisterAndPurgeSw,
    exportFullBackup,
    importFullBackup
  };
  window.OpsDeployer = OpsDeployer;
  window.OpsPWA = OpsDeployer;

  attachInstallHook();
  hydrate();

  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      attachInstallHook();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();