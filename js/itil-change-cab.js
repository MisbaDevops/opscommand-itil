/* ==========================================================================
   PART 26: OpsCommand 360 — Change Enablement & AI CAB (Hub 4)
   File: js/itil-change-cab.js
   Exposes: window.OpsChanges (RFC Ledger, Risk Scoring, CAB Voting & Bridge)
   Registers: OpsModules.register('itil-change-cab', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '26')?.id) ||
    'itil-change-cab';
  const VAULT_NS = 'itil_change_cab';

  const CHANGE_TYPES = ['Standard', 'Normal', 'Emergency'];
  const CHANGE_STAGES = [
    'Draft',
    'CAB Review',
    'Approved',
    'Scheduled',
    'Implementing',
    'Completed',
    'Rejected',
    'Rolled Back'
  ];

  const TIER0_SERVICES = [
    'svc-webhook-dispatcher',
    'svc-sso-gateway',
    'svc-api-edge',
    'svc-postgres-primary'
  ];

  const STANDARD_TEMPLATES = [
    {
      code: 'STD-01',
      title: 'Rotate X.509 SSL/TLS Certificate (Zero-Downtime Overlap)',
      service: 'svc-sso-gateway',
      env: 'prod-global',
      durationMin: 20,
      blastRadius: 'Single Tenant / Endpoint',
      implPlan: '1. Upload dual-chained PEM bundle to ACM/Edge secret.\n2. Verify TLS 1.3 handshake via Part 19 Synthetics.\n3. Remove expiring cert after 15m soak.',
      backoutPlan: 'Revert secret pointer to previous cert ARN via Terraform state rollback (<2 min).'
    },
    {
      code: 'STD-02',
      title: 'Expand Kubernetes HPA maxReplicas Ceiling & Memory Limit',
      service: 'svc-webhook-dispatcher',
      env: 'prod-ap-south-1',
      durationMin: 15,
      blastRadius: 'Regional Cluster',
      implPlan: '1. Apply kubectl patch increasing HPA maxReplicas and container memory limits.\n2. Confirm new pods reach Ready state in Part 22 K8s Watch.\n3. Validate p99 latency drop in Part 16.',
      backoutPlan: 'Re-apply prior HPA manifest from GitOps commit via argocd app sync.'
    },
    {
      code: 'STD-03',
      title: 'Provision Temporary Enterprise API Rate-Limit Quota Bump',
      service: 'svc-api-edge',
      env: 'prod-multi-region',
      durationMin: 10,
      blastRadius: 'Single Tenant Quota',
      implPlan: '1. Confirm Part 12 Service Catalog approval (CAT-02).\n2. Update tenant RPM quota key in Redis sliding-window store.\n3. Verify 429 drops to 0% in Part 17 logs.',
      backoutPlan: 'Reset Redis tenant RPM key back to default tier ceiling (120 RPM).'
    },
    {
      code: 'STD-04',
      title: 'Route Heavy Analytical SELECT Queries to RDS Read Replica',
      service: 'svc-postgres-primary',
      env: 'prod-ap-south-1',
      durationMin: 25,
      blastRadius: 'Reporting / Export Workers',
      implPlan: '1. Point reporting datasource pool URI to rds-pg-replica-01.\n2. Confirm replication lag stays <50ms.\n3. Verify primary active connections drop below 70%.',
      backoutPlan: 'Flip datasource environment toggle back to primary endpoint and restart worker pods.'
    }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED RFCs (DATED DEC 10–15, 2026 — READY FOR PART 27 CHANGE CALENDAR)
     ------------------------------------------------------------------------ */
  function buildSeedChanges() {
    return [
      {
        id: 'CHG-3001',
        title: '[EMERGENCY] Restore HikariCP maxPoolSize=250 on svc-webhook-dispatcher (v4.12.4-hotfix)',
        type: 'Emergency',
        status: 'CAB Review',
        priority: 'P0',
        service: 'svc-webhook-dispatcher',
        env: 'prod-ap-south-1',
        owner: 'Dayanidhi',
        requester: 'arjun.k (Platform Eng)',
        problemId: 'PRB-1001',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        jiraKey: 'ENG-4419',
        targetVersion: 'v4.12.4-hotfix',
        windowStart: '2026-12-10T10:00:00+05:30',
        windowEnd: '2026-12-10T10:30:00+05:30',
        isPeakWindow: true,
        isHotfix: true,
        blastRadius: 'Global Payment Webhooks',
        businessJustification: 'Stops active P0 HTTP 504 webhook storm impacting Acme FinTech & Nordic Freight; restores SLO error budget stability.',
        implementationPlan: '1. Deploy v4.12.4-hotfix restoring hikari.maxPoolSize=250 and batchConcurrency=16.\n2. Keep feature flag webhook.hikari_strict_pool_cap at 0%.\n3. Verify p99 latency <450ms and 5xx <0.2% in Part 16 Datadog Signals for 15 minutes.',
        backoutPlan: 'Execute argocd app rollback svc-webhook-dispatcher-prod 4122 --prune to revert to known-good v4.12.2 (<3 min RTO).',
        testEvidence: 'Verified under 1,200 RPS synthetic settlement replay in staging-ap-south-1; HikariCP peaked at 61% active.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'PENDING', note: '' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'APPROVED', note: 'Tested pool ratio; clears P0 504s immediately.' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'APPROVED', note: 'Config-only hotfix; zero auth surface changes.' }
        },
        createdAt: '2026-12-10T07:15:00+05:30',
        updatedAt: '2026-12-10T07:50:00+05:30'
      },
      {
        id: 'CHG-3002',
        title: 'Deploy svc-sso-gateway v3.9.2 Soft-Fallback SAML NameID Parser',
        type: 'Normal',
        status: 'CAB Review',
        priority: 'P1',
        service: 'svc-sso-gateway',
        env: 'prod-global',
        owner: 'Bhavana',
        requester: 'meera.s (IAM Security)',
        problemId: 'PRB-1002',
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        jiraKey: 'ENG-4398',
        targetVersion: 'v3.9.2',
        windowStart: '2026-12-11T02:00:00+05:30',
        windowEnd: '2026-12-11T03:00:00+05:30',
        isPeakWindow: false,
        isHotfix: true,
        blastRadius: 'Okta / SAML Enterprise Tenants',
        businessJustification: 'Permanently resolves Kinetix Health 401 SAML login loop for newly SCIM-provisioned clinical staff.',
        implementationPlan: '1. Canary deploy v3.9.2 to 10% traffic in prod-global.\n2. Confirm SAML_NAMEID_FORMAT_MISMATCH 401s drop to 0% in Part 17 Log Clusterer.\n3. Promote to 100% after 30m soak.',
        backoutPlan: 'Set canary weight to 0% via Argo Rollouts and keep kill-switch saml.enforce_email_nameid_only disabled.',
        testEvidence: 'Validated against Okta SCIM unspecified & emailAddress SAML trace captures from Case #00491825.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'PENDING', note: '' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'APPROVED', note: 'Off-peak window; low saturation impact.' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'PENDING', note: 'Reviewing X509 assertion fallback logging.' }
        },
        createdAt: '2026-12-10T06:40:00+05:30',
        updatedAt: '2026-12-10T07:35:00+05:30'
      },
      {
        id: 'CHG-3003',
        title: 'Refactor svc-sf-sync-bridge ExportWorker to 5k-Row Streaming + 4096Mi RAM',
        type: 'Normal',
        status: 'Approved',
        priority: 'P1',
        service: 'svc-sf-sync-bridge',
        env: 'prod-eu-central-1',
        owner: 'Misba',
        requester: 'vikas.r (Integrations)',
        problemId: 'PRB-1003',
        linkedCaseId: '',
        linkedCaseNumber: '00491764',
        jiraKey: 'ENG-4382',
        targetVersion: 'v2.14.5',
        windowStart: '2026-12-11T22:00:00+05:30',
        windowEnd: '2026-12-11T23:15:00+05:30',
        isPeakWindow: false,
        isHotfix: false,
        blastRadius: 'CSV Report Export Workers',
        businessJustification: 'Eliminates Exit 137 OOMKilled 502 crashes for Nordic Freight and large Enterprise CSV exports (>150k rows).',
        implementationPlan: '1. Bump pod memory limit 2048Mi -> 4096Mi.\n2. Roll out v2.14.5 chunked UTF-8 BOM cursor piped to S3.\n3. Route export SELECT queries to rds-pg-replica-01.',
        backoutPlan: 'Revert deployment image to v2.14.4 and keep flag export.csv_in_memory_buffer disabled.',
        testEvidence: '250k-row Nordic UTF-8 fixture streamed cleanly at 340Mi peak RSS.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'APPROVED', note: 'Clears PRB-1003 & Part 22 OOM risk.' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'APPROVED', note: 'Replica routing verified.' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'APPROVED', note: 'Presigned S3 URLs expire in 15m.' }
        },
        createdAt: '2026-12-09T18:20:00+05:30',
        updatedAt: '2026-12-10T07:10:00+05:30'
      },
      {
        id: 'CHG-3004',
        title: 'Deploy PgBouncer Transaction Pooler in Front of rds-pg-primary-bom',
        type: 'Normal',
        status: 'Scheduled',
        priority: 'P1',
        service: 'svc-postgres-primary',
        env: 'prod-ap-south-1',
        owner: 'Dayanidhi',
        requester: 'db-sre-team',
        problemId: 'PRB-1001',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        jiraKey: 'ENG-4425',
        targetVersion: 'pgbouncer-1.23',
        windowStart: '2026-12-13T01:30:00+05:30',
        windowEnd: '2026-12-13T03:00:00+05:30',
        isPeakWindow: false,
        isHotfix: false,
        blastRadius: 'AP-South Primary Database Connections',
        businessJustification: 'Permanent architectural fix (CAPA-102) capping RDS active connections below 55% even under sudden microservice bursts.',
        implementationPlan: '1. Launch 2x HA PgBouncer pods in prod-ap-south-1a/1b.\n2. Shift non-critical workers first, then webhook dispatcher.\n3. Monitor transaction lock waits in Part 16 & Part 22.',
        backoutPlan: 'Switch Kubernetes ExternalName service back to direct RDS endpoint (<60s DNS TTL).',
        testEvidence: 'Load-tested 500 client connections multiplexed onto 45 Postgres backend connections with 0 errors.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'APPROVED', note: 'Scheduled for Sunday low-traffic maintenance window.' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'APPROVED', note: 'HA pair confirmed across 2 AZs.' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'APPROVED', note: 'SCRAM-SHA-256 + TLS enforced.' }
        },
        createdAt: '2026-12-09T14:00:00+05:30',
        updatedAt: '2026-12-10T06:15:00+05:30'
      },
      {
        id: 'CHG-3005',
        title: 'Rotate X.509 TLS Certificate on sso.medcoreglobal.io (REQ-2042)',
        type: 'Standard',
        status: 'Completed',
        priority: 'P2',
        service: 'svc-sso-gateway',
        env: 'prod-global',
        owner: 'Bhavana',
        requester: 'MedCore Global SecOps',
        problemId: '',
        linkedCaseId: '',
        linkedCaseNumber: '',
        jiraKey: 'OPS-912',
        targetVersion: 'cert-2027-q4',
        windowStart: '2026-12-09T21:00:00+05:30',
        windowEnd: '2026-12-09T21:20:00+05:30',
        isPeakWindow: false,
        isHotfix: false,
        blastRadius: 'Single Tenant SSO Endpoint',
        businessJustification: 'Pre-approved Standard Change (STD-01) preventing certificate expiration flagged in Part 19 SSL Watch.',
        implementationPlan: 'Uploaded DigiCert Global G2 renewal PEM bundle and verified TLS 1.3 chain across all 6 synthetic PoPs.',
        backoutPlan: 'Restore prior secret ARN from AWS Secrets Manager.',
        testEvidence: 'Part 19 SSL Watch confirms 365 days valid; 6/6 PoPs green.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'APPROVED', note: 'Pre-approved Standard Change.' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'APPROVED', note: 'Verified.' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'APPROVED', note: 'Completed cleanly.' }
        },
        createdAt: '2026-12-09T11:00:00+05:30',
        updatedAt: '2026-12-09T21:22:00+05:30'
      },
      {
        id: 'CHG-3006',
        title: 'Feature Release v4.13.0 Custom Webhook Header Rewrite (Non-Critical)',
        type: 'Normal',
        status: 'CAB Review',
        priority: 'P3',
        service: 'svc-webhook-dispatcher',
        env: 'prod-ap-south-1',
        owner: 'Misba',
        requester: 'growth-product-squad',
        problemId: '',
        linkedCaseId: '',
        linkedCaseNumber: '',
        jiraKey: 'ENG-4451',
        targetVersion: 'v4.13.0-rc1',
        windowStart: '2026-12-10T16:00:00+05:30',
        windowEnd: '2026-12-10T17:30:00+05:30',
        isPeakWindow: true,
        isHotfix: false,
        blastRadius: 'Global Payment Webhooks',
        businessJustification: 'Adds optional custom HTTP headers for marketing webhook integrations.',
        implementationPlan: 'Roll out v4.13.0-rc1 across ap-south-1 during afternoon business hours.',
        backoutPlan: 'TBD — requires manual config cleanup.',
        testEvidence: 'Unit tests passed; load testing not yet executed.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'PENDING', note: '' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'REJECTED', note: 'Blocked: svc-webhook-dispatcher is under Part 21 SLO Feature Freeze (18% budget) and lacks backout/load test.' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'PENDING', note: '' }
        },
        createdAt: '2026-12-10T06:10:00+05:30',
        updatedAt: '2026-12-10T07:20:00+05:30'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let changes = buildSeedChanges();
  let pendingDrafts = [];

  const ui = {
    tab: 'workbench', // 'workbench' | 'assessor' | 'bridge' | 'templates'
    search: '',
    statusFilter: 'all',
    typeFilter: 'all',
    selectedId: 'CHG-3001',
    showNewModal: false,
    voteNote: '',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (cab- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('cab-styles')) return;
    const style = document.createElement('style');
    style.id = 'cab-styles';
    style.textContent = `
      .cab-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .cab-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .cab-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .cab-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .cab-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .cab-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .cab-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .cab-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .cab-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .cab-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .cab-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .cab-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .cab-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .cab-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .cab-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .cab-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .cab-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .cab-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .cab-workbench { display: grid; grid-template-columns: 365px minmax(0, 1fr); gap: 18px; align-items: start; }
      .cab-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .cab-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .cab-tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 14px; }

      .cab-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .cab-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .cab-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .cab-item.t-Emergency { border-left-color: var(--status-crit); }
      .cab-item.t-Standard { border-left-color: var(--status-ok); }
      .cab-item.st-Rejected { border-left-color: var(--text-muted); opacity: 0.72; }

      .cab-vote-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(215px, 1fr)); gap: 11px; }
      .cab-vote-seat {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 6px;
      }

      .cab-risk-meter {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
      }
      .cab-factor-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px; }
      .cab-factor-item {
        padding: 9px 11px; border-radius: 10px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); font-size: 12px;
      }

      .cab-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .cab-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .cab-input, .cab-select, .cab-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .cab-textarea { min-height: 86px; resize: vertical; line-height: 1.52; }
      .cab-input:focus, .cab-select:focus, .cab-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .cab-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .cab-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .cab-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .cab-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .cab-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .cab-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .cab-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .cab-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .cab-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .cab-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .cab-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .cab-danger-btn {
        padding: 7px 14px; border-radius: 999px; border: 1px solid rgba(244, 63, 94, 0.65);
        background: linear-gradient(135deg, #e11d48, #f43f5e); color: #ffffff;
        font-size: 12px; font-weight: 700; cursor: pointer;
      }
      .cab-danger-btn:hover:not(:disabled) { filter: brightness(1.08); transform: translateY(-1px); }
      .cab-danger-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .cab-modal-box {
        width: 100%; max-width: 660px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1020px) {
        .cab-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .cab-wrap { gap: 14px; }
        .cab-header { padding: 16px; }
        .cab-header h2 { font-size: 17px; }
        .cab-toolbar { width: 100%; }
        .cab-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .cab-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .cab-stat { padding: 13px 14px; }
        .cab-stat-val { font-size: 20px; }
        .cab-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .cab-tabs::-webkit-scrollbar { display: none; }
        .cab-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .cab-split, .cab-form-grid, .cab-tpl-grid { grid-template-columns: 1fr; }
        .cab-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. DETERMINISTIC RISK SCORER, SLO FREEZE CHECK & PART 24 BRIDGE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function isServiceFrozen(serviceId) {
    const frozen = window.OpsSLO?.getFrozenServices?.();
    if (Array.isArray(frozen)) return frozen.includes(serviceId);
    // Default aligned with Part 21 seeded state when Part 21 hasn't been mounted yet
    return serviceId === 'svc-webhook-dispatcher';
  }

  function evaluateChangeRisk(chg) {
    if (!chg) return { score: 0, tier: 'LOW', factors: [], sloBlocked: false };
    const factors = [];
    let score = chg.type === 'Standard' ? 8 : chg.type === 'Emergency' ? 32 : 20;

    // 1. Service Tier
    const isTier0 = TIER0_SERVICES.includes(chg.service);
    if (isTier0) {
      score += 18;
      factors.push({ label: 'Service Tier', pts: '+18', status: 'warn', detail: `${chg.service} is a Tier-0 Critical service.` });
    } else {
      factors.push({ label: 'Service Tier', pts: '+5', status: 'ok', detail: `${chg.service} is Tier-1 Core.` });
      score += 5;
    }

    // 2. Part 21 SLO Freeze Gate
    const frozen = isServiceFrozen(chg.service);
    const sloBlocked = frozen && !chg.isHotfix && chg.type !== 'Emergency';
    if (sloBlocked) {
      score += 28;
      factors.push({ label: 'Part 21 SLO Gate', pts: '+28', status: 'crit', detail: 'BLOCKER: Service under SLO Feature Freeze (<20% budget).' });
    } else if (frozen && (chg.isHotfix || chg.type === 'Emergency')) {
      score += 8;
      factors.push({ label: 'Part 21 SLO Gate', pts: '+8', status: 'warn', detail: 'SLO Freeze active, but exempt as Reliability Hotfix / ECAB.' });
    } else {
      factors.push({ label: 'Part 21 SLO Gate', pts: '+0', status: 'ok', detail: 'Error budget healthy (Deploy Open / Canary).' });
    }

    // 3. Backout / Rollback Plan Quality
    const backout = String(chg.backoutPlan || '').trim();
    const weakBackout = !backout || backout.length < 28 || /\btbd\b|\bnone\b/i.test(backout);
    if (weakBackout) {
      score += 22;
      factors.push({ label: 'Backout Plan', pts: '+22', status: 'crit', detail: 'Incomplete or TBD rollback plan increases MTTR risk.' });
    } else {
      factors.push({ label: 'Backout Plan', pts: '+0', status: 'ok', detail: 'Verified rollback runbook documented.' });
    }

    // 4. Test Evidence
    const testEv = String(chg.testEvidence || '').trim();
    const weakTest = !testEv || /not yet|none|tbd/i.test(testEv);
    if (weakTest) {
      score += 15;
      factors.push({ label: 'Staging / Load Test', pts: '+15', status: 'warn', detail: 'Missing staging load-test evidence.' });
    } else {
      factors.push({ label: 'Staging / Load Test', pts: '+0', status: 'ok', detail: 'Pre-deployment verification evidence attached.' });
    }

    // 5. Maintenance Window
    if (chg.isPeakWindow) {
      score += 12;
      factors.push({ label: 'Change Window', pts: '+12', status: 'warn', detail: 'Scheduled during peak business/settlement hours.' });
    } else {
      factors.push({ label: 'Change Window', pts: '+0', status: 'ok', detail: 'Off-peak low-traffic maintenance window.' });
    }

    score = Math.max(5, Math.min(99, score));
    const tier = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
    return { score, tier, factors, sloBlocked, frozen };
  }

  function formatWindow(startIso, endIso) {
    if (!startIso) return 'Unscheduled';
    try {
      const s = new Date(startIso);
      const e = endIso ? new Date(endIso) : null;
      const d = s.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const t1 = s.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      const t2 = e ? e.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '';
      return `${d}, ${t1}${t2 ? ` – ${t2}` : ''}`;
    } catch {
      return startIso;
    }
  }

  async function loadPendingDrafts() {
    const collected = [];
    if (window.OpsVault) {
      try {
        const bridged = await window.OpsVault.ns('itil_cab_bridge').get('draft_rfcs');
        if (Array.isArray(bridged)) bridged.forEach((b) => collected.push(b));
      } catch {}
    }
    const livePrbs = window.OpsProblems?.list?.() || [];
    livePrbs.filter((p) => p.rfcDrafted).forEach((p) => {
      if (!collected.some((x) => x.problemId === p.id)) {
        collected.push({
          problemId: p.id,
          title: `[PERMANENT FIX] ${p.title}`,
          service: p.service,
          priority: p.priority,
          implementationPlan: p.permanentFix,
          rollbackPlan: p.workaround,
          requestedBy: p.owner,
          createdAt: p.updatedAt
        });
      }
    });

    pendingDrafts = collected.map((d) => ({
      ...d,
      alreadyImported: changes.some((c) => d.problemId && c.problemId === d.problemId && c.title.includes(d.title.slice(0, 18)))
    }));
  }

  async function hydrate() {
    if (!hydrated) {
      hydrated = true;
      if (window.OpsVault) {
        try {
          const saved = await window.OpsVault.ns(VAULT_NS).get('changes_v1');
          if (Array.isArray(saved) && saved.length) changes = saved;
        } catch {}
      }
    }
    await loadPendingDrafts();
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('changes_v1', changes, { pinned: true });
    }
    window.OpsBus?.emit('change:updated', {
      total: changes.length,
      pendingCab: changes.filter((c) => c.status === 'CAB Review').length,
      scheduled: changes.filter((c) => c.status === 'Approved' || c.status === 'Scheduled').length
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

  function buildCabAgendaMd() {
    const reviewList = changes.filter((c) => c.status === 'CAB Review' || c.status === 'Approved' || c.status === 'Scheduled');
    return [
      `# ITIL v4 Change Advisory Board (CAB) Agenda — ${new Date().toLocaleDateString()}`,
      `**CAB Chair:** Dayanidhi | **Pending Review:** ${changes.filter((c) => c.status === 'CAB Review').length} | **Approved / Scheduled:** ${changes.filter((c) => c.status === 'Approved' || c.status === 'Scheduled').length}`,
      ``,
      `| RFC ID | Type | Status | Service CI | Risk | Window | Owner |`,
      `|---|---|---|---|---|---|---|`,
      ...reviewList.map((c) => {
        const r = evaluateChangeRisk(c);
        return `| ${c.id} | ${c.type} | ${c.status} | \`${c.service}\` | ${r.score}/100 (${r.tier}) | ${formatWindow(c.windowStart, c.windowEnd)} | ${c.owner} |`;
      }),
      ``,
      `## Detailed CAB Review Items`,
      ...changes.filter((c) => c.status === 'CAB Review').map((c) => {
        const r = evaluateChangeRisk(c);
        return [
          `### ${c.id} — ${c.title}`,
          `- **Type:** ${c.type} | **Service:** \`${c.service}\` | **Risk:** ${r.score}/100 (${r.tier})${r.sloBlocked ? ' ⚠️ **SLO FREEZE BLOCKER**' : ''}`,
          `- **Justification:** ${c.businessJustification}`,
          `- **Backout Plan:** ${c.backoutPlan}`
        ].join('\n');
      })
    ].join('\n');
  }

  // Global API exposed for Part 27 (Forward Schedule of Change) & Cross-Hub modules
  const OpsChanges = {
    async ready() { await hydrate(); return changes.slice(); },
    list: () => changes.map((c) => ({ ...c, risk: evaluateChangeRisk(c) })),
    getById: (id) => changes.find((c) => c.id === id) || null,
    getScheduled: () => changes.filter((c) => ['CAB Review', 'Approved', 'Scheduled', 'Implementing', 'Completed'].includes(c.status)),
    evaluateRisk: evaluateChangeRisk
  };
  window.OpsChanges = OpsChanges;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const pendingCab = changes.filter((c) => c.status === 'CAB Review').length;
    const emergencyActive = changes.filter((c) => c.type === 'Emergency' && c.status !== 'Completed' && c.status !== 'Rejected').length;
    const scheduledCount = changes.filter((c) => c.status === 'Approved' || c.status === 'Scheduled').length;
    const completedCount = changes.filter((c) => c.status === 'Completed').length;
    const rolledCount = changes.filter((c) => c.status === 'Rolled Back').length;
    const successRate = (completedCount + rolledCount) ? Math.round((completedCount / (completedCount + rolledCount)) * 100) : 100;
    const unimportedDrafts = pendingDrafts.filter((d) => !d.alreadyImported).length;

    const q = ui.search.trim().toLowerCase();
    const visible = changes.filter((c) => {
      if (ui.statusFilter !== 'all' && c.status !== ui.statusFilter) return false;
      if (ui.typeFilter !== 'all' && c.type !== ui.typeFilter) return false;
      if (!q) return true;
      return `${c.id} ${c.title} ${c.service} ${c.owner} ${c.requester} ${c.jiraKey} ${c.problemId}`.toLowerCase().includes(q);
    });

    let activeChg = changes.find((c) => c.id === ui.selectedId) || visible[0] || changes[0];
    if (activeChg) ui.selectedId = activeChg.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="cab-wrap">
        <!-- HEADER -->
        <section class="cab-header">
          <div>
            <h2>
              ⚖️ Change Enablement &amp; AI CAB
              <span class="cab-badge cab-b-info">HUB 4 • 3/6 LIVE</span>
              <span class="cab-badge ${emergencyActive ? 'cab-b-crit' : pendingCab ? 'cab-b-warn' : 'cab-b-ok'}">
                ${emergencyActive ? `🚨 ${emergencyActive} EMERGENCY ECAB` : pendingCab ? `⚖️ ${pendingCab} AWAITING CAB` : '✓ CAB QUEUE CLEAR'}
              </span>
            </h2>
            <p>Govern Standard, Normal &amp; Emergency RFCs with automated 6-factor risk scoring, Part 21 SLO Freeze checks, multi-seat CAB voting, and AI backout critiques.</p>
          </div>
          <div class="cab-toolbar">
            <button type="button" class="btn-secondary" id="cabExportAgendaBtn">⬇ CAB Agenda .md</button>
            <button type="button" class="btn-secondary" id="cabExportCsvBtn">⬇ Ledger .csv</button>
            <button type="button" class="btn-secondary" id="cabAiReviewBtn" ${ui.aiBusy || !activeChg ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Auditing RFC...' : '🤖 AI CAB Review'}
            </button>
            <button type="button" class="btn-primary" id="cabNewBtn" ${isReadOnly ? 'disabled' : ''}>+ Submit RFC</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="cab-stats">
          <div class="cab-stat">
            <div class="cab-stat-lbl">Pending CAB Votes</div>
            <div class="cab-stat-val" style="color:${pendingCab ? 'var(--status-warn)' : 'var(--status-ok)'};">${pendingCab}</div>
            <div class="cab-stat-sub">${emergencyActive} Emergency (ECAB) • ${changes.length} total RFCs</div>
          </div>
          <div class="cab-stat">
            <div class="cab-stat-lbl">Approved / Scheduled</div>
            <div class="cab-stat-val" style="color:var(--accent-primary);">${scheduledCount}</div>
            <div class="cab-stat-sub">Synced to Part 27 Change Calendar</div>
          </div>
          <div class="cab-stat">
            <div class="cab-stat-lbl">Change Success Rate</div>
            <div class="cab-stat-val" style="color:var(--status-ok);">${successRate}%</div>
            <div class="cab-stat-sub">${completedCount} completed • ${rolledCount} rolled back</div>
          </div>
          <div class="cab-stat">
            <div class="cab-stat-lbl">Part 24 Problem RFCs</div>
            <div class="cab-stat-val" style="color:${unimportedDrafts ? 'var(--status-warn)' : 'var(--status-ok)'};">${unimportedDrafts} queued</div>
            <div class="cab-stat-sub">${pendingDrafts.length} linked RCA fix draft(s)</div>
          </div>
        </section>

        <!-- AI CAB ADVISORY OUTPUT -->
        ${ui.aiBrief ? `
          <section class="cab-card">
            <div class="cab-card-head">
              <span>🤖 AI CAB Risk &amp; Backout Verdict <span class="cab-badge cab-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="cab-mini-btn" id="cabCopyAiBtn">📋 Copy</button>
                <button type="button" class="cab-mini-btn" id="cabCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="cab-card-body">
              <div class="cab-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="cab-tabs">
          <button type="button" class="cab-tab ${ui.tab === 'workbench' ? 'active' : ''}" data-cab-tab="workbench">⚖️ RFC Queue &amp; CAB (${changes.length})</button>
          <button type="button" class="cab-tab ${ui.tab === 'assessor' ? 'active' : ''}" data-cab-tab="assessor">🛡️ Risk Matrix &amp; Gates</button>
          <button type="button" class="cab-tab ${ui.tab === 'bridge' ? 'active' : ''}" data-cab-tab="bridge">🔗 Part 24 RFC Bridge (${unimportedDrafts})</button>
          <button type="button" class="cab-tab ${ui.tab === 'templates' ? 'active' : ''}" data-cab-tab="templates">⚡ Standard Change Catalog (${STANDARD_TEMPLATES.length})</button>
        </div>

        ${ui.tab === 'workbench' ? renderWorkbenchTab(visible, activeChg, isLead, isReadOnly, user) : ''}
        ${ui.tab === 'assessor' ? renderAssessorTab(activeChg) : ''}
        ${ui.tab === 'bridge' ? renderBridgeTab(isReadOnly) : ''}
        ${ui.tab === 'templates' ? renderTemplatesTab(isReadOnly) : ''}
      </div>

      ${ui.showNewModal ? renderNewRfcModal(team) : ''}
    `;

    wireEvents(ctx, activeChg, team, user, isLead, isReadOnly);
  }

  function renderWorkbenchTab(visible, activeChg, isLead, isReadOnly, user) {
    const actorName = user?.name || window.OpsModules?.getUser?.()?.name || '';
    const risk = activeChg ? evaluateChangeRisk(activeChg) : null;

    return `
      <div class="cab-workbench">
        <!-- LEFT: RFC LIST -->
        <aside class="cab-card">
          <div class="cab-card-head">
            <span>📋 Change Requests (${visible.length})</span>
            <button type="button" class="cab-mini-btn" id="cabResetBtn" title="Restore demo RFCs">↺</button>
          </div>
          <div class="cab-card-body" style="gap:10px;">
            <input type="search" id="cabSearchInp" class="cab-input" value="${escapeHtml(ui.search)}" placeholder="Search CHG ID, service, Jira, PRB..." />
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['all', ...CHANGE_TYPES].map((tp) => `
                <button type="button" class="cab-mini-btn" style="padding:4px 8px;font-size:11px;${ui.typeFilter === tp ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-type-filter="${tp}">
                  ${tp === 'all' ? 'All Types' : tp}
                </button>
              `).join('')}
            </div>
            <select id="cabStatusFilterSel" class="cab-select" style="padding:7px 10px;font-size:12px;">
              <option value="all">All Stages (${changes.length})</option>
              ${CHANGE_STAGES.map((st) => `<option value="${escapeHtml(st)}" ${ui.statusFilter === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
            </select>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:620px;overflow-y:auto;">
              ${visible.map((c) => {
                const r = evaluateChangeRisk(c);
                const tCls = c.type === 'Emergency' ? 'cab-b-crit' : c.type === 'Standard' ? 'cab-b-ok' : 'cab-b-info';
                const sCls = c.status === 'Approved' || c.status === 'Completed' ? 'cab-b-ok' : c.status === 'CAB Review' ? 'cab-b-warn' : c.status === 'Rejected' || c.status === 'Rolled Back' ? 'cab-b-crit' : 'cab-b-muted';
                return `
                  <div class="cab-item t-${escapeHtml(c.type)} st-${escapeHtml(c.status)} ${activeChg && c.id === activeChg.id ? 'active' : ''}" data-pick-chg="${escapeHtml(c.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                      <div style="display:flex;gap:5px;align-items:center;">
                        <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(c.id)}</strong>
                        <span class="cab-badge ${tCls}" style="font-size:10px;padding:2px 6px;">${escapeHtml(c.type)}</span>
                      </div>
                      <span class="cab-badge ${sCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(c.status)}</span>
                    </div>
                    <strong style="font-size:13px;line-height:1.35;">${escapeHtml(c.title)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:6px;">
                      <code>${escapeHtml(c.service)}</code>
                      <span style="color:${r.score >= 70 ? 'var(--status-crit)' : r.score >= 40 ? 'var(--status-warn)' : 'var(--status-ok)'};font-weight:700;">Risk ${r.score}/100</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">No RFCs match your filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: RFC INSPECTOR & CAB VOTING -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeChg && risk ? `
            <section class="cab-card">
              <div class="cab-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeChg.id)} — <code>${escapeHtml(activeChg.service)}</code></span>
                  <span class="cab-badge ${activeChg.type === 'Emergency' ? 'cab-b-crit' : activeChg.type === 'Standard' ? 'cab-b-ok' : 'cab-b-info'}">${escapeHtml(activeChg.type.toUpperCase())}</span>
                  <span class="cab-badge ${risk.tier === 'HIGH' ? 'cab-b-crit' : risk.tier === 'MEDIUM' ? 'cab-b-warn' : 'cab-b-ok'}">RISK ${risk.score}/100 (${risk.tier})</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${activeChg.linkedCaseId ? `<button type="button" class="cab-mini-btn" data-open-case="${escapeHtml(activeChg.linkedCaseId)}">🔎 Case #${escapeHtml(activeChg.linkedCaseNumber)}</button>` : ''}
                  ${activeChg.problemId ? `<button type="button" class="cab-mini-btn" id="cabJumpPrbBtn">🔍 ${escapeHtml(activeChg.problemId)}</button>` : ''}
                  <button type="button" class="cab-mini-btn" id="cabJumpDepBtn">🚀 Part 23 Radar</button>
                </div>
              </div>
              <div class="cab-card-body">
                <div>
                  <h3 style="margin:0 0 6px;font-size:17px;">${escapeHtml(activeChg.title)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:10px;">
                    <span>📅 Window: <strong style="color:var(--text-primary);">${escapeHtml(formatWindow(activeChg.windowStart, activeChg.windowEnd))}</strong></span>
                    <span>👤 Owner: <strong>${escapeHtml(activeChg.owner)}</strong></span>
                    <span>🌍 Env: <code>${escapeHtml(activeChg.env)}</code></span>
                    ${activeChg.targetVersion ? `<span>🏷️ Build: <code>${escapeHtml(activeChg.targetVersion)}</code></span>` : ''}
                  </div>
                </div>

                ${risk.sloBlocked ? `
                  <div style="padding:11px 14px;border-radius:12px;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.42);font-size:12.5px;color:var(--status-crit);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <span>❄️ <strong>PART 21 SLO FEATURE FREEZE BLOCKER:</strong> <code>${escapeHtml(activeChg.service)}</code> has exhausted &gt;80% of its error budget. Non-hotfix feature releases should be rejected or deferred until error budget recovers.</span>
                    <button type="button" class="cab-mini-btn" id="cabJumpSloBtn">🎯 Open Part 21 SLO</button>
                  </div>
                ` : ''}

                <!-- 6-Factor Automated Risk Bar -->
                <div class="cab-risk-meter">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;">
                    <strong>🛡️ Automated Change Risk Assessment</strong>
                    <strong style="font-family:var(--font-mono);color:${risk.score >= 70 ? 'var(--status-crit)' : risk.score >= 40 ? 'var(--status-warn)' : 'var(--status-ok)'};">${risk.score} / 100 (${risk.tier} RISK)</strong>
                  </div>
                  <div class="cab-bar-track">
                    <div class="cab-bar-fill" style="width:${risk.score}%;background:${risk.score >= 70 ? 'var(--status-crit)' : risk.score >= 40 ? 'var(--status-warn)' : 'var(--status-ok)'};"></div>
                  </div>
                  <div class="cab-factor-grid">
                    ${risk.factors.map((f) => `
                      <div class="cab-factor-item">
                        <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
                          <strong>${escapeHtml(f.label)}</strong>
                          <span style="font-family:var(--font-mono);color:${f.status === 'crit' ? 'var(--status-crit)' : f.status === 'warn' ? 'var(--status-warn)' : 'var(--status-ok)'};font-weight:700;">${f.pts}</span>
                        </div>
                        <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(f.detail)}</div>
                      </div>
                    `).join('')}
                  </div>
                </div>

                <!-- CAB Multi-Seat Voting Panel -->
                <div>
                  <strong style="font-size:13px;display:block;margin-bottom:8px;">🗳️ Change Advisory Board (CAB) Sign-Off Seats</strong>
                  <div class="cab-vote-grid">
                    ${Object.entries(activeChg.votes || {}).map(([seatKey, seat]) => {
                      const dCls = seat.decision === 'APPROVED' ? 'cab-b-ok' : seat.decision === 'REJECTED' ? 'cab-b-crit' : 'cab-b-warn';
                      return `
                        <div class="cab-vote-seat">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                            <strong style="font-size:12px;">${escapeHtml(seat.role)}</strong>
                            <span class="cab-badge ${dCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(seat.decision)}</span>
                          </div>
                          <div style="font-size:11.5px;color:var(--text-muted);">Seat: <strong>${escapeHtml(seat.voter)}</strong></div>
                          ${seat.note ? `<div style="font-size:11.5px;color:var(--text-secondary);font-style:italic;">"${escapeHtml(seat.note)}"</div>` : ''}
                          ${!isReadOnly && (isLead || seat.voter === actorName) ? `
                            <div style="display:flex;gap:5px;margin-top:4px;">
                              <button type="button" class="cab-mini-btn" style="flex:1;padding:4px 7px;font-size:11px;" data-vote-seat="${seatKey}" data-vote-val="APPROVED">✓ Approve</button>
                              <button type="button" class="cab-mini-btn" style="flex:1;padding:4px 7px;font-size:11px;" data-vote-seat="${seatKey}" data-vote-val="REJECTED">✕ Reject</button>
                            </div>
                          ` : ''}
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>

                <!-- Editable Implementation & Backout Plans -->
                <div class="cab-split">
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:5px;">🛠️ Implementation Plan</label>
                    <textarea id="cabEdImpl" class="cab-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeChg.implementationPlan || '')}</textarea>
                  </div>
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:5px;">⏪ Backout / Rollback Plan</label>
                    <textarea id="cabEdBackout" class="cab-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeChg.backoutPlan || '')}</textarea>
                  </div>
                </div>

                <div style="padding:10px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;">
                  <strong>🧪 Pre-Flight Test Evidence:</strong> <span style="color:var(--text-secondary);">${escapeHtml(activeChg.testEvidence || 'None provided.')}</span>
                </div>

                <!-- Final CAB Chair Decision & Stage Bar -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
                    <select id="cabStageSel" class="cab-select" style="width:auto;padding:6px 10px;font-size:12px;" ${!isLead ? 'disabled title="Team Lead required to change RFC stage"' : ''}>
                      ${CHANGE_STAGES.map((st) => `<option value="${escapeHtml(st)}" ${activeChg.status === st ? 'selected' : ''}>Stage: ${escapeHtml(st)}</option>`).join('')}
                    </select>
                    <button type="button" class="cab-mini-btn" id="cabSavePlanBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Edits</button>
                    ${!isReadOnly && !activeChg.linkedCaseId ? `<button type="button" class="cab-mini-btn" id="cabSpawnCaseBtn">🎫 Spawn Change Case</button>` : ''}
                  </div>
                  ${isLead && activeChg.status === 'CAB Review' ? `
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      <button type="button" class="cab-danger-btn" id="cabRejectRfcBtn">✕ Reject / Defer</button>
                      <button type="button" class="btn-primary" style="padding:7px 15px;font-size:12.5px;" id="cabApproveRfcBtn">✅ CAB Approve &amp; Schedule</button>
                    </div>
                  ` : `<span class="cab-badge cab-b-muted">Current Stage: ${escapeHtml(activeChg.status)}</span>`}
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderAssessorTab(activeChg) {
    const scored = changes.map((c) => ({ chg: c, risk: evaluateChangeRisk(c) })).sort((a, b) => b.risk.score - a.risk.score);
    return `
      <section class="cab-card">
        <div class="cab-card-head">
          <span>🛡️ Fleet Change Risk Matrix &amp; SLO Freeze Enforcement</span>
          <span class="cab-badge cab-b-info">6-Factor ITIL v4 Scoring</span>
        </div>
        <div class="cab-card-body">
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${scored.map(({ chg, risk }) => `
              <div style="padding:13px 15px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                <div style="flex:1;min-width:240px;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <strong style="font-family:var(--font-mono);">${escapeHtml(chg.id)}</strong>
                    <span class="cab-badge ${risk.tier === 'HIGH' ? 'cab-b-crit' : risk.tier === 'MEDIUM' ? 'cab-b-warn' : 'cab-b-ok'}">${risk.score}/100 (${risk.tier})</span>
                    <span class="cab-badge cab-b-muted">${escapeHtml(chg.type)} • ${escapeHtml(chg.status)}</span>
                    ${risk.sloBlocked ? '<span class="cab-badge cab-b-crit">❄️ SLO FREEZE BLOCK</span>' : ''}
                  </div>
                  <strong style="font-size:13.5px;">${escapeHtml(chg.title)}</strong>
                  <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;"><code>${escapeHtml(chg.service)}</code> &bull; ${escapeHtml(formatWindow(chg.windowStart, chg.windowEnd))}</div>
                </div>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="cab-mini-btn" data-inspect-rfc="${escapeHtml(chg.id)}">🔎 Open in CAB</button>
                  <button type="button" class="btn-primary" style="padding:6px 11px;font-size:12px;" data-ai-rfc="${escapeHtml(chg.id)}">🤖 AI Audit</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderBridgeTab(isReadOnly) {
    return `
      <section class="cab-card">
        <div class="cab-card-head">
          <span>🔗 Part 24 Problem Management → CAB RFC Draft Queue (${pendingDrafts.length})</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="cab-mini-btn" id="cabRefreshBridgeBtn">🔄 Refresh Bridge</button>
            <button type="button" class="cab-mini-btn" id="cabOpenPart24Btn">🔍 Open Part 24 Studio</button>
          </div>
        </div>
        <div class="cab-card-body">
          ${pendingDrafts.length ? pendingDrafts.map((d, idx) => `
            <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <div style="flex:1;min-width:240px;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                  <span class="cab-badge cab-b-info">From ${escapeHtml(d.problemId)}</span>
                  <span class="cab-badge cab-b-muted">${escapeHtml(d.service)}</span>
                  <span class="cab-badge ${d.alreadyImported ? 'cab-b-ok' : 'cab-b-warn'}">${d.alreadyImported ? '✓ IMPORTED' : 'READY FOR CAB'}</span>
                </div>
                <strong style="font-size:14px;display:block;margin-bottom:3px;">${escapeHtml(d.title)}</strong>
                <div style="font-size:12px;color:var(--text-secondary);">Fix Plan: ${escapeHtml((d.implementationPlan || 'See linked Problem RCA').slice(0, 150))}</div>
              </div>
              <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-import-draft="${idx}" ${isReadOnly ? 'disabled' : ''}>
                📥 Create CAB RFC
              </button>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">
              No pending RFC drafts from Part 24. Open <strong>Part 24 (Problem Mgmt &amp; 5-Whys RCA)</strong> and click <strong>📝 Draft Fix RFC (Part 26)</strong> on any Problem to push it here automatically.
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderTemplatesTab(isReadOnly) {
    return `
      <div class="cab-tpl-grid">
        ${STANDARD_TEMPLATES.map((t, idx) => `
          <article class="cab-card">
            <div class="cab-card-head">
              <span>⚡ ${escapeHtml(t.code)} — Pre-Approved Standard</span>
              <span class="cab-badge cab-b-ok">ZERO CAB WAIT</span>
            </div>
            <div class="cab-card-body">
              <strong style="font-size:14.5px;">${escapeHtml(t.title)}</strong>
              <div style="font-size:12px;color:var(--text-muted);">
                Service: <code>${escapeHtml(t.service)}</code> &bull; Window: ~${t.durationMin}m &bull; Scope: ${escapeHtml(t.blastRadius)}
              </div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12px;white-space:pre-line;color:var(--text-secondary);">${escapeHtml(t.implPlan)}</div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-use-std="${idx}" ${isReadOnly ? 'disabled' : ''}>⚡ Instantiate Approved RFC</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderNewRfcModal(team) {
    return `
      <div class="modal-backdrop" id="cabModalBackdrop">
        <div class="cab-modal-box">
          <div class="cab-card-head">
            <span>+ Submit Request for Change (RFC) to CAB</span>
            <button type="button" class="icon-btn" id="cabCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Change Title *</label>
              <input type="text" id="cabNTitle" class="cab-input" placeholder="e.g. Upgrade Redis Cluster to 7.2 in ap-south-1" />
            </div>
            <div class="cab-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Change Type</label>
                <select id="cabNType" class="cab-select">
                  <option value="Normal" selected>Normal (CAB Review)</option>
                  <option value="Emergency">Emergency (ECAB Fast-Track)</option>
                  <option value="Standard">Standard (Pre-Approved)</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Target CMDB Service CI *</label>
                <input type="text" id="cabNSvc" class="cab-input" value="svc-api-edge" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Change Owner</label>
                <select id="cabNOwner" class="cab-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Planned Window Start</label>
                <input type="datetime-local" id="cabNStart" class="cab-input" value="2026-12-12T02:00" />
              </div>
            </div>
            <div style="display:flex;gap:16px;flex-wrap:wrap;">
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="cabNPeak" />
                <span>Peak Business Hours Window</span>
              </label>
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="cabNHotfix" />
                <span>Reliability Hotfix (Exempt from SLO Freeze)</span>
              </label>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Implementation Plan *</label>
              <textarea id="cabNImpl" class="cab-textarea" placeholder="Step-by-step rollout and verification commands..."></textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Backout / Rollback Plan *</label>
              <textarea id="cabNBack" class="cab-textarea" placeholder="Exact rollback procedure and RTO (<5 min)..."></textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="cabCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="cabSaveNewBtn">Submit RFC</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeChg, team, user, isLead, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-cab-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.cabTab; renderUI(ctx); });
    });

    // Header Actions
    q('cabNewBtn')?.addEventListener('click', () => {
      if (isReadOnly) return;
      ui.showNewModal = true;
      renderUI(ctx);
    });

    q('cabExportAgendaBtn')?.addEventListener('click', () => {
      downloadFile(buildCabAgendaMd(), `ops360-cab-agenda-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast('Exported CAB Meeting Agenda (.md).');
    });

    q('cabExportCsvBtn')?.addEventListener('click', () => {
      const head = 'RFC ID,Title,Type,Status,Service,Env,Owner,Risk Score,Window Start,Problem ID,Jira\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = changes.map((c) => [
        c.id, c.title, c.type, c.status, c.service, c.env, c.owner,
        evaluateChangeRisk(c).score, c.windowStart, c.problemId, c.jiraKey
      ].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-change-ledger-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${changes.length} RFCs to CSV.`);
    });

    const runAiCabAudit = async (chg) => {
      if (!chg) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      const risk = evaluateChangeRisk(chg);
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as an ITIL v4 Change Advisory Board (CAB) Chair & Principal SRE auditing RFC ${chg.id} (${chg.type} Change on ${chg.service}).\n\nTitle: ${chg.title}\nAutomated Risk Score: ${risk.score}/100 (${risk.tier})${risk.sloBlocked ? ' — BLOCKED BY PART 21 SLO FEATURE FREEZE' : ''}\nWindow: ${formatWindow(chg.windowStart, chg.windowEnd)} (Peak=${chg.isPeakWindow})\nImplementation Plan:\n${chg.implementationPlan}\nBackout Plan:\n${chg.backoutPlan}\nTest Evidence: ${chg.testEvidence}\n\nProvide: (1) Clear GO / CONDITIONAL GO / NO-GO CAB Verdict, (2) Top 2 Blind Spots or Backout Risks, and (3) Mandatory Verification Metric to watch during rollout.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    };

    q('cabAiReviewBtn')?.addEventListener('click', () => runAiCabAudit(activeChg));
    q('cabCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI CAB Verdict.');
    });
    q('cabCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Workbench Filters & Pickers
    q('cabSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#cabSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-type-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.typeFilter = btn.dataset.typeFilter; renderUI(ctx); });
    });

    q('cabStatusFilterSel')?.addEventListener('change', (e) => { ui.statusFilter = e.target.value; renderUI(ctx); });

    q('cabResetBtn')?.addEventListener('click', async () => {
      if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', 'Restore Default CAB RFC Ledger'))) return;
      changes = buildSeedChanges();
      ui.selectedId = changes[0].id;
      await persist();
      ctx.toast('Restored default CAB RFC ledger.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-chg]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedId = el.dataset.pickChg; renderUI(ctx); });
    });

    const openAllowedModule = (modId, onBeforeOpen) => {
      const meta = window.OpsModules?.manifest?.find((m) => m.id === modId);
      if (meta?.roles?.length && !meta.roles.includes(user.role)) {
        ctx.toast(`Module "${meta.name || modId}" is restricted to ${meta.roles.join(' / ').toUpperCase()}.`, 3200);
        return;
      }
      if (onBeforeOpen) onBeforeOpen();
      window.OpsModules?.open(modId);
    };

    // Cross-Module Jumps
    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openAllowedModule('itil-ticket-studio', () => {
          localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
          window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        });
      });
    });

    q('cabJumpPrbBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '24')?.id || 'itil-problem-rca';
      openAllowedModule(id);
    });

    q('cabJumpDepBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '23')?.id || 'obs-deploy-radar';
      openAllowedModule(id);
    });

    q('cabJumpSloBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '21')?.id || 'obs-slo-budget';
      openAllowedModule(id);
    });

    // CAB Seat Votes
    activeContainer.querySelectorAll('[data-vote-seat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!activeChg || isReadOnly) return;
        const seatKey = btn.dataset.voteSeat;
        const val = btn.dataset.voteVal;
        if (seatKey === 'lead' && (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', 'Cast CAB Chair Vote')))) {
          ctx.toast('Only Team Lead (Dayanidhi) can cast the CAB Chair vote.');
          return;
        }
        const targetSeat = activeChg.votes?.[seatKey];
        if (!isLead && targetSeat?.voter && targetSeat.voter !== user.name) {
          ctx.toast(`Only ${targetSeat.voter} or Team Lead can cast the ${targetSeat.role} vote.`);
          return;
        }
        if (window.OpsGuard && !window.OpsGuard.guardAction('cab:submit_rfc', 'Record CAB Seat Vote')) return;
        if (activeChg.votes?.[seatKey]) {
          activeChg.votes[seatKey].decision = val;
          activeChg.votes[seatKey].note = `${val} by ${user.name} at ${new Date().toLocaleTimeString()}`;
          activeChg.updatedAt = new Date().toISOString();
          await persist();
          window.OpsGuard?.log('cab:seat_vote', `${user.name} voted ${val} on ${activeChg.id} (${seatKey} seat).`, val === 'REJECTED' ? 'warn' : 'info');
          ctx.toast(`Recorded ${val} vote on ${activeChg.id} (${activeChg.votes[seatKey].role}).`);
          renderUI(ctx);
        }
      });
    });

    // Save Plans / Stage
    q('cabSavePlanBtn')?.addEventListener('click', async () => {
      if (!activeChg || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('cab:submit_rfc', 'Save RFC Plan Edits'))) return;
      const requestedStage = q('cabStageSel')?.value || activeChg.status;
      if (isLead && requestedStage !== activeChg.status) {
        if (['Approved', 'Scheduled', 'Implementing', 'Completed'].includes(requestedStage)) {
          if (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', `Advance ${activeChg.id} to ${requestedStage}`)) return;
          const risk = evaluateChangeRisk(activeChg);
          if (risk.sloBlocked && !confirm(`${activeChg.service} is under a Part 21 SLO Feature Freeze. Override freeze and set stage to ${requestedStage}?`)) return;
        }
        activeChg.status = requestedStage;
      }
      activeChg.implementationPlan = (q('cabEdImpl')?.value || '').trim();
      activeChg.backoutPlan = (q('cabEdBackout')?.value || '').trim();
      activeChg.updatedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('cab:rfc_updated', `Updated plans/stage for ${activeChg.id} → ${activeChg.status}.`, 'info');
      ctx.toast(`Saved RFC ${activeChg.id} (${activeChg.status}).`);
      renderUI(ctx);
    });

    // CAB Chair Approve / Reject
    q('cabApproveRfcBtn')?.addEventListener('click', async () => {
      if (!activeChg || !isLead || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', `Approve CAB RFC ${activeChg.id}`))) return;
      const risk = evaluateChangeRisk(activeChg);
      if (risk.sloBlocked && !confirm(`${activeChg.service} is under a Part 21 SLO Feature Freeze. Override freeze and approve ${activeChg.id} anyway?`)) {
        return;
      }
      if (activeChg.votes?.lead) {
        activeChg.votes.lead.decision = 'APPROVED';
        activeChg.votes.lead.note = `CAB Chair sign-off by ${user.name}`;
      }
      activeChg.status = 'Scheduled';
      activeChg.updatedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('cab:approved', `${user.name} APPROVED & SCHEDULED ${activeChg.id} (${activeChg.service}).`, 'info');
      ctx.toast(`✅ Approved & scheduled ${activeChg.id} (synced to Part 27 Change Calendar)!`);
      renderUI(ctx);
    });

    q('cabRejectRfcBtn')?.addEventListener('click', async () => {
      if (!activeChg || !isLead || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', `Reject CAB RFC ${activeChg.id}`))) return;
      if (activeChg.votes?.lead) {
        activeChg.votes.lead.decision = 'REJECTED';
        activeChg.votes.lead.note = `Rejected/Deferred at CAB by ${user.name}`;
      }
      activeChg.status = 'Rejected';
      activeChg.updatedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('cab:rejected', `${user.name} REJECTED RFC ${activeChg.id} (${activeChg.service}).`, 'warn');
      ctx.toast(`✕ Rejected RFC ${activeChg.id} (logged in Audit Trail).`);
      renderUI(ctx);
    });

    // Spawn Linked Salesforce Change Case
    q('cabSpawnCaseBtn')?.addEventListener('click', async () => {
      if (!activeChg || isReadOnly) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const created = await window.OpsTickets.create({
        itilType: 'Change',
        subject: `[${activeChg.id} ${activeChg.type.toUpperCase()}] ${activeChg.title}`,
        description: `Linked from Part 26 Change Enablement & CAB.\nWindow: ${formatWindow(activeChg.windowStart, activeChg.windowEnd)}\nImplementation:\n${activeChg.implementationPlan}\n\nBackout:\n${activeChg.backoutPlan}`,
        accountName: 'Global Platform Fleet',
        contactName: activeChg.owner,
        priority: activeChg.priority || 'P1',
        status: 'Working',
        queue: 'L3 Engineering Bridge',
        owner: activeChg.owner,
        cmdbCi: activeChg.service,
        origin: 'Change Enablement CAB',
        tags: ['rfc', activeChg.type.toLowerCase(), activeChg.id.toLowerCase()]
      });
      activeChg.linkedCaseId = created.id;
      activeChg.linkedCaseNumber = created.caseNumber;
      await persist();
      ctx.toast(`Spawned Salesforce Change Case #${created.caseNumber} for ${activeChg.id}!`);
      renderUI(ctx);
    });

    // Risk Matrix Tab
    activeContainer.querySelectorAll('[data-inspect-rfc]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.selectedId = btn.dataset.inspectRfc; ui.tab = 'workbench'; renderUI(ctx); });
    });
    activeContainer.querySelectorAll('[data-ai-rfc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = changes.find((c) => c.id === btn.dataset.aiRfc);
        if (hit) { ui.selectedId = hit.id; runAiCabAudit(hit); }
      });
    });

    // Part 24 Bridge Tab
    q('cabRefreshBridgeBtn')?.addEventListener('click', async () => {
      await loadPendingDrafts();
      ctx.toast(`Checked Part 24 RFC Bridge (${pendingDrafts.length} draft(s) found).`);
      renderUI(ctx);
    });

    q('cabOpenPart24Btn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '24')?.id || 'itil-problem-rca';
      window.OpsModules?.open(id);
    });

    activeContainer.querySelectorAll('[data-import-draft]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const d = pendingDrafts[Number(btn.dataset.importDraft)];
        if (!d) return;
        const created = {
          id: 'CHG-' + (3001 + changes.length),
          title: d.title || `Permanent Fix for ${d.problemId}`,
          type: d.priority === 'P0' ? 'Emergency' : 'Normal',
          status: 'CAB Review',
          priority: d.priority || 'P1',
          service: d.service || 'svc-core-api',
          env: 'prod-ap-south-1',
          owner: user.name,
          requester: d.requestedBy || user.name,
          problemId: d.problemId || '',
          linkedCaseId: '',
          linkedCaseNumber: '',
          jiraKey: '',
          targetVersion: 'v-fix-rc1',
          windowStart: '2026-12-12T02:00:00+05:30',
          windowEnd: '2026-12-12T03:00:00+05:30',
          isPeakWindow: false,
          isHotfix: d.priority === 'P0',
          blastRadius: `${d.service || 'Core'} Fleet`,
          businessJustification: `Permanent engineering fix promoted from Part 24 Problem ${d.problemId}.`,
          implementationPlan: d.implementationPlan || 'Implement permanent fix per linked 5-Whys RCA.',
          backoutPlan: d.rollbackPlan || 'Revert release artifact and re-enable temporary workaround.',
          testEvidence: 'Pending staging verification prior to CAB approval.',
          votes: {
            lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'PENDING', note: '' },
            sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'PENDING', note: '' },
            secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'PENDING', note: '' }
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        changes.unshift(created);
        await persist();
        await loadPendingDrafts();
        ui.selectedId = created.id;
        ui.tab = 'workbench';
        window.OpsGuard?.log('cab:imported_from_problem', `Created RFC ${created.id} from Part 24 Problem ${d.problemId}.`, 'info');
        ctx.toast(`📥 Created ${created.id} from ${d.problemId} and opened in CAB Workbench!`);
        renderUI(ctx);
      });
    });

    // Standard Templates Tab
    activeContainer.querySelectorAll('[data-use-std]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('cab:submit_rfc', 'Instantiate Standard RFC Template'))) return;
        const tpl = STANDARD_TEMPLATES[Number(btn.dataset.useStd)];
        if (!tpl) return;
        const start = new Date(Date.now() + 2 * 3600000);
        const end = new Date(start.getTime() + tpl.durationMin * 60000);
        const canAutoApprove = isLead && (!window.OpsGuard || window.OpsGuard.can('cab:approve_rfc'));
        const created = {
          id: 'CHG-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
          title: `[${tpl.code}] ${tpl.title}`,
          type: 'Standard',
          status: canAutoApprove ? 'Scheduled' : 'CAB Review',
          priority: 'P2',
          service: tpl.service,
          env: tpl.env,
          owner: user.name,
          requester: user.name,
          problemId: '',
          linkedCaseId: '',
          linkedCaseNumber: '',
          jiraKey: '',
          targetVersion: tpl.code,
          windowStart: start.toISOString(),
          windowEnd: end.toISOString(),
          isPeakWindow: false,
          isHotfix: false,
          blastRadius: tpl.blastRadius,
          businessJustification: `Instantiated from Pre-Approved Standard Change Catalog (${tpl.code}).`,
          implementationPlan: tpl.implPlan,
          backoutPlan: tpl.backoutPlan,
          testEvidence: 'Pre-validated Standard Change procedure.',
          votes: {
            lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: 'APPROVED', note: 'Pre-approved Standard Change.' },
            sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: 'APPROVED', note: 'Pre-approved.' },
            secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: 'APPROVED', note: 'Pre-approved.' }
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        changes.unshift(created);
        await persist();
        ui.selectedId = created.id;
        ui.tab = 'workbench';
        window.OpsGuard?.log('cab:standard_instantiated', `Instantiated pre-approved Standard RFC ${created.id} (${tpl.code}).`, 'info');
        ctx.toast(`⚡ Created & auto-approved Standard RFC ${created.id}!`);
        renderUI(ctx);
      });
    });

    // New RFC Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('cabCloseModalBtn')?.addEventListener('click', closeMod);
    q('cabCancelModalBtn')?.addEventListener('click', closeMod);
    q('cabModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'cabModalBackdrop') closeMod(); });

    q('cabSaveNewBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('cab:submit_rfc', 'Submit CAB RFC'))) return;
      const title = (q('cabNTitle')?.value || '').trim();
      const impl = (q('cabNImpl')?.value || '').trim();
      const back = (q('cabNBack')?.value || '').trim();
      if (!title || !impl || !back) {
        ctx.toast('Change Title, Implementation Plan, and Backout Plan are required.');
        return;
      }
      const type = q('cabNType')?.value || 'Normal';
      const startRaw = q('cabNStart')?.value || '2026-12-12T02:00';
      const startDate = new Date(startRaw);
      const endDate = new Date(startDate.getTime() + 60 * 60000);
      const isStd = type === 'Standard' && isLead && (!window.OpsGuard || window.OpsGuard.can('cab:approve_rfc'));

      const created = {
        id: 'CHG-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
        title,
        type,
        status: isStd ? 'Scheduled' : 'CAB Review',
        priority: type === 'Emergency' ? 'P0' : isStd ? 'P2' : 'P1',
        service: (q('cabNSvc')?.value || 'svc-api-edge').trim(),
        env: 'prod-ap-south-1',
        owner: q('cabNOwner')?.value || user.name,
        requester: user.name,
        problemId: '',
        linkedCaseId: '',
        linkedCaseNumber: '',
        jiraKey: '',
        targetVersion: 'custom-rfc',
        windowStart: Number.isNaN(startDate.getTime()) ? new Date().toISOString() : startDate.toISOString(),
        windowEnd: Number.isNaN(endDate.getTime()) ? new Date(Date.now() + 3600000).toISOString() : endDate.toISOString(),
        isPeakWindow: Boolean(q('cabNPeak')?.checked),
        isHotfix: Boolean(q('cabNHotfix')?.checked),
        blastRadius: 'Production Service',
        businessJustification: `Submitted via Part 26 Change Enablement Workbench by ${user.name}.`,
        implementationPlan: impl,
        backoutPlan: back,
        testEvidence: 'Staging smoke verification attached.',
        votes: {
          lead:   { role: 'Team Lead / CAB Chair', voter: 'Dayanidhi', decision: isStd ? 'APPROVED' : 'PENDING', note: '' },
          sre:    { role: 'SRE Reliability',       voter: 'Misba',     decision: isStd ? 'APPROVED' : 'PENDING', note: '' },
          secops: { role: 'SecOps / QA Gate',      voter: 'Bhavana',   decision: isStd ? 'APPROVED' : 'PENDING', note: '' }
        },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      changes.unshift(created);
      await persist();
      window.OpsGuard?.log('cab:rfc_submitted', `Submitted ${type} RFC ${created.id}: ${created.title}.`, type === 'Emergency' ? 'warn' : 'info');
      ui.showNewModal = false;
      ui.selectedId = created.id;
      ui.tab = 'workbench';
      ctx.toast(`Submitted ${type} RFC ${created.id} (${created.status})!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 26 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        window.OpsBus.on('problem:draft_rfc', async () => {
          await loadPendingDrafts();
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