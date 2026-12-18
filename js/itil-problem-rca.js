/* ==========================================================================
   PART 24: OpsCommand 360 — Problem Management & 5-Whys RCA Studio (Hub 4)
   File: js/itil-problem-rca.js
   Exposes: window.OpsProblems (Problem Ledger, 5-Whys, Fishbone & CAPA Engine)
   Registers: OpsModules.register('itil-problem-rca', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '24')?.id) ||
    'itil-problem-rca';
  const VAULT_NS = 'itil_problem_rca';

  const PROBLEM_STAGES = [
    'Logged',
    'Investigating',
    'Known Error',
    'Fix In Progress',
    'Closed'
  ];

  const RCA_CATEGORIES = [
    'Config & Release Regression',
    'Capacity & Resource Exhaustion',
    'Identity / Integration Contract',
    'Database Lock & Query Design',
    'Third-Party Vendor Dependency',
    'Observability / Alerting Gap'
  ];

  const FISHBONE_KEYS = [
    { key: 'code',    label: 'Code & Release',     color: '#8b5cf6', top: true,  x: 155 },
    { key: 'infra',   label: 'Infra & Database',   color: '#f59e0b', top: true,  x: 375 },
    { key: 'config',  label: 'Config & Flags',     color: '#0ea5e9', top: true,  x: 595 },
    { key: 'monitor', label: 'Monitoring & SLO',   color: '#10b981', top: false, x: 155 },
    { key: 'process', label: 'Process & CAB',      color: '#ec4899', top: false, x: 375 },
    { key: 'vendor',  label: 'External / Vendor',  color: '#06b6d4', top: false, x: 595 }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED ITIL PROBLEM RECORDS (CORRELATED WITH HUB 2 & HUB 3 INCIDENTS)
     ------------------------------------------------------------------------ */
  function buildSeedProblems() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'PRB-1001',
        title: 'Webhook Dispatcher 504 Storm via HikariCP Pool Exhaustion (v4.12.3)',
        service: 'svc-webhook-dispatcher',
        priority: 'P0',
        status: 'Known Error',
        category: 'Config & Release Regression',
        owner: 'Dayanidhi',
        linkedCaseIds: ['SF-00491822'],
        linkedCaseNumbers: ['00491822'],
        traceId: 'dd-trace-9f8a7c412',
        deployVersion: 'v4.12.3',
        jiraKey: 'ENG-4419',
        kedbId: '',
        rfcDrafted: false,
        impactSummary: '40+ min webhook delivery timeouts for Acme FinTech & Nordic Freight; 6.3% 5xx surge; SLO error budget dropped to 18%.',
        workaround: 'Flip kill-switch webhook.hikari_strict_pool_cap to 0% in Part 23 or execute argocd rollback to v4.12.2 (restores maxPoolSize=250).',
        permanentFix: 'Restore HikariCP maxPoolSize=250, deploy PgBouncer transaction pooling in ap-south-1, and add CI config-lint guardrail rejecting pool reductions >20%.',
        whys: [
          'Why did payment webhooks time out with HTTP 504 at Envoy BOM-02?',
          'Because svc-webhook-dispatcher threads waited >30,000ms for a Postgres connection from HikariPool-1.',
          'Why were all 100/100 HikariCP connections saturated with 48+ threads queued?',
          'Because release v4.12.3 cut hikari.maxPoolSize (250 → 100) while simultaneously raising batchConcurrency to 64.',
          'Why did this mismatched pool/concurrency config pass CI/CD into production? Because staging lacks peak-settlement load parity and had no automated HikariCP config-ratio check.'
        ],
        fishbone: {
          code:    ['v4.12.3 bumped batchConcurrency to 64', 'Missing connection-wait circuit breaker'],
          infra:   ['RDS Postgres lock wait (2.2s) on webhook_deliveries', 'HPA capped at 8/8 replicas'],
          config:  ['hikari.maxPoolSize lowered 250 -> 100', 'connectionTimeoutMs raised to 30s'],
          monitor: ['Pool saturation alert fired after 504s started'],
          process: ['No load-test gate on DB pool config PRs', 'Deployed during peak settlement window'],
          vendor:  ['Downstream customer hook latency spikes']
        },
        capas: [
          { id: 'CAPA-101', title: 'Add CI/CD guardrail validating hikari.maxPoolSize >= batchConcurrency * 3', owner: 'Dayanidhi', due: '2026-12-12', priority: 'P0', done: false },
          { id: 'CAPA-102', title: 'Deploy PgBouncer pooler in front of rds-pg-primary-bom', owner: 'Misba', due: '2026-12-15', priority: 'P1', done: false },
          { id: 'CAPA-103', title: 'Raise svc-webhook-dispatcher HPA ceiling 8 -> 14 & RAM 4096Mi', owner: 'Bhavana', due: '2026-12-11', priority: 'P1', done: true }
        ],
        createdAt: new Date(now - 3.2 * hr).toISOString(),
        updatedAt: new Date(now - 0.5 * hr).toISOString()
      },
      {
        id: 'PRB-1002',
        title: 'Okta SCIM Newly Provisioned Users Hit SAML 401 Redirect Loop',
        service: 'svc-sso-gateway',
        priority: 'P1',
        status: 'Investigating',
        category: 'Identity / Integration Contract',
        owner: 'Bhavana',
        linkedCaseIds: ['SF-00491825'],
        linkedCaseNumbers: ['00491825'],
        traceId: 'dd-trace-3a1c8e901',
        deployVersion: 'v3.9.1',
        jiraKey: 'ENG-4398',
        kedbId: '',
        rfcDrafted: false,
        impactSummary: 'Clinical hires at Kinetix Health blocked from SSO login (2.7% HTTP 401 rate on /sso/saml/callback).',
        workaround: 'Kill flag saml.enforce_email_nameid_only in Part 23 OR have customer IdP admin set Okta NameID format explicitly to EmailAddress.',
        permanentFix: 'Add graceful NameID fallback parser in svc-sso-gateway v3.9.2 with structured warning telemetry instead of hard 401 reject.',
        whys: [
          'Why are new Kinetix Health clinicians failing SSO login with HTTP 401?',
          'Because svc-sso-gateway rejects their SAML assertions with SAML_NAMEID_FORMAT_MISMATCH.',
          'Why did assertions start failing after SCIM onboarding when existing users still work?',
          'Because v3.9.1 enabled strict emailAddress NameID enforcement while Kinetix Okta SCIM sends urn:unspecified for new hires.',
          'Why was strict validation turned on without tenant compatibility checks? Because SSO canary telemetry did not segment IdP NameID formats prior to rollout.'
        ],
        fishbone: {
          code:    ['v3.9.1 strict NameID parser throws hard 401'],
          infra:   ['No infra saturation (CPU 51%)'],
          config:  ['Flag saml.enforce_email_nameid_only at 35%'],
          monitor: ['Synthetic SSO probe only checked HTTP 200 on default tenant'],
          process: ['Missing pre-rollout IdP attribute audit'],
          vendor:  ['Okta SCIM template defaults NameID to unspecified']
        },
        capas: [
          { id: 'CAPA-201', title: 'Ship v3.9.2 soft-fallback NameID mapping with deprecation log', owner: 'Bhavana', due: '2026-12-13', priority: 'P1', done: false },
          { id: 'CAPA-202', title: 'Publish Okta SAML NameID checklist in Customer Onboarding KB', owner: 'Misba', due: '2026-12-14', priority: 'P2', done: false }
        ],
        createdAt: new Date(now - 5.8 * hr).toISOString(),
        updatedAt: new Date(now - 1.4 * hr).toISOString()
      },
      {
        id: 'PRB-1003',
        title: 'Large UTF-8 CSV Exports Trigger Container OOMKilled (Exit 137)',
        service: 'svc-sf-sync-bridge',
        priority: 'P1',
        status: 'Fix In Progress',
        category: 'Capacity & Resource Exhaustion',
        owner: 'Misba',
        linkedCaseIds: [],
        linkedCaseNumbers: ['00491764'],
        traceId: 'dd-trace-otel-7741',
        deployVersion: 'v2.14.4',
        jiraKey: 'ENG-4382',
        kedbId: '',
        rfcDrafted: true,
        impactSummary: 'Enterprise exports >150k rows crash sf-sync-export pods at 2048Mi RAM, returning Envoy HTTP 502 to Nordic Freight.',
        workaround: 'Disable flag export.csv_in_memory_buffer or advise customers to split exports into 30-day date chunks (<80k rows).',
        permanentFix: 'Replace in-memory CSV builder with streaming Node/Java chunked cursor piped directly to S3 presigned download + bump pod RAM to 4096Mi.',
        whys: [
          'Why did GET /v2/reports/export-csv return HTTP 502 Bad Gateway?',
          'Because Envoy lost upstream connection when pod sf-sync-export-9a1d terminated with Exit Code 137 (OOMKilled).',
          'Why did the pod exceed its 2048Mi Kubernetes memory limit?',
          'Because ExportWorker loaded all 185,000 Postgres result rows into an in-memory UTF-8 string buffer before writing the response.',
          'Why was an unbounded query permitted in-memory? Because the v2.14.4 UTF-8 BOM patch bypassed the streaming pagination helper.'
        ],
        fishbone: {
          code:    ['UTF-8 BOM patch buffered full 185k-row array in heap'],
          infra:   ['Pod memory limit fixed at 2048Mi', 'Heavy query ran against primary instead of read replica'],
          config:  ['Flag export.csv_in_memory_buffer enabled at 50%'],
          monitor: ['No heap-growth alert prior to OOMKill'],
          process: ['Unit tests only validated 500-row CSV fixtures'],
          vendor:  ['Excel requires UTF-8 BOM header for Nordic characters']
        },
        capas: [
          { id: 'CAPA-301', title: 'Refactor ExportWorker to stream 5k-row chunks + UTF-8 BOM prefix', owner: 'Misba', due: '2026-12-13', priority: 'P1', done: false },
          { id: 'CAPA-302', title: 'Route export SELECT queries to rds-pg-replica-01', owner: 'Dayanidhi', due: '2026-12-16', priority: 'P2', done: true }
        ],
        createdAt: new Date(now - 22 * hr).toISOString(),
        updatedAt: new Date(now - 4 * hr).toISOString()
      },
      {
        id: 'PRB-1004',
        title: 'Duplicate Stripe Proration Invoice Events on Concurrent Retry',
        service: 'svc-billing-stripe',
        priority: 'P2',
        status: 'Closed',
        category: 'Database Lock & Query Design',
        owner: 'Misba',
        linkedCaseIds: ['SF-00491811'],
        linkedCaseNumbers: ['00491811'],
        traceId: 'dd-trace-bil-771',
        deployVersion: 'v4.6.1',
        jiraKey: 'ENG-4345',
        kedbId: 'KE-0041',
        rfcDrafted: true,
        impactSummary: 'Vertex Logistics received a duplicate proration charge; resolved via Part 12 Credit Memo and v4.6.1 idempotency guard.',
        workaround: 'Issue credit memo via Part 12 Catalog (CAT-04) and suppress duplicate 409 retry alerts.',
        permanentFix: 'Added unique Postgres constraint uniq_idem_key_invoice + 24h Stripe idempotency deduplication window in v4.6.1.',
        whys: [
          'Why was Vertex Logistics billed twice for the same seat upgrade?',
          'Because svc-billing-stripe processed two identical Stripe webhook retries simultaneously.',
          'Why did the second worker not detect the first finalized invoice?',
          'Because the billing_ledger table lacked a unique constraint on idempotency_key.',
          'Why was no constraint added initially? Because early billing endpoints assumed at-most-once webhook delivery.'
        ],
        fishbone: {
          code:    ['Non-atomic read-then-write check in BillingWorker'],
          infra:   ['Missing UNIQUE index on billing_ledger.idempotency_key'],
          config:  ['24h dedup window disabled prior to v4.6.1'],
          monitor: ['Duplicate invoice only caught via customer ticket'],
          process: ['Billing schema review lacked idempotency checklist'],
          vendor:  ['Stripe at-least-once webhook retry semantics']
        },
        capas: [
          { id: 'CAPA-401', title: 'Deploy v4.6.1 UNIQUE idempotency constraint & AIOps 409 suppression', owner: 'Misba', due: '2026-12-09', priority: 'P2', done: true }
        ],
        createdAt: new Date(now - 54 * hr).toISOString(),
        updatedAt: new Date(now - 10 * hr).toISOString()
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let problems = buildSeedProblems();

  const ui = {
    tab: 'workbench', // 'workbench' | 'fishbone' | 'capa' | 'trends'
    search: '',
    statusFilter: 'all',
    selectedId: 'PRB-1001',
    capaOwnerFilter: 'all',
    fishCat: 'code',
    fishNewText: '',
    newCapaTitle: '',
    newCapaOwner: 'Dayanidhi',
    newCapaDue: '2026-12-15',
    newCapaPrio: 'P1',
    showNewModal: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (prb- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('prb-styles')) return;
    const style = document.createElement('style');
    style.id = 'prb-styles';
    style.textContent = `
      .prb-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .prb-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .prb-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .prb-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .prb-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .prb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .prb-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .prb-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .prb-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .prb-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .prb-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .prb-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .prb-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .prb-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .prb-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .prb-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .prb-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .prb-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .prb-workbench { display: grid; grid-template-columns: 355px minmax(0, 1fr); gap: 18px; align-items: start; }
      .prb-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .prb-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .prb-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .prb-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .prb-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .prb-item.p-P0 { border-left-color: var(--status-crit); }
      .prb-item.p-P1 { border-left-color: var(--status-warn); }
      .prb-item.st-Closed { border-left-color: var(--status-ok); opacity: 0.82; }

      /* 5-Whys Chain */
      .prb-why-list { display: flex; flex-direction: column; gap: 10px; }
      .prb-why-step {
        display: grid; grid-template-columns: 74px 1fr; gap: 10px; align-items: start;
        padding: 10px 12px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .prb-why-num {
        display: inline-flex; align-items: center; justify-content: center;
        padding: 6px 8px; border-radius: 9px; font-family: var(--font-mono);
        font-size: 11px; font-weight: 800; color: #fff; background: var(--accent-gradient);
      }
      .prb-why-step.is-root .prb-why-num { background: linear-gradient(135deg, #e11d48, #f43f5e); }

      /* Fishbone SVG */
      .prb-fish-box {
        padding: 14px; border-radius: 14px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); overflow-x: auto;
      }
      .prb-fish-svg { width: 100%; min-width: 740px; height: 320px; display: block; }
      .prb-bone-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 12px; }
      .prb-bone-card {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px;
      }

      /* CAPA Rows */
      .prb-capa-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .prb-capa-row.done { opacity: 0.72; }

      .prb-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .prb-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .prb-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .prb-input, .prb-select, .prb-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .prb-textarea { min-height: 76px; resize: vertical; line-height: 1.5; }
      .prb-input:focus, .prb-select:focus, .prb-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .prb-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .prb-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .prb-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .prb-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .prb-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .prb-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .prb-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .prb-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .prb-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .prb-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .prb-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .prb-modal-box {
        width: 100%; max-width: 640px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1020px) {
        .prb-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .prb-wrap { gap: 14px; }
        .prb-header { padding: 16px; }
        .prb-header h2 { font-size: 17px; }
        .prb-toolbar { width: 100%; }
        .prb-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .prb-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .prb-stat { padding: 13px 14px; }
        .prb-stat-val { font-size: 20px; }
        .prb-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .prb-tabs::-webkit-scrollbar { display: none; }
        .prb-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .prb-split, .prb-form-grid, .prb-bone-grid { grid-template-columns: 1fr; }
        .prb-why-step { grid-template-columns: 1fr; gap: 6px; }
        .prb-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE, FISHBONE SVG, RCA MARKDOWN & GLOBAL API: window.OpsProblems
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('problems_v1');
        if (Array.isArray(saved) && saved.length) problems = saved;
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('problems_v1', problems, { pinned: true });
    }
    window.OpsBus?.emit('problem:updated', {
      total: problems.length,
      open: problems.filter((p) => p.status !== 'Closed').length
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

  function buildRcaMarkdown(p) {
    const whysMd = (p.whys || []).map((w, i) => `${i + 1}. **Why #${i + 1}${i === 4 ? ' (Root Cause)' : ''}:** ${w}`).join('\n');
    const capaMd = (p.capas || []).map((c) => `- [${c.done ? 'x' : ' '}] **${c.priority}** ${c.title} _(Owner: ${c.owner}, Due: ${c.due})_`).join('\n');
    const boneMd = FISHBONE_KEYS.map((b) => {
      const items = p.fishbone?.[b.key] || [];
      return items.length ? `- **${b.label}:** ${items.join('; ')}` : '';
    }).filter(Boolean).join('\n');

    return [
      `# ITIL v4 Problem & 5-Whys Root Cause Analysis — ${p.id}`,
      `**Title:** ${p.title}`,
      `**Service CI:** \`${p.service}\` | **Priority:** ${p.priority} | **Status:** ${p.status} | **Owner:** ${p.owner}`,
      `**Correlated Artifacts:** Cases ${p.linkedCaseNumbers?.map((n) => '#' + n).join(', ') || 'None'} | Trace \`${p.traceId || 'N/A'}\` | Deploy \`${p.deployVersion || 'N/A'}\` | Jira \`${p.jiraKey || 'N/A'}\``,
      ``,
      `## Business Impact`,
      p.impactSummary,
      ``,
      `## 5-Whys Interrogation Ladder`,
      whysMd,
      ``,
      `## Ishikawa (Fishbone) Contributing Factors`,
      boneMd || '_None logged._',
      ``,
      `## Temporary Workaround (KEDB Ready)`,
      p.workaround || '_None documented yet._',
      ``,
      `## Permanent Engineering Fix`,
      p.permanentFix || '_Pending L3 design._',
      ``,
      `## CAPA — Corrective & Preventive Actions`,
      capaMd || '_No action items logged._'
    ].join('\n');
  }

  function buildFishboneSvg(p) {
    const spineY = 160;
    return `
      <svg class="prb-fish-svg" viewBox="0 0 860 320" aria-label="Ishikawa Fishbone Diagram">
        <!-- Central Spine -->
        <line x1="30" y1="${spineY}" x2="695" y2="${spineY}" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" />
        <polygon points="695,${spineY - 7} 710,${spineY} 695,${spineY + 7}" fill="#38bdf8" />

        <!-- Problem Head Box -->
        <rect x="712" y="108" width="140" height="104" rx="14" fill="rgba(244,63,94,0.16)" stroke="#f43f5e" stroke-width="2.2" />
        <text x="782" y="132" text-anchor="middle" fill="#f43f5e" font-size="11" font-family="monospace" font-weight="800">${escapeHtml(p.id)} (${escapeHtml(p.priority)})</text>
        <text x="782" y="154" text-anchor="middle" fill="currentColor" font-size="10.5" font-weight="700">${escapeHtml(p.service.replace('svc-', ''))}</text>
        <text x="782" y="176" text-anchor="middle" fill="currentColor" opacity="0.8" font-size="9.5">${escapeHtml((p.title || '').slice(0, 20))}...</text>
        <text x="782" y="196" text-anchor="middle" fill="#38bdf8" font-size="9.5" font-family="monospace">${escapeHtml(p.status)}</text>

        <!-- 6 Category Ribs -->
        ${FISHBONE_KEYS.map((b) => {
          const items = (p.fishbone?.[b.key] || []).slice(0, 3);
          const yHead = b.top ? 28 : 292;
          const xTail = b.x + 56;
          return `
            <g>
              <line x1="${b.x}" y1="${yHead}" x2="${xTail}" y2="${spineY}" stroke="${b.color}" stroke-width="2.2" opacity="0.88" />
              <rect x="${b.x - 66}" y="${b.top ? 6 : 292}" width="136" height="22" rx="11" fill="${b.color}" />
              <text x="${b.x + 2}" y="${b.top ? 21 : 307}" text-anchor="middle" fill="#ffffff" font-size="10" font-family="sans-serif" font-weight="700">${escapeHtml(b.label)} (${(p.fishbone?.[b.key] || []).length})</text>
              ${items.map((txt, idx) => {
                const t = (idx + 1) / (items.length + 1);
                const ix = b.x + (xTail - b.x) * t;
                const iy = yHead + (spineY - yHead) * t;
                const shortTxt = txt.length > 26 ? txt.slice(0, 25) + '…' : txt;
                return `
                  <line x1="${ix - 14}" y1="${iy}" x2="${ix}" y2="${iy}" stroke="${b.color}" stroke-width="1.5" />
                  <circle cx="${ix}" cy="${iy}" r="3" fill="${b.color}" />
                  <text x="${ix - 18}" y="${iy + 3}" text-anchor="end" fill="currentColor" font-size="9.5" font-family="sans-serif" opacity="0.92">${escapeHtml(shortTxt)}</text>
                `;
              }).join('')}
            </g>
          `;
        }).join('')}
      </svg>
    `;
  }

  function detectRecurringTicketClusters() {
    const allCases = window.OpsTickets?.list?.() || [];
    const byCi = new Map();
    allCases.forEach((c) => {
      const ci = c.cmdbCi || c.queue || 'svc-core-api';
      if (!byCi.has(ci)) byCi.set(ci, []);
      byCi.get(ci).push(c);
    });
    return Array.from(byCi.entries())
      .map(([ci, list]) => ({
        ci,
        count: list.length,
        cases: list,
        hasProblem: problems.some((p) => p.service === ci && p.status !== 'Closed')
      }))
      .sort((a, b) => b.count - a.count);
  }

  const OpsProblems = {
    async ready() { await hydrate(); return problems.slice(); },
    list: () => problems.slice(),
    getById: (id) => problems.find((p) => p.id === id) || null,
    getKnownErrors: () => problems.filter((p) => p.status === 'Known Error' || Boolean(p.kedbId))
  };
  window.OpsProblems = OpsProblems;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const openCount = problems.filter((p) => p.status !== 'Closed').length;
    const knownErrorsCount = problems.filter((p) => p.status === 'Known Error' || Boolean(p.kedbId)).length;
    const allCapas = problems.flatMap((p) => (p.capas || []).map((c) => ({ ...c, problemId: p.id, service: p.service })));
    const openCapas = allCapas.filter((c) => !c.done).length;
    const linkedIncCount = problems.reduce((acc, p) => acc + (p.linkedCaseNumbers?.length || 0), 0);

    const q = ui.search.trim().toLowerCase();
    const visibleProblems = problems.filter((p) => {
      if (ui.statusFilter !== 'all' && p.status !== ui.statusFilter) return false;
      if (!q) return true;
      return `${p.id} ${p.title} ${p.service} ${p.owner} ${p.category} ${p.jiraKey}`.toLowerCase().includes(q);
    });

    let activeProb = problems.find((p) => p.id === ui.selectedId) || visibleProblems[0] || problems[0];
    if (activeProb) ui.selectedId = activeProb.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="prb-wrap">
        <!-- HEADER -->
        <section class="prb-header">
          <div>
            <h2>
              🔍 Problem Management &amp; 5-Whys RCA Studio
              <span class="prb-badge prb-b-info">HUB 4 • 1/6 LIVE</span>
              <span class="prb-badge ${openCount ? 'prb-b-warn' : 'prb-b-ok'}">${openCount} ACTIVE PROBLEM(S)</span>
            </h2>
            <p>Eliminate recurring Salesforce incidents with structured 5-Whys interrogation, SVG Fishbone analysis, CAPA tracking, and 1-click KEDB/CAB promotion.</p>
          </div>
          <div class="prb-toolbar">
            <button type="button" class="btn-secondary" id="prbExportMdBtn" ${!activeProb ? 'disabled' : ''}>⬇ Export RCA .md</button>
            <button type="button" class="btn-secondary" id="prbAiRcaBtn" ${ui.aiBusy || !activeProb ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Synthesizing RCA...' : '🤖 AI 5-Whys &amp; RCA Coach'}
            </button>
            <button type="button" class="btn-primary" id="prbNewBtn" ${isReadOnly ? 'disabled' : ''}>+ Log Problem Record</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="prb-stats">
          <div class="prb-stat">
            <div class="prb-stat-lbl">Open Problem Records</div>
            <div class="prb-stat-val" style="color:${openCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${openCount} / ${problems.length}</div>
            <div class="prb-stat-sub">${problems.filter((p) => p.priority === 'P0' && p.status !== 'Closed').length} P0 Critical RCA active</div>
          </div>
          <div class="prb-stat">
            <div class="prb-stat-lbl">Known Errors &amp; KEDB</div>
            <div class="prb-stat-val" style="color:var(--accent-primary);">${knownErrorsCount}</div>
            <div class="prb-stat-sub">Documented workarounds ready for Part 25</div>
          </div>
          <div class="prb-stat">
            <div class="prb-stat-lbl">Linked Salesforce Cases</div>
            <div class="prb-stat-val">${linkedIncCount}</div>
            <div class="prb-stat-sub">Correlated across Hub 2 &amp; Hub 3</div>
          </div>
          <div class="prb-stat">
            <div class="prb-stat-lbl">Open CAPA Action Items</div>
            <div class="prb-stat-val" style="color:${openCapas ? 'var(--status-crit)' : 'var(--status-ok)'};">${openCapas} / ${allCapas.length}</div>
            <div class="prb-stat-sub">${allCapas.length ? Math.round(((allCapas.length - openCapas) / allCapas.length) * 100) : 100}% preventive actions completed</div>
          </div>
        </section>

        <!-- AI RCA SYNTHESIS PANEL -->
        ${ui.aiBrief ? `
          <section class="prb-card">
            <div class="prb-card-head">
              <span>🤖 AI Root-Cause &amp; Prevention Advisory <span class="prb-badge prb-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="prb-mini-btn" id="prbCopyAiBtn">📋 Copy</button>
                <button type="button" class="prb-mini-btn" id="prbCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="prb-card-body">
              <div class="prb-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="prb-tabs">
          <button type="button" class="prb-tab ${ui.tab === 'workbench' ? 'active' : ''}" data-prb-tab="workbench">🔎 Problems &amp; 5-Whys (${problems.length})</button>
          <button type="button" class="prb-tab ${ui.tab === 'fishbone' ? 'active' : ''}" data-prb-tab="fishbone">🐟 Ishikawa Fishbone</button>
          <button type="button" class="prb-tab ${ui.tab === 'capa' ? 'active' : ''}" data-prb-tab="capa">✅ CAPA Tracker (${openCapas} Open)</button>
          <button type="button" class="prb-tab ${ui.tab === 'trends' ? 'active' : ''}" data-prb-tab="trends">📊 Recurrence &amp; Trends</button>
        </div>

        ${ui.tab === 'workbench' ? renderWorkbenchTab(visibleProblems, activeProb, team, isReadOnly) : ''}
        ${ui.tab === 'fishbone' ? renderFishboneTab(activeProb, isReadOnly) : ''}
        ${ui.tab === 'capa' ? renderCapaTab(allCapas, team, isReadOnly) : ''}
        ${ui.tab === 'trends' ? renderTrendsTab(isReadOnly) : ''}
      </div>

      ${ui.showNewModal ? renderNewProblemModal(team) : ''}
    `;

    wireEvents(ctx, activeProb, team, user, isReadOnly);
  }

  function renderWorkbenchTab(visibleProblems, activeProb, team, isReadOnly) {
    return `
      <div class="prb-workbench">
        <!-- LEFT: PROBLEM LEDGER -->
        <aside class="prb-card">
          <div class="prb-card-head">
            <span>📋 Problem Ledger (${visibleProblems.length})</span>
            <button type="button" class="prb-mini-btn" id="prbResetBtn" title="Restore demo problems">↺</button>
          </div>
          <div class="prb-card-body" style="gap:10px;">
            <input type="search" id="prbSearchInp" class="prb-input" value="${escapeHtml(ui.search)}" placeholder="Search PRB ID, service, Jira, owner..." />
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['all', ...PROBLEM_STAGES].map((st) => `
                <button type="button" class="prb-mini-btn" style="padding:4px 8px;font-size:11px;${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-prb-st="${escapeHtml(st)}">
                  ${st === 'all' ? 'All' : st}
                </button>
              `).join('')}
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:600px;overflow-y:auto;">
              ${visibleProblems.map((p) => {
                const pCls = p.priority === 'P0' ? 'prb-b-crit' : p.priority === 'P1' ? 'prb-b-warn' : 'prb-b-info';
                const sCls = p.status === 'Closed' ? 'prb-b-ok' : p.status === 'Known Error' ? 'prb-b-ai' : 'prb-b-muted';
                return `
                  <div class="prb-item p-${escapeHtml(p.priority)} st-${escapeHtml(p.status)} ${activeProb && p.id === activeProb.id ? 'active' : ''}" data-pick-prb="${escapeHtml(p.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                      <div style="display:flex;gap:5px;align-items:center;">
                        <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(p.id)}</strong>
                        <span class="prb-badge ${pCls}" style="font-size:10px;padding:2px 6px;">${escapeHtml(p.priority)}</span>
                      </div>
                      <span class="prb-badge ${sCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(p.status)}</span>
                    </div>
                    <strong style="font-size:13px;line-height:1.35;">${escapeHtml(p.title)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:6px;">
                      <code>${escapeHtml(p.service)}</code>
                      <span>👤 ${escapeHtml(p.owner)}</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">No problems match filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: 5-WHYS RCA WORKBENCH -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeProb ? `
            <section class="prb-card">
              <div class="prb-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeProb.id)} — ${escapeHtml(activeProb.service)}</span>
                  ${activeProb.kedbId ? `<span class="prb-badge prb-b-ok">📚 KEDB: ${escapeHtml(activeProb.kedbId)}</span>` : ''}
                  ${activeProb.rfcDrafted ? `<span class="prb-badge prb-b-info">📝 RFC QUEUED</span>` : ''}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${activeProb.linkedCaseIds?.[0] ? `<button type="button" class="prb-mini-btn" data-open-case="${escapeHtml(activeProb.linkedCaseIds[0])}">🔎 Case #${escapeHtml(activeProb.linkedCaseNumbers?.[0] || '')}</button>` : ''}
                  ${activeProb.traceId ? `<button type="button" class="prb-mini-btn" id="prbJumpApmBtn">🔥 Part 18 Trace</button>` : ''}
                  ${activeProb.deployVersion ? `<button type="button" class="prb-mini-btn" id="prbJumpDepBtn">🚀 Part 23 Deploy</button>` : ''}
                </div>
              </div>
              <div class="prb-card-body">
                <div>
                  <h3 style="margin:0 0 6px;font-size:17px;">${escapeHtml(activeProb.title)}</h3>
                  <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(activeProb.impactSummary)}</div>
                </div>

                <!-- Lifecycle & Metadata Controls -->
                <div class="prb-form-grid">
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">ITIL Problem Stage</label>
                    <select id="prbEdStatus" class="prb-select" ${isReadOnly ? 'disabled' : ''}>
                      ${PROBLEM_STAGES.map((st) => `<option value="${escapeHtml(st)}" ${activeProb.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Problem Manager / Owner</label>
                    <select id="prbEdOwner" class="prb-select" ${isReadOnly ? 'disabled' : ''}>
                      ${team.map((t) => `<option value="${escapeHtml(t)}" ${activeProb.owner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <!-- 5-Whys Interrogation Ladder -->
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px;">
                    <strong style="font-size:13.5px;">🪜 5-Whys Root Cause Interrogation Chain</strong>
                    <button type="button" class="prb-mini-btn" id="prbOpenFishBtn">🐟 View Fishbone Diagram</button>
                  </div>
                  <div class="prb-why-list">
                    ${[0, 1, 2, 3, 4].map((idx) => `
                      <div class="prb-why-step ${idx === 4 ? 'is-root' : ''}">
                        <span class="prb-why-num">${idx === 4 ? 'ROOT #5' : `WHY #${idx + 1}`}</span>
                        <input type="text" class="prb-input" data-why-idx="${idx}" value="${escapeHtml(activeProb.whys?.[idx] || '')}" placeholder="Enter causal link #${idx + 1}..." ${isReadOnly ? 'readonly' : ''} />
                      </div>
                    `).join('')}
                  </div>
                </div>

                <!-- Workaround & Permanent Fix -->
                <div class="prb-split">
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:5px;">🩹 Temporary Workaround (For KEDB / L2 Support)</label>
                    <textarea id="prbEdWorkaround" class="prb-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeProb.workaround || '')}</textarea>
                  </div>
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:5px;">🔧 Permanent Engineering Fix (For CAB RFC)</label>
                    <textarea id="prbEdPermFix" class="prb-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeProb.permanentFix || '')}</textarea>
                  </div>
                </div>

                <!-- Action Footer -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="prbPromoteKedbBtn" ${isReadOnly ? 'disabled' : ''}>
                      ${activeProb.kedbId ? `📚 Published (${escapeHtml(activeProb.kedbId)})` : '📚 Promote to KEDB (Part 25)'}
                    </button>
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="prbDraftRfcBtn" ${isReadOnly ? 'disabled' : ''}>
                      ${activeProb.rfcDrafted ? '📝 RFC Draft Queued (Part 26)' : '📝 Draft Fix RFC (Part 26)'}
                    </button>
                  </div>
                  <button type="button" class="btn-primary" id="prbSaveEditsBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save 5-Whys &amp; RCA</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderFishboneTab(activeProb, isReadOnly) {
    if (!activeProb) return '';
    return `
      <section class="prb-card">
        <div class="prb-card-head">
          <span>🐟 Ishikawa (Fishbone) Cause-and-Effect Diagram</span>
          <select id="prbFishProbSel" class="prb-select" style="width:auto;min-width:280px;padding:6px 11px;font-size:12.5px;">
            ${problems.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === activeProb.id ? 'selected' : ''}>${escapeHtml(p.id)} — ${escapeHtml(p.title.slice(0, 52))}</option>`).join('')}
          </select>
        </div>
        <div class="prb-card-body">
          <div class="prb-fish-box">${buildFishboneSvg(activeProb)}</div>

          ${!isReadOnly ? `
            <div style="display:flex;flex-wrap:wrap;gap:9px;align-items:center;padding:11px 13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <select id="prbFishCatSel" class="prb-select" style="width:auto;min-width:185px;">
                ${FISHBONE_KEYS.map((b) => `<option value="${b.key}" ${ui.fishCat === b.key ? 'selected' : ''}>${escapeHtml(b.label)}</option>`).join('')}
              </select>
              <input type="text" id="prbFishFactorInp" class="prb-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.fishNewText)}" placeholder="Add contributing factor to selected bone..." />
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12.5px;" id="prbAddFactorBtn">+ Add Factor</button>
            </div>
          ` : ''}

          <div class="prb-bone-grid">
            ${FISHBONE_KEYS.map((b) => {
              const items = activeProb.fishbone?.[b.key] || [];
              return `
                <div class="prb-bone-card" style="border-top:3px solid ${b.color};">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:13px;">${escapeHtml(b.label)}</strong>
                    <span class="prb-badge prb-b-muted">${items.length}</span>
                  </div>
                  ${items.length ? items.map((txt, idx) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 9px;border-radius:8px;background:var(--bg-input);font-size:12px;">
                      <span>• ${escapeHtml(txt)}</span>
                      ${!isReadOnly ? `<button type="button" class="prb-mini-btn" style="padding:2px 6px;font-size:10.5px;" data-del-bone="${b.key}" data-del-idx="${idx}">✕</button>` : ''}
                    </div>
                  `).join('') : `<div style="font-size:12px;color:var(--text-muted);">No contributing factors logged.</div>`}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderCapaTab(allCapas, team, isReadOnly) {
    const filtered = allCapas.filter((c) => ui.capaOwnerFilter === 'all' || c.owner === ui.capaOwnerFilter);
    const doneCnt = filtered.filter((c) => c.done).length;
    const pct = filtered.length ? Math.round((doneCnt / filtered.length) * 100) : 100;

    return `
      <section class="prb-card">
        <div class="prb-card-head">
          <span>✅ CAPA — Corrective &amp; Preventive Actions (${doneCnt}/${filtered.length} Done • ${pct}%)</span>
          <select id="prbCapaOwnerFilter" class="prb-select" style="width:auto;padding:5px 10px;font-size:12px;">
            <option value="all">All Owners</option>
            ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.capaOwnerFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
        </div>
        <div class="prb-card-body">
          <div class="prb-bar-track"><div class="prb-bar-fill" style="width:${pct}%;background:var(--status-ok);"></div></div>

          ${!isReadOnly ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:11px 13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <select id="prbNewCapaPrb" class="prb-select" style="width:auto;">
                ${problems.map((p) => `<option value="${escapeHtml(p.id)}" ${p.id === ui.selectedId ? 'selected' : ''}>${escapeHtml(p.id)} (${escapeHtml(p.service.replace('svc-', ''))})</option>`).join('')}
              </select>
              <input type="text" id="prbNewCapaTitle" class="prb-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.newCapaTitle)}" placeholder="Add preventive action item (e.g. Add CI pool guardrail)..." />
              <select id="prbNewCapaOwner" class="prb-select" style="width:auto;">
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.newCapaOwner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
              <input type="date" id="prbNewCapaDue" class="prb-input" style="width:auto;" value="${escapeHtml(ui.newCapaDue)}" />
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="prbAddCapaBtn">+ Add CAPA</button>
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${filtered.map((c) => `
              <div class="prb-capa-row ${c.done ? 'done' : ''}">
                <label style="display:flex;align-items:center;gap:10px;flex:1;min-width:230px;cursor:pointer;">
                  <input type="checkbox" data-toggle-capa="${escapeHtml(c.id)}" data-capa-prb="${escapeHtml(c.problemId)}" ${c.done ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                  <div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px;">
                      <span class="prb-badge ${c.priority === 'P0' ? 'prb-b-crit' : c.priority === 'P1' ? 'prb-b-warn' : 'prb-b-info'}" style="font-size:10px;padding:2px 6px;">${escapeHtml(c.priority)}</span>
                      <code style="font-size:11px;">${escapeHtml(c.problemId)}</code>
                      <strong style="font-size:13px;${c.done ? 'text-decoration:line-through;' : ''}">${escapeHtml(c.title)}</strong>
                    </div>
                    <div style="font-size:11.5px;color:var(--text-muted);">Owner: <strong>${escapeHtml(c.owner)}</strong> &bull; Due: <code>${escapeHtml(c.due)}</code> &bull; Service: ${escapeHtml(c.service)}</div>
                  </div>
                </label>
                <div style="display:flex;gap:6px;">
                  ${!isReadOnly && !c.done ? `<button type="button" class="prb-mini-btn" style="padding:5px 9px;font-size:11.5px;" data-spawn-capa-case="${escapeHtml(c.id)}" data-capa-prb="${escapeHtml(c.problemId)}">🎫 Spawn Case</button>` : ''}
                  ${!isReadOnly ? `<button type="button" class="prb-mini-btn" style="padding:5px 8px;font-size:11px;" data-del-capa="${escapeHtml(c.id)}" data-capa-prb="${escapeHtml(c.problemId)}">🗑️</button>` : ''}
                </div>
              </div>
            `).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);">No CAPA items match this owner filter.</div>`}
          </div>
        </div>
      </section>
    `;
  }

  function renderTrendsTab(isReadOnly) {
    // Breakdown by RCA Category
    const catCounts = {};
    problems.forEach((p) => { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });
    const cats = Object.entries(catCounts).sort((a, b) => b[1] - a[1]);

    // Live recurring ticket cluster detector from Part 07
    const clusters = detectRecurringTicketClusters();

    return `
      <div class="prb-split">
        <section class="prb-card">
          <div class="prb-card-head">
            <span>🧭 Root-Cause Category Distribution</span>
            <span class="prb-badge prb-b-info">${problems.length} Problems</span>
          </div>
          <div class="prb-card-body">
            ${cats.map(([cat, cnt]) => {
              const pct = Math.round((cnt / Math.max(1, problems.length)) * 100);
              return `
                <div class="prb-bar-row">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                    <strong>${escapeHtml(cat)}</strong>
                    <span style="font-family:var(--font-mono);color:var(--accent-primary);">${cnt} (${pct}%)</span>
                  </div>
                  <div class="prb-bar-track"><div class="prb-bar-fill" style="width:${pct}%;background:var(--accent-gradient);"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="prb-card">
          <div class="prb-card-head">
            <span>🔁 Live Part 07 Recurring Incident Detector</span>
            <span class="prb-badge prb-b-warn">Proactive Problem Trigger</span>
          </div>
          <div class="prb-card-body">
            ${clusters.length ? clusters.slice(0, 6).map((cl) => `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                <div>
                  <strong style="font-family:var(--font-mono);font-size:12.5px;">${escapeHtml(cl.ci)}</strong>
                  <div style="font-size:11.5px;color:var(--text-muted);">${cl.count} incident case(s) in Salesforce Queue</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${cl.hasProblem
                    ? `<span class="prb-badge prb-b-ok">✓ Problem Active</span>`
                    : (!isReadOnly ? `<button type="button" class="prb-mini-btn" data-promote-ci="${escapeHtml(cl.ci)}">+ Create Problem</button>` : `<span class="prb-badge prb-b-warn">Unassigned</span>`)}
                </div>
              </div>
            `).join('') : `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">Open Part 07 (Salesforce Queue) to scan live recurring incident clusters.</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderNewProblemModal(team) {
    return `
      <div class="modal-backdrop" id="prbModalBackdrop">
        <div class="prb-modal-box">
          <div class="prb-card-head">
            <span>+ Log New ITIL v4 Problem Record</span>
            <button type="button" class="icon-btn" id="prbCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Problem Title *</label>
              <input type="text" id="prbNewTitle" class="prb-input" placeholder="e.g. Recurring 429 Throttling on Batch Sync API" />
            </div>
            <div class="prb-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">CMDB Service CI *</label>
                <input type="text" id="prbNewSvc" class="prb-input" value="svc-api-edge" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Priority</label>
                <select id="prbNewPrio" class="prb-select">
                  <option value="P0">P0 Critical</option>
                  <option value="P1" selected>P1 High</option>
                  <option value="P2">P2 Medium</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Root-Cause Category</label>
                <select id="prbNewCat" class="prb-select">
                  ${RCA_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Problem Owner</label>
                <select id="prbNewOwner" class="prb-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Business &amp; Customer Impact *</label>
              <textarea id="prbNewImpact" class="prb-textarea" placeholder="Describe affected enterprise accounts, SLA burn, and symptoms..."></textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Initial Workaround (Optional)</label>
              <input type="text" id="prbNewWork" class="prb-input" placeholder="e.g. Temporary rate-limit bump or flag rollback..." />
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="prbCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="prbSaveNewBtn">Create Problem Record</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeProb, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-prb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.prbTab; renderUI(ctx); });
    });

    // Header Actions
    q('prbNewBtn')?.addEventListener('click', () => {
      if (isReadOnly) return;
      ui.showNewModal = true;
      renderUI(ctx);
    });

    q('prbExportMdBtn')?.addEventListener('click', () => {
      if (!activeProb) return;
      downloadFile(buildRcaMarkdown(activeProb), `${activeProb.id}-5whys-rca.md`, 'text/markdown');
      ctx.toast(`Exported ${activeProb.id} 5-Whys RCA report (.md).`);
    });

    q('prbAiRcaBtn')?.addEventListener('click', async () => {
      if (!activeProb) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as an ITIL v4 Problem Manager & Principal SRE reviewing Problem ${activeProb.id} (${activeProb.title} on ${activeProb.service}).\n\nImpact: ${activeProb.impactSummary}\nCurrent 5-Whys:\n${(activeProb.whys || []).map((w, i) => `${i + 1}. ${w}`).join('\n')}\nWorkaround: ${activeProb.workaround}\nPermanent Fix: ${activeProb.permanentFix}\n\nProvide: (1) Critique of any weak link in the 5-Whys chain, (2) 2 Concrete Engineering Guardrails to prevent recurrence, and (3) Concise Executive RCA Paragraph for Enterprise customers.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('prbCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI RCA Advisory.');
    });
    q('prbCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Workbench Tab
    q('prbSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#prbSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-prb-st]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.prbSt; renderUI(ctx); });
    });

    q('prbResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default Problem Records'))) return;
      problems = buildSeedProblems();
      ui.selectedId = problems[0].id;
      await persist();
      ctx.toast('Restored default ITIL Problem records.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-prb]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedId = el.dataset.pickPrb; renderUI(ctx); });
    });

    q('prbOpenFishBtn')?.addEventListener('click', () => { ui.tab = 'fishbone'; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    q('prbJumpApmBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '18')?.id || 'obs-apm-traces';
      window.OpsModules?.open(id);
    });

    q('prbJumpDepBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '23')?.id || 'obs-deploy-radar';
      window.OpsModules?.open(id);
    });

    q('prbSaveEditsBtn')?.addEventListener('click', async () => {
      if (!activeProb || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Save Problem RCA Edits'))) return;
      activeProb.status = q('prbEdStatus')?.value || activeProb.status;
      activeProb.owner = q('prbEdOwner')?.value || activeProb.owner;
      activeProb.workaround = (q('prbEdWorkaround')?.value || '').trim();
      activeProb.permanentFix = (q('prbEdPermFix')?.value || '').trim();
      activeProb.whys = [0, 1, 2, 3, 4].map((idx) => (activeContainer.querySelector(`[data-why-idx="${idx}"]`)?.value || '').trim());
      activeProb.updatedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('problem:updated', `Updated 5-Whys RCA for ${activeProb.id} (${activeProb.status}).`, 'info');
      ctx.toast(`Saved 5-Whys & RCA edits for ${activeProb.id}.`);
      renderUI(ctx);
    });

    // Forward Bridge -> Part 25 KEDB
    q('prbPromoteKedbBtn')?.addEventListener('click', async () => {
      if (!activeProb || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Promote Problem to KEDB'))) return;
      if (!activeProb.kedbId) {
        activeProb.kedbId = 'KE-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase();
      }
      if (activeProb.status === 'Logged' || activeProb.status === 'Investigating') {
        activeProb.status = 'Known Error';
      }
      activeProb.updatedAt = new Date().toISOString();
      await persist();

      // Store handoff payload in OpsVault for Part 25 KEDB Vault
      if (window.OpsVault) {
        const pending = (await window.OpsVault.ns('itil_kedb_bridge').get('promoted_entries')) || [];
        const entry = {
          kedbId: activeProb.kedbId,
          problemId: activeProb.id,
          title: activeProb.title,
          service: activeProb.service,
          symptoms: activeProb.impactSummary,
          rootCause: activeProb.whys?.[4] || activeProb.whys?.[3] || '',
          workaround: activeProb.workaround,
          permanentFix: activeProb.permanentFix,
          promotedBy: user.name,
          promotedAt: new Date().toISOString()
        };
        const merged = [entry, ...pending.filter((x) => x.problemId !== activeProb.id)];
        await window.OpsVault.ns('itil_kedb_bridge').set('promoted_entries', merged, { pinned: true });
      }
      window.OpsBus?.emit('problem:promoted_to_kedb', { problemId: activeProb.id, kedbId: activeProb.kedbId });
      window.OpsGuard?.log('problem:promoted_kedb', `Promoted ${activeProb.id} to Known Error ${activeProb.kedbId}.`, 'info');
      ctx.toast(`📚 Promoted ${activeProb.id} → Known Error ${activeProb.kedbId} (ready for Part 25 KEDB)!`);
      renderUI(ctx);
    });

    // Forward Bridge -> Part 26 Change CAB
    q('prbDraftRfcBtn')?.addEventListener('click', async () => {
      if (!activeProb || isReadOnly) return;
      activeProb.rfcDrafted = true;
      activeProb.updatedAt = new Date().toISOString();
      await persist();
      if (window.OpsVault) {
        const queue = (await window.OpsVault.ns('itil_cab_bridge').get('draft_rfcs')) || [];
        const rfc = {
          problemId: activeProb.id,
          title: `[PERMANENT FIX] ${activeProb.title}`,
          service: activeProb.service,
          priority: activeProb.priority,
          implementationPlan: activeProb.permanentFix,
          rollbackPlan: activeProb.workaround,
          requestedBy: user.name,
          createdAt: new Date().toISOString()
        };
        await window.OpsVault.ns('itil_cab_bridge').set('draft_rfcs', [rfc, ...queue.filter((x) => x.problemId !== activeProb.id)], { pinned: true });
      }
      window.OpsBus?.emit('problem:draft_rfc', { problemId: activeProb.id });
      window.OpsGuard?.log('problem:rfc_drafted', `Queued CAB Change RFC draft from Problem ${activeProb.id}.`, 'info');
      ctx.toast(`📝 Queued Permanent Fix RFC draft from ${activeProb.id} for Part 26 CAB!`);
      renderUI(ctx);
    });

    // Fishbone Tab
    q('prbFishProbSel')?.addEventListener('change', (e) => { ui.selectedId = e.target.value; renderUI(ctx); });
    q('prbFishCatSel')?.addEventListener('change', (e) => { ui.fishCat = e.target.value; });
    q('prbFishFactorInp')?.addEventListener('input', (e) => { ui.fishNewText = e.target.value; });
    q('prbAddFactorBtn')?.addEventListener('click', async () => {
      if (!activeProb || isReadOnly) return;
      const txt = (q('prbFishFactorInp')?.value || '').trim();
      if (!txt) { ctx.toast('Enter a contributing factor first.'); return; }
      const cat = q('prbFishCatSel')?.value || 'code';
      activeProb.fishbone = activeProb.fishbone || {};
      activeProb.fishbone[cat] = activeProb.fishbone[cat] || [];
      activeProb.fishbone[cat].push(txt);
      ui.fishNewText = '';
      await persist();
      ctx.toast(`Added factor to ${cat} bone on ${activeProb.id}.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-bone]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!activeProb || isReadOnly) return;
        const cat = btn.dataset.delBone;
        const idx = Number(btn.dataset.delIdx);
        if (Array.isArray(activeProb.fishbone?.[cat])) {
          activeProb.fishbone[cat].splice(idx, 1);
          await persist();
          renderUI(ctx);
        }
      });
    });

    // CAPA Tab
    q('prbCapaOwnerFilter')?.addEventListener('change', (e) => { ui.capaOwnerFilter = e.target.value; renderUI(ctx); });
    q('prbNewCapaTitle')?.addEventListener('input', (e) => { ui.newCapaTitle = e.target.value; });
    q('prbNewCapaOwner')?.addEventListener('change', (e) => { ui.newCapaOwner = e.target.value; });
    q('prbNewCapaDue')?.addEventListener('change', (e) => { ui.newCapaDue = e.target.value; });

    q('prbAddCapaBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      const title = (q('prbNewCapaTitle')?.value || '').trim();
      const prbId = q('prbNewCapaPrb')?.value || activeProb?.id;
      const target = problems.find((p) => p.id === prbId);
      if (!title || !target) { ctx.toast('Enter a CAPA action title.'); return; }
      target.capas = target.capas || [];
      target.capas.unshift({
        id: 'CAPA-' + Math.floor(500 + Math.random() * 490),
        title,
        owner: q('prbNewCapaOwner')?.value || user.name,
        due: q('prbNewCapaDue')?.value || '2026-12-18',
        priority: target.priority === 'P0' ? 'P0' : 'P1',
        done: false
      });
      ui.newCapaTitle = '';
      await persist();
      window.OpsGuard?.log('problem:capa_added', `Added CAPA item to ${target.id}: ${title}.`, 'info');
      ctx.toast(`Added CAPA item to ${target.id}.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-capa]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly) return;
        const target = problems.find((p) => p.id === chk.dataset.capaPrb);
        const item = target?.capas?.find((c) => c.id === chk.dataset.toggleCapa);
        if (!item) return;
        item.done = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-capa]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const target = problems.find((p) => p.id === btn.dataset.capaPrb);
        if (!target) return;
        target.capas = (target.capas || []).filter((c) => c.id !== btn.dataset.delCapa);
        await persist();
        ctx.toast('Removed CAPA action item.');
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-spawn-capa-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const target = problems.find((p) => p.id === btn.dataset.capaPrb);
        const item = target?.capas?.find((c) => c.id === btn.dataset.spawnCapaCase);
        if (!target || !item) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Problem',
          subject: `[CAPA ${target.id}] ${item.title}`,
          description: `Preventive Action spawned from Part 24 Problem Management (${target.id} — ${target.title}).\nDue Date: ${item.due}\nService CI: ${target.service}`,
          accountName: 'Internal Engineering Reliability',
          contactName: item.owner,
          priority: item.priority || 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: item.owner,
          cmdbCi: target.service,
          origin: 'Problem CAPA Studio',
          tags: ['capa', 'problem-prevention', target.id.toLowerCase()]
        });
        ctx.toast(`Spawned Salesforce CAPA Case #${created.caseNumber} assigned to ${item.owner}!`);
      });
    });

    // Trends Tab — Promote Recurring Service Cluster to Problem
    activeContainer.querySelectorAll('[data-promote-ci]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const ci = btn.dataset.promoteCi;
        const matched = (window.OpsTickets?.list?.() || []).filter((c) => (c.cmdbCi || c.queue) === ci);
        const newPrb = {
          id: 'PRB-' + (1001 + problems.length),
          title: `Recurring Incident Cluster on ${ci} (${matched.length} Salesforce Cases)`,
          service: ci,
          priority: matched.some((c) => c.priority === 'P0') ? 'P0' : 'P1',
          status: 'Logged',
          category: RCA_CATEGORIES[0],
          owner: user.name,
          linkedCaseIds: matched.map((c) => c.id),
          linkedCaseNumbers: matched.map((c) => c.caseNumber),
          traceId: matched.find((c) => c.datadogTraceId)?.datadogTraceId || '',
          deployVersion: '',
          jiraKey: matched.find((c) => c.jiraKey)?.jiraKey || '',
          kedbId: '',
          rfcDrafted: false,
          impactSummary: `Auto-promoted from ${matched.length} recurring Salesforce cases affecting ${ci}.`,
          workaround: '',
          permanentFix: '',
          whys: [`Why are multiple incidents recurring on ${ci}?`, '', '', '', ''],
          fishbone: { code: [], infra: [], config: [], monitor: [], process: [], vendor: [] },
          capas: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        problems.unshift(newPrb);
        await persist();
        ui.selectedId = newPrb.id;
        ui.tab = 'workbench';
        window.OpsGuard?.log('problem:promoted_cluster', `Created ${newPrb.id} from recurring incident cluster on ${ci}.`, 'info');
        ctx.toast(`Created Problem ${newPrb.id} from ${ci} incident cluster!`);
        renderUI(ctx);
      });
    });

    // New Problem Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('prbCloseModalBtn')?.addEventListener('click', closeMod);
    q('prbCancelModalBtn')?.addEventListener('click', closeMod);
    q('prbModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'prbModalBackdrop') closeMod(); });

    q('prbSaveNewBtn')?.addEventListener('click', async () => {
      const title = (q('prbNewTitle')?.value || '').trim();
      const impact = (q('prbNewImpact')?.value || '').trim();
      if (!title || !impact) { ctx.toast('Problem Title and Business Impact are required.'); return; }
      const newPrb = {
        id: 'PRB-' + (1001 + problems.length),
        title,
        service: (q('prbNewSvc')?.value || 'svc-core-api').trim(),
        priority: q('prbNewPrio')?.value || 'P1',
        status: 'Logged',
        category: q('prbNewCat')?.value || RCA_CATEGORIES[0],
        owner: q('prbNewOwner')?.value || user.name,
        linkedCaseIds: [],
        linkedCaseNumbers: [],
        traceId: '',
        deployVersion: '',
        jiraKey: '',
        kedbId: '',
        rfcDrafted: false,
        impactSummary: impact,
        workaround: (q('prbNewWork')?.value || '').trim(),
        permanentFix: '',
        whys: [`Why did "${title}" occur?`, '', '', '', ''],
        fishbone: { code: [], infra: [], config: [], monitor: [], process: [], vendor: [] },
        capas: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      problems.unshift(newPrb);
      await persist();
      window.OpsGuard?.log('problem:created', `Logged new Problem ${newPrb.id}: ${newPrb.title}.`, 'info');
      ui.showNewModal = false;
      ui.selectedId = newPrb.id;
      ui.tab = 'workbench';
      ctx.toast(`Logged Problem Record ${newPrb.id}!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 24 MANIFEST ID)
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