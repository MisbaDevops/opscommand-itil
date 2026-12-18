/* ==========================================================================
   PART 47: OpsCommand 360 — Visual ITIL Rule Automator (Hub 8: 2/5)
   File: js/sys-workflow-automator.js
   Exposes: window.OpsAutomator (Event-Driven ITIL/SRE Rule Engine & Builder)
   Registers: OpsModules.register('sys-workflow-automator', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '47')?.id) ||
    'sys-workflow-automator';
  const VAULT_NS = 'sys_workflow_automator';
  const LS_KEY = 'ops360_automator_v1';

  /* ------------------------------------------------------------------------
     1. TRIGGER, OPERATOR, ACTION & PRESET PAYLOAD CATALOGS
     ------------------------------------------------------------------------ */
  const TRIGGERS = [
    { id: 'incident:p0_created',    label: '🚨 P0/P1 Major Incident Created',   domain: 'Incident Mgmt' },
    { id: 'sla:warning',            label: '⏱️ SLA Breach Risk Warning',        domain: 'SLM / SLAs' },
    { id: 'ticket:created',         label: '🎫 New Customer Case Created',      domain: 'Service Desk' },
    { id: 'ticket:reassigned',      label: '🔁 Case Reassigned / Hop Logged',   domain: 'Backlog / QA' },
    { id: 'cve:kev_detected',       label: '🛡️ CISA KEV / Critical CVE Alert',  domain: 'InfoSec / CAB' },
    { id: 'drift:detected',         label: '🔀 Production Config Drift Found',  domain: 'CMDB / GitOps' },
    { id: 'slo:budget_low',         label: '📉 SLO Error Budget Threshold Hit', domain: 'Observability' },
    { id: 'academy:video_kept',     label: '⭐ Academy Video Kept in Vault',    domain: 'OpsAcademy' }
  ];

  const OPERATORS = [
    { id: 'eq',       label: 'equals (==)' },
    { id: 'neq',      label: 'not equals (!=)' },
    { id: 'gte',      label: 'greater or equal (>=)' },
    { id: 'lte',      label: 'less or equal (<=)' },
    { id: 'contains', label: 'contains (text)' },
    { id: 'regex',    label: 'matches regex' }
  ];

  const ACTION_TYPES = [
    { id: 'declare_mim',      label: '🚨 Declare MIM War Room',        defaultModule: 'itil-postmortem-studio' },
    { id: 'escalate_prio',    label: '⬆️ Escalate Priority & Route',   defaultModule: 'lead-load-balancer' },
    { id: 'attach_kedb',      label: '📚 Auto-Attach KEDB / Track B',  defaultModule: 'kb-sop-studio' },
    { id: 'open_ecab',        label: '⚡ Open Emergency ECAB RFC',     defaultModule: 'itil-change-cab' },
    { id: 'slo_freeze',       label: '❄️ Trigger SLO Feature Freeze',  defaultModule: 'obs-slo-budget' },
    { id: 'lock_sto',         label: '🔒 Lock Single-Threaded Owner',  defaultModule: 'lead-backlog-groomer' },
    { id: 'gitops_reconcile', label: '🔄 Queue GitOps Drift Rollback', defaultModule: 'itil-drift-auditor' },
    { id: 'post_comms',       label: '📣 Draft Track B Exec Update',   defaultModule: 'sys-floating-copilot' },
    { id: 'audit_alert',      label: '🛡️ Log OpsGuard Security Alert', defaultModule: 'itil-rbac-guard' }
  ];

  const SIM_PRESETS = [
    {
      id: 'SIM-P0-WEBHOOK',
      label: '🚨 P0 Webhook 504 Storm (Acme FinTech)',
      trigger: 'incident:p0_created',
      payload: {
        ticketId: '#00491822',
        account: 'Acme FinTech',
        tier: 'Enterprise',
        severity: 'P0',
        service: 'svc-webhook-dispatcher',
        errorRatePct: 14.2,
        summary: 'HTTP 504 Gateway Timeout storm on payment webhooks (HikariCP pool exhausted)'
      }
    },
    {
      id: 'SIM-SLA-12M',
      label: '⏱️ Enterprise SLA Breach Risk (11m left)',
      trigger: 'sla:warning',
      payload: {
        ticketId: '#00491829',
        account: 'Kinetix Health',
        tier: 'Enterprise',
        priority: 'P1',
        minsRemaining: 11,
        assignee: 'Unassigned',
        summary: 'Clinical SSO portal unresponsive — 11 minutes to contractual SLA breach'
      }
    },
    {
      id: 'SIM-OKTA-401',
      label: '🎫 New Okta SAML 401 Case (Deflection Test)',
      trigger: 'ticket:created',
      payload: {
        ticketId: '#00491834',
        account: 'Nordic Freight',
        tier: 'Enterprise',
        priority: 'P2',
        summary: 'Newly provisioned SCIM users getting Okta SAML 401 unauthorized login loop'
      }
    },
    {
      id: 'SIM-KEV-ENVOY',
      label: '🛡️ Active CISA KEV CVE-2026-31842 (CVSS 9.4)',
      trigger: 'cve:kev_detected',
      payload: {
        cveId: 'CVE-2026-31842',
        component: 'envoy-edge-proxy',
        kev: true,
        cvss: 9.4,
        env: 'production',
        summary: 'Actively exploited HTTP/2 rapid-reset stream exhaustion on Tier-0 edge proxy'
      }
    },
    {
      id: 'SIM-PINGPONG',
      label: '🔁 L3 Ping-Pong Case (4 Reassign Hops)',
      trigger: 'ticket:reassigned',
      payload: {
        ticketId: '#00491712',
        account: 'Apex Retail',
        tier: 'Enterprise',
        hopCount: 4,
        fromTeam: 'L3-Platform',
        toTeam: 'L2-Support',
        summary: 'Case bounced 4 times without single-threaded owner'
      }
    },
    {
      id: 'SIM-DRIFT-BOM',
      label: '🔀 Prod Config Drift on BOM-02 Envoy',
      trigger: 'drift:detected',
      payload: {
        ciId: 'CI-ENVOY-BOM-02',
        env: 'production',
        severity: 'High',
        driftedKey: 'maxConcurrentStreams',
        expected: 100,
        actual: 5000,
        summary: 'Manual out-of-band console edit diverged from GitOps baseline'
      }
    }
  ];

  /* ------------------------------------------------------------------------
     2. SEEDED DEFAULT ITIL v4 & SRE AUTOMATION RULES (6 LIVE PIPELINES)
     ------------------------------------------------------------------------ */
  function buildDefaultRules() {
    return [
      {
        id: 'RUL-01',
        name: 'P0 Webhook 504 Auto-War-Room & Swarm',
        description: 'Immediately opens a Major Incident war room, freezes risky feature deploys, and prepares Track B customer holding comms whenever a P0 hits webhook delivery.',
        category: 'Incident Mgmt',
        enabled: true,
        trigger: 'incident:p0_created',
        logic: 'AND',
        conditions: [
          { field: 'severity', op: 'eq', value: 'P0' },
          { field: 'service', op: 'contains', value: 'webhook' }
        ],
        actions: [
          { type: 'declare_mim', targetModule: 'itil-postmortem-studio', detail: 'Open MIM War Room (ICS: IC + Tech Lead + Comms Lead) for {{service}}', trackSafe: false },
          { type: 'slo_freeze', targetModule: 'obs-slo-budget', detail: 'Enforce automatic Feature Freeze until 5xx burn rate < 0.5%', trackSafe: false },
          { type: 'post_comms', targetModule: 'sys-floating-copilot', detail: 'Draft Track B holding update for {{account}}: active mitigation underway, next ETA 15m.', trackSafe: true }
        ],
        runCount: 3,
        lastRunAt: '2026-12-13T18:40:00.000Z'
      },
      {
        id: 'RUL-02',
        name: 'Enterprise SLA Breach Guard (<15m Remaining)',
        description: 'Catches high-value Enterprise tickets approaching SLA breach, escalates priority, and triggers Load Balancer reassignment automatically.',
        category: 'SLM / SLAs',
        enabled: true,
        trigger: 'sla:warning',
        logic: 'AND',
        conditions: [
          { field: 'tier', op: 'eq', value: 'Enterprise' },
          { field: 'minsRemaining', op: 'lte', value: '15' }
        ],
        actions: [
          { type: 'escalate_prio', targetModule: 'lead-load-balancer', detail: 'Bump {{ticketId}} ({{account}}) to P1 & route to lowest-WIP L2/L3 specialist', trackSafe: false },
          { type: 'audit_alert', targetModule: 'itil-rbac-guard', detail: 'Log SLA escalation alert (<{{minsRemaining}}m left) for Team Lead review', trackSafe: false }
        ],
        runCount: 5,
        lastRunAt: '2026-12-14T01:15:00.000Z'
      },
      {
        id: 'RUL-03',
        name: 'Okta SAML / SCIM 401 Instant KEDB Deflector',
        description: 'Detects enterprise SSO 401 symptoms at intake and attaches verified Customer-Safe KB-102 + KEDB KE-0042 workaround immediately.',
        category: 'Service Desk',
        enabled: true,
        trigger: 'ticket:created',
        logic: 'OR',
        conditions: [
          { field: 'summary', op: 'contains', value: 'SAML' },
          { field: 'summary', op: 'contains', value: '401' }
        ],
        actions: [
          { type: 'attach_kedb', targetModule: 'kb-sop-studio', detail: 'Attach Track B KB-102 (Okta NameID emailAddress check) to {{ticketId}}', trackSafe: true },
          { type: 'post_comms', targetModule: 'sys-floating-copilot', detail: 'Send safe self-service SSO verification steps to {{account}} admin', trackSafe: true }
        ],
        runCount: 11,
        lastRunAt: '2026-12-14T00:48:00.000Z'
      },
      {
        id: 'RUL-04',
        name: 'Active CISA KEV 24h Emergency ECAB Fast-Track',
        description: 'Bypasses standard weekly CAB queues when an actively exploited CISA KEV with CVSS >= 8.0 impacts production assets.',
        category: 'InfoSec / CAB',
        enabled: true,
        trigger: 'cve:kev_detected',
        logic: 'AND',
        conditions: [
          { field: 'kev', op: 'eq', value: 'true' },
          { field: 'cvss', op: 'gte', value: '8' }
        ],
        actions: [
          { type: 'open_ecab', targetModule: 'itil-change-cab', detail: 'Create Emergency ECAB RFC for {{cveId}} on {{component}} (24h SLA)', trackSafe: false },
          { type: 'audit_alert', targetModule: 'itil-cve-security', detail: 'Generate CycloneDX VEX customer attestation draft & enable WAF rule', trackSafe: true }
        ],
        runCount: 2,
        lastRunAt: '2026-12-13T21:10:00.000Z'
      },
      {
        id: 'RUL-05',
        name: 'L3 Ping-Pong Anti-Bounce STO Lock (≥3 Hops)',
        description: 'Stops infinite L2↔L3 ticket bouncing by locking a Single-Threaded Owner (Part 39) and queuing a coaching calibration note.',
        category: 'Backlog / QA',
        enabled: true,
        trigger: 'ticket:reassigned',
        logic: 'AND',
        conditions: [
          { field: 'hopCount', op: 'gte', value: '3' }
        ],
        actions: [
          { type: 'lock_sto', targetModule: 'lead-backlog-groomer', detail: 'Lock Single-Threaded Owner on {{ticketId}} after {{hopCount}} hops', trackSafe: false },
          { type: 'audit_alert', targetModule: 'lead-qa-grader', detail: 'Flag handoff friction between {{fromTeam}} and {{toTeam}} for QA review', trackSafe: false }
        ],
        runCount: 4,
        lastRunAt: '2026-12-13T16:22:00.000Z'
      },
      {
        id: 'RUL-06',
        name: 'Production Config Drift GitOps Reconciler',
        description: 'Detects unauthorized out-of-band production drift and queues a Standard GitOps reconciliation change to restore golden state.',
        category: 'CMDB / GitOps',
        enabled: false,
        trigger: 'drift:detected',
        logic: 'AND',
        conditions: [
          { field: 'env', op: 'eq', value: 'production' },
          { field: 'severity', op: 'regex', value: 'high|critical' }
        ],
        actions: [
          { type: 'gitops_reconcile', targetModule: 'itil-drift-auditor', detail: 'Reconcile {{ciId}} ({{driftedKey}}: {{actual}} -> {{expected}}) via ArgoCD', trackSafe: false },
          { type: 'audit_alert', targetModule: 'itil-rbac-guard', detail: 'Record out-of-band config drift violation in OpsGuard audit log', trackSafe: false }
        ],
        runCount: 1,
        lastRunAt: '2026-12-12T14:05:00.000Z'
      }
    ];
  }

  /* ------------------------------------------------------------------------
     3. HOISTED RUNTIME STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busHooked = false;

  let store = {
    rules: buildDefaultRules(),
    logs: [
      {
        id: 'LOG-SEED-1',
        at: '2026-12-14T01:15:00.000Z',
        mode: 'LIVE',
        trigger: 'sla:warning',
        ruleId: 'RUL-02',
        ruleName: 'Enterprise SLA Breach Guard (<15m Remaining)',
        matched: true,
        latencyMs: 2,
        actionsExecuted: [
          'Bump #00491829 (Kinetix Health) to P1 & route to lowest-WIP L2/L3 specialist',
          'Log SLA escalation alert (<11m left) for Team Lead review'
        ]
      },
      {
        id: 'LOG-SEED-2',
        at: '2026-12-14T00:48:00.000Z',
        mode: 'LIVE',
        trigger: 'ticket:created',
        ruleId: 'RUL-03',
        ruleName: 'Okta SAML / SCIM 401 Instant KEDB Deflector',
        matched: true,
        latencyMs: 1,
        actionsExecuted: [
          'Attach Track B KB-102 (Okta NameID emailAddress check) to #00491834',
          'Send safe self-service SSO verification steps to Nordic Freight admin'
        ]
      }
    ],
    stats: {
      totalExecutions: 26,
      matchedExecutions: 22,
      dryRuns: 4,
      aiRulesGenerated: 0
    }
  };

  function createEmptyDraft() {
    return {
      editingId: '',
      name: '',
      description: '',
      category: 'Incident Mgmt',
      enabled: true,
      trigger: 'incident:p0_created',
      logic: 'AND',
      conditions: [{ field: 'severity', op: 'eq', value: 'P0' }],
      actions: [{ type: 'declare_mim', targetModule: 'itil-postmortem-studio', detail: 'Open MIM War Room for {{service}}', trackSafe: false }]
    };
  }

  const ui = {
    tab: 'pipelines',    // 'pipelines' | 'builder' | 'simulator' | 'audit'
    search: '',
    categoryFilter: 'ALL',
    statusFilter: 'ALL', // 'ALL' | 'ACTIVE' | 'PAUSED'
    // Builder state
    draft: createEmptyDraft(),
    aiPrompt: '',
    aiBusy: false,
    // Simulator state
    simPresetId: 'SIM-P0-WEBHOOK',
    simTrigger: 'incident:p0_created',
    simPayloadText: JSON.stringify(SIM_PRESETS[0].payload, null, 2),
    simMode: 'dryrun', // 'dryrun' | 'live'
    lastSimReport: null,
    // Audit filter
    auditFilter: 'ALL' // 'ALL' | 'LIVE' | 'DRY-RUN'
  };

  /* ------------------------------------------------------------------------
     4. SCOPED LIQUID-GLASS / LIGHT / DARK CSS (aut- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('aut-styles')) return;
    const style = document.createElement('style');
    style.id = 'aut-styles';
    style.textContent = `
      .aut-wrap { display: flex; flex-direction: column; gap: 18px; max-width: 1460px; margin: 0 auto; }
      .aut-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 20px 24px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .aut-header h2 { margin: 0 0 5px; font-size: 20px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .aut-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
      .aut-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      .aut-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 13px; }
      .aut-stat {
        padding: 15px 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim);
      }
      .aut-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .aut-stat-val { font-family: var(--font-display); font-size: 22px; font-weight: 800; margin: 4px 0 2px; }
      .aut-stat-sub { font-size: 11.5px; color: var(--text-secondary); }

      .aut-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .aut-tab {
        padding: 8px 15px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .aut-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .aut-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .aut-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden;
      }
      .aut-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 13px 18px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 13.5px; font-weight: 700;
      }
      .aut-card-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 13px; }

      /* === VISUAL FLOW PIPELINE NODES === */
      .aut-rule-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        border-left: 4px solid var(--accent-primary);
        box-shadow: var(--shadow-sm), var(--glass-rim);
        padding: 16px 18px; display: flex; flex-direction: column; gap: 12px;
        transition: border-color 150ms ease, transform 150ms var(--ease-spring);
      }
      .aut-rule-card.paused { border-left-color: var(--text-muted); opacity: 0.78; }
      .aut-rule-card:hover { border-color: var(--accent-primary); }

      .aut-flow {
        display: grid; grid-template-columns: minmax(190px, 0.9fr) auto minmax(220px, 1.05fr) auto minmax(260px, 1.35fr);
        gap: 10px; align-items: stretch;
      }
      .aut-node {
        padding: 11px 13px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 6px;
        min-width: 0;
      }
      .aut-node.trigger { border-top: 3px solid #f59e0b; }
      .aut-node.cond    { border-top: 3px solid #0ea5e9; }
      .aut-node.action  { border-top: 3px solid #10b981; }
      .aut-node-lbl {
        font-family: var(--font-mono); font-size: 10px; font-weight: 800;
        text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted);
      }
      .aut-arrow {
        display: flex; align-items: center; justify-content: center;
        font-family: var(--font-mono); font-weight: 900; font-size: 16px;
        color: var(--accent-primary); user-select: none; padding: 0 2px;
      }

      .aut-chip {
        display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px;
        border-radius: 8px; background: var(--bg-input); border: 1px solid var(--border-subtle);
        font-size: 11.5px; line-height: 1.35; word-break: break-word;
      }

      /* === CONTROLS & BADGES === */
      .aut-input, .aut-select, .aut-textarea {
        width: 100%; padding: 8px 11px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; outline: none; font-family: var(--font-sans);
      }
      .aut-textarea { min-height: 92px; resize: vertical; line-height: 1.5; font-family: var(--font-mono); font-size: 12px; }
      .aut-input:focus, .aut-select:focus, .aut-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.16);
      }

      .aut-btn {
        display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 9px;
        border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary);
        font-size: 12px; font-weight: 650; cursor: pointer; white-space: nowrap;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .aut-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .aut-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .aut-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; box-shadow: var(--accent-glow); }
      .aut-btn.ai { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; border-color: transparent; }
      .aut-btn.ok { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .aut-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.40); color: var(--status-crit); }
      .aut-btn.sm { padding: 4px 8px; font-size: 11px; border-radius: 7px; }

      .aut-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10.5px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .aut-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .aut-b-warn { background: rgba(245, 158, 11, 0.20); color: var(--status-warn); }
      .aut-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .aut-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .aut-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .aut-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      /* === TOGGLE SWITCH === */
      .aut-switch {
        position: relative; display: inline-flex; align-items: center; gap: 7px; cursor: pointer;
        font-family: var(--font-mono); font-size: 11px; font-weight: 700; user-select: none;
      }
      .aut-switch input { width: 16px; height: 16px; accent-color: var(--status-ok); cursor: pointer; }

      .aut-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; align-items: start; }
      .aut-cond-row { display: grid; grid-template-columns: 1fr 150px 1fr auto; gap: 8px; align-items: center; }
      .aut-act-row  { display: grid; grid-template-columns: 195px 175px 1fr auto; gap: 8px; align-items: center; }

      @media (max-width: 1060px) {
        .aut-flow { grid-template-columns: 1fr; gap: 6px; }
        .aut-arrow { transform: rotate(90deg); padding: 2px 0; font-size: 14px; }
        .aut-grid-2 { grid-template-columns: 1fr; }
      }
      @media (max-width: 760px) {
        .aut-header { padding: 15px; }
        .aut-header h2 { font-size: 17px; }
        .aut-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .aut-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .aut-tabs::-webkit-scrollbar { display: none; }
        .aut-tab { flex-shrink: 0; white-space: nowrap; }
        .aut-cond-row, .aut-act-row { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     5. PERSISTENCE & UTILITY HELPERS
     ------------------------------------------------------------------------ */
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function triggerLabel(id) {
    return TRIGGERS.find((t) => t.id === id)?.label || id;
  }

  function actionLabel(id) {
    return ACTION_TYPES.find((a) => a.id === id)?.label || id;
  }

  function interpolate(template, payload = {}) {
    return String(template || '').replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_, key) => {
      const val = getPath(payload, key);
      return val !== undefined && val !== null && val !== '' ? String(val) : `{{${key}}}`;
    });
  }

  function getPath(obj, path) {
    if (!obj || typeof obj !== 'object') return undefined;
    if (path in obj) return obj[path];
    return String(path || '').split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    let saved = null;
    if (window.OpsVault) {
      try { saved = await window.OpsVault.ns(VAULT_NS).get('automator_state_v1'); } catch {}
    }
    if (!saved) {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch {}
    }
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.rules) && saved.rules.length) store.rules = saved.rules;
      if (Array.isArray(saved.logs)) store.logs = saved.logs.slice(0, 80);
      if (saved.stats) store.stats = { ...store.stats, ...saved.stats };
    }
  }

  async function persist() {
    const payload = {
      rules: store.rules.slice(0, 60),
      logs: store.logs.slice(0, 80),
      stats: store.stats
    };
    try { localStorage.setItem(LS_KEY, JSON.stringify(payload)); } catch {}
    if (window.OpsVault) {
      try { await window.OpsVault.ns(VAULT_NS).set('automator_state_v1', payload, { pinned: true }); } catch {}
    }
  }

  /* ------------------------------------------------------------------------
     6. DETERMINISTIC RULE EVALUATION ENGINE (CONDITION TRACE + OPSBUS)
     ------------------------------------------------------------------------ */
  function evalCondition(cond, payload) {
    const rawActual = getPath(payload, cond.field);
    const actualStr = rawActual === undefined || rawActual === null ? '' : String(rawActual);
    const expectedStr = String(cond.value ?? '');
    let passed = false;

    switch (cond.op) {
      case 'eq':
        passed = actualStr.toLowerCase() === expectedStr.toLowerCase();
        break;
      case 'neq':
        passed = actualStr.toLowerCase() !== expectedStr.toLowerCase();
        break;
      case 'gte': {
        const a = parseFloat(actualStr);
        const b = parseFloat(expectedStr);
        passed = !Number.isNaN(a) && !Number.isNaN(b) && a >= b;
        break;
      }
      case 'lte': {
        const a = parseFloat(actualStr);
        const b = parseFloat(expectedStr);
        passed = !Number.isNaN(a) && !Number.isNaN(b) && a <= b;
        break;
      }
      case 'contains':
        passed = actualStr.toLowerCase().includes(expectedStr.toLowerCase());
        break;
      case 'regex':
        try { passed = new RegExp(expectedStr, 'i').test(actualStr); } catch { passed = false; }
        break;
      default:
        passed = false;
    }

    return {
      field: cond.field,
      op: cond.op,
      expected: expectedStr,
      actual: actualStr || '(missing)',
      passed
    };
  }

  function evaluateEvent(triggerId, payload = {}, opts = {}) {
    const t0 = performance.now();
    const dryRun = Boolean(opts.dryRun);
    const onlyRuleId = opts.ruleId || '';
    const includePaused = Boolean(opts.includePaused || onlyRuleId);

    const candidates = store.rules.filter((r) => {
      if (onlyRuleId) return r.id === onlyRuleId;
      if (!includePaused && !r.enabled) return false;
      return r.trigger === triggerId;
    });

    const ruleTraces = candidates.map((rule) => {
      const condTraces = (rule.conditions || []).map((c) => evalCondition(c, payload));
      const matched = condTraces.length === 0
        ? true
        : rule.logic === 'OR'
        ? condTraces.some((ct) => ct.passed)
        : condTraces.every((ct) => ct.passed);

      const resolvedActions = matched
        ? (rule.actions || []).map((a) => {
            const text = interpolate(a.detail, payload);
            const leaks = a.trackSafe && window.OpsKB?.scanPublicLeaks ? window.OpsKB.scanPublicLeaks(text) : [];
            return {
              type: a.type,
              label: actionLabel(a.type),
              targetModule: a.targetModule || '',
              text,
              trackSafe: Boolean(a.trackSafe),
              leakCount: leaks.length
            };
          })
        : [];

      const latencyMs = Math.max(1, Math.round(performance.now() - t0));

      if (matched) {
        if (!dryRun) {
          rule.runCount = Number(rule.runCount || 0) + 1;
          rule.lastRunAt = new Date().toISOString();
          store.stats.totalExecutions++;
          store.stats.matchedExecutions++;
        } else {
          store.stats.dryRuns++;
        }

        store.logs.unshift({
          id: 'LOG-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          at: new Date().toISOString(),
          mode: dryRun ? 'DRY-RUN' : 'LIVE',
          trigger: triggerId,
          ruleId: rule.id,
          ruleName: rule.name,
          matched: true,
          latencyMs,
          actionsExecuted: resolvedActions.map((a) => a.text)
        });
        store.logs = store.logs.slice(0, 80);

        if (!dryRun) {
          resolvedActions.forEach((act) => dispatchLiveAction(act, triggerId, payload, rule));
          window.OpsGuard?.log?.(
            'automator:rule_fired',
            `Rule ${rule.id} ("${rule.name}") fired on ${triggerId} -> ${resolvedActions.length} action(s).`,
            'info'
          );
          window.OpsBus?.emit?.('automator:rule_fired', {
            ruleId: rule.id,
            ruleName: rule.name,
            trigger: triggerId,
            actions: resolvedActions
          });
        }
      }

      return {
        ruleId: rule.id,
        ruleName: rule.name,
        enabled: rule.enabled,
        logic: rule.logic,
        matched,
        latencyMs,
        condTraces,
        resolvedActions
      };
    });

    persist();

    return {
      trigger: triggerId,
      mode: dryRun ? 'DRY-RUN' : 'LIVE',
      at: new Date().toISOString(),
      evaluatedCount: ruleTraces.length,
      matchedCount: ruleTraces.filter((r) => r.matched).length,
      totalLatencyMs: Math.max(1, Math.round(performance.now() - t0)),
      traces: ruleTraces
    };
  }

  function dispatchLiveAction(action, triggerId, payload, rule) {
    if (!action) return;
    if (action.type === 'audit_alert') {
      window.OpsGuard?.log?.('automator:security_alert', `${rule.id}: ${action.text}`, 'warn');
    } else if (action.type === 'open_ecab' && window.OpsVault) {
      const refId = `AUT-${rule.id}-${payload.caseId || payload.cveId || payload.service || 'live'}`;
      window.OpsVault.ns('itil_cab_bridge').get('draft_rfcs').then((existing) => {
        const list = Array.isArray(existing) ? existing.slice() : [];
        if (!list.some((d) => d.problemId === refId)) {
          list.unshift({
            problemId: refId,
            title: `[AUTOMATOR RFC] ${rule.name}`,
            service: String(payload.service || 'svc-edge-gateway'),
            priority: String(payload.severity || payload.priority || 'P1'),
            implementationPlan: action.text,
            rollbackPlan: 'Revert automated trigger change cleanly and verify telemetry.',
            requestedBy: 'OpsAutomator (' + rule.id + ')',
            createdAt: new Date().toISOString()
          });
          return window.OpsVault.ns('itil_cab_bridge').set('draft_rfcs', list.slice(0, 30));
        }
        return null;
      }).catch(() => {});
      window.OpsBus?.emit?.('cab:draft_rfc_queued', { ruleId: rule.id, trigger: triggerId, action });
    } else if (action.type === 'escalate_prio' && window.OpsTickets?.update) {
      const targetId = payload.caseId || payload.ticketId || payload.id;
      if (targetId && window.OpsTickets.getById?.(targetId)) {
        window.OpsTickets.update(targetId, { priority: 'P1' });
      }
      window.OpsBus?.emit?.('ticket:escalated', { ruleId: rule.id, ticketId: targetId || null, action });
    }
    if (action.type === 'slo_freeze') window.OpsBus?.emit?.('slo:enforce_freeze', { ruleId: rule.id, service: payload.service, detail: action.text });
    if (action.type === 'declare_mim') window.OpsBus?.emit?.('mim:auto_escalate', { ruleId: rule.id, payload, detail: action.text });
    if (action.type === 'lock_sto') window.OpsBus?.emit?.('backlog:lock_sto', { ruleId: rule.id, payload, detail: action.text });
    window.OpsBus?.emit?.(`automator:action:${action.type}`, { ruleId: rule.id, trigger: triggerId, payload, action });
  }

  function hookLiveOpsBus() {
    if (busHooked || !window.OpsBus) return;
    const onFn = window.OpsBus.on || window.OpsBus.subscribe;
    if (typeof onFn !== 'function') return;
    busHooked = true;
    TRIGGERS.forEach((tr) => {
      try {
        onFn.call(window.OpsBus, tr.id, (payload) => {
          evaluateEvent(tr.id, payload || {}, { dryRun: false });
          if (activeContainer && ui.tab === 'audit') renderUI(activeCtx);
        });
      } catch {}
    });
  }

  /* ------------------------------------------------------------------------
     7. AI NATURAL-LANGUAGE-TO-RULE COMPILER (OpsAI + DETERMINISTIC FALLBACK)
     ------------------------------------------------------------------------ */
  function compileRuleOffline(promptText) {
    const t = String(promptText || '').trim();
    const low = t.toLowerCase();

    let trigger = 'ticket:created';
    let category = 'Service Desk';
    if (/p0|outage|war room|major incident|504/.test(low)) { trigger = 'incident:p0_created'; category = 'Incident Mgmt'; }
    else if (/sla|breach|minutes|remaining/.test(low)) { trigger = 'sla:warning'; category = 'SLM / SLAs'; }
    else if (/cve|kev|cvss|security|vulnerability|envoy/.test(low)) { trigger = 'cve:kev_detected'; category = 'InfoSec / CAB'; }
    else if (/drift|gitops|terraform|argocd/.test(low)) { trigger = 'drift:detected'; category = 'CMDB / GitOps'; }
    else if (/hop|bounce|ping-?pong|reassign/.test(low)) { trigger = 'ticket:reassigned'; category = 'Backlog / QA'; }
    else if (/slo|error budget|burn rate/.test(low)) { trigger = 'slo:budget_low'; category = 'Observability'; }

    const conditions = [];
    if (/enterprise|vip/.test(low)) conditions.push({ field: 'tier', op: 'eq', value: 'Enterprise' });
    if (/p0/.test(low)) conditions.push({ field: 'severity', op: 'eq', value: 'P0' });
    else if (/p1/.test(low)) conditions.push({ field: 'priority', op: 'eq', value: 'P1' });
    const hopMatch = low.match(/(\d+)\s*\+?\s*hops?/);
    if (hopMatch) conditions.push({ field: 'hopCount', op: 'gte', value: hopMatch[1] });
    const minMatch = low.match(/(\d+)\s*(?:m|min|mins|minutes)/);
    if (minMatch) conditions.push({ field: 'minsRemaining', op: 'lte', value: minMatch[1] });
    const cvssMatch = low.match(/cvss\s*(?:>=|>|above)?\s*(\d+(?:\.\d+)?)/);
    if (cvssMatch) conditions.push({ field: 'cvss', op: 'gte', value: cvssMatch[1] });
    if (/saml|okta|401/.test(low)) conditions.push({ field: 'summary', op: 'contains', value: 'SAML' });
    if (!conditions.length) conditions.push({ field: 'summary', op: 'contains', value: t.split(/\s+/).slice(0, 2).join(' ') || 'urgent' });

    const actions = [];
    if (/war room|mim|swarm/.test(low)) actions.push({ type: 'declare_mim', targetModule: 'itil-postmortem-studio', detail: 'Declare MIM War Room & assign ICS roles', trackSafe: false });
    if (/sto|single-?threaded|owner|lock/.test(low)) actions.push({ type: 'lock_sto', targetModule: 'lead-backlog-groomer', detail: 'Lock Single-Threaded Owner on {{ticketId}}', trackSafe: false });
    if (/freeze|slo/.test(low)) actions.push({ type: 'slo_freeze', targetModule: 'obs-slo-budget', detail: 'Enforce SLO Feature Freeze immediately', trackSafe: false });
    if (/ecab|cab|rfc|patch/.test(low)) actions.push({ type: 'open_ecab', targetModule: 'itil-change-cab', detail: 'Open Emergency ECAB RFC for rapid remediation', trackSafe: false });
    if (/kedb|kb|deflect|workaround/.test(low)) actions.push({ type: 'attach_kedb', targetModule: 'kb-sop-studio', detail: 'Attach verified Track B KB / KEDB workaround', trackSafe: true });
    if (/rollback|gitops|reconcile/.test(low)) actions.push({ type: 'gitops_reconcile', targetModule: 'itil-drift-auditor', detail: 'Trigger GitOps baseline reconciliation', trackSafe: false });
    if (/notify|comms|customer|exec|lead|escalate/.test(low)) actions.push({ type: 'post_comms', targetModule: 'sys-floating-copilot', detail: 'Draft Track B executive notification for {{account}}', trackSafe: true });
    if (!actions.length) actions.push({ type: 'escalate_prio', targetModule: 'lead-load-balancer', detail: 'Escalate & route case to on-call lead', trackSafe: false });

    return {
      editingId: '',
      name: t.length > 52 ? t.slice(0, 52).trim() + '…' : (t || 'Custom ITIL Automation Rule'),
      description: `Compiled from prompt: "${t}"`,
      category,
      enabled: true,
      trigger,
      logic: /\bor\b/i.test(t) ? 'OR' : 'AND',
      conditions,
      actions
    };
  }

  async function generateRuleFromPrompt(promptText) {
    const clean = String(promptText || '').trim();
    if (!clean) return null;

    if (window.OpsAI?.ask) {
      try {
        const res = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Return ONLY valid raw JSON (no markdown fences) for an ITIL v4 automation rule matching this request: "${clean}".
Schema:
{"name":"short title","description":"1 sentence","category":"Incident Mgmt|SLM / SLAs|Service Desk|InfoSec / CAB|Backlog / QA|CMDB / GitOps","trigger":"${TRIGGERS.map((x) => x.id).join('|')}","logic":"AND|OR","conditions":[{"field":"severity","op":"eq|neq|gte|lte|contains|regex","value":"P0"}],"actions":[{"type":"${ACTION_TYPES.map((x) => x.id).join('|')}","targetModule":"itil-postmortem-studio","detail":"action text","trackSafe":false}]}`
        });
        const raw = String(res?.text || '').trim();
        const match = raw.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed?.name && parsed?.trigger && Array.isArray(parsed.actions) && parsed.actions.length) {
            store.stats.aiRulesGenerated++;
            return {
              editingId: '',
              name: String(parsed.name).slice(0, 72),
              description: String(parsed.description || clean),
              category: String(parsed.category || 'Incident Mgmt'),
              enabled: true,
              trigger: TRIGGERS.some((x) => x.id === parsed.trigger) ? parsed.trigger : 'ticket:created',
              logic: parsed.logic === 'OR' ? 'OR' : 'AND',
              conditions: (Array.isArray(parsed.conditions) && parsed.conditions.length ? parsed.conditions : [{ field: 'summary', op: 'contains', value: 'urgent' }]).slice(0, 6),
              actions: parsed.actions.slice(0, 5).map((a) => ({
                type: ACTION_TYPES.some((x) => x.id === a.type) ? a.type : 'audit_alert',
                targetModule: String(a.targetModule || 'itil-ticket-queue'),
                detail: String(a.detail || 'Execute ITIL action'),
                trackSafe: Boolean(a.trackSafe)
              }))
            };
          }
        }
      } catch {}
    }

    store.stats.aiRulesGenerated++;
    return compileRuleOffline(clean);
  }

  /* ------------------------------------------------------------------------
     8. YAML & JSON EXPORTERS
     ------------------------------------------------------------------------ */
  function exportYaml() {
    const lines = [
      '# OpsCommand 360 — Visual ITIL Rule Automator (GitOps Ruleset Export)',
      `# Exported: ${new Date().toISOString()}`,
      'version: "1.0"',
      'rules:'
    ];
    store.rules.forEach((r) => {
      lines.push(
        `  - id: "${r.id}"`,
        `    name: "${String(r.name).replace(/"/g, '\\"')}"`,
        `    category: "${r.category}"`,
        `    enabled: ${Boolean(r.enabled)}`,
        `    trigger: "${r.trigger}"`,
        `    logic: "${r.logic || 'AND'}"`,
        `    conditions:`
      );
      (r.conditions || []).forEach((c) => {
        lines.push(`      - { field: "${c.field}", op: "${c.op}", value: "${String(c.value).replace(/"/g, '\\"')}" }`);
      });
      lines.push(`    actions:`);
      (r.actions || []).forEach((a) => {
        lines.push(`      - type: "${a.type}"`);
        lines.push(`        targetModule: "${a.targetModule || ''}"`);
        lines.push(`        trackSafe: ${Boolean(a.trackSafe)}`);
        lines.push(`        detail: "${String(a.detail).replace(/"/g, '\\"')}"`);
      });
    });
    return lines.join('\n');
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

  /* ------------------------------------------------------------------------
     9. FULL-PAGE UI RENDERER (4 INTERACTIVE TABS)
     ------------------------------------------------------------------------ */
  function canEditRules() {
    const user = window.OpsModules?.getUser?.() || window.OpsAuth?.getUser?.();
    if (!user || user.role !== 'lead') return false;
    return window.OpsGuard ? window.OpsGuard.can('ticket:bulk_actions') : true;
  }

  function guardRuleMutation(ctx, perm = 'ticket:bulk_actions') {
    if (window.OpsGuard?.guardAction) {
      if (window.OpsGuard.guardAction(perm, 'Modify or broadcast automation rules')) return true;
    } else if (canEditRules()) {
      return true;
    }
    ctx?.toast?.('🔒 Read-only: only Team Lead can modify or broadcast automation rules.');
    return false;
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const isReadOnly = !canEditRules();
    const activeRules = store.rules.filter((r) => r.enabled).length;
    const totalRules = store.rules.length;
    const matchRate = store.stats.totalExecutions
      ? Math.round((store.stats.matchedExecutions / store.stats.totalExecutions) * 100)
      : 100;

    activeContainer.innerHTML = `
      <div class="aut-wrap">
        <!-- HEADER -->
        <section class="aut-header">
          <div>
            <h2>
              🔗 Visual ITIL Rule Automator
              <span class="aut-badge aut-b-info">HUB 8 • 2/5 LIVE</span>
              <span class="aut-badge aut-b-ok">${activeRules}/${totalRules} RULES ARMED</span>
            </h2>
            <p>Build event-driven ITIL v4 &amp; SRE automation pipelines visually (<strong>Trigger → Conditions → Actions</strong>), test live payloads in Sandbox, and export GitOps YAML rulesets.</p>
          </div>
          <div class="aut-toolbar">
            <button type="button" class="btn-secondary" id="autExportYamlBtn">⬇ Rules .yaml</button>
            <button type="button" class="btn-secondary" id="autExportJsonBtn">⬇ Backup .json</button>
            <label class="btn-secondary" style="${isReadOnly ? 'opacity:0.5;cursor:not-allowed;' : 'cursor:pointer;'}display:inline-flex;align-items:center;gap:6px;" ${isReadOnly ? 'title="Team Lead only"' : ''}>
              📥 Import .json
              <input type="file" id="autImportJsonInp" accept=".json" hidden ${isReadOnly ? 'disabled' : ''} />
            </label>
            <button type="button" class="btn-primary" id="autNewRuleBtn" ${isReadOnly ? 'disabled title="Team Lead only"' : ''}>➕ New Visual Rule</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="aut-stats">
          <div class="aut-stat">
            <div class="aut-stat-lbl">Active Pipelines</div>
            <div class="aut-stat-val" style="color:var(--status-ok);">${activeRules} / ${totalRules}</div>
            <div class="aut-stat-sub">Bound to live OpsBus channels</div>
          </div>
          <div class="aut-stat">
            <div class="aut-stat-lbl">Live Rule Runs</div>
            <div class="aut-stat-val" style="color:var(--accent-primary);">${store.stats.totalExecutions}</div>
            <div class="aut-stat-sub">${matchRate}% match precision</div>
          </div>
          <div class="aut-stat">
            <div class="aut-stat-lbl">Sandbox Dry-Runs</div>
            <div class="aut-stat-val">${store.stats.dryRuns}</div>
            <div class="aut-stat-sub">Zero-risk pre-flight checks</div>
          </div>
          <div class="aut-stat">
            <div class="aut-stat-lbl">Audit Log Events</div>
            <div class="aut-stat-val">${store.logs.length}</div>
            <div class="aut-stat-sub">Synced with Part 05 OpsGuard</div>
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="aut-tabs">
          <button type="button" class="aut-tab ${ui.tab === 'pipelines' ? 'active' : ''}" data-aut-tab="pipelines">🔗 Visual Pipelines (${totalRules})</button>
          <button type="button" class="aut-tab ${ui.tab === 'builder' ? 'active' : ''}" data-aut-tab="builder">🛠️ ${ui.draft.editingId ? 'Edit Rule' : 'Visual Rule Builder'}</button>
          <button type="button" class="aut-tab ${ui.tab === 'simulator' ? 'active' : ''}" data-aut-tab="simulator">🧪 Event Simulator &amp; Dry-Run</button>
          <button type="button" class="aut-tab ${ui.tab === 'audit' ? 'active' : ''}" data-aut-tab="audit">📜 Execution Audit Log (${store.logs.length})</button>
        </div>

        ${ui.tab === 'pipelines' ? renderPipelinesTab() : ''}
        ${ui.tab === 'builder' ? renderBuilderTab() : ''}
        ${ui.tab === 'simulator' ? renderSimulatorTab() : ''}
        ${ui.tab === 'audit' ? renderAuditTab() : ''}
      </div>
    `;

    wireEvents(ctx);
  }

  /* ------------------------------------------------------------------------
     TAB 1: VISUAL RULE PIPELINES
     ------------------------------------------------------------------------ */
  function renderPipelinesTab() {
    const categories = ['ALL', ...Array.from(new Set(store.rules.map((r) => r.category).filter(Boolean)))];
    const q = ui.search.trim().toLowerCase();

    const filtered = store.rules.filter((r) => {
      if (ui.categoryFilter !== 'ALL' && r.category !== ui.categoryFilter) return false;
      if (ui.statusFilter === 'ACTIVE' && !r.enabled) return false;
      if (ui.statusFilter === 'PAUSED' && r.enabled) return false;
      if (q) {
        const hay = `${r.id} ${r.name} ${r.description} ${r.category} ${r.trigger} ${(r.actions || []).map((a) => a.detail).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <!-- FILTER BAR -->
        <section class="aut-card" style="padding:13px 16px;">
          <div style="display:flex;flex-wrap:wrap;gap:9px;align-items:center;">
            <input type="search" id="autSearchInp" class="aut-input" style="flex:1;min-width:210px;" value="${esc(ui.search)}" placeholder="Search rules by ID, trigger, ITIL practice, or action..." />
            <select id="autCatSel" class="aut-select" style="width:auto;min-width:155px;">
              ${categories.map((c) => `<option value="${esc(c)}" ${ui.categoryFilter === c ? 'selected' : ''}>${c === 'ALL' ? 'All Categories' : esc(c)}</option>`).join('')}
            </select>
            <select id="autStatusSel" class="aut-select" style="width:auto;min-width:130px;">
              <option value="ALL" ${ui.statusFilter === 'ALL' ? 'selected' : ''}>All Statuses</option>
              <option value="ACTIVE" ${ui.statusFilter === 'ACTIVE' ? 'selected' : ''}>Active Only</option>
              <option value="PAUSED" ${ui.statusFilter === 'PAUSED' ? 'selected' : ''}>Paused Only</option>
            </select>
            <button type="button" class="aut-btn sm" id="autRestoreDefaultsBtn" ${canEditRules() ? '' : 'disabled title="Team Lead only"'}>↺ Restore 6 Defaults</button>
          </div>
        </section>

        ${filtered.length ? filtered.map((r) => renderRulePipelineCard(r)).join('') : `
          <section class="aut-card" style="padding:36px;text-align:center;">
            <div style="font-size:28px;margin-bottom:6px;">🔎</div>
            <strong>No automation rules match your filter</strong>
          </section>
        `}
      </div>
    `;
  }

  function renderRulePipelineCard(r) {
    return `
      <article class="aut-rule-card ${r.enabled ? '' : 'paused'}">
        <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px;">
          <div style="flex:1;min-width:230px;">
            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px;">
              <span class="aut-badge aut-b-info">${esc(r.id)}</span>
              <span class="aut-badge aut-b-muted">${esc(r.category)}</span>
              <span class="aut-badge ${r.enabled ? 'aut-b-ok' : 'aut-b-warn'}">${r.enabled ? '● ARMED' : '⏸ PAUSED'}</span>
              <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);">
                Fired ${Number(r.runCount || 0)}× ${r.lastRunAt ? `• Last: ${new Date(r.lastRunAt).toLocaleString()}` : ''}
              </span>
            </div>
            <h3 style="margin:0 0 3px;font-size:15.5px;font-weight:800;">${esc(r.name)}</h3>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.45;">${esc(r.description)}</div>
          </div>

          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
            <label class="aut-switch" title="Enable or pause this rule">
              <input type="checkbox" data-rule-toggle="${esc(r.id)}" ${r.enabled ? 'checked' : ''} ${canEditRules() ? '' : 'disabled'} />
              <span>${r.enabled ? 'ON' : 'OFF'}</span>
            </label>
            <button type="button" class="aut-btn ok sm" data-rule-dryrun="${esc(r.id)}">▶ Dry-Run</button>
            <button type="button" class="aut-btn sm" data-rule-edit="${esc(r.id)}">${canEditRules() ? '✏️ Edit' : '👁 View'}</button>
            <button type="button" class="aut-btn sm" data-rule-clone="${esc(r.id)}" ${canEditRules() ? '' : 'disabled title="Team Lead only"'}>📋 Clone</button>
            <button type="button" class="aut-btn danger sm" data-rule-del="${esc(r.id)}" title="Delete rule" ${canEditRules() ? '' : 'disabled'}>🗑</button>
          </div>
        </div>

        <!-- VISUAL 3-STAGE FLOW: TRIGGER -> CONDITIONS -> ACTIONS -->
        <div class="aut-flow">
          <div class="aut-node trigger">
            <span class="aut-node-lbl">⚡ 1. Trigger Event</span>
            <strong style="font-size:12.5px;">${esc(triggerLabel(r.trigger))}</strong>
            <code style="font-size:10.5px;color:var(--text-muted);">OpsBus: ${esc(r.trigger)}</code>
          </div>

          <div class="aut-arrow">──▶</div>

          <div class="aut-node cond">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="aut-node-lbl">🔍 2. Conditions (${(r.conditions || []).length})</span>
              <span class="aut-badge aut-b-info" style="font-size:9.5px;padding:1px 6px;">MATCH ${esc(r.logic || 'AND')}</span>
            </div>
            ${(r.conditions || []).length ? r.conditions.map((c) => `
              <div class="aut-chip">
                <code style="color:var(--accent-primary);font-weight:700;">${esc(c.field)}</code>
                <span style="color:var(--text-muted);">${esc(c.op)}</span>
                <strong>"${esc(c.value)}"</strong>
              </div>
            `).join('') : `<span style="font-size:11.5px;color:var(--text-muted);">Always matches (unconditional)</span>`}
          </div>

          <div class="aut-arrow">──▶</div>

          <div class="aut-node action">
            <span class="aut-node-lbl">🚀 3. Actions Pipeline (${(r.actions || []).length})</span>
            ${(r.actions || []).map((a, idx) => `
              <div class="aut-chip" style="justify-content:space-between;">
                <span>
                  <strong style="color:var(--status-ok);">${idx + 1}.</strong>
                  <strong>${esc(actionLabel(a.type))}:</strong>
                  ${esc(a.detail)}
                </span>
                ${a.trackSafe ? '<span class="aut-badge aut-b-ok" style="font-size:9px;padding:1px 5px;flex-shrink:0;">TRACK B</span>' : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </article>
    `;
  }

  /* ------------------------------------------------------------------------
     TAB 2: VISUAL RULE BUILDER + AI NATURAL-LANGUAGE COMPILER
     ------------------------------------------------------------------------ */
  function renderBuilderTab() {
    const d = ui.draft;
    const modOpts = window.OpsModules?.manifest || [];

    return `
      <div style="display:flex;flex-direction:column;gap:15px;">
        <!-- AI NATURAL-LANGUAGE COMPILER BAR -->
        <section class="aut-card" style="border-color:rgba(99,102,241,0.45);">
          <div class="aut-card-head">
            <span>✨ AI Natural-Language Rule Compiler</span>
            <span class="aut-badge aut-b-ai">Describe in English → Visual Pipeline</span>
          </div>
          <div class="aut-card-body">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="autAiPromptInp" class="aut-input" style="flex:1;min-width:230px;" value="${esc(ui.aiPrompt)}" placeholder='e.g. "When an Enterprise P1 ticket has 3+ hops, lock STO and notify the Team Lead"' ${ui.aiBusy ? 'disabled' : ''} />
              <button type="button" class="aut-btn ai" id="autAiCompileBtn" ${ui.aiBusy ? 'disabled' : ''}>
                ${ui.aiBusy ? '⏳ Compiling...' : '✨ Compile Into Builder'}
              </button>
            </div>
          </div>
        </section>

        <!-- CORE METADATA & TRIGGER -->
        <section class="aut-card">
          <div class="aut-card-head">
            <span>🛠️ ${d.editingId ? `Editing Rule ${esc(d.editingId)}` : 'Step 1 — Rule Identity & Trigger Event'}</span>
            <div style="display:flex;gap:6px;">
              <button type="button" class="aut-btn sm" id="autResetDraftBtn">↺ Reset Form</button>
              <button type="button" class="aut-btn primary sm" id="autSaveRuleBtn" ${canEditRules() ? '' : 'disabled title="Team Lead only"'}>💾 ${d.editingId ? 'Update Rule' : 'Save & Activate Rule'}</button>
            </div>
          </div>
          <div class="aut-card-body">
            <div class="aut-grid-2">
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Rule Name *</label>
                <input type="text" id="autDraftName" class="aut-input" value="${esc(d.name)}" placeholder="e.g. Critical DB Pool Exhaustion Swarm" />
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">ITIL Category</label>
                  <select id="autDraftCat" class="aut-select">
                    ${['Incident Mgmt', 'SLM / SLAs', 'Service Desk', 'InfoSec / CAB', 'Backlog / QA', 'CMDB / GitOps', 'Observability', 'OpsAcademy'].map((c) =>
                      `<option value="${esc(c)}" ${d.category === c ? 'selected' : ''}>${esc(c)}</option>`
                    ).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Trigger Event *</label>
                  <select id="autDraftTrigger" class="aut-select">
                    ${TRIGGERS.map((t) => `<option value="${esc(t.id)}" ${d.trigger === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>

            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Description</label>
              <input type="text" id="autDraftDesc" class="aut-input" value="${esc(d.description)}" placeholder="Explain what operational risk this rule automates..." />
            </div>

            <!-- STEP 2: CONDITIONS -->
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:12.5px;color:var(--accent-primary);">🔍 Step 2 — Matching Conditions</strong>
                <div style="display:flex;gap:6px;align-items:center;">
                  <select id="autDraftLogic" class="aut-select" style="width:auto;padding:4px 8px;font-size:11.5px;">
                    <option value="AND" ${d.logic === 'AND' ? 'selected' : ''}>Match ALL (AND)</option>
                    <option value="OR" ${d.logic === 'OR' ? 'selected' : ''}>Match ANY (OR)</option>
                  </select>
                  <button type="button" class="aut-btn sm" id="autAddCondBtn">+ Add Condition</button>
                </div>
              </div>

              ${d.conditions.map((c, idx) => `
                <div class="aut-cond-row">
                  <input type="text" class="aut-input" data-c-field="${idx}" value="${esc(c.field)}" placeholder="Payload field (e.g. severity, tier, hopCount)" />
                  <select class="aut-select" data-c-op="${idx}">
                    ${OPERATORS.map((o) => `<option value="${o.id}" ${c.op === o.id ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                  </select>
                  <input type="text" class="aut-input" data-c-val="${idx}" value="${esc(c.value)}" placeholder="Expected value (e.g. P0, 15, SAML)" />
                  <button type="button" class="aut-btn danger sm" data-c-del="${idx}" title="Remove condition">✕</button>
                </div>
              `).join('')}
            </div>

            <!-- STEP 3: ACTIONS -->
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-size:12.5px;color:var(--status-ok);">🚀 Step 3 — Ordered Actions Pipeline (Supports <code>{{field}}</code> variables)</strong>
                <button type="button" class="aut-btn sm" id="autAddActBtn">+ Add Action</button>
              </div>

              ${d.actions.map((a, idx) => `
                <div class="aut-act-row">
                  <select class="aut-select" data-a-type="${idx}">
                    ${ACTION_TYPES.map((at) => `<option value="${at.id}" ${a.type === at.id ? 'selected' : ''}>${esc(at.label)}</option>`).join('')}
                  </select>
                  <select class="aut-select" data-a-mod="${idx}">
                    <option value="">Target Module (opt)</option>
                    ${modOpts.map((m) => `<option value="${esc(m.id)}" ${a.targetModule === m.id ? 'selected' : ''}>P${esc(m.part)}: ${esc(m.id)}</option>`).join('')}
                  </select>
                  <input type="text" class="aut-input" data-a-detail="${idx}" value="${esc(a.detail)}" placeholder="Action payload (e.g. Escalate {{ticketId}} for {{account}})" />
                  <div style="display:flex;gap:5px;align-items:center;">
                    <label style="font-size:10.5px;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;cursor:pointer;" title="Run Track B Customer-Safe leak check">
                      <input type="checkbox" data-a-safe="${idx}" ${a.trackSafe ? 'checked' : ''} /> Safe
                    </label>
                    <button type="button" class="aut-btn danger sm" data-a-del="${idx}" title="Remove action">✕</button>
                  </div>
                </div>
              `).join('')}
            </div>

            <!-- LIVE VISUAL PREVIEW -->
            <div style="padding-top:4px;">
              <div style="font-family:var(--font-mono);font-size:10.5px;font-weight:800;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;">Live Pipeline Preview</div>
              <div class="aut-flow">
                <div class="aut-node trigger">
                  <span class="aut-node-lbl">⚡ Trigger</span>
                  <strong style="font-size:12px;">${esc(triggerLabel(d.trigger))}</strong>
                </div>
                <div class="aut-arrow">──▶</div>
                <div class="aut-node cond">
                  <span class="aut-node-lbl">🔍 Conditions (${esc(d.logic)})</span>
                  ${d.conditions.map((c) => `<div class="aut-chip"><code>${esc(c.field || '?')}</code> ${esc(c.op)} <strong>"${esc(c.value)}"</strong></div>`).join('')}
                </div>
                <div class="aut-arrow">──▶</div>
                <div class="aut-node action">
                  <span class="aut-node-lbl">🚀 Actions (${d.actions.length})</span>
                  ${d.actions.map((a, i) => `<div class="aut-chip"><strong>${i + 1}.</strong> ${esc(actionLabel(a.type))}: ${esc(a.detail || '…')}</div>`).join('')}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TAB 3: LIVE EVENT SIMULATOR & DRY-RUN LAB
     ------------------------------------------------------------------------ */
  function renderSimulatorTab() {
    const rep = ui.lastSimReport;
    return `
      <div class="aut-grid-2">
        <!-- LEFT: PAYLOAD COMPOSER -->
        <section class="aut-card">
          <div class="aut-card-head">
            <span>🧪 Event Payload Injector</span>
            <span class="aut-badge ${ui.simMode === 'live' ? 'aut-b-crit' : 'aut-b-ok'}">${ui.simMode === 'live' ? 'LIVE OPSBUS MODE' : 'SAFE DRY-RUN'}</span>
          </div>
          <div class="aut-card-body">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Load Realistic Incident / ITIL Preset</label>
              <select id="autSimPresetSel" class="aut-select">
                ${SIM_PRESETS.map((p) => `<option value="${esc(p.id)}" ${ui.simPresetId === p.id ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
              </select>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Event Trigger Channel</label>
                <select id="autSimTriggerSel" class="aut-select">
                  ${TRIGGERS.map((t) => `<option value="${esc(t.id)}" ${ui.simTrigger === t.id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Execution Mode</label>
                <select id="autSimModeSel" class="aut-select">
                  <option value="dryrun" ${ui.simMode === 'dryrun' ? 'selected' : ''}>Safe Dry-Run (Sandbox Trace)</option>
                  <option value="live" ${ui.simMode === 'live' ? 'selected' : ''}>Live OpsBus Broadcast + Audit</option>
                </select>
              </div>
            </div>

            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Event JSON Payload</label>
              <textarea id="autSimPayloadArea" class="aut-textarea" style="min-height:190px;">${esc(ui.simPayloadText)}</textarea>
            </div>

            <div style="display:flex;justify-content:flex-end;gap:8px;">
              <button type="button" class="btn-primary" id="autFireSimBtn">
                ${ui.simMode === 'live' ? '⚡ Broadcast Live Event' : '▶ Run Dry-Run Trace'}
              </button>
            </div>
          </div>
        </section>

        <!-- RIGHT: STEP-BY-STEP CONDITION & ACTION TRACE -->
        <section class="aut-card">
          <div class="aut-card-head">
            <span>🔬 Live Evaluation Trace</span>
            ${rep ? `<span class="aut-badge ${rep.matchedCount ? 'aut-b-ok' : 'aut-b-warn'}">${rep.matchedCount}/${rep.evaluatedCount} MATCHED • ${rep.totalLatencyMs}ms</span>` : '<span class="aut-badge aut-b-muted">READY</span>'}
          </div>
          <div class="aut-card-body">
            ${!rep ? `
              <div style="padding:36px 14px;text-align:center;color:var(--text-muted);font-size:12.5px;">
                Pick a preset on the left and click <strong>▶ Run Dry-Run Trace</strong> to inspect exact per-condition evaluation and interpolated actions.
              </div>
            ` : rep.traces.length === 0 ? `
              <div style="padding:24px;text-align:center;color:var(--text-secondary);font-size:12.5px;">
                No active rules are listening on <code>${esc(rep.trigger)}</code>. Enable a rule or create one in the Visual Rule Builder.
              </div>
            ` : rep.traces.map((tr) => `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid ${tr.matched ? 'var(--status-ok)' : 'var(--border-subtle)'};display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:13px;">${esc(tr.ruleId)}: ${esc(tr.ruleName)}</strong>
                  <span class="aut-badge ${tr.matched ? 'aut-b-ok' : 'aut-b-crit'}">${tr.matched ? '✓ MATCHED' : '✕ SKIPPED'} (${esc(tr.logic)})</span>
                </div>

                <div style="display:flex;flex-direction:column;gap:4px;">
                  ${tr.condTraces.map((ct) => `
                    <div class="aut-chip" style="justify-content:space-between;border-color:${ct.passed ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'};">
                      <span><code>${esc(ct.field)}</code> = <strong>${esc(ct.actual)}</strong> <span style="color:var(--text-muted);">(${esc(ct.op)} "${esc(ct.expected)}")</span></span>
                      <span style="font-weight:800;color:${ct.passed ? 'var(--status-ok)' : 'var(--status-crit)'};">${ct.passed ? 'PASS' : 'FAIL'}</span>
                    </div>
                  `).join('')}
                </div>

                ${tr.matched ? `
                  <div style="padding-top:6px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:5px;">
                    <span style="font-family:var(--font-mono);font-size:10px;font-weight:800;color:var(--status-ok);">RESOLVED ACTIONS EXECUTED:</span>
                    ${tr.resolvedActions.map((a, i) => `
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding:6px 9px;border-radius:8px;background:var(--bg-input);">
                        <span><strong>${i + 1}. ${esc(a.label)}:</strong> ${esc(a.text)} ${a.leakCount ? '<span class="aut-badge aut-b-crit">⚠️ LEAK GUARD</span>' : ''}</span>
                        ${a.targetModule ? `<button type="button" class="aut-btn sm" data-aut-jump="${esc(a.targetModule)}">Open ↗</button>` : ''}
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     TAB 4: EXECUTION AUDIT LOG
     ------------------------------------------------------------------------ */
  function renderAuditTab() {
    const visible = store.logs.filter((l) => {
      if (ui.auditFilter === 'LIVE') return l.mode === 'LIVE';
      if (ui.auditFilter === 'DRY-RUN') return l.mode === 'DRY-RUN';
      return true;
    });

    return `
      <section class="aut-card">
        <div class="aut-card-head">
          <span>📜 Automation Execution Audit Trail (${visible.length})</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="aut-btn sm ${ui.auditFilter === 'ALL' ? 'primary' : ''}" data-aud-flt="ALL">All</button>
            <button type="button" class="aut-btn sm ${ui.auditFilter === 'LIVE' ? 'primary' : ''}" data-aud-flt="LIVE">Live Only</button>
            <button type="button" class="aut-btn sm ${ui.auditFilter === 'DRY-RUN' ? 'primary' : ''}" data-aud-flt="DRY-RUN">Dry-Runs</button>
            <button type="button" class="aut-btn danger sm" id="autClearLogsBtn" ${canEditRules() ? '' : 'disabled title="Team Lead only"'}>🗑 Clear Log</button>
          </div>
        </div>
        <div class="aut-card-body" style="padding:0;">
          <div style="overflow-x:auto;">
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="text-align:left;border-bottom:2px solid var(--border-strong);color:var(--text-muted);font-family:var(--font-mono);font-size:10.5px;">
                  <th style="padding:10px 14px;">TIME</th>
                  <th style="padding:10px 14px;">MODE</th>
                  <th style="padding:10px 14px;">RULE</th>
                  <th style="padding:10px 14px;">TRIGGER</th>
                  <th style="padding:10px 14px;">ACTIONS EXECUTED</th>
                  <th style="padding:10px 14px;">LATENCY</th>
                </tr>
              </thead>
              <tbody>
                ${visible.length ? visible.map((l) => `
                  <tr style="border-bottom:1px solid var(--border-subtle);vertical-align:top;">
                    <td style="padding:10px 14px;font-family:var(--font-mono);font-size:11px;white-space:nowrap;">${new Date(l.at).toLocaleString()}</td>
                    <td style="padding:10px 14px;white-space:nowrap;">
                      <span class="aut-badge ${l.mode === 'LIVE' ? 'aut-b-ok' : 'aut-b-info'}">${esc(l.mode)}</span>
                    </td>
                    <td style="padding:10px 14px;">
                      <strong>${esc(l.ruleId)}</strong><br/>
                      <span style="font-size:11px;color:var(--text-secondary);">${esc(l.ruleName)}</span>
                    </td>
                    <td style="padding:10px 14px;font-family:var(--font-mono);font-size:11px;white-space:nowrap;">${esc(l.trigger)}</td>
                    <td style="padding:10px 14px;">
                      ${(l.actionsExecuted || []).map((txt) => `<div style="margin-bottom:3px;">• ${esc(txt)}</div>`).join('')}
                    </td>
                    <td style="padding:10px 14px;font-family:var(--font-mono);white-space:nowrap;">${l.latencyMs}ms</td>
                  </tr>
                `).join('') : `
                  <tr><td colspan="6" style="padding:28px;text-align:center;color:var(--text-muted);">No execution logs recorded for this filter yet.</td></tr>
                `}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     10. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-aut-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.autTab; renderUI(ctx); });
    });

    q('autNewRuleBtn')?.addEventListener('click', () => {
      if (!guardRuleMutation(ctx)) return;
      ui.draft = createEmptyDraft();
      ui.tab = 'builder';
      renderUI(ctx);
    });

    q('autExportYamlBtn')?.addEventListener('click', () => {
      downloadFile(exportYaml(), `ops360-itil-rules-${new Date().toISOString().slice(0, 10)}.yaml`, 'text/yaml');
      ctx.toast('⬇ Exported GitOps ITIL Automation Ruleset (.yaml).');
    });

    q('autExportJsonBtn')?.addEventListener('click', () => {
      downloadFile(JSON.stringify({ exportedAt: new Date().toISOString(), rules: store.rules }, null, 2), `ops360-itil-rules-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast('⬇ Exported Automation Ruleset backup (.json).');
    });

    q('autImportJsonInp')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !guardRuleMutation(ctx)) return;
      try {
        const parsed = JSON.parse(await file.text());
        const imported = Array.isArray(parsed) ? parsed : parsed?.rules;
        if (!Array.isArray(imported) || !imported.length) throw new Error('No rules array found');
        store.rules = imported.slice(0, 60);
        await persist();
        ctx.toast(`📥 Imported ${store.rules.length} ITIL automation rules!`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`⚠️ Invalid JSON ruleset: ${err.message}`);
      }
    });

    /* --- TAB 1: PIPELINES --- */
    q('autSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#autSearchInp');
        if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
      });
    });
    q('autCatSel')?.addEventListener('change', (e) => { ui.categoryFilter = e.target.value; renderUI(ctx); });
    q('autStatusSel')?.addEventListener('change', (e) => { ui.statusFilter = e.target.value; renderUI(ctx); });

    q('autRestoreDefaultsBtn')?.addEventListener('click', async () => {
      if (!guardRuleMutation(ctx, 'vault:wipe_unpinned')) return;
      store.rules = buildDefaultRules();
      await persist();
      ctx.toast('↺ Restored 6 default ITIL v4 & SRE pipelines.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-rule-toggle]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        const r = store.rules.find((x) => x.id === chk.dataset.ruleToggle);
        if (!r) return;
        if (!guardRuleMutation(ctx)) { chk.checked = Boolean(r.enabled); return; }
        r.enabled = chk.checked;
        await persist();
        ctx.toast(r.enabled ? `🟢 Armed rule "${r.name}".` : `⏸ Paused rule "${r.name}".`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-rule-dryrun]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = store.rules.find((x) => x.id === btn.dataset.ruleDryrun);
        if (!r) return;
        const preset = SIM_PRESETS.find((p) => p.trigger === r.trigger) || SIM_PRESETS[0];
        ui.simPresetId = preset.id;
        ui.simTrigger = r.trigger;
        ui.simPayloadText = JSON.stringify(preset.payload, null, 2);
        ui.simMode = 'dryrun';
        ui.lastSimReport = evaluateEvent(r.trigger, preset.payload, { dryRun: true, ruleId: r.id });
        ui.tab = 'simulator';
        ctx.toast(`🧪 Dry-Run complete for ${r.id}: ${ui.lastSimReport.matchedCount ? 'MATCHED' : 'SKIPPED'}!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-rule-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = store.rules.find((x) => x.id === btn.dataset.ruleEdit);
        if (!r) return;
        ui.draft = {
          editingId: r.id,
          name: r.name,
          description: r.description || '',
          category: r.category || 'Incident Mgmt',
          enabled: Boolean(r.enabled),
          trigger: r.trigger,
          logic: r.logic || 'AND',
          conditions: (r.conditions || []).map((c) => ({ ...c })),
          actions: (r.actions || []).map((a) => ({ ...a }))
        };
        ui.tab = 'builder';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-rule-clone]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!guardRuleMutation(ctx)) return;
        const r = store.rules.find((x) => x.id === btn.dataset.ruleClone);
        if (!r) return;
        const copy = {
          ...JSON.parse(JSON.stringify(r)),
          id: 'RUL-' + String(store.rules.length + 1).padStart(2, '0') + Math.random().toString(36).slice(2, 4).toUpperCase(),
          name: `${r.name} (Copy)`,
          runCount: 0,
          lastRunAt: ''
        };
        store.rules.unshift(copy);
        await persist();
        ctx.toast(`📋 Cloned "${r.name}" as ${copy.id}.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-rule-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!guardRuleMutation(ctx)) return;
        store.rules = store.rules.filter((x) => x.id !== btn.dataset.ruleDel);
        await persist();
        ctx.toast('🗑 Deleted automation rule.');
        renderUI(ctx);
      });
    });

    /* --- TAB 2: VISUAL RULE BUILDER --- */
    q('autAiPromptInp')?.addEventListener('input', (e) => { ui.aiPrompt = e.target.value; });
    q('autAiCompileBtn')?.addEventListener('click', async () => {
      const prompt = (q('autAiPromptInp')?.value || ui.aiPrompt).trim();
      if (!prompt) { ctx.toast('Describe your ITIL rule in plain English first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      const compiled = await generateRuleFromPrompt(prompt);
      ui.aiBusy = false;
      if (compiled) {
        ui.draft = compiled;
        ctx.toast('✨ Compiled natural-language prompt into visual pipeline nodes!');
      }
      renderUI(ctx);
    });

    q('autDraftName')?.addEventListener('input', (e) => { ui.draft.name = e.target.value; });
    q('autDraftDesc')?.addEventListener('input', (e) => { ui.draft.description = e.target.value; });
    q('autDraftCat')?.addEventListener('change', (e) => { ui.draft.category = e.target.value; });
    q('autDraftTrigger')?.addEventListener('change', (e) => { ui.draft.trigger = e.target.value; renderUI(ctx); });
    q('autDraftLogic')?.addEventListener('change', (e) => { ui.draft.logic = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-c-field]').forEach((el) => {
      el.addEventListener('input', (e) => { ui.draft.conditions[Number(el.dataset.cField)].field = e.target.value; });
    });
    activeContainer.querySelectorAll('[data-c-op]').forEach((el) => {
      el.addEventListener('change', (e) => { ui.draft.conditions[Number(el.dataset.cOp)].op = e.target.value; });
    });
    activeContainer.querySelectorAll('[data-c-val]').forEach((el) => {
      el.addEventListener('input', (e) => { ui.draft.conditions[Number(el.dataset.cVal)].value = e.target.value; });
    });
    activeContainer.querySelectorAll('[data-c-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.draft.conditions.splice(Number(btn.dataset.cDel), 1);
        renderUI(ctx);
      });
    });
    q('autAddCondBtn')?.addEventListener('click', () => {
      ui.draft.conditions.push({ field: 'tier', op: 'eq', value: 'Enterprise' });
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-a-type]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const idx = Number(el.dataset.aType);
        const typeId = e.target.value;
        ui.draft.actions[idx].type = typeId;
        const meta = ACTION_TYPES.find((x) => x.id === typeId);
        if (meta && !ui.draft.actions[idx].targetModule) ui.draft.actions[idx].targetModule = meta.defaultModule;
        renderUI(ctx);
      });
    });
    activeContainer.querySelectorAll('[data-a-mod]').forEach((el) => {
      el.addEventListener('change', (e) => { ui.draft.actions[Number(el.dataset.aMod)].targetModule = e.target.value; });
    });
    activeContainer.querySelectorAll('[data-a-detail]').forEach((el) => {
      el.addEventListener('input', (e) => { ui.draft.actions[Number(el.dataset.aDetail)].detail = e.target.value; });
    });
    activeContainer.querySelectorAll('[data-a-safe]').forEach((el) => {
      el.addEventListener('change', (e) => { ui.draft.actions[Number(el.dataset.aSafe)].trackSafe = e.target.checked; });
    });
    activeContainer.querySelectorAll('[data-a-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (ui.draft.actions.length <= 1) { ctx.toast('At least 1 action is required.'); return; }
        ui.draft.actions.splice(Number(btn.dataset.aDel), 1);
        renderUI(ctx);
      });
    });
    q('autAddActBtn')?.addEventListener('click', () => {
      ui.draft.actions.push({ type: 'audit_alert', targetModule: 'itil-rbac-guard', detail: 'Log OpsGuard audit trail event', trackSafe: false });
      renderUI(ctx);
    });

    q('autResetDraftBtn')?.addEventListener('click', () => {
      ui.draft = createEmptyDraft();
      renderUI(ctx);
    });

    q('autSaveRuleBtn')?.addEventListener('click', async () => {
      if (!guardRuleMutation(ctx)) return;
      const name = String(ui.draft.name || '').trim();
      if (!name) { ctx.toast('Enter a Rule Name first.'); return; }
      const cleanConds = ui.draft.conditions.filter((c) => String(c.field || '').trim());
      const cleanActs = ui.draft.actions.filter((a) => String(a.detail || '').trim());
      if (!cleanActs.length) { ctx.toast('Add at least one action with a description.'); return; }

      if (ui.draft.editingId) {
        const idx = store.rules.findIndex((r) => r.id === ui.draft.editingId);
        if (idx >= 0) {
          store.rules[idx] = {
            ...store.rules[idx],
            name,
            description: ui.draft.description,
            category: ui.draft.category,
            trigger: ui.draft.trigger,
            logic: ui.draft.logic,
            conditions: cleanConds,
            actions: cleanActs
          };
        }
        ctx.toast(`💾 Updated rule "${name}"!`);
      } else {
        const newId = 'RUL-' + String(store.rules.length + 1).padStart(2, '0');
        store.rules.unshift({
          id: store.rules.some((r) => r.id === newId) ? `RUL-${Date.now().toString(36).toUpperCase().slice(-4)}` : newId,
          name,
          description: ui.draft.description || 'Custom visual ITIL automation rule.',
          category: ui.draft.category,
          enabled: true,
          trigger: ui.draft.trigger,
          logic: ui.draft.logic,
          conditions: cleanConds,
          actions: cleanActs,
          runCount: 0,
          lastRunAt: ''
        });
        ctx.toast(`🚀 Created & armed new ITIL rule "${name}"!`);
      }
      await persist();
      ui.draft = createEmptyDraft();
      ui.tab = 'pipelines';
      renderUI(ctx);
    });

    /* --- TAB 3: SIMULATOR --- */
    q('autSimPresetSel')?.addEventListener('change', (e) => {
      const preset = SIM_PRESETS.find((p) => p.id === e.target.value);
      if (!preset) return;
      ui.simPresetId = preset.id;
      ui.simTrigger = preset.trigger;
      ui.simPayloadText = JSON.stringify(preset.payload, null, 2);
      renderUI(ctx);
    });
    q('autSimTriggerSel')?.addEventListener('change', (e) => { ui.simTrigger = e.target.value; });
    q('autSimModeSel')?.addEventListener('change', (e) => { ui.simMode = e.target.value; renderUI(ctx); });
    q('autSimPayloadArea')?.addEventListener('input', (e) => { ui.simPayloadText = e.target.value; });

    q('autFireSimBtn')?.addEventListener('click', () => {
      const isDry = ui.simMode !== 'live';
      if (!isDry && !guardRuleMutation(ctx)) return;
      let parsed;
      try {
        parsed = JSON.parse(q('autSimPayloadArea')?.value || ui.simPayloadText || '{}');
      } catch (err) {
        ctx.toast(`⚠️ Invalid JSON payload: ${err.message}`);
        return;
      }
      ui.lastSimReport = evaluateEvent(ui.simTrigger, parsed, { dryRun: isDry });
      ctx.toast(
        ui.lastSimReport.matchedCount
          ? `✅ ${isDry ? 'Dry-Run' : 'LIVE Broadcast'}: ${ui.lastSimReport.matchedCount} rule(s) matched in ${ui.lastSimReport.totalLatencyMs}ms!`
          : `ℹ️ Evaluated ${ui.lastSimReport.evaluatedCount} rule(s) on ${ui.simTrigger} — 0 matched.`
      );
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-aut-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.autJump;
        const meta = window.OpsModules?.manifest?.find((m) => m.id === modId);
        const role = (window.OpsModules?.getUser?.() || window.OpsAuth?.getUser?.())?.role;
        if (meta && Array.isArray(meta.roles) && role && !meta.roles.includes(role)) {
          ctx.toast('🔒 Target module is restricted for your current role.');
          return;
        }
        window.OpsModules?.open?.(modId);
      });
    });

    /* --- TAB 4: AUDIT LOG --- */
    activeContainer.querySelectorAll('[data-aud-flt]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.auditFilter = btn.dataset.audFlt; renderUI(ctx); });
    });

    q('autClearLogsBtn')?.addEventListener('click', async () => {
      if (!guardRuleMutation(ctx, 'vault:wipe_unpinned')) return;
      store.logs = [];
      await persist();
      ctx.toast('Cleared automation execution audit log.');
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     11. GLOBAL API EXPOSURE & MODULE REGISTRATION
     ------------------------------------------------------------------------ */
  const OpsAutomator = {
    listRules: () => store.rules.slice(),
    getRule: (id) => store.rules.find((r) => r.id === id) || null,
    toggleRule(id, forceVal) {
      const r = store.rules.find((x) => x.id === id);
      if (!r) return false;
      r.enabled = typeof forceVal === 'boolean' ? forceVal : !r.enabled;
      persist();
      return r.enabled;
    },
    evaluateEvent,
    getLogs: () => store.logs.slice(),
    exportYaml,
    exportJson: () => JSON.stringify({ rules: store.rules }, null, 2),
    TRIGGERS,
    ACTION_TYPES
  };
  window.OpsAutomator = OpsAutomator;

  // Hydrate & attach live OpsBus listeners at startup
  hydrate().then(hookLiveOpsBus);

  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      hookLiveOpsBus();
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