/* ==========================================================================
   PART 28: OpsCommand 360 — MIM War Room & Blameless PIR Studio (Hub 4)
   File: js/itil-postmortem-studio.js
   Exposes: window.OpsMIM (Major Incident Command, Comms, PIR & MTTx Engine)
   Registers: OpsModules.register('itil-postmortem-studio', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '28')?.id) ||
    'itil-postmortem-studio';
  const VAULT_NS = 'itil_postmortem_studio';

  const MIM_STAGES = [
    'Declared',
    'Investigating',
    'Identified',
    'Mitigating',
    'Monitoring',
    'Resolved'
  ];

  const TIMELINE_TAGS = ['Detection', 'Action', 'Comms', 'Escalation', 'Mitigation', 'Resolution'];

  const BLAME_PATTERNS = [
    { re: /\bhuman error\b/i, hint: 'Replace "human error" with the missing guardrail or tooling gap.' },
    { re: /\bfault\b|\bblame\b/i, hint: 'Avoid assigning personal fault; focus on systemic triggers.' },
    { re: /\bshould have\b|\bfailed to\b/i, hint: 'Frame around why the system allowed the state rather than hindsight.' },
    { re: /\bcareless\b|\bnegligent\b|\bmistake by\b/i, hint: 'Remove individual judgment; describe observable sequence of events.' }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED MAJOR INCIDENTS & BLAMELESS PIR RECORDS
     ------------------------------------------------------------------------ */
  function buildSeedIncidents() {
    const now = Date.now();
    const m = 60000;
    return [
      {
        id: 'MIM-2026-01',
        title: 'Webhook Dispatcher HTTP 504 Storm — Payment Settlement Delays (v4.12.3)',
        severity: 'P0',
        status: 'Mitigating',
        service: 'svc-webhook-dispatcher',
        affectedAccounts: 'Acme FinTech Corp, Nordic Freight Group (14 Enterprise Tenants)',
        bridgeUrl: 'https://meet.opscommand.internal/warroom-mim-2026-01',
        slackChannel: '#inc-2026-01-webhook-504',
        cadenceMin: 15,
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        problemId: 'PRB-1001',
        changeId: 'CHG-3001',
        traceId: 'dd-trace-9f8a7c412',
        startedAt: new Date(now - 42 * m).toISOString(),
        lastCommsAt: new Date(now - 11 * m).toISOString(),
        resolvedAt: '',
        roles: {
          ic:     'Dayanidhi',
          tech:   'Misba',
          comms:  'Bhavana',
          scribe: 'Bhavana'
        },
        mttx: { mttd: 3, mtta: 4, mtti: 14, mttm: 28, mttr: 42 },
        timeline: [
          { id: 'TL-101', at: new Date(now - 42 * m).toISOString(), tag: 'Detection',  actor: 'Datadog Monitor', text: 'DD-MON-101 & DD-MON-102 fired: svc-webhook-dispatcher p99 > 4,400ms and HikariCP active connections pinned at 100/100.' },
          { id: 'TL-102', at: new Date(now - 38 * m).toISOString(), tag: 'Escalation', actor: 'Dayanidhi',       text: 'Declared P0 Major Incident MIM-2026-01; opened Zoom bridge & #inc-2026-01-webhook-504. Linked Salesforce Case #00491822.' },
          { id: 'TL-103', at: new Date(now - 28 * m).toISOString(), tag: 'Action',     actor: 'Misba',           text: 'Correlated APM trace dd-trace-9f8a7c412 with release v4.12.3: hikari.maxPoolSize cut 250 -> 100 while batchConcurrency jumped to 64.' },
          { id: 'TL-104', at: new Date(now - 21 * m).toISOString(), tag: 'Comms',      actor: 'Bhavana',         text: 'Published Statuspage Investigating update and emailed Priya Nair (Acme FinTech) confirming zero webhook payload loss.' },
          { id: 'TL-105', at: new Date(now - 14 * m).toISOString(), tag: 'Mitigation', actor: 'Dayanidhi',       text: 'Killed feature flag webhook.hikari_strict_pool_cap in Part 23 and fast-tracked Emergency RFC CHG-3001 (v4.12.4-hotfix).' },
          { id: 'TL-106', at: new Date(now - 11 * m).toISOString(), tag: 'Comms',      actor: 'Bhavana',         text: 'Sent 15-min cadence update to Executive Slack & Case #00491822: 504 rate trending down from 6.3% toward <1.0%.' }
        ],
        commsLog: [
          { id: 'CM-1', at: new Date(now - 21 * m).toISOString(), channel: 'Statuspage External', author: 'Bhavana', body: 'Investigating elevated latency and HTTP 504 errors on Webhook Delivery in AP-South & EU regions. Queued events are safely buffered.' },
          { id: 'CM-2', at: new Date(now - 11 * m).toISOString(), channel: 'Salesforce Case #00491822', author: 'Bhavana', body: 'Update: Mitigation is underway via emergency pool rollback (CHG-3001). Webhook delivery latency is recovering; next update in 15 minutes.' }
        ],
        pir: {
          status: 'In Progress',
          summary: 'A production configuration regression in svc-webhook-dispatcher v4.12.3 reduced HikariCP pool capacity while increasing worker concurrency, causing 40+ minutes of HTTP 504 webhook timeouts across AP-South and EU edge PoPs.',
          impact: '14 Enterprise tenants experienced delayed webhook settlements (6.3% peak 5xx rate). 30-day SLO error budget dropped to 18%, triggering a Feature Freeze in Part 21. Zero webhook events were permanently dropped.',
          rootCause: 'Release v4.12.3 lowered hikari.maxPoolSize from 250 to 100 and raised batchConcurrency to 64 without a CI ratio validation check or peak-settlement staging load test.',
          wentWell: '- Datadog Golden Signals & Synthetics detected the 504 surge within 3 minutes.\n- Part 18 APM Flamegraph isolated HikariPool-1.getConnection() (26.8s self-time) in 14 minutes.\n- Runtime kill-switch & ArgoCD rollback command were immediately available.',
          wentPoorly: '- Staging environment lacked peak-settlement concurrency parity.\n- Deployment occurred during APAC/EU afternoon settlement traffic.\n- HPA was capped at 8/8 replicas, compounding memory pressure.',
          gotLucky: '- Webhook dead-letter queue retained 100% of failed deliveries for automated replay.\n- RDS Postgres primary stayed below 92% connections without crashing.',
          lessons: 'Database connection-pool changes must be treated as Tier-0 capacity changes with automated CI ratio guardrails and off-peak canary baking.'
        },
        actions: [
          { id: 'ACT-01', category: 'Prevent',  title: 'Add CI/CD lint rule blocking hikari.maxPoolSize < batchConcurrency * 3', owner: 'Dayanidhi', due: '2026-12-12', priority: 'P0', done: false },
          { id: 'ACT-02', category: 'Prevent',  title: 'Deploy HA PgBouncer transaction pooler (CHG-3004) in ap-south-1',       owner: 'Misba',     due: '2026-12-13', priority: 'P1', done: false },
          { id: 'ACT-03', category: 'Mitigate', title: 'Raise svc-webhook-dispatcher HPA ceiling 8 -> 14 & RAM 4096Mi',            owner: 'Bhavana',   due: '2026-12-11', priority: 'P1', done: true }
        ]
      },
      {
        id: 'MIM-2026-02',
        title: 'Okta SCIM New Clinical Hires Blocked by SAML HTTP 401 Loop',
        severity: 'P1',
        status: 'Monitoring',
        service: 'svc-sso-gateway',
        affectedAccounts: 'Kinetix Health Systems (42 Newly Provisioned Clinicians)',
        bridgeUrl: 'https://meet.opscommand.internal/warroom-mim-2026-02',
        slackChannel: '#inc-2026-02-sso-saml-401',
        cadenceMin: 30,
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        problemId: 'PRB-1002',
        changeId: 'CHG-3002',
        traceId: 'dd-trace-3a1c8e901',
        startedAt: new Date(now - 95 * m).toISOString(),
        lastCommsAt: new Date(now - 24 * m).toISOString(),
        resolvedAt: '',
        roles: {
          ic:     'Dayanidhi',
          tech:   'Bhavana',
          comms:  'Misba',
          scribe: 'Misba'
        },
        mttx: { mttd: 8, mtta: 6, mtti: 22, mttm: 41, mttr: 95 },
        timeline: [
          { id: 'TL-201', at: new Date(now - 95 * m).toISOString(), tag: 'Detection',  actor: 'Salesforce Case', text: 'Kinetix Health reported new clinical hires stuck in Okta login 401 loop (Case #00491825).' },
          { id: 'TL-202', at: new Date(now - 73 * m).toISOString(), tag: 'Action',     actor: 'Bhavana',         text: 'Captured SAML trace & correlated dd-trace-3a1c8e901: v3.9.1 rejecting NameID urn:unspecified.' },
          { id: 'TL-203', at: new Date(now - 54 * m).toISOString(), tag: 'Mitigation', actor: 'Dayanidhi',       text: 'Disabled flag saml.enforce_email_nameid_only & verified Kinetix logins succeeding; monitoring canary.' }
        ],
        commsLog: [
          { id: 'CM-21', at: new Date(now - 24 * m).toISOString(), channel: 'Salesforce Case #00491825', author: 'Misba', body: 'Interim mitigation active — new Okta SCIM logins are succeeding. Permanent soft-fallback parser (CHG-3002) is scheduled for tonight.' }
        ],
        pir: {
          status: 'Draft',
          summary: 'Enabling strict SAML NameID format validation in svc-sso-gateway v3.9.1 blocked Okta SCIM tenants sending urn:unspecified NameIDs.',
          impact: '42 newly provisioned clinical staff at Kinetix Health could not log in for ~41 minutes (2.7% HTTP 401 rate).',
          rootCause: 'Canary rollout lacked pre-flight telemetry auditing active tenant SAML NameID formats across enterprise IdPs.',
          wentWell: '- Bhavana captured the exact SAML assertion diff rapidly.\n- Feature flag kill-switch restored access without a full redeploy.',
          wentPoorly: '- Synthetic SSO checks only validated the default internal test tenant.',
          gotLucky: '- Existing logged-in clinicians retained valid JWT sessions.',
          lessons: 'Always run shadow-mode telemetry for 7 days before enforcing stricter auth contract validation.'
        },
        actions: [
          { id: 'ACT-201', category: 'Prevent', title: 'Deploy v3.9.2 soft-fallback NameID parser with deprecation warning logs', owner: 'Bhavana', due: '2026-12-11', priority: 'P1', done: false },
          { id: 'ACT-202', category: 'Detect',  title: 'Add multi-IdP NameID format synthetic probe to Part 19',                  owner: 'Misba',   due: '2026-12-14', priority: 'P2', done: false }
        ]
      },
      {
        id: 'MIM-2026-03',
        title: 'Enterprise CSV Exports >150k Rows Returning Envoy 502 (OOMKilled Exit 137)',
        severity: 'P1',
        status: 'Resolved',
        service: 'svc-sf-sync-bridge',
        affectedAccounts: 'Nordic Freight Group & 3 Reporting Accounts',
        bridgeUrl: 'https://meet.opscommand.internal/warroom-mim-2026-03',
        slackChannel: '#inc-2026-03-csv-oom',
        cadenceMin: 30,
        linkedCaseId: '',
        linkedCaseNumber: '00491764',
        problemId: 'PRB-1003',
        changeId: 'CHG-3003',
        traceId: 'dd-trace-otel-7741',
        startedAt: new Date(now - 26 * 3600000).toISOString(),
        lastCommsAt: new Date(now - 24 * 3600000).toISOString(),
        resolvedAt: new Date(now - 24.5 * 3600000).toISOString(),
        roles: {
          ic:     'Dayanidhi',
          tech:   'Misba',
          comms:  'Bhavana',
          scribe: 'Misba'
        },
        mttx: { mttd: 11, mtta: 5, mtti: 19, mttm: 34, mttr: 88 },
        timeline: [
          { id: 'TL-301', at: new Date(now - 26 * 3600000).toISOString(),   tag: 'Detection',  actor: 'K8s Watch', text: 'Pod sf-sync-export-9a1d entered OOMKilled (Exit 137) at 2048Mi heap.' },
          { id: 'TL-302', at: new Date(now - 25.4 * 3600000).toISOString(), tag: 'Mitigation', actor: 'Misba',     text: 'Disabled in-memory CSV buffer flag and published KEDB KE-0044 workaround (30-day chunked exports).' },
          { id: 'TL-303', at: new Date(now - 24.5 * 3600000).toISOString(), tag: 'Resolution', actor: 'Dayanidhi', text: 'Confirmed zero 502s and approved streaming cursor RFC CHG-3003.' }
        ],
        commsLog: [
          { id: 'CM-31', at: new Date(now - 24.5 * 3600000).toISOString(), channel: 'Customer Email', author: 'Bhavana', body: 'Resolved: Large CSV exports stabilized with chunked workaround; permanent streaming upgrade scheduled in CHG-3003.' }
        ],
        pir: {
          status: 'Published',
          summary: 'UTF-8 BOM export enhancement buffered 185k-row queries entirely in heap memory, terminating sf-sync-export pods with Exit Code 137.',
          impact: 'Nordic Freight Group experienced HTTP 502 errors on annual export jobs for 34 minutes until workaround applied.',
          rootCause: 'Unit test fixtures only validated 500-row datasets, masking linear heap growth on enterprise tables.',
          wentWell: '- Part 22 K8s Watch & Part 18 OTel trace pinpointed Exit 137 within 19 minutes.\n- KEDB KE-0044 deflected 7 subsequent customer tickets.',
          wentPoorly: '- No proactive container RSS warning alert fired between 75% and 100% memory.',
          gotLucky: '- OOM crashes were isolated to export worker pods and did not impact core case sync.',
          lessons: 'Enforce streaming pagination for all bulk export endpoints and add 200k-row memory stress tests in CI.'
        },
        actions: [
          { id: 'ACT-301', category: 'Prevent', title: 'Ship 5k-row streaming cursor + 4096Mi pod limit (CHG-3003)', owner: 'Misba',     due: '2026-12-11', priority: 'P1', done: true },
          { id: 'ACT-302', category: 'Detect',  title: 'Add Datadog container memory >80% early-warning monitor',      owner: 'Dayanidhi', due: '2026-12-15', priority: 'P2', done: true }
        ]
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let clockTimer = null;
  let incidents = buildSeedIncidents();

  const ui = {
    tab: 'warroom', // 'warroom' | 'comms' | 'pir' | 'metrics'
    selectedId: 'MIM-2026-01',
    tlTag: 'Action',
    tlText: '',
    commsChannel: 'Statuspage External',
    commsDraft: '',
    newActCat: 'Prevent',
    newActTitle: '',
    newActOwner: 'Dayanidhi',
    newActDue: '2026-12-15',
    showDeclareModal: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (mim- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('mim-styles')) return;
    const style = document.createElement('style');
    style.id = 'mim-styles';
    style.textContent = `
      .mim-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .mim-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .mim-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .mim-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .mim-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .mim-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .mim-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .mim-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .mim-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .mim-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .mim-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .mim-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .mim-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .mim-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .mim-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .mim-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .mim-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .mim-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .mim-workbench { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 18px; align-items: start; }
      .mim-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .mim-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .mim-role-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; }

      .mim-inc-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-warn);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .mim-inc-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .mim-inc-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .mim-inc-item.sev-P0 { border-left-color: var(--status-crit); }
      .mim-inc-item.st-Resolved { border-left-color: var(--status-ok); opacity: 0.84; }

      .mim-role-box {
        padding: 10px 12px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 5px;
      }
      .mim-role-box small { font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }

      /* Live Bridge Banner */
      .mim-bridge-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 11px 14px; border-radius: 12px; background: rgba(244, 63, 94, 0.10);
        border: 1px solid rgba(244, 63, 94, 0.30); font-size: 12.5px;
      }
      .mim-bridge-bar.resolved {
        background: rgba(16, 185, 129, 0.10); border-color: rgba(16, 185, 129, 0.32);
      }

      /* Timeline Feed */
      .mim-tl-list { display: flex; flex-direction: column; gap: 8px; }
      .mim-tl-row {
        display: grid; grid-template-columns: 92px 104px 1fr; gap: 10px; align-items: start;
        padding: 10px 13px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px;
      }

      /* MTTx Phase Bar */
      .mim-phase-bar {
        display: flex; height: 14px; border-radius: 999px; overflow: hidden;
        background: var(--bg-input); border: 1px solid var(--border-subtle);
      }

      .mim-lint-box {
        padding: 11px 14px; border-radius: 12px; background: rgba(245, 158, 11, 0.12);
        border: 1px solid rgba(245, 158, 11, 0.42); font-size: 12.5px;
      }
      .mim-lint-box.clean {
        background: rgba(16, 185, 129, 0.11); border-color: rgba(16, 185, 129, 0.34); color: var(--status-ok);
      }

      .mim-input, .mim-select, .mim-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .mim-textarea { min-height: 92px; resize: vertical; line-height: 1.55; }
      .mim-input:focus, .mim-select:focus, .mim-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .mim-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .mim-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .mim-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .mim-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .mim-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .mim-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .mim-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .mim-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .mim-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .mim-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .mim-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .mim-danger-btn {
        padding: 8px 15px; border-radius: 999px; border: 1px solid rgba(244, 63, 94, 0.65);
        background: linear-gradient(135deg, #e11d48, #f43f5e); color: #ffffff;
        font-size: 12.5px; font-weight: 700; cursor: pointer;
        box-shadow: 0 8px 20px -6px rgba(225, 29, 72, 0.45);
      }
      .mim-danger-btn:hover:not(:disabled) { filter: brightness(1.08); transform: translateY(-1px); }
      .mim-danger-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .mim-modal-box {
        width: 100%; max-width: 620px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1020px) {
        .mim-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .mim-wrap { gap: 14px; }
        .mim-header { padding: 16px; }
        .mim-header h2 { font-size: 17px; }
        .mim-toolbar { width: 100%; }
        .mim-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .mim-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .mim-stat { padding: 13px 14px; }
        .mim-stat-val { font-size: 19px; }
        .mim-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .mim-tabs::-webkit-scrollbar { display: none; }
        .mim-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .mim-split, .mim-form-grid { grid-template-columns: 1fr; }
        .mim-tl-row { grid-template-columns: 1fr; gap: 5px; }
        .mim-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. CLOCK HELPERS, BLAMELESS LINTER, PIR MARKDOWN & PERSISTENCE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function formatElapsed(startIso, endIso) {
    const start = new Date(startIso).getTime();
    const end = endIso ? new Date(endIso).getTime() : Date.now();
    const sec = Math.max(0, Math.floor((end - start) / 1000));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const remS = sec % 60;
    return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(remS).padStart(2, '0')}s`;
  }

  function formatCadenceCountdown(inc) {
    if (!inc || inc.status === 'Resolved') return { label: 'Resolved', overdue: false };
    const last = new Date(inc.lastCommsAt || inc.startedAt).getTime();
    const dueAt = last + Number(inc.cadenceMin || 15) * 60000;
    const diffSec = Math.floor((dueAt - Date.now()) / 1000);
    if (diffSec <= 0) {
      const overMin = Math.floor(Math.abs(diffSec) / 60);
      return { label: `OVERDUE +${overMin}m`, overdue: true };
    }
    const mm = Math.floor(diffSec / 60);
    const ss = diffSec % 60;
    return { label: `Due in ${String(mm).padStart(2, '0')}m ${String(ss).padStart(2, '0')}s`, overdue: false };
  }

  function updateClocksInPlace() {
    if (!activeContainer) return;
    const inc = incidents.find((x) => x.id === ui.selectedId);
    if (!inc) return;
    const elElap = activeContainer.querySelector('#mimLiveElapsed');
    const elCad = activeContainer.querySelector('#mimLiveCadence');
    if (elElap) elElap.textContent = formatElapsed(inc.startedAt, inc.resolvedAt);
    if (elCad) {
      const cd = formatCadenceCountdown(inc);
      elCad.textContent = cd.label;
      elCad.style.color = cd.overdue ? 'var(--status-crit)' : 'var(--status-ok)';
    }
  }

  function startClockLoop() {
    if (!activeContainer) return;
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(updateClocksInPlace, 1000);
  }

  function lintBlamelessPir(pir) {
    const corpus = Object.values(pir || {}).join(' ');
    const warnings = [];
    BLAME_PATTERNS.forEach((p) => {
      const m = corpus.match(p.re);
      if (m) warnings.push({ term: m[0], hint: p.hint });
    });
    return warnings;
  }

  function buildLocalCommsDraft(inc, channel) {
    const latestTl = inc.timeline?.[inc.timeline.length - 1]?.text || 'Engineering is actively investigating.';
    if (channel === 'Statuspage External') {
      return `[${inc.status.toUpperCase()}] ${inc.title}\n\nWe are currently ${inc.status.toLowerCase()} an issue impacting ${inc.service}. Latest update: ${latestTl}\n\nNo customer data has been lost. Our next status update will be posted within ${inc.cadenceMin} minutes.`;
    }
    if (channel === 'Executive Slack Brief') {
      return `🚨 *${inc.id} (${inc.severity} — ${inc.status})* | Service: \`${inc.service}\`\n• *IC:* ${inc.roles.ic} | *Tech Lead:* ${inc.roles.tech} | *Comms:* ${inc.roles.comms}\n• *Impact:* ${inc.affectedAccounts}\n• *Latest Milestone:* ${latestTl}\n• *Bridge:* ${inc.bridgeUrl} | *Next Update:* ${inc.cadenceMin}m`;
    }
    return `Hi there,\n\nWe are writing with an active ${inc.severity} update regarding ${inc.title} (Incident ${inc.id}).\n\nCurrent Status: ${inc.status}\nLatest Action: ${latestTl}\n\nOur Incident Commander (${inc.roles.ic}) and Engineering Bridge are actively driving full recovery. We will provide our next confirmed update within ${inc.cadenceMin} minutes.\n\nWarm regards,\n${inc.roles.comms} • Product Support`;
  }

  function buildPirMarkdown(inc) {
    const p = inc.pir || {};
    const tlMd = (inc.timeline || []).map((t) => `- **${new Date(t.at).toLocaleTimeString()} [${t.tag}] (${t.actor}):** ${t.text}`).join('\n');
    const actMd = (inc.actions || []).map((a) => `- [${a.done ? 'x' : ' '}] **${a.category} (${a.priority})** ${a.title} _(Owner: ${a.owner}, Due: ${a.due})_`).join('\n');
    return [
      `# Blameless Post-Incident Review (PIR) — ${inc.id}`,
      `**Title:** ${inc.title}`,
      `**Severity:** ${inc.severity} | **Service CI:** \`${inc.service}\` | **Status:** ${inc.status} | **PIR State:** ${p.status || 'Draft'}`,
      `**ICS Command:** IC: ${inc.roles.ic} | Tech Lead: ${inc.roles.tech} | Comms: ${inc.roles.comms} | Scribe: ${inc.roles.scribe}`,
      `**MTTx Metrics:** MTTD ${inc.mttx.mttd}m | MTTA ${inc.mttx.mtta}m | MTTI ${inc.mttx.mtti}m | MTTM ${inc.mttx.mttm}m | MTTR ${inc.mttx.mttr}m`,
      `**Linked Artifacts:** Case #${inc.linkedCaseNumber || 'N/A'} | Problem ${inc.problemId || 'N/A'} | RFC ${inc.changeId || 'N/A'} | Trace \`${inc.traceId || 'N/A'}\``,
      ``,
      `## Executive Summary`,
      p.summary || '',
      ``,
      `## Customer & SLA Impact`,
      p.impact || '',
      ``,
      `## Root Cause & Trigger`,
      p.rootCause || '',
      ``,
      `## Incident Timeline`,
      tlMd,
      ``,
      `## What Went Well`,
      p.wentWell || '',
      ``,
      `## What Went Poorly`,
      p.wentPoorly || '',
      ``,
      `## Where We Got Lucky`,
      p.gotLucky || '',
      ``,
      `## Lessons Learned`,
      p.lessons || '',
      ``,
      `## Follow-Up Action Items`,
      actMd
    ].join('\n');
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('mim_incidents_v1');
        if (Array.isArray(saved) && saved.length) incidents = saved;
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('mim_incidents_v1', incidents, { pinned: true });
    }
    window.OpsBus?.emit('mim:updated', {
      total: incidents.length,
      active: incidents.filter((i) => i.status !== 'Resolved').length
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

  const OpsMIM = {
    async ready() { await hydrate(); return incidents.slice(); },
    list: () => incidents.slice(),
    getActive: () => incidents.filter((i) => i.status !== 'Resolved'),
    getById: (id) => incidents.find((i) => i.id === id) || null
  };
  window.OpsMIM = OpsMIM;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const activeList = incidents.filter((i) => i.status !== 'Resolved');
    const activeInc = incidents.find((i) => i.id === ui.selectedId) || incidents[0];
    if (activeInc) ui.selectedId = activeInc.id;

    const avgMttr = Math.round(incidents.reduce((a, b) => a + Number(b.mttx?.mttr || 0), 0) / Math.max(1, incidents.length));
    const allActions = incidents.flatMap((i) => (i.actions || []).map((a) => ({ ...a, mimId: i.id, service: i.service })));
    const openActions = allActions.filter((a) => !a.done).length;
    const cadence = formatCadenceCountdown(activeInc);

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('ticket:edit'));

    activeContainer.innerHTML = `
      <div class="mim-wrap">
        <!-- HEADER -->
        <section class="mim-header">
          <div>
            <h2>
              🚨 MIM War Room &amp; Blameless PIR Studio
              <span class="mim-badge mim-b-info">HUB 4 • 5/6 LIVE</span>
              <span class="mim-badge ${activeList.length ? 'mim-b-crit' : 'mim-b-ok'}">
                ${activeList.length ? `🔥 ${activeList.length} ACTIVE WAR ROOM(S)` : '✓ ZERO ACTIVE MIMS'}
              </span>
            </h2>
            <p>Run ICS Major Incident command bridges, enforce 15m/30m stakeholder comms cadences, and author Google SRE blameless postmortems.</p>
          </div>
          <div class="mim-toolbar">
            <button type="button" class="btn-secondary" id="mimExportPirBtn" ${!activeInc ? 'disabled' : ''}>⬇ Export PIR .md</button>
            <button type="button" class="btn-secondary" id="mimAiPirBtn" ${ui.aiBusy || !activeInc ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Generating...' : '🤖 AI Executive PIR Brief'}
            </button>
            <button type="button" class="mim-danger-btn" id="mimDeclareBtn" ${isReadOnly ? 'disabled' : ''}>🚨 Declare Major Incident</button>
          </div>
        </section>

        <!-- KPI STRIP (LIVE TICKING CLOCKS) -->
        <section class="mim-stats">
          <div class="mim-stat">
            <div class="mim-stat-lbl">Selected Incident Elapsed</div>
            <div class="mim-stat-val" id="mimLiveElapsed" style="font-family:var(--font-mono);color:${activeInc?.status === 'Resolved' ? 'var(--status-ok)' : 'var(--status-crit)'};">${activeInc ? formatElapsed(activeInc.startedAt, activeInc.resolvedAt) : '—'}</div>
            <div class="mim-stat-sub">${escapeHtml(activeInc?.id || '')} • ${escapeHtml(activeInc?.status || '')}</div>
          </div>
          <div class="mim-stat">
            <div class="mim-stat-lbl">Next Comms Cadence (${activeInc?.cadenceMin || 15}m)</div>
            <div class="mim-stat-val" id="mimLiveCadence" style="font-family:var(--font-mono);font-size:21px;color:${cadence.overdue ? 'var(--status-crit)' : 'var(--status-ok)'};">${escapeHtml(cadence.label)}</div>
            <div class="mim-stat-sub">Comms Lead: <strong>${escapeHtml(activeInc?.roles?.comms || '—')}</strong></div>
          </div>
          <div class="mim-stat">
            <div class="mim-stat-lbl">Fleet Mean MTTR</div>
            <div class="mim-stat-val" style="color:var(--accent-primary);">${avgMttr} min</div>
            <div class="mim-stat-sub">${incidents.length} Major Incident(s) tracked</div>
          </div>
          <div class="mim-stat">
            <div class="mim-stat-lbl">Open PIR Follow-Ups</div>
            <div class="mim-stat-val" style="color:${openActions ? 'var(--status-warn)' : 'var(--status-ok)'};">${openActions} / ${allActions.length}</div>
            <div class="mim-stat-sub">Prevent, Detect &amp; Mitigate items</div>
          </div>
        </section>

        <!-- AI BRIEF PANEL -->
        ${ui.aiBrief ? `
          <section class="mim-card">
            <div class="mim-card-head">
              <span>🤖 AI War Room &amp; Blameless PIR Assistant <span class="mim-badge mim-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="mim-mini-btn" id="mimCopyAiBtn">📋 Copy</button>
                <button type="button" class="mim-mini-btn" id="mimCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="mim-card-body">
              <div class="mim-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="mim-tabs">
          <button type="button" class="mim-tab ${ui.tab === 'warroom' ? 'active' : ''}" data-mim-tab="warroom">🚨 Active War Room (${incidents.length})</button>
          <button type="button" class="mim-tab ${ui.tab === 'comms' ? 'active' : ''}" data-mim-tab="comms">📢 Stakeholder Comms (${activeInc?.commsLog?.length || 0})</button>
          <button type="button" class="mim-tab ${ui.tab === 'pir' ? 'active' : ''}" data-mim-tab="pir">📝 Blameless PIR Studio</button>
          <button type="button" class="mim-tab ${ui.tab === 'metrics' ? 'active' : ''}" data-mim-tab="metrics">⏱️ MTTx &amp; Action Items (${openActions})</button>
        </div>

        ${ui.tab === 'warroom' ? renderWarRoomTab(activeInc, team, isReadOnly) : ''}
        ${ui.tab === 'comms' ? renderCommsTab(activeInc, isReadOnly) : ''}
        ${ui.tab === 'pir' ? renderPirTab(activeInc, isReadOnly) : ''}
        ${ui.tab === 'metrics' ? renderMetricsTab(allActions, team, isReadOnly) : ''}
      </div>

      ${ui.showDeclareModal ? renderDeclareModal(team) : ''}
    `;

    wireEvents(ctx, activeInc, team, user, isReadOnly);
    startClockLoop();
  }

  function renderWarRoomTab(activeInc, team, isReadOnly) {
    return `
      <div class="mim-workbench">
        <!-- LEFT: MAJOR INCIDENT LIST -->
        <aside class="mim-card">
          <div class="mim-card-head">
            <span>🔥 Major Incidents (${incidents.length})</span>
            <button type="button" class="mim-mini-btn" id="mimResetBtn" title="Restore demo MIMs">↺</button>
          </div>
          <div class="mim-card-body" style="gap:9px;">
            ${incidents.map((inc) => {
              const sCls = inc.status === 'Resolved' ? 'mim-b-ok' : inc.severity === 'P0' ? 'mim-b-crit' : 'mim-b-warn';
              return `
                <div class="mim-inc-item sev-${escapeHtml(inc.severity)} st-${escapeHtml(inc.status)} ${activeInc && inc.id === activeInc.id ? 'active' : ''}" data-pick-mim="${escapeHtml(inc.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <div style="display:flex;gap:5px;align-items:center;">
                      <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(inc.id)}</strong>
                      <span class="mim-badge ${inc.severity === 'P0' ? 'mim-b-crit' : 'mim-b-warn'}" style="font-size:10px;padding:2px 6px;">${escapeHtml(inc.severity)}</span>
                    </div>
                    <span class="mim-badge ${sCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(inc.status)}</span>
                  </div>
                  <strong style="font-size:13px;line-height:1.35;">${escapeHtml(inc.title)}</strong>
                  <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:6px;">
                    <code>${escapeHtml(inc.service)}</code>
                    <span>IC: ${escapeHtml(inc.roles.ic)}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </aside>

        <!-- RIGHT: ICS COMMAND DECK & SCRIBE TIMELINE -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeInc ? `
            <section class="mim-card">
              <div class="mim-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeInc.id)} — <code>${escapeHtml(activeInc.service)}</code></span>
                  <span class="mim-badge ${activeInc.status === 'Resolved' ? 'mim-b-ok' : 'mim-b-crit'}">${escapeHtml(activeInc.status.toUpperCase())}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${activeInc.linkedCaseId ? `<button type="button" class="mim-mini-btn" data-open-case="${escapeHtml(activeInc.linkedCaseId)}">🔎 Case #${escapeHtml(activeInc.linkedCaseNumber)}</button>` : ''}
                  ${activeInc.problemId ? `<button type="button" class="mim-mini-btn" id="mimJumpPrbBtn">🔍 ${escapeHtml(activeInc.problemId)}</button>` : ''}
                  ${activeInc.changeId ? `<button type="button" class="mim-mini-btn" id="mimJumpCabBtn">⚖️ ${escapeHtml(activeInc.changeId)}</button>` : ''}
                  <button type="button" class="mim-mini-btn" id="mimJumpDdBtn">🐶 Part 16</button>
                </div>
              </div>
              <div class="mim-card-body">
                <div>
                  <h3 style="margin:0 0 5px;font-size:17px;">${escapeHtml(activeInc.title)}</h3>
                  <div style="font-size:12.5px;color:var(--text-secondary);">Affected Scope: <strong>${escapeHtml(activeInc.affectedAccounts)}</strong></div>
                </div>

                <!-- Bridge & Slack Command Strip -->
                <div class="mim-bridge-bar ${activeInc.status === 'Resolved' ? 'resolved' : ''}">
                  <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                    <span>📞 Bridge: <code>${escapeHtml(activeInc.bridgeUrl)}</code></span>
                    <span>💬 Slack: <code>${escapeHtml(activeInc.slackChannel)}</code></span>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="mim-mini-btn" id="mimCopyBridgeBtn">📋 Copy Bridge Info</button>
                    <select id="mimStageSel" class="mim-select" style="width:auto;padding:5px 10px;font-size:12px;" ${isReadOnly ? 'disabled' : ''}>
                      ${MIM_STAGES.map((st) => `<option value="${escapeHtml(st)}" ${activeInc.status === st ? 'selected' : ''}>Stage: ${escapeHtml(st)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <!-- ICS Command Roles -->
                <div>
                  <strong style="font-size:12.5px;display:block;margin-bottom:8px;">🎖️ Incident Command System (ICS) Roles</strong>
                  <div class="mim-role-grid">
                    ${[
                      ['ic',     'Incident Commander (IC)'],
                      ['tech',   'Technical Lead (TL)'],
                      ['comms',  'Comms & Status Lead'],
                      ['scribe', 'Timeline Scribe']
                    ].map(([rk, lbl]) => `
                      <div class="mim-role-box">
                        <small>${lbl}</small>
                        <select class="mim-select" style="padding:6px 9px;font-size:12.5px;" data-ics-role="${rk}" ${isReadOnly ? 'disabled' : ''}>
                          ${team.map((t) => `<option value="${escapeHtml(t)}" ${activeInc.roles?.[rk] === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                        </select>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <!-- Real-Time Scribe Timeline -->
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px;">
                    <strong style="font-size:13px;">📜 Live War Room Scribe Timeline (${activeInc.timeline.length} events)</strong>
                    <button type="button" class="mim-mini-btn" id="mimPullObsBtn" ${isReadOnly ? 'disabled' : ''}>🔄 Pull Hub 3 Telemetry Snapshot</button>
                  </div>

                  ${!isReadOnly ? `
                    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                      <select id="mimTlTagSel" class="mim-select" style="width:auto;">
                        ${TIMELINE_TAGS.map((tg) => `<option value="${tg}" ${ui.tlTag === tg ? 'selected' : ''}>${tg}</option>`).join('')}
                      </select>
                      <input type="text" id="mimTlInp" class="mim-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.tlText)}" placeholder="Log timestamped action, decision, or telemetry finding..." />
                      <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="mimAddTlBtn">+ Log Event</button>
                    </div>
                  ` : ''}

                  <div class="mim-tl-list">
                    ${activeInc.timeline.slice().reverse().map((ev) => {
                      const tCls = ev.tag === 'Detection' || ev.tag === 'Escalation' ? 'mim-b-crit' : ev.tag === 'Mitigation' || ev.tag === 'Resolution' ? 'mim-b-ok' : ev.tag === 'Comms' ? 'mim-b-ai' : 'mim-b-info';
                      return `
                        <div class="mim-tl-row">
                          <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">${new Date(ev.at).toLocaleTimeString()}</span>
                          <span class="mim-badge ${tCls}" style="font-size:10px;justify-content:center;">${escapeHtml(ev.tag)}</span>
                          <div>
                            <strong>${escapeHtml(ev.actor)}:</strong>
                            <span style="color:var(--text-primary);">${escapeHtml(ev.text)}</span>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderCommsTab(activeInc, isReadOnly) {
    if (!activeInc) return '';
    const draft = ui.commsDraft || buildLocalCommsDraft(activeInc, ui.commsChannel);
    return `
      <div class="mim-split">
        <section class="mim-card">
          <div class="mim-card-head">
            <span>📢 Stakeholder &amp; Statuspage Broadcaster</span>
            <button type="button" class="mim-mini-btn" id="mimAiCommsBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Drafting...' : '🤖 AI Compose Update'}
            </button>
          </div>
          <div class="mim-card-body">
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${['Statuspage External', 'Executive Slack Brief', 'Salesforce Customer Update'].map((ch) => `
                <button type="button" class="mim-mini-btn" data-comms-ch="${escapeHtml(ch)}"
                  style="${ui.commsChannel === ch ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
                  ${escapeHtml(ch)}
                </button>
              `).join('')}
            </div>

            <textarea id="mimCommsArea" class="mim-textarea" style="min-height:175px;font-family:var(--font-mono);font-size:12.5px;" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(draft)}</textarea>

            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">
              <button type="button" class="mim-mini-btn" id="mimCopyCommsBtn">📋 Copy Update</button>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                ${activeInc.linkedCaseId && !isReadOnly ? `<button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="mimPostSfCommsBtn">📧 Post to Case #${escapeHtml(activeInc.linkedCaseNumber)}</button>` : ''}
                <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" id="mimPublishCommsBtn" ${isReadOnly ? 'disabled' : ''}>📣 Log Broadcast &amp; Reset Timer</button>
              </div>
            </div>
          </div>
        </section>

        <section class="mim-card">
          <div class="mim-card-head">
            <span>📬 Sent Broadcast History (${activeInc.commsLog.length})</span>
            <span class="mim-badge mim-b-info">Cadence: Every ${activeInc.cadenceMin}m</span>
          </div>
          <div class="mim-card-body">
            ${activeInc.commsLog.slice().reverse().map((cm) => `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:5px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;">
                  <span class="mim-badge mim-b-ai">${escapeHtml(cm.channel)}</span>
                  <span style="color:var(--text-muted);font-family:var(--font-mono);">${new Date(cm.at).toLocaleTimeString()} • ${escapeHtml(cm.author)}</span>
                </div>
                <div style="font-size:12.5px;line-height:1.55;white-space:pre-wrap;">${escapeHtml(cm.body)}</div>
              </div>
            `).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);">No updates sent yet for ${escapeHtml(activeInc.id)}.</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderPirTab(activeInc, isReadOnly) {
    if (!activeInc) return '';
    const p = activeInc.pir || {};
    const lintWarnings = lintBlamelessPir(p);

    return `
      <section class="mim-card">
        <div class="mim-card-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>📝 Blameless Post-Incident Review (PIR) — ${escapeHtml(activeInc.id)}</span>
            <span class="mim-badge ${p.status === 'Published' ? 'mim-b-ok' : 'mim-b-warn'}">${escapeHtml(p.status || 'Draft')}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="mim-mini-btn" id="mimAiDraftPirBtn" ${ui.aiBusy ? 'disabled' : ''}>🤖 AI Polish PIR</button>
            <button type="button" class="mim-mini-btn" id="mimExportPirBtn2">⬇ Export .md</button>
            <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="mimSavePirBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save PIR</button>
          </div>
        </div>
        <div class="mim-card-body">
          <!-- Blameless Language Linter Banner -->
          ${lintWarnings.length ? `
            <div class="mim-lint-box">
              <strong>⚠️ Blameless Culture Linter (${lintWarnings.length} suggestion${lintWarnings.length > 1 ? 's' : ''}):</strong>
              ${lintWarnings.map((w) => `<div style="margin-top:4px;">• Detected <code>"${escapeHtml(w.term)}"</code> — ${escapeHtml(w.hint)}</div>`).join('')}
            </div>
          ` : `
            <div class="mim-lint-box clean">
              <strong>✓ Blameless Language Check Passed:</strong> Zero blame-oriented terms detected — PIR focuses on systemic resilience and guardrails.
            </div>
          `}

          <div class="mim-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">PIR Review Status</label>
              <select id="pirStatusSel" class="mim-select" ${isReadOnly ? 'disabled' : ''}>
                ${['Draft', 'In Progress', 'Peer Review', 'Published'].map((st) => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Root Cause &amp; Trigger Summary</label>
              <input type="text" id="pirRootCause" class="mim-input" value="${escapeHtml(p.rootCause || '')}" ${isReadOnly ? 'readonly' : ''} />
            </div>
          </div>

          <div class="mim-split">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Executive Summary</label>
              <textarea id="pirSummary" class="mim-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(p.summary || '')}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Customer &amp; SLA Error-Budget Impact</label>
              <textarea id="pirImpact" class="mim-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(p.impact || '')}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--status-ok);margin-bottom:4px;">✅ What Went Well</label>
              <textarea id="pirWell" class="mim-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(p.wentWell || '')}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--status-warn);margin-bottom:4px;">⚠️ What Went Poorly (Systemic Gaps)</label>
              <textarea id="pirPoorly" class="mim-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(p.wentPoorly || '')}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--accent-primary);margin-bottom:4px;">🍀 Where We Got Lucky</label>
              <textarea id="pirLucky" class="mim-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(p.gotLucky || '')}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">🎓 Lessons Learned &amp; Guardrails</label>
              <textarea id="pirLessons" class="mim-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(p.lessons || '')}</textarea>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderMetricsTab(allActions, team, isReadOnly) {
    return `
      <!-- MTTx PHASE BREAKDOWN -->
      <section class="mim-card">
        <div class="mim-card-head">
          <span>⏱️ Major Incident MTTx Phase Breakdown (Detect → Acknowledge → Identify → Mitigate → Resolve)</span>
          <span class="mim-badge mim-b-info">Google SRE Metrics</span>
        </div>
        <div class="mim-card-body">
          ${incidents.map((inc) => {
            const x = inc.mttx || { mttd: 5, mtta: 5, mtti: 15, mttm: 30, mttr: 60 };
            const total = Math.max(1, Number(x.mttd || 0) + Number(x.mtta || 0) + Number(x.mtti || 0) + Number(x.mttm || 0), Number(x.mttr || 1));
            const rawD = Math.max(5, Math.round((Number(x.mttd || 0) / total) * 100));
            const rawA = Math.max(5, Math.round((Number(x.mtta || 0) / total) * 100));
            const rawI = Math.max(8, Math.round((Number(x.mtti || 0) / total) * 100));
            const rawM = Math.max(12, Math.round((Number(x.mttm || 0) / total) * 100));
            const rawSum = rawD + rawA + rawI + rawM;
            const scale = rawSum > 92 ? (92 / rawSum) : 1;
            const pD = Math.round(rawD * scale);
            const pA = Math.round(rawA * scale);
            const pI = Math.round(rawI * scale);
            const pM = Math.round(rawM * scale);
            const pR = Math.max(8, 100 - pD - pA - pI - pM);
            return `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;">
                  <strong>${escapeHtml(inc.id)} — ${escapeHtml(inc.service)} <span class="mim-badge ${inc.severity === 'P0' ? 'mim-b-crit' : 'mim-b-warn'}" style="margin-left:5px;">${escapeHtml(inc.severity)}</span></strong>
                  <span style="font-family:var(--font-mono);font-size:11.5px;">MTTD ${x.mttd}m • MTTA ${x.mtta}m • MTTI ${x.mtti}m • MTTM ${x.mttm}m • <strong>MTTR ${x.mttr}m</strong></span>
                </div>
                <div class="mim-phase-bar">
                  <div style="width:${pD}%;background:#38bdf8;" title="MTTD ${x.mttd}m"></div>
                  <div style="width:${pA}%;background:#8b5cf6;" title="MTTA ${x.mtta}m"></div>
                  <div style="width:${pI}%;background:#f59e0b;" title="MTTI ${x.mtti}m"></div>
                  <div style="width:${pM}%;background:#f43f5e;" title="MTTM ${x.mttm}m"></div>
                  <div style="width:${pR}%;background:#10b981;" title="Verification / Resolve"></div>
                </div>
              </div>
            `;
          }).join('')}
          <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">
            <span style="color:#38bdf8;">■ Detect (MTTD)</span> &nbsp; <span style="color:#8b5cf6;">■ Ack (MTTA)</span> &nbsp; <span style="color:#f59e0b;">■ Identify (MTTI)</span> &nbsp; <span style="color:#f43f5e;">■ Mitigate (MTTM)</span> &nbsp; <span style="color:#10b981;">■ Resolve / Verify</span>
          </div>
        </div>
      </section>

      <!-- PIR ACTION ITEMS -->
      <section class="mim-card">
        <div class="mim-card-head">
          <span>✅ PIR Remediation &amp; Guardrail Action Tracker (${allActions.filter((a) => a.done).length}/${allActions.length} Done)</span>
        </div>
        <div class="mim-card-body">
          ${!isReadOnly ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:11px 13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <select id="mimActIncSel" class="mim-select" style="width:auto;">
                ${incidents.map((i) => `<option value="${escapeHtml(i.id)}" ${i.id === ui.selectedId ? 'selected' : ''}>${escapeHtml(i.id)}</option>`).join('')}
              </select>
              <select id="mimActCatSel" class="mim-select" style="width:auto;">
                ${['Prevent', 'Detect', 'Mitigate', 'Process'].map((c) => `<option value="${c}" ${ui.newActCat === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
              <input type="text" id="mimActTitleInp" class="mim-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.newActTitle)}" placeholder="Add PIR follow-up action item..." />
              <select id="mimActOwnerSel" class="mim-select" style="width:auto;">
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.newActOwner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
              <input type="date" id="mimActDueInp" class="mim-input" style="width:auto;" value="${escapeHtml(ui.newActDue)}" />
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="mimAddActBtn">+ Add Action</button>
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${allActions.map((a) => `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:11px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);opacity:${a.done ? 0.72 : 1};">
                <label style="display:flex;align-items:center;gap:10px;flex:1;min-width:230px;cursor:pointer;">
                  <input type="checkbox" data-toggle-act="${escapeHtml(a.id)}" data-act-mim="${escapeHtml(a.mimId)}" ${a.done ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                  <div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px;">
                      <span class="mim-badge mim-b-info" style="font-size:10px;padding:2px 6px;">${escapeHtml(a.category)}</span>
                      <span class="mim-badge ${a.priority === 'P0' ? 'mim-b-crit' : 'mim-b-warn'}" style="font-size:10px;padding:2px 6px;">${escapeHtml(a.priority)}</span>
                      <code style="font-size:11px;">${escapeHtml(a.mimId)}</code>
                      <strong style="font-size:13px;${a.done ? 'text-decoration:line-through;' : ''}">${escapeHtml(a.title)}</strong>
                    </div>
                    <div style="font-size:11.5px;color:var(--text-muted);">Owner: <strong>${escapeHtml(a.owner)}</strong> &bull; Due: <code>${escapeHtml(a.due)}</code></div>
                  </div>
                </label>
                ${!isReadOnly && !a.done ? `<button type="button" class="mim-mini-btn" style="padding:5px 9px;font-size:11.5px;" data-spawn-act-case="${escapeHtml(a.id)}" data-act-mim="${escapeHtml(a.mimId)}">🎫 Spawn Case</button>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderDeclareModal(team) {
    return `
      <div class="modal-backdrop" id="mimModalBackdrop">
        <div class="mim-modal-box">
          <div class="mim-card-head">
            <span>🚨 Declare Major Incident &amp; Open War Room Bridge</span>
            <button type="button" class="icon-btn" id="mimCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Major Incident Title *</label>
              <input type="text" id="mimNTitle" class="mim-input" placeholder="e.g. Global API Edge 503 Outage in EU-Central" />
            </div>
            <div class="mim-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Severity &amp; Comms Cadence</label>
                <select id="mimNSev" class="mim-select">
                  <option value="P0" selected>P0 Critical (15m Comms Cadence)</option>
                  <option value="P1">P1 High (30m Comms Cadence)</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Primary Service CI *</label>
                <input type="text" id="mimNSvc" class="mim-input" value="svc-api-edge" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Incident Commander (IC)</label>
                <select id="mimNIc" class="mim-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Technical Lead (TL)</label>
                <select id="mimNTech" class="mim-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}" ${t === 'Misba' ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Affected Customers / Blast Radius *</label>
              <input type="text" id="mimNScope" class="mim-input" placeholder="e.g. All EU Enterprise 24/7 accounts" />
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="mimCancelModalBtn">Cancel</button>
            <button type="button" class="mim-danger-btn" id="mimSaveDeclareBtn">🚨 Declare &amp; Start Clock</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeInc, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-mim-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.tab = btn.dataset.mimTab;
        if (ui.tab === 'comms' && activeInc && !ui.commsDraft) {
          ui.commsDraft = buildLocalCommsDraft(activeInc, ui.commsChannel);
        }
        renderUI(ctx);
      });
    });

    // Clean up stray literal placeholder if present in comms tab
    const commsCard = activeContainer.querySelector('.mim-split .mim-card-body > div:first-child');
    if (commsCard && commsCard.textContent.trim().startsWith('{[')) {
      commsCard.remove();
    }

    // Header Actions
    q('mimDeclareBtn')?.addEventListener('click', () => {
      if (isReadOnly) return;
      ui.showDeclareModal = true;
      renderUI(ctx);
    });

    const exportPir = () => {
      if (!activeInc) return;
      downloadFile(buildPirMarkdown(activeInc), `${activeInc.id}-blameless-pir.md`, 'text/markdown');
      ctx.toast(`Exported ${activeInc.id} Blameless PIR (.md).`);
    };
    q('mimExportPirBtn')?.addEventListener('click', exportPir);
    q('mimExportPirBtn2')?.addEventListener('click', exportPir);

    const runAiPir = async (mode) => {
      if (!activeInc) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const tl = activeInc.timeline.map((t) => `[${t.tag} - ${t.actor}] ${t.text}`).join('\n');
        const prompt = mode === 'comms'
          ? `Write a calm, transparent ${ui.commsChannel} update for Major Incident ${activeInc.id} (${activeInc.severity} — ${activeInc.status}) impacting ${activeInc.affectedAccounts}. Recent timeline:\n${tl}\nKeep under 120 words, confirm next update in ${activeInc.cadenceMin} minutes, zero blame.`
          : `Act as a Google SRE Principal Engineer drafting an Executive Blameless PIR Summary for ${activeInc.id} (${activeInc.title} on ${activeInc.service}).\nTimeline:\n${tl}\nRoot Cause: ${activeInc.pir?.rootCause}\nProvide: (1) Crisp 3-sentence Executive Summary, (2) Top 3 Systemic Safeguards, and (3) Customer Trust Recovery Note for Enterprise accounts.`;
        const res = await window.OpsAI.ask({ task: mode === 'comms' ? 'tone_rewrite' : 'handover', prompt });
        if (mode === 'comms') {
          ui.commsDraft = res.text;
          ctx.toast(`AI composed ${ui.commsChannel} update.`);
        } else {
          ui.aiBrief = res;
        }
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    };

    q('mimAiPirBtn')?.addEventListener('click', () => runAiPir('pir'));
    q('mimAiDraftPirBtn')?.addEventListener('click', () => runAiPir('pir'));
    q('mimAiCommsBtn')?.addEventListener('click', () => runAiPir('comms'));

    q('mimCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI PIR Brief.');
    });
    q('mimCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // War Room Tab
    q('mimResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore Demo Major Incidents'))) return;
      incidents = buildSeedIncidents();
      ui.selectedId = incidents[0].id;
      ui.commsDraft = '';
      await persist();
      ctx.toast('Restored demo Major Incidents & PIRs.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-mim]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.selectedId = el.dataset.pickMim;
        ui.commsDraft = '';
        renderUI(ctx);
      });
    });

    q('mimCopyBridgeBtn')?.addEventListener('click', () => {
      if (!activeInc) return;
      navigator.clipboard?.writeText(`${activeInc.id} (${activeInc.severity}) War Room\nBridge: ${activeInc.bridgeUrl}\nSlack: ${activeInc.slackChannel}\nIC: ${activeInc.roles.ic}`);
      ctx.toast('Copied War Room Bridge & Slack coordinates.');
    });

    q('mimStageSel')?.addEventListener('change', async (e) => {
      if (!activeInc || isReadOnly) return;
      const next = e.target.value;
      activeInc.status = next;
      if (next === 'Resolved' && !activeInc.resolvedAt) {
        activeInc.resolvedAt = new Date().toISOString();
      } else if (next !== 'Resolved') {
        activeInc.resolvedAt = '';
      }
      activeInc.timeline.push({
        id: 'TL-' + Date.now().toString(36),
        at: new Date().toISOString(),
        tag: next === 'Resolved' ? 'Resolution' : 'Action',
        actor: user.name,
        text: `Incident stage transitioned to ${next}.`
      });
      await persist();
      window.OpsGuard?.log('mim:stage_changed', `${user.name} moved ${activeInc.id} → ${next}.`, next === 'Resolved' ? 'info' : 'warn');
      ctx.toast(`${activeInc.id} stage updated to ${next}.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-ics-role]').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        if (!activeInc || isReadOnly) return;
        const rk = sel.dataset.icsRole;
        activeInc.roles[rk] = e.target.value;
        await persist();
        window.OpsGuard?.log('mim:ics_role_changed', `Assigned ${rk.toUpperCase()} on ${activeInc.id} to ${e.target.value}.`, 'info');
        ctx.toast(`Updated ${rk.toUpperCase()} → ${e.target.value}.`);
        renderUI(ctx);
      });
    });

    q('mimTlTagSel')?.addEventListener('change', (e) => { ui.tlTag = e.target.value; });
    q('mimTlInp')?.addEventListener('input', (e) => { ui.tlText = e.target.value; });
    q('mimAddTlBtn')?.addEventListener('click', async () => {
      if (!activeInc || isReadOnly) return;
      const txt = (q('mimTlInp')?.value || '').trim();
      if (!txt) { ctx.toast('Enter a timeline event note.'); return; }
      activeInc.timeline.push({
        id: 'TL-' + Date.now().toString(36),
        at: new Date().toISOString(),
        tag: q('mimTlTagSel')?.value || 'Action',
        actor: user.name,
        text: txt
      });
      ui.tlText = '';
      await persist();
      ctx.toast('Logged timestamped War Room timeline event.');
      renderUI(ctx);
    });

    q('mimPullObsBtn')?.addEventListener('click', async () => {
      if (!activeInc || isReadOnly) return;
      const ddSvc = window.OpsDatadog?.getServiceById?.(activeInc.service);
      const lat = ddSvc ? `${Math.round(ddSvc.series.latency.at(-1))}ms p99` : 'live baseline';
      const err = ddSvc ? `${ddSvc.series.error.at(-1)}% err` : 'monitored';
      const frozen = window.OpsSLO?.getFrozenServices?.().includes(activeInc.service) ? 'SLO Freeze ACTIVE' : 'SLO Open';
      activeInc.timeline.push({
        id: 'TL-' + Date.now().toString(36),
        at: new Date().toISOString(),
        tag: 'Action',
        actor: 'Hub 3 Sync',
        text: `Pulled live telemetry for ${activeInc.service}: ${lat}, ${err} (${frozen}).`
      });
      await persist();
      ctx.toast(`Synced Hub 3 snapshot for ${activeInc.service} into timeline!`);
      renderUI(ctx);
    });

    // Cross-module jumps
    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });
    q('mimJumpPrbBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-problem-rca'));
    q('mimJumpCabBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-change-cab'));
    q('mimJumpDdBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id || 'obs-datadog-dash';
      window.OpsModules?.open(id);
    });

    // Comms Tab
    activeContainer.querySelectorAll('[data-comms-ch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.commsChannel = btn.dataset.commsCh;
        ui.commsDraft = activeInc ? buildLocalCommsDraft(activeInc, ui.commsChannel) : '';
        renderUI(ctx);
      });
    });
    q('mimCommsArea')?.addEventListener('input', (e) => { ui.commsDraft = e.target.value; });
    q('mimCopyCommsBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(q('mimCommsArea')?.value || ui.commsDraft || '');
      ctx.toast(`Copied ${ui.commsChannel} broadcast.`);
    });

    q('mimPublishCommsBtn')?.addEventListener('click', async () => {
      if (!activeInc || isReadOnly) return;
      const body = (q('mimCommsArea')?.value || '').trim();
      if (!body) return;
      const nowIso = new Date().toISOString();
      activeInc.commsLog.push({ id: 'CM-' + Date.now().toString(36), at: nowIso, channel: ui.commsChannel, author: user.name, body });
      activeInc.lastCommsAt = nowIso;
      activeInc.timeline.push({ id: 'TL-' + Date.now().toString(36), at: nowIso, tag: 'Comms', actor: user.name, text: `Broadcast sent via ${ui.commsChannel}. Cadence clock reset (${activeInc.cadenceMin}m).` });
      await persist();
      window.OpsGuard?.log('mim:comms_broadcast', `Published ${ui.commsChannel} update for ${activeInc.id}.`, 'info');
      ctx.toast(`📣 Broadcast logged & ${activeInc.cadenceMin}m cadence timer reset!`);
      renderUI(ctx);
    });

    q('mimPostSfCommsBtn')?.addEventListener('click', async () => {
      if (!activeInc?.linkedCaseId || isReadOnly) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const body = (q('mimCommsArea')?.value || '').trim();
      if (!body) return;
      await window.OpsTickets.addFeedEntry(activeInc.linkedCaseId, { type: 'public', body });
      activeInc.lastCommsAt = new Date().toISOString();
      activeInc.commsLog.push({ id: 'CM-' + Date.now().toString(36), at: activeInc.lastCommsAt, channel: `Salesforce Case #${activeInc.linkedCaseNumber}`, author: user.name, body });
      await persist();
      ctx.toast(`📧 Posted stakeholder update directly to Case #${activeInc.linkedCaseNumber}!`);
      renderUI(ctx);
    });

    // PIR Tab
    q('mimSavePirBtn')?.addEventListener('click', async () => {
      if (!activeInc || isReadOnly) return;
      activeInc.pir = {
        status: q('pirStatusSel')?.value || 'Draft',
        rootCause: (q('pirRootCause')?.value || '').trim(),
        summary: (q('pirSummary')?.value || '').trim(),
        impact: (q('pirImpact')?.value || '').trim(),
        wentWell: (q('pirWell')?.value || '').trim(),
        wentPoorly: (q('pirPoorly')?.value || '').trim(),
        gotLucky: (q('pirLucky')?.value || '').trim(),
        lessons: (q('pirLessons')?.value || '').trim()
      };
      await persist();
      window.OpsGuard?.log('mim:pir_saved', `Saved Blameless PIR for ${activeInc.id} (${activeInc.pir.status}).`, 'info');
      ctx.toast(`Saved Blameless PIR for ${activeInc.id} (Blameless Linter refreshed).`);
      renderUI(ctx);
    });

    // Metrics & Actions Tab
    q('mimActCatSel')?.addEventListener('change', (e) => { ui.newActCat = e.target.value; });
    q('mimActTitleInp')?.addEventListener('input', (e) => { ui.newActTitle = e.target.value; });
    q('mimActOwnerSel')?.addEventListener('change', (e) => { ui.newActOwner = e.target.value; });
    q('mimActDueInp')?.addEventListener('change', (e) => { ui.newActDue = e.target.value; });

    q('mimAddActBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      const title = (q('mimActTitleInp')?.value || '').trim();
      const target = incidents.find((i) => i.id === (q('mimActIncSel')?.value || ui.selectedId));
      if (!title || !target) { ctx.toast('Enter an action item title.'); return; }
      target.actions.unshift({
        id: 'ACT-' + Math.floor(400 + Math.random() * 590),
        category: q('mimActCatSel')?.value || 'Prevent',
        title,
        owner: q('mimActOwnerSel')?.value || user.name,
        due: q('mimActDueInp')?.value || '2026-12-18',
        priority: target.severity === 'P0' ? 'P0' : 'P1',
        done: false
      });
      ui.newActTitle = '';
      await persist();
      ctx.toast(`Added PIR follow-up to ${target.id}.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-act]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly) return;
        const inc = incidents.find((i) => i.id === chk.dataset.actMim);
        const item = inc?.actions?.find((a) => a.id === chk.dataset.toggleAct);
        if (!item) return;
        item.done = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-spawn-act-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const inc = incidents.find((i) => i.id === btn.dataset.actMim);
        const item = inc?.actions?.find((a) => a.id === btn.dataset.spawnActCase);
        if (!inc || !item) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Problem',
          subject: `[PIR ${inc.id} • ${item.category}] ${item.title}`,
          description: `Follow-up guardrail spawned from Part 28 Blameless PIR (${inc.id} — ${inc.title}).\nDue: ${item.due}\nService CI: ${inc.service}`,
          accountName: 'Internal Engineering Reliability',
          contactName: item.owner,
          priority: item.priority || 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: item.owner,
          cmdbCi: inc.service,
          origin: 'MIM PIR Studio',
          tags: ['pir-action', item.category.toLowerCase(), inc.id.toLowerCase()]
        });
        ctx.toast(`Spawned Salesforce PIR Follow-Up Case #${created.caseNumber}!`);
      });
    });

    // Declare Major Incident Modal
    const closeMod = () => { ui.showDeclareModal = false; renderUI(ctx); };
    q('mimCloseModalBtn')?.addEventListener('click', closeMod);
    q('mimCancelModalBtn')?.addEventListener('click', closeMod);
    q('mimModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'mimModalBackdrop') closeMod(); });

    q('mimSaveDeclareBtn')?.addEventListener('click', async () => {
      const title = (q('mimNTitle')?.value || '').trim();
      const scope = (q('mimNScope')?.value || '').trim();
      if (!title || !scope) { ctx.toast('Incident Title and Affected Scope are required.'); return; }
      const sev = q('mimNSev')?.value || 'P0';
      const num = String(incidents.length + 1).padStart(2, '0');
      const nowIso = new Date().toISOString();
      const created = {
        id: `MIM-2026-${num}`,
        title,
        severity: sev,
        status: 'Declared',
        service: (q('mimNSvc')?.value || 'svc-api-edge').trim(),
        affectedAccounts: scope,
        bridgeUrl: `https://meet.opscommand.internal/warroom-mim-2026-${num}`,
        slackChannel: `#inc-2026-${num}-bridge`,
        cadenceMin: sev === 'P0' ? 15 : 30,
        linkedCaseId: '',
        linkedCaseNumber: '',
        problemId: '',
        changeId: '',
        traceId: '',
        startedAt: nowIso,
        lastCommsAt: nowIso,
        resolvedAt: '',
        roles: {
          ic: q('mimNIc')?.value || user.name,
          tech: q('mimNTech')?.value || 'Misba',
          comms: 'Bhavana',
          scribe: 'Bhavana'
        },
        mttx: { mttd: 2, mtta: 2, mtti: 5, mttm: 10, mttr: 15 },
        timeline: [
          { id: 'TL-' + Date.now().toString(36), at: nowIso, tag: 'Escalation', actor: user.name, text: `Declared ${sev} Major Incident & opened War Room bridge.` }
        ],
        commsLog: [],
        pir: { status: 'Draft', summary: title, impact: scope, rootCause: '', wentWell: '', wentPoorly: '', gotLucky: '', lessons: '' },
        actions: []
      };
      incidents.unshift(created);
      await persist();
      window.OpsGuard?.log('mim:declared', `${user.name} declared ${sev} Major Incident ${created.id}: ${created.title}.`, 'warn');
      ui.showDeclareModal = false;
      ui.selectedId = created.id;
      ui.tab = 'warroom';
      ctx.toast(`🚨 Declared ${created.id} — War Room bridge & clock started!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 28 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      if (clockTimer) { clearInterval(clockTimer); clockTimer = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();