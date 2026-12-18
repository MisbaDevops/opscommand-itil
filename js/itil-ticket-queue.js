/* ==========================================================================
   PART 07: OpsCommand 360 — Salesforce & ITIL v4 Omnichannel Multi-Queue Board
   File: js/itil-ticket-queue.js
   Exposes: window.OpsTickets (Shared Case/Ticket store for Parts 08–50)
   Registers: OpsModules.register('itil-ticket-queue', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-ticket-queue';
  const VAULT_NS = 'itil_tickets';

  const QUEUES = [
    'L2 Product Support',
    'Major Incident War Room',
    'API & Integrations',
    'Billing & Entitlements',
    'L3 Engineering Bridge'
  ];

  const STATUSES = [
    'New',
    'Working',
    'Waiting on Customer',
    'Escalated to L3',
    'Resolved',
    'Closed'
  ];

  const PRIORITIES = ['P0', 'P1', 'P2', 'P3', 'P4'];
  const ORIGINS = [
    'Salesforce Email-to-Case',
    'Web Portal',
    'Datadog Webhook',
    'Slack Connect',
    'Phone',
    'Live Outage Feed'
  ];

  const SLA_MINS = { P0: 30, P1: 120, P2: 480, P3: 1440, P4: 2880 };

  // Hoisted UI & Store state
  let activeContainer = null;
  let activeCtx = null;
  let slaTicker = null;
  let cases = [];
  let hydratePromise = null;

  const ui = {
    view: 'table', // 'table' | 'kanban'
    preset: 'open', // 'open' | 'mine' | 'unassigned' | 'urgent' | 'l3' | 'parents' | 'closed'
    search: '',
    queueFilter: 'all',
    priorityFilter: 'all',
    ownerFilter: 'all',
    selectedIds: new Set(),
    activeCaseId: null,
    presence: 'Available - Cases',
    modal: null, // null | 'new' | 'csv'
    aiSweepOutput: null,
    aiBusy: false,
    drawerAiBusy: false,
    newDraft: null
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS CSS (tkq- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('tkq-styles')) return;
    const style = document.createElement('style');
    style.id = 'tkq-styles';
    style.textContent = `
      .tkq-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1400px; margin: 0 auto; }
      .tkq-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .tkq-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .tkq-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .tkq-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .tkq-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 14px; }
      .tkq-stat {
        padding: 16px 19px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); cursor: pointer;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .tkq-stat:hover { transform: translateY(-3px); border-color: rgba(124, 92, 255, 0.42); }
      .tkq-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .tkq-stat-val { font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 5px 0 2px; }
      .tkq-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .tkq-controls-card {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); display: flex; flex-direction: column; gap: 14px;
      }
      .tkq-pills-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
      .tkq-pills { display: flex; flex-wrap: wrap; gap: 6px; }
      .tkq-pill {
        padding: 7px 13px; border-radius: 999px; border: 1px solid var(--border-subtle);
        background: var(--bg-elevated); color: var(--text-secondary); font-size: 12.5px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .tkq-pill:hover { border-color: var(--accent-primary); color: var(--text-primary); transform: translateY(-1px); }
      .tkq-pill.active { background: var(--accent-gradient); border-color: transparent; color: #fff; box-shadow: var(--accent-glow); }

      .tkq-filter-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
      .tkq-input, .tkq-select, .tkq-textarea {
        padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13.5px; outline: none; font-family: var(--font-sans);
      }
      .tkq-textarea { width: 100%; min-height: 110px; resize: vertical; line-height: 1.55; }
      .tkq-input:focus, .tkq-select:focus, .tkq-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 4px rgba(124, 92, 255, 0.16);
      }

      .tkq-bulk-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 16px; border-radius: 13px; background: rgba(124, 92, 255, 0.14);
        border: 1px solid rgba(124, 92, 255, 0.36); animation: stageReveal 220ms var(--ease-spring);
      }

      .tkq-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md), var(--glass-rim); overflow: hidden;
      }
      .tkq-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }

      .tkq-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13.5px; }
      .tkq-table th {
        text-align: left; padding: 12px 14px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .tkq-table td {
        padding: 13px 14px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle;
        transition: background var(--dur-fast);
      }
      .tkq-table tbody tr { cursor: pointer; }
      .tkq-table tbody tr:hover td { background: var(--bg-hover); }
      .tkq-table tbody tr.active-row td { background: rgba(124, 92, 255, 0.13); }

      /* Kanban Board */
      .tkq-kanban { display: grid; grid-template-columns: repeat(5, minmax(255px, 1fr)); gap: 14px; overflow-x: auto; padding-bottom: 8px; }
      .tkq-col {
        border-radius: var(--radius-md); background: var(--bg-surface); backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm), var(--glass-rim);
        display: flex; flex-direction: column; min-height: 460px;
      }
      .tkq-col-head {
        padding: 13px 15px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        display: flex; align-items: center; justify-content: space-between; font-family: var(--font-display); font-weight: 700; font-size: 13.5px;
      }
      .tkq-col-body { padding: 12px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
      .tkq-kcard {
        padding: 14px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle);
        cursor: pointer; display: flex; flex-direction: column; gap: 8px;
        transition: transform var(--dur-fast) var(--ease-spring), border-color var(--dur-fast), box-shadow var(--dur-fast);
      }
      .tkq-kcard:hover { transform: translateY(-2px); border-color: var(--accent-primary); box-shadow: var(--shadow-sm); }
      .tkq-kcard.prio-P0 { border-left: 4px solid var(--status-crit); }
      .tkq-kcard.prio-P1 { border-left: 4px solid var(--status-warn); }
      .tkq-kcard.prio-P2 { border-left: 4px solid var(--accent-secondary); }
      .tkq-kcard.prio-P3, .tkq-kcard.prio-P4 { border-left: 4px solid var(--text-muted); }

      /* Badges */
      .tkq-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .tkq-p0 { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .tkq-p1 { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .tkq-p2 { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .tkq-p3, .tkq-p4 { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }
      .tkq-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .tkq-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .tkq-sf { background: rgba(14, 165, 233, 0.16); color: #38bdf8; }

      .tkq-mini-btn {
        padding: 5px 10px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 11.5px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .tkq-mini-btn:hover { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }

      /* Slide-Over Quick Case Inspector Drawer */
      .tkq-drawer-backdrop {
        position: fixed; inset: 0; z-index: 160; background: rgba(2, 6, 23, 0.48);
        backdrop-filter: blur(8px); display: flex; justify-content: flex-end;
      }
      .tkq-drawer {
        width: 100%; max-width: 590px; height: 100%; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); -webkit-backdrop-filter: var(--blur-heavy);
        border-left: 1px solid var(--border-strong); box-shadow: var(--shadow-lg);
        display: flex; flex-direction: column; animation: modalSpring 260ms var(--ease-spring);
      }
      .tkq-drawer-head {
        padding: 18px 22px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;
      }
      .tkq-drawer-body { flex: 1; overflow-y: auto; padding: 20px 22px; display: flex; flex-direction: column; gap: 16px; }
      .tkq-drawer-foot {
        padding: 14px 22px; background: var(--bg-elevated); border-top: 1px solid var(--border-subtle);
        display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px;
      }

      .tkq-meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
      .tkq-meta-box {
        padding: 10px 12px; border-radius: 10px; background: var(--bg-elevated); border: 1px solid var(--border-subtle);
      }
      .tkq-meta-box small { display: block; font-size: 10.5px; text-transform: uppercase; color: var(--text-muted); font-weight: 700; margin-bottom: 3px; }

      .tkq-ai-box {
        padding: 16px 18px; border-radius: 13px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.34); font-family: var(--font-mono);
        font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; max-height: 300px; overflow-y: auto;
      }

      .tkq-modal-box {
        width: 100%; max-width: 680px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }
      .tkq-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      @media (max-width: 640px) { .tkq-form-grid, .tkq-meta-grid { grid-template-columns: 1fr; } }
      .tkq-field label { display: block; font-size: 12px; font-weight: 600; color: var(--text-secondary); margin-bottom: 5px; }
      .tkq-field input, .tkq-field select { width: 100%; }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. SEEDED SALESFORCE + ITIL V4 CASES & PERSISTENCE
     ------------------------------------------------------------------------ */
  function buildSeedCases() {
    const now = Date.now();
    const min = 60 * 1000;
    const hr = 60 * min;
    return [
      {
        id: 'SF-00491820',
        caseNumber: '00491820',
        itilType: 'Major Incident',
        subject: '[MASTER P0] Webhook Delivery HTTP 504 Timeout Storm — AP-South & EU-West',
        description: 'Multiple enterprise tenants reporting 504 Gateway Timeout on POST /v2/webhooks after deploy v4.12.3. Datadog p95 latency jumped from 190ms to 4,820ms on checkout-api.',
        accountName: 'Global Multi-Tenant (Master Incident)',
        contactName: 'NOC Automated Bridge',
        contactEmail: 'noc-bridge@opscommand.io',
        entitlement: 'Enterprise 24/7',
        priority: 'P0',
        status: 'Working',
        queue: 'Major Incident War Room',
        origin: 'Datadog Webhook',
        owner: 'Dayanidhi',
        parentCaseId: '',
        datadogTraceId: 'dd-trace-9f8a7c412',
        jiraKey: 'ENG-4419',
        cmdbCi: 'svc-webhook-dispatcher',
        sentiment: 'Critical Risk',
        tags: ['504-storm', 'datadog-alert', 'major-incident'],
        createdAt: new Date(now - 22 * min).toISOString(),
        updatedAt: new Date(now - 4 * min).toISOString(),
        slaDueAt: new Date(now + 11 * min).toISOString(),
        aiTriage: '',
        feed: [
          { ts: new Date(now - 20 * min).toISOString(), type: 'chatter', author: 'Dayanidhi', body: 'Opened Master Major Incident. Correlated Datadog trace dd-trace-9f8a7c412 to DB connection pool exhaustion.' }
        ]
      },
      {
        id: 'SF-00491822',
        caseNumber: '00491822',
        itilType: 'Incident',
        subject: 'Acme FinTech: Production Webhooks Failing with 504 Gateway Timeout',
        description: 'Customer reports all payment confirmation webhooks failing since 21:10 IST. Renewal discussion next week — high escalation visibility.',
        accountName: 'Acme FinTech Corp',
        contactName: 'Priya Nair',
        contactEmail: 'priya.nair@acmefintech.com',
        entitlement: 'Enterprise 24/7',
        priority: 'P1',
        status: 'Working',
        queue: 'API & Integrations',
        origin: 'Salesforce Email-to-Case',
        owner: 'Misba',
        parentCaseId: 'SF-00491820',
        datadogTraceId: 'dd-trace-9f8a7c412',
        jiraKey: 'ENG-4419',
        cmdbCi: 'svc-webhook-dispatcher',
        sentiment: 'Critical Risk',
        tags: ['renewal-risk', 'child-incident', '504-storm'],
        createdAt: new Date(now - 18 * min).toISOString(),
        updatedAt: new Date(now - 6 * min).toISOString(),
        slaDueAt: new Date(now + 24 * min).toISOString(),
        aiTriage: '',
        feed: [
          { ts: new Date(now - 15 * min).toISOString(), type: 'public', author: 'Misba', body: 'Hi Priya, thank you for flagging this immediately. We have linked your case to our active engineering bridge and will update you within 20 minutes.' }
        ]
      },
      {
        id: 'SF-00491825',
        caseNumber: '00491825',
        itilType: 'Incident',
        subject: 'Okta SAML SSO Redirect Loop (HTTP 401) for Newly Provisioned Users',
        description: 'New hires provisioned via SCIM hit an infinite redirect loop on /sso/callback. Existing users can log in normally.',
        accountName: 'Kinetix Health Systems',
        contactName: 'Rohan Mehta',
        contactEmail: 'rmehta@kinetixhealth.io',
        entitlement: 'Premier Plus',
        priority: 'P1',
        status: 'Escalated to L3',
        queue: 'L3 Engineering Bridge',
        origin: 'Web Portal',
        owner: 'Bhavana',
        parentCaseId: '',
        datadogTraceId: 'dd-trace-3a1c8e901',
        jiraKey: 'ENG-4398',
        cmdbCi: 'svc-identity-sso',
        sentiment: 'Strained',
        tags: ['sso', 'okta', 'saml', 'l3-escalated'],
        createdAt: new Date(now - 95 * min).toISOString(),
        updatedAt: new Date(now - 18 * min).toISOString(),
        slaDueAt: new Date(now + 42 * min).toISOString(),
        aiTriage: '',
        feed: [
          { ts: new Date(now - 35 * min).toISOString(), type: 'chatter', author: 'Bhavana', body: 'Captured HAR file and SAML assertion XML. Clock skew is normal; NameID format mismatch escalated to L3 under ENG-4398.' }
        ]
      },
      {
        id: 'SF-00491829',
        caseNumber: '00491829',
        itilType: 'Incident',
        subject: 'Webhook Retry Queue Stuck in Pending State on Tenant Cluster B',
        description: 'Customer notices delayed webhook deliveries (>15 mins) matching the same signature as the ongoing 504 storm.',
        accountName: 'NovaPay Commerce',
        contactName: 'Arjun Kapoor',
        contactEmail: 'arjun@novapay.in',
        entitlement: 'Enterprise 24/7',
        priority: 'P1',
        status: 'New',
        queue: 'API & Integrations',
        origin: 'Slack Connect',
        owner: 'Unassigned',
        parentCaseId: 'SF-00491820',
        datadogTraceId: 'dd-trace-9f8a7c412',
        jiraKey: '',
        cmdbCi: 'svc-webhook-dispatcher',
        sentiment: 'Strained',
        tags: ['504-storm', 'unassigned'],
        createdAt: new Date(now - 12 * min).toISOString(),
        updatedAt: new Date(now - 12 * min).toISOString(),
        slaDueAt: new Date(now + 18 * min).toISOString(),
        aiTriage: '',
        feed: []
      },
      {
        id: 'SF-00491811',
        caseNumber: '00491811',
        itilType: 'Incident',
        subject: 'Duplicate Invoice Generated After Annual Enterprise Seat Upgrade',
        description: 'Customer upgraded from 120 to 180 seats in Salesforce Billing; Stripe generated two prorated invoices on the same timestamp.',
        accountName: 'Vertex Logistics Ltd',
        contactName: 'Sneha Iyer',
        contactEmail: 'billing@vertexlogistics.com',
        entitlement: 'Premier Plus',
        priority: 'P2',
        status: 'Waiting on Customer',
        queue: 'Billing & Entitlements',
        origin: 'Salesforce Email-to-Case',
        owner: 'Misba',
        parentCaseId: '',
        datadogTraceId: '',
        jiraKey: 'FIN-208',
        cmdbCi: 'svc-billing-stripe',
        sentiment: 'Neutral',
        tags: ['billing', 'stripe', 'proration'],
        createdAt: new Date(now - 4 * hr).toISOString(),
        updatedAt: new Date(now - 55 * min).toISOString(),
        slaDueAt: new Date(now + 3.5 * hr).toISOString(),
        aiTriage: '',
        feed: []
      },
      {
        id: 'SF-00491814',
        caseNumber: '00491814',
        itilType: 'Service Request',
        subject: 'Enable Custom IP Allowlist & Sandbox API Rate-Limit Bump (500 RPM)',
        description: 'Requesting whitelisting of 3 NAT gateway IPs for upcoming Q4 load testing in Staging Sandbox.',
        accountName: 'CloudScale Retail',
        contactName: 'Daniel Brooks',
        contactEmail: 'dbrooks@cloudscaleretail.com',
        entitlement: 'Enterprise 24/7',
        priority: 'P2',
        status: 'Working',
        queue: 'L2 Product Support',
        origin: 'Web Portal',
        owner: 'Bhavana',
        parentCaseId: '',
        datadogTraceId: '',
        jiraKey: '',
        cmdbCi: 'svc-api-gateway',
        sentiment: 'Positive',
        tags: ['rate-limit', 'allowlist', 'service-request'],
        createdAt: new Date(now - 3 * hr).toISOString(),
        updatedAt: new Date(now - 40 * min).toISOString(),
        slaDueAt: new Date(now + 5 * hr).toISOString(),
        aiTriage: '',
        feed: []
      },
      {
        id: 'SF-00491831',
        caseNumber: '00491831',
        itilType: 'Incident',
        subject: 'CSV Export Truncates Special UTF-8 Characters in Analytics Dashboard',
        description: 'Exporting European account names with accents renders garbled characters in Excel unless manually imported as UTF-8 BOM.',
        accountName: 'Nordic Freight Group',
        contactName: 'Lars Lindholm',
        contactEmail: 'lars@nordicfreight.se',
        entitlement: 'Standard',
        priority: 'P3',
        status: 'New',
        queue: 'L2 Product Support',
        origin: 'Web Portal',
        owner: 'Unassigned',
        parentCaseId: '',
        datadogTraceId: '',
        jiraKey: '',
        cmdbCi: 'svc-reporting-export',
        sentiment: 'Neutral',
        tags: ['csv-export', 'utf8'],
        createdAt: new Date(now - 6 * hr).toISOString(),
        updatedAt: new Date(now - 6 * hr).toISOString(),
        slaDueAt: new Date(now + 18 * hr).toISOString(),
        aiTriage: '',
        feed: []
      },
      {
        id: 'SF-00491795',
        caseNumber: '00491795',
        itilType: 'Incident',
        subject: 'Resolved: TLS Certificate Chain Warning on Legacy Java 8 Webhook Client',
        description: 'Provided updated intermediate CA bundle and verified TLS 1.3 handshake with customer DevOps team.',
        accountName: 'Heritage Bancorp',
        contactName: 'Vikram Deshmukh',
        contactEmail: 'v.deshmukh@heritagebank.co',
        entitlement: 'Enterprise 24/7',
        priority: 'P2',
        status: 'Resolved',
        queue: 'API & Integrations',
        origin: 'Phone',
        owner: 'Dayanidhi',
        parentCaseId: '',
        datadogTraceId: 'dd-trace-771b2201',
        jiraKey: '',
        cmdbCi: 'svc-api-gateway',
        sentiment: 'Positive',
        tags: ['tls', 'certificate', 'resolved'],
        createdAt: new Date(now - 14 * hr).toISOString(),
        updatedAt: new Date(now - 2 * hr).toISOString(),
        slaDueAt: new Date(now - 6 * hr).toISOString(),
        aiTriage: '',
        feed: []
      }
    ];
  }

  function hydrateCases() {
    if (hydratePromise) return hydratePromise;
    hydratePromise = (async () => {
      if (window.OpsVault) {
        try {
          const saved = await window.OpsVault.ns(VAULT_NS).get('cases_store_v1');
          if (Array.isArray(saved) && saved.length) {
            cases = saved;
            return cases;
          }
        } catch {}
      }
      cases = buildSeedCases();
      await persistCases();
      return cases;
    })();
    return hydratePromise;
  }

  async function persistCases() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('cases_store_v1', cases, { pinned: true });
    }
    window.OpsBus?.emit('tickets:updated', { count: cases.length });
  }

  function generateCaseNumber() {
    const maxNum = cases.reduce((acc, c) => {
      const n = parseInt(String(c.caseNumber || '').replace(/\D/g, ''), 10);
      return Number.isFinite(n) && n > acc ? n : acc;
    }, 491831);
    return String(maxNum + 1).padStart(8, '0');
  }

  function formatSlaRemaining(caseObj) {
    if (caseObj.status === 'Resolved' || caseObj.status === 'Closed') {
      return { text: 'MET', cls: 'tkq-ok', breached: false, atRisk: false };
    }
    const diffMs = new Date(caseObj.slaDueAt).getTime() - Date.now();
    if (!Number.isFinite(diffMs)) return { text: '—', cls: 'tkq-p3', breached: false, atRisk: false };
    const absMins = Math.abs(Math.round(diffMs / 60000));
    const hrs = Math.floor(absMins / 60);
    const mins = absMins % 60;
    const fmt = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    if (diffMs < 0) return { text: `BREACHED -${fmt}`, cls: 'tkq-p0', breached: true, atRisk: true };
    if (diffMs < 35 * 60000) return { text: `AT RISK ${fmt}`, cls: 'tkq-p1', breached: false, atRisk: true };
    return { text: `${fmt} left`, cls: 'tkq-ok', breached: false, atRisk: false };
  }

  /* ------------------------------------------------------------------------
     3. GLOBAL SHARED TICKETING API: window.OpsTickets (FOR PARTS 08–50)
     ------------------------------------------------------------------------ */
  const OpsTickets = {
    queues: QUEUES,
    statuses: STATUSES,
    priorities: PRIORITIES,
    origins: ORIGINS,

    async ready() { return hydrateCases(); },
    list() { return cases.slice(); },
    getById(id) { return cases.find((c) => c.id === id || c.caseNumber === id) || null; },
    getChildren(parentId) { return cases.filter((c) => c.parentCaseId === parentId); },
    getSlaMeta: formatSlaRemaining,

    async create(input) {
      if (window.OpsGuard && !window.OpsGuard.can('ticket:edit')) return null;
      await hydrateCases();
      const caseNumber = input.caseNumber || generateCaseNumber();
      const priority = PRIORITIES.includes(input.priority) ? input.priority : 'P2';
      const now = Date.now();
      const mins = SLA_MINS[priority] || 480;
      const actor = window.OpsModules?.getUser()?.name || 'Dayanidhi';
      const newCase = {
        id: input.id || `SF-${caseNumber}`,
        caseNumber,
        itilType: input.itilType || 'Incident',
        subject: (input.subject || 'Untitled Support Case').trim(),
        description: (input.description || '').trim(),
        accountName: (input.accountName || 'Enterprise Account').trim(),
        contactName: (input.contactName || 'Customer Contact').trim(),
        contactEmail: (input.contactEmail || '').trim(),
        entitlement: input.entitlement || 'Enterprise 24/7',
        priority,
        status: STATUSES.includes(input.status) ? input.status : 'New',
        queue: QUEUES.includes(input.queue) ? input.queue : 'L2 Product Support',
        origin: input.origin || 'Salesforce Email-to-Case',
        owner: input.owner || 'Unassigned',
        parentCaseId: input.parentCaseId || '',
        datadogTraceId: (input.datadogTraceId || '').trim(),
        jiraKey: (input.jiraKey || '').trim(),
        cmdbCi: (input.cmdbCi || '').trim(),
        sentiment: input.sentiment || (priority === 'P0' ? 'Critical Risk' : 'Neutral'),
        tags: Array.isArray(input.tags) ? input.tags : [],
        createdAt: input.createdAt || new Date(now).toISOString(),
        updatedAt: new Date(now).toISOString(),
        slaDueAt: input.slaDueAt || new Date(now + mins * 60000).toISOString(),
        aiTriage: input.aiTriage || '',
        feed: Array.isArray(input.feed) ? input.feed : [
          { ts: new Date(now).toISOString(), type: 'chatter', author: actor, body: `Case #${caseNumber} created via ${input.origin || 'OpsCommand 360'}.` }
        ]
      };
      cases.unshift(newCase);
      await persistCases();
      window.OpsGuard?.log('ticket:created', `Created Salesforce Case #${caseNumber} [${priority}] — ${newCase.subject}`, priority === 'P0' ? 'warn' : 'info');
      window.OpsBus?.emit('ticket:created', newCase);
      return newCase;
    },

    async update(id, patch) {
      if (window.OpsGuard && !window.OpsGuard.can('ticket:edit')) return null;
      await hydrateCases();
      const idx = cases.findIndex((c) => c.id === id);
      if (idx === -1) return null;
      const updated = { ...cases[idx], ...patch, updatedAt: new Date().toISOString() };
      cases[idx] = updated;
      await persistCases();
      window.OpsBus?.emit('ticket:updated_one', updated);
      return updated;
    },

    async addFeedEntry(id, { type = 'chatter', body }) {
      const c = this.getById(id);
      if (!c || !body?.trim()) return null;
      const author = window.OpsModules?.getUser()?.name || 'Dayanidhi';
      const nextFeed = [
        { ts: new Date().toISOString(), type, author, body: body.trim() },
        ...(c.feed || [])
      ];
      return this.update(c.id, { feed: nextFeed });
    },

    async bulkUpdate(ids, patch, reason = 'Bulk queue update') {
      if (window.OpsGuard && !window.OpsGuard.can('ticket:bulk_actions')) return 0;
      await hydrateCases();
      const idSet = new Set(ids);
      let count = 0;
      const nowIso = new Date().toISOString();
      cases = cases.map((c) => {
        if (!idSet.has(c.id)) return c;
        count++;
        return { ...c, ...patch, updatedAt: nowIso };
      });
      await persistCases();
      window.OpsGuard?.log('ticket:bulk_update', `${reason}: updated ${count} Salesforce case(s) with ${JSON.stringify(patch)}.`, 'warn');
      return count;
    },

    async restoreDemo() {
      if (window.OpsGuard && !window.OpsGuard.can('ticket:bulk_actions')) return cases;
      cases = buildSeedCases();
      await persistCases();
      return cases;
    }
  };

  window.OpsTickets = OpsTickets;

  // Listen to Part 04 Live Feeds "Log Case" button seamlessly!
  window.OpsBus?.on('ticket:draft_from_feed', async (payload) => {
    const created = await OpsTickets.create({
      subject: payload.subject || '[Vendor Outage Watch] External Dependency Degradation',
      description: payload.description || 'Logged directly from Part 04 Live Telemetry Hub.',
      accountName: 'Vendor Dependency Watch',
      contactName: 'OpsCommand Live Sync',
      priority: payload.priority || 'P1',
      queue: 'Major Incident War Room',
      origin: 'Live Outage Feed',
      owner: window.OpsModules?.getUser()?.name || 'Dayanidhi',
      tags: ['live-feed', 'vendor-outage']
    });
    if (activeContainer) {
      ui.activeCaseId = created.id;
      renderUI(activeCtx);
    }
  });

  hydrateCases();

  /* ------------------------------------------------------------------------
     4. CSV PARSER & EXPORTER (SALESFORCE REPORT COMPATIBLE)
     ------------------------------------------------------------------------ */
  function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { row.push(cell.trim()); cell = ''; }
        else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && next === '\n') i++;
          row.push(cell.trim());
          if (row.some((v) => v !== '')) rows.push(row);
          row = [];
          cell = '';
        } else cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
    }
    return rows;
  }

  function mapPriorityFromSalesforce(val) {
    const v = String(val || '').toLowerCase();
    if (v.includes('p0') || v.includes('crit') || v.includes('sev0') || v.includes('urgent')) return 'P0';
    if (v.includes('p1') || v.includes('high') || v.includes('sev1')) return 'P1';
    if (v.includes('p3') || v.includes('low')) return 'P3';
    if (v.includes('p4')) return 'P4';
    return 'P2';
  }

  async function importSalesforceCsv(csvText) {
    const rows = parseCsvRows(csvText);
    if (rows.length < 2) throw new Error('CSV must contain a header row and at least one Case row.');
    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
    const col = (...names) => headers.findIndex((h) => names.some((n) => h.includes(n)));

    const iNum = col('casenumber', 'caseid', 'ticketid', 'number');
    const iSubj = col('subject', 'title', 'summary');
    const iAcc = col('accountname', 'account', 'company', 'customer');
    const iCon = col('contactname', 'contact');
    const iEmail = col('contactemail', 'email');
    const iPrio = col('priority', 'severity');
    const iStat = col('status', 'state');
    const iOwn = col('caseowner', 'owner', 'assignee');
    const iOrig = col('caseorigin', 'origin', 'channel', 'source');
    const iDesc = col('description', 'details');
    const iQueue = col('queue', 'team');

    let imported = 0;
    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      const subject = iSubj >= 0 ? cols[iSubj] : cols[0];
      if (!subject) continue;
      const rawStatus = iStat >= 0 ? cols[iStat] : 'New';
      const matchedStatus = STATUSES.find((s) => s.toLowerCase() === rawStatus.toLowerCase()) || 'New';

      await OpsTickets.create({
        caseNumber: iNum >= 0 && cols[iNum] ? cols[iNum] : undefined,
        subject,
        accountName: iAcc >= 0 && cols[iAcc] ? cols[iAcc] : 'Salesforce Import',
        contactName: iCon >= 0 && cols[iCon] ? cols[iCon] : 'Customer',
        contactEmail: iEmail >= 0 ? cols[iEmail] : '',
        priority: mapPriorityFromSalesforce(iPrio >= 0 ? cols[iPrio] : 'P2'),
        status: matchedStatus,
        owner: iOwn >= 0 && cols[iOwn] ? cols[iOwn] : 'Unassigned',
        origin: iOrig >= 0 && cols[iOrig] ? cols[iOrig] : 'Salesforce Email-to-Case',
        queue: iQueue >= 0 && QUEUES.includes(cols[iQueue]) ? cols[iQueue] : 'L2 Product Support',
        description: iDesc >= 0 && cols[iDesc] ? cols[iDesc] : 'Imported from Salesforce Case CSV report.',
        tags: ['salesforce-csv']
      });
      imported++;
    }
    return imported;
  }

  function exportCasesCsv(list) {
    const header = 'Case Number,ITIL Type,Priority,Status,Subject,Account Name,Contact Name,Entitlement,Queue,Case Owner,Case Origin,Parent Case,Datadog Trace,Jira Key,SLA Due\n';
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const body = list.map((c) => [
      c.caseNumber, c.itilType, c.priority, c.status, c.subject, c.accountName,
      c.contactName, c.entitlement, c.queue, c.owner, c.origin, c.parentCaseId,
      c.datadogTraceId, c.jiraKey, c.slaDueAt
    ].map(esc).join(',')).join('\n');

    const blob = new Blob([header + body], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ops360-salesforce-cases-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  /* ------------------------------------------------------------------------
     5. FILTERING & UI RENDERER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getFilteredCases(currentUserName) {
    const q = ui.search.trim().toLowerCase();
    return cases.filter((c) => {
      const isClosed = c.status === 'Resolved' || c.status === 'Closed';
      if (ui.preset === 'open' && isClosed) return false;
      if (ui.preset === 'closed' && !isClosed) return false;
      if (ui.preset === 'mine' && (c.owner.toLowerCase() !== currentUserName.toLowerCase() || isClosed)) return false;
      if (ui.preset === 'unassigned' && (c.owner !== 'Unassigned' || isClosed)) return false;
      if (ui.preset === 'urgent' && !((c.priority === 'P0' || c.priority === 'P1') && !isClosed)) return false;
      if (ui.preset === 'l3' && c.status !== 'Escalated to L3') return false;
      if (ui.preset === 'parents' && !(c.itilType === 'Major Incident' || cases.some((x) => x.parentCaseId === c.id))) return false;

      if (ui.queueFilter !== 'all' && c.queue !== ui.queueFilter) return false;
      if (ui.priorityFilter !== 'all' && c.priority !== ui.priorityFilter) return false;
      if (ui.ownerFilter !== 'all' && c.owner !== ui.ownerFilter) return false;

      if (!q) return true;
      return (
        c.caseNumber.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.accountName.toLowerCase().includes(q) ||
        c.owner.toLowerCase().includes(q) ||
        (c.jiraKey || '').toLowerCase().includes(q) ||
        (c.datadogTraceId || '').toLowerCase().includes(q) ||
        (c.tags || []).join(' ').toLowerCase().includes(q)
      );
    });
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a.displayName);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrateCases();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';
    const canBulk = window.OpsGuard ? window.OpsGuard.can('ticket:bulk_actions') : isLead;
    const team = getTeamNames();
    const filtered = getFilteredCases(user.name);

    const openCases = cases.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed');
    const urgentCount = openCases.filter((c) => c.priority === 'P0' || c.priority === 'P1').length;
    const atRiskCount = openCases.filter((c) => formatSlaRemaining(c).atRisk).length;
    const myCount = openCases.filter((c) => c.owner.toLowerCase() === user.name.toLowerCase()).length;
    const unassignedCount = openCases.filter((c) => c.owner === 'Unassigned').length;

    const activeCase = ui.activeCaseId ? OpsTickets.getById(ui.activeCaseId) : null;

    activeContainer.innerHTML = `
      <div class="tkq-wrap">
        <!-- HEADER -->
        <section class="tkq-header">
          <div>
            <h2>
              🎫 Salesforce &amp; ITIL v4 Omnichannel Queue
              <span class="tkq-badge tkq-sf">SALESFORCE SERVICE CLOUD SYNC</span>
              <span class="tkq-badge tkq-ok">● ${escapeHtml(ui.presence)}</span>
            </h2>
            <p>Active Operator: <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.role.toUpperCase())}) • Live SLA defense, Parent-Child incident linking, and Datadog trace correlation.</p>
          </div>
          <div class="tkq-toolbar">
            <select id="tkqPresenceSel" class="tkq-select" title="Salesforce Omni-Channel Status" ${isReadOnly ? 'disabled' : ''}>
              <option value="Available - Cases" ${ui.presence === 'Available - Cases' ? 'selected' : ''}>🟢 Available - Cases</option>
              <option value="Busy - P0 War Room" ${ui.presence === 'Busy - P0 War Room' ? 'selected' : ''}>🔴 Busy - War Room</option>
              <option value="Coaching / QA Audit" ${ui.presence === 'Coaching / QA Audit' ? 'selected' : ''}>🟣 Coaching / QA</option>
              <option value="Away / Break" ${ui.presence === 'Away / Break' ? 'selected' : ''}>🟡 Away / Break</option>
            </select>
            <button type="button" class="btn-secondary" id="tkqAiSweepBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Sweeping...' : '🤖 AI Queue Sweep'}
            </button>
            <button type="button" class="btn-secondary" id="tkqImportCsvBtn" ${isReadOnly ? 'disabled title="Read-only in Exec mode"' : ''}>⬆ Import SF CSV</button>
            <button type="button" class="btn-secondary" id="tkqExportCsvBtn">⬇ Export CSV</button>
            <button type="button" class="btn-primary" id="tkqNewCaseBtn" ${isReadOnly ? 'disabled title="Read-only in Exec mode"' : ''}>+ New Case</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="tkq-stats">
          <div class="tkq-stat" data-stat-preset="open">
            <div class="tkq-stat-lbl">Open Queue Volume</div>
            <div class="tkq-stat-val">${openCases.length}</div>
            <div class="tkq-stat-sub">${cases.length} total cases in vault</div>
          </div>
          <div class="tkq-stat" data-stat-preset="urgent">
            <div class="tkq-stat-lbl">P0 / P1 Critical</div>
            <div class="tkq-stat-val" style="color:${urgentCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${urgentCount}</div>
            <div class="tkq-stat-sub">Major Incident &amp; High Severity</div>
          </div>
          <div class="tkq-stat" data-stat-preset="urgent">
            <div class="tkq-stat-lbl">SLA At Risk / Breached</div>
            <div class="tkq-stat-val" style="color:${atRiskCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${atRiskCount}</div>
            <div class="tkq-stat-sub">Live Salesforce Entitlement timers</div>
          </div>
          <div class="tkq-stat" data-stat-preset="mine">
            <div class="tkq-stat-lbl">My Active WIP (${escapeHtml(user.name)})</div>
            <div class="tkq-stat-val" style="color:var(--accent-secondary);">${myCount}</div>
            <div class="tkq-stat-sub">Assigned directly to you</div>
          </div>
          <div class="tkq-stat" data-stat-preset="unassigned">
            <div class="tkq-stat-lbl">Unassigned Intake</div>
            <div class="tkq-stat-val" style="color:${unassignedCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${unassignedCount}</div>
            <div class="tkq-stat-sub">Awaiting Omni-Channel claim</div>
          </div>
        </section>

        <!-- AI QUEUE SWEEP PANEL -->
        ${ui.aiSweepOutput ? `
          <section class="tkq-card">
            <div class="tkq-card-head">
              <span>🤖 AI Queue Intelligence — Duplicate Clusters, SLA Risks &amp; Load Advice (${escapeHtml(ui.aiSweepOutput.engine.toUpperCase())})</span>
              <button type="button" class="tkq-mini-btn" id="tkqCloseSweepBtn">✕ Hide</button>
            </div>
            <div style="padding:18px 20px;">
              <div class="tkq-ai-box">${escapeHtml(ui.aiSweepOutput.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- CONTROLS & FILTERS -->
        <section class="tkq-controls-card">
          <div class="tkq-pills-row">
            <div class="tkq-pills">
              <button type="button" class="tkq-pill ${ui.preset === 'open' ? 'active' : ''}" data-preset="open">All Open (${openCases.length})</button>
              <button type="button" class="tkq-pill ${ui.preset === 'mine' ? 'active' : ''}" data-preset="mine">My Cases (${myCount})</button>
              <button type="button" class="tkq-pill ${ui.preset === 'unassigned' ? 'active' : ''}" data-preset="unassigned">Unassigned (${unassignedCount})</button>
              <button type="button" class="tkq-pill ${ui.preset === 'urgent' ? 'active' : ''}" data-preset="urgent">🔥 P0 / P1 (${urgentCount})</button>
              <button type="button" class="tkq-pill ${ui.preset === 'l3' ? 'active' : ''}" data-preset="l3">L3 Escalated</button>
              <button type="button" class="tkq-pill ${ui.preset === 'parents' ? 'active' : ''}" data-preset="parents">🔗 Master Incidents</button>
              <button type="button" class="tkq-pill ${ui.preset === 'closed' ? 'active' : ''}" data-preset="closed">Resolved / Closed</button>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="tkq-pill ${ui.view === 'table' ? 'active' : ''}" data-view="table">☰ List Table</button>
              <button type="button" class="tkq-pill ${ui.view === 'kanban' ? 'active' : ''}" data-view="kanban">▦ Kanban Board</button>
            </div>
          </div>

          <div class="tkq-filter-row">
            <input type="search" id="tkqSearchInput" class="tkq-input" style="flex:1;min-width:230px;" value="${escapeHtml(ui.search)}" placeholder="Search Case #, Account, Subject, Jira Key, Datadog Trace ID, or tags..." />
            <select id="tkqQueueSel" class="tkq-select">
              <option value="all">All Queues</option>
              ${QUEUES.map((qName) => `<option value="${escapeHtml(qName)}" ${ui.queueFilter === qName ? 'selected' : ''}>${escapeHtml(qName)}</option>`).join('')}
            </select>
            <select id="tkqPrioSel" class="tkq-select">
              <option value="all">All Priorities</option>
              ${PRIORITIES.map((p) => `<option value="${p}" ${ui.priorityFilter === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
            <select id="tkqOwnerSel" class="tkq-select">
              <option value="all">All Owners</option>
              ${[...team, 'Unassigned'].map((o) => `<option value="${escapeHtml(o)}" ${ui.ownerFilter === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
            </select>
            <button type="button" class="tkq-mini-btn" id="tkqResetDemoBtn" title="Restore sample Salesforce & ITIL cases" ${canBulk ? '' : 'disabled'}>↺ Reset Demo Data</button>
          </div>
        </section>

        <!-- BULK ACTIONS BAR (WHEN ROWS SELECTED) -->
        ${ui.selectedIds.size > 0 ? `
          <section class="tkq-bulk-bar">
            <div style="font-weight:700;font-size:13.5px;">
              ☑ ${ui.selectedIds.size} Salesforce Case(s) Selected
              ${!isLead ? '<span class="tkq-badge tkq-p1" style="margin-left:6px;">Team Lead Required</span>' : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
              <select id="tkqBulkOwnerSel" class="tkq-select" style="padding:6px 10px;font-size:12.5px;" ${canBulk ? '' : 'disabled'}>
                <option value="">Assign Owner...</option>
                ${[...team, 'Unassigned'].map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join('')}
              </select>
              <select id="tkqBulkStatusSel" class="tkq-select" style="padding:6px 10px;font-size:12.5px;" ${canBulk ? '' : 'disabled'}>
                <option value="">Set Status...</option>
                ${STATUSES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
              </select>
              <select id="tkqBulkParentSel" class="tkq-select" style="padding:6px 10px;font-size:12.5px;" ${canBulk ? '' : 'disabled'}>
                <option value="">Link to Master Incident...</option>
                ${cases.filter((c) => c.priority === 'P0' || c.itilType === 'Major Incident').map((p) => `<option value="${escapeHtml(p.id)}">#${escapeHtml(p.caseNumber)} — ${escapeHtml(p.subject.slice(0, 32))}</option>`).join('')}
              </select>
              <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12.5px;" id="tkqBulkApplyBtn" ${canBulk ? '' : 'disabled'}>Apply Bulk Action</button>
              <button type="button" class="tkq-mini-btn" id="tkqBulkClearBtn">Clear</button>
            </div>
          </section>
        ` : ''}

        <!-- MAIN WORKSPACE: TABLE OR KANBAN -->
        ${ui.view === 'table' ? renderTableView(filtered, user, isReadOnly) : renderKanbanView(filtered)}
      </div>

      ${activeCase ? renderCaseDrawer(activeCase, team, user, isReadOnly) : ''}
      ${ui.modal === 'new' ? renderNewCaseModal(team) : ''}
      ${ui.modal === 'csv' ? renderCsvImportModal() : ''}
    `;

    wireEvents(ctx, filtered, user);
  }

  function renderTableView(list, user, isReadOnly = false) {
    const allChecked = list.length > 0 && list.every((c) => ui.selectedIds.has(c.id));
    return `
      <section class="tkq-card">
        <div class="tkq-card-head">
          <span>Salesforce Service Cloud Case List (${list.length} matching)</span>
          <span style="font-size:12px;color:var(--text-muted);">Click any row to inspect, AI-triage, or open in Part 08 Console</span>
        </div>
        <div style="overflow-x:auto;">
          <table class="tkq-table">
            <thead>
              <tr>
                <th style="width:36px;"><input type="checkbox" id="tkqSelectAllChk" ${allChecked ? 'checked' : ''} /></th>
                <th>Case # &amp; Type</th>
                <th>Priority</th>
                <th>Subject &amp; Account</th>
                <th>Status &amp; Queue</th>
                <th>Owner</th>
                <th>SLA Countdown</th>
                <th>Integrations</th>
                <th style="text-align:right;">Quick</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((c) => {
                const sla = formatSlaRemaining(c);
                const childCount = OpsTickets.getChildren(c.id).length;
                const isSelected = ui.selectedIds.has(c.id);
                const isActive = ui.activeCaseId === c.id;
                return `
                  <tr class="${isActive ? 'active-row' : ''}" data-open-case="${escapeHtml(c.id)}">
                    <td onclick="event.stopPropagation();">
                      <input type="checkbox" data-sel-case="${escapeHtml(c.id)}" ${isSelected ? 'checked' : ''} />
                    </td>
                    <td style="white-space:nowrap;">
                      <strong>#${escapeHtml(c.caseNumber)}</strong><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(c.itilType)}</span>
                      ${childCount ? `<br/><span class="tkq-badge tkq-ai">🔗 ${childCount} linked</span>` : ''}
                      ${c.parentCaseId ? `<br/><span style="font-size:10.5px;color:var(--accent-secondary);">↳ Child of #${escapeHtml(c.parentCaseId.replace('SF-', ''))}</span>` : ''}
                    </td>
                    <td><span class="tkq-badge tkq-${c.priority.toLowerCase()}">${c.priority}</span></td>
                    <td style="max-width:340px;">
                      <div style="font-weight:700;line-height:1.35;">${escapeHtml(c.subject)}</div>
                      <div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">
                        🏢 ${escapeHtml(c.accountName)} &bull; <span style="color:var(--text-muted);">${escapeHtml(c.entitlement)}</span>
                      </div>
                    </td>
                    <td>
                      <span class="tkq-badge ${c.status === 'Escalated to L3' ? 'tkq-p1' : c.status === 'Resolved' || c.status === 'Closed' ? 'tkq-ok' : 'tkq-sf'}">${escapeHtml(c.status)}</span>
                      <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">${escapeHtml(c.queue)}</div>
                    </td>
                    <td>
                      <strong>${escapeHtml(c.owner)}</strong>
                      ${c.owner === 'Unassigned' ? `<br/><button type="button" class="tkq-mini-btn" style="margin-top:4px;" data-claim-id="${escapeHtml(c.id)}" ${isReadOnly ? 'disabled' : ''}>Claim</button>` : ''}
                    </td>
                    <td style="white-space:nowrap;">
                      <span class="tkq-badge ${sla.cls}" data-sla-id="${escapeHtml(c.id)}">${escapeHtml(sla.text)}</span>
                    </td>
                    <td style="white-space:nowrap;">
                      ${c.datadogTraceId ? `<div><code style="font-size:10.5px;">🐶 ${escapeHtml(c.datadogTraceId)}</code></div>` : ''}
                      ${c.jiraKey ? `<div style="margin-top:3px;"><code style="font-size:10.5px;">🔷 ${escapeHtml(c.jiraKey)}</code></div>` : ''}
                      ${!c.datadogTraceId && !c.jiraKey ? '<span style="color:var(--text-muted);font-size:11.5px;">—</span>' : ''}
                    </td>
                    <td style="text-align:right;white-space:nowrap;" onclick="event.stopPropagation();">
                      <button type="button" class="tkq-mini-btn" data-quick-triage="${escapeHtml(c.id)}" title="Run AI Triage" ${isReadOnly ? 'disabled' : ''}>🤖</button>
                      <button type="button" class="tkq-mini-btn" data-open-case-btn="${escapeHtml(c.id)}">Inspect</button>
                    </td>
                  </tr>
                `;
              }).join('') || `<tr><td colspan="9" style="text-align:center;padding:30px;color:var(--text-muted);">No Salesforce/ITIL cases match the active filters.</td></tr>`}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderKanbanView(list) {
    const cols = ['New', 'Working', 'Waiting on Customer', 'Escalated to L3', 'Resolved'];
    return `
      <div class="tkq-kanban">
        ${cols.map((colStatus) => {
          const items = list.filter((c) => c.status === colStatus);
          return `
            <div class="tkq-col">
              <div class="tkq-col-head">
                <span>${escapeHtml(colStatus)}</span>
                <span class="tkq-badge tkq-sf">${items.length}</span>
              </div>
              <div class="tkq-col-body">
                ${items.map((c) => {
                  const sla = formatSlaRemaining(c);
                  return `
                    <article class="tkq-kcard prio-${c.priority}" data-open-case="${escapeHtml(c.id)}">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <code style="font-size:11px;">#${escapeHtml(c.caseNumber)}</code>
                        <span class="tkq-badge tkq-${c.priority.toLowerCase()}">${c.priority}</span>
                      </div>
                      <div style="font-weight:700;font-size:13px;line-height:1.4;">${escapeHtml(c.subject)}</div>
                      <div style="font-size:11.5px;color:var(--text-secondary);">🏢 ${escapeHtml(c.accountName)}</div>
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;font-size:11.5px;">
                        <span style="color:var(--text-muted);">👤 ${escapeHtml(c.owner)}</span>
                        <span class="tkq-badge ${sla.cls}">${escapeHtml(sla.text)}</span>
                      </div>
                    </article>
                  `;
                }).join('') || `<div style="text-align:center;padding:24px 8px;color:var(--text-muted);font-size:12px;">No cases in ${escapeHtml(colStatus)}</div>`}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderCaseDrawer(c, team, user, isReadOnly = false) {
    const sla = formatSlaRemaining(c);
    const children = OpsTickets.getChildren(c.id);
    const collisionWarning = c.owner !== 'Unassigned' && c.owner.toLowerCase() !== user.name.toLowerCase();

    return `
      <div class="tkq-drawer-backdrop" id="tkqDrawerBackdrop">
        <aside class="tkq-drawer" role="dialog" aria-modal="true">
          <div class="tkq-drawer-head">
            <div>
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="tkq-badge tkq-${c.priority.toLowerCase()}">${c.priority}</span>
                <span class="tkq-badge tkq-sf">Case #${escapeHtml(c.caseNumber)}</span>
                <span class="tkq-badge ${sla.cls}">${escapeHtml(sla.text)}</span>
              </div>
              <h3 style="margin:0;font-size:16.5px;line-height:1.35;">${escapeHtml(c.subject)}</h3>
            </div>
            <button type="button" class="icon-btn" id="tkqCloseDrawerBtn">✕</button>
          </div>

          <div class="tkq-drawer-body">
            ${collisionWarning ? `
              <div style="padding:10px 13px;border-radius:10px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.35);font-size:12.5px;color:var(--status-warn);">
                👁️ <strong>Collision Notice:</strong> Owned by <strong>${escapeHtml(c.owner)}</strong>. Coordinate in Chatter before sending a customer reply.
              </div>
            ` : ''}

            <div class="tkq-meta-grid">
              <div class="tkq-meta-box"><small>Account &amp; Entitlement</small><strong>${escapeHtml(c.accountName)}</strong><br/><span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(c.entitlement)}</span></div>
              <div class="tkq-meta-box"><small>Contact &amp; Origin</small><strong>${escapeHtml(c.contactName)}</strong><br/><span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(c.origin)}</span></div>
              <div class="tkq-meta-box">
                <small>Case Status</small>
                <select id="tkqDrawerStatus" class="tkq-select" style="width:100%;padding:6px 8px;font-size:12.5px;" ${isReadOnly ? 'disabled' : ''}>
                  ${STATUSES.map((s) => `<option value="${escapeHtml(s)}" ${c.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
                </select>
              </div>
              <div class="tkq-meta-box">
                <small>Assigned Owner</small>
                <select id="tkqDrawerOwner" class="tkq-select" style="width:100%;padding:6px 8px;font-size:12.5px;" ${isReadOnly ? 'disabled' : ''}>
                  ${[...team, 'Unassigned'].map((o) => `<option value="${escapeHtml(o)}" ${c.owner === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="tkq-meta-box">
              <small>Case Description &amp; Technical Signals</small>
              <div style="font-size:13px;color:var(--text-primary);white-space:pre-wrap;line-height:1.55;">${escapeHtml(c.description || 'No description provided.')}</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;">
                ${c.datadogTraceId ? `<span class="tkq-badge tkq-ai">🐶 Datadog: ${escapeHtml(c.datadogTraceId)}</span>` : ''}
                ${c.jiraKey ? `<span class="tkq-badge tkq-sf">🔷 Jira: ${escapeHtml(c.jiraKey)}</span>` : ''}
                ${c.cmdbCi ? `<span class="tkq-badge tkq-p3">🗺️ CI: ${escapeHtml(c.cmdbCi)}</span>` : ''}
              </div>
            </div>

            ${children.length ? `
              <div class="tkq-meta-box">
                <small>Linked Child Cases (${children.length})</small>
                ${children.map((ch) => `<div style="font-size:12.5px;margin-top:4px;">↳ <strong>#${escapeHtml(ch.caseNumber)}</strong> — ${escapeHtml(ch.accountName)} (${escapeHtml(ch.owner)})</div>`).join('')}
              </div>
            ` : ''}

            <!-- AI Triage Panel -->
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:13.5px;">🤖 AI Triage &amp; Action Plan</strong>
              <button type="button" class="btn-primary" style="padding:7px 12px;font-size:12px;" id="tkqDrawerAiBtn" ${(ui.drawerAiBusy || isReadOnly) ? 'disabled' : ''}>
                ${ui.drawerAiBusy ? '⏳ Running AI...' : '✨ Run AI Triage'}
              </button>
            </div>
            ${c.aiTriage ? `<div class="tkq-ai-box">${escapeHtml(c.aiTriage)}</div>` : `<div style="font-size:12.5px;color:var(--text-muted);">Click <strong>Run AI Triage</strong> to classify urgency, check churn risk, and generate an ITIL troubleshooting checklist.</div>`}

            <!-- Quick Internal Chatter Note -->
            <div>
              <strong style="font-size:13px;display:block;margin-bottom:6px;">💬 Quick Salesforce Chatter Note</strong>
              <div style="display:flex;gap:8px;">
                <input type="text" id="tkqQuickNoteInp" class="tkq-input" style="flex:1;" placeholder="Add internal handoff note or Datadog finding..." ${isReadOnly ? 'readonly' : ''} />
                <button type="button" class="btn-secondary" id="tkqAddNoteBtn" ${isReadOnly ? 'disabled' : ''}>Post</button>
              </div>
              <div style="margin-top:10px;display:flex;flex-direction:column;gap:7px;">
                ${(c.feed || []).slice(0, 5).map((f) => `
                  <div style="padding:9px 11px;border-radius:9px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;">
                    <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:3px;">
                      <strong>${f.type === 'public' ? '📧 Public Reply' : '🔒 Internal Chatter'} • ${escapeHtml(f.author)}</strong>
                      <span>${new Date(f.ts).toLocaleTimeString()}</span>
                    </div>
                    <div>${escapeHtml(f.body)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="tkq-drawer-foot">
            <button type="button" class="btn-secondary" id="tkqOpenStudioBtn">🔎 Open Full Console (Part 08)</button>
            <button type="button" class="btn-primary" id="tkqSaveDrawerBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Changes</button>
          </div>
        </aside>
      </div>
    `;
  }

  function renderNewCaseModal(team) {
    const d = ui.newDraft || {
      subject: '', accountName: '', contactName: '', contactEmail: '', priority: 'P2',
      queue: 'L2 Product Support', origin: 'Salesforce Email-to-Case', owner: window.OpsModules?.getUser()?.name || 'Unassigned',
      itilType: 'Incident', datadogTraceId: '', jiraKey: '', description: ''
    };
    return `
      <div class="modal-backdrop" id="tkqModalBackdrop">
        <div class="tkq-modal-box">
          <div class="tkq-card-head">
            <span>+ Create New Salesforce / ITIL Case</span>
            <button type="button" class="icon-btn" id="tkqCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div class="tkq-field">
              <label>Case Subject *</label>
              <input type="text" id="tkqNewSubj" class="tkq-input" value="${escapeHtml(d.subject)}" placeholder="e.g. Production Webhook 502 Errors on Checkout API" />
            </div>
            <div class="tkq-form-grid">
              <div class="tkq-field"><label>Salesforce Account Name</label><input type="text" id="tkqNewAcc" class="tkq-input" value="${escapeHtml(d.accountName)}" placeholder="e.g. Acme FinTech Corp" /></div>
              <div class="tkq-field"><label>Contact Name</label><input type="text" id="tkqNewCon" class="tkq-input" value="${escapeHtml(d.contactName)}" placeholder="e.g. Priya Nair" /></div>
              <div class="tkq-field">
                <label>Priority</label>
                <select id="tkqNewPrio" class="tkq-select">
                  ${PRIORITIES.map((p) => `<option value="${p}" ${d.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
                </select>
              </div>
              <div class="tkq-field">
                <label>ITIL Record Type</label>
                <select id="tkqNewType" class="tkq-select">
                  <option value="Incident" ${d.itilType === 'Incident' ? 'selected' : ''}>Incident</option>
                  <option value="Major Incident" ${d.itilType === 'Major Incident' ? 'selected' : ''}>Major Incident (Master)</option>
                  <option value="Service Request" ${d.itilType === 'Service Request' ? 'selected' : ''}>Service Request</option>
                  <option value="Problem" ${d.itilType === 'Problem' ? 'selected' : ''}>Problem</option>
                </select>
              </div>
              <div class="tkq-field">
                <label>Support Queue</label>
                <select id="tkqNewQueue" class="tkq-select">
                  ${QUEUES.map((qn) => `<option value="${escapeHtml(qn)}" ${d.queue === qn ? 'selected' : ''}>${escapeHtml(qn)}</option>`).join('')}
                </select>
              </div>
              <div class="tkq-field">
                <label>Assign Owner</label>
                <select id="tkqNewOwner" class="tkq-select">
                  ${['Unassigned', ...team].map((o) => `<option value="${escapeHtml(o)}" ${d.owner === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
                </select>
              </div>
              <div class="tkq-field"><label>Datadog Trace ID (Optional)</label><input type="text" id="tkqNewTrace" class="tkq-input" value="${escapeHtml(d.datadogTraceId)}" placeholder="dd-trace-..." /></div>
              <div class="tkq-field"><label>Jira Engineering Key (Optional)</label><input type="text" id="tkqNewJira" class="tkq-input" value="${escapeHtml(d.jiraKey)}" placeholder="ENG-4501" /></div>
            </div>
            <div class="tkq-field">
              <label>Description / Customer Report</label>
              <textarea id="tkqNewDesc" class="tkq-textarea" placeholder="Paste customer symptoms, error codes, or steps to reproduce...">${escapeHtml(d.description)}</textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn-secondary" id="tkqAutoClassifyBtn">✨ AI Auto-Suggest Priority</button>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn-secondary" id="tkqCancelModalBtn">Cancel</button>
              <button type="button" class="btn-primary" id="tkqCreateSubmitBtn">Create Salesforce Case</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCsvImportModal() {
    const sampleCsv = `Case Number,Subject,Account Name,Contact Name,Priority,Status,Case Owner,Case Origin,Description
00492101,"API 429 Rate Limit Burst During Batch Sync","FinEdge Labs","Ananya Rao","High","New","Unassigned","Salesforce Email-to-Case","Customer batch job hitting 429 on /v2/orders"
00492102,"SSO Metadata Certificate Renewal Request","MedCore Global","Samir Patel","Medium","Working","Bhavana","Web Portal","Needs new X.509 cert uploaded before Friday"`;

    return `
      <div class="modal-backdrop" id="tkqModalBackdrop">
        <div class="tkq-modal-box">
          <div class="tkq-card-head">
            <span>⬆ Import Salesforce Service Cloud Cases (.CSV)</span>
            <button type="button" class="icon-btn" id="tkqCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;">
            <p style="margin:0;font-size:13px;color:var(--text-secondary);">
              Upload a CSV exported from <strong>Salesforce Reports</strong> or paste CSV rows below. Automatically maps <code>Case Number</code>, <code>Subject</code>, <code>Account Name</code>, <code>Priority</code>, <code>Status</code>, <code>Case Owner</code>, and <code>Case Origin</code>.
            </p>
            <div style="display:flex;gap:8px;align-items:center;">
              <input type="file" id="tkqCsvFileInp" accept=".csv,text/csv" class="tkq-input" style="flex:1;" />
              <button type="button" class="tkq-mini-btn" id="tkqLoadSampleCsvBtn">Load Sample CSV</button>
            </div>
            <textarea id="tkqCsvTextarea" class="tkq-textarea" style="min-height:165px;font-family:var(--font-mono);font-size:12px;" placeholder="Paste Salesforce CSV text here...">${escapeHtml(sampleCsv)}</textarea>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="tkqCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="tkqRunCsvImportBtn">Import Cases into Queue</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, filtered, user) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Presence & Header Buttons
    q('tkqPresenceSel')?.addEventListener('change', (e) => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Change Omni-Channel Presence')) { renderUI(ctx); return; }
      ui.presence = e.target.value;
      window.OpsBus?.emit('agent:presence_changed', { user: user.name, status: ui.presence });
      ctx.toast(`Omni-Channel presence set to: ${ui.presence}`);
      renderUI(ctx);
    });

    q('tkqNewCaseBtn')?.addEventListener('click', () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Create Support Case')) return;
      ui.newDraft = null;
      ui.modal = 'new';
      renderUI(ctx);
    });

    q('tkqImportCsvBtn')?.addEventListener('click', () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Import Salesforce CSV')) return;
      ui.modal = 'csv';
      renderUI(ctx);
    });

    q('tkqExportCsvBtn')?.addEventListener('click', () => {
      exportCasesCsv(filtered);
      ctx.toast(`Exported ${filtered.length} Salesforce Case(s) to CSV.`);
    });

    q('tkqAiSweepBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const openSnapshot = cases
          .filter((c) => c.status !== 'Resolved' && c.status !== 'Closed')
          .map((c) => `#${c.caseNumber} [${c.priority}|${c.status}|Owner:${c.owner}|SLA:${formatSlaRemaining(c).text}] ${c.accountName}: ${c.subject} (Trace:${c.datadogTraceId || 'none'})`)
          .join('\n');
        ui.aiSweepOutput = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Analyze this live Salesforce Service Cloud & ITIL queue for Dayanidhi (Team Lead), Misba, and Bhavana. Identify: (1) Duplicate/correlated outage clusters, (2) Immediate SLA breach rescues needed in the next 30 mins, and (3) Workload rebalancing suggestions for Unassigned cases:\n\n${openSnapshot}`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });
    q('tkqCloseSweepBtn')?.addEventListener('click', () => { ui.aiSweepOutput = null; renderUI(ctx); });

    // KPI & Filter Pills
    activeContainer.querySelectorAll('[data-stat-preset], [data-preset]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.preset = el.dataset.statPreset || el.dataset.preset;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.view = btn.dataset.view;
        renderUI(ctx);
      });
    });

    q('tkqSearchInput')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const next = activeContainer?.querySelector('#tkqSearchInput');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    });
    q('tkqQueueSel')?.addEventListener('change', (e) => { ui.queueFilter = e.target.value; renderUI(ctx); });
    q('tkqPrioSel')?.addEventListener('change', (e) => { ui.priorityFilter = e.target.value; renderUI(ctx); });
    q('tkqOwnerSel')?.addEventListener('change', (e) => { ui.ownerFilter = e.target.value; renderUI(ctx); });

    q('tkqResetDemoBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Reset Demo Ticket Queue')) return;
      if (!confirm('Reset the ticket queue to the 8 seeded Salesforce/ITIL demo cases?')) return;
      await OpsTickets.restoreDemo();
      ui.selectedIds.clear();
      ui.activeCaseId = null;
      ctx.toast('Restored 8 demo Salesforce & ITIL cases.');
      renderUI(ctx);
    });

    // Selection & Bulk Actions
    q('tkqSelectAllChk')?.addEventListener('change', (e) => {
      if (e.target.checked) filtered.forEach((c) => ui.selectedIds.add(c.id));
      else filtered.forEach((c) => ui.selectedIds.delete(c.id));
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-sel-case]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const id = chk.dataset.selCase;
        if (chk.checked) ui.selectedIds.add(id);
        else ui.selectedIds.delete(id);
        renderUI(ctx);
      });
    });

    q('tkqBulkClearBtn')?.addEventListener('click', () => { ui.selectedIds.clear(); renderUI(ctx); });
    q('tkqBulkApplyBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Bulk Update Queue Cases')) return;
      const patch = {};
      const o = q('tkqBulkOwnerSel')?.value;
      const s = q('tkqBulkStatusSel')?.value;
      const p = q('tkqBulkParentSel')?.value;
      if (o) patch.owner = o;
      if (s) patch.status = s;
      if (p) patch.parentCaseId = p;
      if (!Object.keys(patch).length) { ctx.toast('Select at least one bulk field to apply.'); return; }

      const n = await OpsTickets.bulkUpdate([...ui.selectedIds], patch, 'Team Lead Bulk Queue Action');
      ui.selectedIds.clear();
      ctx.toast(`Bulk updated ${n} Salesforce case(s).`);
      renderUI(ctx);
    });

    // Row & Card Actions
    activeContainer.querySelectorAll('[data-open-case], [data-open-case-btn]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.activeCaseId = el.dataset.openCase || el.dataset.openCaseBtn;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-claim-id]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Claim Support Case')) return;
        const id = btn.dataset.claimId;
        await OpsTickets.update(id, { owner: user.name, status: 'Working' });
        ctx.toast(`Case claimed by ${user.name} and moved to Working.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-quick-triage]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.quickTriage;
        ui.activeCaseId = id;
        await runDrawerAiTriage(ctx, id);
      });
    });

    // Drawer Actions
    q('tkqCloseDrawerBtn')?.addEventListener('click', () => { ui.activeCaseId = null; renderUI(ctx); });
    q('tkqDrawerBackdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'tkqDrawerBackdrop') { ui.activeCaseId = null; renderUI(ctx); }
    });

    q('tkqSaveDrawerBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Update Support Case')) return;
      const status = q('tkqDrawerStatus')?.value;
      const owner = q('tkqDrawerOwner')?.value;
      await OpsTickets.update(ui.activeCaseId, { status, owner });
      ctx.toast('Saved Salesforce Case changes.');
      renderUI(ctx);
    });

    q('tkqAddNoteBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Post Chatter Note')) return;
      const txt = q('tkqQuickNoteInp')?.value || '';
      if (!txt.trim()) return;
      await OpsTickets.addFeedEntry(ui.activeCaseId, { type: 'chatter', body: txt });
      ctx.toast('Posted internal Chatter note.');
      renderUI(ctx);
    });

    q('tkqDrawerAiBtn')?.addEventListener('click', () => runDrawerAiTriage(ctx, ui.activeCaseId));
    q('tkqOpenStudioBtn')?.addEventListener('click', () => {
      window.OpsBus?.emit('ticket:select_for_studio', { id: ui.activeCaseId });
      localStorage.setItem('ops360_active_case_id', ui.activeCaseId || '');
      window.OpsModules?.open('itil-ticket-studio');
    });

    // Modals
    const closeModal = () => { ui.modal = null; renderUI(ctx); };
    q('tkqCloseModalBtn')?.addEventListener('click', closeModal);
    q('tkqCancelModalBtn')?.addEventListener('click', closeModal);
    q('tkqModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'tkqModalBackdrop') closeModal(); });

    q('tkqAutoClassifyBtn')?.addEventListener('click', async () => {
      const text = `${q('tkqNewSubj')?.value || ''} ${q('tkqNewDesc')?.value || ''}`.trim();
      if (!text) { ctx.toast('Enter a Subject or Description first.'); return; }
      const lower = text.toLowerCase();
      const prio = /(outage|down|504|502|503|payment|p0|sev0)/i.test(lower) ? 'P0'
        : /(500|timeout|sso|saml|401|webhook|urgent|p1)/i.test(lower) ? 'P1'
          : /(how to|question|typo|p3)/i.test(lower) ? 'P3' : 'P2';
      const queue = /(webhook|api|50[0-4]|rate limit|429)/i.test(lower) ? 'API & Integrations'
        : /(invoice|billing|stripe|refund)/i.test(lower) ? 'Billing & Entitlements'
          : prio === 'P0' ? 'Major Incident War Room' : 'L2 Product Support';
      if (q('tkqNewPrio')) q('tkqNewPrio').value = prio;
      if (q('tkqNewQueue')) q('tkqNewQueue').value = queue;
      ctx.toast(`AI Suggested: ${prio} → ${queue}`);
    });

    q('tkqCreateSubmitBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Create Support Case')) return;
      const subject = (q('tkqNewSubj')?.value || '').trim();
      if (!subject) { ctx.toast('Case Subject is required.'); return; }
      const created = await OpsTickets.create({
        subject,
        accountName: q('tkqNewAcc')?.value,
        contactName: q('tkqNewCon')?.value,
        priority: q('tkqNewPrio')?.value,
        itilType: q('tkqNewType')?.value,
        queue: q('tkqNewQueue')?.value,
        owner: q('tkqNewOwner')?.value,
        datadogTraceId: q('tkqNewTrace')?.value,
        jiraKey: q('tkqNewJira')?.value,
        description: q('tkqNewDesc')?.value
      });
      ui.modal = null;
      ui.activeCaseId = created.id;
      ctx.toast(`Created Salesforce Case #${created.caseNumber}.`);
      renderUI(ctx);
    });

    q('tkqCsvFileInp')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const txt = await f.text();
      const ta = q('tkqCsvTextarea');
      if (ta) ta.value = txt;
    });

    q('tkqLoadSampleCsvBtn')?.addEventListener('click', () => renderUI(ctx));
    q('tkqRunCsvImportBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Import Salesforce CSV')) return;
      const raw = q('tkqCsvTextarea')?.value || '';
      try {
        const count = await importSalesforceCsv(raw);
        ui.modal = null;
        ctx.toast(`Imported ${count} Salesforce Case(s) into live queue.`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Import failed: ${err.message}`, 4000);
      }
    });
  }

  async function runDrawerAiTriage(ctx, id) {
    if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Run Case AI Triage')) return;
    if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
    const c = OpsTickets.getById(id);
    if (!c) return;
    ui.drawerAiBusy = true;
    renderUI(ctx);
    try {
      const res = await window.OpsAI.triageTicket(
        `Salesforce Case #${c.caseNumber} (${c.accountName} | ${c.entitlement} | Current: ${c.priority} / ${c.status})\nSubject: ${c.subject}\nDescription: ${c.description}\nDatadog Trace: ${c.datadogTraceId || 'None'} | Jira: ${c.jiraKey || 'None'}`
      );
      await OpsTickets.update(c.id, { aiTriage: res.text });
      ctx.toast(`AI Triage saved (${res.engine.toUpperCase()} • ${res.latencyMs}ms).`);
    } finally {
      ui.drawerAiBusy = false;
      renderUI(ctx);
    }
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
      // Live SLA countdown refresh every 30s without disrupting typing
      slaTicker = setInterval(() => {
        if (!activeContainer) return;
        activeContainer.querySelectorAll('[data-sla-id]').forEach((el) => {
          const c = OpsTickets.getById(el.dataset.slaId);
          if (!c) return;
          const sla = formatSlaRemaining(c);
          el.textContent = sla.text;
          el.className = `tkq-badge ${sla.cls}`;
        });
      }, 30000);
    },
    unmount() {
      if (slaTicker) { clearInterval(slaTicker); slaTicker = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();