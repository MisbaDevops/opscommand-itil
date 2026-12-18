/* ==========================================================================
   PART 12: OpsCommand 360 — ITIL v4 Service Request Catalog & Approval Gates
   File: js/itil-service-catalog.js
   Exposes: window.OpsCatalog (Service Catalog, Requests & Approval Engine)
   Registers: OpsModules.register('itil-service-catalog', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-service-catalog';
  const VAULT_NS = 'itil_service_catalog';

  const CATEGORIES = [
    'API & Network',
    'Identity & Security',
    'Salesforce & CRM',
    'Datadog & Telemetry',
    'Data & Compliance',
    'Billing & Entitlement'
  ];

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let catalogItems = [];
  let requests = [];

  const ui = {
    tab: 'catalog', // 'catalog' | 'requests' | 'approvals' | 'builder'
    search: '',
    catFilter: 'all',
    reqStatusFilter: 'all',
    intakeItemId: null,
    activeReqId: null,
    aiBusy: false,
    aiEvalMap: {}, // reqId -> { text, engine, latencyMs }
    bName: '',
    bCat: 'API & Network',
    bRisk: 'Medium',
    bSlaHrs: 4,
    bRequiresApproval: true,
    bDesc: '',
    bFieldsCsv: 'Salesforce Account, Tenant ID, Business Justification, Target Window',
    bStepsText: 'Verify customer entitlement & requester identity\nValidate configuration payload in staging\nApply change & verify in Datadog\nConfirm completion on Salesforce Case',
    bAiIdea: '',
    bAiBusy: false
  };

  /* ------------------------------------------------------------------------
     1. SEEDED CATALOG ITEMS & INITIAL SERVICE REQUESTS
     ------------------------------------------------------------------------ */
  function buildSeedCatalog() {
    return [
      {
        id: 'cat_allowlist',
        code: 'SR-API-01',
        icon: '🌐',
        name: 'IP Allowlist & API Rate-Limit Bump',
        category: 'API & Network',
        risk: 'Medium',
        slaHours: 4,
        requiresApproval: true,
        approverRole: 'Team Lead',
        defaultQueue: 'API & Integrations',
        desc: 'Whitelist customer NAT gateway CIDRs and temporarily or permanently raise API gateway RPM quotas for enterprise load testing or high-volume syncs.',
        fields: ['Salesforce Account', 'CIDR / IP Addresses', 'Requested RPM Quota', 'Duration / Expiry Date'],
        steps: [
          'Verify Enterprise 24/7 or Premier Plus entitlement in Salesforce',
          'Validate CIDR notation & confirm no open 0.0.0.0/0 wildcards',
          'Apply gateway allowlist + rate-limit override in staging then prod',
          'Confirm HTTP 200 & zero 429 alerts in Datadog API dashboard',
          'Notify customer contact with expiry reminder'
        ]
      },
      {
        id: 'cat_sso_cert',
        code: 'SR-IAM-02',
        icon: '🔐',
        name: 'Okta / Azure AD SAML Certificate Rotation',
        category: 'Identity & Security',
        risk: 'High',
        slaHours: 8,
        requiresApproval: true,
        approverRole: 'Team Lead',
        defaultQueue: 'L3 Engineering Bridge',
        desc: 'Zero-downtime rotation of customer X.509 IdP signing certificates and SAML metadata XML with dual-cert overlap validation.',
        fields: ['Salesforce Account', 'IdP Provider (Okta/Entra/Ping)', 'New Cert Expiry Date', 'Test User Email'],
        steps: [
          'Confirm requester is an authorized Tenant Security Admin',
          'Validate X.509 certificate chain & SHA-256 fingerprint',
          'Upload secondary cert in dual-cert overlap mode',
          'Run test SSO login & verify zero HTTP 401 redirect loops in Datadog',
          'Retire expired certificate & record completion in Audit Log'
        ]
      },
      {
        id: 'cat_gdpr_export',
        code: 'SR-CMP-03',
        icon: '📦',
        name: 'GDPR / SOC2 Encrypted Tenant Data Export',
        category: 'Data & Compliance',
        risk: 'High',
        slaHours: 24,
        requiresApproval: true,
        approverRole: 'Team Lead',
        defaultQueue: 'L2 Product Support',
        desc: 'Generate a signed, encrypted customer archive (JSON/CSV) for compliance audits, DSR requests, or offboarding under strict PII guardrails.',
        fields: ['Salesforce Account', 'Tenant / Org ID', 'Data Scope (Cases/Logs/Audit)', 'Authorized DPO Contact'],
        steps: [
          'Verify written authorization from Account DPO or Exec Sponsor',
          'Run PII Scrubber verification on export scope & redaction rules',
          'Generate encrypted SHA-256 verified export bundle',
          'Deliver via expiring secure portal link (24h TTL)',
          'Log export compliance hash in Part 05 Audit Trail'
        ]
      },
      {
        id: 'cat_sf_sandbox',
        code: 'SR-SF-04',
        icon: '☁️',
        name: 'Salesforce Sandbox & Specialist Permission Set',
        category: 'Salesforce & CRM',
        risk: 'Low',
        slaHours: 4,
        requiresApproval: false,
        approverRole: 'Auto-Approved (Standard)',
        defaultQueue: 'L2 Product Support',
        desc: 'Provision a refreshed Salesforce Service Cloud sandbox seat, Omni-Channel routing profile, or Quick Text permission set for product support staff or client UAT.',
        fields: ['Salesforce Account / Team Member', 'Sandbox Name', 'Permission Set / Profile', 'Access Duration'],
        steps: [
          'Confirm user license availability in Salesforce Setup',
          'Assign least-privilege Permission Set & Omni-Channel Queue',
          'Verify Case Feed & Email-to-Case routing in Sandbox',
          'Send activation confirmation to requester'
        ]
      },
      {
        id: 'cat_dd_monitor',
        code: 'SR-OBS-05',
        icon: '📈',
        name: 'Datadog Custom SLO Monitor & Synthetic Probe',
        category: 'Datadog & Telemetry',
        risk: 'Low',
        slaHours: 6,
        requiresApproval: false,
        approverRole: 'Auto-Approved (Standard)',
        defaultQueue: 'API & Integrations',
        desc: 'Configure a dedicated Datadog latency/error monitor, synthetic API heartbeat check, and webhook alert routing for a VIP customer endpoint.',
        fields: ['Salesforce Account', 'Target Service / Endpoint URL', 'Alert Threshold (e.g. p95 > 800ms)', 'Notification Channel'],
        steps: [
          'Validate endpoint health & authentication headers (scrub secrets)',
          'Create Datadog monitor with anomaly band & anti-flapping window',
          'Route webhook payload to OpsCommand Alert Correlator',
          'Run synthetic test & confirm green heartbeat'
        ]
      },
      {
        id: 'cat_billing_credit',
        code: 'SR-BIL-06',
        icon: '💳',
        name: 'SLA Credit Memo & Seat Proration Override',
        category: 'Billing & Entitlement',
        risk: 'High',
        slaHours: 12,
        requiresApproval: true,
        approverRole: 'Team Lead',
        defaultQueue: 'Billing & Entitlements',
        desc: 'Issue an approved SLA breach credit memo or reconcile duplicate Stripe prorated invoices for enterprise renewal accounts.',
        fields: ['Salesforce Account', 'Invoice / Stripe ID', 'Credit Amount (USD)', 'Linked Incident Case #'],
        steps: [
          'Validate incident breach duration in Part 10 SLA Engine',
          'Confirm credit % matches Master Services Agreement (MSA)',
          'Submit Finance / Stripe credit memo adjustment',
          'Send revised invoice PDF & recovery note to customer'
        ]
      }
    ];
  }

  function buildSeedRequests() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'REQ-2041',
        catalogId: 'cat_allowlist',
        catalogCode: 'SR-API-01',
        title: 'IP Allowlist & API Rate-Limit Bump',
        category: 'API & Network',
        risk: 'Medium',
        accountName: 'CloudScale Retail',
        requestedBy: 'Bhavana',
        assignedTo: 'Bhavana',
        requiresApproval: true,
        status: 'Approved - In Fulfillment',
        approvalNote: 'Approved by Dayanidhi — verified Q4 load-test window & Enterprise 24/7 tier.',
        approvedBy: 'Dayanidhi',
        approvedAt: new Date(now - 1.5 * hr).toISOString(),
        linkedCaseId: 'SF-00491814',
        linkedCaseNumber: '00491814',
        createdAt: new Date(now - 2.5 * hr).toISOString(),
        dueAt: new Date(now + 1.5 * hr).toISOString(),
        formValues: {
          'Salesforce Account': 'CloudScale Retail',
          'CIDR / IP Addresses': '52.66.114.20/32, 52.66.114.21/32, 52.66.114.22/32',
          'Requested RPM Quota': '500 RPM (Staging Sandbox)',
          'Duration / Expiry Date': '14 Days'
        },
        checklist: [
          { text: 'Verify Enterprise 24/7 or Premier Plus entitlement in Salesforce', done: true },
          { text: 'Validate CIDR notation & confirm no open 0.0.0.0/0 wildcards', done: true },
          { text: 'Apply gateway allowlist + rate-limit override in staging then prod', done: true },
          { text: 'Confirm HTTP 200 & zero 429 alerts in Datadog API dashboard', done: false },
          { text: 'Notify customer contact with expiry reminder', done: false }
        ]
      },
      {
        id: 'REQ-2042',
        catalogId: 'cat_sso_cert',
        catalogCode: 'SR-IAM-02',
        title: 'Okta / Azure AD SAML Certificate Rotation',
        category: 'Identity & Security',
        risk: 'High',
        accountName: 'MedCore Global',
        requestedBy: 'Misba',
        assignedTo: 'Misba',
        requiresApproval: true,
        status: 'Pending Approval',
        approvalNote: '',
        approvedBy: '',
        approvedAt: '',
        linkedCaseId: '',
        linkedCaseNumber: '',
        createdAt: new Date(now - 0.8 * hr).toISOString(),
        dueAt: new Date(now + 7.2 * hr).toISOString(),
        formValues: {
          'Salesforce Account': 'MedCore Global',
          'IdP Provider (Okta/Entra/Ping)': 'Okta Enterprise',
          'New Cert Expiry Date': '2029-12-01',
          'Test User Email': 'sso-uat@medcoreglobal.io'
        },
        checklist: [
          { text: 'Confirm requester is an authorized Tenant Security Admin', done: true },
          { text: 'Validate X.509 certificate chain & SHA-256 fingerprint', done: false },
          { text: 'Upload secondary cert in dual-cert overlap mode', done: false },
          { text: 'Run test SSO login & verify zero HTTP 401 redirect loops in Datadog', done: false },
          { text: 'Retire expired certificate & record completion in Audit Log', done: false }
        ]
      },
      {
        id: 'REQ-2043',
        catalogId: 'cat_billing_credit',
        catalogCode: 'SR-BIL-06',
        title: 'SLA Credit Memo & Seat Proration Override',
        category: 'Billing & Entitlement',
        risk: 'High',
        accountName: 'Acme FinTech Corp',
        requestedBy: 'Misba',
        assignedTo: 'Dayanidhi',
        requiresApproval: true,
        status: 'Pending Approval',
        approvalNote: '',
        approvedBy: '',
        approvedAt: '',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        createdAt: new Date(now - 0.4 * hr).toISOString(),
        dueAt: new Date(now + 11.6 * hr).toISOString(),
        formValues: {
          'Salesforce Account': 'Acme FinTech Corp',
          'Invoice / Stripe ID': 'INV-2026-88412',
          'Credit Amount (USD)': '$1,250 (10% Enterprise SLA Goodwill)',
          'Linked Incident Case #': '00491822'
        },
        checklist: [
          { text: 'Validate incident breach duration in Part 10 SLA Engine', done: true },
          { text: 'Confirm credit % matches Master Services Agreement (MSA)', done: false },
          { text: 'Submit Finance / Stripe credit memo adjustment', done: false },
          { text: 'Send revised invoice PDF & recovery note to customer', done: false }
        ]
      }
    ];
  }

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (svc- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('svc-styles')) return;
    const style = document.createElement('style');
    style.id = 'svc-styles';
    style.textContent = `
      .svc-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .svc-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .svc-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .svc-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .svc-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .svc-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .svc-stat {
        padding: 17px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .svc-stat:hover { transform: translateY(-3px); border-color: rgba(14, 165, 233, 0.45); }
      .svc-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .svc-stat-val { font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 5px 0 3px; }
      .svc-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .svc-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .svc-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .svc-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .svc-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .svc-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .svc-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .svc-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      /* Catalog Offering Grid */
      .svc-cat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 16px; }
      .svc-offer-card {
        padding: 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); display: flex; flex-direction: column; gap: 11px;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast), box-shadow var(--dur-med);
      }
      .svc-offer-card:hover {
        transform: translateY(-4px); border-color: rgba(14, 165, 233, 0.5);
        box-shadow: var(--shadow-lg), var(--glass-rim);
      }
      .svc-offer-title { font-family: var(--font-display); font-size: 16px; font-weight: 800; display: flex; align-items: center; gap: 8px; }
      .svc-offer-desc { font-size: 13px; color: var(--text-secondary); line-height: 1.55; flex: 1; }

      /* Requests & Approval Cards */
      .svc-req-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 16px; }
      .svc-req-card {
        padding: 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md), var(--glass-rim); display: flex; flex-direction: column; gap: 13px;
        border-left: 4px solid var(--accent-secondary);
      }
      .svc-req-card.st-pending { border-left-color: var(--status-warn); }
      .svc-req-card.st-fulfilled { border-left-color: var(--status-ok); }
      .svc-req-card.st-rejected { border-left-color: var(--status-crit); }

      .svc-kv-list {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 8px;
        padding: 12px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle);
      }
      .svc-kv-item small { display: block; font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .svc-kv-item span { font-size: 12.5px; font-weight: 600; color: var(--text-primary); word-break: break-word; }

      .svc-check-list { display: flex; flex-direction: column; gap: 7px; }
      .svc-check-row {
        display: flex; align-items: flex-start; gap: 9px; padding: 9px 11px; border-radius: 10px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle); font-size: 12.5px; cursor: pointer;
      }
      .svc-check-row.done { opacity: 0.72; text-decoration: line-through; border-color: rgba(16, 185, 129, 0.3); }
      .svc-check-row input { margin-top: 2px; accent-color: var(--status-ok); width: 15px; height: 15px; cursor: pointer; }

      .svc-prog-track { height: 7px; border-radius: 999px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); overflow: hidden; }
      .svc-prog-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 320ms var(--ease-spring); }

      .svc-input, .svc-select, .svc-textarea {
        width: 100%; padding: 10px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13.5px; outline: none; font-family: var(--font-sans);
      }
      .svc-textarea { min-height: 110px; resize: vertical; line-height: 1.55; }
      .svc-input:focus, .svc-select:focus, .svc-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 4px rgba(124, 92, 255, 0.16);
      }

      .svc-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .svc-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .svc-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .svc-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .svc-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .svc-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .svc-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .svc-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .svc-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .svc-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .svc-ai-box {
        padding: 14px 16px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.34); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 260px; overflow-y: auto;
      }

      .svc-modal-box {
        width: 100%; max-width: 660px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }
      .svc-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      @media (max-width: 900px) {
        .svc-wrap { gap: 14px; }
        .svc-header { padding: 16px; }
        .svc-header h2 { font-size: 17px; }
        .svc-toolbar { width: 100%; }
        .svc-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .svc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .svc-stat { padding: 13px 14px; }
        .svc-stat-val { font-size: 20px; }
        .svc-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .svc-tabs::-webkit-scrollbar { display: none; }
        .svc-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .svc-cat-grid, .svc-req-grid, .svc-form-grid { grid-template-columns: 1fr; }
        .svc-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE, TICKET SYNC & GLOBAL API: window.OpsCatalog
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedCat = await window.OpsVault.ns(VAULT_NS).get('catalog_items_v1');
        const savedReq = await window.OpsVault.ns(VAULT_NS).get('service_requests_v1');
        catalogItems = Array.isArray(savedCat) && savedCat.length ? savedCat : buildSeedCatalog();
        requests = Array.isArray(savedReq) && savedReq.length ? savedReq : buildSeedRequests();
        return;
      } catch {}
    }
    catalogItems = buildSeedCatalog();
    requests = buildSeedRequests();
  }

  async function persist() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    await ns.set('catalog_items_v1', catalogItems, { pinned: true });
    await ns.set('service_requests_v1', requests, { pinned: true });
    window.OpsBus?.emit('catalog:updated', { catalogCount: catalogItems.length, requestCount: requests.length });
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

  function nextReqId() {
    const maxN = requests.reduce((acc, r) => {
      const n = parseInt(String(r.id || '').replace(/\D/g, ''), 10);
      return Number.isFinite(n) && n > acc ? n : acc;
    }, 2043);
    return `REQ-${maxN + 1}`;
  }

  const OpsCatalog = {
    async ready() { await hydrate(); return { catalogItems: catalogItems.slice(), requests: requests.slice() }; },
    listOfferings: () => catalogItems.slice(),
    listRequests: () => requests.slice(),
    getPendingApprovals: () => requests.filter((r) => r.status === 'Pending Approval')
  };
  window.OpsCatalog = OpsCatalog;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const canApprove = window.OpsGuard ? window.OpsGuard.can('cab:approve_rfc') : (user.role === 'lead' || user.role === 'exec');
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    const pendingCount = requests.filter((r) => r.status === 'Pending Approval').length;
    const activeFulfillCount = requests.filter((r) => r.status === 'Approved - In Fulfillment').length;
    const fulfilledCount = requests.filter((r) => r.status === 'Fulfilled').length;

    const intakeItem = ui.intakeItemId ? catalogItems.find((i) => i.id === ui.intakeItemId) : null;

    activeContainer.innerHTML = `
      <div class="svc-wrap">
        <!-- HEADER -->
        <section class="svc-header">
          <div>
            <h2>
              📋 ITIL v4 Service Request Catalog &amp; Approval Gates
              <span class="svc-badge ${pendingCount ? 'svc-b-warn' : 'svc-b-ok'}">
                ${pendingCount ? `${pendingCount} AWAITING APPROVAL` : 'APPROVAL QUEUE CLEAR'}
              </span>
            </h2>
            <p>Standardized ITIL service intake forms, Team Lead approval gates, step-by-step fulfillment SOPs, and 1-click Salesforce Case creation.</p>
          </div>
          <div class="svc-toolbar">
            <button type="button" class="btn-secondary" id="svcExportCsvBtn">⬇ Export Requests .csv</button>
            ${isLead ? `<button type="button" class="btn-primary" id="svcGoBuilderBtn">+ Add Catalog Service</button>` : ''}
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="svc-stats">
          <div class="svc-stat">
            <div class="svc-stat-lbl">Published Offerings</div>
            <div class="svc-stat-val">${catalogItems.length}</div>
            <div class="svc-stat-sub">Standardized ITIL intake forms</div>
          </div>
          <div class="svc-stat">
            <div class="svc-stat-lbl">Pending Approval Gates</div>
            <div class="svc-stat-val" style="color:${pendingCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${pendingCount}</div>
            <div class="svc-stat-sub">${canApprove ? 'Ready for your sign-off' : 'Awaiting Team Lead (Dayanidhi)'}</div>
          </div>
          <div class="svc-stat">
            <div class="svc-stat-lbl">In Fulfillment</div>
            <div class="svc-stat-val" style="color:var(--accent-secondary);">${activeFulfillCount}</div>
            <div class="svc-stat-sub">Approved &amp; actively executing</div>
          </div>
          <div class="svc-stat">
            <div class="svc-stat-lbl">Fulfilled Requests</div>
            <div class="svc-stat-val" style="color:var(--status-ok);">${fulfilledCount}</div>
            <div class="svc-stat-sub">100% SOP checklist verified</div>
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="svc-tabs">
          <button type="button" class="svc-tab ${ui.tab === 'catalog' ? 'active' : ''}" data-svc-tab="catalog">🗂️ Service Catalog (${catalogItems.length})</button>
          <button type="button" class="svc-tab ${ui.tab === 'requests' ? 'active' : ''}" data-svc-tab="requests">✅ Active Requests &amp; SOPs (${requests.length})</button>
          <button type="button" class="svc-tab ${ui.tab === 'approvals' ? 'active' : ''}" data-svc-tab="approvals">⚖️ Approval Gates (${pendingCount})</button>
          <button type="button" class="svc-tab ${ui.tab === 'builder' ? 'active' : ''}" data-svc-tab="builder">🛠️ Catalog Builder</button>
        </div>

        ${ui.tab === 'catalog' ? renderCatalogTab(isReadOnly) : ''}
        ${ui.tab === 'requests' ? renderRequestsTab(isReadOnly, user) : ''}
        ${ui.tab === 'approvals' ? renderApprovalsTab(canApprove) : ''}
        ${ui.tab === 'builder' ? renderBuilderTab(isLead) : ''}
      </div>

      ${intakeItem ? renderIntakeModal(intakeItem, user) : ''}
    `;

    wireEvents(ctx, user, isLead, canApprove, isReadOnly, intakeItem);
  }

  function renderCatalogTab(isReadOnly) {
    const q = ui.search.trim().toLowerCase();
    const list = catalogItems.filter((item) => {
      if (ui.catFilter !== 'all' && item.category !== ui.catFilter) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.code.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    });

    return `
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <input type="search" id="svcSearchInp" class="svc-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.search)}" placeholder="Search ITIL services (e.g. Allowlist, SAML, GDPR, Sandbox, Datadog, Credit)..." />
        <select id="svcCatSel" class="svc-select" style="width:auto;min-width:190px;">
          <option value="all">All Categories</option>
          ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${ui.catFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
        </select>
      </div>

      <div class="svc-cat-grid">
        ${list.map((item) => {
          const riskCls = item.risk === 'High' ? 'svc-b-crit' : item.risk === 'Medium' ? 'svc-b-warn' : 'svc-b-ok';
          return `
            <article class="svc-offer-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <code style="font-size:11px;">${escapeHtml(item.code)}</code>
                <div style="display:flex;gap:5px;">
                  <span class="svc-badge ${riskCls}">${escapeHtml(item.risk)} Risk</span>
                  <span class="svc-badge ${item.requiresApproval ? 'svc-b-warn' : 'svc-b-ok'}">${item.requiresApproval ? '🔒 Lead Gate' : '⚡ Auto-Approve'}</span>
                </div>
              </div>
              <div class="svc-offer-title"><span>${item.icon}</span><span>${escapeHtml(item.name)}</span></div>
              <div class="svc-offer-desc">${escapeHtml(item.desc)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;color:var(--text-muted);">
                <span class="svc-badge svc-b-muted">${escapeHtml(item.category)}</span>
                <span class="svc-badge svc-b-info">⏱️ SLA: ${item.slaHours}h</span>
                <span class="svc-badge svc-b-muted">☑️ ${item.steps.length} SOP Steps</span>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <span style="font-size:11.5px;color:var(--text-muted);">Queue: <strong>${escapeHtml(item.defaultQueue)}</strong></span>
                <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12.5px;" data-open-intake="${escapeHtml(item.id)}" ${isReadOnly ? 'disabled' : ''}>
                  Request Service →
                </button>
              </div>
            </article>
          `;
        }).join('') || `<div class="svc-card"><div class="svc-card-body" style="text-align:center;color:var(--text-muted);">No matching catalog offerings found.</div></div>`}
      </div>
    `;
  }

  function renderRequestsTab(isReadOnly) {
    const list = requests.filter((r) => ui.reqStatusFilter === 'all' ? true : r.status === ui.reqStatusFilter);

    return `
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${['all', 'Pending Approval', 'Approved - In Fulfillment', 'Fulfilled', 'Rejected'].map((st) => `
            <button type="button" class="svc-mini-btn" data-req-filter="${escapeHtml(st)}"
              style="${ui.reqStatusFilter === st ? 'border-color:var(--accent-primary);background:rgba(124,92,255,0.2);' : ''}">
              ${st === 'all' ? `All (${requests.length})` : escapeHtml(st)}
            </button>
          `).join('')}
        </div>
        <button type="button" class="svc-mini-btn" id="svcResetDemoBtn">↺ Reset Demo Requests</button>
      </div>

      <div class="svc-req-grid">
        ${list.map((r) => {
          const doneCount = (r.checklist || []).filter((s) => s.done).length;
          const totalSteps = (r.checklist || []).length || 1;
          const pct = Math.round((doneCount / totalSteps) * 100);
          const stCls = r.status === 'Pending Approval' ? 'st-pending' : r.status === 'Fulfilled' ? 'st-fulfilled' : r.status === 'Rejected' ? 'st-rejected' : '';
          const badgeCls = r.status === 'Pending Approval' ? 'svc-b-warn' : r.status === 'Fulfilled' ? 'svc-b-ok' : r.status === 'Rejected' ? 'svc-b-crit' : 'svc-b-info';
          const canCheck = !isReadOnly && r.status === 'Approved - In Fulfillment';

          return `
            <article class="svc-req-card ${stCls}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <strong>${escapeHtml(r.id)}</strong>
                    <span class="svc-badge ${badgeCls}">${escapeHtml(r.status)}</span>
                    <span class="svc-badge ${r.risk === 'High' ? 'svc-b-crit' : r.risk === 'Medium' ? 'svc-b-warn' : 'svc-b-ok'}">${escapeHtml(r.risk)}</span>
                  </div>
                  <h3 style="margin:0;font-size:15.5px;">${escapeHtml(r.title)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
                    🏢 ${escapeHtml(r.accountName)} &bull; By ${escapeHtml(r.requestedBy)} &bull; Owner: <strong>${escapeHtml(r.assignedTo)}</strong>
                  </div>
                </div>
                ${r.linkedCaseNumber ? `<button type="button" class="svc-mini-btn" data-open-sf-case="${escapeHtml(r.linkedCaseId)}">🎫 Case #${escapeHtml(r.linkedCaseNumber)}</button>` : ''}
              </div>

              <div class="svc-kv-list">
                ${Object.entries(r.formValues || {}).map(([k, v]) => `
                  <div class="svc-kv-item"><small>${escapeHtml(k)}</small><span>${escapeHtml(v || '—')}</span></div>
                `).join('')}
              </div>

              ${r.approvalNote ? `
                <div style="font-size:12px;padding:8px 11px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--border-subtle);color:var(--text-secondary);">
                  <strong>Gate Decision (${escapeHtml(r.approvedBy)}):</strong> ${escapeHtml(r.approvalNote)}
                </div>
              ` : ''}

              <!-- Fulfillment SOP Checklist -->
              <div>
                <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-muted);margin-bottom:5px;">
                  <strong>Fulfillment SOP Progress (${doneCount}/${totalSteps})</strong>
                  <span>${pct}%</span>
                </div>
                <div class="svc-prog-track"><div class="svc-prog-fill" style="width:${pct}%;"></div></div>
                <div class="svc-check-list" style="margin-top:9px;">
                  ${(r.checklist || []).map((step, sIdx) => `
                    <label class="svc-check-row ${step.done ? 'done' : ''}">
                      <input type="checkbox" data-toggle-step="${escapeHtml(r.id)}" data-step-idx="${sIdx}" ${step.done ? 'checked' : ''} ${!canCheck ? 'disabled' : ''} />
                      <span>${escapeHtml(step.text)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;padding-top:6px;border-top:1px solid var(--border-subtle);">
                ${!r.linkedCaseNumber && !isReadOnly ? `
                  <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" data-spawn-case="${escapeHtml(r.id)}">🎫 Sync to Salesforce Queue</button>
                ` : `<span style="font-size:11.5px;color:var(--text-muted);">Due: ${new Date(r.dueAt).toLocaleString()}</span>`}
                ${r.status === 'Approved - In Fulfillment' && !isReadOnly ? `
                  <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-mark-fulfilled="${escapeHtml(r.id)}">✅ Mark Fulfilled</button>
                ` : ''}
              </div>
            </article>
          `;
        }).join('') || `<div class="svc-card"><div class="svc-card-body" style="text-align:center;padding:28px;color:var(--text-muted);">No service requests in this status filter.</div></div>`}
      </div>
    `;
  }

  function renderApprovalsTab(canApprove) {
    const pending = requests.filter((r) => r.status === 'Pending Approval');
    if (!pending.length) {
      return `
        <div class="svc-card"><div class="svc-card-body" style="text-align:center;padding:36px;">
          <div style="font-size:30px;margin-bottom:6px;">✅</div>
          <strong>All Approval Gates Cleared</strong>
          <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">Zero pending service requests require Team Lead sign-off right now.</p>
        </div></div>
      `;
    }

    return `
      ${!canApprove ? `
        <div style="padding:12px 16px;border-radius:12px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.34);font-size:13px;color:var(--status-warn);">
          🔒 <strong>Approval Gate Protected:</strong> Product Support Specialists can view pending requests and run AI Risk Pre-Checks, while <strong>Dayanidhi (Team Lead)</strong> signs off approvals.
        </div>
      ` : ''}

      <div class="svc-req-grid">
        ${pending.map((r) => {
          const evalRes = ui.aiEvalMap[r.id];
          return `
            <article class="svc-req-card st-pending">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;margin-bottom:4px;">
                    <strong>${escapeHtml(r.id)}</strong>
                    <span class="svc-badge svc-b-warn">PENDING LEAD GATE</span>
                    <span class="svc-badge ${r.risk === 'High' ? 'svc-b-crit' : 'svc-b-warn'}">${escapeHtml(r.risk)} Risk</span>
                  </div>
                  <h3 style="margin:0;font-size:15.5px;">${escapeHtml(r.title)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">🏢 ${escapeHtml(r.accountName)} • Requested by ${escapeHtml(r.requestedBy)}</div>
                </div>
                <button type="button" class="svc-mini-btn" data-ai-risk-req="${escapeHtml(r.id)}" ${ui.aiBusy ? 'disabled' : ''}>
                  ${ui.aiBusy ? '⏳' : '🤖 AI Risk Check'}
                </button>
              </div>

              <div class="svc-kv-list">
                ${Object.entries(r.formValues || {}).map(([k, v]) => `
                  <div class="svc-kv-item"><small>${escapeHtml(k)}</small><span>${escapeHtml(v || '—')}</span></div>
                `).join('')}
              </div>

              ${evalRes ? `<div class="svc-ai-box">${escapeHtml(evalRes.text)}</div>` : ''}

              ${canApprove ? `
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <input type="text" class="svc-input" data-approval-note="${escapeHtml(r.id)}" placeholder="Approval / rejection note (recorded in Part 05 Audit Trail)..." />
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="btn-primary" style="flex:1;" data-approve-req="${escapeHtml(r.id)}">✅ Approve &amp; Release to Fulfillment</button>
                    <button type="button" class="btn-secondary" style="border-color:var(--status-crit);color:var(--status-crit);" data-reject-req="${escapeHtml(r.id)}">✕ Reject</button>
                  </div>
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderBuilderTab(isLead) {
    return `
      <section class="svc-card">
        <div class="svc-card-head">
          <span>🛠️ Publish New ITIL v4 Service Offering</span>
          ${!isLead ? '<span class="svc-badge svc-b-warn">TEAM LEAD ONLY</span>' : '<span class="svc-badge svc-b-ok">TEAM LEAD AUTHORIZED</span>'}
        </div>
        <div class="svc-card-body">
          <div style="padding:12px 14px;border-radius:12px;background:rgba(124,92,255,0.1);border:1px solid rgba(124,92,255,0.28);display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="svcAiIdeaInp" class="svc-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.bAiIdea)}" placeholder="AI Service Blueprint: e.g. Temporary Read-Only Production DB Audit Access for Enterprise Client..." ${!isLead ? 'readonly' : ''} />
            <button type="button" class="btn-primary" id="svcAiGenBtn" ${!isLead || ui.bAiBusy ? 'disabled' : ''}>
              ${ui.bAiBusy ? '⏳ Generating...' : '✨ AI Generate Blueprint'}
            </button>
          </div>

          <div class="svc-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service Offering Title *</label>
              <input type="text" id="svcBName" class="svc-input" value="${escapeHtml(ui.bName)}" placeholder="e.g. Custom Webhook Signing Secret Rotation" ${!isLead ? 'readonly' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Category</label>
              <select id="svcBCat" class="svc-select" ${!isLead ? 'disabled' : ''}>
                ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${ui.bCat === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Risk Level</label>
              <select id="svcBRisk" class="svc-select" ${!isLead ? 'disabled' : ''}>
                ${['Low', 'Medium', 'High'].map((r) => `<option value="${r}" ${ui.bRisk === r ? 'selected' : ''}>${r}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Fulfillment SLA (Hours)</label>
              <input type="number" id="svcBSla" class="svc-input" value="${ui.bSlaHrs}" min="1" max="168" ${!isLead ? 'readonly' : ''} />
            </div>
          </div>

          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Description *</label>
            <input type="text" id="svcBDesc" class="svc-input" value="${escapeHtml(ui.bDesc)}" placeholder="Plain-English scope of what this ITIL service delivers..." ${!isLead ? 'readonly' : ''} />
          </div>

          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Structured Intake Form Fields (comma-separated)</label>
            <input type="text" id="svcBFields" class="svc-input" value="${escapeHtml(ui.bFieldsCsv)}" ${!isLead ? 'readonly' : ''} />
          </div>

          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Fulfillment SOP Checklist Steps (1 per line)</label>
            <textarea id="svcBSteps" class="svc-textarea" ${!isLead ? 'readonly' : ''}>${escapeHtml(ui.bStepsText)}</textarea>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <label class="checkbox-inline" style="font-size:13px;">
              <input type="checkbox" id="svcBReqApp" ${ui.bRequiresApproval ? 'checked' : ''} ${!isLead ? 'disabled' : ''} />
              <span>🔒 Require Team Lead Approval Gate before fulfillment</span>
            </label>
            ${isLead ? `<button type="button" class="btn-primary" id="svcPublishItemBtn">🚀 Publish to Service Catalog</button>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function renderIntakeModal(item, user) {
    const team = (window.OpsModules?.getAccounts?.() || []).map((a) => a.displayName);
    const assignees = team.length ? team : ['Dayanidhi', 'Misba', 'Bhavana'];
    return `
      <div class="modal-backdrop" id="svcIntakeBackdrop">
        <div class="svc-modal-box">
          <div class="svc-card-head">
            <span>${item.icon} Request: ${escapeHtml(item.name)} (${escapeHtml(item.code)})</span>
            <button type="button" class="icon-btn" id="svcCloseIntakeBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <span class="svc-badge svc-b-info">⏱️ SLA: ${item.slaHours}h</span>
              <span class="svc-badge ${item.requiresApproval ? 'svc-b-warn' : 'svc-b-ok'}">${item.requiresApproval ? '🔒 Routes to Team Lead Approval Gate' : '⚡ Auto-Approved for Immediate Fulfillment'}</span>
            </div>

            <div class="svc-form-grid">
              ${item.fields.map((f, idx) => `
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">${escapeHtml(f)} *</label>
                  <input type="text" class="svc-input" data-intake-field="${escapeHtml(f)}" placeholder="Enter ${escapeHtml(f)}..." ${idx === 0 ? 'autofocus' : ''} />
                </div>
              `).join('')}
            </div>

            <div class="svc-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Assign Fulfillment Owner</label>
                <select id="svcIntakeOwner" class="svc-select">
                  ${assignees.map((o) => `<option value="${escapeHtml(o)}" ${o === user.name ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
                </select>
              </div>
              <div style="display:flex;align-items:flex-end;">
                <label class="checkbox-inline" style="font-size:12.5px;padding-bottom:10px;">
                  <input type="checkbox" id="svcIntakeSpawnCase" checked />
                  <span>🎫 Also create linked Salesforce Service Request Case</span>
                </label>
              </div>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="svcCancelIntakeBtn">Cancel</button>
            <button type="button" class="btn-primary" id="svcSubmitIntakeBtn">Submit Service Request</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, user, isLead, canApprove, isReadOnly, intakeItem) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Header & Tabs
    q('svcGoBuilderBtn')?.addEventListener('click', () => { ui.tab = 'builder'; renderUI(ctx); });
    q('svcExportCsvBtn')?.addEventListener('click', () => {
      const header = 'Request ID,Code,Title,Category,Risk,Account,Requested By,Owner,Status,Approved By,Linked Case,Due At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = requests.map((r) => [
        r.id, r.catalogCode, r.title, r.category, r.risk, r.accountName, r.requestedBy,
        r.assignedTo, r.status, r.approvedBy, r.linkedCaseNumber, r.dueAt
      ].map(esc).join(',')).join('\n');
      downloadFile(header + rows, `ops360-service-requests-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${requests.length} ITIL Service Request(s) to CSV.`);
    });

    activeContainer.querySelectorAll('[data-svc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.svcTab; renderUI(ctx); });
    });

    // Catalog Tab
    q('svcSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#svcSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('svcCatSel')?.addEventListener('change', (e) => { ui.catFilter = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-open-intake]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Submit Service Request'))) return;
        ui.intakeItemId = btn.dataset.openIntake;
        renderUI(ctx);
      });
    });

    // Intake Modal
    const closeIntake = () => { ui.intakeItemId = null; renderUI(ctx); };
    q('svcCloseIntakeBtn')?.addEventListener('click', closeIntake);
    q('svcCancelIntakeBtn')?.addEventListener('click', closeIntake);
    q('svcIntakeBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'svcIntakeBackdrop') closeIntake(); });

    q('svcSubmitIntakeBtn')?.addEventListener('click', async () => {
      if (!intakeItem) return;
      const formValues = {};
      let missing = false;
      activeContainer.querySelectorAll('[data-intake-field]').forEach((inp) => {
        const key = inp.dataset.intakeField;
        const val = inp.value.trim();
        if (!val) missing = true;
        formValues[key] = val;
      });
      if (missing) { ctx.toast('Please fill in all required intake fields.'); return; }

      const accountName = formValues['Salesforce Account'] || formValues[intakeItem.fields[0]] || 'Enterprise Account';
      const owner = q('svcIntakeOwner')?.value || user.name;
      const shouldSpawn = Boolean(q('svcIntakeSpawnCase')?.checked);
      const reqId = nextReqId();
      const now = Date.now();
      const autoApproved = !intakeItem.requiresApproval;

      let linkedCaseId = '';
      let linkedCaseNumber = '';
      if (shouldSpawn) {
        const ok = await ensureTicketsEngine();
        if (ok && window.OpsTickets) {
          const createdCase = await window.OpsTickets.create({
            itilType: 'Service Request',
            subject: `[${reqId}] ${intakeItem.name} — ${accountName}`,
            description: Object.entries(formValues).map(([k, v]) => `${k}: ${v}`).join('\n'),
            accountName,
            contactName: user.name,
            priority: intakeItem.risk === 'High' ? 'P1' : 'P2',
            status: autoApproved ? 'Working' : 'New',
            queue: intakeItem.defaultQueue || 'L2 Product Support',
            owner,
            origin: 'ITIL Service Catalog',
            tags: ['service-request', intakeItem.code.toLowerCase()]
          });
          linkedCaseId = createdCase.id;
          linkedCaseNumber = createdCase.caseNumber;
        }
      }

      const newReq = {
        id: reqId,
        catalogId: intakeItem.id,
        catalogCode: intakeItem.code,
        title: intakeItem.name,
        category: intakeItem.category,
        risk: intakeItem.risk,
        accountName,
        requestedBy: user.name,
        assignedTo: owner,
        requiresApproval: intakeItem.requiresApproval,
        status: autoApproved ? 'Approved - In Fulfillment' : 'Pending Approval',
        approvalNote: autoApproved ? 'Standard low-risk catalog offering — auto-approved.' : '',
        approvedBy: autoApproved ? 'Auto-Gate' : '',
        approvedAt: autoApproved ? new Date(now).toISOString() : '',
        linkedCaseId,
        linkedCaseNumber,
        createdAt: new Date(now).toISOString(),
        dueAt: new Date(now + intakeItem.slaHours * 3600000).toISOString(),
        formValues,
        checklist: intakeItem.steps.map((s) => ({ text: s, done: false }))
      };

      requests.unshift(newReq);
      await persist();
      window.OpsGuard?.log('catalog:request_submitted', `Submitted ${reqId} (${intakeItem.name}) for ${accountName} [${newReq.status}].`, 'info');
      ui.intakeItemId = null;
      ui.tab = autoApproved ? 'requests' : 'approvals';
      ctx.toast(`Submitted ${reqId}${linkedCaseNumber ? ` + linked Salesforce Case #${linkedCaseNumber}` : ''}!`);
      renderUI(ctx);
    });

    // Requests Tab
    activeContainer.querySelectorAll('[data-req-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.reqStatusFilter = btn.dataset.reqFilter; renderUI(ctx); });
    });

    q('svcResetDemoBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Demo Service Requests'))) return;
      if (!confirm('Restore default demo ITIL service requests?')) return;
      requests = buildSeedRequests();
      await persist();
      ctx.toast('Restored demo service requests.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-step]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Toggle Fulfillment Checklist Step'))) {
          chk.checked = !chk.checked;
          return;
        }
        const r = requests.find((x) => x.id === chk.dataset.toggleStep);
        if (!r) return;
        const idx = Number(chk.dataset.stepIdx);
        if (r.checklist[idx]) r.checklist[idx].done = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-mark-fulfilled]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Complete Service Request Fulfillment'))) return;
        const r = requests.find((x) => x.id === btn.dataset.markFulfilled);
        if (!r) return;
        r.status = 'Fulfilled';
        r.checklist.forEach((s) => { s.done = true; });
        await persist();
        if (r.linkedCaseId && window.OpsTickets) {
          await window.OpsTickets.update(r.linkedCaseId, { status: 'Resolved' });
          await window.OpsTickets.addFeedEntry(r.linkedCaseId, { type: 'chatter', body: `✅ Service Request ${r.id} marked Fulfilled by ${user.name}.` });
        }
        window.OpsGuard?.log('catalog:fulfilled', `Completed fulfillment of ${r.id} (${r.title}) for ${r.accountName}.`, 'info');
        ctx.toast(`${r.id} marked Fulfilled!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-spawn-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn Linked Service Request Case'))) return;
        const r = requests.find((x) => x.id === btn.dataset.spawnCase);
        if (!r) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Service Request',
          subject: `[${r.id}] ${r.title} — ${r.accountName}`,
          description: Object.entries(r.formValues || {}).map(([k, v]) => `${k}: ${v}`).join('\n'),
          accountName: r.accountName,
          contactName: r.requestedBy,
          priority: r.risk === 'High' ? 'P1' : 'P2',
          status: r.status === 'Approved - In Fulfillment' ? 'Working' : 'New',
          owner: r.assignedTo,
          origin: 'ITIL Service Catalog',
          tags: ['service-request', r.catalogCode.toLowerCase()]
        });
        r.linkedCaseId = created.id;
        r.linkedCaseNumber = created.caseNumber;
        await persist();
        ctx.toast(`Synced ${r.id} to Salesforce Case #${created.caseNumber}!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-sf-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openSfCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openSfCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // Approval Gates Tab
    activeContainer.querySelectorAll('[data-ai-risk-req]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const r = requests.find((x) => x.id === btn.dataset.aiRiskReq);
        if (!r || !window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
        ui.aiBusy = true;
        renderUI(ctx);
        try {
          const res = await window.OpsAI.ask({
            task: 'general',
            prompt: `Act as an ITIL v4 Change & Approval Gate advisor for Team Lead Dayanidhi. Assess this pending Service Request for security, SOC2 compliance, blast radius, and recommended approval conditions:\n\nRequest: ${r.id} — ${r.title} (${r.risk} Risk)\nAccount: ${r.accountName}\nRequested By: ${r.requestedBy}\nSubmitted Inputs:\n${JSON.stringify(r.formValues, null, 2)}`
          });
          ui.aiEvalMap[r.id] = res;
        } finally {
          ui.aiBusy = false;
          renderUI(ctx);
        }
      });
    });

    activeContainer.querySelectorAll('[data-approve-req]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canApprove || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', 'Approve Service Request Gate'))) return;
        const r = requests.find((x) => x.id === btn.dataset.approveReq);
        if (!r) return;
        const noteEl = activeContainer.querySelector(`[data-approval-note="${r.id}"]`);
        r.status = 'Approved - In Fulfillment';
        r.approvedBy = user.name;
        r.approvedAt = new Date().toISOString();
        r.approvalNote = (noteEl?.value || '').trim() || `Approved by ${user.name} — cleared for SOP fulfillment.`;
        await persist();
        window.OpsGuard?.log('catalog:approved', `Approved Service Request ${r.id} (${r.title} for ${r.accountName}). Note: ${r.approvalNote}`, 'info');
        ctx.toast(`Approved ${r.id} — released to Fulfillment!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-reject-req]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canApprove || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', 'Reject Service Request Gate'))) return;
        const r = requests.find((x) => x.id === btn.dataset.rejectReq);
        if (!r) return;
        const noteEl = activeContainer.querySelector(`[data-approval-note="${r.id}"]`);
        const reason = (noteEl?.value || '').trim() || 'Rejected — additional verification or security authorization required.';
        r.status = 'Rejected';
        r.approvedBy = user.name;
        r.approvedAt = new Date().toISOString();
        r.approvalNote = reason;
        await persist();
        window.OpsGuard?.log('catalog:rejected', `Rejected Service Request ${r.id} (${r.accountName}). Reason: ${reason}`, 'warn');
        ctx.toast(`Rejected ${r.id}.`);
        renderUI(ctx);
      });
    });

    // Builder Tab
    q('svcAiIdeaInp')?.addEventListener('input', (e) => { ui.bAiIdea = e.target.value; });
    q('svcBName')?.addEventListener('input', (e) => { ui.bName = e.target.value; });
    q('svcBCat')?.addEventListener('change', (e) => { ui.bCat = e.target.value; });
    q('svcBRisk')?.addEventListener('change', (e) => { ui.bRisk = e.target.value; });
    q('svcBSla')?.addEventListener('input', (e) => { ui.bSlaHrs = Number(e.target.value || 4); });
    q('svcBDesc')?.addEventListener('input', (e) => { ui.bDesc = e.target.value; });
    q('svcBFields')?.addEventListener('input', (e) => { ui.bFieldsCsv = e.target.value; });
    q('svcBSteps')?.addEventListener('input', (e) => { ui.bStepsText = e.target.value; });
    q('svcBReqApp')?.addEventListener('change', (e) => { ui.bRequiresApproval = e.target.checked; });

    q('svcAiGenBtn')?.addEventListener('click', async () => {
      const idea = (q('svcAiIdeaInp')?.value || '').trim();
      if (!idea) { ctx.toast('Enter a 1-line service offering idea first.'); return; }
      ui.bAiIdea = idea;
      ui.bName = idea.slice(0, 56);
      ui.bDesc = `Standardized ITIL v4 fulfillment workflow for "${idea}" with pre-validated customer verification, security checks, and telemetry confirmation.`;
      ui.bRisk = /(prod|db|secret|cert|admin|delete|credit|export)/i.test(idea) ? 'High' : 'Medium';
      ui.bRequiresApproval = ui.bRisk !== 'Low';
      ui.bSlaHrs = ui.bRisk === 'High' ? 12 : 4;
      ui.bFieldsCsv = 'Salesforce Account, Tenant / Environment ID, Authorized Requester, Business Justification';
      ui.bStepsText = [
        'Validate customer entitlement & requester authorization in Salesforce',
        'Scrub sensitive credentials and verify change scope against CMDB',
        `Execute "${idea.slice(0, 42)}" in staging / production window`,
        'Confirm zero anomalies in Datadog telemetry & update Salesforce Case'
      ].join('\n');
      ctx.toast('Generated ITIL Service Blueprint — review and click Publish!');
      renderUI(ctx);
    });

    q('svcPublishItemBtn')?.addEventListener('click', async () => {
      if (!isLead) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Publish Catalog Offering')) return;
      const name = (q('svcBName')?.value || '').trim();
      const desc = (q('svcBDesc')?.value || '').trim();
      if (!name || !desc) { ctx.toast('Offering Title and Description are required.'); return; }
      const fields = (q('svcBFields')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      const steps = (q('svcBSteps')?.value || '').split('\n').map((s) => s.trim()).filter(Boolean);

      catalogItems.unshift({
        id: 'cat_' + Date.now().toString(36),
        code: `SR-CUS-${String(catalogItems.length + 1).padStart(2, '0')}`,
        icon: '🧩',
        name,
        category: ui.bCat,
        risk: ui.bRisk,
        slaHours: Math.max(1, Number(ui.bSlaHrs || 4)),
        requiresApproval: Boolean(ui.bRequiresApproval),
        approverRole: ui.bRequiresApproval ? 'Team Lead' : 'Auto-Approved (Standard)',
        defaultQueue: 'L2 Product Support',
        desc,
        fields: fields.length ? fields : ['Salesforce Account', 'Details'],
        steps: steps.length ? steps : ['Verify request', 'Fulfill & confirm on Case']
      });
      await persist();
      window.OpsGuard?.log('catalog:offering_published', `Published new ITIL catalog service '${name}'.`, 'info');
      ui.bName = ''; ui.bDesc = ''; ui.bAiIdea = '';
      ui.tab = 'catalog';
      ctx.toast(`Published '${name}' to the ITIL Service Catalog!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL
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