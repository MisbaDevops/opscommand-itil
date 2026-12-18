/* ==========================================================================
   PART 39: OpsCommand 360 — Aging Backlog & L3 Ping-Pong Groomer (Hub 6: 6/7)
   File: js/lead-backlog-groomer.js
   Exposes: window.OpsBacklog (Aging Buckets, Ping-Pong Radar & 3-Strike Sweeper)
   Registers: OpsModules.register('lead-backlog-groomer', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '39')?.id) ||
    'lead-backlog-groomer';
  const VAULT_NS = 'lead_backlog_groomer';

  const AGE_BUCKETS = [
    { key: '0-3',   label: '0–3 Days',   min: 0,  max: 3,   color: '#10b981' },
    { key: '4-7',   label: '4–7 Days',   min: 4,  max: 7,   color: '#38bdf8' },
    { key: '8-14',  label: '8–14 Days',  min: 8,  max: 14,  color: '#f59e0b' },
    { key: '15-30', label: '15–30 Days', min: 15, max: 30,  color: '#fb7185' },
    { key: '30+',   label: '30+ Zombie', min: 31, max: 999, color: '#e11d48' }
  ];

  const STRIKE_TEMPLATES = {
    1: (c) => `Hi ${c.accountName} team — checking in on Case #${c.caseNumber} (${c.subject}). Please let us know if you had a chance to test the steps we shared or if you need a quick working session with us.`,
    2: (c) => `Hi ${c.accountName} team — following up again on Case #${c.caseNumber}. Since we haven't heard back in several days, please reply within 48 hours if you still need assistance so we can keep this case active.`,
    3: (c) => `Hi ${c.accountName} team — we are closing Case #${c.caseNumber} for now due to inactivity following our previous check-ins. Simply reply to this thread anytime to reopen it immediately with full context preserved.`
  };

  /* ------------------------------------------------------------------------
     1. SEEDED BACKLOG & PING-PONG TELEMETRY (ENRICHES LIVE PART 07 CASES)
     ------------------------------------------------------------------------ */
  function buildSeedItems() {
    return [
      {
        id: 'SF-00491820',
        caseNumber: '00491820',
        accountName: 'GlobalFin Payments',
        subject: 'Primary Webhook Cluster HTTP 504 gateway timeout spike after v4.12.3 deploy',
        priority: 'P1',
        status: 'Escalated to L3',
        owner: 'Misba',
        cmdbCi: 'svc-sf-sync-bridge',
        jiraKey: 'ENG-4382',
        ageDays: 19,
        staleHours: 62,
        hops: 5,
        hopTrail: ['L1 Intake', 'L2 Support (Misba)', 'L3 Integrations (vikas.r)', 'L2 Support (Misba)', 'L3 Cloud Infra (arjun.k)', 'L3 Integrations (vikas.r)'],
        bounceCause: 'Split Ownership (App Heap vs K8s RAM Limit)',
        blocker: 'Waiting on L3 Eng',
        l3WaitDays: 11,
        strikeLevel: 0,
        stoLocked: false,
        groomed: false,
        nextAction: 'Verify CHG-3003 streaming cursor cutover & confirm webhook pool stability.'
      },
      {
        id: 'SF-00491795',
        caseNumber: '00491795',
        accountName: 'Heritage Bancorp',
        subject: 'Legacy Java 8u151 client TLS PKIX handshake failure after cert rotation',
        priority: 'P1',
        status: 'Waiting on Customer',
        owner: 'Bhavana',
        cmdbCi: 'svc-api-edge',
        jiraKey: 'ENG-4290',
        ageDays: 14,
        staleHours: 118,
        hops: 4,
        hopTrail: ['L2 Support (Bhavana)', 'Edge SRE (nisha.d)', 'SecOps (PKI)', 'L2 Support (Bhavana)', 'Customer InfoSec'],
        bounceCause: 'Missing Client Truststore Keytool Output',
        blocker: 'Waiting on Customer',
        l3WaitDays: 4,
        strikeLevel: 2,
        stoLocked: false,
        groomed: false,
        nextAction: 'Customer InfoSec testing intermediate.pem import; eligible for Strike 3 if silent 48h.'
      },
      {
        id: 'SF-00491825',
        caseNumber: '00491825',
        accountName: 'Kinetix Health Systems',
        subject: 'Okta SCIM provisioning & SAML NameID 401 redirect loop on clinical hires',
        priority: 'P2',
        status: 'Escalated to L3',
        owner: 'Bhavana',
        cmdbCi: 'svc-sso-gateway',
        jiraKey: 'ENG-4311',
        ageDays: 34,
        staleHours: 142,
        hops: 6,
        hopTrail: ['L2 Support (Bhavana)', 'IAM Eng (meera.s)', 'L2 Support (Misba)', 'IAM Eng (meera.s)', 'Product Mgmt', 'L2 Support (Bhavana)', 'IAM Eng'],
        bounceCause: 'Feature vs Bug Scope Debate (Product ↔ IAM)',
        blocker: 'Waiting on L3 Eng',
        l3WaitDays: 22,
        strikeLevel: 0,
        stoLocked: false,
        groomed: false,
        nextAction: 'Needs Dayanidhi + IAM Eng Manager STO decision: ship patch in v3.9.3 or move to Roadmap.'
      },
      {
        id: 'SF-00491831',
        caseNumber: '00491831',
        accountName: 'Apex Logistics Cloud',
        subject: 'Automated 3-Strike customer inactivity check on historical webhook replay logs',
        priority: 'P3',
        status: 'Waiting on Customer',
        owner: 'Misba',
        cmdbCi: 'svc-webhook-dispatcher',
        jiraKey: '',
        ageDays: 38,
        staleHours: 240,
        hops: 1,
        hopTrail: ['L2 Support (Misba)'],
        bounceCause: 'None',
        blocker: 'Waiting on Customer',
        l3WaitDays: 0,
        strikeLevel: 3,
        stoLocked: true,
        groomed: false,
        nextAction: '3-Strike notice delivered 72h ago with zero reply — ready for clean auto-close sweep.'
      },
      {
        id: 'SF-00491814',
        caseNumber: '00491814',
        accountName: 'CloudScale Retail',
        subject: 'HTTP 429 rate-limit burst on /v2/orders/batch-sync (120 RPM ceiling)',
        priority: 'P2',
        status: 'Working',
        owner: 'Misba',
        cmdbCi: 'svc-api-edge',
        jiraKey: 'ENG-4360',
        ageDays: 6,
        staleHours: 19,
        hops: 3,
        hopTrail: ['L2 Support (Misba)', 'Billing Quota Ops', 'Edge SRE (nisha.d)', 'L2 Support (Misba)'],
        bounceCause: 'Quota Entitlement Approval Loop (Billing ↔ Edge)',
        blocker: 'Pending CAB / Catalog',
        l3WaitDays: 2,
        strikeLevel: 0,
        stoLocked: false,
        groomed: false,
        nextAction: 'Confirm Part 12 Catalog CAT-02 500 RPM burst limit is live in Redis.'
      },
      {
        id: 'SF-00491811',
        caseNumber: '00491811',
        accountName: 'Vertex Logistics Ltd',
        subject: 'Duplicate Stripe proration & EU multi-currency tax rounding variance',
        priority: 'P3',
        status: 'Waiting on Customer',
        owner: 'Dayanidhi',
        cmdbCi: 'svc-billing-stripe',
        jiraKey: 'ENG-4274',
        ageDays: 23,
        staleHours: 168,
        hops: 2,
        hopTrail: ['L2 Support (Misba)', 'Billing Eng (rohit.m)', 'Team Lead (Dayanidhi)'],
        bounceCause: 'None',
        blocker: 'Waiting on Customer',
        l3WaitDays: 5,
        strikeLevel: 1,
        stoLocked: true,
        groomed: false,
        nextAction: 'Awaiting customer Finance confirmation on Stripe rounding credit adjustment.'
      },
      {
        id: 'SF-00491822',
        caseNumber: '00491822',
        accountName: 'Acme FinTech Corp',
        subject: 'Webhook HTTP 504 storm on v4.12.3 (HikariCP pool exhaustion)',
        priority: 'P0',
        status: 'Escalated to L3',
        owner: 'Dayanidhi',
        cmdbCi: 'svc-webhook-dispatcher',
        jiraKey: 'ENG-4419',
        ageDays: 2,
        staleHours: 2,
        hops: 2,
        hopTrail: ['L2 Intake', 'Team Lead / MIM IC (Dayanidhi)', 'Platform Eng (arjun.k)'],
        bounceCause: 'None (Active MIM)',
        blocker: 'Pending CAB / Catalog',
        l3WaitDays: 1,
        strikeLevel: 0,
        stoLocked: true,
        groomed: true,
        nextAction: 'Tracked in MIM-2026-01 & CHG-3001; confirm 24h post-hotfix stability before close.'
      }
    ];
  }

  function buildSeedChecklist() {
    return [
      { id: 'GR-01', text: 'Audit all 15+ day tickets with stale touch > 48h and post owner accountability updates', done: false },
      { id: 'GR-02', text: 'Lock a Single-Threaded Owner (STO) on every ticket with ≥ 3 L2↔L3 ping-pong bounces', done: false },
      { id: 'GR-03', text: 'Escalate L3 Jira tickets holding > 7 business days directly in the Eng-Support Bridge', done: true },
      { id: 'GR-04', text: 'Run 3-Strike Waiting-on-Customer sweep to clear inactive zombie tickets', done: false },
      { id: 'GR-05', text: 'Promote any chronic >20-day defect cluster into a formal Part 24 Problem Record', done: true }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let items = buildSeedItems();
  let checklist = buildSeedChecklist();
  let sweptCount = 0;

  const ui = {
    tab: 'aging', // 'aging' | 'pingpong' | 'zombies' | 'playbook'
    bucketFilter: 'all',
    blockerFilter: 'all',
    ownerFilter: 'all',
    search: '',
    expandedId: 'SF-00491764',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (bkg- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('bkg-styles')) return;
    const style = document.createElement('style');
    style.id = 'bkg-styles';
    style.textContent = `
      .bkg-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .bkg-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .bkg-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .bkg-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .bkg-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .bkg-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .bkg-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .bkg-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .bkg-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .bkg-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .bkg-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .bkg-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .bkg-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .bkg-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .bkg-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .bkg-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .bkg-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .bkg-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      /* Interactive Aging Bucket Strip */
      .bkg-bucket-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
      .bkg-bucket-btn {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-top: 4px solid var(--accent-primary);
        cursor: pointer; text-align: left; display: flex; flex-direction: column; gap: 4px;
        transition: transform 150ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .bkg-bucket-btn:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .bkg-bucket-btn.active { background: rgba(14, 165, 233, 0.14); box-shadow: 0 0 0 1.5px var(--accent-primary); }

      .bkg-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .bkg-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .bkg-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .bkg-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .bkg-table tbody tr:hover td { background: var(--bg-hover); }

      /* Ping-Pong Hop Chain */
      .bkg-pp-card {
        padding: 16px 18px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-crit);
        display: flex; flex-direction: column; gap: 10px;
      }
      .bkg-pp-card.locked { border-left-color: var(--status-ok); }
      .bkg-hop-chain { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .bkg-hop-pill {
        padding: 4px 9px; border-radius: 8px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono); font-size: 11px;
      }

      /* 3-Strike Progress Pills */
      .bkg-strike-bar { display: inline-flex; gap: 5px; align-items: center; }
      .bkg-strike-dot {
        padding: 3px 8px; border-radius: 7px; font-family: var(--font-mono); font-size: 10.5px; font-weight: 800;
        background: var(--bg-input); color: var(--text-muted); border: 1px solid var(--border-subtle);
      }
      .bkg-strike-dot.hit-1 { background: rgba(56, 189, 248, 0.2); color: var(--status-info); border-color: rgba(56, 189, 248, 0.45); }
      .bkg-strike-dot.hit-2 { background: rgba(245, 158, 11, 0.22); color: var(--status-warn); border-color: rgba(245, 158, 11, 0.45); }
      .bkg-strike-dot.hit-3 { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); border-color: rgba(244, 63, 94, 0.45); }

      .bkg-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .bkg-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .bkg-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .bkg-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .bkg-input, .bkg-select {
        width: 100%; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .bkg-input:focus, .bkg-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .bkg-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .bkg-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .bkg-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .bkg-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .bkg-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .bkg-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .bkg-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .bkg-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .bkg-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .bkg-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .bkg-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 900px) {
        .bkg-wrap { gap: 14px; }
        .bkg-header { padding: 16px; }
        .bkg-header h2 { font-size: 17px; }
        .bkg-toolbar { width: 100%; }
        .bkg-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .bkg-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .bkg-stat { padding: 13px 14px; }
        .bkg-stat-val { font-size: 19px; }
        .bkg-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .bkg-tabs::-webkit-scrollbar { display: none; }
        .bkg-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .bkg-bucket-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .bkg-split { grid-template-columns: 1fr; }
        .bkg-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. BACKLOG METRICS, BUCKET ANALYZER & VAULT PERSISTENCE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function bucketForAge(days) {
    return AGE_BUCKETS.find((b) => days >= b.min && days <= b.max) || AGE_BUCKETS[AGE_BUCKETS.length - 1];
  }

  function getActiveBacklog() {
    return items.filter((it) => it.status !== 'Closed' && it.status !== 'Resolved');
  }

  function computeMetrics() {
    const active = getActiveBacklog();
    const total = active.length;
    const aging14Plus = active.filter((i) => i.ageDays >= 14).length;
    const zombie30Plus = active.filter((i) => i.ageDays >= 30).length;
    const stale48h = active.filter((i) => i.staleHours >= 48).length;
    const pingPongList = active.filter((i) => i.hops >= 3).sort((a, b) => b.hops - a.hops);
    const waitingCust = active.filter((i) => i.status === 'Waiting on Customer' || i.blocker === 'Waiting on Customer');
    const sweepEligible = waitingCust.filter((i) => i.strikeLevel >= 3);
    const avgAgeDays = total ? Number((active.reduce((a, b) => a + b.ageDays, 0) / total).toFixed(1)) : 0;
    const l3Held = active.filter((i) => i.blocker === 'Waiting on L3 Eng');
    const avgL3Wait = l3Held.length ? Number((l3Held.reduce((a, b) => a + b.l3WaitDays, 0) / l3Held.length).toFixed(1)) : 0;

    // Hygiene Health Score (0-100)
    const healthScore = Math.max(
      20,
      Math.min(100, Math.round(100 - zombie30Plus * 12 - pingPongList.filter((p) => !p.stoLocked).length * 9 - stale48h * 4 + sweptCount * 5))
    );

    return { active, total, aging14Plus, zombie30Plus, stale48h, pingPongList, waitingCust, sweepEligible, avgAgeDays, avgL3Wait, healthScore };
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('backlog_state_v1');
        if (saved && Array.isArray(saved.items) && saved.items.length) {
          items = saved.items;
          checklist = Array.isArray(saved.checklist) ? saved.checklist : checklist;
          sweptCount = Number(saved.sweptCount || 0);
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('backlog_state_v1', { items, checklist, sweptCount }, { pinned: true });
    }
    const m = computeMetrics();
    window.OpsBus?.emit('backlog:updated', {
      total: m.total,
      aging14Plus: m.aging14Plus,
      pingPongCount: m.pingPongList.length,
      healthScore: m.healthScore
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

  function buildGroomingMarkdown(m) {
    return [
      `# Weekly Backlog Grooming & L3 Ping-Pong Agenda — ${new Date().toLocaleDateString()}`,
      `**Active Backlog:** ${m.total} | **Avg Age:** ${m.avgAgeDays}d | **14+d Aging:** ${m.aging14Plus} | **Ping-Pong (≥3 Hops):** ${m.pingPongList.length} | **Hygiene Score:** ${m.healthScore}/100`,
      ``,
      `## 🏓 Chronic L3 Ping-Pong Cases (Require STO Lock)`,
      ...m.pingPongList.map((p) => `- **#${p.caseNumber} [${p.priority}]** ${p.accountName} — ${p.hops} hops (${p.ageDays}d old) | Blocker: _${p.bounceCause}_ | STO: ${p.stoLocked ? 'Locked' : 'UNASSIGNED'}`),
      ``,
      `## ⏳ Stale & 14+ Day Aging Backlog`,
      ...m.active.filter((i) => i.ageDays >= 14).map((i) => `- **#${i.caseNumber} (${i.ageDays}d, stale ${i.staleHours}h)** ${i.subject} — Owner: ${i.owner} | Next: ${i.nextAction}`),
      ``,
      `## 🧟 3-Strike Waiting-on-Customer Queue`,
      ...m.waitingCust.map((w) => `- **#${w.caseNumber}** ${w.accountName} — Strike ${w.strikeLevel}/3 (Stale ${Math.round(w.staleHours / 24)}d)`)
    ].join('\n');
  }

  const OpsBacklog = {
    async ready() { await hydrate(); return computeMetrics(); },
    list: () => items.slice(),
    getMetrics: computeMetrics
  };
  window.OpsBacklog = OpsBacklog;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const m = computeMetrics();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('ticket:bulk_actions'));

    activeContainer.innerHTML = `
      <div class="bkg-wrap">
        <!-- HEADER -->
        <section class="bkg-header">
          <div>
            <h2>
              🧹 Aging Backlog &amp; L3 Ping-Pong Groomer
              <span class="bkg-badge bkg-b-info">HUB 6 • 6/7 LIVE</span>
              <span class="bkg-badge ${m.healthScore >= 80 ? 'bkg-b-ok' : m.healthScore >= 60 ? 'bkg-b-warn' : 'bkg-b-crit'}">
                HYGIENE ${m.healthScore}/100
              </span>
            </h2>
            <p>Eliminate stale tickets, break L2↔L3 bounce loops with Single-Threaded Owners (STO), and automate polite 3-Strike customer zombie sweeps.</p>
          </div>
          <div class="bkg-toolbar">
            <button type="button" class="btn-secondary" id="bkgExportMdBtn">⬇ Standup Agenda .md</button>
            <button type="button" class="btn-secondary" id="bkgExportCsvBtn">⬇ Backlog .csv</button>
            <button type="button" class="btn-primary" id="bkgAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing Backlog...' : '🤖 AI Backlog Unblocker'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="bkg-stats">
          <div class="bkg-stat">
            <div class="bkg-stat-lbl">14+ Day Aging Backlog</div>
            <div class="bkg-stat-val" style="color:${m.aging14Plus ? 'var(--status-crit)' : 'var(--status-ok)'};">${m.aging14Plus} / ${m.total}</div>
            <div class="bkg-stat-sub">Avg Age: <strong>${m.avgAgeDays}d</strong> • ${m.zombie30Plus} Zombie (30+d)</div>
          </div>
          <div class="bkg-stat">
            <div class="bkg-stat-lbl">L3 Ping-Pong Cases (≥3 Hops)</div>
            <div class="bkg-stat-val" style="color:${m.pingPongList.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${m.pingPongList.length}</div>
            <div class="bkg-stat-sub">Avg L3 Hold: <strong>${m.avgL3Wait}d</strong> • ${m.pingPongList.filter((p) => !p.stoLocked).length} need STO lock</div>
          </div>
          <div class="bkg-stat">
            <div class="bkg-stat-lbl">Stale Touch (&gt;48h Silent)</div>
            <div class="bkg-stat-val" style="color:${m.stale48h ? 'var(--status-warn)' : 'var(--status-ok)'};">${m.stale48h}</div>
            <div class="bkg-stat-sub">Require immediate customer/L3 nudge</div>
          </div>
          <div class="bkg-stat">
            <div class="bkg-stat-lbl">3-Strike Sweep Ready</div>
            <div class="bkg-stat-val" style="color:var(--accent-primary);">${m.sweepEligible.length} ready</div>
            <div class="bkg-stat-sub">${m.waitingCust.length} Waiting-on-Customer • ${sweptCount} swept</div>
          </div>
        </section>

        <!-- AI UNBLOCKER BRIEF -->
        ${ui.aiBrief ? `
          <section class="bkg-card">
            <div class="bkg-card-head">
              <span>🤖 AI Backlog Grooming &amp; L3 Escalation Strategy <span class="bkg-badge bkg-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="bkg-mini-btn" id="bkgCopyAiBtn">📋 Copy</button>
                <button type="button" class="bkg-mini-btn" id="bkgCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="bkg-card-body">
              <div class="bkg-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="bkg-tabs">
          <button type="button" class="bkg-tab ${ui.tab === 'aging' ? 'active' : ''}" data-bkg-tab="aging">⏳ Aging Radar (${m.total})</button>
          <button type="button" class="bkg-tab ${ui.tab === 'pingpong' ? 'active' : ''}" data-bkg-tab="pingpong">🏓 L3 Ping-Pong (${m.pingPongList.length})</button>
          <button type="button" class="bkg-tab ${ui.tab === 'zombies' ? 'active' : ''}" data-bkg-tab="zombies">🧟 3-Strike Sweeper (${m.waitingCust.length})</button>
          <button type="button" class="bkg-tab ${ui.tab === 'playbook' ? 'active' : ''}" data-bkg-tab="playbook">📊 Blockers &amp; Ritual</button>
        </div>

        ${ui.tab === 'aging' ? renderAgingTab(m, team, isReadOnly) : ''}
        ${ui.tab === 'pingpong' ? renderPingPongTab(m, team, isReadOnly) : ''}
        ${ui.tab === 'zombies' ? renderZombiesTab(m, isReadOnly) : ''}
        ${ui.tab === 'playbook' ? renderPlaybookTab(m, isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, m, team, user, isReadOnly);
  }

  function renderAgingTab(m, team, isReadOnly) {
    const q = ui.search.trim().toLowerCase();
    const blockers = Array.from(new Set(m.active.map((i) => i.blocker))).sort();

    const filtered = m.active.filter((i) => {
      if (ui.bucketFilter !== 'all' && bucketForAge(i.ageDays).key !== ui.bucketFilter) return false;
      if (ui.blockerFilter !== 'all' && i.blocker !== ui.blockerFilter) return false;
      if (ui.ownerFilter !== 'all' && i.owner !== ui.ownerFilter) return false;
      if (!q) return true;
      return `${i.caseNumber} ${i.accountName} ${i.subject} ${i.owner} ${i.jiraKey} ${i.cmdbCi}`.toLowerCase().includes(q);
    }).sort((a, b) => b.ageDays - a.ageDays);

    return `
      <!-- INTERACTIVE AGING BUCKETS -->
      <div class="bkg-bucket-grid">
        ${AGE_BUCKETS.map((b) => {
          const cnt = m.active.filter((i) => i.ageDays >= b.min && i.ageDays <= b.max).length;
          const isAct = ui.bucketFilter === b.key;
          return `
            <button type="button" class="bkg-bucket-btn ${isAct ? 'active' : ''}" style="border-top-color:${b.color};" data-bucket="${b.key}">
              <span style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">${escapeHtml(b.label)}</span>
              <strong style="font-family:var(--font-display);font-size:24px;color:${cnt ? b.color : 'var(--text-muted)'};">${cnt}</strong>
              <span style="font-size:11px;color:var(--text-secondary);">${isAct ? 'Filtered • click to clear' : 'Click to filter'}</span>
            </button>
          `;
        }).join('')}
      </div>

      <!-- AGING BACKLOG TABLE -->
      <section class="bkg-card">
        <div class="bkg-card-head">
          <span>📋 Aging &amp; Stale Ticket Queue (${filtered.length})</span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <input type="search" id="bkgSearchInp" class="bkg-input" style="width:auto;min-width:190px;padding:6px 10px;font-size:12px;" value="${escapeHtml(ui.search)}" placeholder="Search case, account, Jira..." />
            <select id="bkgBlockerSel" class="bkg-select" style="width:auto;padding:6px 10px;font-size:12px;">
              <option value="all">All Blockers</option>
              ${blockers.map((b) => `<option value="${escapeHtml(b)}" ${ui.blockerFilter === b ? 'selected' : ''}>${escapeHtml(b)}</option>`).join('')}
            </select>
            <select id="bkgOwnerSel" class="bkg-select" style="width:auto;padding:6px 10px;font-size:12px;">
              <option value="all">All Owners</option>
              ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.ownerFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
            <button type="button" class="bkg-mini-btn" id="bkgResetBtn" title="Restore demo backlog">↺</button>
          </div>
        </div>
        <div class="bkg-card-body">
          <div class="bkg-table-wrap">
            <table class="bkg-table">
              <thead>
                <tr><th>Case &amp; Age</th><th>Account &amp; Next Action</th><th>Stale / Hops</th><th>Blocker &amp; Owner</th><th style="text-align:right;">Grooming Actions</th></tr>
              </thead>
              <tbody>
                ${filtered.map((it) => {
                  const b = bucketForAge(it.ageDays);
                  const staleBad = it.staleHours >= 48;
                  return `
                    <tr>
                      <td style="white-space:nowrap;">
                        <strong style="font-family:var(--font-mono);">#${escapeHtml(it.caseNumber)}</strong>
                        <span class="bkg-badge ${it.priority === 'P0' ? 'bkg-b-crit' : it.priority === 'P1' ? 'bkg-b-warn' : 'bkg-b-info'}" style="font-size:10px;padding:1px 6px;margin-left:3px;">${escapeHtml(it.priority)}</span><br/>
                        <span class="bkg-badge" style="margin-top:4px;background:${b.color}22;color:${b.color};font-size:10px;padding:1px 6px;">${it.ageDays}d old</span>
                      </td>
                      <td>
                        <strong>${escapeHtml(it.accountName)}</strong> — ${escapeHtml(it.subject)}<br/>
                        <span style="font-size:11.5px;color:var(--text-secondary);">Next: ${escapeHtml(it.nextAction)}</span>
                      </td>
                      <td style="white-space:nowrap;font-family:var(--font-mono);font-size:11.5px;">
                        <span style="color:${staleBad ? 'var(--status-crit)' : 'var(--status-ok)'};font-weight:700;">${it.staleHours >= 48 ? `${Math.round(it.staleHours / 24)}d silent` : `${it.staleHours}h ago`}</span><br/>
                        <span style="color:${it.hops >= 3 ? 'var(--status-warn)' : 'var(--text-muted)'};">${it.hops} hop(s)</span>
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="bkg-badge ${it.blocker === 'Waiting on L3 Eng' ? 'bkg-b-crit' : it.blocker === 'Waiting on Customer' ? 'bkg-b-warn' : 'bkg-b-info'}" style="font-size:10px;">${escapeHtml(it.blocker)}</span><br/>
                        <span style="font-size:11px;color:var(--text-muted);">👤 ${escapeHtml(it.owner)} ${it.jiraKey ? `• ${escapeHtml(it.jiraKey)}` : ''}</span>
                      </td>
                      <td style="text-align:right;white-space:nowrap;">
                        <div style="display:inline-flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
                          <button type="button" class="bkg-mini-btn" style="padding:4px 8px;font-size:11px;" data-nudge-case="${escapeHtml(it.id)}" ${isReadOnly ? 'disabled' : ''}>📣 Nudge</button>
                          <button type="button" class="bkg-mini-btn" style="padding:4px 8px;font-size:11px;" data-groom-done="${escapeHtml(it.id)}" ${isReadOnly ? 'disabled' : ''}>${it.groomed ? '✓ Groomed' : '✓ Clear'}</button>
                          <button type="button" class="bkg-mini-btn" style="padding:4px 8px;font-size:11px;" data-open-studio="${escapeHtml(it.id)}">🔎</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">No backlog tickets match this filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderPingPongTab(m, team, isReadOnly) {
    return `
      <section class="bkg-card">
        <div class="bkg-card-head">
          <span>🏓 L2 ↔ L3 Ping-Pong Bounce Detector (≥ 3 Queue Hops)</span>
          <span class="bkg-badge bkg-b-crit">Stop Bounce Loops via Single-Threaded Owner</span>
        </div>
        <div class="bkg-card-body">
          ${m.pingPongList.length ? m.pingPongList.map((p) => `
            <article class="bkg-pp-card ${p.stoLocked ? 'locked' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <strong style="font-family:var(--font-mono);">#${escapeHtml(p.caseNumber)}</strong>
                    <span class="bkg-badge bkg-b-crit">🏓 ${p.hops} HOPS</span>
                    <span class="bkg-badge bkg-b-warn">L3 Wait: ${p.l3WaitDays}d</span>
                    ${p.jiraKey ? `<span class="bkg-badge bkg-b-muted">${escapeHtml(p.jiraKey)}</span>` : ''}
                    ${p.stoLocked ? `<span class="bkg-badge bkg-b-ok">🔒 STO LOCKED: ${escapeHtml(p.owner)}</span>` : `<span class="bkg-badge bkg-b-crit">⚠️ NO STO LOCK</span>`}
                  </div>
                  <strong style="font-size:14.5px;">${escapeHtml(p.accountName)} — ${escapeHtml(p.subject)}</strong>
                  <div style="font-size:12px;color:var(--status-warn);margin-top:3px;">Bounce Root Cause: <strong>${escapeHtml(p.bounceCause)}</strong></div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  ${!isReadOnly ? `
                    <select class="bkg-select" style="width:auto;padding:5px 9px;font-size:12px;" data-sto-owner="${escapeHtml(p.id)}">
                      ${team.map((t) => `<option value="${escapeHtml(t)}" ${p.owner === t ? 'selected' : ''}>STO: ${escapeHtml(t)}</option>`).join('')}
                    </select>
                    <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-lock-sto="${escapeHtml(p.id)}">${p.stoLocked ? '🔒 Re-Confirm STO' : '🔒 Lock STO & Halt Bounce'}</button>
                  ` : ''}
                  <button type="button" class="bkg-mini-btn" data-jump-prb="${escapeHtml(p.id)}">🔍 Part 24 RCA</button>
                </div>
              </div>

              <div>
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:5px;">Recorded Ownership Hop Trail</div>
                <div class="bkg-hop-chain">
                  ${(p.hopTrail || []).map((step, idx) => `
                    <span class="bkg-hop-pill">${escapeHtml(step)}</span>
                    ${idx < p.hopTrail.length - 1 ? '<span style="color:var(--text-muted);font-weight:800;">→</span>' : ''}
                  `).join('')}
                </div>
              </div>
            </article>
          `).join('') : `
            <div style="text-align:center;padding:30px;">
              <div style="font-size:28px;margin-bottom:6px;">✅</div>
              <strong>Zero Ping-Pong Tickets Detected</strong>
              <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">Every active case has fewer than 3 handoff bounces.</p>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderZombiesTab(m, isReadOnly) {
    return `
      <section class="bkg-card">
        <div class="bkg-card-head">
          <span>🧟 Waiting-on-Customer 3-Strike Auto-Close Sweeper (${m.waitingCust.length})</span>
          <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="bkgBulkSweepBtn" ${isReadOnly || !m.sweepEligible.length ? 'disabled' : ''}>
            🧹 Sweep ${m.sweepEligible.length} Eligible Strike-3 Zombie(s)
          </button>
        </div>
        <div class="bkg-card-body">
          <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">
            Advance silent customer cases through our empathetic <strong>3-Strike Cadence</strong> (Day 3 Check-in → Day 6 Warning → Day 9 Auto-Close). Each strike posts directly to the Part 07 case feed and copies to clipboard.
          </p>

          ${m.waitingCust.length ? m.waitingCust.map((w) => {
            const nextStrike = Math.min(3, Number(w.strikeLevel || 0) + 1);
            const canSweep = Number(w.strikeLevel || 0) >= 3;
            return `
              <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid ${canSweep ? 'var(--status-crit)' : 'var(--border-subtle)'};display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                <div style="flex:1;min-width:250px;">
                  <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                    <strong style="font-family:var(--font-mono);">#${escapeHtml(w.caseNumber)}</strong>
                    <span class="bkg-badge bkg-b-warn">${w.ageDays}d old • Silent ${Math.round(w.staleHours / 24)}d</span>
                    <div class="bkg-strike-bar">
                      ${[1, 2, 3].map((s) => `<span class="bkg-strike-dot ${w.strikeLevel >= s ? `hit-${s}` : ''}">S${s}</span>`).join('')}
                    </div>
                  </div>
                  <strong style="font-size:13.5px;">${escapeHtml(w.accountName)} — ${escapeHtml(w.subject)}</strong>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">Owner: ${escapeHtml(w.owner)} &bull; ${escapeHtml(w.nextAction)}</div>
                </div>
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  ${!canSweep && !isReadOnly ? `
                    <button type="button" class="btn-secondary" style="padding:6px 12px;font-size:12px;" data-send-strike="${escapeHtml(w.id)}" data-strike-num="${nextStrike}">
                      📧 Send Strike ${nextStrike}
                    </button>
                  ` : ''}
                  ${canSweep && !isReadOnly ? `
                    <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-sweep-one="${escapeHtml(w.id)}">
                      🧹 Auto-Close Zombie
                    </button>
                  ` : ''}
                </div>
              </div>
            `;
          }).join('') : `
            <div style="text-align:center;padding:28px;color:var(--status-ok);font-weight:700;">✓ Zero Waiting-on-Customer zombie tickets remaining!</div>
          `}
        </div>
      </section>
    `;
  }

  function renderPlaybookTab(m, isReadOnly) {
    const blockerCounts = {};
    m.active.forEach((i) => { blockerCounts[i.blocker] = (blockerCounts[i.blocker] || 0) + 1; });
    const blockers = Object.entries(blockerCounts).sort((a, b) => b[1] - a[1]);
    const doneChk = checklist.filter((c) => c.done).length;

    return `
      <div class="bkg-split">
        <section class="bkg-card">
          <div class="bkg-card-head">
            <span>📊 Backlog Breakdown by Stall Blocker</span>
            <span class="bkg-badge bkg-b-info">${m.total} Active</span>
          </div>
          <div class="bkg-card-body">
            ${blockers.map(([blk, cnt]) => {
              const pct = Math.round((cnt / Math.max(1, m.total)) * 100);
              const col = blk === 'Waiting on L3 Eng' ? 'var(--status-crit)' : blk === 'Waiting on Customer' ? 'var(--status-warn)' : 'var(--accent-primary)';
              return `
                <div class="bkg-bar-row">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                    <strong>${escapeHtml(blk)}</strong>
                    <span style="font-family:var(--font-mono);font-weight:700;color:${col};">${cnt} case(s) (${pct}%)</span>
                  </div>
                  <div class="bkg-bar-track"><div class="bkg-bar-fill" style="width:${pct}%;background:${col};"></div></div>
                </div>
              `;
            }).join('') || `<div style="color:var(--status-ok);">Backlog is empty!</div>`}
          </div>
        </section>

        <section class="bkg-card">
          <div class="bkg-card-head">
            <span>✅ Weekly Backlog Grooming Ritual (${doneChk}/${checklist.length})</span>
            <span class="bkg-badge ${doneChk === checklist.length ? 'bkg-b-ok' : 'bkg-b-warn'}">${Math.round((doneChk / Math.max(1, checklist.length)) * 100)}%</span>
          </div>
          <div class="bkg-card-body">
            ${checklist.map((c) => `
              <label style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);cursor:pointer;font-size:12.5px;">
                <input type="checkbox" data-toggle-gr="${escapeHtml(c.id)}" ${c.done ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                <span style="${c.done ? 'text-decoration:line-through;opacity:0.7;' : ''}">${escapeHtml(c.text)}</span>
              </label>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, m, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-bkg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.bkgTab; renderUI(ctx); });
    });

    // Header Actions
    q('bkgExportMdBtn')?.addEventListener('click', () => {
      downloadFile(buildGroomingMarkdown(m), `ops360-backlog-grooming-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast('Exported Weekly Backlog Grooming Standup Agenda (.md).');
    });

    q('bkgExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Case #,Account,Priority,Status,Owner,Age Days,Stale Hrs,Hops,L3 Wait Days,Blocker,Strike,STO Locked,Jira\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = items.map((i) => [i.caseNumber, i.accountName, i.priority, i.status, i.owner, i.ageDays, i.staleHours, i.hops, i.l3WaitDays, i.blocker, i.strikeLevel, i.stoLocked ? 'YES' : 'NO', i.jiraKey].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-aging-backlog-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${items.length} backlog records to CSV.`);
    });

    q('bkgAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const lines = m.active.map((i) => `#${i.caseNumber} [${i.priority} | ${i.ageDays}d old | ${i.hops} hops | ${i.blocker}] ${i.accountName}: ${i.subject} (Bounce: ${i.bounceCause})`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Senior Technical Support Operations Manager helping Team Lead Dayanidhi unblock an aging backlog:\n\nACTIVE BACKLOG (${m.total} cases, Avg ${m.avgAgeDays}d, Hygiene ${m.healthScore}/100):\n${lines}\n\nProvide: (1) Top 2 Ping-Pong Cases to Escort into an L3 War Huddle today (with exact talking points for Engineering), (2) Quickest Wins to cut 14+ day aging by 40% this week, and (3) One Process Fix to eliminate L2↔L3 handoff bounces.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('bkgCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Backlog Unblocker Brief.');
    });
    q('bkgCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Aging Tab Controls
    activeContainer.querySelectorAll('[data-bucket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.bucketFilter = ui.bucketFilter === btn.dataset.bucket ? 'all' : btn.dataset.bucket;
        renderUI(ctx);
      });
    });

    q('bkgSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#bkgSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('bkgBlockerSel')?.addEventListener('change', (e) => { ui.blockerFilter = e.target.value; renderUI(ctx); });
    q('bkgOwnerSel')?.addEventListener('change', (e) => { ui.ownerFilter = e.target.value; renderUI(ctx); });

    q('bkgResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore Default Backlog Groomer'))) return;
      items = buildSeedItems();
      checklist = buildSeedChecklist();
      sweptCount = 0;
      ui.bucketFilter = 'all';
      await persist();
      ctx.toast('Restored default aging backlog & ping-pong telemetry.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-nudge-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Send Backlog Grooming Nudge'))) return;
        const target = items.find((i) => i.id === btn.dataset.nudgeCase);
        if (!target) return;
        target.staleHours = 0;
        const msg = `📣 Backlog Grooming Nudge (${user.name}): Case #${target.caseNumber} (${target.ageDays}d old) flagged under "${target.blocker}". Next action required: ${target.nextAction}`;
        if (window.OpsTickets?.addFeedEntry) {
          await window.OpsTickets.addFeedEntry(target.id, { type: 'chatter', body: msg }).catch(() => {});
        }
        await persist();
        window.OpsGuard?.log('backlog:nudged', `Sent grooming nudge on Case #${target.caseNumber} (${target.owner}).`, 'info');
        ctx.toast(`📣 Posted grooming nudge on #${target.caseNumber} & reset stale clock!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-groom-done]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Mark Case Groomed'))) return;
        const target = items.find((i) => i.id === btn.dataset.groomDone);
        if (!target) return;
        target.groomed = !target.groomed;
        target.staleHours = 0;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-studio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openStudio);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openStudio });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // Ping-Pong STO Lock & Part 24 Jump
    activeContainer.querySelectorAll('[data-lock-sto]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Lock Single-Threaded Owner'))) return;
        const id = btn.dataset.lockSto;
        const target = items.find((i) => i.id === id);
        const sel = activeContainer.querySelector(`[data-sto-owner="${id}"]`);
        if (!target) return;
        target.owner = sel?.value || target.owner;
        target.stoLocked = true;
        target.staleHours = 0;
        if (window.OpsTickets?.update) {
          await window.OpsTickets.update(target.id, { owner: target.owner }).catch(() => {});
        }
        if (window.OpsTickets?.addFeedEntry) {
          await window.OpsTickets.addFeedEntry(target.id, {
            type: 'chatter',
            body: `🔒 Ping-Pong Halted (Part 39): ${user.name} locked ${target.owner} as Single-Threaded Owner (STO) after ${target.hops} hops. All L3 updates must route directly through STO.`
          }).catch(() => {});
        }
        await persist();
        window.OpsGuard?.log('backlog:sto_locked', `Locked STO=${target.owner} on ping-pong Case #${target.caseNumber} (${target.hops} hops).`, 'warn');
        ctx.toast(`🔒 Locked ${target.owner} as Single-Threaded Owner on #${target.caseNumber}!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-jump-prb]').forEach((btn) => {
      btn.addEventListener('click', () => window.OpsModules?.open('itil-problem-rca'));
    });

    // 3-Strike Sweeper Controls
    activeContainer.querySelectorAll('[data-send-strike]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Send 3-Strike Customer Follow-Up'))) return;
        const target = items.find((i) => i.id === btn.dataset.sendStrike);
        const num = Number(btn.dataset.strikeNum || 1);
        if (!target) return;
        target.strikeLevel = num;
        target.staleHours = 0;
        const msg = STRIKE_TEMPLATES[num](target);
        navigator.clipboard?.writeText(msg);
        if (window.OpsTickets?.addFeedEntry) {
          await window.OpsTickets.addFeedEntry(target.id, { type: 'public', body: msg }).catch(() => {});
        }
        await persist();
        window.OpsGuard?.log('backlog:strike_sent', `Sent 3-Strike #${num} follow-up on Case #${target.caseNumber} (${target.accountName}).`, 'info');
        ctx.toast(`📧 Sent & copied Strike ${num} notice for Case #${target.caseNumber}!`);
        renderUI(ctx);
      });
    });

    const closeZombie = async (target) => {
      target.status = 'Closed';
      target.groomed = true;
      sweptCount++;
      if (window.OpsTickets?.update) {
        await window.OpsTickets.update(target.id, { status: 'Closed' }).catch(() => {});
      }
      if (window.OpsTickets?.addFeedEntry) {
        await window.OpsTickets.addFeedEntry(target.id, {
          type: 'public',
          body: STRIKE_TEMPLATES[3](target)
        }).catch(() => {});
      }
      window.OpsGuard?.log('backlog:zombie_swept', `Auto-closed 3-Strike zombie Case #${target.caseNumber} (${target.accountName}).`, 'info');
    };

    activeContainer.querySelectorAll('[data-sweep-one]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Sweep 3-Strike Zombie Case'))) return;
        const target = items.find((i) => i.id === btn.dataset.sweepOne);
        if (!target) return;
        await closeZombie(target);
        await persist();
        ctx.toast(`🧹 Swept & auto-closed 3-Strike Case #${target.caseNumber}!`);
        renderUI(ctx);
      });
    });

    q('bkgBulkSweepBtn')?.addEventListener('click', async () => {
      if (isReadOnly || !m.sweepEligible.length || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Bulk Sweep 3-Strike Zombies'))) return;
      const cnt = m.sweepEligible.length;
      for (const z of m.sweepEligible) await closeZombie(z);
      await persist();
      ctx.toast(`🧹 Bulk swept ${cnt} Strike-3 zombie ticket(s) cleanly!`);
      renderUI(ctx);
    });

    // Weekly Playbook Checklist
    activeContainer.querySelectorAll('[data-toggle-gr]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly) return;
        const c = checklist.find((x) => x.id === chk.dataset.toggleGr);
        if (!c) return;
        c.done = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 39 MANIFEST ID)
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