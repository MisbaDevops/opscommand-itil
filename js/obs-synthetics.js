/* ==========================================================================
   PART 19: OpsCommand 360 — Synthetics & Global Endpoint Ping Monitor (Hub 3)
   File: js/obs-synthetics.js
   Exposes: window.OpsSynthetics (Probe Runner, Global PoP Matrix & SSL Watch)
   Registers: Auto-matches Part 19 manifest ID (fallback: 'obs-synthetics')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '19')?.id) ||
    'obs-synthetics';
  const VAULT_NS = 'obs_synthetics';

  const REGIONS = [
    { id: 'ap-south-1',     code: 'BOM', name: 'Bengaluru / Mumbai', x: 565, y: 158 },
    { id: 'eu-central-1',   code: 'FRA', name: 'Frankfurt (EU)',     x: 418, y: 92  },
    { id: 'us-east-1',      code: 'IAD', name: 'Virginia (US-E)',    x: 222, y: 112 },
    { id: 'us-west-2',      code: 'PDX', name: 'Oregon (US-W)',      x: 132, y: 105 },
    { id: 'ap-northeast-1', code: 'NRT', name: 'Tokyo (AP-NE)',      x: 682, y: 122 },
    { id: 'sa-east-1',      code: 'GRU', name: 'São Paulo (SA)',     x: 278, y: 218 }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED SYNTHETIC PROBES & SSL CERTIFICATES
     ------------------------------------------------------------------------ */
  function buildSeedProbes() {
    const now = Date.now();
    return [
      {
        id: 'SYN-01',
        name: 'Webhook Dispatcher Delivery API',
        service: 'svc-webhook-dispatcher',
        method: 'POST',
        url: 'https://api.opscommand.io/v2/webhooks/dispatch',
        mode: 'simulated', // 'live' | 'simulated'
        status: 'FAIL',
        httpStatus: 504,
        latencyMs: 3120,
        maxLatencyMs: 1200,
        expectedStatus: 200,
        bodyContains: 'delivered',
        uptimePct: 97.42,
        enabled: true,
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        lastRunAt: new Date(now - 90000).toISOString(),
        lastError: 'HTTP 504 Gateway Timeout from BOM-02 & FRA-01 (HikariCP pool exhausted on v4.12.3)',
        history: [215, 228, 240, 232, 260, 490, 1420, 2890, 3040, 3120],
        regions: {
          'ap-south-1':     { status: 'FAIL', dns: 14, tls: 28, ttfb: 3078, total: 3120 },
          'eu-central-1':   { status: 'FAIL', dns: 19, tls: 34, ttfb: 2910, total: 2963 },
          'us-east-1':      { status: 'WARN', dns: 22, tls: 41, ttfb: 1480, total: 1543 },
          'us-west-2':      { status: 'WARN', dns: 25, tls: 44, ttfb: 1320, total: 1389 },
          'ap-northeast-1': { status: 'FAIL', dns: 18, tls: 32, ttfb: 2840, total: 2890 },
          'sa-east-1':      { status: 'WARN', dns: 31, tls: 55, ttfb: 1590, total: 1676 }
        }
      },
      {
        id: 'SYN-02',
        name: 'Okta SAML SSO Callback Health',
        service: 'svc-sso-gateway',
        method: 'POST',
        url: 'https://auth.opscommand.io/sso/saml/callback',
        mode: 'simulated',
        status: 'DEGRADED',
        httpStatus: 401,
        latencyMs: 248,
        maxLatencyMs: 500,
        expectedStatus: 200,
        bodyContains: 'session',
        uptimePct: 99.18,
        enabled: true,
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        lastRunAt: new Date(now - 110000).toISOString(),
        lastError: 'Assertion Failed: Expected HTTP 200, received HTTP 401 (SAML_NAMEID_FORMAT_MISMATCH)',
        history: [142, 155, 149, 162, 188, 210, 224, 238, 241, 248],
        regions: {
          'ap-south-1':     { status: 'FAIL', dns: 12, tls: 26, ttfb: 210, total: 248 },
          'eu-central-1':   { status: 'PASS', dns: 15, tls: 29, ttfb: 144, total: 188 },
          'us-east-1':      { status: 'PASS', dns: 11, tls: 24, ttfb: 132, total: 167 },
          'us-west-2':      { status: 'PASS', dns: 16, tls: 31, ttfb: 158, total: 205 },
          'ap-northeast-1': { status: 'WARN', dns: 18, tls: 34, ttfb: 290, total: 342 },
          'sa-east-1':      { status: 'PASS', dns: 28, tls: 49, ttfb: 196, total: 273 }
        }
      },
      {
        id: 'SYN-03',
        name: 'Datadog Public Status API (Live Fetch)',
        service: 'external-datadog',
        method: 'GET',
        url: 'https://status.datadoghq.com/api/v2/status.json',
        mode: 'live',
        status: 'PASS',
        httpStatus: 200,
        latencyMs: 184,
        maxLatencyMs: 1500,
        expectedStatus: 200,
        bodyContains: 'status',
        uptimePct: 99.99,
        enabled: true,
        linkedCaseId: '',
        linkedCaseNumber: '',
        lastRunAt: new Date(now - 140000).toISOString(),
        lastError: '',
        history: [192, 178, 210, 165, 189, 174, 181, 195, 177, 184],
        regions: {
          'ap-south-1':     { status: 'PASS', dns: 16, tls: 32, ttfb: 136, total: 184 },
          'eu-central-1':   { status: 'PASS', dns: 11, tls: 22, ttfb: 88,  total: 121 },
          'us-east-1':      { status: 'PASS', dns: 8,  tls: 18, ttfb: 54,  total: 80  },
          'us-west-2':      { status: 'PASS', dns: 10, tls: 21, ttfb: 79,  total: 110 },
          'ap-northeast-1': { status: 'PASS', dns: 14, tls: 29, ttfb: 142, total: 185 },
          'sa-east-1':      { status: 'PASS', dns: 24, tls: 45, ttfb: 168, total: 237 }
        }
      },
      {
        id: 'SYN-04',
        name: 'GitHub Public Zen API (Live Fetch)',
        service: 'external-github',
        method: 'GET',
        url: 'https://api.github.com/zen',
        mode: 'live',
        status: 'PASS',
        httpStatus: 200,
        latencyMs: 146,
        maxLatencyMs: 1500,
        expectedStatus: 200,
        bodyContains: '',
        uptimePct: 99.98,
        enabled: true,
        linkedCaseId: '',
        linkedCaseNumber: '',
        lastRunAt: new Date(now - 160000).toISOString(),
        lastError: '',
        history: [164, 152, 148, 171, 139, 155, 144, 150, 141, 146],
        regions: {
          'ap-south-1':     { status: 'PASS', dns: 13, tls: 27, ttfb: 106, total: 146 },
          'eu-central-1':   { status: 'PASS', dns: 9,  tls: 21, ttfb: 76,  total: 106 },
          'us-east-1':      { status: 'PASS', dns: 7,  tls: 16, ttfb: 48,  total: 71  },
          'us-west-2':      { status: 'PASS', dns: 11, tls: 20, ttfb: 72,  total: 103 },
          'ap-northeast-1': { status: 'PASS', dns: 15, tls: 26, ttfb: 118, total: 159 },
          'sa-east-1':      { status: 'PASS', dns: 21, tls: 42, ttfb: 155, total: 218 }
        }
      },
      {
        id: 'SYN-05',
        name: 'Envoy Edge Global Healthz',
        service: 'svc-api-edge',
        method: 'GET',
        url: 'https://edge.opscommand.io/healthz',
        mode: 'simulated',
        status: 'PASS',
        httpStatus: 200,
        latencyMs: 84,
        maxLatencyMs: 350,
        expectedStatus: 200,
        bodyContains: 'ok',
        uptimePct: 99.995,
        enabled: true,
        linkedCaseId: '',
        linkedCaseNumber: '',
        lastRunAt: new Date(now - 60000).toISOString(),
        lastError: '',
        history: [78, 82, 91, 80, 76, 88, 85, 79, 86, 84],
        regions: {
          'ap-south-1':     { status: 'PASS', dns: 8,  tls: 16, ttfb: 60, total: 84  },
          'eu-central-1':   { status: 'PASS', dns: 7,  tls: 15, ttfb: 51, total: 73  },
          'us-east-1':      { status: 'PASS', dns: 6,  tls: 14, ttfb: 44, total: 64  },
          'us-west-2':      { status: 'PASS', dns: 8,  tls: 17, ttfb: 58, total: 83  },
          'ap-northeast-1': { status: 'PASS', dns: 9,  tls: 19, ttfb: 69, total: 97  },
          'sa-east-1':      { status: 'PASS', dns: 16, tls: 31, ttfb: 92, total: 139 }
        }
      },
      {
        id: 'SYN-06',
        name: 'HTTPBin JSON Echo Probe (Live Fetch)',
        service: 'external-httpbin',
        method: 'GET',
        url: 'https://httpbin.org/get',
        mode: 'live',
        status: 'PASS',
        httpStatus: 200,
        latencyMs: 312,
        maxLatencyMs: 2500,
        expectedStatus: 200,
        bodyContains: 'headers',
        uptimePct: 99.85,
        enabled: true,
        linkedCaseId: '',
        linkedCaseNumber: '',
        lastRunAt: new Date(now - 200000).toISOString(),
        lastError: '',
        history: [340, 298, 325, 280, 355, 310, 290, 334, 305, 312],
        regions: {
          'ap-south-1':     { status: 'PASS', dns: 21, tls: 44, ttfb: 247, total: 312 },
          'eu-central-1':   { status: 'PASS', dns: 15, tls: 31, ttfb: 175, total: 221 },
          'us-east-1':      { status: 'PASS', dns: 10, tls: 22, ttfb: 112, total: 144 },
          'us-west-2':      { status: 'PASS', dns: 14, tls: 26, ttfb: 148, total: 188 },
          'ap-northeast-1': { status: 'PASS', dns: 19, tls: 38, ttfb: 230, total: 287 },
          'sa-east-1':      { status: 'PASS', dns: 28, tls: 56, ttfb: 295, total: 379 }
        }
      }
    ];
  }

  function buildSeedCerts() {
    const day = 86400 * 1000;
    const now = Date.now();
    return [
      {
        id: 'CERT-01',
        domain: 'sso.medcoreglobal.io',
        service: 'svc-sso-gateway',
        issuer: 'DigiCert Global G2 TLS RSA SHA256',
        tlsVersion: 'TLS 1.3',
        expiresAt: new Date(now + 9 * day).toISOString(),
        daysLeft: 9,
        sanCount: 4,
        note: 'Rotation ticket REQ-2042 awaiting Dayanidhi approval in Part 12.'
      },
      {
        id: 'CERT-02',
        domain: 'legacy-gateway.heritagebancorp.com',
        service: 'svc-api-edge',
        issuer: 'Sectigo RSA Domain Validation CA',
        tlsVersion: 'TLS 1.2 (Legacy Java 8)',
        expiresAt: new Date(now + 24 * day).toISOString(),
        daysLeft: 24,
        sanCount: 2,
        note: 'Requires intermediate CA bundle pinned for Case #00491795.'
      },
      {
        id: 'CERT-03',
        domain: 'api.opscommand.io',
        service: 'svc-api-edge',
        issuer: 'AWS ACM / Amazon Trust Services',
        tlsVersion: 'TLS 1.3',
        expiresAt: new Date(now + 188 * day).toISOString(),
        daysLeft: 188,
        sanCount: 11,
        note: 'Auto-renewal DNS CNAME verified in Route 53.'
      },
      {
        id: 'CERT-04',
        domain: 'webhooks.acmefintech.com',
        service: 'svc-webhook-dispatcher',
        issuer: 'Let\'s Encrypt R11',
        tlsVersion: 'TLS 1.3',
        expiresAt: new Date(now + 52 * day).toISOString(),
        daysLeft: 52,
        sanCount: 3,
        note: 'Healthy certificate chain; latency caused by upstream HikariCP.'
      },
      {
        id: 'CERT-05',
        domain: 'auth.opscommand.io',
        service: 'svc-sso-gateway',
        issuer: 'AWS ACM / Amazon Trust Services',
        tlsVersion: 'TLS 1.3',
        expiresAt: new Date(now + 241 * day).toISOString(),
        daysLeft: 241,
        sanCount: 5,
        note: 'Dual-cert SAML overlap supported.'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let pollTimer = null;
  let probes = buildSeedProbes();
  let certs = buildSeedCerts();

  const ui = {
    tab: 'probes', // 'probes' | 'regions' | 'ssl' | 'builder'
    statusFilter: 'all',
    search: '',
    selectedProbeId: 'SYN-01',
    selectedRegionId: 'ap-south-1',
    autoPoll: false,
    runningId: null, // single probe ID or 'ALL'
    aiBusy: false,
    aiBrief: null,
    // Builder inputs
    bName: '',
    bService: 'svc-api-edge',
    bMethod: 'GET',
    bUrl: 'https://status.github.com/api/v2/status.json',
    bMode: 'live',
    bExpectedStatus: 200,
    bMaxLatency: 1200,
    bBodyContains: ''
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (syn- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('syn-styles')) return;
    const style = document.createElement('style');
    style.id = 'syn-styles';
    style.textContent = `
      .syn-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .syn-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .syn-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .syn-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .syn-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .syn-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .syn-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .syn-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .syn-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .syn-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .syn-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .syn-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .syn-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .syn-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .syn-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .syn-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .syn-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .syn-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .syn-probe-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
      .syn-probe-card {
        padding: 18px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); display: flex; flex-direction: column; gap: 12px;
        border-left: 4px solid var(--status-ok); flex-shrink: 0; height: auto;
        transition: transform 180ms var(--ease-spring), border-color 150ms ease;
      }
      .syn-probe-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .syn-probe-card.st-FAIL { border-left-color: var(--status-crit); }
      .syn-probe-card.st-DEGRADED { border-left-color: var(--status-warn); }
      .syn-probe-card.st-PAUSED { border-left-color: var(--text-muted); opacity: 0.78; }

      .syn-spark { width: 100%; height: 54px; display: block; overflow: visible; }

      .syn-pop-pills { display: flex; flex-wrap: wrap; gap: 5px; }
      .syn-pop-dot {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px; border-radius: 7px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle);
        font-family: var(--font-mono); font-size: 10.5px; font-weight: 700;
      }

      /* Global Map SVG */
      .syn-map-box {
        padding: 14px; border-radius: 14px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); overflow-x: auto;
      }
      .syn-map-svg { width: 100%; min-width: 680px; height: 280px; display: block; }
      .syn-pop-node { cursor: pointer; }

      .syn-timing-bar {
        display: flex; height: 10px; border-radius: 999px; overflow: hidden;
        background: var(--bg-input); border: 1px solid var(--border-subtle);
      }

      .syn-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .syn-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .syn-table th {
        text-align: left; padding: 11px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .syn-table td { padding: 11px 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }

      .syn-input, .syn-select {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .syn-input:focus, .syn-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }
      .syn-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .syn-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .syn-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .syn-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .syn-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .syn-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .syn-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .syn-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .syn-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .syn-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .syn-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .syn-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 900px) {
        .syn-wrap { gap: 14px; }
        .syn-header { padding: 16px; }
        .syn-header h2 { font-size: 17px; }
        .syn-toolbar { width: 100%; }
        .syn-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .syn-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .syn-stat { padding: 13px 14px; }
        .syn-stat-val { font-size: 20px; }
        .syn-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .syn-tabs::-webkit-scrollbar { display: none; }
        .syn-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .syn-probe-grid, .syn-form-grid { grid-template-columns: 1fr; }
        .syn-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LIVE & SIMULATED PROBE EXECUTION ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function ensureTicketsEngine() {
    if (window.OpsTickets) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'js/itil-ticket-queue.js';
      s.async = true;
      s.onload = () => resolve(Boolean(window.OpsTickets));
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  function synthesizeRegions(baseLatency, overallStatus) {
    const out = {};
    const factors = {
      'ap-south-1': 1.0,
      'eu-central-1': 0.88,
      'us-east-1': 0.72,
      'us-west-2': 0.84,
      'ap-northeast-1': 1.05,
      'sa-east-1': 1.24
    };
    REGIONS.forEach((r) => {
      const f = factors[r.id] || 1;
      const jitter = 0.88 + Math.random() * 0.24;
      const total = Math.max(24, Math.round(baseLatency * f * jitter));
      const dns = Math.max(5, Math.min(45, Math.round(total * 0.08)));
      const tls = Math.max(10, Math.min(85, Math.round(total * 0.16)));
      const ttfb = Math.max(10, total - dns - tls);
      let st = 'PASS';
      if (overallStatus === 'FAIL') st = f >= 0.88 ? 'FAIL' : 'WARN';
      else if (overallStatus === 'DEGRADED') st = r.id === 'ap-south-1' ? 'FAIL' : (f > 1 ? 'WARN' : 'PASS');
      out[r.id] = { status: st, dns, tls, ttfb, total };
    });
    return out;
  }

  async function executeProbe(probe) {
    if (!probe || !probe.enabled) return probe;
    const t0 = performance.now();

    if (probe.mode === 'live') {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6500);
      try {
        const resp = await fetch(probe.url, { method: probe.method || 'GET', signal: ctrl.signal, cache: 'no-store' });
        const text = await resp.text();
        clearTimeout(timer);
        const ms = Math.max(12, Math.round(performance.now() - t0));
        const statusOk = resp.status === Number(probe.expectedStatus || 200);
        const latOk = ms <= Number(probe.maxLatencyMs || 2000);
        const bodyOk = !probe.bodyContains || text.toLowerCase().includes(probe.bodyContains.toLowerCase());

        probe.httpStatus = resp.status;
        probe.latencyMs = ms;
        probe.lastRunAt = new Date().toISOString();
        probe.history = [...(probe.history || []).slice(-9), ms];

        if (statusOk && latOk && bodyOk) {
          probe.status = 'PASS';
          probe.lastError = '';
          probe.uptimePct = Math.min(100, Number((probe.uptimePct * 0.96 + 4.0).toFixed(3)));
        } else if (!statusOk || !bodyOk) {
          probe.status = 'FAIL';
          probe.lastError = !statusOk
            ? `Expected HTTP ${probe.expectedStatus}, got HTTP ${resp.status}`
            : `Body assertion failed: missing "${probe.bodyContains}"`;
          probe.uptimePct = Math.max(80, Number((probe.uptimePct - 0.12).toFixed(2)));
        } else {
          probe.status = 'DEGRADED';
          probe.lastError = `Latency ${ms}ms exceeded threshold ${probe.maxLatencyMs}ms`;
        }
        probe.regions = synthesizeRegions(ms, probe.status);
      } catch (err) {
        clearTimeout(timer);
        const ms = Math.max(20, Math.round(performance.now() - t0));
        probe.httpStatus = 0;
        probe.latencyMs = ms;
        probe.status = 'FAIL';
        probe.lastRunAt = new Date().toISOString();
        probe.lastError = `Browser fetch failed (${err.name === 'AbortError' ? 'Timeout > 6.5s' : err.message}). Switch probe to Simulated Mode if endpoint blocks CORS.`;
        probe.history = [...(probe.history || []).slice(-9), ms];
        probe.regions = synthesizeRegions(ms, 'FAIL');
      }
      return probe;
    }

    // Simulated probe mode (respects Part 16 Datadog spike state if loaded!)
    await new Promise((r) => setTimeout(r, 220 + Math.random() * 180));
    const ddSvc = window.OpsDatadog?.getServiceById?.(probe.service);
    let simulatedStatus = probe.status === 'PAUSED' ? 'PASS' : probe.status;
    let simulatedMs = probe.latencyMs || 150;

    if (ddSvc) {
      const ddLat = Math.round(ddSvc.series.latency[ddSvc.series.latency.length - 1] || 150);
      simulatedMs = Math.max(32, Math.round(ddLat * (0.85 + Math.random() * 0.25)));
      if (ddSvc.spiking || simulatedMs > probe.maxLatencyMs * 1.6) {
        simulatedStatus = 'FAIL';
        probe.httpStatus = 504;
        probe.lastError = `HTTP 504 Gateway Timeout (${simulatedMs}ms) correlated with Part 16 ${ddSvc.name} spike`;
      } else if (probe.service === 'svc-sso-gateway') {
        simulatedStatus = 'DEGRADED';
        probe.httpStatus = 401;
        probe.lastError = 'HTTP 401 SAML_NAMEID_FORMAT_MISMATCH on AP-South probe';
      } else {
        simulatedStatus = 'PASS';
        probe.httpStatus = probe.expectedStatus || 200;
        probe.lastError = '';
      }
    } else {
      simulatedMs = Math.max(28, Math.round(simulatedMs * (0.9 + Math.random() * 0.2)));
      if (simulatedMs > probe.maxLatencyMs) {
        simulatedStatus = probe.httpStatus >= 500 ? 'FAIL' : 'DEGRADED';
      }
    }

    probe.latencyMs = simulatedMs;
    probe.status = simulatedStatus;
    probe.lastRunAt = new Date().toISOString();
    probe.history = [...(probe.history || []).slice(-9), simulatedMs];
    probe.regions = synthesizeRegions(simulatedMs, simulatedStatus);
    return probe;
  }

  function buildMiniSparkSvg(history, maxThreshold, status) {
    const pts = (history && history.length ? history : [100, 110]).slice(-12);
    const w = 360;
    const h = 50;
    const maxV = Math.max(maxThreshold * 1.1, ...pts, 100);
    const color = status === 'FAIL' ? '#f43f5e' : status === 'DEGRADED' ? '#f59e0b' : '#10b981';

    const coords = pts.map((v, i) => {
      const x = pts.length > 1 ? (i / (pts.length - 1)) * w : w / 2;
      const y = h - 6 - (v / maxV) * (h - 12);
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });
    const d = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const area = `${d} L${w},${h - 4} L0,${h - 4} Z`;
    const thY = Number((h - 6 - (Math.min(maxV, maxThreshold) / maxV) * (h - 12)).toFixed(1));
    const gid = 'synG_' + Math.random().toString(36).slice(2, 7);

    return `
      <svg class="syn-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.32" />
            <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="0" y1="${thY}" x2="${w}" y2="${thY}" stroke="#f43f5e" stroke-opacity="0.55" stroke-dasharray="4 4" stroke-width="1" />
        <path d="${area}" fill="url(#${gid})" />
        <path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE, AUTO-POLL & GLOBAL API: window.OpsSynthetics
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedP = await window.OpsVault.ns(VAULT_NS).get('synthetic_probes_v1');
        if (Array.isArray(savedP) && savedP.length) probes = savedP;
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('synthetic_probes_v1', probes, { pinned: true });
    }
    window.OpsBus?.emit('obs:synthetics_updated', {
      total: probes.length,
      failing: probes.filter((p) => p.status === 'FAIL').length
    });
  }

  function syncAutoPoll() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (ui.autoPoll) {
      pollTimer = setInterval(async () => {
        if (!activeContainer || ui.runningId) return;
        for (const p of probes) {
          if (p.enabled) await executeProbe(p);
        }
        await persist();
        if (activeContainer && activeCtx && (ui.tab === 'probes' || ui.tab === 'regions')) {
          renderUI(activeCtx);
        }
      }, 15000);
    }
  }

  const OpsSynthetics = {
    async ready() { await hydrate(); return { probes, certs }; },
    listProbes: () => probes.slice(),
    listCerts: () => certs.slice(),
    runAll: async () => {
      for (const p of probes) {
        if (p.enabled) await executeProbe(p);
      }
      await persist();
      return probes.slice();
    }
  };
  window.OpsSynthetics = OpsSynthetics;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const failCount = probes.filter((p) => p.enabled && p.status === 'FAIL').length;
    const degCount = probes.filter((p) => p.enabled && p.status === 'DEGRADED').length;
    const avgUptime = (probes.reduce((a, b) => a + Number(b.uptimePct || 100), 0) / Math.max(1, probes.length)).toFixed(2);
    const avgLat = Math.round(probes.reduce((a, b) => a + Number(b.latencyMs || 0), 0) / Math.max(1, probes.length));
    const expiringCerts = certs.filter((c) => c.daysLeft <= 30).length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="syn-wrap">
        <!-- HEADER -->
        <section class="syn-header">
          <div>
            <h2>
              🌐 Synthetics &amp; Global Endpoint Ping Monitor
              <span class="syn-badge ${failCount ? 'syn-b-crit' : degCount ? 'syn-b-warn' : 'syn-b-ok'}">
                ${failCount ? `🚨 ${failCount} FAILING PROBE(S)` : degCount ? `⚠️ ${degCount} DEGRADED` : '✓ ALL ENDPOINTS PASSING'}
              </span>
            </h2>
            <p>Live HTTP &amp; multi-region synthetic checks across 6 global PoPs, DNS/TLS/TTFB timing waterfalls, and X.509 SSL certificate watch.</p>
          </div>
          <div class="syn-toolbar">
            <button type="button" class="btn-secondary" id="synAutoPollBtn">${ui.autoPoll ? '⏸ Auto-Poll ON (15s)' : '⏱️ Auto-Poll OFF'}</button>
            <button type="button" class="btn-secondary" id="synExportCsvBtn">⬇ Export SLA .csv</button>
            <button type="button" class="btn-secondary" id="synAiTriageBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing...' : '🤖 AI Availability Triage'}
            </button>
            <button type="button" class="btn-primary" id="synRunAllBtn" ${ui.runningId ? 'disabled' : ''}>
              ${ui.runningId === 'ALL' ? '⏳ Running Sweep...' : '▶ Run All Probes Now'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="syn-stats">
          <div class="syn-stat">
            <div class="syn-stat-lbl">Global Fleet Uptime (30d)</div>
            <div class="syn-stat-val" style="color:${Number(avgUptime) >= 99.5 ? 'var(--status-ok)' : 'var(--status-warn)'};">${avgUptime}%</div>
            <div class="syn-stat-sub">${probes.filter((p) => p.enabled).length} active monitors • 6 PoPs</div>
          </div>
          <div class="syn-stat">
            <div class="syn-stat-lbl">Failing / Degraded Checks</div>
            <div class="syn-stat-val" style="color:${failCount ? 'var(--status-crit)' : degCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${failCount} fail / ${degCount} warn</div>
            <div class="syn-stat-sub">Real-time assertion enforcement</div>
          </div>
          <div class="syn-stat">
            <div class="syn-stat-lbl">Mean Synthetic Latency</div>
            <div class="syn-stat-val" style="color:var(--accent-primary);">${avgLat} ms</div>
            <div class="syn-stat-sub">Across live &amp; simulated probes</div>
          </div>
          <div class="syn-stat">
            <div class="syn-stat-lbl">SSL Certs Expiring ≤ 30d</div>
            <div class="syn-stat-val" style="color:${expiringCerts ? 'var(--status-warn)' : 'var(--status-ok)'};">${expiringCerts}</div>
            <div class="syn-stat-sub">${certs.length} monitored TLS endpoints</div>
          </div>
        </section>

        <!-- AI AVAILABILITY TRIAGE -->
        ${ui.aiBrief ? `
          <section class="syn-card">
            <div class="syn-card-head">
              <span>🤖 AI Regional Availability &amp; SSL Triage Brief <span class="syn-badge syn-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="syn-mini-btn" id="synCopyAiBtn">📋 Copy</button>
                <button type="button" class="syn-mini-btn" id="synCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="syn-card-body">
              <div class="syn-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="syn-tabs">
          <button type="button" class="syn-tab ${ui.tab === 'probes' ? 'active' : ''}" data-syn-tab="probes">📡 Live Probes (${probes.length})</button>
          <button type="button" class="syn-tab ${ui.tab === 'regions' ? 'active' : ''}" data-syn-tab="regions">🌍 Global PoP Matrix (6)</button>
          <button type="button" class="syn-tab ${ui.tab === 'ssl' ? 'active' : ''}" data-syn-tab="ssl">🔐 SSL / TLS Watch (${expiringCerts})</button>
          <button type="button" class="syn-tab ${ui.tab === 'builder' ? 'active' : ''}" data-syn-tab="builder">➕ Probe Builder</button>
        </div>

        ${ui.tab === 'probes' ? renderProbesTab(isReadOnly) : ''}
        ${ui.tab === 'regions' ? renderRegionsTab() : ''}
        ${ui.tab === 'ssl' ? renderSslTab() : ''}
        ${ui.tab === 'builder' ? renderBuilderTab(isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, user, isReadOnly);
    syncAutoPoll();
  }

  function renderProbesTab(isReadOnly) {
    const q = ui.search.trim().toLowerCase();
    const list = probes.filter((p) => {
      const effStatus = p.enabled ? p.status : 'PAUSED';
      if (ui.statusFilter !== 'all' && effStatus !== ui.statusFilter) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.url.toLowerCase().includes(q) || p.service.toLowerCase().includes(q);
    });

    return `
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;flex:1;">
          <input type="search" id="synSearchInp" class="syn-input" style="flex:1;min-width:210px;max-width:360px;" value="${escapeHtml(ui.search)}" placeholder="Search probe name, URL, or service..." />
          ${['all', 'FAIL', 'DEGRADED', 'PASS', 'PAUSED'].map((st) => `
            <button type="button" class="syn-mini-btn" data-syn-filter="${st}"
              style="${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
              ${st === 'all' ? `All (${probes.length})` : st}
            </button>
          `).join('')}
        </div>
        <button type="button" class="syn-mini-btn" id="synResetBtn">↺ Reset Demo Probes</button>
      </div>

      <div class="syn-probe-grid">
        ${list.map((p) => {
          const effSt = p.enabled ? p.status : 'PAUSED';
          const bCls = effSt === 'FAIL' ? 'syn-b-crit' : effSt === 'DEGRADED' ? 'syn-b-warn' : effSt === 'PAUSED' ? 'syn-b-muted' : 'syn-b-ok';
          return `
            <article class="syn-probe-card st-${effSt}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                    <strong>${escapeHtml(p.id)}</strong>
                    <span class="syn-badge ${bCls}">${effSt}</span>
                    <span class="syn-badge ${p.mode === 'live' ? 'syn-b-info' : 'syn-b-muted'}">${p.mode === 'live' ? '⚡ LIVE HTTP' : '🧪 SIMULATED'}</span>
                    <span class="syn-badge syn-b-muted">HTTP ${p.httpStatus || 'ERR'}</span>
                  </div>
                  <h3 style="margin:0;font-size:15px;">${escapeHtml(p.name)}</h3>
                  <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);margin-top:3px;word-break:break-all;">
                    <strong>${escapeHtml(p.method)}</strong> ${escapeHtml(p.url)}
                  </div>
                </div>
                <div style="text-align:right;font-family:var(--font-mono);">
                  <div style="font-size:18px;font-weight:800;color:${p.latencyMs > p.maxLatencyMs ? 'var(--status-crit)' : 'var(--text-primary)'};">${p.latencyMs}ms</div>
                  <div style="font-size:11px;color:var(--text-muted);">SLA ${p.uptimePct}%</div>
                </div>
              </div>

              ${buildMiniSparkSvg(p.history, p.maxLatencyMs, effSt)}

              <div class="syn-pop-pills">
                ${REGIONS.map((r) => {
                  const rd = p.regions?.[r.id] || { status: 'PASS', total: p.latencyMs };
                  const dotCol = rd.status === 'FAIL' ? '#f43f5e' : rd.status === 'WARN' ? '#f59e0b' : '#10b981';
                  return `<span class="syn-pop-dot" title="${escapeHtml(r.name)}: ${rd.total}ms (${rd.status})"><span style="width:6px;height:6px;border-radius:50%;background:${dotCol};"></span>${r.code} ${rd.total}ms</span>`;
                }).join('')}
              </div>

              ${p.lastError ? `
                <div style="padding:8px 11px;border-radius:9px;background:rgba(244,63,94,0.12);border:1px solid rgba(244,63,94,0.32);font-size:12px;color:var(--status-crit);">
                  ⚠️ ${escapeHtml(p.lastError)}
                </div>
              ` : `
                <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">
                  ✓ Assertions passed (Status ${p.expectedStatus} • &lt; ${p.maxLatencyMs}ms${p.bodyContains ? ` • body~"${escapeHtml(p.bodyContains)}"` : ''}) • ${new Date(p.lastRunAt).toLocaleTimeString()}
                </div>
              `}

              <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="syn-mini-btn" data-run-one="${escapeHtml(p.id)}" ${ui.runningId || !p.enabled ? 'disabled' : ''}>
                    ${ui.runningId === p.id ? '⏳' : '▶ Run Now'}
                  </button>
                  <button type="button" class="syn-mini-btn" data-inspect-pop="${escapeHtml(p.id)}">🌍 PoP Waterfall</button>
                  ${!isReadOnly ? `<button type="button" class="syn-mini-btn" data-toggle-probe="${escapeHtml(p.id)}">${p.enabled ? '⏸' : '▶'}</button>` : ''}
                </div>
                <div style="display:flex;gap:6px;">
                  ${p.linkedCaseId ? `<button type="button" class="syn-mini-btn" data-open-case="${escapeHtml(p.linkedCaseId)}">🔎 #${escapeHtml(p.linkedCaseNumber)}</button>` : ''}
                  ${!isReadOnly && (p.status === 'FAIL' || p.status === 'DEGRADED') ? `
                    <button type="button" class="btn-primary" style="padding:5px 11px;font-size:11.5px;" data-spawn-probe-case="${escapeHtml(p.id)}">🎫 Spawn Case</button>
                  ` : ''}
                </div>
              </div>
            </article>
          `;
        }).join('') || `<div class="syn-card"><div class="syn-card-body" style="text-align:center;color:var(--text-muted);">No synthetic probes match this filter.</div></div>`}
      </div>
    `;
  }

  function renderRegionsTab() {
    const p = probes.find((x) => x.id === ui.selectedProbeId) || probes[0];
    return `
      <section class="syn-card">
        <div class="syn-card-head">
          <span>🌍 Global Synthetic PoP Latency Map &amp; DNS / TLS / TTFB Breakdown</span>
          <select id="synRegionProbeSel" class="syn-select" style="width:auto;min-width:260px;padding:6px 11px;font-size:12.5px;">
            ${probes.map((x) => `<option value="${escapeHtml(x.id)}" ${p && x.id === p.id ? 'selected' : ''}>${escapeHtml(x.id)} — ${escapeHtml(x.name)} (${x.status})</option>`).join('')}
          </select>
        </div>
        <div class="syn-card-body">
          <!-- Stylized Global Backbone SVG Map -->
          <div class="syn-map-box">
            <svg class="syn-map-svg" viewBox="0 0 800 265" aria-label="Global PoP Map">
              <!-- Soft Continent Silhouettes -->
              <g fill="currentColor" opacity="0.09">
                <path d="M70,65 Q130,35 235,62 Q265,98 228,132 Q180,154 125,135 Q80,115 70,65 Z" />
                <path d="M232,162 Q285,152 316,196 Q304,248 265,254 Q236,228 232,162 Z" />
                <path d="M372,56 Q445,42 496,72 Q488,112 435,122 Q382,114 372,56 Z" />
                <path d="M388,130 Q442,126 472,174 Q455,232 415,232 Q382,188 388,130 Z" />
                <path d="M495,62 Q615,44 712,86 Q720,148 648,168 Q565,182 508,142 Z" />
                <path d="M625,194 Q686,186 716,224 Q682,250 638,238 Z" />
              </g>
              <!-- Inter-PoP Backbone Arcs -->
              <g stroke="#38bdf8" stroke-opacity="0.28" stroke-width="1.5" fill="none" stroke-dasharray="4 4">
                <path d="M 132 105 Q 175 88 222 112" />
                <path d="M 222 112 Q 320 60 418 92" />
                <path d="M 418 92 Q 492 98 565 158" />
                <path d="M 565 158 Q 628 118 682 122" />
                <path d="M 222 112 Q 252 168 278 218" />
              </g>
              <!-- Regional PoP Pins -->
              ${REGIONS.map((r) => {
                const rd = p?.regions?.[r.id] || { status: 'PASS', total: 100 };
                const col = rd.status === 'FAIL' ? '#f43f5e' : rd.status === 'WARN' ? '#f59e0b' : '#10b981';
                const sel = ui.selectedRegionId === r.id;
                return `
                  <g class="syn-pop-node" data-pick-region="${r.id}">
                    <circle cx="${r.x}" cy="${r.y}" r="${sel ? 20 : 14}" fill="${col}" opacity="0.22" />
                    <circle cx="${r.x}" cy="${r.y}" r="6.5" fill="${col}" stroke="#ffffff" stroke-width="2" />
                    <rect x="${r.x - 42}" y="${r.y + 11}" width="84" height="22" rx="8" fill="rgba(15,23,42,0.84)" stroke="${col}" stroke-width="1" />
                    <text x="${r.x}" y="${r.y + 25}" text-anchor="middle" fill="#ffffff" font-size="10" font-family="monospace" font-weight="700">${r.code} • ${rd.total}ms</text>
                  </g>
                `;
              }).join('')}
            </svg>
          </div>

          <!-- Per-Region Timing Waterfall Table -->
          <div class="syn-table-wrap">
            <table class="syn-table">
              <thead>
                <tr>
                  <th>Global PoP Region</th>
                  <th>Status</th>
                  <th>DNS</th>
                  <th>TLS Handshake</th>
                  <th>TTFB / Server</th>
                  <th>Total</th>
                  <th style="min-width:170px;">Phase Breakdown</th>
                </tr>
              </thead>
              <tbody>
                ${REGIONS.map((r) => {
                  const rd = p?.regions?.[r.id] || { status: 'PASS', dns: 12, tls: 24, ttfb: 80, total: 116 };
                  const tot = Math.max(1, rd.total);
                  const pDns = Math.max(4, Math.round((rd.dns / tot) * 100));
                  const pTls = Math.max(6, Math.round((rd.tls / tot) * 100));
                  const pTtfb = Math.max(10, 100 - pDns - pTls);
                  const bCls = rd.status === 'FAIL' ? 'syn-b-crit' : rd.status === 'WARN' ? 'syn-b-warn' : 'syn-b-ok';
                  return `
                    <tr style="${ui.selectedRegionId === r.id ? 'background:rgba(14,165,233,0.10);' : ''}">
                      <td><strong>${escapeHtml(r.name)}</strong> <code style="font-size:11px;">${r.code}</code></td>
                      <td><span class="syn-badge ${bCls}">${rd.status}</span></td>
                      <td style="font-family:var(--font-mono);">${rd.dns}ms</td>
                      <td style="font-family:var(--font-mono);">${rd.tls}ms</td>
                      <td style="font-family:var(--font-mono);font-weight:700;">${rd.ttfb}ms</td>
                      <td style="font-family:var(--font-mono);font-weight:800;">${rd.total}ms</td>
                      <td>
                        <div class="syn-timing-bar" title="DNS ${rd.dns}ms | TLS ${rd.tls}ms | TTFB ${rd.ttfb}ms">
                          <div style="width:${pDns}%;background:#38bdf8;"></div>
                          <div style="width:${pTls}%;background:#8b5cf6;"></div>
                          <div style="width:${pTtfb}%;background:${rd.status === 'FAIL' ? '#f43f5e' : '#10b981'};"></div>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">
            Legend: <span style="color:#38bdf8;">■ DNS Lookup</span> &nbsp; <span style="color:#8b5cf6;">■ TLS Handshake</span> &nbsp; <span style="color:#10b981;">■ Server TTFB (Nominal)</span> / <span style="color:#f43f5e;">■ Server TTFB (Breach)</span>
          </div>
        </div>
      </section>
    `;
  }

  function renderSslTab() {
    return `
      <section class="syn-card">
        <div class="syn-card-head">
          <span>🔐 X.509 SSL / TLS Certificate Expiry &amp; Cipher Watch (${certs.length})</span>
          <button type="button" class="syn-mini-btn" id="synJumpCatalogBtn">📋 Open Part 12 Cert Rotation Catalog</button>
        </div>
        <div class="syn-card-body">
          <div class="syn-table-wrap">
            <table class="syn-table">
              <thead>
                <tr>
                  <th>Endpoint Domain</th>
                  <th>Status &amp; Days Left</th>
                  <th>Protocol</th>
                  <th>Issuer &amp; SANs</th>
                  <th>Operational Note</th>
                </tr>
              </thead>
              <tbody>
                ${certs.slice().sort((a, b) => a.daysLeft - b.daysLeft).map((c) => {
                  const bCls = c.daysLeft <= 14 ? 'syn-b-crit' : c.daysLeft <= 30 ? 'syn-b-warn' : 'syn-b-ok';
                  return `
                    <tr>
                      <td>
                        <strong style="font-family:var(--font-mono);">${escapeHtml(c.domain)}</strong><br/>
                        <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(c.service)}</span>
                      </td>
                      <td>
                        <span class="syn-badge ${bCls}">${c.daysLeft}d left</span><br/>
                        <span style="font-size:11px;color:var(--text-muted);">${new Date(c.expiresAt).toLocaleDateString()}</span>
                      </td>
                      <td><span class="syn-badge ${c.tlsVersion.includes('1.3') ? 'syn-b-ok' : 'syn-b-warn'}">${escapeHtml(c.tlsVersion)}</span></td>
                      <td style="font-size:12px;">${escapeHtml(c.issuer)}<br/><span style="color:var(--text-muted);">${c.sanCount} SAN domain(s)</span></td>
                      <td style="font-size:12px;color:var(--text-secondary);max-width:280px;">${escapeHtml(c.note)}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderBuilderTab(isReadOnly) {
    return `
      <section class="syn-card">
        <div class="syn-card-head">
          <span>➕ Publish Custom Synthetic Endpoint Monitor</span>
          <span class="syn-badge syn-b-info">Saved to OpsVault</span>
        </div>
        <div class="syn-card-body">
          <div class="syn-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Monitor Name *</label>
              <input type="text" id="synBName" class="syn-input" value="${escapeHtml(ui.bName)}" placeholder="e.g. Cloudflare DoH Health Probe" ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Target CMDB Service Tag</label>
              <input type="text" id="synBSvc" class="syn-input" value="${escapeHtml(ui.bService)}" ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">HTTP Method &amp; Execution Mode</label>
              <div style="display:flex;gap:8px;">
                <select id="synBMethod" class="syn-select" style="width:110px;" ${isReadOnly ? 'disabled' : ''}>
                  ${['GET', 'POST', 'HEAD'].map((m) => `<option value="${m}" ${ui.bMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
                </select>
                <select id="synBMode" class="syn-select" style="flex:1;" ${isReadOnly ? 'disabled' : ''}>
                  <option value="live" ${ui.bMode === 'live' ? 'selected' : ''}>⚡ Live Browser Fetch (CORS Public APIs)</option>
                  <option value="simulated" ${ui.bMode === 'simulated' ? 'selected' : ''}>🧪 Simulated Regional Probe (Internal APIs)</option>
                </select>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Endpoint URL *</label>
              <input type="url" id="synBUrl" class="syn-input" style="font-family:var(--font-mono);" value="${escapeHtml(ui.bUrl)}" placeholder="https://..." ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Expected HTTP Status</label>
              <input type="number" id="synBExpSt" class="syn-input" value="${ui.bExpectedStatus}" ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Max Allowed Latency (ms)</label>
              <input type="number" id="synBMaxLat" class="syn-input" value="${ui.bMaxLatency}" min="50" max="30000" ${isReadOnly ? 'readonly' : ''} />
            </div>
          </div>

          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Response Body Must Contain (Optional Assertion Substring)</label>
            <input type="text" id="synBBody" class="syn-input" value="${escapeHtml(ui.bBodyContains)}" placeholder="e.g. status or ok" ${isReadOnly ? 'readonly' : ''} />
          </div>

          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn-primary" id="synCreateProbeBtn" ${isReadOnly ? 'disabled' : ''}>🚀 Create &amp; Run Synthetic Monitor</button>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';

    // Header Actions
    q('synAutoPollBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Toggle Synthetic Auto-Polling'))) return;
      ui.autoPoll = !ui.autoPoll;
      syncAutoPoll();
      ctx.toast(ui.autoPoll ? 'Enabled 15s continuous synthetic polling.' : 'Disabled automatic polling.');
      renderUI(ctx);
    });

    q('synExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Probe ID,Name,Service,Mode,Status,HTTP Status,Latency (ms),Threshold (ms),Uptime %,Last Error,Last Run\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = probes.map((p) => [
        p.id, p.name, p.service, p.mode, p.enabled ? p.status : 'PAUSED',
        p.httpStatus, p.latencyMs, p.maxLatencyMs, p.uptimePct, p.lastError, p.lastRunAt
      ].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-synthetics-sla-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${probes.length} synthetic monitor SLA records to CSV.`);
    });

    q('synRunAllBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Run All Synthetic Probes'))) return;
      ui.runningId = 'ALL';
      renderUI(ctx);
      for (const p of probes) {
        if (p.enabled) await executeProbe(p);
      }
      ui.runningId = null;
      await persist();
      ctx.toast('Completed global synthetic sweep across all enabled endpoints.');
      renderUI(ctx);
    });

    q('synAiTriageBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const probeLines = probes.map((p) => `[${p.status} | HTTP ${p.httpStatus} | ${p.latencyMs}ms | SLA ${p.uptimePct}%] ${p.name} (${p.url}) ${p.lastError ? '— ' + p.lastError : ''}`).join('\n');
        const certLines = certs.filter((c) => c.daysLeft <= 30).map((c) => `${c.domain} expires in ${c.daysLeft}d (${c.tlsVersion})`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Staff SRE advising Team Lead Dayanidhi on global Synthetic Availability & SSL watch:\n\nPROBES:\n${probeLines}\n\nEXPIRING SSL CERTS:\n${certLines || 'None'}\n\nProvide: (1) Regional vs. Global Blast Radius Assessment, (2) Immediate Incident / Cert Rotation Priorities, and (3) External Statuspage Customer Update Line.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('synCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Availability Triage Brief.');
    });
    q('synCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Tabs
    activeContainer.querySelectorAll('[data-syn-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.synTab; renderUI(ctx); });
    });

    // Probes Tab
    q('synSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#synSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-syn-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.synFilter; renderUI(ctx); });
    });

    q('synResetBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo Synthetic Probes'))) return;
      probes = buildSeedProbes();
      await persist();
      ctx.toast('Restored default synthetic monitors.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-run-one]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Execute Synthetic Probe'))) return;
        const p = probes.find((x) => x.id === btn.dataset.runOne);
        if (!p) return;
        ui.runningId = p.id;
        renderUI(ctx);
        await executeProbe(p);
        ui.runningId = null;
        await persist();
        ctx.toast(`${p.name}: ${p.status} (HTTP ${p.httpStatus} in ${p.latencyMs}ms).`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-inspect-pop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.selectedProbeId = btn.dataset.inspectPop;
        ui.tab = 'regions';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-toggle-probe]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Enable/Pause Synthetic Probe'))) return;
        const p = probes.find((x) => x.id === btn.dataset.toggleProbe);
        if (!p) return;
        p.enabled = !p.enabled;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    activeContainer.querySelectorAll('[data-spawn-probe-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn Case from Synthetic Probe'))) return;
        const p = probes.find((x) => x.id === btn.dataset.spawnProbeCase);
        if (!p) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Incident',
          subject: `[SYNTHETIC ${p.status}] ${p.name} (HTTP ${p.httpStatus} • ${p.latencyMs}ms)`,
          description: `Spawned from Part 19 Synthetics & Global Ping Monitor (${p.id}).\nEndpoint: ${p.method} ${p.url}\nLatency: ${p.latencyMs}ms (Max ${p.maxLatencyMs}ms)\nError: ${p.lastError || 'Assertion failed'}`,
          accountName: 'Global Platform Fleet',
          contactName: user.name,
          priority: p.status === 'FAIL' ? 'P0' : 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: user.name,
          cmdbCi: p.service,
          origin: 'Datadog Synthetics',
          tags: ['synthetic-failure', p.service]
        });
        p.linkedCaseId = created.id;
        p.linkedCaseNumber = created.caseNumber;
        await persist();
        window.OpsGuard?.log('syn:case_spawned', `Spawned Salesforce Case #${created.caseNumber} from synthetic monitor ${p.id}.`, 'warn');
        ctx.toast(`Spawned Salesforce Case #${created.caseNumber} for ${p.name}!`);
        renderUI(ctx);
      });
    });

    // Regions Tab
    q('synRegionProbeSel')?.addEventListener('change', (e) => { ui.selectedProbeId = e.target.value; renderUI(ctx); });
    activeContainer.querySelectorAll('[data-pick-region]').forEach((node) => {
      node.addEventListener('click', () => { ui.selectedRegionId = node.dataset.pickRegion; renderUI(ctx); });
    });

    // SSL Tab
    q('synJumpCatalogBtn')?.addEventListener('click', () => {
      const catId = window.OpsModules?.manifest?.find((m) => String(m.part) === '12')?.id || 'itil-service-catalog';
      window.OpsModules?.open(catId);
    });

    // Builder Tab
    q('synBName')?.addEventListener('input', (e) => { ui.bName = e.target.value; });
    q('synBSvc')?.addEventListener('input', (e) => { ui.bService = e.target.value; });
    q('synBMethod')?.addEventListener('change', (e) => { ui.bMethod = e.target.value; });
    q('synBMode')?.addEventListener('change', (e) => { ui.bMode = e.target.value; });
    q('synBUrl')?.addEventListener('input', (e) => { ui.bUrl = e.target.value; });
    q('synBExpSt')?.addEventListener('input', (e) => { ui.bExpectedStatus = Number(e.target.value || 200); });
    q('synBMaxLat')?.addEventListener('input', (e) => { ui.bMaxLatency = Number(e.target.value || 1200); });
    q('synBBody')?.addEventListener('input', (e) => { ui.bBodyContains = e.target.value; });

    q('synCreateProbeBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Create Synthetic Probe'))) return;
      const name = (q('synBName')?.value || '').trim();
      const url = (q('synBUrl')?.value || '').trim();
      if (!name || !url) { ctx.toast('Monitor Name and Endpoint URL are required.'); return; }

      const newProbe = {
        id: 'SYN-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        name,
        service: (q('synBSvc')?.value || 'svc-api-edge').trim(),
        method: q('synBMethod')?.value || 'GET',
        url,
        mode: q('synBMode')?.value || 'live',
        status: 'PASS',
        httpStatus: 200,
        latencyMs: 120,
        maxLatencyMs: Math.max(50, Number(q('synBMaxLat')?.value || 1200)),
        expectedStatus: Number(q('synBExpSt')?.value || 200),
        bodyContains: (q('synBBody')?.value || '').trim(),
        uptimePct: 100.0,
        enabled: true,
        linkedCaseId: '',
        linkedCaseNumber: '',
        lastRunAt: new Date().toISOString(),
        lastError: '',
        history: [120],
        regions: synthesizeRegions(120, 'PASS')
      };

      probes.unshift(newProbe);
      ui.runningId = newProbe.id;
      ui.tab = 'probes';
      ui.bName = '';
      renderUI(ctx);

      await executeProbe(newProbe);
      ui.runningId = null;
      await persist();
      window.OpsGuard?.log('syn:probe_created', `Published synthetic monitor ${newProbe.id}: ${newProbe.name} (${newProbe.url}).`, 'info');
      ctx.toast(`Published & executed ${newProbe.name} → ${newProbe.status} (${newProbe.latencyMs}ms).`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 19 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();