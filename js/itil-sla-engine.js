/* ==========================================================================
   PART 10: OpsCommand 360 — Real-Time SLA / OLA & Salesforce Entitlement Matrix
   File: js/itil-sla-engine.js
   Exposes: window.OpsSLA (Live SLA/OLA math, breach prediction & policies)
   Registers: OpsModules.register('itil-sla-engine', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-sla-engine';
  const VAULT_NS = 'itil_sla_engine';

  // Hoisted state & timers (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let tickTimer = null;
  let unsubTickets = null;
  let hydrated = false;

  const DEFAULT_POLICIES = {
    'Enterprise 24/7': {
      mode: '24x7',
      pauseOnWaiting: true,
      targets: {
        P0: { firstResponse: 15, updateCadence: 30, resolution: 120 },
        P1: { firstResponse: 30, updateCadence: 60, resolution: 240 },
        P2: { firstResponse: 120, updateCadence: 240, resolution: 480 },
        P3: { firstResponse: 480, updateCadence: 1440, resolution: 1440 },
        P4: { firstResponse: 1440, updateCadence: 2880, resolution: 2880 }
      }
    },
    'Premier Plus': {
      mode: '16x5',
      pauseOnWaiting: true,
      targets: {
        P0: { firstResponse: 30, updateCadence: 60, resolution: 240 },
        P1: { firstResponse: 60, updateCadence: 120, resolution: 480 },
        P2: { firstResponse: 240, updateCadence: 480, resolution: 960 },
        P3: { firstResponse: 720, updateCadence: 1440, resolution: 2880 },
        P4: { firstResponse: 1440, updateCadence: 2880, resolution: 4320 }
      }
    },
    Standard: {
      mode: '8x5',
      pauseOnWaiting: true,
      targets: {
        P0: { firstResponse: 60, updateCadence: 120, resolution: 480 },
        P1: { firstResponse: 120, updateCadence: 240, resolution: 960 },
        P2: { firstResponse: 480, updateCadence: 1440, resolution: 2880 },
        P3: { firstResponse: 1440, updateCadence: 2880, resolution: 4320 },
        P4: { firstResponse: 2880, updateCadence: 4320, resolution: 7200 }
      }
    }
  };

  function buildSeedOlas() {
    const now = Date.now();
    const min = 60 * 1000;
    return [
      {
        id: 'OLA-101',
        kind: 'OLA (Internal)',
        partner: 'L3 Platform Engineering',
        linkedCase: '00491820',
        jiraKey: 'ENG-4419',
        summary: 'Hotfix / DB connection pool drain mitigation for checkout-api 504 storm',
        targetMins: 60,
        dueAt: new Date(now + 19 * min).toISOString(),
        owner: 'Dayanidhi',
        status: 'Active'
      },
      {
        id: 'OLA-102',
        kind: 'OLA (Internal)',
        partner: 'IAM & Security Engineering',
        linkedCase: '00491825',
        jiraKey: 'ENG-4398',
        summary: 'Okta SAML NameID assertion regression fix for Kinetix Health',
        targetMins: 180,
        dueAt: new Date(now + 74 * min).toISOString(),
        owner: 'Bhavana',
        status: 'Active'
      },
      {
        id: 'UC-204',
        kind: 'UC (Vendor)',
        partner: 'Stripe Enterprise Support',
        linkedCase: '00491811',
        jiraKey: 'FIN-208',
        summary: 'Confirm idempotency key collision on prorated annual invoice',
        targetMins: 240,
        dueAt: new Date(now + 135 * min).toISOString(),
        owner: 'Misba',
        status: 'Active'
      },
      {
        id: 'UC-209',
        kind: 'UC (Vendor)',
        partner: 'Datadog Technical Support',
        linkedCase: '00491820',
        jiraKey: 'DD-99210',
        summary: 'APM trace sampling retention check for AP-South webhook cluster',
        targetMins: 120,
        dueAt: new Date(now - 8 * min).toISOString(),
        owner: 'Dayanidhi',
        status: 'Escalated'
      }
    ];
  }

  let policies = JSON.parse(JSON.stringify(DEFAULT_POLICIES));
  let olas = buildSeedOlas();

  const ui = {
    tab: 'matrix', // 'matrix' | 'ola' | 'calendar' | 'policies'
    riskFilter: 'all', // 'all' | 'breached' | 'at_risk' | 'paused' | 'healthy'
    entFilter: 'all',
    search: '',
    aiBusy: false,
    aiBrief: null,
    calcEntitlement: 'Enterprise 24/7',
    calcPriority: 'P1',
    calcStartIso: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
    editEnt: 'Enterprise 24/7',
    showNewOla: false
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (sla- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('sla-styles')) return;
    const style = document.createElement('style');
    style.id = 'sla-styles';
    style.textContent = `
      .sla-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .sla-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .sla-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .sla-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .sla-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .sla-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .sla-stat {
        padding: 17px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim);
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .sla-stat:hover { transform: translateY(-3px); border-color: rgba(124, 92, 255, 0.38); }
      .sla-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .sla-stat-val { font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 5px 0 3px; }
      .sla-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .sla-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .sla-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .sla-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .sla-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .sla-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim); overflow: hidden;
      }
      .sla-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .sla-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .sla-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; }
      .sla-table th {
        text-align: left; padding: 12px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .sla-table td { padding: 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .sla-table tbody tr:hover td { background: var(--bg-hover); }

      .sla-clock-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 10px;
        font-family: var(--font-mono); font-size: 12.5px; font-weight: 700; white-space: nowrap;
      }
      .sla-clk-ok { background: rgba(16, 185, 129, 0.16); color: var(--status-ok); border: 1px solid rgba(16, 185, 129, 0.3); }
      .sla-clk-warn { background: rgba(245, 158, 11, 0.18); color: var(--status-warn); border: 1px solid rgba(245, 158, 11, 0.35); }
      .sla-clk-crit { background: rgba(244, 63, 94, 0.2); color: var(--status-crit); border: 1px solid rgba(244, 63, 94, 0.4); }
      .sla-clk-pause { background: rgba(56, 189, 248, 0.16); color: var(--status-info); border: 1px solid rgba(56, 189, 248, 0.34); }

      .sla-bar {
        width: 110px; height: 7px; border-radius: 999px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); overflow: hidden; margin-top: 5px;
      }
      .sla-bar-fill { height: 100%; border-radius: 999px; transition: width 400ms var(--ease-spring); }

      .sla-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .sla-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .sla-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .sla-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .sla-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .sla-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .sla-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .sla-input, .sla-select {
        padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .sla-input:focus, .sla-select:focus { border-color: var(--accent-primary); box-shadow: 0 0 0 4px rgba(124, 92, 255, 0.16); }

      .sla-mini-btn {
        padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 11.5px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .sla-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .sla-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .sla-tz-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
      .sla-tz-card {
        padding: 18px 20px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px;
      }
      .sla-tz-time { font-family: var(--font-mono); font-size: 24px; font-weight: 800; }

      .sla-calc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; align-items: end; }
      .sla-ai-box {
        padding: 16px 18px; border-radius: 13px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.34); font-family: var(--font-mono);
        font-size: 12.5px; line-height: 1.65; white-space: pre-wrap; max-height: 360px; overflow-y: auto;
      }

      .sla-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; }

      /* Mobile-First Native Optimization */
      @media (max-width: 900px) {
        .sla-wrap { gap: 14px; }
        .sla-header { padding: 16px; }
        .sla-header h2 { font-size: 17px; }
        .sla-toolbar { width: 100%; }
        .sla-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .sla-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .sla-stat { padding: 13px 14px; }
        .sla-stat-val { font-size: 20px; }
        .sla-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .sla-tabs::-webkit-scrollbar { display: none; }
        .sla-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .sla-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. SLA / OLA CALCULATION & BREACH-PROBABILITY ENGINE
     ------------------------------------------------------------------------ */
  function formatHMS(ms) {
    const neg = ms < 0;
    const totalSec = Math.floor(Math.abs(ms) / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return `${neg ? '-' : ''}${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }

  function getPolicyFor(entitlement, priority) {
    const ent = policies[entitlement] || policies['Enterprise 24/7'];
    const p = ent.targets[priority] || ent.targets.P2;
    return { entitlementName: policies[entitlement] ? entitlement : 'Enterprise 24/7', mode: ent.mode, pauseOnWaiting: ent.pauseOnWaiting, ...p };
  }

  function evaluateCaseSla(c, allCases = []) {
    const pol = getPolicyFor(c.entitlement, c.priority);
    const isClosed = c.status === 'Resolved' || c.status === 'Closed';
    const isPaused = !isClosed && pol.pauseOnWaiting && c.status === 'Waiting on Customer';
    const wallNow = Date.now();
    const pausedAtMs = isPaused && c.slaPausedAt ? new Date(c.slaPausedAt).getTime() : 0;
    const now = (pausedAtMs && Number.isFinite(pausedAtMs)) ? pausedAtMs : wallNow;
    const createdMs = new Date(c.createdAt).getTime() || wallNow;
    const dueMs = new Date(c.slaDueAt).getTime() || (createdMs + pol.resolution * 60000);
    const remMs = dueMs - now;

    // First Response Milestone
    const hasPublicReply = (c.feed || []).some((f) => f.type === 'public');
    const frDueMs = createdMs + pol.firstResponse * 60000;
    const frRemMs = frDueMs - now;
    const frStatus = hasPublicReply ? 'MET' : (frRemMs < 0 ? 'BREACHED' : 'ACTIVE');

    // Progress % elapsed
    const totalWindowMs = Math.max(60000, dueMs - createdMs);
    const elapsedPct = isClosed ? 100 : Math.min(100, Math.max(0, Math.round(((now - createdMs) / totalWindowMs) * 100)));

    // State classification
    let state = 'healthy';
    if (isClosed) state = 'met';
    else if (isPaused) state = 'paused';
    else if (remMs < 0) state = 'breached';
    else if (remMs < 40 * 60000 || elapsedPct >= 75) state = 'at_risk';

    // Deterministic AI Breach-Probability Model (0-99%)
    let breachProb = 8;
    if (isClosed) breachProb = 0;
    else if (remMs < 0) breachProb = 99;
    else {
      breachProb = Math.round(elapsedPct * 0.62);
      if (c.owner === 'Unassigned') breachProb += 24;
      if (!hasPublicReply && frRemMs < 15 * 60000) breachProb += 14;
      if (c.status === 'Escalated to L3') breachProb += 16;
      if (c.priority === 'P0' || c.priority === 'P1') breachProb += 10;
      const ownerWip = allCases.filter((x) => x.owner === c.owner && x.status !== 'Resolved' && x.status !== 'Closed').length;
      if (ownerWip >= 3) breachProb += 8;
      if (isPaused) breachProb = Math.max(5, Math.round(breachProb * 0.4));
      breachProb = Math.min(98, Math.max(4, breachProb));
    }

    return {
      caseObj: c,
      policy: pol,
      state,
      isClosed,
      isPaused,
      remMs,
      dueMs,
      elapsedPct,
      hasPublicReply,
      frStatus,
      frRemMs,
      breachProb
    };
  }

  // Business-Hours Aware Deadline Simulator (supports 24x7, 16x5, 8x5)
  function computeDeadline(startDate, targetMins, mode) {
    if (mode === '24x7') {
      return new Date(startDate.getTime() + targetMins * 60000);
    }
    const startHour = mode === '16x5' ? 6 : 9;
    const endHour = mode === '16x5' ? 22 : 17;
    const cur = new Date(startDate.getTime());
    let left = Math.max(0, Number(targetMins || 0));
    let guard = 0;
    while (left > 0 && guard < 15000) {
      guard++;
      const day = cur.getDay(); // 0=Sun, 6=Sat
      const hr = cur.getHours();
      if (day === 0 || day === 6 || hr >= endHour) {
        cur.setDate(cur.getDate() + 1);
        cur.setHours(startHour, 0, 0, 0);
        continue;
      }
      if (hr < startHour) {
        cur.setHours(startHour, 0, 0, 0);
        continue;
      }
      const minsLeftToday = (endHour - hr) * 60 - cur.getMinutes();
      if (left <= minsLeftToday) {
        cur.setMinutes(cur.getMinutes() + left);
        left = 0;
      } else {
        left -= minsLeftToday;
        cur.setDate(cur.getDate() + 1);
        cur.setHours(startHour, 0, 0, 0);
      }
    }
    return cur;
  }

  function getRegionClockStatus(tz, label, startHr, endHr) {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-GB', { timeZone: tz, hour12: false });
    const localHr = Number(now.toLocaleString('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }));
    const weekday = now.toLocaleString('en-US', { timeZone: tz, weekday: 'short' });
    const isWeekend = weekday === 'Sat' || weekday === 'Sun';
    const inHours = !isWeekend && localHr >= startHr && localHr < endHr;
    return { tz, label, timeStr, weekday, inHours, windowLabel: `${String(startHr).padStart(2, '0')}:00–${String(endHr).padStart(2, '0')}:00` };
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE & GLOBAL API: window.OpsSLA
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedPol = await window.OpsVault.ns(VAULT_NS).get('entitlement_policies_v1');
        if (savedPol) policies = savedPol;
        const savedOlas = await window.OpsVault.ns(VAULT_NS).get('ola_timers_v1');
        if (Array.isArray(savedOlas) && savedOlas.length) olas = savedOlas;
      } catch {}
    }
  }

  async function persistAll() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    await ns.set('entitlement_policies_v1', policies, { pinned: true });
    await ns.set('ola_timers_v1', olas, { pinned: true });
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

  const OpsSLA = {
    getPolicies: () => JSON.parse(JSON.stringify(policies)),
    getOlas: () => olas.slice(),
    evaluateCase: (c) => evaluateCaseSla(c, window.OpsTickets?.list() || []),
    computeDeadline,
    getSummary() {
      const all = window.OpsTickets?.list() || [];
      const evals = all.map((c) => evaluateCaseSla(c, all));
      const open = evals.filter((e) => !e.isClosed);
      const breached = open.filter((e) => e.state === 'breached').length;
      const atRisk = open.filter((e) => e.state === 'at_risk').length;
      const paused = open.filter((e) => e.state === 'paused').length;
      const compliancePct = all.length ? Math.round(((all.length - breached) / all.length) * 100) : 100;
      return { total: all.length, open: open.length, breached, atRisk, paused, compliancePct };
    }
  };
  window.OpsSLA = OpsSLA;

  /* ------------------------------------------------------------------------
     4. EXPORTS & LIVE 1-SECOND SURGICAL TICKER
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

  function exportSlaCsv(evals) {
    const header = 'Case Number,Account,Entitlement,Priority,Status,Owner,SLA State,First Response,Resolution Remaining,Breach Prob %,Due At\n';
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = evals.map((e) => [
      e.caseObj.caseNumber, e.caseObj.accountName, e.caseObj.entitlement, e.caseObj.priority,
      e.caseObj.status, e.caseObj.owner, e.state.toUpperCase(), e.frStatus,
      e.isClosed ? 'MET' : e.isPaused ? 'PAUSED' : formatHMS(e.remMs), e.breachProb + '%', e.caseObj.slaDueAt
    ].map(esc).join(',')).join('\n');
    downloadFile(header + rows, `ops360-sla-compliance-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  }

  function startLiveTicker() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      if (!activeContainer) return;
      // 1. Update Case Resolution Countdown Pills
      activeContainer.querySelectorAll('[data-sla-due]').forEach((el) => {
        const paused = el.dataset.slaPaused === '1';
        const closed = el.dataset.slaClosed === '1';
        if (closed || paused) return;
        const due = Number(el.dataset.slaDue);
        const rem = due - Date.now();
        el.textContent = (rem < 0 ? '🚨 ' : rem < 40 * 60000 ? '⚠️ ' : '⏱️ ') + formatHMS(rem);
        el.className = `sla-clock-pill ${rem < 0 ? 'sla-clk-crit' : rem < 40 * 60000 ? 'sla-clk-warn' : 'sla-clk-ok'}`;
      });
      // 2. Update OLA / UC Timer Pills
      activeContainer.querySelectorAll('[data-ola-due]').forEach((el) => {
        if (el.dataset.olaDone === '1') return;
        const due = Number(el.dataset.olaDue);
        const rem = due - Date.now();
        el.textContent = (rem < 0 ? '🚨 ' : '⏱️ ') + formatHMS(rem);
        el.className = `sla-clock-pill ${rem < 0 ? 'sla-clk-crit' : rem < 30 * 60000 ? 'sla-clk-warn' : 'sla-clk-ok'}`;
      });
      // 3. Update Multi-Timezone Clocks
      activeContainer.querySelectorAll('[data-tz-clock]').forEach((el) => {
        el.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: el.dataset.tzClock, hour12: false });
      });
    }, 1000);
  }

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    const ready = await ensureTicketsEngine();
    if (!ready || !window.OpsTickets) {
      activeContainer.innerHTML = `<div class="slot-card"><h2>⏱️ SLA Engine requires Part 07</h2><p>Ensure <code>js/itil-ticket-queue.js</code> is present in your <code>js/</code> folder.</p></div>`;
      return;
    }

    await Promise.all([window.OpsTickets.ready(), hydrate()]);
    const allCases = window.OpsTickets.list();
    const evals = allCases.map((c) => evaluateCaseSla(c, allCases));
    const openEvals = evals.filter((e) => !e.isClosed).sort((a, b) => a.remMs - b.remMs);

    const breached = openEvals.filter((e) => e.state === 'breached').length;
    const atRisk = openEvals.filter((e) => e.state === 'at_risk').length;
    const paused = openEvals.filter((e) => e.state === 'paused').length;
    const compliancePct = allCases.length ? Math.round(((allCases.length - breached) / allCases.length) * 100) : 100;
    const activeOlaBreach = olas.filter((o) => o.status !== 'Resolved' && new Date(o.dueAt).getTime() < Date.now()).length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';

    activeContainer.innerHTML = `
      <div class="sla-wrap">
        <!-- HEADER -->
        <section class="sla-header">
          <div>
            <h2>
              ⏱️ Real-Time SLA / OLA &amp; Salesforce Entitlement Matrix
              <span class="sla-badge ${breached ? 'sla-b-crit' : atRisk ? 'sla-b-warn' : 'sla-b-ok'}">
                ${breached ? `${breached} BREACHED` : atRisk ? `${atRisk} AT RISK` : 'ALL SLAs HEALTHY'}
              </span>
            </h2>
            <p>Live 1-second Salesforce Milestone countdowns, AI breach-probability forecasting, internal L3 OLAs, and follow-the-sun business-hours tracking.</p>
          </div>
          <div class="sla-toolbar">
            <button type="button" class="btn-secondary" id="slaExportCsvBtn">⬇ Export Compliance .csv</button>
            <button type="button" class="btn-primary" id="slaAiRescueBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Forecasting...' : '🤖 AI SLA Breach-Rescue Plan'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="sla-stats">
          <div class="sla-stat">
            <div class="sla-stat-lbl">Overall SLA Compliance</div>
            <div class="sla-stat-val" style="color:${compliancePct >= 95 ? 'var(--status-ok)' : compliancePct >= 85 ? 'var(--status-warn)' : 'var(--status-crit)'};">${compliancePct}%</div>
            <div class="sla-stat-sub">${allCases.length - breached} / ${allCases.length} cases within SLA</div>
          </div>
          <div class="sla-stat">
            <div class="sla-stat-lbl">Breached / Critical Risk</div>
            <div class="sla-stat-val" style="color:${breached + atRisk ? 'var(--status-crit)' : 'var(--status-ok)'};">${breached} / ${atRisk}</div>
            <div class="sla-stat-sub">${breached} breached • ${atRisk} due &lt; 40 mins</div>
          </div>
          <div class="sla-stat">
            <div class="sla-stat-lbl">Paused Clocks (Waiting)</div>
            <div class="sla-stat-val" style="color:var(--status-info);">${paused}</div>
            <div class="sla-stat-sub">Auto-paused on Customer Reply</div>
          </div>
          <div class="sla-stat">
            <div class="sla-stat-lbl">Active OLA &amp; Vendor UCs</div>
            <div class="sla-stat-val" style="color:${activeOlaBreach ? 'var(--status-warn)' : 'var(--text-primary)'};">${olas.filter((o) => o.status !== 'Resolved').length}</div>
            <div class="sla-stat-sub">${activeOlaBreach} vendor/L3 timer(s) overdue</div>
          </div>
        </section>

        <!-- AI RESCUE BRIEF -->
        ${ui.aiBrief ? `
          <section class="sla-card">
            <div class="sla-card-head">
              <span>🤖 AI Breach-Rescue &amp; Shift Prioritization Plan (${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms)</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="sla-mini-btn" id="slaCopyAiBtn">📋 Copy</button>
                <button type="button" class="sla-mini-btn" id="slaCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="sla-card-body">
              <div class="sla-ai-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="sla-tabs">
          <button type="button" class="sla-tab ${ui.tab === 'matrix' ? 'active' : ''}" data-sla-tab="matrix">⏱️ Live Countdown Matrix (${openEvals.length})</button>
          <button type="button" class="sla-tab ${ui.tab === 'ola' ? 'active' : ''}" data-sla-tab="ola">🤝 Internal OLA &amp; Vendor UCs (${olas.length})</button>
          <button type="button" class="sla-tab ${ui.tab === 'calendar' ? 'active' : ''}" data-sla-tab="calendar">🌍 Timezones &amp; SLA Calculator</button>
          <button type="button" class="sla-tab ${ui.tab === 'policies' ? 'active' : ''}" data-sla-tab="policies">📜 Salesforce Entitlement Policies</button>
        </div>

        ${ui.tab === 'matrix' ? renderMatrixTab(openEvals, isLead) : ''}
        ${ui.tab === 'ola' ? renderOlaTab(isLead) : ''}
        ${ui.tab === 'calendar' ? renderCalendarTab() : ''}
        ${ui.tab === 'policies' ? renderPoliciesTab(isLead) : ''}
      </div>
    `;

    wireEvents(ctx, evals, isLead, user);
    startLiveTicker();
  }

  function renderMatrixTab(openEvals, isLead) {
    const q = ui.search.trim().toLowerCase();
    const list = openEvals.filter((e) => {
      if (ui.riskFilter !== 'all' && e.state !== ui.riskFilter) return false;
      if (ui.entFilter !== 'all' && e.caseObj.entitlement !== ui.entFilter) return false;
      if (!q) return true;
      return e.caseObj.caseNumber.includes(q) || e.caseObj.subject.toLowerCase().includes(q) || e.caseObj.accountName.toLowerCase().includes(q) || e.caseObj.owner.toLowerCase().includes(q);
    });

    return `
      <section class="sla-card">
        <div class="sla-card-head">
          <span>⏱️ Live Salesforce Entitlement &amp; Resolution Countdown Board</span>
          <span style="font-size:12px;color:var(--text-muted);">Sorted by most urgent deadline first • Updates live every second</span>
        </div>
        <div class="sla-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <input type="search" id="slaSearchInp" class="sla-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.search)}" placeholder="Search Case #, Account, Owner..." />
            <select id="slaRiskSel" class="sla-select">
              <option value="all" ${ui.riskFilter === 'all' ? 'selected' : ''}>All Open States</option>
              <option value="breached" ${ui.riskFilter === 'breached' ? 'selected' : ''}>🚨 Breached</option>
              <option value="at_risk" ${ui.riskFilter === 'at_risk' ? 'selected' : ''}>⚠️ At Risk (&lt;40m)</option>
              <option value="paused" ${ui.riskFilter === 'paused' ? 'selected' : ''}>⏸️ Clock Paused</option>
              <option value="healthy" ${ui.riskFilter === 'healthy' ? 'selected' : ''}>✅ Healthy</option>
            </select>
            <select id="slaEntSel" class="sla-select">
              <option value="all">All Entitlements</option>
              ${Object.keys(policies).map((k) => `<option value="${escapeHtml(k)}" ${ui.entFilter === k ? 'selected' : ''}>${escapeHtml(k)}</option>`).join('')}
            </select>
          </div>

          <div style="overflow-x:auto;">
            <table class="sla-table">
              <thead>
                <tr>
                  <th>Case &amp; Account</th>
                  <th>Entitlement / Mode</th>
                  <th>First Response</th>
                  <th>Resolution Countdown</th>
                  <th>AI Breach Prob.</th>
                  <th>Owner &amp; Status</th>
                  <th style="text-align:right;">Rescue Actions</th>
                </tr>
              </thead>
              <tbody>
                ${list.map((e) => {
                  const c = e.caseObj;
                  const clkCls = e.isPaused ? 'sla-clk-pause' : e.state === 'breached' ? 'sla-clk-crit' : e.state === 'at_risk' ? 'sla-clk-warn' : 'sla-clk-ok';
                  const clkTxt = e.isPaused ? '⏸️ PAUSED (Waiting)' : (e.remMs < 0 ? '🚨 ' : e.state === 'at_risk' ? '⚠️ ' : '⏱️ ') + formatHMS(e.remMs);
                  const probColor = e.breachProb >= 75 ? 'var(--status-crit)' : e.breachProb >= 45 ? 'var(--status-warn)' : 'var(--status-ok)';
                  return `
                    <tr>
                      <td style="max-width:290px;">
                        <div style="display:flex;align-items:center;gap:6px;margin-bottom:3px;">
                          <strong>#${escapeHtml(c.caseNumber)}</strong>
                          <span class="sla-badge ${c.priority === 'P0' ? 'sla-b-crit' : c.priority === 'P1' ? 'sla-b-warn' : 'sla-b-info'}">${c.priority}</span>
                        </div>
                        <div style="font-weight:600;line-height:1.35;">${escapeHtml(c.subject)}</div>
                        <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">🏢 ${escapeHtml(c.accountName)}</div>
                      </td>
                      <td style="white-space:nowrap;">
                        <strong>${escapeHtml(c.entitlement)}</strong><br/>
                        <span class="sla-badge sla-b-muted">${escapeHtml(e.policy.mode)} • ${e.policy.resolution}m</span>
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="sla-badge ${e.frStatus === 'MET' ? 'sla-b-ok' : e.frStatus === 'BREACHED' ? 'sla-b-crit' : 'sla-b-warn'}">${e.frStatus}</span>
                        ${!e.hasPublicReply ? `<div style="font-size:11px;color:var(--text-muted);margin-top:3px;">Target: ${e.policy.firstResponse}m</div>` : ''}
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="sla-clock-pill ${clkCls}" data-sla-due="${e.dueMs}" data-sla-paused="${e.isPaused ? '1' : '0'}" data-sla-closed="0">${clkTxt}</span>
                        <div class="sla-bar"><div class="sla-bar-fill" style="width:${e.elapsedPct}%;background:${probColor};"></div></div>
                      </td>
                      <td>
                        <strong style="font-family:var(--font-mono);color:${probColor};">${e.breachProb}%</strong>
                        <div style="font-size:11px;color:var(--text-muted);">${e.breachProb >= 75 ? 'High Risk' : e.breachProb >= 45 ? 'Watch' : 'Safe'}</div>
                      </td>
                      <td style="white-space:nowrap;">
                        <strong>${escapeHtml(c.owner)}</strong><br/>
                        <span style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(c.status)}</span>
                      </td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button type="button" class="sla-mini-btn" data-toggle-pause="${escapeHtml(c.id)}" title="Pause/Resume Milestone Clock">${e.isPaused ? '▶ Resume' : '⏸ Pause'}</button>
                        ${isLead ? `<button type="button" class="sla-mini-btn" data-extend-sla="${escapeHtml(c.id)}" title="Team Lead +30m Waiver">+30m</button>` : ''}
                        <button type="button" class="sla-mini-btn" data-open-console="${escapeHtml(c.id)}" title="Open in Part 08 Console">🔎</button>
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--text-muted);">No open cases match this SLA filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderOlaTab(isLead) {
    return `
      <section class="sla-card">
        <div class="sla-card-head">
          <span>🤝 Internal OLA (L3 Engineering / SRE) &amp; Vendor UC Trackers</span>
          <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12.5px;" id="slaToggleNewOlaBtn">
            ${ui.showNewOla ? '✕ Cancel' : '+ Add OLA / Vendor UC Timer'}
          </button>
        </div>
        <div class="sla-card-body">
          ${ui.showNewOla ? `
            <div style="padding:15px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:10px;">
              <div class="sla-form-grid">
                <select id="slaOlaKind" class="sla-select">
                  <option value="OLA (Internal)">OLA (Internal Team)</option>
                  <option value="UC (Vendor)">UC (External Vendor)</option>
                </select>
                <input type="text" id="slaOlaPartner" class="sla-input" placeholder="Team/Vendor (e.g. AWS Support)" />
                <input type="text" id="slaOlaCase" class="sla-input" placeholder="Salesforce Case # (e.g. 00491822)" />
                <input type="text" id="slaOlaJira" class="sla-input" placeholder="Vendor/Jira Ref (e.g. ENG-4510)" />
                <input type="number" id="slaOlaMins" class="sla-input" value="120" min="15" placeholder="Target Mins" />
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input type="text" id="slaOlaSummary" class="sla-input" style="flex:1;min-width:220px;" placeholder="Deliverable or escalation expectation..." />
                <button type="button" class="btn-primary" id="slaCreateOlaBtn">Start Timer</button>
              </div>
            </div>
          ` : ''}

          <div style="overflow-x:auto;">
            <table class="sla-table">
              <thead>
                <tr><th>ID &amp; Type</th><th>Internal Team / Vendor</th><th>Linked Case &amp; Ref</th><th>Deliverable</th><th>Live Countdown</th><th>Owner</th><th style="text-align:right;">Action</th></tr>
              </thead>
              <tbody>
                ${olas.map((o) => {
                  const dueMs = new Date(o.dueAt).getTime();
                  const remMs = dueMs - Date.now();
                  const done = o.status === 'Resolved';
                  const clkCls = done ? 'sla-clk-ok' : remMs < 0 ? 'sla-clk-crit' : remMs < 30 * 60000 ? 'sla-clk-warn' : 'sla-clk-ok';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">
                        <strong>${escapeHtml(o.id)}</strong><br/>
                        <span class="sla-badge ${o.kind.startsWith('UC') ? 'sla-b-ai' : 'sla-b-info'}">${escapeHtml(o.kind)}</span>
                      </td>
                      <td><strong>${escapeHtml(o.partner)}</strong></td>
                      <td style="white-space:nowrap;">
                        <code>#${escapeHtml(o.linkedCase || '—')}</code><br/>
                        <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(o.jiraKey || '—')}</span>
                      </td>
                      <td style="max-width:300px;color:var(--text-secondary);">${escapeHtml(o.summary)}</td>
                      <td style="white-space:nowrap;">
                        <span class="sla-clock-pill ${clkCls}" data-ola-due="${dueMs}" data-ola-done="${done ? '1' : '0'}">
                          ${done ? '✓ MET' : (remMs < 0 ? '🚨 ' : '⏱️ ') + formatHMS(remMs)}
                        </span>
                      </td>
                      <td>${escapeHtml(o.owner)}</td>
                      <td style="text-align:right;white-space:nowrap;">
                        ${!done ? `<button type="button" class="sla-mini-btn" data-done-ola="${escapeHtml(o.id)}">✓ Mark Met</button>` : '<span class="sla-badge sla-b-ok">CLOSED</span>'}
                        ${isLead ? `<button type="button" class="sla-mini-btn" data-del-ola="${escapeHtml(o.id)}">✕</button>` : ''}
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

  function renderCalendarTab() {
    const regions = [
      getRegionClockStatus('Asia/Kolkata', 'IST — Bengaluru Hub (Dayanidhi, Misba, Bhavana)', 9, 18),
      getRegionClockStatus('UTC', 'UTC / EMEA — London Coverage Window', 8, 17),
      getRegionClockStatus('America/New_York', 'US-East — Enterprise North America Window', 9, 18)
    ];

    const pol = getPolicyFor(ui.calcEntitlement, ui.calcPriority);
    const startDt = new Date(ui.calcStartIso || Date.now());
    const validStart = isNaN(startDt.getTime()) ? new Date() : startDt;
    const frDue = computeDeadline(validStart, pol.firstResponse, pol.mode);
    const resDue = computeDeadline(validStart, pol.resolution, pol.mode);

    return `
      <div class="sla-tz-grid">
        ${regions.map((r) => `
          <div class="sla-tz-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span style="font-size:12px;font-weight:700;color:var(--text-secondary);">${escapeHtml(r.label)}</span>
              <span class="sla-badge ${r.inHours ? 'sla-b-ok' : 'sla-b-muted'}">${r.inHours ? '● IN HOURS' : 'AFTER HOURS'}</span>
            </div>
            <div class="sla-tz-time" data-tz-clock="${escapeHtml(r.tz)}">${escapeHtml(r.timeStr)}</div>
            <div style="font-size:12px;color:var(--text-muted);">${escapeHtml(r.weekday)} • Business Window: ${escapeHtml(r.windowLabel)}</div>
          </div>
        `).join('')}
      </div>

      <section class="sla-card">
        <div class="sla-card-head">
          <span>🧮 Interactive Salesforce Entitlement &amp; Business-Hours Deadline Calculator</span>
          <span class="sla-badge sla-b-ai">Respects 24x7 / 16x5 / 8x5 Calendars</span>
        </div>
        <div class="sla-card-body">
          <div class="sla-calc-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:5px;">Entitlement Tier</label>
              <select id="slaCalcEnt" class="sla-select" style="width:100%;">
                ${Object.keys(policies).map((k) => `<option value="${escapeHtml(k)}" ${ui.calcEntitlement === k ? 'selected' : ''}>${escapeHtml(k)} (${policies[k].mode})</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:5px;">Case Priority</label>
              <select id="slaCalcPrio" class="sla-select" style="width:100%;">
                ${['P0', 'P1', 'P2', 'P3', 'P4'].map((p) => `<option value="${p}" ${ui.calcPriority === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:5px;">Case Opened At (Local)</label>
              <input type="datetime-local" id="slaCalcStart" class="sla-input" style="width:100%;" value="${escapeHtml(ui.calcStartIso)}" />
            </div>
          </div>

          <div class="sla-tz-grid" style="margin-top:6px;">
            <div class="sla-tz-card">
              <small style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">1. First Response Milestone (${pol.firstResponse}m)</small>
              <strong style="font-size:16px;color:var(--accent-secondary);">${frDue.toLocaleString()}</strong>
              <span style="font-size:12px;color:var(--text-muted);">UTC: ${frDue.toISOString().replace('T', ' ').slice(0, 16)}Z</span>
            </div>
            <div class="sla-tz-card">
              <small style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">2. Update Cadence</small>
              <strong style="font-size:16px;">Every ${pol.updateCadence} minutes</strong>
              <span style="font-size:12px;color:var(--text-muted);">Calendar Mode: ${escapeHtml(pol.mode)}</span>
            </div>
            <div class="sla-tz-card">
              <small style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);">3. Target Resolution Deadline (${pol.resolution}m)</small>
              <strong style="font-size:16px;color:var(--status-ok);">${resDue.toLocaleString()}</strong>
              <span style="font-size:12px;color:var(--text-muted);">UTC: ${resDue.toISOString().replace('T', ' ').slice(0, 16)}Z</span>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderPoliciesTab(isLead) {
    const entNames = Object.keys(policies);
    const activePol = policies[ui.editEnt] || policies['Enterprise 24/7'];

    return `
      <section class="sla-card">
        <div class="sla-card-head">
          <span>📜 Salesforce Entitlement Policy Matrix</span>
          <div style="display:flex;gap:8px;align-items:center;">
            ${!isLead ? '<span class="sla-badge sla-b-warn">READ-ONLY FOR SPECIALIST</span>' : '<button type="button" class="sla-mini-btn" id="slaResetPolBtn">↺ Reset Defaults</button>'}
          </div>
        </div>
        <div class="sla-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${entNames.map((n) => `
                <button type="button" class="sla-mini-btn" data-pick-ent="${escapeHtml(n)}"
                  style="${ui.editEnt === n ? 'border-color:var(--accent-primary);background:rgba(124,92,255,0.2);' : ''}">
                  ${escapeHtml(n)} (${policies[n].mode})
                </button>
              `).join('')}
            </div>
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="slaPauseRuleChk" ${activePol.pauseOnWaiting ? 'checked' : ''} ${!isLead ? 'disabled' : ''} />
              <span>Auto-pause SLA clock on "Waiting on Customer"</span>
            </label>
          </div>

          <div style="overflow-x:auto;">
            <table class="sla-table">
              <thead>
                <tr><th>Priority</th><th>First Response (mins)</th><th>Update Cadence (mins)</th><th>Target Resolution (mins)</th></tr>
              </thead>
              <tbody>
                ${['P0', 'P1', 'P2', 'P3', 'P4'].map((p) => {
                  const row = activePol.targets[p];
                  return `
                    <tr>
                      <td><span class="sla-badge ${p === 'P0' ? 'sla-b-crit' : p === 'P1' ? 'sla-b-warn' : 'sla-b-info'}">${p}</span></td>
                      <td><input type="number" class="sla-input" style="width:120px;" data-pol-p="${p}" data-pol-f="firstResponse" value="${row.firstResponse}" min="5" ${!isLead ? 'readonly' : ''} /></td>
                      <td><input type="number" class="sla-input" style="width:120px;" data-pol-p="${p}" data-pol-f="updateCadence" value="${row.updateCadence}" min="10" ${!isLead ? 'readonly' : ''} /></td>
                      <td><input type="number" class="sla-input" style="width:120px;" data-pol-p="${p}" data-pol-f="resolution" value="${row.resolution}" min="15" ${!isLead ? 'readonly' : ''} /></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>

          ${isLead ? `<div style="display:flex;justify-content:flex-end;"><button type="button" class="btn-primary" id="slaSavePolBtn">💾 Save Entitlement Policy</button></div>` : ''}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, evals, isLead, user) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Tabs
    activeContainer.querySelectorAll('[data-sla-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.slaTab; renderUI(ctx); });
    });

    // Header Actions
    q('slaExportCsvBtn')?.addEventListener('click', () => {
      exportSlaCsv(evals);
      ctx.toast(`Exported SLA compliance report (${evals.length} cases).`);
    });

    q('slaAiRescueBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const urgentRows = evals
          .filter((e) => !e.isClosed)
          .sort((a, b) => b.breachProb - a.breachProb)
          .slice(0, 8)
          .map((e) => `#${e.caseObj.caseNumber} [${e.caseObj.priority}|${e.caseObj.entitlement}|Owner:${e.caseObj.owner}|Status:${e.caseObj.status}|Rem:${formatHMS(e.remMs)}|BreachProb:${e.breachProb}%] ${e.caseObj.accountName}: ${e.caseObj.subject}`)
          .join('\n');
        const olaSummary = olas.filter((o) => o.status !== 'Resolved').map((o) => `${o.id} (${o.partner}, Case #${o.linkedCase}): ${formatHMS(new Date(o.dueAt).getTime() - Date.now())} left`).join('\n');

        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Generate a concrete SLA Breach-Rescue Playbook for Dayanidhi (Team Lead), Misba, and Bhavana covering the next 60 minutes. Rank which Salesforce Cases need immediate customer updates, owner swaps, or L3/vendor escalation:\n\nOPEN CASES:\n${urgentRows}\n\nACTIVE OLA/VENDORS:\n${olaSummary}`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('slaCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI SLA Breach-Rescue Plan.');
    });
    q('slaCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Matrix Tab
    q('slaSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#slaSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('slaRiskSel')?.addEventListener('change', (e) => { ui.riskFilter = e.target.value; renderUI(ctx); });
    q('slaEntSel')?.addEventListener('change', (e) => { ui.entFilter = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-toggle-pause]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Pause/Resume SLA Clock')) return;
        const c = window.OpsTickets.getById(btn.dataset.togglePause);
        if (!c) return;
        const pausing = c.status !== 'Waiting on Customer';
        const nextStatus = pausing ? 'Waiting on Customer' : 'Working';
        const patch = { status: nextStatus };
        if (pausing) {
          patch.slaPausedAt = new Date().toISOString();
        } else {
          const pausedMs = c.slaPausedAt ? Math.max(0, Date.now() - new Date(c.slaPausedAt).getTime()) : 0;
          if (pausedMs > 0) {
            const curDue = new Date(c.slaDueAt).getTime() || Date.now();
            patch.slaDueAt = new Date(curDue + pausedMs).toISOString();
          }
          patch.slaPausedAt = '';
        }
        await window.OpsTickets.update(c.id, patch);
        await window.OpsTickets.addFeedEntry(c.id, {
          type: 'chatter',
          body: `⏱️ SLA Clock ${pausing ? 'PAUSED (Waiting on Customer)' : 'RESUMED (Working)'} by ${user.name}.`
        });
        ctx.toast(`Case #${c.caseNumber} SLA clock ${pausing ? 'paused' : 'resumed'}.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-extend-sla]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Grant SLA Waiver'))) return;
        const c = window.OpsTickets.getById(btn.dataset.extendSla);
        if (!c) return;
        const base = Math.max(Date.now(), new Date(c.slaDueAt).getTime() || Date.now());
        const nextDue = new Date(base + 30 * 60000).toISOString();
        await window.OpsTickets.update(c.id, { slaDueAt: nextDue });
        await window.OpsTickets.addFeedEntry(c.id, { type: 'chatter', body: `⏱️ Team Lead (${user.name}) granted +30m SLA milestone waiver.` });
        window.OpsGuard?.log('sla:waiver_granted', `Granted +30m SLA waiver on Case #${c.caseNumber}.`, 'warn');
        ctx.toast(`Extended Case #${c.caseNumber} SLA deadline by +30m.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-console]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openConsole);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openConsole });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // OLA Tab
    q('slaToggleNewOlaBtn')?.addEventListener('click', () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Create OLA / UC Timer')) return;
      ui.showNewOla = !ui.showNewOla;
      renderUI(ctx);
    });
    q('slaCreateOlaBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Create OLA / UC Timer')) return;
      const partner = (q('slaOlaPartner')?.value || '').trim();
      const summary = (q('slaOlaSummary')?.value || '').trim();
      const mins = Number(q('slaOlaMins')?.value || 120);
      if (!partner || !summary) { ctx.toast('Enter Team/Vendor name and deliverable summary.'); return; }
      const kind = q('slaOlaKind')?.value || 'OLA (Internal)';
      olas.unshift({
        id: (kind.startsWith('UC') ? 'UC-' : 'OLA-') + Date.now().toString(36).toUpperCase().slice(-5),
        kind,
        partner,
        linkedCase: (q('slaOlaCase')?.value || '').trim(),
        jiraKey: (q('slaOlaJira')?.value || '').trim(),
        summary,
        targetMins: mins,
        dueAt: new Date(Date.now() + mins * 60000).toISOString(),
        owner: user.name,
        status: 'Active'
      });
      ui.showNewOla = false;
      await persistAll();
      ctx.toast(`Started ${kind} timer for ${partner} (${mins}m).`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-done-ola]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Mark OLA / UC Met')) return;
        const item = olas.find((o) => o.id === btn.dataset.doneOla);
        if (item) {
          item.status = 'Resolved';
          await persistAll();
          ctx.toast(`Marked ${item.id} (${item.partner}) as MET.`);
          renderUI(ctx);
        }
      });
    });
    activeContainer.querySelectorAll('[data-del-ola]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Delete OLA / UC'))) return;
        olas = olas.filter((o) => o.id !== btn.dataset.delOla);
        await persistAll();
        ctx.toast('Removed OLA/UC entry.');
        renderUI(ctx);
      });
    });

    // Calendar & Calculator Tab
    q('slaCalcEnt')?.addEventListener('change', (e) => { ui.calcEntitlement = e.target.value; renderUI(ctx); });
    q('slaCalcPrio')?.addEventListener('change', (e) => { ui.calcPriority = e.target.value; renderUI(ctx); });
    q('slaCalcStart')?.addEventListener('change', (e) => { ui.calcStartIso = e.target.value; renderUI(ctx); });

    // Policies Tab
    activeContainer.querySelectorAll('[data-pick-ent]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.editEnt = btn.dataset.pickEnt; renderUI(ctx); });
    });
    q('slaSavePolBtn')?.addEventListener('click', async () => {
      if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Update SLA Entitlement Policy'))) return;
      const targetPol = policies[ui.editEnt];
      if (!targetPol) return;
      targetPol.pauseOnWaiting = Boolean(q('slaPauseRuleChk')?.checked);
      activeContainer.querySelectorAll('[data-pol-p]').forEach((inp) => {
        const p = inp.dataset.polP;
        const f = inp.dataset.polF;
        targetPol.targets[p][f] = Math.max(5, Number(inp.value || 15));
      });
      await persistAll();
      window.OpsGuard?.log('sla:policy_updated', `Updated Salesforce Entitlement policy '${ui.editEnt}'.`, 'warn');
      ctx.toast(`Saved '${ui.editEnt}' SLA targets to Vault.`);
      renderUI(ctx);
    });
    q('slaResetPolBtn')?.addEventListener('click', async () => {
      if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Reset SLA Entitlement Policies'))) return;
      policies = JSON.parse(JSON.stringify(DEFAULT_POLICIES));
      await persistAll();
      ctx.toast('Restored default Salesforce Entitlement policies.');
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
      unsubTickets = ctx.bus.on('tickets:updated', () => {
        if (activeContainer && !ui.aiBusy) renderUI(ctx);
      });
    },
    unmount() {
      if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
      if (unsubTickets) { unsubTickets(); unsubTickets = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();