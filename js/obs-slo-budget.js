/* ==========================================================================
   PART 21: OpsCommand 360 — SLO Error Budget & Burn-Rate Calculator (Hub 3)
   File: js/obs-slo-budget.js
   Exposes: window.OpsSLO (SLO Ledger, Burn-Rate Math & Release Freeze Engine)
   Registers: Auto-matches Part 21 manifest ID (fallback: 'obs-slo-budget')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '21')?.id) ||
    'obs-slo-budget';
  const VAULT_NS = 'obs_slo_budget';

  const NINES_PRESETS = [
    { label: '99.5%',   val: 99.5 },
    { label: '99.9%',   val: 99.9 },
    { label: '99.95%',  val: 99.95 },
    { label: '99.99%',  val: 99.99 },
    { label: '99.999%', val: 99.999 }
  ];

  const POLICY_TIERS = [
    { band: '50% – 100% Budget Left', gate: 'DEPLOY OPEN',    badge: 'slo-b-ok',   action: 'Normal CI/CD feature velocity. Standard automated canary rollouts permitted.' },
    { band: '20% – 49% Budget Left',  gate: 'CANARY ONLY',    badge: 'slo-b-warn', action: 'Team Lead review required for schema/pool changes. 5% canary bake for ≥ 60m.' },
    { band: '1% – 19% Budget Left',   gate: 'FEATURE FREEZE', badge: 'slo-b-crit', action: 'Freeze non-critical releases. Shift L3 sprint capacity to reliability & rollback hardening.' },
    { band: '0% Exhausted (Breached)', gate: 'HARD FREEZE + MSA', badge: 'slo-b-crit', action: 'Mandatory P0/P1 postmortem, Exec sponsor update, and Part 12 Enterprise MSA credit check.' }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED SERVICE SLO LEDGER (CORRELATED WITH PARTS 12, 16, 19 & 20)
     ------------------------------------------------------------------------ */
  function buildSeedSlos() {
    return [
      {
        id: 'SLO-01',
        name: 'Webhook Dispatcher Availability (HTTP non-5xx)',
        service: 'svc-webhook-dispatcher',
        sliType: 'Availability',
        tier: 'Tier-0 Critical',
        targetPct: 99.95,
        windowDays: 30,
        consumedMin: 17.7, // out of 21.6m allowed -> 18% left
        burn1h: 6.4,
        burn6h: 3.1,
        burn24h: 1.9,
        freezeOverride: '', // '' (auto) | 'DEPLOY OPEN' | 'CANARY ONLY' | 'FEATURE FREEZE'
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        owner: 'Dayanidhi',
        burndown: [100, 99, 98, 96, 95, 94, 93, 91, 88, 86, 84, 72, 46, 18],
        incidents: [
          { at: 'Today', label: 'v4.12.3 HikariCP Pool 504 Storm (Case #00491822)', burnMin: 14.2 },
          { at: '6d ago', label: 'BOM-02 Edge Transient Retry Spike', burnMin: 3.5 }
        ]
      },
      {
        id: 'SLO-02',
        name: 'Okta / SAML SSO Authentication Success',
        service: 'svc-sso-gateway',
        sliType: 'Availability',
        tier: 'Tier-0 Critical',
        targetPct: 99.95,
        windowDays: 30,
        consumedMin: 12.1, // out of 21.6m -> 44% left
        burn1h: 2.8,
        burn6h: 1.6,
        burn24h: 1.1,
        freezeOverride: '',
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        owner: 'Bhavana',
        burndown: [100, 98, 97, 96, 94, 92, 90, 88, 85, 80, 74, 65, 52, 44],
        incidents: [
          { at: 'Today', label: 'SCIM NameID Mismatch 401 Loop (Case #00491825)', burnMin: 7.6 },
          { at: '11d ago', label: 'IdP Metadata Refresh Skew', burnMin: 4.5 }
        ]
      },
      {
        id: 'SLO-03',
        name: 'Envoy Global API Edge Availability',
        service: 'svc-api-edge',
        sliType: 'Availability',
        tier: 'Tier-0 Critical',
        targetPct: 99.99,
        windowDays: 30,
        consumedMin: 0.35, // out of 4.32m -> 92% left
        burn1h: 0.4,
        burn6h: 0.3,
        burn24h: 0.2,
        freezeOverride: '',
        linkedCaseId: 'SF-00491814',
        linkedCaseNumber: '00491814',
        owner: 'Misba',
        burndown: [100, 100, 99, 99, 98, 98, 97, 97, 96, 95, 95, 94, 93, 92],
        incidents: [
          { at: '9d ago', label: 'Regional POP Warmup Latency Jitter', burnMin: 0.35 }
        ]
      },
      {
        id: 'SLO-04',
        name: 'Postgres Primary Query Latency (p95 < 120ms)',
        service: 'svc-postgres-primary',
        sliType: 'Latency',
        tier: 'Tier-0 Data',
        targetPct: 99.95,
        windowDays: 30,
        consumedMin: 9.1, // out of 21.6m -> 58% left
        burn1h: 2.1,
        burn6h: 1.4,
        burn24h: 0.9,
        freezeOverride: '',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        owner: 'Dayanidhi',
        burndown: [100, 99, 98, 97, 96, 94, 93, 91, 89, 86, 82, 74, 66, 58],
        incidents: [
          { at: 'Today', label: 'Lock Wait Contention on webhook_deliveries', burnMin: 6.4 },
          { at: '14d ago', label: 'Autovacuum IO Burst', burnMin: 2.7 }
        ]
      },
      {
        id: 'SLO-05',
        name: 'Salesforce Case & Omni-Channel Sync Bridge',
        service: 'svc-sf-sync-bridge',
        sliType: 'Availability',
        tier: 'Tier-1 Core',
        targetPct: 99.90,
        windowDays: 30,
        consumedMin: 5.2, // out of 43.2m -> 88% left
        burn1h: 0.5,
        burn6h: 0.4,
        burn24h: 0.3,
        freezeOverride: '',
        linkedCaseId: '',
        linkedCaseNumber: '',
        owner: 'Misba',
        burndown: [100, 99, 99, 98, 97, 96, 96, 95, 94, 93, 92, 91, 89, 88],
        incidents: [
          { at: '12d ago', label: 'Salesforce API Maintenance Window Retry', burnMin: 5.2 }
        ]
      },
      {
        id: 'SLO-06',
        name: 'Billing & Stripe Proration Worker Accuracy',
        service: 'svc-billing-stripe',
        sliType: 'Availability',
        tier: 'Tier-1 Core',
        targetPct: 99.90,
        windowDays: 30,
        consumedMin: 8.2, // out of 43.2m -> 81% left
        burn1h: 0.7,
        burn6h: 0.5,
        burn24h: 0.4,
        freezeOverride: '',
        linkedCaseId: 'SF-00491811',
        linkedCaseNumber: '00491811',
        owner: 'Bhavana',
        burndown: [100, 99, 98, 96, 95, 93, 92, 90, 89, 87, 86, 84, 82, 81],
        incidents: [
          { at: '5d ago', label: 'Stripe Webhook Idempotency Replay Window', burnMin: 8.2 }
        ]
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let slos = buildSeedSlos();

  const ui = {
    tab: 'portfolio', // 'portfolio' | 'calculator' | 'simulator' | 'policy'
    selectedSloId: 'SLO-01',
    gateFilter: 'all', // 'all' | 'FREEZE' | 'CANARY' | 'OPEN'

    // Calculator State
    calcTarget: 99.95,
    calcDays: 30,
    calcRps: 680,
    calcObsErrPct: 0.45,

    // Outage Simulator State
    simSloId: 'SLO-01',
    simDurationMin: 12,
    simBlastPct: 50,
    simLabel: 'Regional BOM-02 Failover Outage',

    // New SLO Builder State
    bName: '',
    bService: 'svc-api-edge',
    bType: 'Availability',
    bTier: 'Tier-1 Core',
    bTarget: 99.95,
    bDays: 30,

    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (slo- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('slo-styles')) return;
    const style = document.createElement('style');
    style.id = 'slo-styles';
    style.textContent = `
      .slo-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .slo-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .slo-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .slo-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .slo-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .slo-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .slo-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .slo-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .slo-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .slo-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .slo-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .slo-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .slo-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .slo-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .slo-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .slo-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .slo-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .slo-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .slo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
      .slo-item-card {
        padding: 18px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); border-left: 4px solid var(--status-ok);
        display: flex; flex-direction: column; gap: 12px; flex-shrink: 0; height: auto;
        cursor: pointer; transition: transform 180ms var(--ease-spring), border-color 150ms ease;
      }
      .slo-item-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .slo-item-card.selected { box-shadow: var(--shadow-md), 0 0 0 2px rgba(14, 165, 233, 0.32); }
      .slo-item-card.gate-freeze { border-left-color: var(--status-crit); }
      .slo-item-card.gate-canary { border-left-color: var(--status-warn); }

      .slo-split { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 18px; align-items: start; }
      .slo-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .slo-bar-track { height: 9px; border-radius: 999px; background: var(--bg-input); border: 1px solid var(--border-subtle); overflow: hidden; }
      .slo-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .slo-svg { width: 100%; height: 155px; display: block; overflow: visible; }

      .slo-kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
      .slo-kv-box {
        padding: 11px 13px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .slo-kv-box small { display: block; font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 3px; }
      .slo-kv-box strong { font-family: var(--font-display); font-size: 18px; font-weight: 800; }

      .slo-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .slo-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .slo-table th {
        text-align: left; padding: 11px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .slo-table td { padding: 11px 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }

      .slo-input, .slo-select {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .slo-input:focus, .slo-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .slo-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 300px; overflow-y: auto;
      }

      .slo-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .slo-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .slo-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .slo-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .slo-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .slo-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .slo-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .slo-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .slo-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .slo-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 960px) {
        .slo-split { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .slo-wrap { gap: 14px; }
        .slo-header { padding: 16px; }
        .slo-header h2 { font-size: 17px; }
        .slo-toolbar { width: 100%; }
        .slo-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .slo-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .slo-stat { padding: 13px 14px; }
        .slo-stat-val { font-size: 20px; }
        .slo-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .slo-tabs::-webkit-scrollbar { display: none; }
        .slo-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .slo-grid, .slo-form-grid { grid-template-columns: 1fr; }
        .slo-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. SRE ERROR BUDGET & MULTI-WINDOW BURN-RATE MATH ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatDurationMin(mins) {
    const m = Math.max(0, Number(mins || 0));
    if (m < 1) return `${Math.round(m * 60)}s`;
    if (m < 120) return `${m.toFixed(1)}m`;
    const hrs = m / 60;
    if (hrs < 48) return `${hrs.toFixed(1)}h`;
    return `${(hrs / 24).toFixed(1)}d`;
  }

  function computeSloMath(slo) {
    const windowMin = Math.max(1, Number(slo.windowDays || 30)) * 1440;
    const errFraction = Math.max(0.000001, (100 - Number(slo.targetPct || 99.9)) / 100);
    const allowedMin = windowMin * errFraction;
    const consumedMin = Math.max(0, Number(slo.consumedMin || 0));
    const remainingMin = Math.max(0, allowedMin - consumedMin);
    const remainingPct = Math.max(0, Math.min(100, Number(((remainingMin / allowedMin) * 100).toFixed(1))));
    const actualPct = Math.max(0, Number((100 - (consumedMin / windowMin) * 100).toFixed(4)));

    let autoGate = 'DEPLOY OPEN';
    if (remainingPct <= 0) autoGate = 'HARD FREEZE';
    else if (remainingPct < 20 || slo.burn1h >= 6) autoGate = 'FEATURE FREEZE';
    else if (remainingPct < 50 || slo.burn1h >= 2.5) autoGate = 'CANARY ONLY';

    const gate = slo.freezeOverride || autoGate;
    const msaCreditRisk = actualPct < slo.targetPct ? (actualPct < slo.targetPct - 0.15 ? '25% MSA Credit' : '10% MSA Credit') : 'None';

    return { windowMin, allowedMin, consumedMin, remainingMin, remainingPct, actualPct, autoGate, gate, msaCreditRisk };
  }

  function computeSimBurn(dur, blast) {
    const rawDur = Number(dur);
    const rawBlast = Number(blast);
    const d = Math.max(0.1, (dur !== '' && dur != null && Number.isFinite(rawDur)) ? rawDur : 0.1);
    const b = Math.max(1, Math.min(100, (blast !== '' && blast != null && Number.isFinite(rawBlast)) ? rawBlast : 100));
    return Number((d * (b / 100)).toFixed(2));
  }

  function computeCalculator(targetPct, days, rps, obsErrPct) {
    const fin = (v, fb) => { const n = Number(v); return (v !== '' && v != null && Number.isFinite(n)) ? n : fb; };
    const safeTarget = Math.max(90, Math.min(99.9999, fin(targetPct, 99.95)));
    const safeDays = Math.max(1, Math.min(365, fin(days, 30)));
    const safeRps = Math.max(1, fin(rps, 100));
    const safeObsErr = Math.max(0, fin(obsErrPct, 0));

    const windowMin = safeDays * 1440;
    const windowSec = windowMin * 60;
    const errBudgetPct = Math.max(0.0001, 100 - safeTarget);
    const allowedMin = windowMin * (errBudgetPct / 100);
    const totalRequests = safeRps * windowSec;
    const allowedBadReq = Math.round(totalRequests * (errBudgetPct / 100));
    const burnRate = Number((safeObsErr / errBudgetPct).toFixed(2));
    const exhaustHours = burnRate > 0 ? Number(((safeDays * 24) / burnRate).toFixed(1)) : Infinity;

    // Google SRE Multi-Window Alert Thresholds
    const tiers = [
      { name: 'Tier 1 — Fast Burn (P0 Page)',     longWin: '1h',  shortWin: '5m',  budgetPct: '2%',  burn: 14.4, errRatePct: Number((errBudgetPct * 14.4).toFixed(3)), severity: 'P0' },
      { name: 'Tier 2 — Medium Burn (P1 Page)',   longWin: '6h',  shortWin: '30m', budgetPct: '5%',  burn: 6.0,  errRatePct: Number((errBudgetPct * 6.0).toFixed(3)),  severity: 'P1' },
      { name: 'Tier 3 — Slow Burn (P2 Ticket)',   longWin: '24h', shortWin: '2h',  budgetPct: '10%', burn: 3.0,  errRatePct: Number((errBudgetPct * 3.0).toFixed(3)),  severity: 'P2' },
      { name: 'Tier 4 — Baseline Drift (Notice)', longWin: '72h', shortWin: '6h',  budgetPct: '10%', burn: 1.0,  errRatePct: Number((errBudgetPct * 1.0).toFixed(3)),  severity: 'P3' }
    ];

    return { safeTarget, safeDays, safeRps, safeObsErr, errBudgetPct, allowedMin, totalRequests, allowedBadReq, burnRate, exhaustHours, tiers };
  }

  function buildBurndownSvg(slo, math) {
    const pts = (slo.burndown && slo.burndown.length ? slo.burndown : [100, math.remainingPct]);
    const w = 560;
    const h = 148;
    const padT = 14;
    const padB = 20;
    const plotH = h - padT - padB;
    const col = math.remainingPct < 20 ? '#f43f5e' : math.remainingPct < 50 ? '#f59e0b' : '#10b981';

    const coords = pts.map((v, i) => {
      const x = pts.length > 1 ? (i / (pts.length - 1)) * w : w / 2;
      const y = padT + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

    const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const areaD = `${lineD} L${w},${padT + plotH} L0,${padT + plotH} Z`;
    const freezeY = Number((padT + plotH - 0.2 * plotH).toFixed(1));
    const canaryY = Number((padT + plotH - 0.5 * plotH).toFixed(1));
    const last = coords[coords.length - 1] || [w, padT];
    const gid = 'sloG_' + Math.random().toString(36).slice(2, 7);

    return `
      <svg class="slo-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${col}" stop-opacity="0.34" />
            <stop offset="100%" stop-color="${col}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="0" y1="${padT}" x2="${w}" y2="${padT}" stroke="currentColor" stroke-opacity="0.10" />
        <line x1="0" y1="${canaryY}" x2="${w}" y2="${canaryY}" stroke="#f59e0b" stroke-opacity="0.55" stroke-dasharray="4 4" />
        <text x="6" y="${canaryY - 4}" fill="#f59e0b" font-size="10" font-family="monospace" font-weight="700">50% Canary Gate</text>
        <line x1="0" y1="${freezeY}" x2="${w}" y2="${freezeY}" stroke="#f43f5e" stroke-opacity="0.72" stroke-dasharray="5 4" />
        <text x="6" y="${freezeY - 4}" fill="#f43f5e" font-size="10" font-family="monospace" font-weight="700">20% Feature Freeze Threshold</text>
        <line x1="0" y1="${padT + plotH}" x2="${w}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.18" />
        <path d="${areaD}" fill="url(#${gid})" />
        <path d="${lineD}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="${col}" stroke="#ffffff" stroke-width="1.8" />
      </svg>
    `;
  }

  function buildDatadogSloExport(calc) {
    return JSON.stringify({
      name: `OpsCommand SLO (${calc.safeTarget}% over ${calc.safeDays}d)`,
      type: 'metric',
      thresholds: [{ timeframe: `${calc.safeDays}d`, target: calc.safeTarget, warning: Number((calc.safeTarget + (100 - calc.safeTarget) * 0.2).toFixed(3)) }],
      burn_rate_monitors: calc.tiers.slice(0, 3).map((t) => ({
        name: `[${t.severity}] ${t.name}`,
        query: `burn_rate("slo_id").over("${calc.safeDays}d").long_window("${t.longWin}").short_window("${t.shortWin}") > ${t.burn}`,
        trigger_error_rate_pct: t.errRatePct
      }))
    }, null, 2);
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE, DATADOG SYNC & GLOBAL API: window.OpsSLO
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('slo_ledger_v1');
        if (Array.isArray(saved) && saved.length) slos = saved;
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('slo_ledger_v1', slos, { pinned: true });
    }
    window.OpsBus?.emit('obs:slo_updated', {
      total: slos.length,
      frozen: slos.filter((s) => computeSloMath(s).gate.includes('FREEZE')).length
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

  const OpsSLO = {
    async ready() { await hydrate(); return slos.slice(); },
    list: () => slos.map((s) => ({ ...s, computed: computeSloMath(s) })),
    calculate: computeCalculator,
    getFrozenServices: () => slos.filter((s) => computeSloMath(s).gate.includes('FREEZE')).map((s) => s.service)
  };
  window.OpsSLO = OpsSLO;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const enriched = slos.map((s) => ({ slo: s, math: computeSloMath(s) }));
    const frozenCount = enriched.filter((x) => x.math.gate.includes('FREEZE')).length;
    const canaryCount = enriched.filter((x) => x.math.gate === 'CANARY ONLY').length;
    const avgBudget = Math.round(enriched.reduce((a, b) => a + b.math.remainingPct, 0) / Math.max(1, enriched.length));
    const maxBurn = Math.max(0, ...slos.map((s) => Number(s.burn1h || 0))).toFixed(1);

    const activePair = enriched.find((x) => x.slo.id === ui.selectedSloId) || enriched[0];
    if (activePair) ui.selectedSloId = activePair.slo.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="slo-wrap">
        <!-- HEADER -->
        <section class="slo-header">
          <div>
            <h2>
              🎯 SLO Error Budget &amp; Burn-Rate Calculator
              <span class="slo-badge ${frozenCount ? 'slo-b-crit' : canaryCount ? 'slo-b-warn' : 'slo-b-ok'}">
                ${frozenCount ? `❄️ ${frozenCount} DEPLOY FREEZE ACTIVE` : canaryCount ? `⚠️ ${canaryCount} CANARY GATE` : '✓ ALL BUDGETS HEALTHY'}
              </span>
            </h2>
            <p>Google SRE multi-window burn-rate alerts, 30-day error budget burndown charts, release-freeze governance, and Enterprise MSA SLA credit modeling.</p>
          </div>
          <div class="slo-toolbar">
            <button type="button" class="btn-secondary" id="sloSyncDdBtn">🔄 Sync Part 16 Datadog</button>
            <button type="button" class="btn-secondary" id="sloExportCsvBtn">⬇ Export SLO .csv</button>
            <button type="button" class="btn-primary" id="sloAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Advising...' : '🤖 AI Release Gate Brief'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="slo-stats">
          <div class="slo-stat">
            <div class="slo-stat-lbl">Active Freeze Gates</div>
            <div class="slo-stat-val" style="color:${frozenCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${frozenCount}</div>
            <div class="slo-stat-sub">${canaryCount} canary-only • ${slos.length} tracked SLOs</div>
          </div>
          <div class="slo-stat">
            <div class="slo-stat-lbl">Fleet Mean Budget Left</div>
            <div class="slo-stat-val" style="color:${avgBudget >= 60 ? 'var(--status-ok)' : avgBudget >= 35 ? 'var(--status-warn)' : 'var(--status-crit)'};">${avgBudget}%</div>
            <div class="slo-stat-sub">Rolling 30-day compliance window</div>
          </div>
          <div class="slo-stat">
            <div class="slo-stat-lbl">Peak 1h Fast-Burn Rate</div>
            <div class="slo-stat-val" style="color:${Number(maxBurn) >= 6 ? 'var(--status-crit)' : Number(maxBurn) >= 2 ? 'var(--status-warn)' : 'var(--status-ok)'};">${maxBurn}x</div>
            <div class="slo-stat-sub">Page threshold: ≥ 6.0x (P1) / 14.4x (P0)</div>
          </div>
          <div class="slo-stat">
            <div class="slo-stat-lbl">MSA Credit Risk Services</div>
            <div class="slo-stat-val" style="color:${enriched.some((x) => x.math.msaCreditRisk !== 'None') ? 'var(--status-warn)' : 'var(--status-ok)'};">${enriched.filter((x) => x.math.msaCreditRisk !== 'None').length}</div>
            <div class="slo-stat-sub">Linked to Part 12 Credit Memos</div>
          </div>
        </section>

        <!-- AI RELEASE GATE ADVISORY -->
        ${ui.aiBrief ? `
          <section class="slo-card">
            <div class="slo-card-head">
              <span>🤖 AI SRE Error Budget &amp; Release Gate Brief <span class="slo-badge slo-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="slo-mini-btn" id="sloCopyAiBtn">📋 Copy</button>
                <button type="button" class="slo-mini-btn" id="sloCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="slo-card-body">
              <div class="slo-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="slo-tabs">
          <button type="button" class="slo-tab ${ui.tab === 'portfolio' ? 'active' : ''}" data-slo-tab="portfolio">🎯 Fleet SLOs &amp; Freeze Gates (${slos.length})</button>
          <button type="button" class="slo-tab ${ui.tab === 'calculator' ? 'active' : ''}" data-slo-tab="calculator">🧮 Burn-Rate &amp; Nines Calculator</button>
          <button type="button" class="slo-tab ${ui.tab === 'simulator' ? 'active' : ''}" data-slo-tab="simulator">💥 Outage Impact Simulator</button>
          <button type="button" class="slo-tab ${ui.tab === 'policy' ? 'active' : ''}" data-slo-tab="policy">📜 Policy &amp; New SLO</button>
        </div>

        ${ui.tab === 'portfolio' ? renderPortfolioTab(enriched, activePair, isLead, isReadOnly) : ''}
        ${ui.tab === 'calculator' ? renderCalculatorTab() : ''}
        ${ui.tab === 'simulator' ? renderSimulatorTab(enriched, isReadOnly) : ''}
        ${ui.tab === 'policy' ? renderPolicyTab(isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, enriched, activePair, user, isLead, isReadOnly);
  }

  function renderPortfolioTab(enriched, activePair, isLead, isReadOnly) {
    const visible = enriched.filter(({ math }) => {
      if (ui.gateFilter === 'FREEZE') return math.gate.includes('FREEZE');
      if (ui.gateFilter === 'CANARY') return math.gate === 'CANARY ONLY';
      if (ui.gateFilter === 'OPEN') return math.gate === 'DEPLOY OPEN';
      return true;
    });

    return `
      <!-- FOCUSED SERVICE BURNDOWN CHART -->
      ${activePair ? `
        <section class="slo-card">
          <div class="slo-card-head">
            <span>
              📉 30-Day Error Budget Burndown — <strong>${escapeHtml(activePair.slo.name)}</strong>
              <span class="slo-badge ${activePair.math.gate.includes('FREEZE') ? 'slo-b-crit' : activePair.math.gate === 'CANARY ONLY' ? 'slo-b-warn' : 'slo-b-ok'}" style="margin-left:6px;">${escapeHtml(activePair.math.gate)}</span>
            </span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${activePair.slo.linkedCaseId ? `<button type="button" class="slo-mini-btn" data-open-case="${escapeHtml(activePair.slo.linkedCaseId)}">🔎 Case #${escapeHtml(activePair.slo.linkedCaseNumber)}</button>` : ''}
              ${activePair.math.msaCreditRisk !== 'None' ? `<button type="button" class="slo-mini-btn" id="sloJumpCatalogBtn">💳 Open Part 12 Credit Memo</button>` : ''}
              ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-spawn-freeze="${escapeHtml(activePair.slo.id)}">🎫 Spawn Freeze / SRE Ticket</button>` : ''}
            </div>
          </div>
          <div class="slo-card-body">
            <div class="slo-split">
              <div>
                ${buildBurndownSvg(activePair.slo, activePair.math)}
                <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);margin-top:6px;">
                  <span>Day 1 (100% Budget)</span>
                  <span>Allowed: ${formatDurationMin(activePair.math.allowedMin)} • Used: ${formatDurationMin(activePair.math.consumedMin)}</span>
                  <span>Now (${activePair.math.remainingPct}% left)</span>
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                <div class="slo-kv-grid">
                  <div class="slo-kv-box"><small>Target / Actual</small><strong>${activePair.slo.targetPct}% / ${activePair.math.actualPct.toFixed(2)}%</strong></div>
                  <div class="slo-kv-box"><small>Remaining Budget</small><strong style="color:${activePair.math.remainingPct < 20 ? 'var(--status-crit)' : 'var(--status-ok)'};">${formatDurationMin(activePair.math.remainingMin)}</strong></div>
                  <div class="slo-kv-box"><small>Burn (1h / 6h / 24h)</small><strong style="font-size:15px;">${activePair.slo.burn1h}x / ${activePair.slo.burn6h}x / ${activePair.slo.burn24h}x</strong></div>
                  <div class="slo-kv-box"><small>MSA Credit Risk</small><strong style="font-size:15px;color:${activePair.math.msaCreditRisk === 'None' ? 'var(--status-ok)' : 'var(--status-warn)'};">${escapeHtml(activePair.math.msaCreditRisk)}</strong></div>
                </div>
                <div>
                  <strong style="font-size:12px;display:block;margin-bottom:5px;">🔥 Recent Budget Deductions</strong>
                  ${(activePair.slo.incidents || []).map((inc) => `
                    <div style="display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12px;margin-bottom:5px;">
                      <span><strong>${escapeHtml(inc.at)}:</strong> ${escapeHtml(inc.label)}</span>
                      <span style="font-family:var(--font-mono);color:var(--status-crit);font-weight:700;white-space:nowrap;">-${formatDurationMin(inc.burnMin)}</span>
                    </div>
                  `).join('') || `<div style="font-size:12px;color:var(--text-muted);">No outage deductions recorded this window.</div>`}
                </div>
              </div>
            </div>
          </div>
        </section>
      ` : ''}

      <!-- FILTER BAR -->
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${[
            ['all', `All Services (${slos.length})`],
            ['FREEZE', '❄️ Frozen'],
            ['CANARY', '⚠️ Canary Only'],
            ['OPEN', '✅ Deploy Open']
          ].map(([k, lbl]) => `
            <button type="button" class="slo-mini-btn" data-gate-filter="${k}"
              style="${ui.gateFilter === k ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
              ${lbl}
            </button>
          `).join('')}
        </div>
        <button type="button" class="slo-mini-btn" id="sloResetDemoBtn">↺ Reset Demo Budgets</button>
      </div>

      <!-- SERVICE SLO CARDS -->
      <div class="slo-grid">
        ${visible.map(({ slo, math }) => {
          const isSel = activePair && slo.id === activePair.slo.id;
          const gateCls = math.gate.includes('FREEZE') ? 'gate-freeze' : math.gate === 'CANARY ONLY' ? 'gate-canary' : '';
          const bCls = math.gate.includes('FREEZE') ? 'slo-b-crit' : math.gate === 'CANARY ONLY' ? 'slo-b-warn' : 'slo-b-ok';
          const barCol = math.remainingPct < 20 ? 'var(--status-crit)' : math.remainingPct < 50 ? 'var(--status-warn)' : 'var(--status-ok)';

          return `
            <article class="slo-item-card ${gateCls} ${isSel ? 'selected' : ''}" data-pick-slo="${escapeHtml(slo.id)}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <strong>${escapeHtml(slo.id)}</strong>
                    <span class="slo-badge ${bCls}">${escapeHtml(math.gate)}</span>
                    <span class="slo-badge slo-b-muted">${escapeHtml(slo.sliType)}</span>
                  </div>
                  <h3 style="margin:0;font-size:15px;">${escapeHtml(slo.name)}</h3>
                  <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
                    <code>${escapeHtml(slo.service)}</code> &bull; Target <strong>${slo.targetPct}%</strong> (${slo.windowDays}d) &bull; Owner: ${escapeHtml(slo.owner)}
                  </div>
                </div>
                <div style="text-align:right;font-family:var(--font-mono);">
                  <div style="font-size:19px;font-weight:800;color:${barCol};">${math.remainingPct}%</div>
                  <div style="font-size:11px;color:var(--text-muted);">${formatDurationMin(math.remainingMin)} left</div>
                </div>
              </div>

              <div>
                <div class="slo-bar-track"><div class="slo-bar-fill" style="width:${math.remainingPct}%;background:${barCol};"></div></div>
                <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);font-family:var(--font-mono);margin-top:4px;">
                  <span>Used ${formatDurationMin(math.consumedMin)} / ${formatDurationMin(math.allowedMin)}</span>
                  <span>1h Burn: <strong>${slo.burn1h}x</strong></span>
                </div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="slo-mini-btn" data-open-sim="${escapeHtml(slo.id)}">💥 Simulate Outage</button>
                ${isLead ? `
                  <button type="button" class="slo-mini-btn" data-toggle-freeze="${escapeHtml(slo.id)}">
                    ${math.gate.includes('FREEZE') ? '🔓 Lift Freeze (Lead)' : '❄️ Enforce Freeze'}
                  </button>
                ` : `<span style="font-size:11px;color:var(--text-muted);align-self:center;">Lead Gate: Dayanidhi</span>`}
              </div>
            </article>
          `;
        }).join('') || `<div class="slo-card"><div class="slo-card-body" style="text-align:center;color:var(--text-muted);">No SLOs match this release-gate filter.</div></div>`}
      </div>
    `;
  }

  function renderCalculatorTab() {
    const c = computeCalculator(ui.calcTarget, ui.calcDays, ui.calcRps, ui.calcObsErrPct);
    const ddExport = buildDatadogSloExport(c);
    const exhLabel = c.exhaustHours === Infinity ? 'Never (0% Errors)' : c.exhaustHours < 24 ? `${c.exhaustHours} hours` : `${(c.exhaustHours / 24).toFixed(1)} days`;

    return `
      <div class="slo-split">
        <!-- LEFT: INTERACTIVE INPUTS -->
        <section class="slo-card">
          <div class="slo-card-head">
            <span>🧮 Interactive SRE Nines &amp; Burn-Rate Calculator</span>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${NINES_PRESETS.map((p) => `
                <button type="button" class="slo-mini-btn" style="padding:4px 8px;font-size:11px;${Number(ui.calcTarget) === p.val ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-nines-preset="${p.val}">${p.label}</button>
              `).join('')}
            </div>
          </div>
          <div class="slo-card-body">
            <div class="slo-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">SLO Target Availability (%)</label>
                <input type="number" step="0.001" min="90" max="99.999" id="sloCalcTarget" class="slo-input" value="${c.safeTarget}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Compliance Window (Days)</label>
                <select id="sloCalcDays" class="slo-select">
                  ${[7, 28, 30, 90, 365].map((d) => `<option value="${d}" ${c.safeDays === d ? 'selected' : ''}>${d} Days (${d === 30 ? 'Monthly' : d === 90 ? 'Quarterly' : d === 365 ? 'Annual' : 'Rolling'})</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Average Service Traffic (RPS)</label>
                <input type="number" min="1" id="sloCalcRps" class="slo-input" value="${c.safeRps}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Current Observed Error Rate (%)</label>
                <input type="number" step="0.01" min="0" max="100" id="sloCalcObsErr" class="slo-input" value="${c.safeObsErr}" />
              </div>
            </div>

            <div class="slo-kv-grid">
              <div class="slo-kv-box"><small>Allowed Downtime</small><strong style="color:var(--accent-primary);">${formatDurationMin(c.allowedMin)}</strong></div>
              <div class="slo-kv-box"><small>Error Budget %</small><strong>${c.errBudgetPct.toFixed(4)}%</strong></div>
              <div class="slo-kv-box"><small>Allowed Bad Requests</small><strong>${c.allowedBadReq.toLocaleString()}</strong></div>
              <div class="slo-kv-box"><small>Current Burn Rate</small><strong style="color:${c.burnRate >= 6 ? 'var(--status-crit)' : c.burnRate >= 2 ? 'var(--status-warn)' : 'var(--status-ok)'};">${c.burnRate}x</strong></div>
              <div class="slo-kv-box"><small>Time to 100% Exhaustion</small><strong style="font-size:15px;">${exhLabel}</strong></div>
              <div class="slo-kv-box"><small>Total Window Requests</small><strong style="font-size:15px;">${(c.totalRequests / 1e6).toFixed(1)}M</strong></div>
            </div>

            <!-- Multi-Window Burn Alert Table -->
            <div class="slo-table-wrap">
              <table class="slo-table">
                <thead>
                  <tr><th>Google SRE Burn Tier</th><th>Long / Short</th><th>Budget Burned</th><th>Burn Mult.</th><th>Trigger Err %</th></tr>
                </thead>
                <tbody>
                  ${c.tiers.map((t) => `
                    <tr>
                      <td><strong>${escapeHtml(t.name)}</strong></td>
                      <td style="font-family:var(--font-mono);">${t.longWin} / ${t.shortWin}</td>
                      <td>${t.budgetPct}</td>
                      <td><span class="slo-badge ${t.severity === 'P0' ? 'slo-b-crit' : t.severity === 'P1' ? 'slo-b-warn' : 'slo-b-info'}">${t.burn}x</span></td>
                      <td style="font-family:var(--font-mono);font-weight:700;">≥ ${t.errRatePct}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- RIGHT: COPY-READY DATADOG MONITOR JSON -->
        <section class="slo-card">
          <div class="slo-card-head">
            <span>🐶 Generated Datadog Multi-Burn SLO Config</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="slo-mini-btn" id="sloCopyDdJsonBtn">📋 Copy JSON</button>
              <button type="button" class="slo-mini-btn" id="sloCopyMdTableBtn">📝 Copy Markdown</button>
            </div>
          </div>
          <div class="slo-card-body">
            <div class="slo-code-box" style="min-height:360px;max-height:440px;">${escapeHtml(ddExport)}</div>
          </div>
        </section>
      </div>
    `;
  }

  function renderSimulatorTab(enriched, isReadOnly) {
    const targetPair = enriched.find((x) => x.slo.id === ui.simSloId) || enriched[0];
    const effectiveBurn = computeSimBurn(ui.simDurationMin, ui.simBlastPct);
    const projectedSlo = targetPair ? { ...targetPair.slo, consumedMin: targetPair.slo.consumedMin + effectiveBurn } : null;
    const afterMath = projectedSlo ? computeSloMath(projectedSlo) : null;

    return `
      <section class="slo-card">
        <div class="slo-card-head">
          <span>💥 What-If Outage &amp; MSA SLA Credit Impact Simulator</span>
          <span class="slo-badge slo-b-warn">Live Blast-Radius Math</span>
        </div>
        <div class="slo-card-body">
          <div class="slo-split">
            <div style="display:flex;flex-direction:column;gap:12px;">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Select Target Service SLO</label>
                <select id="sloSimSel" class="slo-select">
                  ${enriched.map(({ slo, math }) => `<option value="${escapeHtml(slo.id)}" ${targetPair && slo.id === targetPair.slo.id ? 'selected' : ''}>${escapeHtml(slo.id)} — ${escapeHtml(slo.name)} (${math.remainingPct}% left)</option>`).join('')}
                </select>
              </div>
              <div class="slo-form-grid">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Incident Duration (Minutes)</label>
                  <input type="number" min="1" max="1440" id="sloSimDur" class="slo-input" value="${ui.simDurationMin}" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Traffic Blast Radius (%)</label>
                  <input type="number" min="1" max="100" id="sloSimBlast" class="slo-input" value="${ui.simBlastPct}" />
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Incident Description (for Audit Ledger)</label>
                <input type="text" id="sloSimLbl" class="slo-input" value="${escapeHtml(ui.simLabel)}" />
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                <button type="button" class="btn-secondary" id="sloSimRecalcBtn">↻ Recalculate Preview</button>
                <button type="button" class="btn-primary" id="sloSimApplyBtn" ${isReadOnly ? 'disabled' : ''}>🔥 Record Deduction to Live SLO</button>
              </div>
            </div>

            ${targetPair && afterMath ? `
              <div style="display:flex;flex-direction:column;gap:12px;">
                <div class="slo-kv-grid">
                  <div class="slo-kv-box"><small>Effective Downtime Burn</small><strong style="color:var(--status-crit);">-${formatDurationMin(effectiveBurn)}</strong></div>
                  <div class="slo-kv-box"><small>Budget Before → After</small><strong>${targetPair.math.remainingPct}% → <span style="color:${afterMath.remainingPct < 20 ? 'var(--status-crit)' : 'var(--status-warn)'};">${afterMath.remainingPct}%</span></strong></div>
                  <div class="slo-kv-box"><small>Projected Release Gate</small><strong style="font-size:15px;color:${afterMath.gate.includes('FREEZE') ? 'var(--status-crit)' : 'var(--status-warn)'};">${escapeHtml(afterMath.gate)}</strong></div>
                  <div class="slo-kv-box"><small>Projected MSA Credit</small><strong style="font-size:15px;">${escapeHtml(afterMath.msaCreditRisk)}</strong></div>
                </div>
                <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.55;">
                  <strong>Impact Verdict:</strong> A <strong>${ui.simDurationMin}-minute</strong> incident impacting <strong>${ui.simBlastPct}%</strong> of traffic consumes <strong>${formatDurationMin(effectiveBurn)}</strong> of <code>${escapeHtml(targetPair.slo.service)}</code>'s ${formatDurationMin(targetPair.math.allowedMin)} budget.
                  ${afterMath.remainingPct <= 0 ? ' <strong style="color:var(--status-crit);">This completely exhausts the 30-day error budget and triggers a Hard Release Freeze + MSA Credit review.</strong>' : afterMath.gate.includes('FREEZE') ? ' <strong style="color:var(--status-crit);">This crosses the 20% Feature Freeze threshold.</strong>' : ' Budget remains above the Feature Freeze line.'}
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function renderPolicyTab(isReadOnly) {
    return `
      <div class="slo-split">
        <!-- GOVERNANCE POLICY MATRIX -->
        <section class="slo-card">
          <div class="slo-card-head">
            <span>📜 ITIL v4 &amp; SRE Error Budget Governance Policy</span>
            <span class="slo-badge slo-b-info">Team Lead Enforced</span>
          </div>
          <div class="slo-card-body">
            ${POLICY_TIERS.map((p) => `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:5px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:13px;">${escapeHtml(p.band)}</strong>
                  <span class="slo-badge ${p.badge}">${escapeHtml(p.gate)}</span>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(p.action)}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- NEW SLO BUILDER -->
        <section class="slo-card">
          <div class="slo-card-head">
            <span>➕ Register New Service SLO</span>
            <span class="slo-badge slo-b-ok">Saved to OpsVault</span>
          </div>
          <div class="slo-card-body">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">SLO Objective Name *</label>
              <input type="text" id="sloBName" class="slo-input" value="${escapeHtml(ui.bName)}" placeholder="e.g. Customer Portal Search Latency (p95 < 300ms)" ${isReadOnly ? 'readonly' : ''} />
            </div>
            <div class="slo-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">CMDB Service CI</label>
                <input type="text" id="sloBSvc" class="slo-input" value="${escapeHtml(ui.bService)}" ${isReadOnly ? 'readonly' : ''} />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">SLI Metric Type</label>
                <select id="sloBType" class="slo-select" ${isReadOnly ? 'disabled' : ''}>
                  <option value="Availability" ${ui.bType === 'Availability' ? 'selected' : ''}>Availability (Good / Total Requests)</option>
                  <option value="Latency" ${ui.bType === 'Latency' ? 'selected' : ''}>Latency (Requests < Threshold)</option>
                  <option value="Freshness" ${ui.bType === 'Freshness' ? 'selected' : ''}>Data Freshness / Sync Lag</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Target SLO (%)</label>
                <input type="number" step="0.01" min="90" max="99.999" id="sloBTarget" class="slo-input" value="${ui.bTarget}" ${isReadOnly ? 'readonly' : ''} />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Rolling Window (Days)</label>
                <input type="number" min="7" max="365" id="sloBDays" class="slo-input" value="${ui.bDays}" ${isReadOnly ? 'readonly' : ''} />
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="sloCreateBtn" ${isReadOnly ? 'disabled' : ''}>🚀 Publish SLO to Portfolio</button>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, enriched, activePair, user, isLead, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : isLead;
    const canFreeze = window.OpsGuard ? window.OpsGuard.can('cab:approve_rfc') : isLead;

    // Sub-tabs
    activeContainer.querySelectorAll('[data-slo-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.sloTab; renderUI(ctx); });
    });

    // Header Actions
    q('sloSyncDdBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Sync Datadog SLO Burn Rates'))) return;
      const ddList = window.OpsDatadog?.listServices?.() || [];
      if (!ddList.length) {
        ctx.toast('Open Part 16 Datadog Golden Signals first to sync live fleet error rates.');
        return;
      }
      let updated = 0;
      slos.forEach((s) => {
        const hit = ddList.find((d) => d.id === s.service);
        if (!hit) return;
        const latestErr = Number(hit.series.error[hit.series.error.length - 1] || 0);
        const errBudgetPct = Math.max(0.001, 100 - s.targetPct);
        s.burn1h = Number(Math.max(0.2, latestErr / errBudgetPct).toFixed(1));
        updated++;
      });
      await persist();
      ctx.toast(`Synced live 1h burn rates for ${updated} service(s) from Part 16 Datadog.`);
      renderUI(ctx);
    });

    q('sloExportCsvBtn')?.addEventListener('click', () => {
      const head = 'SLO ID,Name,Service,Type,Target %,Actual %,Allowed Min,Consumed Min,Remaining %,Burn 1h,Release Gate,MSA Risk\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = enriched.map(({ slo, math }) => [
        slo.id, slo.name, slo.service, slo.sliType, slo.targetPct, math.actualPct,
        math.allowedMin.toFixed(2), math.consumedMin.toFixed(2), math.remainingPct,
        slo.burn1h, math.gate, math.msaCreditRisk
      ].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-slo-budgets-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${slos.length} SLO error budgets to CSV.`);
    });

    q('sloAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const summary = enriched.map(({ slo, math }) =>
          `${slo.service} (${slo.targetPct}% SLO): ${math.remainingPct}% budget left (${formatDurationMin(math.remainingMin)}), 1h burn=${slo.burn1h}x, gate=${math.gate}, MSA=${math.msaCreditRisk}`
        ).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Principal SRE advising Team Lead Dayanidhi on Release Gate & Error Budget Governance:\n\n${summary}\n\nProvide: (1) Which services must stay under Feature Freeze today, (2) Engineering Reliability Sprint priorities to protect Q4 renewals, and (3) Proactive customer communication guidance.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('sloCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Release Gate Brief.');
    });
    q('sloCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Portfolio Tab
    activeContainer.querySelectorAll('[data-gate-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.gateFilter = btn.dataset.gateFilter; renderUI(ctx); });
    });

    q('sloResetDemoBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo SLO Error Budgets'))) return;
      slos = buildSeedSlos();
      ui.selectedSloId = slos[0].id;
      await persist();
      ctx.toast('Restored default SLO error budgets.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-slo]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        ui.selectedSloId = card.dataset.pickSlo;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-sim]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.simSloId = btn.dataset.openSim;
        ui.tab = 'simulator';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-toggle-freeze]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canFreeze || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', 'Toggle SLO Release Freeze'))) return;
        const s = slos.find((x) => x.id === btn.dataset.toggleFreeze);
        if (!s) return;
        const curGate = computeSloMath(s).gate;
        s.freezeOverride = curGate.includes('FREEZE') ? 'DEPLOY OPEN' : 'FEATURE FREEZE';
        await persist();
        window.OpsGuard?.log('slo:freeze_override', `${user.name} set release gate for ${s.service} (${s.id}) to ${s.freezeOverride}.`, s.freezeOverride.includes('FREEZE') ? 'warn' : 'info');
        ctx.toast(`Release gate for ${s.service} → ${s.freezeOverride} (logged to Audit Trail).`);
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

    q('sloJumpCatalogBtn')?.addEventListener('click', () => {
      const catId = window.OpsModules?.manifest?.find((m) => String(m.part) === '12')?.id || 'itil-service-catalog';
      window.OpsModules?.open(catId);
    });

    activeContainer.querySelectorAll('[data-spawn-freeze]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn SLO Problem Case'))) return;
        const s = slos.find((x) => x.id === btn.dataset.spawnFreeze);
        if (!s) return;
        const m = computeSloMath(s);
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Problem',
          subject: `[SLO ${m.gate}] ${s.service} — ${m.remainingPct}% Error Budget Left (${s.burn1h}x Burn)`,
          description: `Generated from Part 21 SLO Error Budget Calculator (${s.id}).\nSLO Target: ${s.targetPct}% (${s.windowDays}d)\nActual: ${m.actualPct.toFixed(3)}%\nRemaining: ${formatDurationMin(m.remainingMin)} / ${formatDurationMin(m.allowedMin)}\nMSA Credit Risk: ${m.msaCreditRisk}`,
          accountName: 'Global Platform Fleet',
          contactName: user.name,
          priority: m.gate.includes('FREEZE') ? 'P0' : 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: user.name,
          cmdbCi: s.service,
          origin: 'SLO Error Budget Engine',
          tags: ['slo-freeze', 'error-budget', s.service]
        });
        s.linkedCaseId = created.id;
        s.linkedCaseNumber = created.caseNumber;
        await persist();
        window.OpsGuard?.log('slo:ticket_spawned', `Spawned Salesforce Problem/Freeze Case #${created.caseNumber} for ${s.service}.`, 'warn');
        ctx.toast(`Spawned Salesforce Case #${created.caseNumber} for ${s.service}!`);
        renderUI(ctx);
      });
    });

    // Calculator Tab
    activeContainer.querySelectorAll('[data-nines-preset]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.calcTarget = Number(btn.dataset.ninesPreset); renderUI(ctx); });
    });
    q('sloCalcTarget')?.addEventListener('change', (e) => { const n = Number(e.target.value); ui.calcTarget = Number.isFinite(n) ? n : 99.95; renderUI(ctx); });
    q('sloCalcDays')?.addEventListener('change', (e) => { const n = Number(e.target.value); ui.calcDays = Number.isFinite(n) ? n : 30; renderUI(ctx); });
    q('sloCalcRps')?.addEventListener('change', (e) => { const n = Number(e.target.value); ui.calcRps = Number.isFinite(n) ? n : 100; renderUI(ctx); });
    q('sloCalcObsErr')?.addEventListener('change', (e) => { const n = Number(e.target.value); ui.calcObsErrPct = Number.isFinite(n) ? n : 0; renderUI(ctx); });

    q('sloCopyDdJsonBtn')?.addEventListener('click', () => {
      const c = computeCalculator(ui.calcTarget, ui.calcDays, ui.calcRps, ui.calcObsErrPct);
      navigator.clipboard?.writeText(buildDatadogSloExport(c));
      ctx.toast('Copied Datadog Multi-Burn SLO JSON config.');
    });

    q('sloCopyMdTableBtn')?.addEventListener('click', () => {
      const c = computeCalculator(ui.calcTarget, ui.calcDays, ui.calcRps, ui.calcObsErrPct);
      const md = [
        `### SLO Burn-Rate Thresholds (${c.safeTarget}% over ${c.safeDays}d — Budget: ${formatDurationMin(c.allowedMin)})`,
        `| Tier | Window | Budget | Burn Rate | Error Rate |`,
        `|---|---|---|---|---|`,
        ...c.tiers.map((t) => `| ${t.name} | ${t.longWin}/${t.shortWin} | ${t.budgetPct} | ${t.burn}x | >= ${t.errRatePct}% |`)
      ].join('\n');
      navigator.clipboard?.writeText(md);
      ctx.toast('Copied Markdown Burn-Rate Policy table.');
    });

    // Outage Simulator Tab
    q('sloSimSel')?.addEventListener('change', (e) => { ui.simSloId = e.target.value; renderUI(ctx); });
    q('sloSimDur')?.addEventListener('input', (e) => { ui.simDurationMin = Number(e.target.value || 0); });
    q('sloSimBlast')?.addEventListener('input', (e) => { ui.simBlastPct = Number(e.target.value || 100); });
    q('sloSimLbl')?.addEventListener('input', (e) => { ui.simLabel = e.target.value; });
    q('sloSimRecalcBtn')?.addEventListener('click', () => renderUI(ctx));

    q('sloSimApplyBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Record Simulated Outage Deduction'))) return;
      const target = slos.find((x) => x.id === ui.simSloId);
      if (!target) return;
      const burn = computeSimBurn(ui.simDurationMin, ui.simBlastPct);
      target.consumedMin = Number((target.consumedMin + burn).toFixed(2));
      const nextMath = computeSloMath(target);
      target.burndown = [...(target.burndown || [100]).slice(-13), nextMath.remainingPct];
      target.incidents = target.incidents || [];
      target.incidents.unshift({ at: 'Just now', label: (q('sloSimLbl')?.value || 'Simulated Outage').trim(), burnMin: burn });
      await persist();
      window.OpsGuard?.log('slo:outage_deducted', `Deducted ${formatDurationMin(burn)} from ${target.service} SLO (${nextMath.remainingPct}% left).`, 'warn');
      ui.selectedSloId = target.id;
      ui.tab = 'portfolio';
      ctx.toast(`Recorded -${formatDurationMin(burn)} burn on ${target.service} (${nextMath.remainingPct}% remaining).`);
      renderUI(ctx);
    });

    // Policy & New SLO Builder Tab
    q('sloBName')?.addEventListener('input', (e) => { ui.bName = e.target.value; });
    q('sloBSvc')?.addEventListener('input', (e) => { ui.bService = e.target.value; });
    q('sloBType')?.addEventListener('change', (e) => { ui.bType = e.target.value; });
    q('sloBTarget')?.addEventListener('input', (e) => { ui.bTarget = Number(e.target.value || 99.95); });
    q('sloBDays')?.addEventListener('input', (e) => { ui.bDays = Number(e.target.value || 30); });

    q('sloCreateBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      const name = (q('sloBName')?.value || '').trim();
      if (!name) { ctx.toast('Enter an SLO Objective Name.'); return; }
      const newSlo = {
        id: 'SLO-' + String(slos.length + 1).padStart(2, '0'),
        name,
        service: (q('sloBSvc')?.value || 'svc-core-api').trim(),
        sliType: q('sloBType')?.value || 'Availability',
        tier: 'Tier-1 Core',
        targetPct: Math.max(90, Math.min(99.999, Number(q('sloBTarget')?.value || 99.95))),
        windowDays: Math.max(7, Math.min(365, Number(q('sloBDays')?.value || 30))),
        consumedMin: 0,
        burn1h: 0.2,
        burn6h: 0.2,
        burn24h: 0.1,
        freezeOverride: '',
        linkedCaseId: '',
        linkedCaseNumber: '',
        owner: user.name,
        burndown: [100, 100, 100, 100, 100, 100, 100],
        incidents: []
      };
      slos.unshift(newSlo);
      await persist();
      window.OpsGuard?.log('slo:created', `Registered new SLO ${newSlo.id} (${newSlo.targetPct}%) for ${newSlo.service}.`, 'info');
      ui.selectedSloId = newSlo.id;
      ui.bName = '';
      ui.tab = 'portfolio';
      ctx.toast(`Published ${newSlo.id} (${newSlo.targetPct}% SLO) to Fleet Portfolio!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 21 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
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