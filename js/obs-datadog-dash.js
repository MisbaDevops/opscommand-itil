/* ==========================================================================
   PART 16: OpsCommand 360 — Datadog Golden Signals Dashboard (Hub 3)
   File: js/obs-datadog-dash.js
   Exposes: window.OpsDatadog (Live Telemetry, Monitors & SLO Budget Engine)
   Registers: Auto-matches Part 16 manifest ID (fallback: 'obs-datadog-dash')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id) ||
    'obs-datadog-dash';
  const VAULT_NS = 'obs_datadog_dash';

  const TIMEFRAMES = [
    { id: '15m', label: '15m', points: 24, jitter: 1.0 },
    { id: '1h',  label: '1h',  points: 30, jitter: 1.12 },
    { id: '4h',  label: '4h',  points: 36, jitter: 1.22 },
    { id: '24h', label: '24h', points: 42, jitter: 1.35 }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED PRODUCTION SERVICES, MONITORS & SLO TARGETS
     ------------------------------------------------------------------------ */
  function genSeries(base, variance, count, spikeAtEnd = false, spikeMult = 2.4, minVal = 0, maxVal = 999999) {
    const arr = [];
    let cur = base;
    for (let i = 0; i < count; i++) {
      const wave = Math.sin(i * 0.45) * variance * 0.45;
      const noise = (Math.random() - 0.48) * variance;
      cur = cur * 0.65 + (base + wave + noise) * 0.35;
      if (spikeAtEnd && i >= count - 6) {
        const ramp = (i - (count - 7)) / 6;
        cur = base * (1 + (spikeMult - 1) * ramp) + (Math.random() - 0.5) * variance * 0.6;
      }
      arr.push(Number(Math.max(minVal, Math.min(maxVal, cur)).toFixed(2)));
    }
    return arr;
  }

  function buildSeedServices() {
    return [
      {
        id: 'svc-webhook-dispatcher',
        name: 'svc-webhook-dispatcher',
        env: 'prod-ap-south-1',
        build: 'v4.12.3',
        tier: 'Tier-0 Critical',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        sloTarget: 99.95,
        sloCurrent: 99.71,
        budgetRemainingPct: 18,
        burnRate1h: 6.4,
        burnRate6h: 3.1,
        thresholds: { latencyMs: 1200, errorPct: 1.0, saturationPct: 85 },
        base: { latency: 410, traffic: 680, error: 0.4, sat: 64 },
        spiking: true,
        series: {
          latency: genSeries(420, 140, 30, true, 10.5, 80, 9500),
          traffic: genSeries(690, 95, 30, true, 1.45, 120, 4000),
          error: genSeries(0.35, 0.25, 30, true, 18.0, 0, 45),
          saturation: genSeries(66, 8, 30, true, 1.46, 15, 99)
        },
        hosts: [
          { name: 'wh-disp-bom-01', cpu: 91, mem: 84, pool: 100 },
          { name: 'wh-disp-bom-02', cpu: 88, mem: 82, pool: 98 },
          { name: 'wh-disp-eu-01',  cpu: 72, mem: 71, pool: 89 }
        ]
      },
      {
        id: 'svc-sso-gateway',
        name: 'svc-sso-gateway',
        env: 'prod-global',
        build: 'v3.9.1',
        tier: 'Tier-0 Critical',
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        sloTarget: 99.95,
        sloCurrent: 99.89,
        budgetRemainingPct: 44,
        burnRate1h: 2.8,
        burnRate6h: 1.6,
        thresholds: { latencyMs: 500, errorPct: 1.0, saturationPct: 80 },
        base: { latency: 210, traffic: 340, error: 0.3, sat: 48 },
        spiking: false,
        series: {
          latency: genSeries(235, 65, 30, true, 2.5, 45, 2200),
          traffic: genSeries(345, 45, 30, false, 1.0, 60, 1500),
          error: genSeries(0.4, 0.2, 30, true, 6.8, 0, 25),
          saturation: genSeries(51, 9, 30, false, 1.0, 12, 95)
        },
        hosts: [
          { name: 'sso-edge-01', cpu: 52, mem: 58, pool: 44 },
          { name: 'sso-edge-02', cpu: 49, mem: 55, pool: 41 }
        ]
      },
      {
        id: 'svc-api-edge',
        name: 'svc-api-edge',
        env: 'prod-multi-region',
        build: 'v5.2.0',
        tier: 'Tier-0 Critical',
        linkedCaseId: 'SF-00491814',
        linkedCaseNumber: '00491814',
        sloTarget: 99.99,
        sloCurrent: 99.994,
        budgetRemainingPct: 92,
        burnRate1h: 0.4,
        burnRate6h: 0.3,
        thresholds: { latencyMs: 350, errorPct: 0.5, saturationPct: 80 },
        base: { latency: 138, traffic: 1840, error: 0.12, sat: 42 },
        spiking: false,
        series: {
          latency: genSeries(138, 28, 30, false, 1.0, 35, 800),
          traffic: genSeries(1840, 210, 30, false, 1.0, 400, 5000),
          error: genSeries(0.12, 0.08, 30, false, 1.0, 0, 5),
          saturation: genSeries(42, 7, 30, false, 1.0, 10, 95)
        },
        hosts: [
          { name: 'envoy-ap-01', cpu: 44, mem: 47, pool: 39 },
          { name: 'envoy-eu-01', cpu: 41, mem: 45, pool: 36 },
          { name: 'envoy-us-01', cpu: 39, mem: 42, pool: 33 }
        ]
      },
      {
        id: 'svc-sf-sync-bridge',
        name: 'svc-sf-sync-bridge',
        env: 'prod-ap-south-1',
        build: 'v2.14.4',
        tier: 'Tier-1 Core',
        linkedCaseId: '',
        linkedCaseNumber: '',
        sloTarget: 99.90,
        sloCurrent: 99.96,
        budgetRemainingPct: 88,
        burnRate1h: 0.5,
        burnRate6h: 0.4,
        thresholds: { latencyMs: 600, errorPct: 1.0, saturationPct: 80 },
        base: { latency: 182, traffic: 430, error: 0.06, sat: 36 },
        spiking: false,
        series: {
          latency: genSeries(182, 34, 30, false, 1.0, 50, 900),
          traffic: genSeries(430, 55, 30, false, 1.0, 80, 1600),
          error: genSeries(0.06, 0.05, 30, false, 1.0, 0, 5),
          saturation: genSeries(36, 6, 30, false, 1.0, 10, 95)
        },
        hosts: [
          { name: 'sf-sync-01', cpu: 38, mem: 49, pool: 28 },
          { name: 'sf-sync-02', cpu: 34, mem: 46, pool: 25 }
        ]
      },
      {
        id: 'svc-billing-stripe',
        name: 'svc-billing-stripe',
        env: 'prod-us-east-1',
        build: 'v4.6.1',
        tier: 'Tier-1 Core',
        linkedCaseId: 'SF-00491811',
        linkedCaseNumber: '00491811',
        sloTarget: 99.90,
        sloCurrent: 99.94,
        budgetRemainingPct: 81,
        burnRate1h: 0.7,
        burnRate6h: 0.5,
        thresholds: { latencyMs: 750, errorPct: 0.8, saturationPct: 80 },
        base: { latency: 235, traffic: 210, error: 0.09, sat: 31 },
        spiking: false,
        series: {
          latency: genSeries(235, 42, 30, false, 1.0, 70, 1200),
          traffic: genSeries(210, 32, 30, false, 1.0, 40, 900),
          error: genSeries(0.09, 0.06, 30, false, 1.0, 0, 5),
          saturation: genSeries(31, 5, 30, false, 1.0, 8, 95)
        },
        hosts: [
          { name: 'bill-worker-01', cpu: 32, mem: 41, pool: 22 }
        ]
      },
      {
        id: 'svc-postgres-primary',
        name: 'svc-postgres-primary',
        env: 'prod-ap-south-1',
        build: 'PG-16.4',
        tier: 'Tier-0 Data',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        sloTarget: 99.95,
        sloCurrent: 99.92,
        budgetRemainingPct: 58,
        burnRate1h: 2.1,
        burnRate6h: 1.4,
        thresholds: { latencyMs: 120, errorPct: 0.5, saturationPct: 80 },
        base: { latency: 84, traffic: 3120, error: 0.18, sat: 82 },
        spiking: false,
        series: {
          latency: genSeries(84, 18, 30, true, 1.55, 12, 450),
          traffic: genSeries(3120, 260, 30, false, 1.0, 900, 6500),
          error: genSeries(0.18, 0.09, 30, false, 1.0, 0, 5),
          saturation: genSeries(78, 6, 30, true, 1.12, 30, 99)
        },
        hosts: [
          { name: 'rds-pg-primary-bom', cpu: 76, mem: 81, pool: 86 },
          { name: 'rds-pg-replica-01',  cpu: 48, mem: 62, pool: 42 }
        ]
      }
    ];
  }

  function buildSeedMonitors() {
    const now = Date.now();
    return [
      {
        id: 'DD-MON-101',
        name: '[P0] Webhook Dispatcher p99 Latency > 1200ms & 504 Surge',
        serviceId: 'svc-webhook-dispatcher',
        signal: 'Latency & Errors',
        query: 'avg(last_5m):p99:trace.http.request{service:svc-webhook-dispatcher,env:prod} > 1200',
        severity: 'P0',
        status: 'ALERT',
        currentValue: '4,410ms / 6.3% 5xx',
        threshold: '> 1,200ms or > 1.0%',
        mutedUntil: null,
        linkedCaseNumber: '00491822',
        triggeredAt: new Date(now - 28 * 60000).toISOString()
      },
      {
        id: 'DD-MON-102',
        name: '[P0] HikariCP Connection Pool Saturation > 85%',
        serviceId: 'svc-webhook-dispatcher',
        signal: 'Saturation',
        query: 'max(last_5m):jvm.hikaricp.connections.usage{service:svc-webhook-dispatcher} > 85',
        severity: 'P0',
        status: 'ALERT',
        currentValue: '96.4% (100/100 active)',
        threshold: '> 85%',
        mutedUntil: null,
        linkedCaseNumber: '00491822',
        triggeredAt: new Date(now - 31 * 60000).toISOString()
      },
      {
        id: 'DD-MON-103',
        name: '[P1] SSO Gateway HTTP 401 SAML Callback Spike',
        serviceId: 'svc-sso-gateway',
        signal: 'Errors',
        query: 'sum(last_10m):trace.http.errors{service:svc-sso-gateway,http.status_code:401}.as_rate() > 1.0',
        severity: 'P1',
        status: 'WARN',
        currentValue: '2.7% 401s',
        threshold: '> 1.0%',
        mutedUntil: null,
        linkedCaseNumber: '00491825',
        triggeredAt: new Date(now - 52 * 60000).toISOString()
      },
      {
        id: 'DD-MON-104',
        name: '[P1] Postgres Primary Active Connections > 80%',
        serviceId: 'svc-postgres-primary',
        signal: 'Saturation',
        query: 'avg(last_15m):postgresql.connections.pct{cluster:prod-ap-south-1} > 80',
        severity: 'P1',
        status: 'WARN',
        currentValue: '86.0%',
        threshold: '> 80%',
        mutedUntil: null,
        linkedCaseNumber: '00491822',
        triggeredAt: new Date(now - 24 * 60000).toISOString()
      },
      {
        id: 'DD-MON-105',
        name: '[P2] Envoy Edge Gateway Global p99 Latency',
        serviceId: 'svc-api-edge',
        signal: 'Latency',
        query: 'avg(last_5m):p99:envoy.request.duration{env:prod} > 350',
        severity: 'P2',
        status: 'OK',
        currentValue: '138ms',
        threshold: '> 350ms',
        mutedUntil: null,
        linkedCaseNumber: '',
        triggeredAt: ''
      },
      {
        id: 'DD-MON-106',
        name: '[P2] Salesforce Omni-Channel Sync Heartbeat',
        serviceId: 'svc-sf-sync-bridge',
        signal: 'Traffic',
        query: 'min(last_5m):sf.sync.heartbeat{env:prod} < 1',
        severity: 'P2',
        status: 'OK',
        currentValue: '430 RPS (Healthy)',
        threshold: '< 10 RPS',
        mutedUntil: null,
        linkedCaseNumber: '',
        triggeredAt: ''
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let streamTimer = null;
  let services = buildSeedServices();
  let monitors = buildSeedMonitors();

  const ui = {
    tab: 'signals', // 'signals' | 'monitors' | 'slo' | 'ingest'
    selectedServiceId: 'svc-webhook-dispatcher',
    timeframe: '1h',
    streaming: true,
    monStatusFilter: 'all',
    showNewMonModal: false,
    aiBusy: false,
    aiBrief: null,
    ingestJson: '',
    ddSite: 'datadoghq.com',
    ddOrgTag: 'env:prod,team:product-support'
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (ddg- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ddg-styles')) return;
    const style = document.createElement('style');
    style.id = 'ddg-styles';
    style.textContent = `
      .ddg-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .ddg-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .ddg-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .ddg-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .ddg-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .ddg-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .ddg-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .ddg-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .ddg-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .ddg-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .ddg-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .ddg-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .ddg-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .ddg-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .ddg-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .ddg-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .ddg-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .ddg-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .ddg-svc-strip { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 11px; }
      .ddg-svc-pill {
        padding: 12px 14px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); cursor: pointer; text-align: left;
        display: flex; flex-direction: column; gap: 5px;
        transition: transform 180ms var(--ease-spring), border-color 160ms ease, background 160ms ease;
      }
      .ddg-svc-pill:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .ddg-svc-pill.active {
        border-color: var(--accent-primary);
        background: rgba(14, 165, 233, 0.14);
        box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.22);
      }

      .ddg-chart-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
      .ddg-chart-card {
        padding: 16px 18px; border-radius: 16px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
      }
      .ddg-chart-svg { width: 100%; height: 142px; display: block; overflow: visible; }

      .ddg-host-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }
      .ddg-host-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px;
      }
      .ddg-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .ddg-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .ddg-mon-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(410px, 1fr)); gap: 14px; }
      .ddg-mon-card {
        padding: 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); display: flex; flex-direction: column; gap: 11px;
        border-left: 4px solid var(--status-ok); flex-shrink: 0;
      }
      .ddg-mon-card.st-ALERT { border-left-color: var(--status-crit); }
      .ddg-mon-card.st-WARN { border-left-color: var(--status-warn); }
      .ddg-mon-card.st-MUTED { border-left-color: var(--text-muted); opacity: 0.78; }

      .ddg-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .ddg-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; }
      .ddg-table th {
        text-align: left; padding: 11px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .ddg-table td { padding: 12px 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }

      .ddg-input, .ddg-select, .ddg-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .ddg-textarea { min-height: 145px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .ddg-input:focus, .ddg-select:focus, .ddg-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .ddg-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .ddg-badge {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .ddg-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .ddg-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .ddg-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .ddg-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .ddg-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .ddg-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .ddg-live-dot {
        width: 8px; height: 8px; border-radius: 50%; background: var(--status-ok); display: inline-block;
        box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.65); animation: ddgPulse 1.6s infinite;
      }
      @keyframes ddgPulse {
        0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.65); }
        70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
        100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }

      .ddg-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .ddg-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .ddg-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .ddg-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .ddg-modal-box {
        width: 100%; max-width: 620px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 960px) {
        .ddg-chart-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .ddg-wrap { gap: 14px; }
        .ddg-header { padding: 16px; }
        .ddg-header h2 { font-size: 17px; }
        .ddg-toolbar { width: 100%; }
        .ddg-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .ddg-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .ddg-stat { padding: 13px 14px; }
        .ddg-stat-val { font-size: 20px; }
        .ddg-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .ddg-tabs::-webkit-scrollbar { display: none; }
        .ddg-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .ddg-mon-grid, .ddg-form-grid { grid-template-columns: 1fr; }
        .ddg-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. TELEMETRY HELPERS, PERSISTENCE & GLOBAL API: window.OpsDatadog
     ------------------------------------------------------------------------ */
  function getServiceHealth(svc) {
    const lat = svc.series.latency[svc.series.latency.length - 1] || 0;
    const err = svc.series.error[svc.series.error.length - 1] || 0;
    const sat = svc.series.saturation[svc.series.saturation.length - 1] || 0;
    const th = svc.thresholds;
    if (lat > th.latencyMs * 1.5 || err > th.errorPct * 2.5 || sat >= 92) return 'DEGRADED';
    if (lat > th.latencyMs || err > th.errorPct || sat >= th.saturationPct) return 'WARN';
    return 'HEALTHY';
  }

  function tickTelemetry() {
    services.forEach((svc) => {
      const pushNext = (arr, target, variance, minV, maxV) => {
        const last = arr[arr.length - 1] ?? target;
        const next = last * 0.72 + (target + (Math.random() - 0.48) * variance) * 0.28;
        arr.push(Number(Math.max(minV, Math.min(maxV, next)).toFixed(2)));
        if (arr.length > 42) arr.shift();
      };
      const multLat = svc.spiking ? 9.5 : 1.0;
      const multErr = svc.spiking ? 15.0 : 1.0;
      const multSat = svc.spiking ? 1.48 : 1.0;
      pushNext(svc.series.latency, svc.base.latency * multLat, svc.base.latency * 0.28, 12, 9800);
      pushNext(svc.series.traffic, svc.base.traffic * (svc.spiking ? 1.35 : 1.0), svc.base.traffic * 0.14, 20, 8000);
      pushNext(svc.series.error, svc.base.error * multErr, Math.max(0.08, svc.base.error * 0.6), 0, 50);
      pushNext(svc.series.saturation, Math.min(99, svc.base.sat * multSat), 6, 8, 99.5);
    });

    // Update live chart values & KPIs in-place if on Signals tab (no scroll jump!)
    if (activeContainer && ui.tab === 'signals' && !ui.showNewMonModal) {
      updateSignalsInPlace();
    }
  }

  function startStreamLoop() {
    stopStreamLoop();
    if (!ui.streaming) return;
    streamTimer = setInterval(tickTelemetry, 2400);
  }

  function stopStreamLoop() {
    if (streamTimer) {
      clearInterval(streamTimer);
      streamTimer = null;
    }
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedMons = await window.OpsVault.ns(VAULT_NS).get('dd_monitors_v1');
        if (Array.isArray(savedMons) && savedMons.length) monitors = savedMons;
      } catch {}
    }
  }

  async function persistMonitors() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('dd_monitors_v1', monitors, { pinned: true });
    }
    window.OpsBus?.emit('obs:monitors_updated', {
      total: monitors.length,
      alerting: monitors.filter((m) => m.status === 'ALERT').length
    });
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

  function buildSparkSvg(values, color, threshold, unit) {
    const tf = TIMEFRAMES.find((t) => t.id === ui.timeframe) || TIMEFRAMES[1];
    const clean = (Array.isArray(values) ? values : []).slice(-tf.points).map(Number).filter(Number.isFinite);
    const pts = clean.length ? clean : [0];
    const w = 440;
    const h = 136;
    const padT = 14;
    const padB = 18;
    const plotH = h - padT - padB;
    const safeThresh = Number.isFinite(Number(threshold)) ? Number(threshold) : null;
    const maxRaw = Math.max(safeThresh ? safeThresh * 1.12 : 1, ...pts, 1);
    const minRaw = 0;

    const coords = pts.map((v, idx) => {
      const x = pts.length > 1 ? (idx / (pts.length - 1)) * w : w / 2;
      const y = padT + plotH - ((v - minRaw) / Math.max(1e-6, maxRaw - minRaw)) * plotH;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

    const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const areaD = `${lineD} L${w},${padT + plotH} L0,${padT + plotH} Z`;
    const gradId = 'ddgGrad_' + Math.random().toString(36).slice(2, 8);
    const lastPt = coords[coords.length - 1] || [w, padT + plotH];
    const thY = safeThresh !== null ? Number((padT + plotH - ((safeThresh - minRaw) / Math.max(1e-6, maxRaw - minRaw)) * plotH).toFixed(1)) : null;

    return `
      <svg class="ddg-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.36" />
            <stop offset="100%" stop-color="${color}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="0" y1="${padT}" x2="${w}" y2="${padT}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 4" />
        <line x1="0" y1="${padT + plotH / 2}" x2="${w}" y2="${padT + plotH / 2}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 4" />
        <line x1="0" y1="${padT + plotH}" x2="${w}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.14" />
        ${thY !== null ? `
          <line x1="0" y1="${thY}" x2="${w}" y2="${thY}" stroke="#f43f5e" stroke-opacity="0.72" stroke-width="1.3" stroke-dasharray="5 4" />
          <text x="6" y="${Math.max(11, thY - 4)}" fill="#f43f5e" font-size="10" font-family="monospace" font-weight="700">Threshold ${threshold}${unit}</text>
        ` : ''}
        <path d="${areaD}" fill="url(#${gradId})" />
        <path d="${lineD}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" />
        <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="4.2" fill="${color}" stroke="#ffffff" stroke-width="1.6" />
      </svg>
    `;
  }

  const OpsDatadog = {
    async ready() { await hydrate(); return { services, monitors }; },
    listServices: () => services.map((s) => ({ ...s, health: getServiceHealth(s) })),
    listMonitors: () => monitors.slice(),
    getAlertCount: () => monitors.filter((m) => m.status === 'ALERT').length,
    getServiceById: (id) => services.find((s) => s.id === id) || null
  };
  window.OpsDatadog = OpsDatadog;

  /* ------------------------------------------------------------------------
     4. UI RENDERER & LIVE IN-PLACE CHART UPDATER
     ------------------------------------------------------------------------ */
  function renderFourSignalCharts(svc) {
    const cleanNums = (arr, fallback = [0]) => {
      const nums = (Array.isArray(arr) ? arr : []).map(Number).filter(Number.isFinite);
      return nums.length ? nums : fallback;
    };
    const lat = cleanNums(svc.series?.latency);
    const trf = cleanNums(svc.series?.traffic);
    const err = cleanNums(svc.series?.error);
    const sat = cleanNums(svc.series?.saturation);

    const latest = (arr) => arr[arr.length - 1] ?? 0;
    const avg = (arr) => Number((arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)).toFixed(1));
    const peak = (arr) => Math.max(...arr, 0);

    const cards = [
      {
        title: '⏱️ 1. Latency (p99 Response)',
        val: `${Math.round(latest(lat))} ms`,
        sub: `Avg ${Math.round(avg(lat))}ms • Peak ${Math.round(peak(lat))}ms • p50 ~${Math.round(latest(lat) * 0.34)}ms`,
        color: latest(lat) > svc.thresholds.latencyMs ? '#f43f5e' : '#0ea5e9',
        breach: latest(lat) > svc.thresholds.latencyMs,
        svg: buildSparkSvg(lat, latest(lat) > svc.thresholds.latencyMs ? '#f43f5e' : '#0ea5e9', svc.thresholds.latencyMs, 'ms')
      },
      {
        title: '📡 2. Traffic (Throughput)',
        val: `${Math.round(latest(trf)).toLocaleString()} RPS`,
        sub: `Avg ${Math.round(avg(trf)).toLocaleString()} RPS • Peak ${Math.round(peak(trf)).toLocaleString()} RPS`,
        color: '#6366f1',
        breach: false,
        svg: buildSparkSvg(trf, '#6366f1', null, '')
      },
      {
        title: '🚨 3. Error Rate (HTTP 5xx / 4xx)',
        val: `${latest(err).toFixed(2)}%`,
        sub: `Avg ${avg(err)}% • Peak ${peak(err).toFixed(2)}% • Threshold ${svc.thresholds.errorPct}%`,
        color: latest(err) > svc.thresholds.errorPct ? '#f43f5e' : '#10b981',
        breach: latest(err) > svc.thresholds.errorPct,
        svg: buildSparkSvg(err, latest(err) > svc.thresholds.errorPct ? '#f43f5e' : '#10b981', svc.thresholds.errorPct, '%')
      },
      {
        title: '🔥 4. Saturation (CPU / DB Pool)',
        val: `${latest(sat).toFixed(1)}%`,
        sub: `Avg ${avg(sat)}% • Peak ${peak(sat).toFixed(1)}% • Threshold ${svc.thresholds.saturationPct}%`,
        color: latest(sat) >= svc.thresholds.saturationPct ? '#f59e0b' : '#06b6d4',
        breach: latest(sat) >= svc.thresholds.saturationPct,
        svg: buildSparkSvg(sat, latest(sat) >= svc.thresholds.saturationPct ? '#f59e0b' : '#06b6d4', svc.thresholds.saturationPct, '%')
      }
    ];

    return cards.map((c) => `
      <div class="ddg-chart-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--text-secondary);">${c.title}</div>
            <div style="font-family:var(--font-display);font-size:23px;font-weight:800;margin-top:2px;color:${c.breach ? 'var(--status-crit)' : 'var(--text-primary)'};">${c.val}</div>
          </div>
          <span class="ddg-badge ${c.breach ? 'ddg-b-crit' : 'ddg-b-ok'}">${c.breach ? 'BREACHING' : 'NOMINAL'}</span>
        </div>
        ${c.svg}
        <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">${c.sub}</div>
      </div>
    `).join('');
  }

  function updateSignalsInPlace() {
    const grid = activeContainer?.querySelector('#ddgChartsMount');
    const svc = services.find((s) => s.id === ui.selectedServiceId) || services[0];
    if (grid && svc) {
      grid.innerHTML = renderFourSignalCharts(svc);
    }
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const svc = services.find((s) => s.id === ui.selectedServiceId) || services[0];
    const svcHealth = getServiceHealth(svc);
    const alertingCount = monitors.filter((m) => m.status === 'ALERT').length;
    const warnCount = monitors.filter((m) => m.status === 'WARN').length;
    const totalRps = Math.round(services.reduce((acc, s) => acc + (s.series.traffic[s.series.traffic.length - 1] || 0), 0));
    const avgSlo = (services.reduce((acc, s) => acc + s.sloCurrent, 0) / services.length).toFixed(3);

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';
    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';

    activeContainer.innerHTML = `
      <div class="ddg-wrap">
        <!-- HEADER -->
        <section class="ddg-header">
          <div>
            <h2>
              🐶 Datadog Golden Signals Dashboard
              <span class="ddg-badge ${alertingCount ? 'ddg-b-crit' : 'ddg-b-ok'}">
                ${ui.streaming ? '<span class="ddg-live-dot"></span>' : ''}
                ${alertingCount ? `${alertingCount} ACTIVE ALERT(S)` : 'ALL MONITORS NOMINAL'}
              </span>
            </h2>
            <p>Real-time SRE Golden Signals (Latency, Traffic, Errors, Saturation), SLO error-budget burn rates, and 1-click Salesforce P0/P1 escalation.</p>
          </div>
          <div class="ddg-toolbar">
            <button type="button" class="btn-secondary" id="ddgStreamBtn">${ui.streaming ? '⏸ Pause Live Stream' : '▶ Resume Live Stream'}</button>
            <button type="button" class="btn-secondary" id="ddgExportBtn">⬇ Export Snapshot .json</button>
            <button type="button" class="btn-primary" id="ddgAiTriageBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing Signals...' : '🤖 AI SRE Triage'}
            </button>
          </div>
        </section>

        <!-- GLOBAL KPI STRIP -->
        <section class="ddg-stats">
          <div class="ddg-stat">
            <div class="ddg-stat-lbl">Alerting Monitors</div>
            <div class="ddg-stat-val" style="color:${alertingCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${alertingCount}</div>
            <div class="ddg-stat-sub">${warnCount} warning • ${monitors.length} total monitors</div>
          </div>
          <div class="ddg-stat">
            <div class="ddg-stat-lbl">Global Fleet Traffic</div>
            <div class="ddg-stat-val" style="color:var(--accent-primary);">${totalRps.toLocaleString()} RPS</div>
            <div class="ddg-stat-sub">Across ${services.length} instrumented services</div>
          </div>
          <div class="ddg-stat">
            <div class="ddg-stat-lbl">Fleet 30-Day SLO</div>
            <div class="ddg-stat-val" style="color:var(--status-ok);">${avgSlo}%</div>
            <div class="ddg-stat-sub">Target ≥ 99.90% Enterprise SLA</div>
          </div>
          <div class="ddg-stat">
            <div class="ddg-stat-lbl">Focused Service Status</div>
            <div class="ddg-stat-val" style="font-size:20px;margin-top:7px;color:${svcHealth === 'DEGRADED' ? 'var(--status-crit)' : svcHealth === 'WARN' ? 'var(--status-warn)' : 'var(--status-ok)'};">${svcHealth}</div>
            <div class="ddg-stat-sub">${escapeHtml(svc.name)} (${escapeHtml(svc.build)})</div>
          </div>
        </section>

        <!-- AI SRE TRIAGE PANEL -->
        ${ui.aiBrief ? `
          <section class="ddg-card">
            <div class="ddg-card-head">
              <span>🤖 AI SRE Golden Signals Correlation Brief <span class="ddg-badge ddg-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="ddg-mini-btn" id="ddgCopyAiBtn">📋 Copy</button>
                <button type="button" class="ddg-mini-btn" id="ddgCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="ddg-card-body">
              <div class="ddg-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="ddg-tabs">
          <button type="button" class="ddg-tab ${ui.tab === 'signals' ? 'active' : ''}" data-ddg-tab="signals">📊 Golden Signals Live</button>
          <button type="button" class="ddg-tab ${ui.tab === 'monitors' ? 'active' : ''}" data-ddg-tab="monitors">🔔 Monitors &amp; Alerts (${alertingCount + warnCount})</button>
          <button type="button" class="ddg-tab ${ui.tab === 'slo' ? 'active' : ''}" data-ddg-tab="slo">🎯 SLO &amp; Error Budgets</button>
          <button type="button" class="ddg-tab ${ui.tab === 'ingest' ? 'active' : ''}" data-ddg-tab="ingest">🔌 Datadog JSON Ingest</button>
        </div>

        ${ui.tab === 'signals' ? renderSignalsTab(svc, svcHealth, isReadOnly) : ''}
        ${ui.tab === 'monitors' ? renderMonitorsTab(isReadOnly) : ''}
        ${ui.tab === 'slo' ? renderSloTab() : ''}
        ${ui.tab === 'ingest' ? renderIngestTab() : ''}
      </div>

      ${ui.showNewMonModal ? renderNewMonitorModal() : ''}
    `;

    wireEvents(ctx, svc, user, isReadOnly);
    startStreamLoop();
  }

  function renderSignalsTab(svc, svcHealth, isReadOnly) {
    return `
      <!-- SERVICE SELECTOR MATRIX -->
      <section class="ddg-card">
        <div class="ddg-card-head">
          <span>🗺️ Service Fleet Selector (Click any Service to Inspect Golden Signals)</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${TIMEFRAMES.map((tf) => `
              <button type="button" class="ddg-mini-btn" data-ddg-tf="${tf.id}"
                style="${ui.timeframe === tf.id ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
                ${tf.label}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="ddg-card-body">
          <div class="ddg-svc-strip">
            ${services.map((s) => {
              const h = getServiceHealth(s);
              const badgeCls = h === 'DEGRADED' ? 'ddg-b-crit' : h === 'WARN' ? 'ddg-b-warn' : 'ddg-b-ok';
              const lat = Math.round(s.series.latency[s.series.latency.length - 1] || 0);
              const err = (s.series.error[s.series.error.length - 1] || 0).toFixed(2);
              return `
                <button type="button" class="ddg-svc-pill ${s.id === svc.id ? 'active' : ''}" data-pick-svc="${escapeHtml(s.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;">
                    <strong style="font-size:12.5px;color:var(--text-primary);">${escapeHtml(s.name)}</strong>
                    <span class="ddg-badge ${badgeCls}" style="font-size:10px;padding:2px 7px;">${h}</span>
                  </div>
                  <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);">
                    p99 ${lat}ms &bull; err ${err}% &bull; ${escapeHtml(s.build)}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- FOCUSED SERVICE 4 GOLDEN SIGNALS -->
      <section class="ddg-card">
        <div class="ddg-card-head">
          <span>
            📈 ${escapeHtml(svc.name)}
            <span class="ddg-badge ddg-b-muted" style="margin-left:6px;">${escapeHtml(svc.env)} • ${escapeHtml(svc.build)}</span>
            <span class="ddg-badge ${svcHealth === 'DEGRADED' ? 'ddg-b-crit' : svcHealth === 'WARN' ? 'ddg-b-warn' : 'ddg-b-ok'}" style="margin-left:4px;">${svcHealth}</span>
          </span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="ddg-mini-btn" id="ddgToggleSpikeBtn">
              ${svc.spiking ? '🧊 Mitigate Spike (Simulate Fix)' : '🔥 Inject Incident Spike'}
            </button>
            ${svc.linkedCaseId ? `<button type="button" class="ddg-mini-btn" data-open-case="${escapeHtml(svc.linkedCaseId)}">🔎 Case #${escapeHtml(svc.linkedCaseNumber)}</button>` : ''}
            ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="ddgSpawnSvcCaseBtn">🎫 Spawn Incident Case</button>` : ''}
          </div>
        </div>
        <div class="ddg-card-body">
          <div class="ddg-chart-grid" id="ddgChartsMount">
            ${renderFourSignalCharts(svc)}
          </div>

          <!-- INFRASTRUCTURE HOST SATURATION BREAKDOWN -->
          <div>
            <strong style="font-size:12.5px;display:block;margin-bottom:9px;">🖥️ Underlying Cluster Nodes &amp; Connection Pools (${svc.hosts.length} Active)</strong>
            <div class="ddg-host-grid">
              ${svc.hosts.map((host) => `
                <div class="ddg-host-box">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <code style="font-size:12px;font-weight:700;">${escapeHtml(host.name)}</code>
                    <span class="ddg-badge ${host.pool >= 85 || host.cpu >= 85 ? 'ddg-b-crit' : 'ddg-b-ok'}">${host.pool >= 85 || host.cpu >= 85 ? 'HOT' : 'OK'}</span>
                  </div>
                  ${[['CPU', host.cpu], ['Memory', host.mem], ['Conn Pool', host.pool]].map(([lbl, pct]) => `
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary);margin-bottom:3px;">
                        <span>${lbl}</span><strong style="font-family:var(--font-mono);">${pct}%</strong>
                      </div>
                      <div class="ddg-bar-track">
                        <div class="ddg-bar-fill" style="width:${pct}%;background:${pct >= 85 ? 'var(--status-crit)' : pct >= 70 ? 'var(--status-warn)' : 'var(--status-ok)'};"></div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderMonitorsTab(isReadOnly) {
    const list = monitors.filter((m) => ui.monStatusFilter === 'all' ? true : m.status === ui.monStatusFilter);
    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${['all', 'ALERT', 'WARN', 'OK', 'MUTED'].map((st) => `
            <button type="button" class="ddg-mini-btn" data-mon-filter="${st}"
              style="${ui.monStatusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
              ${st === 'all' ? `All (${monitors.length})` : st}
            </button>
          `).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${(window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : window.OpsModules?.getUser()?.role === 'lead') ? `<button type="button" class="ddg-mini-btn" id="ddgResetMonBtn">↺ Reset Demo Monitors</button>
          <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12.5px;" id="ddgNewMonBtn">+ Create Datadog Monitor</button>` : ''}
        </div>
      </div>

      <div class="ddg-mon-grid">
        ${list.map((m) => {
          const bCls = m.status === 'ALERT' ? 'ddg-b-crit' : m.status === 'WARN' ? 'ddg-b-warn' : m.status === 'MUTED' ? 'ddg-b-muted' : 'ddg-b-ok';
          return `
            <article class="ddg-mon-card st-${escapeHtml(m.status)}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                    <strong>${escapeHtml(m.id)}</strong>
                    <span class="ddg-badge ${bCls}">${escapeHtml(m.status)}</span>
                    <span class="ddg-badge ${m.severity === 'P0' ? 'ddg-b-crit' : m.severity === 'P1' ? 'ddg-b-warn' : 'ddg-b-info'}">${escapeHtml(m.severity)}</span>
                    <span class="ddg-badge ddg-b-muted">${escapeHtml(m.signal)}</span>
                  </div>
                  <h3 style="margin:0;font-size:15px;">${escapeHtml(m.name)}</h3>
                </div>
              </div>

              <div class="ddg-code-box" style="padding:9px 11px;font-size:11.5px;max-height:76px;">${escapeHtml(m.query)}</div>

              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--text-secondary);">
                <span>Observed: <strong style="color:var(--text-primary);">${escapeHtml(m.currentValue)}</strong></span>
                <span>Threshold: <code>${escapeHtml(m.threshold)}</code></span>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:7px;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="ddg-mini-btn" data-inspect-svc="${escapeHtml(m.serviceId)}">📊 View Signal</button>
                  ${!isReadOnly ? `
                    <button type="button" class="ddg-mini-btn" data-toggle-mute="${escapeHtml(m.id)}">${m.status === 'MUTED' ? '🔊 Unmute' : '🔇 Mute 2h'}</button>
                  ` : ''}
                </div>
                ${!isReadOnly ? `
                  <button type="button" class="btn-primary" style="padding:6px 11px;font-size:12px;" data-spawn-mon-case="${escapeHtml(m.id)}">
                    ${m.linkedCaseNumber ? `🎫 Case #${escapeHtml(m.linkedCaseNumber)}` : '🎫 Spawn Case'}
                  </button>
                ` : ''}
              </div>
            </article>
          `;
        }).join('') || `<div class="ddg-card"><div class="ddg-card-body" style="text-align:center;color:var(--text-muted);">No monitors match this filter.</div></div>`}
      </div>
    `;
  }

  function renderSloTab() {
    return `
      <section class="ddg-card">
        <div class="ddg-card-head">
          <span>🎯 Multi-Window SLO Compliance &amp; 30-Day Error Budget Burn Matrix</span>
          <span class="ddg-badge ddg-b-info">Google SRE Multi-Burn Alerting</span>
        </div>
        <div class="ddg-card-body">
          <div class="ddg-table-wrap">
            <table class="ddg-table">
              <thead>
                <tr>
                  <th>Service &amp; Tier</th>
                  <th>SLO Target</th>
                  <th>30-Day Actual</th>
                  <th>Remaining Error Budget</th>
                  <th>Burn Rate (1h / 6h)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${services.map((s) => {
                  const ok = s.sloCurrent >= s.sloTarget;
                  const bCol = s.budgetRemainingPct <= 25 ? 'var(--status-crit)' : s.budgetRemainingPct <= 60 ? 'var(--status-warn)' : 'var(--status-ok)';
                  return `
                    <tr>
                      <td>
                        <strong>${escapeHtml(s.name)}</strong><br/>
                        <span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(s.tier)} • ${escapeHtml(s.env)}</span>
                      </td>
                      <td style="font-family:var(--font-mono);font-weight:700;">${s.sloTarget.toFixed(2)}%</td>
                      <td style="font-family:var(--font-mono);font-weight:800;color:${ok ? 'var(--status-ok)' : 'var(--status-crit)'};">${s.sloCurrent.toFixed(3)}%</td>
                      <td style="min-width:165px;">
                        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
                          <span>${s.budgetRemainingPct}% left</span>
                          <span style="color:var(--text-muted);">${Math.round((s.budgetRemainingPct / 100) * 21.6)}m</span>
                        </div>
                        <div class="ddg-bar-track"><div class="ddg-bar-fill" style="width:${s.budgetRemainingPct}%;background:${bCol};"></div></div>
                      </td>
                      <td style="font-family:var(--font-mono);">
                        <span class="ddg-badge ${s.burnRate1h >= 4 ? 'ddg-b-crit' : s.burnRate1h >= 2 ? 'ddg-b-warn' : 'ddg-b-ok'}">${s.burnRate1h}x / ${s.burnRate6h}x</span>
                      </td>
                      <td>
                        <span class="ddg-badge ${ok ? 'ddg-b-ok' : 'ddg-b-crit'}">${ok ? '✓ IN BUDGET' : '🔥 BUDGET BURNING'}</span>
                      </td>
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

  function renderIngestTab() {
    const samplePayload = JSON.stringify({
      serviceId: 'svc-api-edge',
      latencyMs: 920,
      trafficRps: 3450,
      errorPct: 2.9,
      saturationPct: 88,
      note: 'Simulated Datadog webhook burst payload'
    }, null, 2);

    return `
      <section class="ddg-card">
        <div class="ddg-card-head">
          <span>🔌 Datadog Webhook / Metric JSON Snapshot Ingestor</span>
          <button type="button" class="ddg-mini-btn" id="ddgLoadSampleIngestBtn">⚡ Load Sample Burst Payload</button>
        </div>
        <div class="ddg-card-body">
          <p style="margin:0;font-size:13px;color:var(--text-secondary);">
            Paste a live Datadog metric snapshot or custom webhook JSON payload below to push real-time data points into any service chart without exposing Datadog API keys in browser storage.
          </p>
          <div class="ddg-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Datadog Site Region</label>
              <select id="ddgSiteSel" class="ddg-select">
                ${['datadoghq.com (US1)', 'us3.datadoghq.com (US3)', 'datadoghq.eu (EU1)', 'ap1.datadoghq.com (AP1)'].map((s) => `<option value="${s}" ${ui.ddSite === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Default Tag Scope</label>
              <input type="text" id="ddgTagInp" class="ddg-input" value="${escapeHtml(ui.ddOrgTag)}" />
            </div>
          </div>
          <textarea id="ddgIngestArea" class="ddg-textarea" placeholder='${escapeHtml(samplePayload)}'>${escapeHtml(ui.ingestJson)}</textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-primary" id="ddgApplyIngestBtn">📥 Ingest Metric Snapshot into Live Charts</button>
          </div>
        </div>
      </section>
    `;
  }

  function renderNewMonitorModal() {
    return `
      <div class="modal-backdrop" id="ddgMonBackdrop">
        <div class="ddg-modal-box">
          <div class="ddg-card-head">
            <span>+ Create Custom Datadog Golden Signal Monitor</span>
            <button type="button" class="icon-btn" id="ddgCloseMonBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Monitor Name *</label>
              <input type="text" id="ddgMName" class="ddg-input" placeholder="e.g. [P1] Billing Worker p99 Latency > 750ms" />
            </div>
            <div class="ddg-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Target Service</label>
                <select id="ddgMSvc" class="ddg-select">
                  ${services.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Golden Signal</label>
                <select id="ddgMSig" class="ddg-select">
                  <option value="Latency">Latency</option>
                  <option value="Traffic">Traffic</option>
                  <option value="Errors">Errors</option>
                  <option value="Saturation">Saturation</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Severity</label>
                <select id="ddgMSev" class="ddg-select">
                  <option value="P0">P0 Critical</option>
                  <option value="P1" selected>P1 High</option>
                  <option value="P2">P2 Medium</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Threshold Condition</label>
                <input type="text" id="ddgMTh" class="ddg-input" value="> 750ms" />
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Datadog Query Expression</label>
              <input type="text" id="ddgMQry" class="ddg-input" style="font-family:var(--font-mono);" value="avg(last_5m):p99:trace.http.request{env:prod} > 750" />
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="ddgCancelMonBtn">Cancel</button>
            <button type="button" class="btn-primary" id="ddgSaveMonBtn">Publish Monitor</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, svc, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Header Controls
    q('ddgStreamBtn')?.addEventListener('click', () => {
      ui.streaming = !ui.streaming;
      if (ui.streaming) startStreamLoop();
      else stopStreamLoop();
      ctx.toast(ui.streaming ? 'Resumed live 2.4s telemetry stream.' : 'Paused live telemetry stream.');
      renderUI(ctx);
    });

    q('ddgExportBtn')?.addEventListener('click', () => {
      const snap = {
        schema: 'ops360-datadog-signals-v1',
        exportedAt: new Date().toISOString(),
        exportedBy: user.name,
        timeframe: ui.timeframe,
        services: services.map((s) => ({
          id: s.id,
          env: s.env,
          build: s.build,
          health: getServiceHealth(s),
          sloTarget: s.sloTarget,
          sloCurrent: s.sloCurrent,
          latest: {
            latencyMs: s.series.latency[s.series.latency.length - 1],
            trafficRps: s.series.traffic[s.series.traffic.length - 1],
            errorPct: s.series.error[s.series.error.length - 1],
            saturationPct: s.series.saturation[s.series.saturation.length - 1]
          }
        })),
        monitors
      };
      downloadFile(JSON.stringify(snap, null, 2), `ops360-datadog-golden-signals-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast('Exported Datadog Golden Signals snapshot (.json).');
    });

    q('ddgAiTriageBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const latestSummary = services.map((s) =>
          `${s.name} [${getServiceHealth(s)}] p99=${Math.round(s.series.latency.at(-1))}ms, rps=${Math.round(s.series.traffic.at(-1))}, err=${s.series.error.at(-1)}%, sat=${s.series.saturation.at(-1)}%, budget=${s.budgetRemainingPct}%`
        ).join('\n');
        const activeMons = monitors.filter((m) => m.status === 'ALERT' || m.status === 'WARN').map((m) => `[${m.status}/${m.severity}] ${m.name} (${m.currentValue})`).join('\n');

        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Principal SRE advising Team Lead Dayanidhi on live Datadog Golden Signals telemetry.\n\nFLEET SIGNALS:\n${latestSummary}\n\nACTIVE MONITORS:\n${activeMons || 'None'}\n\nProvide: (1) Primary Cascading Failure Chain, (2) Immediate Containment Command / Rollback Action, and (3) Customer Communication Priority for Salesforce Cases.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('ddgCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI SRE Triage Brief.');
    });
    q('ddgCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Sub-tabs
    activeContainer.querySelectorAll('[data-ddg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.ddgTab; renderUI(ctx); });
    });

    // Signals Tab
    activeContainer.querySelectorAll('[data-ddg-tf]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.timeframe = btn.dataset.ddgTf; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-pick-svc]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.selectedServiceId = btn.dataset.pickSvc; renderUI(ctx); });
    });

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';
    q('ddgToggleSpikeBtn')?.addEventListener('click', () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Toggle Chaos Incident Spike'))) return;
      svc.spiking = !svc.spiking;
      for (let i = 0; i < 4; i++) tickTelemetry();
      window.OpsGuard?.log('obs:spike_toggle', `${svc.spiking ? 'Injected chaos spike' : 'Mitigated spike'} on ${svc.name}.`, svc.spiking ? 'warn' : 'info');
      ctx.toast(svc.spiking ? `🔥 Injected incident spike on ${svc.name}!` : `🧊 Mitigating ${svc.name} back toward nominal baseline.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    q('ddgSpawnSvcCaseBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn Datadog Incident Case'))) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const h = getServiceHealth(svc);
      const created = await window.OpsTickets.create({
        itilType: 'Incident',
        subject: `[DATADOG ${h}] ${svc.name} Golden Signal Anomaly (${Math.round(svc.series.latency.at(-1))}ms p99 / ${svc.series.error.at(-1)}% err)`,
        description: `Auto-spawned from Part 16 Datadog Golden Signals Dashboard.\nService: ${svc.name} (${svc.env}, ${svc.build})\nLatency p99: ${Math.round(svc.series.latency.at(-1))}ms\nTraffic: ${Math.round(svc.series.traffic.at(-1))} RPS\nError Rate: ${svc.series.error.at(-1)}%\nSaturation: ${svc.series.saturation.at(-1)}%`,
        accountName: 'Global Platform Fleet',
        contactName: user.name,
        priority: h === 'DEGRADED' ? 'P0' : 'P1',
        status: 'Working',
        queue: 'L3 Engineering Bridge',
        owner: user.name,
        cmdbCi: svc.name,
        origin: 'Datadog Golden Signals',
        tags: ['datadog-alert', 'golden-signals', svc.name]
      });
      svc.linkedCaseId = created.id;
      svc.linkedCaseNumber = created.caseNumber;
      window.OpsGuard?.log('obs:case_spawned', `Spawned Salesforce Case #${created.caseNumber} from Datadog service ${svc.name}.`, 'warn');
      ctx.toast(`Spawned Salesforce Case #${created.caseNumber} for ${svc.name}!`);
      renderUI(ctx);
    });

    // Monitors Tab
    activeContainer.querySelectorAll('[data-mon-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.monStatusFilter = btn.dataset.monFilter; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-inspect-svc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.selectedServiceId = btn.dataset.inspectSvc;
        ui.tab = 'signals';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-toggle-mute]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Mute/Unmute Datadog Monitor'))) return;
        const m = monitors.find((x) => x.id === btn.dataset.toggleMute);
        if (!m) return;
        if (m.status === 'MUTED') {
          m.status = m.severity === 'P0' ? 'ALERT' : 'WARN';
          m.mutedUntil = null;
          window.OpsGuard?.log('obs:monitor_unmuted', `Unmuted Datadog monitor ${m.id} (${m.name}).`, 'info');
          ctx.toast(`Unmuted ${m.id}.`);
        } else {
          m.status = 'MUTED';
          m.mutedUntil = new Date(Date.now() + 2 * 3600000).toISOString();
          window.OpsGuard?.log('obs:monitor_muted', `Muted Datadog monitor ${m.id} for 2 hours.`, 'warn');
          ctx.toast(`Muted ${m.id} for 2 hours (logged in Audit Trail).`);
        }
        await persistMonitors();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-spawn-mon-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const m = monitors.find((x) => x.id === btn.dataset.spawnMonCase);
        if (!m) return;
        if (m.linkedCaseNumber) {
          const all = window.OpsTickets?.list?.() || [];
          const hit = all.find((c) => String(c.caseNumber) === String(m.linkedCaseNumber));
          if (hit) {
            localStorage.setItem('ops360_active_case_id', hit.id);
            window.OpsModules?.open('itil-ticket-studio');
            return;
          }
        }
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn Case from Datadog Monitor'))) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) return;
        const created = await window.OpsTickets.create({
          itilType: 'Incident',
          subject: `[${m.id}] ${m.name}`,
          description: `Triggered Datadog Monitor: ${m.name}\nQuery: ${m.query}\nObserved: ${m.currentValue}\nThreshold: ${m.threshold}`,
          accountName: 'Global Platform Fleet',
          contactName: user.name,
          priority: m.severity || 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: user.name,
          cmdbCi: m.serviceId,
          origin: 'Datadog Monitor',
          tags: ['datadog-monitor', m.signal.toLowerCase()]
        });
        m.linkedCaseNumber = created.caseNumber;
        await persistMonitors();
        ctx.toast(`Created Salesforce Case #${created.caseNumber} from ${m.id}!`);
        renderUI(ctx);
      });
    });

    q('ddgResetMonBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo Datadog Monitors'))) return;
      monitors = buildSeedMonitors();
      await persistMonitors();
      ctx.toast('Restored default Datadog monitors.');
      renderUI(ctx);
    });

    q('ddgNewMonBtn')?.addEventListener('click', () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Open Monitor Builder'))) return;
      ui.showNewMonModal = true;
      renderUI(ctx);
    });

    // New Monitor Modal
    const closeMon = () => { ui.showNewMonModal = false; renderUI(ctx); };
    q('ddgCloseMonBtn')?.addEventListener('click', closeMon);
    q('ddgCancelMonBtn')?.addEventListener('click', closeMon);
    q('ddgMonBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'ddgMonBackdrop') closeMon(); });
    q('ddgSaveMonBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Publish Datadog Monitor'))) return;
      const name = (q('ddgMName')?.value || '').trim();
      if (!name) { ctx.toast('Enter a monitor name.'); return; }
      const newMon = {
        id: 'DD-MON-' + (107 + monitors.length),
        name,
        serviceId: q('ddgMSvc')?.value || services[0].id,
        signal: q('ddgMSig')?.value || 'Latency',
        query: (q('ddgMQry')?.value || '').trim() || 'avg(last_5m):trace.http.request{env:prod}',
        severity: q('ddgMSev')?.value || 'P1',
        status: 'OK',
        currentValue: 'Baseline OK',
        threshold: (q('ddgMTh')?.value || '> 500ms').trim(),
        mutedUntil: null,
        linkedCaseNumber: '',
        triggeredAt: ''
      };
      monitors.unshift(newMon);
      await persistMonitors();
      window.OpsGuard?.log('obs:monitor_created', `Created custom Datadog monitor ${newMon.id}: ${newMon.name}.`, 'info');
      ui.showNewMonModal = false;
      ctx.toast(`Published Datadog monitor ${newMon.id}.`);
      renderUI(ctx);
    });

    // Ingest Tab
    q('ddgSiteSel')?.addEventListener('change', (e) => { ui.ddSite = e.target.value; });
    q('ddgTagInp')?.addEventListener('input', (e) => { ui.ddOrgTag = e.target.value; });
    q('ddgIngestArea')?.addEventListener('input', (e) => { ui.ingestJson = e.target.value; });
    q('ddgLoadSampleIngestBtn')?.addEventListener('click', () => {
      ui.ingestJson = JSON.stringify({
        serviceId: 'svc-api-edge',
        latencyMs: 920,
        trafficRps: 3450,
        errorPct: 2.9,
        saturationPct: 88
      }, null, 2);
      renderUI(ctx);
    });

    q('ddgApplyIngestBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Ingest Datadog Metric Snapshot'))) return;
      try {
        const data = JSON.parse(q('ddgIngestArea')?.value || '{}');
        const target = services.find((s) => s.id === data.serviceId) || services[0];
        const parseFiniteNum = (v) => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(Number(v)) ? Number(v) : null;
        const lat = parseFiniteNum(data.latencyMs);
        const rps = parseFiniteNum(data.trafficRps);
        const errP = parseFiniteNum(data.errorPct);
        const satP = parseFiniteNum(data.saturationPct);
        if (lat !== null) target.series.latency.push(lat);
        if (rps !== null) target.series.traffic.push(rps);
        if (errP !== null) target.series.error.push(errP);
        if (satP !== null) target.series.saturation.push(satP);
        ui.selectedServiceId = target.id;
        ui.tab = 'signals';
        ctx.toast(`Ingested live metric point into ${target.name}!`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Invalid JSON payload: ${err.message}`, 3600);
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 16 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      stopStreamLoop();
      activeContainer = null;
      activeCtx = null;
    }
  });
})();