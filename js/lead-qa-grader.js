/* ==========================================================================
   PART 36: OpsCommand 360 — 6-Dimension Ticket QA Grader (Hub 6: 3/7)
   File: js/lead-qa-grader.js
   Exposes: window.OpsQA (6-Dim Rubric Engine, SVG Radar, Calibration & Bridge)
   Registers: OpsModules.register('lead-qa-grader', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '36')?.id) ||
    'lead-qa-grader';
  const VAULT_NS = 'lead_qa_grader';

  const DIMENSIONS = [
    { key: 'tech',       short: 'Technical',  label: '1. Technical Accuracy & Root Cause',     weight: 25, desc: 'Correct diagnosis, verified logs/traces, and accurate KEDB/workaround.' },
    { key: 'empathy',    short: 'Empathy',    label: '2. Empathy, Tone & Clarity',             weight: 20, desc: 'Calm ownership, clear American English structure, zero blame or jargon dump.' },
    { key: 'itil',       short: 'ITIL/CMDB',  label: '3. ITIL Process & CMDB Documentation',   weight: 15, desc: 'Accurate priority, CMDB CI tag, internal Chatter trail, and Jira/PRB link.' },
    { key: 'sla',        short: 'SLA Pacing', label: '4. SLA Pacing & Next-Step Ownership',    weight: 15, desc: 'Timely cadence updates, explicit next-check ETA, and clean handover.' },
    { key: 'prevention', short: 'Prevention', label: '5. Proactive Prevention & Deflection',   weight: 15, desc: 'Shared KEDB/KB links, prevented reopens, and flagged systemic root cause.' },
    { key: 'security',   short: 'Security',   label: '6. Security & PII Hygiene',              weight: 10, desc: 'Zero leaked API keys, bearer tokens, or raw customer PII in public feed.' }
  ];

  const PASS_THRESHOLD = 85;
  const TARGET_BENCHMARK = 88;

  /* ------------------------------------------------------------------------
     1. SEEDED QA AUDITS & CALIBRATION BENCHMARKS (CORRELATED WITH HUBS 2–5)
     ------------------------------------------------------------------------ */
  function buildSeedAudits() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'QA-501',
        caseId: 'SF-00491822',
        caseNumber: '00491822',
        accountName: 'Acme FinTech Corp',
        subject: 'Webhook HTTP 504 storm on v4.12.3 (HikariCP pool)',
        priority: 'P0',
        agent: 'Dayanidhi',
        reviewer: 'Dayanidhi',
        scores: { tech: 5, empathy: 5, itil: 5, sla: 5, prevention: 5, security: 5 },
        autoFail: false,
        strengths: 'Isolated HikariPool-1 regression via Part 18 flamegraph within 14m; maintained crisp 15m comms cadence with zero customer payload loss.',
        coachingNote: 'Model P0 MIM response — use as onboarding exemplar in Hub 7.',
        flaggedForCoaching: false,
        auditedAt: new Date(now - 2.5 * hr).toISOString()
      },
      {
        id: 'QA-502',
        caseId: 'SF-00491825',
        caseNumber: '00491825',
        accountName: 'Kinetix Health Systems',
        subject: 'Okta SCIM new hires hitting SAML 401 redirect loop',
        priority: 'P1',
        agent: 'Bhavana',
        reviewer: 'Dayanidhi',
        scores: { tech: 5, empathy: 5, itil: 4, sla: 4, prevention: 5, security: 5 },
        autoFail: false,
        strengths: 'Pinpointed exact SAML NameID unspecified mismatch and sent clear step-by-step Okta Admin fix + KEDB KE-0043 link.',
        coachingNote: 'Include explicit next-update timestamp (e.g., "by 4:30 PM IST") when waiting on customer IdP change.',
        flaggedForCoaching: false,
        auditedAt: new Date(now - 5 * hr).toISOString()
      },
      {
        id: 'QA-503',
        caseId: 'SF-00491814',
        caseNumber: '00491814',
        accountName: 'CloudScale Retail',
        subject: 'HTTP 429 rate-limit burst on /v2/orders/batch-sync',
        priority: 'P2',
        agent: 'Misba',
        reviewer: 'Dayanidhi',
        scores: { tech: 5, empathy: 4, itil: 5, sla: 4, prevention: 4, security: 5 },
        autoFail: false,
        strengths: 'Strong Redis telemetry correlation (488 RPM vs 120 limit) and proactive Part 12 quota bump submission.',
        coachingNote: 'Lead customer reply with empathy and business impact before diving into Retry-After HTTP headers.',
        flaggedForCoaching: true,
        auditedAt: new Date(now - 12 * hr).toISOString()
      },
      {
        id: 'QA-504',
        caseId: 'SF-00491811',
        caseNumber: '00491811',
        accountName: 'Vertex Logistics Ltd',
        subject: 'Duplicate Stripe proration invoice on concurrent retry',
        priority: 'P2',
        agent: 'Misba',
        reviewer: 'Dayanidhi',
        scores: { tech: 5, empathy: 5, itil: 4, sla: 5, prevention: 5, security: 5 },
        autoFail: false,
        strengths: 'Verified Stripe idempotency conflict cleanly, initiated Credit Memo CAT-04 immediately, and linked PRB-1004.',
        coachingNote: 'Great turnaround — remember to tag the KEDB ID (KE-0041) directly in the closing summary.',
        flaggedForCoaching: false,
        auditedAt: new Date(now - 20 * hr).toISOString()
      },
      {
        id: 'QA-505',
        caseId: 'SF-00491795',
        caseNumber: '00491795',
        accountName: 'Heritage Bancorp',
        subject: 'Legacy Java 8 TLS PKIX certificate path failure',
        priority: 'P1',
        agent: 'Bhavana',
        reviewer: 'Dayanidhi',
        scores: { tech: 4, empathy: 4, itil: 4, sla: 3, prevention: 4, security: 5 },
        autoFail: false,
        strengths: 'Provided accurate keytool PEM import snippet and verified TLS 1.2 AEAD cipher compatibility.',
        coachingNote: 'SLA check-in lagged by 25m while reproducing on lab device — send a brief holding update before deep repro.',
        flaggedForCoaching: true,
        auditedAt: new Date(now - 31 * hr).toISOString()
      }
    ];
  }

  function buildSeedCalibrations() {
    return [
      {
        id: 'CAL-01',
        caseNumber: '00491814',
        title: 'CloudScale Retail — HTTP 429 Rate-Limit Burst',
        leadName: 'Dayanidhi',
        peerName: 'Bhavana',
        leadScores: { tech: 5, empathy: 4, itil: 5, sla: 4, prevention: 4, security: 5 },
        peerScores: { tech: 5, empathy: 3, itil: 5, sla: 4, prevention: 5, security: 5 },
        consensusNote: 'Aligned on Empathy = 4: technical depth was strong, just soften opening acknowledgment for enterprise Q4 load tests.',
        calibratedAt: '2026-12-12T17:40:00+05:30'
      },
      {
        id: 'CAL-02',
        caseNumber: '00491795',
        title: 'Heritage Bancorp — Legacy Java 8 PKIX TLS Failure',
        leadName: 'Dayanidhi',
        peerName: 'Misba',
        leadScores: { tech: 4, empathy: 4, itil: 4, sla: 3, prevention: 4, security: 5 },
        peerScores: { tech: 5, empathy: 4, itil: 4, sla: 3, prevention: 4, security: 5 },
        consensusNote: 'Aligned on SLA Pacing = 3: holding update required whenever lab repro takes >15 minutes on P1.',
        calibratedAt: '2026-12-11T16:15:00+05:30'
      }
    ];
  }

  function buildFallbackCases() {
    return [
      { id: 'SF-00491822', caseNumber: '00491822', accountName: 'Acme FinTech Corp', priority: 'P0', status: 'Escalated to L3', owner: 'Dayanidhi', cmdbCi: 'svc-webhook-dispatcher', subject: 'Webhook HTTP 504 storm on v4.12.3 (HikariCP pool)', description: 'Payment webhooks timing out after 30s. Workaround: rollback v4.12.2 or flip kill-switch.' },
      { id: 'SF-00491825', caseNumber: '00491825', accountName: 'Kinetix Health Systems', priority: 'P1', status: 'Working', owner: 'Bhavana', cmdbCi: 'svc-sso-gateway', subject: 'Okta SCIM new hires hitting SAML 401 redirect loop', description: 'New clinical hires seeing SAML_NAMEID_FORMAT_MISMATCH on /sso/saml/callback.' },
      { id: 'SF-00491814', caseNumber: '00491814', accountName: 'CloudScale Retail', priority: 'P2', status: 'Working', owner: 'Misba', cmdbCi: 'svc-api-edge', subject: 'HTTP 429 rate-limit burst on /v2/orders/batch-sync', description: 'Observed 488 RPM vs 120 RPM quota during seasonal batch sync.' },
      { id: 'SF-00491811', caseNumber: '00491811', accountName: 'Vertex Logistics Ltd', priority: 'P2', status: 'Working', owner: 'Misba', cmdbCi: 'svc-billing-stripe', subject: 'Duplicate Stripe proration invoice on concurrent retry', description: 'Seat upgrade triggered duplicate Stripe proration charge.' },
      { id: 'SF-00491795', caseNumber: '00491795', accountName: 'Heritage Bancorp', priority: 'P1', status: 'Working', owner: 'Bhavana', cmdbCi: 'svc-api-edge', subject: 'Legacy Java 8 TLS PKIX certificate path failure', description: 'Java 8u151 client throwing SunCertPathBuilderException after cert rotation.' },
      { id: 'SF-00491764', caseNumber: '00491764', accountName: 'Nordic Freight Group', priority: 'P1', status: 'Working', owner: 'Misba', cmdbCi: 'svc-sf-sync-bridge', subject: 'Large UTF-8 CSV export returning 502 OOMKilled', description: '185k-row export crashes worker pod at 2048Mi RAM (Exit 137).' }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let audits = buildSeedAudits();
  let calibrations = buildSeedCalibrations();

  const ui = {
    tab: 'grader', // 'grader' | 'scorecard' | 'calibration' | 'ledger'
    selectedCaseId: 'SF-00491764',
    agentFilter: 'all',
    ledgerSearch: '',
    verdictFilter: 'all',
    radarAgent: 'ALL', // 'ALL' | 'Dayanidhi' | 'Misba' | 'Bhavana'
    // Active draft being graded
    draftScores: { tech: 4, empathy: 4, itil: 4, sla: 4, prevention: 4, security: 5 },
    draftAutoFail: false,
    draftStrengths: '',
    draftCoaching: '',
    draftFlagCoach: false,
    draftCaseLoadedFor: '',
    // Calibration editor
    calCaseNum: '00491764',
    calPeerName: 'Misba',
    calLeadScores: { tech: 5, empathy: 4, itil: 4, sla: 4, prevention: 5, security: 5 },
    calPeerScores: { tech: 4, empathy: 4, itil: 4, sla: 4, prevention: 4, security: 5 },
    calNote: '',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (qag- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('qag-styles')) return;
    const style = document.createElement('style');
    style.id = 'qag-styles';
    style.textContent = `
      .qag-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .qag-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .qag-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .qag-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .qag-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .qag-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .qag-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .qag-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .qag-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .qag-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .qag-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .qag-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .qag-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .qag-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .qag-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .qag-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .qag-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .qag-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .qag-workbench { display: grid; grid-template-columns: 345px minmax(0, 1fr); gap: 18px; align-items: start; }
      .qag-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      .qag-case-item {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-warn);
        cursor: pointer; display: flex; flex-direction: column; gap: 5px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .qag-case-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .qag-case-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .qag-case-item.audited { border-left-color: var(--status-ok); }
      .qag-case-item.failed { border-left-color: var(--status-crit); }

      /* 6-Dimension Rubric Rows */
      .qag-dim-row {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
        padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .qag-score-pills { display: inline-flex; gap: 5px; }
      .qag-score-btn {
        width: 34px; height: 32px; border-radius: 9px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-family: var(--font-mono);
        font-size: 13px; font-weight: 800; cursor: pointer;
        transition: all 140ms var(--ease-spring);
      }
      .qag-score-btn:hover:not(:disabled) { border-color: var(--accent-primary); transform: translateY(-1px); }
      .qag-score-btn.picked { background: var(--accent-gradient); color: #fff; border-color: transparent; box-shadow: var(--accent-glow); }
      .qag-score-btn.picked.low { background: linear-gradient(135deg, #e11d48, #f43f5e); }
      .qag-score-btn.picked.mid { background: linear-gradient(135deg, #d97706, #f59e0b); }

      /* Score Gauge Banner */
      .qag-score-hero {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
        padding: 15px 18px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .qag-score-num { font-family: var(--font-display); font-size: 36px; font-weight: 900; line-height: 1; }

      /* SVG Radar Chart */
      .qag-radar-box {
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        padding: 12px; border-radius: 14px; background: var(--bg-input); border: 1px solid var(--border-subtle);
      }
      .qag-radar-svg { width: 100%; max-width: 380px; height: 320px; display: block; overflow: visible; }

      .qag-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .qag-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .qag-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .qag-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .qag-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .qag-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .qag-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .qag-table tbody tr:hover td { background: var(--bg-hover); }

      .qag-input, .qag-select, .qag-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .qag-textarea { min-height: 78px; resize: vertical; line-height: 1.5; }
      .qag-input:focus, .qag-select:focus, .qag-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .qag-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .qag-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .qag-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .qag-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .qag-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .qag-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .qag-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .qag-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .qag-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .qag-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .qag-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1020px) {
        .qag-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .qag-wrap { gap: 14px; }
        .qag-header { padding: 16px; }
        .qag-header h2 { font-size: 17px; }
        .qag-toolbar { width: 100%; }
        .qag-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .qag-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .qag-stat { padding: 13px 14px; }
        .qag-stat-val { font-size: 20px; }
        .qag-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .qag-tabs::-webkit-scrollbar { display: none; }
        .qag-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .qag-split { grid-template-columns: 1fr; }
        .qag-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. WEIGHTED RUBRIC MATH, HEURISTIC PRE-GRADER & SVG 6-AXIS RADAR
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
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

  function getCasePool() {
    const raw = window.OpsTickets?.list?.();
    return Array.isArray(raw) && raw.length ? raw : buildFallbackCases();
  }

  function computeWeightedScore(scores, autoFail = false) {
    if (autoFail) return { pct: 0, verdict: 'AUTO-FAIL (SECURITY)', badge: 'qag-b-crit' };
    let total = 0;
    DIMENSIONS.forEach((d) => {
      const v = Math.max(1, Math.min(5, Number(scores?.[d.key] || 3)));
      total += (v / 5) * d.weight;
    });
    const pct = Math.round(total);
    const verdict = pct >= 92 ? 'EXEMPLARY' : pct >= PASS_THRESHOLD ? 'PASS' : 'NEEDS COACHING';
    const badge = pct >= 92 ? 'qag-b-ok' : pct >= PASS_THRESHOLD ? 'qag-b-info' : 'qag-b-warn';
    return { pct, verdict, badge };
  }

  function heuristicPreScanCase(c) {
    const feedText = (c.feed || []).map((f) => f.body || '').join('\n');
    const corpus = `${c.subject || ''} ${c.description || ''} ${feedText}`;
    const hasSecret = /Bearer\s+[A-Za-z0-9._-]{12,}|sk-[A-Za-z0-9_-]{12,}/i.test(corpus);
    const hasCi = Boolean(c.cmdbCi);
    const hasTraceOrRef = /dd-trace|KE-\d+|PRB-\d+|CHG-\d+|ENG-\d+/i.test(corpus) || Boolean(c.datadogTraceId || c.jiraKey);
    const hasFeedReplies = (c.feed || []).length > 0;

    return {
      scores: {
        tech: hasTraceOrRef ? 5 : 4,
        empathy: hasFeedReplies ? 4 : 4,
        itil: hasCi && hasTraceOrRef ? 5 : hasCi ? 4 : 3,
        sla: c.status === 'Escalated to L3' || hasFeedReplies ? 4 : 4,
        prevention: /KE-\d+|workaround|runbook|streaming|rollback/i.test(corpus) ? 5 : 4,
        security: hasSecret ? 1 : 5
      },
      autoFail: hasSecret,
      piiWarning: hasSecret
        ? 'Potential unredacted Bearer token or API key detected in case text — review Security & PII Hygiene.'
        : 'Part 05 PII/Secret heuristic scan passed cleanly.'
    };
  }

  function computeIrr(scoresA, scoresB) {
    let matches = 0;
    let totalGap = 0;
    DIMENSIONS.forEach((d) => {
      const gap = Math.abs(Number(scoresA?.[d.key] || 3) - Number(scoresB?.[d.key] || 3));
      totalGap += gap;
      if (gap <= 1) matches++;
    });
    const irrPct = Math.round((matches / DIMENSIONS.length) * 100);
    const avgGap = Number((totalGap / DIMENSIONS.length).toFixed(2));
    return { irrPct, avgGap };
  }

  function computeAgentSummary(agentName) {
    const mine = agentName === 'ALL'
      ? audits
      : audits.filter((a) => (a.agent || '').toLowerCase() === agentName.toLowerCase());
    if (!mine.length) {
      return { count: 0, avgPct: 0, passRate: 0, dimAvgs: Object.fromEntries(DIMENSIONS.map((d) => [d.key, 0])), topDim: null, lowDim: null };
    }
    const pcts = mine.map((a) => computeWeightedScore(a.scores, a.autoFail).pct);
    const avgPct = Math.round(pcts.reduce((x, y) => x + y, 0) / mine.length);
    const passRate = Math.round((pcts.filter((p) => p >= PASS_THRESHOLD).length / mine.length) * 100);
    const dimAvgs = {};
    DIMENSIONS.forEach((d) => {
      const avg = mine.reduce((acc, a) => acc + Number(a.scores?.[d.key] || 3), 0) / mine.length;
      dimAvgs[d.key] = Number(avg.toFixed(2));
    });
    const sortedDims = DIMENSIONS.slice().sort((a, b) => dimAvgs[b.key] - dimAvgs[a.key]);
    return { count: mine.length, avgPct, passRate, dimAvgs, topDim: sortedDims[0], lowDim: sortedDims[sortedDims.length - 1] };
  }

  function buildRadarSvg(dimAvgs, teamAvgs) {
    const cx = 190;
    const cy = 158;
    const maxR = 104;
    const n = DIMENSIONS.length;

    const ptAt = (idx, ratio) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
      return [
        Number((cx + Math.cos(angle) * maxR * ratio).toFixed(1)),
        Number((cy + Math.sin(angle) * maxR * ratio).toFixed(1))
      ];
    };

    const rings = [0.2, 0.4, 0.6, 0.8, 1.0].map((r) => {
      const pts = DIMENSIONS.map((_, i) => ptAt(i, r).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="currentColor" stroke-opacity="${r === 0.8 ? '0.28' : '0.12'}" stroke-dasharray="${r === 0.8 ? '4 3' : 'none'}" />`;
    }).join('');

    const axes = DIMENSIONS.map((d, i) => {
      const [x2, y2] = ptAt(i, 1.0);
      const [lx, ly] = ptAt(i, 1.24);
      const val = dimAvgs[d.key] || 0;
      return `
        <line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-opacity="0.14" />
        <text x="${lx}" y="${ly - 2}" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="700" font-family="sans-serif">${escapeHtml(d.short)}</text>
        <text x="${lx}" y="${ly + 11}" text-anchor="middle" fill="#38bdf8" font-size="10" font-family="monospace" font-weight="700">${val.toFixed(1)}/5</text>
      `;
    }).join('');

    const polyTeam = DIMENSIONS.map((d, i) => ptAt(i, (teamAvgs[d.key] || 0) / 5).join(',')).join(' ');
    const polyAgent = DIMENSIONS.map((d, i) => ptAt(i, (dimAvgs[d.key] || 0) / 5).join(',')).join(' ');
    const dots = DIMENSIONS.map((d, i) => {
      const [x, y] = ptAt(i, (dimAvgs[d.key] || 0) / 5);
      return `<circle cx="${x}" cy="${y}" r="4.2" fill="#0ea5e9" stroke="#ffffff" stroke-width="1.6" />`;
    }).join('');

    return `
      <svg class="qag-radar-svg" viewBox="0 0 380 318" aria-label="6-Dimension QA Radar Chart">
        ${rings}
        ${axes}
        <polygon points="${polyTeam}" fill="rgba(16, 185, 129, 0.14)" stroke="#10b981" stroke-width="1.6" stroke-dasharray="4 3" />
        <polygon points="${polyAgent}" fill="rgba(14, 165, 233, 0.28)" stroke="#0ea5e9" stroke-width="2.5" />
        ${dots}
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE, PART 38 BRIDGE & GLOBAL API: window.OpsQA
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('qa_state_v1');
        if (saved && Array.isArray(saved.audits) && saved.audits.length) {
          audits = saved.audits;
          calibrations = Array.isArray(saved.calibrations) ? saved.calibrations : calibrations;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('qa_state_v1', { audits, calibrations }, { pinned: true });
    }
    const teamSum = computeAgentSummary('ALL');
    window.OpsBus?.emit('qa:updated', { total: audits.length, avgPct: teamSum.avgPct, passRate: teamSum.passRate });
  }

  async function pushToCoachingBridge(auditRecord, user) {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns('lead_coaching_bridge');
    const existing = (await ns.get('qa_coaching_items')) || [];
    const score = computeWeightedScore(auditRecord.scores, auditRecord.autoFail);
    const lowest = DIMENSIONS.slice().sort((a, b) => (auditRecord.scores[a.key] || 3) - (auditRecord.scores[b.key] || 3))[0];
    const item = {
      id: 'COACH-' + auditRecord.id,
      auditId: auditRecord.id,
      caseNumber: auditRecord.caseNumber,
      agent: auditRecord.agent,
      qaScorePct: score.pct,
      focusDimension: lowest.label,
      coachingNote: auditRecord.coachingNote || `Review ${lowest.short} standards from Case #${auditRecord.caseNumber}.`,
      flaggedBy: user.name,
      flaggedAt: new Date().toISOString()
    };
    await ns.set('qa_coaching_items', [item, ...existing.filter((x) => x.auditId !== auditRecord.id)], { pinned: true });
    window.OpsBus?.emit('qa:coaching_flagged', item);
  }

  async function removeFromCoachingBridge(auditId) {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns('lead_coaching_bridge');
    const existing = (await ns.get('qa_coaching_items')) || [];
    const next = existing.filter((x) => x.auditId !== auditId);
    if (next.length !== existing.length) {
      await ns.set('qa_coaching_items', next, { pinned: true });
      window.OpsBus?.emit('qa:coaching_removed', { auditId });
    }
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

  const OpsQA = {
    async ready() { await hydrate(); return { audits: audits.slice(), calibrations: calibrations.slice() }; },
    async clearCoachingFlag(auditId) {
      await hydrate();
      const target = audits.find((a) => a.id === auditId);
      if (target && target.flaggedForCoaching) {
        target.flaggedForCoaching = false;
        await persist();
      }
      await removeFromCoachingBridge(auditId);
    },
    list: () => audits.map((a) => ({ ...a, computed: computeWeightedScore(a.scores, a.autoFail) })),
    getSummary: (agent = 'ALL') => computeAgentSummary(agent),
    listCalibrations: () => calibrations.slice()
  };
  window.OpsQA = OpsQA;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  function loadDraftForCase(caseObj) {
    if (!caseObj || ui.draftCaseLoadedFor === caseObj.id) return;
    ui.draftCaseLoadedFor = caseObj.id;
    const existing = audits.find((a) => a.caseId === caseObj.id || a.caseNumber === caseObj.caseNumber);
    if (existing) {
      ui.draftScores = { ...existing.scores };
      ui.draftAutoFail = Boolean(existing.autoFail);
      ui.draftStrengths = existing.strengths || '';
      ui.draftCoaching = existing.coachingNote || '';
      ui.draftFlagCoach = Boolean(existing.flaggedForCoaching);
    } else {
      const scan = heuristicPreScanCase(caseObj);
      ui.draftScores = { ...scan.scores };
      ui.draftAutoFail = scan.autoFail;
      ui.draftStrengths = '';
      ui.draftCoaching = '';
      ui.draftFlagCoach = false;
    }
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureTicketsEngine()]);
    if (window.OpsTickets?.ready) await window.OpsTickets.ready();
    if (!activeContainer) return;

    const team = getTeamNames();
    const cases = getCasePool();
    const teamSum = computeAgentSummary('ALL');
    const flaggedCount = audits.filter((a) => a.flaggedForCoaching).length;
    const avgIrr = calibrations.length
      ? Math.round(calibrations.reduce((acc, c) => acc + computeIrr(c.leadScores, c.peerScores).irrPct, 0) / calibrations.length)
      : 100;

    let activeCase = cases.find((c) => c.id === ui.selectedCaseId) || cases[0];
    if (activeCase) {
      ui.selectedCaseId = activeCase.id;
      loadDraftForCase(activeCase);
    }

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('lead:qa_grade'));

    activeContainer.innerHTML = `
      <div class="qag-wrap">
        <!-- HEADER -->
        <section class="qag-header">
          <div>
            <h2>
              🎓 6-Dimension Ticket QA Grader &amp; Calibration Lab
              <span class="qag-badge qag-b-info">HUB 6 • 3/7 LIVE</span>
              <span class="qag-badge ${teamSum.avgPct >= TARGET_BENCHMARK ? 'qag-b-ok' : 'qag-b-warn'}">
                TEAM AVG ${teamSum.avgPct}% (TARGET ${TARGET_BENCHMARK}%)
              </span>
            </h2>
            <p>Audit Salesforce cases across 6 weighted ITIL &amp; empathy dimensions, run AI pre-grading, calibrate inter-rater scoring, and feed Part 38 1-on-1 coaching.</p>
          </div>
          <div class="qag-toolbar">
            <button type="button" class="btn-secondary" id="qagExportCsvBtn">⬇ QA Ledger .csv</button>
            <button type="button" class="btn-primary" id="qagAiTeamBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing QA...' : '🤖 AI Team QA &amp; Coaching Brief'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="qag-stats">
          <div class="qag-stat">
            <div class="qag-stat-lbl">Team Mean QA Score</div>
            <div class="qag-stat-val" style="color:${teamSum.avgPct >= TARGET_BENCHMARK ? 'var(--status-ok)' : 'var(--status-warn)'};">${teamSum.avgPct}%</div>
            <div class="qag-stat-sub">${audits.length} case(s) audited • Target ${TARGET_BENCHMARK}%</div>
          </div>
          <div class="qag-stat">
            <div class="qag-stat-lbl">QA Pass Rate (≥ ${PASS_THRESHOLD}%)</div>
            <div class="qag-stat-val" style="color:${teamSum.passRate >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${teamSum.passRate}%</div>
            <div class="qag-stat-sub">Zero security auto-fails recorded</div>
          </div>
          <div class="qag-stat">
            <div class="qag-stat-lbl">Calibration Agreement (IRR)</div>
            <div class="qag-stat-val" style="color:var(--accent-primary);">${avgIrr}%</div>
            <div class="qag-stat-sub">${calibrations.length} peer calibration session(s)</div>
          </div>
          <div class="qag-stat">
            <div class="qag-stat-lbl">Part 38 Coaching Flags</div>
            <div class="qag-stat-val" style="color:${flaggedCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${flaggedCount}</div>
            <div class="qag-stat-sub">Queued for 1-on-1 skill follow-up</div>
          </div>
        </section>

        <!-- AI QA BRIEF -->
        ${ui.aiBrief ? `
          <section class="qag-card">
            <div class="qag-card-head">
              <span>🤖 AI Ticket Quality &amp; Coaching Insight <span class="qag-badge qag-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="qag-mini-btn" id="qagCopyAiBtn">📋 Copy</button>
                <button type="button" class="qag-mini-btn" id="qagCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="qag-card-body">
              <div class="qag-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="qag-tabs">
          <button type="button" class="qag-tab ${ui.tab === 'grader' ? 'active' : ''}" data-qag-tab="grader">📝 QA Audit Workbench</button>
          <button type="button" class="qag-tab ${ui.tab === 'scorecard' ? 'active' : ''}" data-qag-tab="scorecard">🕸️ Team Radar &amp; Scorecard</button>
          <button type="button" class="qag-tab ${ui.tab === 'calibration' ? 'active' : ''}" data-qag-tab="calibration">⚖️ Calibration Lab (${calibrations.length})</button>
          <button type="button" class="qag-tab ${ui.tab === 'ledger' ? 'active' : ''}" data-qag-tab="ledger">📜 Audit Ledger (${audits.length})</button>
        </div>

        ${ui.tab === 'grader' ? renderGraderTab(cases, activeCase, team, isReadOnly) : ''}
        ${ui.tab === 'scorecard' ? renderScorecardTab(team, teamSum) : ''}
        ${ui.tab === 'calibration' ? renderCalibrationTab(cases, team, isReadOnly) : ''}
        ${ui.tab === 'ledger' ? renderLedgerTab(team) : ''}
      </div>
    `;

    wireEvents(ctx, cases, activeCase, team, teamSum, user, isReadOnly);
  }

  function renderGraderTab(cases, activeCase, team, isReadOnly) {
    const filteredCases = cases.filter((c) => ui.agentFilter === 'all' || (c.owner || '').toLowerCase() === ui.agentFilter.toLowerCase());
    const liveScore = computeWeightedScore(ui.draftScores, ui.draftAutoFail);
    const preScan = activeCase ? heuristicPreScanCase(activeCase) : null;

    return `
      <div class="qag-workbench">
        <!-- LEFT: CASE AUDIT QUEUE -->
        <aside class="qag-card">
          <div class="qag-card-head">
            <span>🎫 Cases to Audit (${filteredCases.length})</span>
            <button type="button" class="qag-mini-btn" id="qagResetBtn" title="Restore demo audits">↺</button>
          </div>
          <div class="qag-card-body" style="gap:10px;">
            <select id="qagAgentFilterSel" class="qag-select" style="padding:7px 10px;font-size:12px;">
              <option value="all">All Specialists</option>
              ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.agentFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:640px;overflow-y:auto;">
              ${filteredCases.map((c) => {
                const hit = audits.find((a) => a.caseId === c.id || a.caseNumber === c.caseNumber);
                const sc = hit ? computeWeightedScore(hit.scores, hit.autoFail) : null;
                const rowCls = hit ? (sc.pct < PASS_THRESHOLD ? 'failed' : 'audited') : '';
                return `
                  <div class="qag-case-item ${rowCls} ${activeCase && c.id === activeCase.id ? 'active' : ''}" data-pick-case="${escapeHtml(c.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
                      <strong style="font-family:var(--font-mono);font-size:12px;">#${escapeHtml(c.caseNumber || c.id)} • ${escapeHtml(c.priority)}</strong>
                      ${sc
                        ? `<span class="qag-badge ${sc.badge}" style="font-size:10px;padding:2px 7px;">${sc.pct}%</span>`
                        : `<span class="qag-badge qag-b-warn" style="font-size:10px;padding:2px 7px;">NEEDS QA</span>`}
                    </div>
                    <strong style="font-size:12.5px;line-height:1.35;">${escapeHtml(c.subject)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;">
                      <span>${escapeHtml(c.accountName || 'Account')}</span>
                      <span>👤 ${escapeHtml(c.owner || 'Unassigned')}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </aside>

        <!-- RIGHT: 6-DIMENSION RUBRIC GRADER -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeCase ? `
            <section class="qag-card">
              <div class="qag-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>Case #${escapeHtml(activeCase.caseNumber || activeCase.id)} — 👤 ${escapeHtml(activeCase.owner || 'Unassigned')}</span>
                  <span class="qag-badge qag-b-muted">${escapeHtml(activeCase.priority)} • ${escapeHtml(activeCase.cmdbCi || 'svc-core')}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="qag-mini-btn" id="qagOpenStudioBtn">🔎 Open Case Studio</button>
                  <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="qagAiGradeCaseBtn" ${ui.aiBusy ? 'disabled' : ''}>
                    ${ui.aiBusy ? '⏳ Grading...' : '🤖 AI Auto-Grade Case'}
                  </button>
                </div>
              </div>
              <div class="qag-card-body">
                <!-- Case Preview + Live Weighted Score -->
                <div class="qag-score-hero">
                  <div style="flex:1;min-width:240px;">
                    <strong style="font-size:15.5px;display:block;margin-bottom:4px;">${escapeHtml(activeCase.subject)}</strong>
                    <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">
                      <strong>${escapeHtml(activeCase.accountName || 'Enterprise Account')}</strong> — ${escapeHtml((activeCase.description || '').slice(0, 175))}
                    </div>
                    <div style="font-size:11.5px;margin-top:6px;color:${preScan?.autoFail ? 'var(--status-crit)' : 'var(--status-ok)'};">
                      🛡️ ${escapeHtml(preScan?.piiWarning || '')}
                    </div>
                  </div>
                  <div style="text-align:right;">
                    <div class="qag-score-num" style="color:${liveScore.pct >= 92 ? 'var(--status-ok)' : liveScore.pct >= PASS_THRESHOLD ? 'var(--accent-primary)' : 'var(--status-crit)'};">${liveScore.pct}%</div>
                    <span class="qag-badge ${liveScore.badge}" style="margin-top:4px;">${escapeHtml(liveScore.verdict)}</span>
                  </div>
                </div>

                <!-- 6 Dimension Rows -->
                <div style="display:flex;flex-direction:column;gap:9px;">
                  ${DIMENSIONS.map((d) => {
                    const cur = Number(ui.draftScores[d.key] || 3);
                    return `
                      <div class="qag-dim-row">
                        <div style="flex:1;min-width:230px;">
                          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                            <strong style="font-size:13px;">${escapeHtml(d.label)}</strong>
                            <span class="qag-badge qag-b-muted" style="font-size:10px;padding:1px 6px;">Weight ${d.weight}%</span>
                          </div>
                          <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${escapeHtml(d.desc)}</div>
                        </div>
                        <div class="qag-score-pills">
                          ${[1, 2, 3, 4, 5].map((n) => `
                            <button type="button" class="qag-score-btn ${cur === n ? `picked ${n <= 2 ? 'low' : n === 3 ? 'mid' : ''}` : ''}"
                              data-dim-key="${d.key}" data-dim-val="${n}" ${isReadOnly ? 'disabled' : ''}>${n}</button>
                          `).join('')}
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>

                <!-- Security Auto-Fail + Coaching Flag -->
                <div style="display:flex;flex-wrap:wrap;gap:16px;padding:10px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <label class="checkbox-inline" style="font-size:12.5px;color:${ui.draftAutoFail ? 'var(--status-crit)' : 'var(--text-primary)'};">
                    <input type="checkbox" id="qagAutoFailChk" ${ui.draftAutoFail ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                    <span>🚨 Security / PII Leak Auto-Fail (Overrides score to 0%)</span>
                  </label>
                  <label class="checkbox-inline" style="font-size:12.5px;">
                    <input type="checkbox" id="qagFlagCoachChk" ${ui.draftFlagCoach ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                    <span>🎯 Queue Coaching Item for Part 38 1-on-1</span>
                  </label>
                </div>

                <!-- Strengths & Coaching Notes -->
                <div class="qag-split">
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--status-ok);margin-bottom:4px;">✅ Strengths &amp; Commendations</label>
                    <textarea id="qagStrArea" class="qag-textarea" placeholder="What the specialist executed well..." ${isReadOnly ? 'readonly' : ''}>${escapeHtml(ui.draftStrengths)}</textarea>
                  </div>
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--status-warn);margin-bottom:4px;">🎯 Actionable Coaching Feedback</label>
                    <textarea id="qagCoachArea" class="qag-textarea" placeholder="Specific habit, phrasing, or ITIL step to improve next ticket..." ${isReadOnly ? 'readonly' : ''}>${escapeHtml(ui.draftCoaching)}</textarea>
                  </div>
                </div>

                <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid var(--border-subtle);">
                  <button type="button" class="btn-secondary" id="qagPreScanBtn" ${isReadOnly ? 'disabled' : ''}>⚡ Run Heuristic Pre-Scan</button>
                  <button type="button" class="btn-primary" id="qagSaveAuditBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save QA Audit to Vault</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderScorecardTab(team, teamSum) {
    const selectedSum = computeAgentSummary(ui.radarAgent);
    const agentRows = team.map((name) => ({ name, sum: computeAgentSummary(name) })).sort((a, b) => b.sum.avgPct - a.sum.avgPct);

    return `
      <div class="qag-split">
        <!-- LEFT: 6-AXIS SVG RADAR CHART -->
        <section class="qag-card">
          <div class="qag-card-head">
            <span>🕸️ 6-Dimension Quality Radar</span>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['ALL', ...team].map((ag) => `
                <button type="button" class="qag-mini-btn" style="padding:4px 9px;font-size:11.5px;${ui.radarAgent === ag ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-radar-ag="${escapeHtml(ag)}">
                  ${ag === 'ALL' ? 'Team Avg' : ag}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="qag-card-body">
            <div class="qag-radar-box">
              ${buildRadarSvg(selectedSum.dimAvgs, teamSum.dimAvgs)}
              <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);margin-top:4px;">
                <span style="color:#0ea5e9;">■ Selected (${escapeHtml(ui.radarAgent === 'ALL' ? 'Team' : ui.radarAgent)}: ${selectedSum.avgPct}%)</span> &nbsp;
                <span style="color:#10b981;">┄ Team Baseline (${teamSum.avgPct}%)</span>
              </div>
            </div>
          </div>
        </section>

        <!-- RIGHT: SPECIALIST LEADERBOARD & GROWTH AREAS -->
        <section class="qag-card">
          <div class="qag-card-head">
            <span>🏆 Specialist Quality Leaderboard</span>
            <span class="qag-badge qag-b-info">Target ≥ ${TARGET_BENCHMARK}%</span>
          </div>
          <div class="qag-card-body">
            ${agentRows.map(({ name, sum }) => {
              const col = sum.avgPct >= TARGET_BENCHMARK ? 'var(--status-ok)' : sum.avgPct >= PASS_THRESHOLD ? 'var(--accent-primary)' : 'var(--status-warn)';
              return `
                <div class="qag-bar-row">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong>👤 ${escapeHtml(name)} <span style="font-size:11.5px;color:var(--text-muted);font-weight:500;">(${sum.count} audit${sum.count === 1 ? '' : 's'})</span></strong>
                    <span class="qag-badge ${sum.avgPct >= TARGET_BENCHMARK ? 'qag-b-ok' : 'qag-b-warn'}">${sum.avgPct}% avg • ${sum.passRate}% pass</span>
                  </div>
                  <div class="qag-bar-track"><div class="qag-bar-fill" style="width:${sum.avgPct}%;background:${col};"></div></div>
                  ${sum.count ? `
                    <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:11.5px;color:var(--text-secondary);">
                      <span>🌟 Top: <strong>${escapeHtml(sum.topDim?.short)} (${sum.dimAvgs[sum.topDim?.key]}/5)</strong></span>
                      <span>🎯 Coach: <strong>${escapeHtml(sum.lowDim?.short)} (${sum.dimAvgs[sum.lowDim?.key]}/5)</strong></span>
                    </div>
                  ` : `<div style="font-size:11.5px;color:var(--text-muted);">No audits logged yet.</div>`}
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderCalibrationTab(cases, team, isReadOnly) {
    const liveIrr = computeIrr(ui.calLeadScores, ui.calPeerScores);
    return `
      <div class="qag-split">
        <!-- LEFT: INTERACTIVE CALIBRATION WORKSHEET -->
        <section class="qag-card">
          <div class="qag-card-head">
            <span>⚖️ Live Team Calibration Worksheet</span>
            <span class="qag-badge ${liveIrr.irrPct >= 83 ? 'qag-b-ok' : 'qag-b-warn'}">IRR ${liveIrr.irrPct}% (Δ ${liveIrr.avgGap})</span>
          </div>
          <div class="qag-card-body">
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <select id="qagCalCaseSel" class="qag-select" style="flex:2;min-width:190px;">
                ${cases.map((c) => `<option value="${escapeHtml(c.caseNumber || c.id)}" ${ui.calCaseNum === (c.caseNumber || c.id) ? 'selected' : ''}>#${escapeHtml(c.caseNumber || c.id)} — ${escapeHtml(c.subject.slice(0, 38))}</option>`).join('')}
              </select>
              <select id="qagCalPeerSel" class="qag-select" style="flex:1;min-width:130px;">
                ${team.filter((t) => t !== 'Dayanidhi').map((t) => `<option value="${escapeHtml(t)}" ${ui.calPeerName === t ? 'selected' : ''}>Peer: ${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>

            <div class="qag-table-wrap">
              <table class="qag-table">
                <thead>
                  <tr><th>Dimension</th><th>Lead (Dayanidhi)</th><th>Peer (${escapeHtml(ui.calPeerName)})</th><th>Variance</th></tr>
                </thead>
                <tbody>
                  ${DIMENSIONS.map((d) => {
                    const lv = Number(ui.calLeadScores[d.key] || 4);
                    const pv = Number(ui.calPeerScores[d.key] || 4);
                    const gap = Math.abs(lv - pv);
                    return `
                      <tr>
                        <td><strong>${escapeHtml(d.short)}</strong></td>
                        <td>
                          <select class="qag-select" style="width:68px;padding:4px 8px;" data-cal-side="lead" data-cal-dim="${d.key}" ${isReadOnly ? 'disabled' : ''}>
                            ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${lv === n ? 'selected' : ''}>${n}</option>`).join('')}
                          </select>
                        </td>
                        <td>
                          <select class="qag-select" style="width:68px;padding:4px 8px;" data-cal-side="peer" data-cal-dim="${d.key}" ${isReadOnly ? 'disabled' : ''}>
                            ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${pv === n ? 'selected' : ''}>${n}</option>`).join('')}
                          </select>
                        </td>
                        <td><span class="qag-badge ${gap === 0 ? 'qag-b-ok' : gap === 1 ? 'qag-b-info' : 'qag-b-crit'}">${gap === 0 ? 'EXACT' : `±${gap} pt`}</span></td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>

            <input type="text" id="qagCalNoteInp" class="qag-input" value="${escapeHtml(ui.calNote)}" placeholder="Calibration consensus takeaway (e.g. Agree Empathy=4 when ETA is explicit)..." ${isReadOnly ? 'readonly' : ''} />
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="qagSaveCalBtn" ${isReadOnly ? 'disabled' : ''}>💾 Lock Calibration Session</button>
            </div>
          </div>
        </section>

        <!-- RIGHT: PAST CALIBRATIONS -->
        <section class="qag-card">
          <div class="qag-card-head">
            <span>📜 Recorded Calibration Sessions (${calibrations.length})</span>
            <span class="qag-badge qag-b-info">Target IRR ≥ 85%</span>
          </div>
          <div class="qag-card-body">
            ${calibrations.map((c) => {
              const r = computeIrr(c.leadScores, c.peerScores);
              return `
                <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:5px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong>${escapeHtml(c.id)} • Case #${escapeHtml(c.caseNumber)}</strong>
                    <span class="qag-badge ${r.irrPct >= 85 ? 'qag-b-ok' : 'qag-b-warn'}">IRR ${r.irrPct}% (Δ ${r.avgGap})</span>
                  </div>
                  <div style="font-size:12.5px;font-weight:700;">${escapeHtml(c.title)}</div>
                  <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(c.consensusNote)}</div>
                  <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(c.leadName)} vs. ${escapeHtml(c.peerName)} • ${new Date(c.calibratedAt).toLocaleDateString()}</div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderLedgerTab(team) {
    const q = ui.ledgerSearch.trim().toLowerCase();
    const list = audits.filter((a) => {
      const sc = computeWeightedScore(a.scores, a.autoFail);
      if (ui.verdictFilter === 'COACH' && !a.flaggedForCoaching && sc.pct >= PASS_THRESHOLD) return false;
      if (ui.verdictFilter === 'PASS' && sc.pct < PASS_THRESHOLD) return false;
      if (!q) return true;
      return `${a.id} ${a.caseNumber} ${a.agent} ${a.accountName} ${a.subject} ${a.coachingNote}`.toLowerCase().includes(q);
    });

    return `
      <section class="qag-card">
        <div class="qag-card-head">
          <span>📜 Completed Ticket QA Audit Ledger (${list.length})</span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <input type="search" id="qagLedSearch" class="qag-input" style="width:auto;min-width:200px;padding:6px 10px;font-size:12px;" value="${escapeHtml(ui.ledgerSearch)}" placeholder="Search case, agent, note..." />
            <select id="qagLedVerdictSel" class="qag-select" style="width:auto;padding:6px 10px;font-size:12px;">
              <option value="all" ${ui.verdictFilter === 'all' ? 'selected' : ''}>All Verdicts</option>
              <option value="COACH" ${ui.verdictFilter === 'COACH' ? 'selected' : ''}>Coaching Flagged / Below Pass</option>
              <option value="PASS" ${ui.verdictFilter === 'PASS' ? 'selected' : ''}>Passed (≥ ${PASS_THRESHOLD}%)</option>
            </select>
          </div>
        </div>
        <div class="qag-card-body">
          <div class="qag-table-wrap">
            <table class="qag-table">
              <thead>
                <tr><th>Audit / Case</th><th>Specialist</th><th>Score &amp; Verdict</th><th>6-Dim Vector</th><th>Coaching Feedback</th><th style="text-align:right;">Open</th></tr>
              </thead>
              <tbody>
                ${list.map((a) => {
                  const sc = computeWeightedScore(a.scores, a.autoFail);
                  return `
                    <tr>
                      <td style="white-space:nowrap;">
                        <strong style="font-family:var(--font-mono);">${escapeHtml(a.id)}</strong><br/>
                        <span style="font-size:11px;color:var(--text-muted);">#${escapeHtml(a.caseNumber)} • ${escapeHtml(a.priority)}</span>
                      </td>
                      <td style="white-space:nowrap;">
                        <strong>${escapeHtml(a.agent)}</strong><br/>
                        <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(a.accountName)}</span>
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="qag-badge ${sc.badge}">${sc.pct}% • ${escapeHtml(sc.verdict)}</span>
                        ${a.flaggedForCoaching ? '<div style="margin-top:3px;"><span class="qag-badge qag-b-ai" style="font-size:9.5px;padding:1px 6px;">🎯 PART 38 FLAG</span></div>' : ''}
                      </td>
                      <td style="font-family:var(--font-mono);font-size:11px;white-space:nowrap;">
                        T:${a.scores.tech} E:${a.scores.empathy} I:${a.scores.itil} S:${a.scores.sla} P:${a.scores.prevention} Sec:${a.scores.security}
                      </td>
                      <td style="font-size:12px;color:var(--text-secondary);max-width:260px;">${escapeHtml(a.coachingNote || a.strengths)}</td>
                      <td style="text-align:right;">
                        <button type="button" class="qag-mini-btn" style="padding:4px 8px;font-size:11px;" data-reopen-audit="${escapeHtml(a.caseId)}">✏️</button>
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">No QA audits match filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, cases, activeCase, team, teamSum, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-qag-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.qagTab; renderUI(ctx); });
    });

    // Header Actions
    q('qagExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Audit ID,Case #,Priority,Account,Specialist,Weighted %,Verdict,Tech,Empathy,ITIL,SLA,Prevention,Security,Coaching Flag,Coaching Note,Audited At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = audits.map((a) => {
        const sc = computeWeightedScore(a.scores, a.autoFail);
        return [a.id, a.caseNumber, a.priority, a.accountName, a.agent, sc.pct, sc.verdict, a.scores.tech, a.scores.empathy, a.scores.itil, a.scores.sla, a.scores.prevention, a.scores.security, a.flaggedForCoaching ? 'YES' : 'NO', a.coachingNote, a.auditedAt].map(esc).join(',');
      }).join('\n');
      downloadFile(head + rows, `ops360-qa-scorecard-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${audits.length} QA audit record(s) to CSV.`);
    });

    q('qagAiTeamBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const lines = team.map((n) => {
          const s = computeAgentSummary(n);
          return `${n}: ${s.avgPct}% avg (${s.count} audits) | Top=${s.topDim?.short || '-'} | Lowest=${s.lowDim?.short || '-'}`;
        }).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Support Quality Director briefing Team Lead Dayanidhi on 6-Dimension Ticket QA performance:\n\nTEAM SUMMARY (Mean ${teamSum.avgPct}%, Pass ${teamSum.passRate}%):\n${lines}\n\nProvide: (1) One High-Impact Coaching Micro-Habit for Misba and Bhavana, (2) Team Calibration Focus for next week, and (3) How to lift SLA Pacing & Proactive KEDB Deflection above 92%.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('qagCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI QA Brief.');
    });
    q('qagCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Grader Tab Controls
    q('qagAgentFilterSel')?.addEventListener('change', (e) => { ui.agentFilter = e.target.value; renderUI(ctx); });
    q('qagResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Restore Default QA Audits'))) return;
      audits = buildSeedAudits();
      calibrations = buildSeedCalibrations();
      ui.draftCaseLoadedFor = '';
      await persist();
      ctx.toast('Restored default QA audits & calibration sessions.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-case]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.selectedCaseId = el.dataset.pickCase;
        ui.draftCaseLoadedFor = '';
        renderUI(ctx);
      });
    });

    q('qagOpenStudioBtn')?.addEventListener('click', () => {
      if (!activeCase) return;
      localStorage.setItem('ops360_active_case_id', activeCase.id);
      window.OpsBus?.emit('ticket:select_for_studio', { id: activeCase.id });
      window.OpsModules?.open('itil-ticket-studio');
    });

    activeContainer.querySelectorAll('[data-dim-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isReadOnly) return;
        ui.draftScores[btn.dataset.dimKey] = Number(btn.dataset.dimVal);
        renderUI(ctx);
      });
    });

    q('qagAutoFailChk')?.addEventListener('change', (e) => {
      if (isReadOnly) { e.target.checked = ui.draftAutoFail; return; }
      ui.draftAutoFail = e.target.checked;
      renderUI(ctx);
    });
    q('qagFlagCoachChk')?.addEventListener('change', (e) => { ui.draftFlagCoach = e.target.checked; });
    q('qagStrArea')?.addEventListener('input', (e) => { ui.draftStrengths = e.target.value; });
    q('qagCoachArea')?.addEventListener('input', (e) => { ui.draftCoaching = e.target.value; });

    q('qagPreScanBtn')?.addEventListener('click', () => {
      if (!activeCase || isReadOnly) return;
      const scan = heuristicPreScanCase(activeCase);
      ui.draftScores = { ...scan.scores };
      ui.draftAutoFail = scan.autoFail;
      ctx.toast('Applied heuristic pre-scan scores based on case CMDB/KEDB/PII signals.');
      renderUI(ctx);
    });

    q('qagAiGradeCaseBtn')?.addEventListener('click', async () => {
      if (!activeCase) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const feedStr = (activeCase.feed || []).slice(-3).map((f) => `[${f.type}] ${f.body}`).join('\n') || 'No public replies yet.';
        ui.aiBrief = await window.OpsAI.ask({
          task: 'tone_rewrite',
          prompt: `Grade Salesforce Case #${activeCase.caseNumber || activeCase.id} (${activeCase.priority} — ${activeCase.accountName}, owner: ${activeCase.owner}) on our 6-Dimension Support QA Rubric (1–5 scale):\nSubject: ${activeCase.subject}\nDescription: ${activeCase.description}\nRecent Feed:\n${feedStr}\n\nProvide suggested 1–5 scores for: Technical, Empathy/Clarity, ITIL/CMDB, SLA Pacing, Proactive Prevention, and Security/PII — plus 1 strength and 1 concrete coaching tip.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('qagSaveAuditBtn')?.addEventListener('click', async () => {
      if (!activeCase || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Save Ticket QA Audit'))) return;
      const existingIdx = audits.findIndex((a) => a.caseId === activeCase.id || a.caseNumber === activeCase.caseNumber);
      const record = {
        id: existingIdx >= 0 ? audits[existingIdx].id : 'QA-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
        caseId: activeCase.id,
        caseNumber: activeCase.caseNumber || activeCase.id,
        accountName: activeCase.accountName || 'Enterprise Account',
        subject: activeCase.subject,
        priority: activeCase.priority || 'P2',
        agent: activeCase.owner || 'Unassigned',
        reviewer: user.name,
        scores: { ...ui.draftScores },
        autoFail: ui.draftAutoFail,
        strengths: (q('qagStrArea')?.value || '').trim(),
        coachingNote: (q('qagCoachArea')?.value || '').trim(),
        flaggedForCoaching: Boolean(q('qagFlagCoachChk')?.checked),
        auditedAt: new Date().toISOString()
      };
      if (existingIdx >= 0) audits[existingIdx] = record;
      else audits.unshift(record);

      await persist();
      if (record.flaggedForCoaching) {
        await pushToCoachingBridge(record, user);
      } else {
        await removeFromCoachingBridge(record.id);
      }
      const sc = computeWeightedScore(record.scores, record.autoFail);
      window.OpsGuard?.log('qa:audit_saved', `${user.name} graded Case #${record.caseNumber} (${record.agent}) -> ${sc.pct}% (${sc.verdict}).`, sc.pct < PASS_THRESHOLD ? 'warn' : 'info');
      ctx.toast(`💾 Saved QA Audit ${record.id} (${sc.pct}% — ${sc.verdict})${record.flaggedForCoaching ? ' + queued for Part 38 Coaching!' : '!'}`);
      renderUI(ctx);
    });

    // Scorecard Radar Switcher
    activeContainer.querySelectorAll('[data-radar-ag]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.radarAgent = btn.dataset.radarAg; renderUI(ctx); });
    });

    // Calibration Tab
    q('qagCalCaseSel')?.addEventListener('change', (e) => { ui.calCaseNum = e.target.value; });
    q('qagCalPeerSel')?.addEventListener('change', (e) => { ui.calPeerName = e.target.value; renderUI(ctx); });
    activeContainer.querySelectorAll('[data-cal-side]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        if (isReadOnly) { renderUI(ctx); return; }
        const val = Number(e.target.value || 4);
        if (sel.dataset.calSide === 'lead') ui.calLeadScores[sel.dataset.calDim] = val;
        else ui.calPeerScores[sel.dataset.calDim] = val;
        renderUI(ctx);
      });
    });
    q('qagCalNoteInp')?.addEventListener('input', (e) => { ui.calNote = e.target.value; });
    q('qagSaveCalBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Lock QA Calibration Session'))) return;
      const note = (q('qagCalNoteInp')?.value || '').trim() || 'Team aligned on 6-dimension rubric thresholds.';
      const matched = cases.find((c) => (c.caseNumber || c.id) === ui.calCaseNum);
      const irr = computeIrr(ui.calLeadScores, ui.calPeerScores);
      calibrations.unshift({
        id: 'CAL-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
        caseNumber: ui.calCaseNum,
        title: matched ? `${matched.accountName} — ${matched.subject}` : `Case #${ui.calCaseNum}`,
        leadName: 'Dayanidhi',
        peerName: ui.calPeerName,
        leadScores: { ...ui.calLeadScores },
        peerScores: { ...ui.calPeerScores },
        consensusNote: note,
        calibratedAt: new Date().toISOString()
      });
      ui.calNote = '';
      await persist();
      window.OpsGuard?.log('qa:calibration_logged', `Recorded calibration session on Case #${ui.calCaseNum} (IRR ${irr.irrPct}%).`, 'info');
      ctx.toast(`⚖️ Logged Calibration Session (IRR ${irr.irrPct}%)!`);
      renderUI(ctx);
    });

    // Ledger Tab
    q('qagLedSearch')?.addEventListener('input', (e) => {
      ui.ledgerSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#qagLedSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('qagLedVerdictSel')?.addEventListener('change', (e) => { ui.verdictFilter = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-reopen-audit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.selectedCaseId = btn.dataset.reopenAudit;
        ui.draftCaseLoadedFor = '';
        ui.tab = 'grader';
        renderUI(ctx);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 36 MANIFEST ID)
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