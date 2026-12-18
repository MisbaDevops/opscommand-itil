/* ==========================================================================
   PART 38: OpsCommand 360 — 1-on-1 Coaching & Skill Matrix (Hub 6: 5/7)
   File: js/lead-coaching-1on1.js
   Exposes: window.OpsCoaching (1-on-1 Workspace, Skill Matrix, OKRs & Bridge)
   Registers: OpsModules.register('lead-coaching-1on1', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '38')?.id) ||
    'lead-coaching-1on1';
  const VAULT_NS = 'lead_coaching_1on1';

  const SKILL_DOMAINS = [
    { id: 'sfdc',    label: 'Salesforce Service Cloud & SLAs',     category: 'ITSM' },
    { id: 'dd_apm',  label: 'Datadog APM, Logs & Flamegraphs',     category: 'SRE' },
    { id: 'sso',     label: 'Okta SAML 2.0, SCIM & IAM Auth',      category: 'Security' },
    { id: 'k8s',     label: 'Kubernetes, AWS EC2 & FinOps',        category: 'Infra' },
    { id: 'db',      label: 'PostgreSQL, RDS & HikariCP Tuning',   category: 'Infra' },
    { id: 'mim',     label: 'Major Incident Command (ICS / PIR)',  category: 'ITSM' },
    { id: 'cab',     label: 'Change Enablement, CAB & Drift',      category: 'Governance' },
    { id: 'cve',     label: 'CVE Triage, CVSS & SBOM Security',    category: 'Security' },
    { id: 'comms',   label: 'Executive De-Escalation & Clarity',   category: 'Soft Skills' },
    { id: 'auto',    label: 'AI Workflows, SQL & Payload Diff',    category: 'Automation' }
  ];

  const LEVEL_META = {
    1: { code: 'L1', label: 'Novice',       cls: 'cch-lv-1' },
    2: { code: 'L2', label: 'Practitioner', cls: 'cch-lv-2' },
    3: { code: 'L3', label: 'Proficient',   cls: 'cch-lv-3' },
    4: { code: 'L4', label: 'SME / Mentor', cls: 'cch-lv-4' }
  };

  /* ------------------------------------------------------------------------
     1. SEEDED SKILL MATRIX, 1-ON-1 WORKSPACES, OKR GOALS & HISTORY
     ------------------------------------------------------------------------ */
  function buildSeedSkills() {
    return {
      Dayanidhi: { sfdc: 4, dd_apm: 3, sso: 3, k8s: 3, db: 4, mim: 4, cab: 4, cve: 3, comms: 4, auto: 3 },
      Misba:     { sfdc: 4, dd_apm: 4, sso: 2, k8s: 4, db: 3, mim: 3, cab: 3, cve: 3, comms: 3, auto: 4 },
      Bhavana:   { sfdc: 4, dd_apm: 2, sso: 4, k8s: 2, db: 2, mim: 3, cab: 3, cve: 4, comms: 4, auto: 3 }
    };
  }

  function buildSeedDrafts() {
    return {
      Misba: {
        nextDate: '2026-12-16',
        cadence: 'Bi-Weekly (30 min)',
        wins: 'Outstanding Datadog APM trace correlation on #00491822 and clean Stripe proration turnaround (#00491811). Built modular automation helpers saving ~4h/wk.',
        blockers: 'Heavy P1/P2 context switching when covering both EU Overlap and L3 Engineering Bridge; needs protected focus block for PgBouncer CAPA-102.',
        careerFocus: 'Shadowing MIM Incident Commander role on next P1 + deepening executive empathy openings on enterprise technical replies.',
        privateNotes: 'High trajectory toward Senior Technical Product Specialist / Staff SRE Support. Pair with Bhavana for Okta SAML cross-training.',
        actions: [
          { id: 'CA-101', text: 'Lead empathy-first opening paragraph on next 5 enterprise technical updates (from QA-503)', due: '2026-12-18', done: false },
          { id: 'CA-102', text: 'Shadow Bhavana on 2 Okta SAML / SCIM troubleshooting calls to remove Bus-Factor=1', due: '2026-12-22', done: false },
          { id: 'CA-103', text: 'Complete CAPA-102 HA PgBouncer cutover runbook review with Dayanidhi', due: '2026-12-15', done: true }
        ]
      },
      Bhavana: {
        nextDate: '2026-12-17',
        cadence: 'Bi-Weekly (30 min)',
        wins: 'Zero-defect SAML NameID root-cause isolation for Kinetix Health (#00491825) and authored high-deflection KEDB KE-0043 + MedCore cert rotation CHG-3005.',
        blockers: 'Deep local repros on legacy Java 8 lab devices pulled attention away from interim SLA holding updates (#00491795).',
        careerFocus: 'Leveling up Datadog APM flamegraphs and Kubernetes OOMKilled pod diagnostics from L2 to L3.',
        privateNotes: 'Natural customer comms leader and IAM/CVE anchor. Ensure Saturday Dec 19 PTO has full handover coverage.',
        actions: [
          { id: 'CA-201', text: 'Send 15-min holding update before starting >10m lab reproductions (from QA-505)', due: '2026-12-18', done: false },
          { id: 'CA-202', text: 'Pair with Misba on 1 Datadog APM flamegraph + K8s OOMKilled drill', due: '2026-12-21', done: false }
        ]
      },
      Dayanidhi: {
        nextDate: '2026-12-18',
        cadence: 'Monthly Skip-Level / Self-Review',
        wins: 'Led P0 MIM-2026-01 mitigation with zero data loss, drove 6-Dimension QA calibration above 90% IRR, and stood up OpsCommand 360 governance hubs.',
        blockers: 'High personal WIP during simultaneous CAB Chair + Primary On-Call shifts; delegate more Standard RFCs and L2 triage.',
        careerFocus: 'Scaling team cross-training so zero Tier-0 domains have Bus-Factor=1 and preparing Q4 Executive QBR deck (Part 40).',
        privateNotes: 'Delegate weekly QA calibration facilitation rotation to Misba and Bhavana starting January.',
        actions: [
          { id: 'CA-301', text: 'Delegate next P1 MIM Tech Lead & Comms Lead drills cleanly to Misba & Bhavana', due: '2026-12-20', done: false },
          { id: 'CA-302', text: 'Approve comp-off recovery window following Dec 13 Primary On-Call shift', due: '2026-12-16', done: true }
        ]
      }
    };
  }

  function buildSeedGoals() {
    return [
      { id: 'GL-01', member: 'Misba',     title: 'Achieve L3 Okta SAML/SCIM & Security Triage Cross-Certification', category: 'Cross-Training', targetDate: '2027-01-15', progress: 45, mentor: 'Bhavana',   status: 'In Progress' },
      { id: 'GL-02', member: 'Misba',     title: 'Lift Empathy & Executive Clarity QA Dimension to ≥ 4.6 / 5.0',     category: 'Communication',  targetDate: '2026-12-31', progress: 70, mentor: 'Dayanidhi', status: 'In Progress' },
      { id: 'GL-03', member: 'Bhavana',   title: 'Reach L3 Proficiency in Datadog APM Flamegraphs & K8s OOM Triage', category: 'Technical SRE',  targetDate: '2027-01-20', progress: 40, mentor: 'Misba',     status: 'In Progress' },
      { id: 'GL-04', member: 'Bhavana',   title: 'Maintain 100% P1 Holding-Update SLA Compliance Across 20 Cases',    category: 'SLA Mastery',    targetDate: '2026-12-31', progress: 80, mentor: 'Dayanidhi', status: 'On Track' },
      { id: 'GL-05', member: 'Dayanidhi', title: 'Eliminate All Bus-Factor=1 Skill Silos Across Pod (≥2 L3+ each)',  category: 'Leadership',     targetDate: '2027-01-31', progress: 65, mentor: 'Self / VP', status: 'In Progress' }
    ];
  }

  function buildSeedHistory() {
    const now = Date.now();
    const day = 86400 * 1000;
    return [
      {
        id: 'SES-204',
        member: 'Misba',
        coach: 'Dayanidhi',
        date: new Date(now - 12 * day).toISOString(),
        qaAvgAtTime: 91,
        mood: 'Energized',
        summary: 'Reviewed Stripe billing idempotency win and AWS EC2 deployment workflow. Agreed on executive empathy framing and Okta SAML shadowing with Bhavana.',
        commitmentsDone: '2 / 3 completed'
      },
      {
        id: 'SES-203',
        member: 'Bhavana',
        coach: 'Dayanidhi',
        date: new Date(now - 13 * day).toISOString(),
        qaAvgAtTime: 89,
        mood: 'Focused',
        summary: 'Recognized KEDB KE-0043 & CVE-2026-29410 triage speed. Set up Datadog APM flamegraph pairing sessions with Misba and early holding-update habit.',
        commitmentsDone: '3 / 3 completed'
      },
      {
        id: 'SES-202',
        member: 'Misba',
        coach: 'Dayanidhi',
        date: new Date(now - 26 * day).toISOString(),
        qaAvgAtTime: 88,
        mood: 'Steady',
        summary: 'Walked through Envoy 429 rate-limit telemetry runbooks and Service Catalog CAT-02 quota workflow.',
        commitmentsDone: '3 / 3 completed'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let skills = buildSeedSkills();
  let drafts = buildSeedDrafts();
  let goals = buildSeedGoals();
  let history = buildSeedHistory();
  let qaBridgeItems = [];

  const ui = {
    tab: 'workspace', // 'workspace' | 'matrix' | 'goals' | 'history'
    selectedMember: 'Misba',
    newActionText: '',
    newActionDue: '2026-12-20',
    sessionMood: 'Energized',
    // New Goal inline form
    newGoalMember: 'Misba',
    newGoalTitle: '',
    newGoalCat: 'Technical SRE',
    newGoalMentor: 'Dayanidhi',
    newGoalDate: '2027-01-31',
    // History filter
    histMember: 'all',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (cch- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('cch-styles')) return;
    const style = document.createElement('style');
    style.id = 'cch-styles';
    style.textContent = `
      .cch-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .cch-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .cch-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .cch-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .cch-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .cch-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .cch-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .cch-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .cch-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .cch-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .cch-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .cch-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .cch-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .cch-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .cch-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .cch-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .cch-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .cch-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .cch-workbench { display: grid; grid-template-columns: 310px minmax(0, 1fr); gap: 18px; align-items: start; }
      .cch-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      .cch-mem-card {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--accent-primary);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 160ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .cch-mem-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .cch-mem-card.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }

      /* Skill Matrix Table */
      .cch-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .cch-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .cch-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .cch-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }

      .cch-lv-btn {
        width: 100%; min-width: 104px; padding: 7px 9px; border-radius: 9px; border: 1px solid var(--border-subtle);
        font-family: var(--font-mono); font-size: 11.5px; font-weight: 800; cursor: pointer;
        transition: transform 140ms var(--ease-spring), filter 140ms ease;
      }
      .cch-lv-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.08); }
      .cch-lv-1 { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }
      .cch-lv-2 { background: rgba(245, 158, 11, 0.18); color: var(--status-warn); border-color: rgba(245, 158, 11, 0.35); }
      .cch-lv-3 { background: rgba(56, 189, 248, 0.18); color: var(--status-info); border-color: rgba(56, 189, 248, 0.40); }
      .cch-lv-4 { background: rgba(16, 185, 129, 0.22); color: var(--status-ok); border-color: rgba(16, 185, 129, 0.45); }

      .cch-act-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 10px 13px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px;
      }
      .cch-act-row.done { opacity: 0.68; }

      .cch-goal-card {
        padding: 15px 17px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 9px;
      }
      .cch-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .cch-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .cch-input, .cch-select, .cch-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .cch-textarea { min-height: 78px; resize: vertical; line-height: 1.5; }
      .cch-input:focus, .cch-select:focus, .cch-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .cch-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .cch-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .cch-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .cch-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .cch-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .cch-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .cch-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .cch-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .cch-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .cch-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .cch-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1020px) {
        .cch-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .cch-wrap { gap: 14px; }
        .cch-header { padding: 16px; }
        .cch-header h2 { font-size: 17px; }
        .cch-toolbar { width: 100%; }
        .cch-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .cch-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .cch-stat { padding: 13px 14px; }
        .cch-stat-val { font-size: 19px; }
        .cch-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .cch-tabs::-webkit-scrollbar { display: none; }
        .cch-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .cch-split { grid-template-columns: 1fr; }
        .cch-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. BUS-FACTOR ANALYZER, LIVE CROSS-HUB SIGNALS & PART 36 BRIDGE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function ensureDraftFor(member) {
    if (!drafts[member]) {
      drafts[member] = {
        nextDate: '2026-12-18',
        cadence: 'Bi-Weekly (30 min)',
        wins: '',
        blockers: '',
        careerFocus: '',
        privateNotes: '',
        actions: []
      };
    }
    if (!skills[member]) {
      skills[member] = Object.fromEntries(SKILL_DOMAINS.map((d) => [d.id, 2]));
    }
    return drafts[member];
  }

  function getLiveMemberSignals(member) {
    const qaSum = window.OpsQA?.getSummary?.(member) || null;
    const rosterCaps = window.OpsRoster?.getTeamCapacity?.() || [];
    const rStat = rosterCaps.find((x) => x.name.toLowerCase() === member.toLowerCase()) || null;
    const load = window.OpsBalancer?.getTeamLoad?.();
    const agLoad = load?.agents?.find((a) => a.name.toLowerCase() === member.toLowerCase()) || null;
    const mySkills = skills[member] || {};
    const vals = SKILL_DOMAINS.map((d) => Number(mySkills[d.id] || 2));
    const avgSkill = Number((vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length)).toFixed(2));
    const smeCount = vals.filter((v) => v >= 4).length;

    return {
      qaPct: qaSum && qaSum.count ? qaSum.avgPct : (member === 'Dayanidhi' ? 96 : member === 'Misba' ? 91 : 88),
      qaLowDim: qaSum?.lowDim?.short || (member === 'Misba' ? 'Empathy' : 'SLA Pacing'),
      fatigue: rStat?.fatigue ?? (member === 'Dayanidhi' ? 68 : 52),
      openCases: agLoad?.caseCount ?? rStat?.assignedCases ?? 2,
      avgSkill,
      smeCount
    };
  }

  function analyzeBusFactor(team) {
    const risks = [];
    const pairings = [];

    SKILL_DOMAINS.forEach((dom) => {
      const levels = team.map((m) => ({ name: m, lv: Number(skills[m]?.[dom.id] || 1) }));
      const proficient = levels.filter((x) => x.lv >= 3);
      const smes = levels.filter((x) => x.lv >= 4);
      const learners = levels.filter((x) => x.lv <= 2).sort((a, b) => a.lv - b.lv);

      const isRisk = proficient.length < 2;
      if (isRisk) {
        risks.push({
          domain: dom,
          busFactor: proficient.length,
          mentor: (smes[0] || proficient[0] || levels.sort((a, b) => b.lv - a.lv)[0])?.name || team[0],
          learners: learners.map((l) => l.name)
        });
      }
      if (smes.length >= 1 && learners.length >= 1) {
        pairings.push({
          domain: dom.label,
          category: dom.category,
          mentor: smes[0].name,
          mentee: learners[0].name,
          menteeLv: learners[0].lv,
          urgent: isRisk
        });
      }
    });

    const totalPossible = team.length * SKILL_DOMAINS.length * 4;
    const totalActual = team.reduce((acc, m) => acc + SKILL_DOMAINS.reduce((s, d) => s + Number(skills[m]?.[d.id] || 1), 0), 0);
    const readinessPct = Math.round((totalActual / Math.max(1, totalPossible)) * 100);

    return { risks, pairings, readinessPct };
  }

  async function loadQaBridge() {
    const items = [];
    if (window.OpsVault) {
      try {
        const stored = await window.OpsVault.ns('lead_coaching_bridge').get('qa_coaching_items');
        if (Array.isArray(stored)) stored.forEach((x) => items.push(x));
      } catch {}
    }
    // Also pull live flagged audits from Part 36 OpsQA
    const liveAudits = window.OpsQA?.list?.() || [];
    liveAudits.filter((a) => a.flaggedForCoaching).forEach((a) => {
      if (!items.some((x) => x.auditId === a.id)) {
        items.push({
          id: 'COACH-' + a.id,
          auditId: a.id,
          caseNumber: a.caseNumber,
          agent: a.agent,
          qaScorePct: a.computed?.pct ?? 84,
          focusDimension: 'QA Flagged Review',
          coachingNote: a.coachingNote || `Review Case #${a.caseNumber} feedback.`,
          flaggedBy: a.reviewer || 'Dayanidhi',
          flaggedAt: a.auditedAt
        });
      }
    });
    qaBridgeItems = items;
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE, MARKDOWN EXPORTER & GLOBAL API: window.OpsCoaching
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (!hydrated) {
      hydrated = true;
      if (window.OpsVault) {
        try {
          const saved = await window.OpsVault.ns(VAULT_NS).get('coaching_state_v1');
          if (saved) {
            if (saved.skills) skills = saved.skills;
            if (saved.drafts) drafts = saved.drafts;
            if (Array.isArray(saved.goals) && saved.goals.length) goals = saved.goals;
            if (Array.isArray(saved.history) && saved.history.length) history = saved.history;
          }
        } catch {}
      }
    }
    await loadQaBridge();
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('coaching_state_v1', { skills, drafts, goals, history: history.slice(0, 50) }, { pinned: true });
    }
    window.OpsBus?.emit('coaching:updated', { goals: goals.length, sessions: history.length });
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

  function buildOneOnOneMarkdown(member) {
    const d = ensureDraftFor(member);
    const sig = getLiveMemberSignals(member);
    const myGoals = goals.filter((g) => g.member === member);
    return [
      `# 1-on-1 Coaching Brief — ${member}`,
      `**Scheduled Date:** ${d.nextDate} | **Cadence:** ${d.cadence}`,
      `**Live Ops Signals:** QA Avg ${sig.qaPct}% (Focus: ${sig.qaLowDim}) | Fatigue ${sig.fatigue}/100 | Open Cases: ${sig.openCases} | Avg Skill: ${sig.avgSkill}/4.0`,
      ``,
      `## 🌟 Wins & Recognition`,
      d.wins || '_None logged._',
      ``,
      `## 🚧 Blockers & Support Needed`,
      d.blockers || '_None logged._',
      ``,
      `## 🚀 Career Growth & Cross-Training Focus`,
      d.careerFocus || '_None logged._',
      ``,
      `## ✅ Coaching Action Commitments`,
      ...(d.actions || []).map((a) => `- [${a.done ? 'x' : ' '}] ${a.text} _(Due: ${a.due})_`),
      ``,
      `## 🎯 Active Quarterly Growth OKRs`,
      ...myGoals.map((g) => `- **${g.title}** (${g.progress}% — Mentor: ${g.mentor}, Target: ${g.targetDate})`)
    ].join('\n');
  }

  const OpsCoaching = {
    async ready() { await hydrate(); return { skills, goals, history }; },
    getSkillMatrix: () => JSON.parse(JSON.stringify(skills)),
    listGoals: () => goals.slice(),
    listSessions: () => history.slice(),
    getBusFactorRisks: () => analyzeBusFactor(getTeamNames())
  };
  window.OpsCoaching = OpsCoaching;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    if (!team.includes(ui.selectedMember)) ui.selectedMember = team[1] || team[0];
    const draft = ensureDraftFor(ui.selectedMember);
    const bus = analyzeBusFactor(team);
    const avgGoalPct = goals.length ? Math.round(goals.reduce((a, g) => a + Number(g.progress || 0), 0) / goals.length) : 0;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('lead:qa_grade'));

    activeContainer.innerHTML = `
      <div class="cch-wrap">
        <!-- HEADER -->
        <section class="cch-header">
          <div>
            <h2>
              🧭 1-on-1 Coaching &amp; Team Skill Matrix
              <span class="cch-badge cch-b-info">HUB 6 • 5/7 LIVE</span>
              <span class="cch-badge ${bus.risks.length ? 'cch-b-warn' : 'cch-b-ok'}">
                ${bus.risks.length ? `🚌 ${bus.risks.length} BUS-FACTOR RISK(S)` : '✓ ZERO SKILL SILOS'}
              </span>
            </h2>
            <p>Run data-driven 1-on-1s wired to Part 36 QA flags, eliminate Bus-Factor=1 knowledge silos with peer pairing, and track specialist career OKRs.</p>
          </div>
          <div class="cch-toolbar">
            <button type="button" class="btn-secondary" id="cchExportMdBtn">⬇ 1-on-1 Brief .md</button>
            <button type="button" class="btn-secondary" id="cchExportCsvBtn">⬇ Skill Matrix .csv</button>
            <button type="button" class="btn-primary" id="cchAiAgendaBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Building Agenda...' : `🤖 AI 1-on-1 Plan (${escapeHtml(ui.selectedMember)})`}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="cch-stats">
          <div class="cch-stat">
            <div class="cch-stat-lbl">Pod Skill Readiness</div>
            <div class="cch-stat-val" style="color:var(--accent-primary);">${bus.readinessPct}%</div>
            <div class="cch-stat-sub">${SKILL_DOMAINS.length} core ITIL &amp; SRE domains</div>
          </div>
          <div class="cch-stat">
            <div class="cch-stat-lbl">Bus-Factor=1 Silo Risks</div>
            <div class="cch-stat-val" style="color:${bus.risks.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${bus.risks.length}</div>
            <div class="cch-stat-sub">${bus.pairings.length} peer-shadowing pair(s) suggested</div>
          </div>
          <div class="cch-stat">
            <div class="cch-stat-lbl">Part 36 QA Coaching Queue</div>
            <div class="cch-stat-val" style="color:${qaBridgeItems.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${qaBridgeItems.length}</div>
            <div class="cch-stat-sub">Live flagged ticket items ready for 1-on-1</div>
          </div>
          <div class="cch-stat">
            <div class="cch-stat-lbl">Quarterly Growth OKRs</div>
            <div class="cch-stat-val" style="color:var(--status-ok);">${avgGoalPct}% avg</div>
            <div class="cch-stat-sub">${goals.length} active goals • ${history.length} 1-on-1s logged</div>
          </div>
        </section>

        <!-- AI COACHING AGENDA OUTPUT -->
        ${ui.aiBrief ? `
          <section class="cch-card">
            <div class="cch-card-head">
              <span>🤖 AI 1-on-1 Coaching Agenda &amp; Growth Script <span class="cch-badge cch-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="cch-mini-btn" id="cchCopyAiBtn">📋 Copy</button>
                <button type="button" class="cch-mini-btn" id="cchCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="cch-card-body">
              <div class="cch-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="cch-tabs">
          <button type="button" class="cch-tab ${ui.tab === 'workspace' ? 'active' : ''}" data-cch-tab="workspace">🤝 1-on-1 Workspace</button>
          <button type="button" class="cch-tab ${ui.tab === 'matrix' ? 'active' : ''}" data-cch-tab="matrix">🧩 Skill Matrix &amp; Bus-Factor</button>
          <button type="button" class="cch-tab ${ui.tab === 'goals' ? 'active' : ''}" data-cch-tab="goals">🎯 Growth OKRs (${goals.length})</button>
          <button type="button" class="cch-tab ${ui.tab === 'history' ? 'active' : ''}" data-cch-tab="history">📜 1-on-1 Log (${history.length})</button>
        </div>

        ${ui.tab === 'workspace' ? renderWorkspaceTab(team, draft, isReadOnly, isLead) : ''}
        ${ui.tab === 'matrix' ? renderMatrixTab(team, bus, isReadOnly) : ''}
        ${ui.tab === 'goals' ? renderGoalsTab(team, isReadOnly) : ''}
        ${ui.tab === 'history' ? renderHistoryTab(team) : ''}
      </div>
    `;

    wireEvents(ctx, team, draft, bus, user, isReadOnly);
  }

  function renderWorkspaceTab(team, draft, isReadOnly, isLead = false) {
    const member = ui.selectedMember;
    const sig = getLiveMemberSignals(member);
    const myQaFlags = qaBridgeItems.filter((x) => (x.agent || '').toLowerCase() === member.toLowerCase());

    return `
      <div class="cch-workbench">
        <!-- LEFT: TEAM ROSTER PICKER -->
        <aside class="cch-card">
          <div class="cch-card-head">
            <span>👥 Team Members (${team.length})</span>
            <button type="button" class="cch-mini-btn" id="cchResetBtn" title="Restore demo coaching data">↺</button>
          </div>
          <div class="cch-card-body" style="gap:10px;">
            ${team.map((name) => {
              const ms = getLiveMemberSignals(name);
              const qCnt = qaBridgeItems.filter((x) => (x.agent || '').toLowerCase() === name.toLowerCase()).length;
              return `
                <div class="cch-mem-card ${member === name ? 'active' : ''}" data-pick-mem="${escapeHtml(name)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="font-size:14px;">👤 ${escapeHtml(name)}</strong>
                    <span class="cch-badge ${ms.qaPct >= 88 ? 'cch-b-ok' : 'cch-b-warn'}" style="font-size:10px;padding:2px 7px;">QA ${ms.qaPct}%</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--text-secondary);display:flex;justify-content:space-between;font-family:var(--font-mono);">
                    <span>Skill ${ms.avgSkill}/4</span>
                    <span>Fatigue ${ms.fatigue}/100</span>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <span class="cch-badge cch-b-muted" style="font-size:10px;padding:1px 6px;">${ms.smeCount} SME (L4)</span>
                    ${qCnt ? `<span class="cch-badge cch-b-ai" style="font-size:10px;padding:1px 6px;">🎯 ${qCnt} QA Flag</span>` : ''}
                  </div>
                </div>
              `;
            }).join('')}

            <!-- PART 36 QA COACHING INBOX -->
            <div style="padding-top:8px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:12px;">🔗 Part 36 QA Flags (${myQaFlags.length})</strong>
                <button type="button" class="cch-mini-btn" style="padding:3px 8px;font-size:11px;" id="cchOpenQaBtn">🎓 Part 36</button>
              </div>
              ${myQaFlags.length ? myQaFlags.map((item) => `
                <div style="padding:9px 11px;border-radius:10px;background:rgba(124,92,255,0.10);border:1px solid rgba(124,92,255,0.32);font-size:11.5px;display:flex;flex-direction:column;gap:5px;">
                  <div style="display:flex;justify-content:space-between;gap:5px;">
                    <strong>Case #${escapeHtml(item.caseNumber)}</strong>
                    <span class="cch-badge cch-b-warn" style="font-size:9.5px;padding:1px 6px;">${item.qaScorePct}%</span>
                  </div>
                  <div style="color:var(--text-secondary);">${escapeHtml(item.coachingNote)}</div>
                  ${!isReadOnly ? `
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="cch-mini-btn" style="flex:1;padding:4px 6px;font-size:11px;" data-pull-qa="${escapeHtml(item.id)}">📥 Add Action</button>
                      <button type="button" class="cch-mini-btn" style="padding:4px 7px;font-size:11px;" data-dismiss-qa="${escapeHtml(item.id)}" title="Mark coached">✓</button>
                    </div>
                  ` : ''}
                </div>
              `).join('') : `<div style="font-size:11.5px;color:var(--text-muted);">Zero pending QA coaching flags for ${escapeHtml(member)}.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: 1-ON-1 SESSION AGENDA & COMMITMENTS -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          <section class="cch-card">
            <div class="cch-card-head">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>🤝 1-on-1 Coaching Canvas — ${escapeHtml(member)}</span>
                <span class="cch-badge cch-b-ok">QA ${sig.qaPct}%</span>
                <span class="cch-badge ${sig.fatigue >= 70 ? 'cch-b-crit' : 'cch-b-info'}">Fatigue ${sig.fatigue}/100</span>
                <span class="cch-badge cch-b-muted">Focus: ${escapeHtml(sig.qaLowDim)}</span>
              </div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <input type="date" id="cchNextDateInp" class="cch-input" style="width:auto;padding:5px 9px;font-size:12px;" value="${escapeHtml(draft.nextDate)}" ${isReadOnly ? 'readonly' : ''} />
                <select id="cchMoodSel" class="cch-select" style="width:auto;padding:5px 9px;font-size:12px;" ${isReadOnly ? 'disabled' : ''}>
                  ${['Energized', 'Focused', 'Steady', 'Stretched', 'Burnout Risk'].map((m) => `<option value="${m}" ${ui.sessionMood === m ? 'selected' : ''}>Pulse: ${m}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="cch-card-body">
              <div class="cch-split">
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--status-ok);margin-bottom:4px;">🌟 Wins &amp; Recognition</label>
                  <textarea id="cchWinsArea" class="cch-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(draft.wins)}</textarea>
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--status-warn);margin-bottom:4px;">🚧 Blockers &amp; Support Needed</label>
                  <textarea id="cchBlockArea" class="cch-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(draft.blockers)}</textarea>
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--accent-primary);margin-bottom:4px;">🚀 Career &amp; Skill Growth Focus</label>
                  <textarea id="cchCareerArea" class="cch-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(draft.careerFocus)}</textarea>
                </div>
                ${isLead ? `
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">🔒 Private Team Lead Notes</label>
                  <textarea id="cchPrivArea" class="cch-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(draft.privateNotes)}</textarea>
                </div>
                ` : ''}
              </div>

              <!-- Coaching Commitments -->
              <div>
                <strong style="font-size:13px;display:block;margin-bottom:8px;">✅ Mutual 1-on-1 Commitments (${(draft.actions || []).filter((a) => !a.done).length} Open)</strong>
                ${!isReadOnly ? `
                  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                    <input type="text" id="cchNewActInp" class="cch-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.newActionText)}" placeholder="Add concrete coaching habit or shadowing action..." />
                    <input type="date" id="cchNewActDue" class="cch-input" style="width:auto;" value="${escapeHtml(ui.newActionDue)}" />
                    <button type="button" class="btn-secondary" style="padding:7px 13px;font-size:12px;" id="cchAddActBtn">+ Add Commitment</button>
                  </div>
                ` : ''}

                <div style="display:flex;flex-direction:column;gap:7px;">
                  ${(draft.actions || []).map((a) => `
                    <div class="cch-act-row ${a.done ? 'done' : ''}">
                      <label style="display:flex;align-items:center;gap:9px;flex:1;min-width:220px;cursor:pointer;">
                        <input type="checkbox" data-toggle-act="${escapeHtml(a.id)}" ${a.done ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                        <span style="${a.done ? 'text-decoration:line-through;' : ''}">${escapeHtml(a.text)}</span>
                      </label>
                      <div style="display:flex;gap:6px;align-items:center;">
                        <code style="font-size:11px;color:var(--text-muted);">${escapeHtml(a.due)}</code>
                        ${!isReadOnly ? `<button type="button" class="cch-mini-btn" style="padding:3px 7px;font-size:11px;" data-del-act="${escapeHtml(a.id)}">🗑️</button>` : ''}
                      </div>
                    </div>
                  `).join('') || `<div style="font-size:12px;color:var(--text-muted);">No commitments logged yet.</div>`}
                </div>
              </div>

              <!-- Footer Buttons -->
              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="btn-secondary" id="cchSaveDraftBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Workspace Draft</button>
                <button type="button" class="btn-primary" id="cchCompleteSesBtn" ${isReadOnly ? 'disabled' : ''}>📅 Complete &amp; Log 1-on-1 Session</button>
              </div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderMatrixTab(team, bus, isReadOnly) {
    return `
      <!-- INTERACTIVE SKILL MATRIX -->
      <section class="cch-card">
        <div class="cch-card-head">
          <span>🧩 Support &amp; SRE Competency Matrix (Click any cell to cycle L1 → L4)</span>
          <span class="cch-badge cch-b-info">Target: ≥2 Specialists at L3+ per Domain</span>
        </div>
        <div class="cch-card-body">
          <div class="cch-table-wrap">
            <table class="cch-table">
              <thead>
                <tr>
                  <th>Domain &amp; Category</th>
                  ${team.map((m) => `<th style="text-align:center;">👤 ${escapeHtml(m)}</th>`).join('')}
                  <th>Bus-Factor (L3+)</th>
                </tr>
              </thead>
              <tbody>
                ${SKILL_DOMAINS.map((dom) => {
                  const profCnt = team.filter((m) => Number(skills[m]?.[dom.id] || 1) >= 3).length;
                  const isRisk = profCnt < 2;
                  return `
                    <tr>
                      <td>
                        <strong>${escapeHtml(dom.label)}</strong><br/>
                        <span class="cch-badge cch-b-muted" style="font-size:9.5px;padding:1px 6px;margin-top:2px;">${escapeHtml(dom.category)}</span>
                      </td>
                      ${team.map((m) => {
                        const lv = Number(skills[m]?.[dom.id] || 1);
                        const meta = LEVEL_META[lv] || LEVEL_META[1];
                        return `
                          <td style="text-align:center;">
                            <button type="button" class="cch-lv-btn ${meta.cls}" data-cycle-mem="${escapeHtml(m)}" data-cycle-dom="${dom.id}" ${isReadOnly ? 'disabled' : ''}>
                              ${meta.code} • ${meta.label}
                            </button>
                          </td>
                        `;
                      }).join('')}
                      <td>
                        <span class="cch-badge ${isRisk ? 'cch-b-crit' : 'cch-b-ok'}">
                          ${isRisk ? `🚨 BF=${profCnt} (SILO)` : `✓ BF=${profCnt}`}
                        </span>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- AUTOMATED PEER SHADOWING & CROSS-TRAINING RECOMMENDATIONS -->
      <section class="cch-card">
        <div class="cch-card-head">
          <span>🤝 Recommended Peer Shadowing Pairings (${bus.pairings.length})</span>
          <span class="cch-badge cch-b-ai">Auto-Generated from Skill Gaps</span>
        </div>
        <div class="cch-card-body">
          <div class="cch-split">
            ${bus.pairings.map((p, idx) => `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);border-left:4px solid ${p.urgent ? 'var(--status-crit)' : 'var(--accent-primary)'};display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px;">
                    <strong>${escapeHtml(p.domain)}</strong>
                    ${p.urgent ? '<span class="cch-badge cch-b-crit" style="font-size:9.5px;padding:1px 6px;">BUS-FACTOR RISK</span>' : ''}
                  </div>
                  <div style="font-size:12px;color:var(--text-secondary);">
                    Mentor: <strong>${escapeHtml(p.mentor)} (L4)</strong> → Shadow: <strong>${escapeHtml(p.mentee)} (L${p.menteeLv})</strong>
                  </div>
                </div>
                ${!isReadOnly ? `<button type="button" class="cch-mini-btn" data-create-pair-goal="${idx}">+ Add OKR Goal</button>` : ''}
              </div>
            `).join('') || `<div style="font-size:13px;color:var(--status-ok);">Every specialist is L3+ across all domains — zero shadowing gaps!</div>`}
          </div>
        </div>
      </section>
    `;
  }

  function renderGoalsTab(team, isReadOnly) {
    return `
      <section class="cch-card">
        <div class="cch-card-head">
          <span>🎯 Quarterly Growth OKRs &amp; Certification Tracker (${goals.length})</span>
          <span class="cch-badge cch-b-info">Drag Sliders to Update Progress</span>
        </div>
        <div class="cch-card-body">
          ${!isReadOnly ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:11px 13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <select id="cchNGMem" class="cch-select" style="width:auto;">
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.newGoalMember === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
              <input type="text" id="cchNGTitle" class="cch-input" style="flex:2;min-width:220px;" value="${escapeHtml(ui.newGoalTitle)}" placeholder="Add growth OKR or certification milestone..." />
              <select id="cchNGCat" class="cch-select" style="width:auto;">
                ${['Technical SRE', 'Cross-Training', 'Communication', 'SLA Mastery', 'Certification', 'Leadership'].map((c) => `<option value="${c}" ${ui.newGoalCat === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
              <select id="cchNGMentor" class="cch-select" style="width:auto;">
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.newGoalMentor === t ? 'selected' : ''}>Mentor: ${escapeHtml(t)}</option>`).join('')}
              </select>
              <input type="date" id="cchNGDate" class="cch-input" style="width:auto;" value="${escapeHtml(ui.newGoalDate)}" />
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="cchAddGoalBtn">+ Add Goal</button>
            </div>
          ` : ''}

          <div class="cch-split">
            ${goals.map((g) => `
              <article class="cch-goal-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <span class="cch-badge cch-b-info">👤 ${escapeHtml(g.member)}</span>
                    <span class="cch-badge cch-b-muted">${escapeHtml(g.category)}</span>
                    <span class="cch-badge ${g.progress >= 100 ? 'cch-b-ok' : g.progress >= 60 ? 'cch-b-info' : 'cch-b-warn'}">${g.progress >= 100 ? 'COMPLETED' : escapeHtml(g.status)}</span>
                  </div>
                  ${!isReadOnly ? `<button type="button" class="cch-mini-btn" style="padding:3px 7px;font-size:11px;" data-del-goal="${escapeHtml(g.id)}">🗑️</button>` : ''}
                </div>
                <strong style="font-size:14px;line-height:1.35;">${escapeHtml(g.title)}</strong>
                <div style="font-size:11.5px;color:var(--text-muted);">Mentor: <strong>${escapeHtml(g.mentor)}</strong> &bull; Target: <code>${escapeHtml(g.targetDate)}</code></div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;font-family:var(--font-mono);">
                    <span>Progress</span><strong>${g.progress}%</strong>
                  </div>
                  <input type="range" min="0" max="100" step="5" value="${g.progress}" style="width:100%;accent-color:var(--accent-primary);" data-goal-slider="${escapeHtml(g.id)}" ${isReadOnly ? 'disabled' : ''} />
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderHistoryTab(team) {
    const filtered = history.filter((h) => ui.histMember === 'all' || h.member === ui.histMember);
    return `
      <section class="cch-card">
        <div class="cch-card-head">
          <span>📜 Completed 1-on-1 Coaching Sessions (${filtered.length})</span>
          <select id="cchHistFilterSel" class="cch-select" style="width:auto;padding:5px 10px;font-size:12px;">
            <option value="all">All Specialists</option>
            ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.histMember === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>
        <div class="cch-card-body">
          ${filtered.map((s) => `
            <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <strong style="font-family:var(--font-mono);">${escapeHtml(s.id)}</strong>
                  <span class="cch-badge cch-b-info">👤 ${escapeHtml(s.member)}</span>
                  <span class="cch-badge cch-b-ok">QA ${s.qaAvgAtTime}%</span>
                  <span class="cch-badge cch-b-muted">Pulse: ${escapeHtml(s.mood)}</span>
                </div>
                <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">${new Date(s.date).toLocaleDateString()} • Coach: ${escapeHtml(s.coach)}</span>
              </div>
              <div style="font-size:12.5px;color:var(--text-primary);line-height:1.55;">${escapeHtml(s.summary)}</div>
              <div style="font-size:11px;color:var(--accent-primary);font-family:var(--font-mono);">Commitments: ${escapeHtml(s.commitmentsDone)}</div>
            </div>
          `).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);">No completed 1-on-1 sessions for this filter.</div>`}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, team, draft, bus, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-cch-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.cchTab; renderUI(ctx); });
    });

    // Header Actions
    q('cchExportMdBtn')?.addEventListener('click', () => {
      downloadFile(buildOneOnOneMarkdown(ui.selectedMember), `ops360-1on1-${ui.selectedMember.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast(`Exported 1-on-1 Coaching Brief for ${ui.selectedMember} (.md).`);
    });

    q('cchExportCsvBtn')?.addEventListener('click', () => {
      const head = ['Domain', 'Category', ...team, 'Bus-Factor (L3+)'].join(',') + '\n';
      const rows = SKILL_DOMAINS.map((d) => {
        const bf = team.filter((m) => Number(skills[m]?.[d.id] || 1) >= 3).length;
        return [d.label, d.category, ...team.map((m) => `L${skills[m]?.[d.id] || 1}`), bf].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',');
      }).join('\n');
      downloadFile(head + rows, `ops360-skill-matrix-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast('Exported Team Skill Matrix to CSV.');
    });

    q('cchAiAgendaBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const member = ui.selectedMember;
        const sig = getLiveMemberSignals(member);
        const mySkills = SKILL_DOMAINS.map((d) => `${d.label}: L${skills[member]?.[d.id] || 1}`).join(', ');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as an empathetic Engineering & Support Team Lead preparing a 30-minute 1-on-1 coaching agenda for ${member}.\n\nLIVE SIGNALS: QA Avg=${sig.qaPct}% (lowest dimension: ${sig.qaLowDim}), Fatigue=${sig.fatigue}/100, Open Cases=${sig.openCases}\nRECENT WINS: ${draft.wins}\nBLOCKERS: ${draft.blockers}\nCAREER FOCUS: ${draft.careerFocus}\nSKILL LEVELS: ${mySkills}\n\nProvide: (1) Specific Recognition Opener, (2) 2 Supportive Coaching Questions (non-punitive) targeting ${sig.qaLowDim} and burnout prevention, and (3) One Concrete 2-Week Stretch Experiment.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('cchCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI 1-on-1 Coaching Plan.');
    });
    q('cchCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    const captureDraftInputs = () => {
      if (isReadOnly) return;
      if (q('cchNextDateInp')) draft.nextDate = q('cchNextDateInp').value;
      if (q('cchWinsArea')) draft.wins = q('cchWinsArea').value;
      if (q('cchBlockArea')) draft.blockers = q('cchBlockArea').value;
      if (q('cchCareerArea')) draft.careerFocus = q('cchCareerArea').value;
      if (q('cchPrivArea')) draft.privateNotes = q('cchPrivArea').value;
      if (q('cchMoodSel')) ui.sessionMood = q('cchMoodSel').value;
    };

    // Workspace Controls
    q('cchResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Restore Default 1-on-1 Coaching Data'))) return;
      skills = buildSeedSkills();
      drafts = buildSeedDrafts();
      goals = buildSeedGoals();
      history = buildSeedHistory();
      await persist();
      ctx.toast('Restored default 1-on-1 coaching & skill matrix data.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-mem]').forEach((el) => {
      el.addEventListener('click', () => {
        captureDraftInputs();
        ui.selectedMember = el.dataset.pickMem;
        renderUI(ctx);
      });
    });

    q('cchOpenQaBtn')?.addEventListener('click', () => window.OpsModules?.open('lead-qa-grader'));

    // Part 36 QA Bridge Actions
    activeContainer.querySelectorAll('[data-pull-qa]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Pull QA Flag into 1-on-1 Agenda'))) return;
        const item = qaBridgeItems.find((x) => x.id === btn.dataset.pullQa);
        if (!item) return;
        captureDraftInputs();
        draft.actions = draft.actions || [];
        draft.actions.unshift({
          id: 'CA-' + Date.now().toString(36).toUpperCase(),
          text: `[QA #${item.caseNumber} • ${item.qaScorePct}%] ${item.coachingNote}`,
          due: '2026-12-20',
          done: false
        });
        await persist();
        ctx.toast(`📥 Pulled QA Case #${item.caseNumber} into ${ui.selectedMember}'s 1-on-1 agenda!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-dismiss-qa]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Dismiss QA Coaching Flag'))) return;
        const target = qaBridgeItems.find((x) => x.id === btn.dataset.dismissQa);
        qaBridgeItems = qaBridgeItems.filter((x) => x.id !== btn.dataset.dismissQa);
        if (target?.auditId && window.OpsQA?.clearCoachingFlag) {
          await window.OpsQA.clearCoachingFlag(target.auditId);
        } else if (window.OpsVault) {
          await window.OpsVault.ns('lead_coaching_bridge').set('qa_coaching_items', qaBridgeItems, { pinned: true });
        }
        ctx.toast('✓ Marked QA coaching flag as addressed.');
        renderUI(ctx);
      });
    });

    q('cchMoodSel')?.addEventListener('change', (e) => { ui.sessionMood = e.target.value; });
    q('cchNewActInp')?.addEventListener('input', (e) => { ui.newActionText = e.target.value; });
    q('cchNewActDue')?.addEventListener('change', (e) => { ui.newActionDue = e.target.value; });

    q('cchAddActBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      captureDraftInputs();
      const txt = (q('cchNewActInp')?.value || '').trim();
      if (!txt) { ctx.toast('Enter a coaching commitment first.'); return; }
      draft.actions.unshift({
        id: 'CA-' + Date.now().toString(36).toUpperCase(),
        text: txt,
        due: q('cchNewActDue')?.value || '2026-12-20',
        done: false
      });
      ui.newActionText = '';
      await persist();
      ctx.toast('Added mutual 1-on-1 commitment.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-act]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly) return;
        captureDraftInputs();
        const item = (draft.actions || []).find((a) => a.id === chk.dataset.toggleAct);
        if (!item) return;
        item.done = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-act]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        captureDraftInputs();
        draft.actions = (draft.actions || []).filter((a) => a.id !== btn.dataset.delAct);
        await persist();
        renderUI(ctx);
      });
    });

    q('cchSaveDraftBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      captureDraftInputs();
      await persist();
      ctx.toast(`💾 Saved 1-on-1 workspace draft for ${ui.selectedMember}.`);
    });

    q('cchCompleteSesBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      captureDraftInputs();
      const sig = getLiveMemberSignals(ui.selectedMember);
      const doneCnt = (draft.actions || []).filter((a) => a.done).length;
      const totCnt = (draft.actions || []).length;
      const ses = {
        id: 'SES-' + (205 + history.length),
        member: ui.selectedMember,
        coach: user.name,
        date: new Date().toISOString(),
        qaAvgAtTime: sig.qaPct,
        mood: ui.sessionMood,
        summary: [draft.wins && `Wins: ${draft.wins.slice(0, 110)}`, draft.careerFocus && `Growth: ${draft.careerFocus.slice(0, 110)}`].filter(Boolean).join(' | ') || 'Completed scheduled 1-on-1 check-in.',
        commitmentsDone: `${doneCnt} / ${totCnt} completed`
      };
      history.unshift(ses);
      await persist();
      window.OpsGuard?.log('coaching:session_logged', `${user.name} logged completed 1-on-1 session ${ses.id} with ${ui.selectedMember}.`, 'info');
      ui.tab = 'history';
      ctx.toast(`📅 Logged completed 1-on-1 session ${ses.id} for ${ui.selectedMember}!`);
      renderUI(ctx);
    });

    // Skill Matrix Cycle Button
    activeContainer.querySelectorAll('[data-cycle-mem]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const m = btn.dataset.cycleMem;
        const d = btn.dataset.cycleDom;
        skills[m] = skills[m] || {};
        const cur = Number(skills[m][d] || 1);
        const next = cur >= 4 ? 1 : cur + 1;
        skills[m][d] = next;
        await persist();
        window.OpsGuard?.log('coaching:skill_updated', `${user.name} updated ${m}'s ${d} proficiency -> L${next}.`, 'info');
        renderUI(ctx);
      });
    });

    // Promote Peer Shadowing Pairing -> Growth OKR Goal
    activeContainer.querySelectorAll('[data-create-pair-goal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Create Peer Cross-Training OKR'))) return;
        const p = bus.pairings[Number(btn.dataset.createPairGoal)];
        if (!p) return;
        goals.unshift({
          id: 'GL-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
          member: p.mentee,
          title: `Peer Shadow ${p.mentor} to reach L3 in ${p.domain}`,
          category: 'Cross-Training',
          targetDate: '2027-01-31',
          progress: 15,
          mentor: p.mentor,
          status: 'In Progress'
        });
        await persist();
        ui.tab = 'goals';
        ctx.toast(`🎯 Created cross-training OKR pairing ${p.mentee} with ${p.mentor}!`);
        renderUI(ctx);
      });
    });

    // Goals Tab Controls
    q('cchNGMem')?.addEventListener('change', (e) => { ui.newGoalMember = e.target.value; });
    q('cchNGTitle')?.addEventListener('input', (e) => { ui.newGoalTitle = e.target.value; });
    q('cchNGCat')?.addEventListener('change', (e) => { ui.newGoalCat = e.target.value; });
    q('cchNGMentor')?.addEventListener('change', (e) => { ui.newGoalMentor = e.target.value; });
    q('cchNGDate')?.addEventListener('change', (e) => { ui.newGoalDate = e.target.value; });

    q('cchAddGoalBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:qa_grade', 'Create Growth OKR Goal'))) return;
      const title = (q('cchNGTitle')?.value || '').trim();
      if (!title) { ctx.toast('Enter a growth OKR title.'); return; }
      goals.unshift({
        id: 'GL-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
        member: q('cchNGMem')?.value || ui.selectedMember,
        title,
        category: q('cchNGCat')?.value || 'Technical SRE',
        targetDate: q('cchNGDate')?.value || '2027-01-31',
        progress: 10,
        mentor: q('cchNGMentor')?.value || 'Dayanidhi',
        status: 'In Progress'
      });
      ui.newGoalTitle = '';
      await persist();
      ctx.toast('🎯 Added new quarterly growth OKR!');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-goal-slider]').forEach((sl) => {
      sl.addEventListener('change', async (e) => {
        if (isReadOnly) return;
        const g = goals.find((x) => x.id === sl.dataset.goalSlider);
        if (!g) return;
        g.progress = Number(e.target.value || 0);
        g.status = g.progress >= 100 ? 'Completed' : g.progress >= 60 ? 'On Track' : 'In Progress';
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-goal]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        goals = goals.filter((g) => g.id !== btn.dataset.delGoal);
        await persist();
        ctx.toast('Removed growth OKR.');
        renderUI(ctx);
      });
    });

    // History Filter
    q('cchHistFilterSel')?.addEventListener('change', (e) => { ui.histMember = e.target.value; renderUI(ctx); });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 38 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        window.OpsBus.on('qa:coaching_flagged', async () => {
          await loadQaBridge();
          if (activeContainer && activeCtx) renderUI(activeCtx);
        });
      }
      renderUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();