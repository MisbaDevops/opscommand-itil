/* ==========================================================================
   PART 30: OpsCommand 360 — CMDB CI Registry Explorer (Hub 5: CMDB & ITAM)
   File: js/itil-cmdb-explorer.js
   Exposes: window.OpsCMDB (CI Store, Relationship Graph & Discovery Engine)
   Registers: OpsModules.register('itil-cmdb-explorer', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '30')?.id) ||
    'itil-cmdb-explorer';
  const VAULT_NS = 'itil_cmdb_explorer';

  const CI_CLASSES = [
    'Microservice',
    'Database',
    'Cache / Queue',
    'K8s Cluster',
    'Compute Host',
    'TLS Certificate'
  ];

  const CI_TIERS = ['Tier-0 Critical', 'Tier-1 Core', 'Tier-2 Support'];
  const CI_LIFECYCLES = ['Production', 'Degraded', 'Maintenance', 'Staging', 'Decommissioning'];
  const REL_TYPES = ['DEPENDS_ON', 'RUNS_ON', 'ROUTES_TO', 'REPLICATES_TO', 'SECURED_BY'];

  /* ------------------------------------------------------------------------
     1. SEEDED CONFIGURATION ITEMS (CIs) & DEPENDENCY EDGES
     ------------------------------------------------------------------------ */
  function buildSeedCis() {
    const now = Date.now();
    const day = 86400 * 1000;
    return [
      {
        id: 'CI-001',
        name: 'svc-api-edge',
        displayName: 'Envoy Global API Edge Gateway',
        ciClass: 'Microservice',
        tier: 'Tier-0 Critical',
        lifecycle: 'Production',
        env: 'prod-multi-region',
        region: 'ap-south-1 / eu-central-1 / us-east-1',
        version: 'v5.2.0',
        owner: 'Misba',
        team: 'Edge SRE',
        repoUrl: 'git://opscommand/svc-api-edge',
        monthlyCostUsd: 420,
        criticalityScore: 98,
        tags: ['envoy', 'ingress', 'public-facing', 'tls-1.3'],
        description: 'Global L7 Envoy ingress proxy enforcing JWT auth, TLS termination, and Redis sliding-window rate limits.',
        attestedAt: new Date(now - 3 * day).toISOString(),
        updatedAt: new Date(now - 2 * 3600000).toISOString()
      },
      {
        id: 'CI-002',
        name: 'svc-webhook-dispatcher',
        displayName: 'Payment & Settlement Webhook Dispatcher',
        ciClass: 'Microservice',
        tier: 'Tier-0 Critical',
        lifecycle: 'Degraded',
        env: 'prod-ap-south-1',
        region: 'ap-south-1 / eu-central-1',
        version: 'v4.12.3',
        owner: 'Dayanidhi',
        team: 'Platform Eng',
        repoUrl: 'git://opscommand/svc-webhook-dispatcher',
        monthlyCostUsd: 564,
        criticalityScore: 96,
        tags: ['java', 'hikaricp', 'webhooks', 'slo-freeze'],
        description: 'Asynchronous HMAC-signed webhook delivery fleet serving Acme FinTech, Nordic Freight, and Enterprise settlement callbacks.',
        attestedAt: new Date(now - 1 * day).toISOString(),
        updatedAt: new Date(now - 1 * 3600000).toISOString()
      },
      {
        id: 'CI-003',
        name: 'svc-sso-gateway',
        displayName: 'Enterprise Okta / SAML 2.0 SSO Gateway',
        ciClass: 'Microservice',
        tier: 'Tier-0 Critical',
        lifecycle: 'Degraded',
        env: 'prod-global',
        region: 'global-anycast',
        version: 'v3.9.1',
        owner: 'Bhavana',
        team: 'IAM Security',
        repoUrl: 'git://opscommand/svc-sso-gateway',
        monthlyCostUsd: 290,
        criticalityScore: 95,
        tags: ['saml', 'okta', 'scim', 'auth'],
        description: 'Federated SAML 2.0 & OIDC identity broker handling Enterprise SSO assertions and SCIM provisioning.',
        attestedAt: new Date(now - 5 * day).toISOString(),
        updatedAt: new Date(now - 3 * 3600000).toISOString()
      },
      {
        id: 'CI-004',
        name: 'svc-postgres-primary',
        displayName: 'RDS PostgreSQL 16 Primary (Mumbai)',
        ciClass: 'Database',
        tier: 'Tier-0 Critical',
        lifecycle: 'Production',
        env: 'prod-ap-south-1',
        region: 'ap-south-1a',
        version: 'PG-16.4',
        owner: 'Dayanidhi',
        team: 'Database SRE',
        repoUrl: 'tf://opscommand-infra/rds-pg-primary',
        monthlyCostUsd: 785,
        criticalityScore: 99,
        tags: ['rds', 'postgresql', 'db.r6g.2xlarge', 'pci-scope'],
        description: 'Primary transactional PostgreSQL cluster storing webhook_deliveries, billing_ledger, and tenant configs.',
        attestedAt: new Date(now - 4 * day).toISOString(),
        updatedAt: new Date(now - 5 * 3600000).toISOString()
      },
      {
        id: 'CI-005',
        name: 'rds-pg-replica-01',
        displayName: 'RDS PostgreSQL 16 Read Replica',
        ciClass: 'Database',
        tier: 'Tier-1 Core',
        lifecycle: 'Production',
        env: 'prod-ap-south-1',
        region: 'ap-south-1b',
        version: 'PG-16.4',
        owner: 'Dayanidhi',
        team: 'Database SRE',
        repoUrl: 'tf://opscommand-infra/rds-pg-replica',
        monthlyCostUsd: 392,
        criticalityScore: 84,
        tags: ['rds', 'read-replica', 'reporting'],
        description: 'Streaming read replica (14ms lag) designated for heavy CSV exports and analytical SOQL/SQL queries.',
        attestedAt: new Date(now - 8 * day).toISOString(),
        updatedAt: new Date(now - 12 * 3600000).toISOString()
      },
      {
        id: 'CI-006',
        name: 'redis-rl-bom-01',
        displayName: 'ElastiCache Redis 7 Rate-Limiter Cluster',
        ciClass: 'Cache / Queue',
        tier: 'Tier-1 Core',
        lifecycle: 'Production',
        env: 'prod-ap-south-1',
        region: 'ap-south-1a',
        version: 'Redis-7.2.5',
        owner: 'Misba',
        team: 'Edge SRE',
        repoUrl: 'tf://opscommand-infra/redis-ratelimit',
        monthlyCostUsd: 168,
        criticalityScore: 88,
        tags: ['redis', 'rate-limit', 'sliding-window'],
        description: 'Low-latency Redis store backing Envoy sliding-window RPM quotas and distributed circuit-breaker states.',
        attestedAt: new Date(now - 11 * day).toISOString(),
        updatedAt: new Date(now - 18 * 3600000).toISOString()
      },
      {
        id: 'CI-007',
        name: 'svc-sf-sync-bridge',
        displayName: 'Salesforce Case & CSV Export Sync Bridge',
        ciClass: 'Microservice',
        tier: 'Tier-1 Core',
        lifecycle: 'Production',
        env: 'prod-eu-central-1',
        region: 'eu-central-1',
        version: 'v2.14.4',
        owner: 'Misba',
        team: 'Integrations',
        repoUrl: 'git://opscommand/svc-sf-sync-bridge',
        monthlyCostUsd: 245,
        criticalityScore: 86,
        tags: ['salesforce', 'csv-export', 'omni-channel'],
        description: 'Bidirectional Salesforce Service Cloud delta bridge and UTF-8 BOM enterprise report generator.',
        attestedAt: new Date(now - 6 * day).toISOString(),
        updatedAt: new Date(now - 9 * 3600000).toISOString()
      },
      {
        id: 'CI-008',
        name: 'svc-billing-stripe',
        displayName: 'Stripe Billing & Proration Worker',
        ciClass: 'Microservice',
        tier: 'Tier-1 Core',
        lifecycle: 'Production',
        env: 'prod-us-east-1',
        region: 'us-east-1',
        version: 'v4.6.1',
        owner: 'Bhavana',
        team: 'Billing Eng',
        repoUrl: 'git://opscommand/svc-billing-stripe',
        monthlyCostUsd: 180,
        criticalityScore: 82,
        tags: ['stripe', 'billing', 'idempotency'],
        description: 'Handles seat upgrades, proration invoices, and idempotent Stripe webhook reconciliation.',
        attestedAt: new Date(now - 9 * day).toISOString(),
        updatedAt: new Date(now - 24 * 3600000).toISOString()
      },
      {
        id: 'CI-009',
        name: 'eks-prod-ap-south-1',
        displayName: 'AWS EKS Production Cluster (Mumbai)',
        ciClass: 'K8s Cluster',
        tier: 'Tier-0 Critical',
        lifecycle: 'Production',
        env: 'prod-ap-south-1',
        region: 'ap-south-1a/1b',
        version: 'EKS-1.30',
        owner: 'Dayanidhi',
        team: 'Cloud Infra',
        repoUrl: 'tf://opscommand-infra/eks-bom',
        monthlyCostUsd: 564,
        criticalityScore: 97,
        tags: ['eks', 'kubernetes', 'm6i.2xlarge'],
        description: 'Primary APAC Kubernetes compute plane hosting webhook dispatchers, edge ingress, and SSO pods.',
        attestedAt: new Date(now - 2 * day).toISOString(),
        updatedAt: new Date(now - 4 * 3600000).toISOString()
      },
      {
        id: 'CI-010',
        name: 'cert-sso-medcore',
        displayName: 'X.509 TLS Cert — sso.medcoreglobal.io',
        ciClass: 'TLS Certificate',
        tier: 'Tier-2 Support',
        lifecycle: 'Production',
        env: 'prod-global',
        region: 'global-acm',
        version: 'TLS-1.3 / G2',
        owner: 'Bhavana',
        team: 'SecOps',
        repoUrl: 'acm://prod/sso-medcore',
        monthlyCostUsd: 0,
        criticalityScore: 74,
        tags: ['x509', 'ssl', 'digicert'],
        description: 'Customer SSO vanity TLS certificate tracked via Part 19 SSL Watch and rotated under CHG-3005.',
        attestedAt: new Date(now - 1 * day).toISOString(),
        updatedAt: new Date(now - 10 * 3600000).toISOString()
      },
      {
        id: 'CI-011',
        name: 'ec2-ops-gateway-01',
        displayName: 'EC2 OpsCommand Gateway & Bastion Host',
        ciClass: 'Compute Host',
        tier: 'Tier-2 Support',
        lifecycle: 'Maintenance',
        env: 'prod-ap-south-1',
        region: 'ap-south-1a',
        version: 'AmazonLinux-2023',
        owner: 'Misba',
        team: 'Cloud Infra',
        repoUrl: 'tf://opscommand-infra/ec2-gateway',
        monthlyCostUsd: 64,
        criticalityScore: 62,
        tags: ['ec2', 't3.large', 'ebs-83pct'],
        description: 'Internal Linux bastion & log-relay host currently flagged at 83% EBS disk saturation in Part 22.',
        attestedAt: new Date(now - 38 * day).toISOString(),
        updatedAt: new Date(now - 48 * 3600000).toISOString()
      }
    ];
  }

  function buildSeedEdges() {
    return [
      { id: 'REL-01', source: 'svc-api-edge',           target: 'svc-webhook-dispatcher', type: 'ROUTES_TO',     critical: true },
      { id: 'REL-02', source: 'svc-api-edge',           target: 'svc-sso-gateway',        type: 'ROUTES_TO',     critical: true },
      { id: 'REL-03', source: 'svc-api-edge',           target: 'svc-billing-stripe',     type: 'ROUTES_TO',     critical: true },
      { id: 'REL-04', source: 'svc-api-edge',           target: 'svc-sf-sync-bridge',     type: 'ROUTES_TO',     critical: false },
      { id: 'REL-05', source: 'svc-api-edge',           target: 'redis-rl-bom-01',        type: 'DEPENDS_ON',    critical: true },
      { id: 'REL-06', source: 'svc-webhook-dispatcher', target: 'svc-postgres-primary',   type: 'DEPENDS_ON',    critical: true },
      { id: 'REL-07', source: 'svc-webhook-dispatcher', target: 'svc-sf-sync-bridge',     type: 'DEPENDS_ON',    critical: false },
      { id: 'REL-08', source: 'svc-webhook-dispatcher', target: 'eks-prod-ap-south-1',    type: 'RUNS_ON',       critical: true },
      { id: 'REL-09', source: 'svc-sso-gateway',        target: 'eks-prod-ap-south-1',    type: 'RUNS_ON',       critical: true },
      { id: 'REL-10', source: 'svc-sso-gateway',        target: 'cert-sso-medcore',       type: 'SECURED_BY',    critical: false },
      { id: 'REL-11', source: 'svc-billing-stripe',     target: 'svc-postgres-primary',   type: 'DEPENDS_ON',    critical: true },
      { id: 'REL-12', source: 'svc-sf-sync-bridge',     target: 'rds-pg-replica-01',      type: 'DEPENDS_ON',    critical: false },
      { id: 'REL-13', source: 'svc-postgres-primary',   target: 'rds-pg-replica-01',      type: 'REPLICATES_TO', critical: true }
    ];
  }

  function buildDiscoveredCandidates() {
    return [
      {
        id: 'DISC-01',
        source: 'Part 22 AWS Cloud Watch',
        name: 's3-har-vault-ap',
        displayName: 'AWS S3 Telemetry & HAR Archive Bucket',
        ciClass: 'Cache / Queue',
        tier: 'Tier-2 Support',
        env: 'prod-ap-south-1',
        version: 'S3-Standard-IT',
        monthlyCostUsd: 38,
        finding: 'Unregistered S3 bucket storing 1.42 TB of PII-scrubbed HAR & trace snapshots.'
      },
      {
        id: 'DISC-02',
        source: 'Part 26 CAB RFC CHG-3004',
        name: 'pgbouncer-pool-bom',
        displayName: 'HA PgBouncer Transaction Pooler (Mumbai)',
        ciClass: 'Database',
        tier: 'Tier-0 Critical',
        env: 'prod-ap-south-1',
        version: 'pgbouncer-1.23',
        monthlyCostUsd: 95,
        finding: 'Scheduled for deployment Sunday under CHG-3004 — pre-register CI before cutover.'
      },
      {
        id: 'DISC-03',
        source: 'Part 19 SSL Watch',
        name: 'cert-legacy-heritage',
        displayName: 'X.509 TLS Cert — legacy-gateway.heritagebancorp.com',
        ciClass: 'TLS Certificate',
        tier: 'Tier-1 Core',
        env: 'prod-global',
        version: 'TLS-1.2-Legacy',
        monthlyCostUsd: 0,
        finding: 'Expiring in 24 days (Legacy Java 8 intermediate chain) — missing formal CMDB record.'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let cis = buildSeedCis();
  let edges = buildSeedEdges();
  let discovered = buildDiscoveredCandidates();

  const ui = {
    tab: 'registry', // 'registry' | 'relationships' | 'discovery' | 'scorecard'
    search: '',
    classFilter: 'all',
    tierFilter: 'all',
    selectedId: 'CI-002',
    newRelSrc: 'svc-sf-sync-bridge',
    newRelType: 'DEPENDS_ON',
    newRelTgt: 'svc-postgres-primary',
    newRelCrit: true,
    showNewModal: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (cmdb- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('cmdb-styles')) return;
    const style = document.createElement('style');
    style.id = 'cmdb-styles';
    style.textContent = `
      .cmdb-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .cmdb-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .cmdb-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .cmdb-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .cmdb-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .cmdb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .cmdb-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .cmdb-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .cmdb-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .cmdb-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .cmdb-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .cmdb-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .cmdb-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .cmdb-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .cmdb-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .cmdb-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .cmdb-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .cmdb-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .cmdb-workbench { display: grid; grid-template-columns: 365px minmax(0, 1fr); gap: 18px; align-items: start; }
      .cmdb-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .cmdb-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .cmdb-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .cmdb-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .cmdb-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .cmdb-item.st-Degraded { border-left-color: var(--status-crit); }
      .cmdb-item.st-Maintenance { border-left-color: var(--status-warn); }

      .cmdb-live-strip {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 9px;
      }
      .cmdb-live-pill {
        padding: 10px 12px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 3px;
      }
      .cmdb-live-pill small { font-size: 10px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .cmdb-live-pill strong { font-family: var(--font-mono); font-size: 14px; }

      .cmdb-rel-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .cmdb-rel-chip {
        padding: 5px 10px; border-radius: 9px; background: var(--bg-input);
        border: 1px solid var(--border-strong); font-family: var(--font-mono);
        font-size: 11.5px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;
      }
      .cmdb-rel-chip:hover { border-color: var(--accent-primary); color: var(--accent-primary); }

      .cmdb-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .cmdb-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .cmdb-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .cmdb-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }

      .cmdb-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .cmdb-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .cmdb-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .cmdb-input, .cmdb-select, .cmdb-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .cmdb-textarea { min-height: 74px; resize: vertical; line-height: 1.5; }
      .cmdb-input:focus, .cmdb-select:focus, .cmdb-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .cmdb-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .cmdb-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .cmdb-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .cmdb-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .cmdb-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .cmdb-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .cmdb-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .cmdb-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .cmdb-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .cmdb-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .cmdb-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .cmdb-modal-box {
        width: 100%; max-width: 640px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1020px) {
        .cmdb-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .cmdb-wrap { gap: 14px; }
        .cmdb-header { padding: 16px; }
        .cmdb-header h2 { font-size: 17px; }
        .cmdb-toolbar { width: 100%; }
        .cmdb-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .cmdb-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .cmdb-stat { padding: 13px 14px; }
        .cmdb-stat-val { font-size: 20px; }
        .cmdb-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .cmdb-tabs::-webkit-scrollbar { display: none; }
        .cmdb-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .cmdb-split, .cmdb-form-grid { grid-template-columns: 1fr; }
        .cmdb-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LIVE CROSS-HUB TELEMETRY CORRELATOR & GOVERNANCE SCORER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function daysSince(iso) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return 999;
    return Math.max(0, Math.floor((Date.now() - t) / 86400000));
  }

  function getLiveCiContext(ci) {
    const name = ci.name;
    const cases = (window.OpsTickets?.list?.() || []).filter((c) => c.cmdbCi === name && c.status !== 'Resolved');
    const ddSvc = window.OpsDatadog?.getServiceById?.(name) || null;
    const sloFrozen = (window.OpsSLO?.getFrozenServices?.() || []).includes(name);
    const openProblems = (window.OpsProblems?.list?.() || []).filter((p) => p.service === name && p.status !== 'Closed');
    const openChanges = (window.OpsChanges?.list?.() || []).filter((c) => c.service === name && !['Completed', 'Rejected', 'Rolled Back'].includes(c.status));
    const openCves = (window.OpsSecurity?.list?.() || []).filter((v) => v.service === name && v.status !== 'Patched' && v.status !== 'Accepted Risk');

    const upstream = edges.filter((e) => e.target === name);
    const downstream = edges.filter((e) => e.source === name);

    return {
      casesCount: cases.length,
      ddHealth: ddSvc ? (ddSvc.spiking ? 'DEGRADED' : 'HEALTHY') : (ci.lifecycle === 'Degraded' ? 'DEGRADED' : 'NOMINAL'),
      sloFrozen,
      problemsCount: openProblems.length,
      changesCount: openChanges.length,
      cvesCount: openCves.length,
      upstream,
      downstream,
      staleDays: daysSince(ci.attestedAt)
    };
  }

  function computeCmdbQuality() {
    const total = Math.max(1, cis.length);
    const withOwner = cis.filter((c) => Boolean((c.owner || '').trim())).length;
    const freshAttested = cis.filter((c) => daysSince(c.attestedAt) <= 30).length;
    const linked = cis.filter((c) => edges.some((e) => e.source === c.name || e.target === c.name)).length;
    const orphans = cis.filter((c) => !edges.some((e) => e.source === c.name || e.target === c.name));
    const staleList = cis.filter((c) => daysSince(c.attestedAt) > 30);

    const ownerPct = Math.round((withOwner / total) * 100);
    const freshPct = Math.round((freshAttested / total) * 100);
    const linkedPct = Math.round((linked / total) * 100);
    const overall = Math.round(ownerPct * 0.35 + freshPct * 0.35 + linkedPct * 0.30);

    return { overall, ownerPct, freshPct, linkedPct, orphans, staleList };
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE & GLOBAL API: window.OpsCMDB (USED BY PART 31)
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('cmdb_state_v1');
        if (saved && Array.isArray(saved.cis) && saved.cis.length) {
          cis = saved.cis;
          edges = Array.isArray(saved.edges) ? saved.edges : edges;
          discovered = Array.isArray(saved.discovered) ? saved.discovered : discovered;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('cmdb_state_v1', { cis, edges, discovered }, { pinned: true });
    }
    window.OpsBus?.emit('cmdb:updated', {
      totalCis: cis.length,
      totalEdges: edges.length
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

  const OpsCMDB = {
    async ready() { await hydrate(); return { cis: cis.slice(), edges: edges.slice() }; },
    list: () => cis.slice(),
    listEdges: () => edges.slice(),
    getById: (id) => cis.find((c) => c.id === id) || null,
    getByName: (name) => cis.find((c) => c.name === name) || null,
    getUpstream: (name) => edges.filter((e) => e.target === name),
    getDownstream: (name) => edges.filter((e) => e.source === name),
    getQuality: computeCmdbQuality
  };
  window.OpsCMDB = OpsCMDB;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const quality = computeCmdbQuality();
    const tier0Count = cis.filter((c) => c.tier === 'Tier-0 Critical').length;
    const degradedCount = cis.filter((c) => c.lifecycle === 'Degraded').length;
    const totalCost = cis.reduce((a, b) => a + Number(b.monthlyCostUsd || 0), 0);
    const unregisteredDisc = discovered.filter((d) => !cis.some((c) => c.name === d.name));

    const q = ui.search.trim().toLowerCase();
    const visible = cis.filter((c) => {
      if (ui.classFilter !== 'all' && c.ciClass !== ui.classFilter) return false;
      if (ui.tierFilter !== 'all' && c.tier !== ui.tierFilter) return false;
      if (!q) return true;
      return `${c.id} ${c.name} ${c.displayName} ${c.ciClass} ${c.owner} ${c.env} ${(c.tags || []).join(' ')}`.toLowerCase().includes(q);
    });

    let activeCi = cis.find((c) => c.id === ui.selectedId) || visible[0] || cis[0];
    if (activeCi) ui.selectedId = activeCi.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="cmdb-wrap">
        <!-- HEADER -->
        <section class="cmdb-header">
          <div>
            <h2>
              🗄️ CMDB Configuration Item (CI) Registry Explorer
              <span class="cmdb-badge cmdb-b-info">HUB 5 • 1/4 LIVE</span>
              <span class="cmdb-badge ${quality.overall >= 85 ? 'cmdb-b-ok' : 'cmdb-b-warn'}">
                HYGIENE ${quality.overall}%
              </span>
            </h2>
            <p>Authoritative ITIL v4 Configuration Management Database unifying services, databases, K8s clusters, live Hub 2–4 telemetry, and dependency edges.</p>
          </div>
          <div class="cmdb-toolbar">
            <button type="button" class="btn-secondary" id="cmdbExportJsonBtn">⬇ Export .json</button>
            <button type="button" class="btn-secondary" id="cmdbExportCsvBtn">⬇ Export .csv</button>
            <button type="button" class="btn-secondary" id="cmdbAiAuditBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Auditing CMDB...' : '🤖 AI CMDB Governance'}
            </button>
            <button type="button" class="btn-primary" id="cmdbNewBtn" ${isReadOnly ? 'disabled' : ''}>+ Register CI</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="cmdb-stats">
          <div class="cmdb-stat">
            <div class="cmdb-stat-lbl">Registered CIs</div>
            <div class="cmdb-stat-val" style="color:var(--accent-primary);">${cis.length}</div>
            <div class="cmdb-stat-sub">${tier0Count} Tier-0 Critical • ${edges.length} mapped edges</div>
          </div>
          <div class="cmdb-stat">
            <div class="cmdb-stat-lbl">Degraded / Impacted CIs</div>
            <div class="cmdb-stat-val" style="color:${degradedCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${degradedCount}</div>
            <div class="cmdb-stat-sub">${unregisteredDisc.length} shadow CI(s) pending discovery</div>
          </div>
          <div class="cmdb-stat">
            <div class="cmdb-stat-lbl">CMDB Data Quality</div>
            <div class="cmdb-stat-val" style="color:${quality.overall >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${quality.overall}%</div>
            <div class="cmdb-stat-sub">${quality.orphans.length} orphan • ${quality.staleList.length} stale (&gt;30d)</div>
          </div>
          <div class="cmdb-stat">
            <div class="cmdb-stat-lbl">Attributed Monthly Run-Rate</div>
            <div class="cmdb-stat-val">$${totalCost.toLocaleString()}</div>
            <div class="cmdb-stat-sub">Direct cloud &amp; cluster allocation</div>
          </div>
        </section>

        <!-- AI GOVERNANCE BRIEF -->
        ${ui.aiBrief ? `
          <section class="cmdb-card">
            <div class="cmdb-card-head">
              <span>🤖 AI CMDB Hygiene &amp; Critical-Path Audit <span class="cmdb-badge cmdb-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="cmdb-mini-btn" id="cmdbCopyAiBtn">📋 Copy</button>
                <button type="button" class="cmdb-mini-btn" id="cmdbCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="cmdb-card-body">
              <div class="cmdb-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="cmdb-tabs">
          <button type="button" class="cmdb-tab ${ui.tab === 'registry' ? 'active' : ''}" data-cmdb-tab="registry">🗄️ CI Registry (${cis.length})</button>
          <button type="button" class="cmdb-tab ${ui.tab === 'relationships' ? 'active' : ''}" data-cmdb-tab="relationships">🔗 Dependency Matrix (${edges.length})</button>
          <button type="button" class="cmdb-tab ${ui.tab === 'discovery' ? 'active' : ''}" data-cmdb-tab="discovery">📡 Auto-Discovery (${unregisteredDisc.length} New)</button>
          <button type="button" class="cmdb-tab ${ui.tab === 'scorecard' ? 'active' : ''}" data-cmdb-tab="scorecard">📊 Hygiene Scorecard</button>
        </div>

        ${ui.tab === 'registry' ? renderRegistryTab(visible, activeCi, team, isReadOnly) : ''}
        ${ui.tab === 'relationships' ? renderRelationshipsTab(isReadOnly) : ''}
        ${ui.tab === 'discovery' ? renderDiscoveryTab(unregisteredDisc, isReadOnly) : ''}
        ${ui.tab === 'scorecard' ? renderScorecardTab(quality) : ''}
      </div>

      ${ui.showNewModal ? renderNewCiModal(team) : ''}
    `;

    wireEvents(ctx, activeCi, unregisteredDisc, team, user, isReadOnly);
  }

  function renderRegistryTab(visible, activeCi, team, isReadOnly) {
    const live = activeCi ? getLiveCiContext(activeCi) : null;
    return `
      <div class="cmdb-workbench">
        <!-- LEFT: CI LIST -->
        <aside class="cmdb-card">
          <div class="cmdb-card-head">
            <span>📦 Configuration Items (${visible.length})</span>
            <button type="button" class="cmdb-mini-btn" id="cmdbResetBtn" title="Restore demo CMDB">↺</button>
          </div>
          <div class="cmdb-card-body" style="gap:10px;">
            <input type="search" id="cmdbSearchInp" class="cmdb-input" value="${escapeHtml(ui.search)}" placeholder="Search CI name, tag, owner, env..." />
            <div style="display:flex;gap:6px;">
              <select id="cmdbClassSel" class="cmdb-select" style="flex:1;padding:7px 9px;font-size:12px;">
                <option value="all">All Classes</option>
                ${CI_CLASSES.map((c) => `<option value="${escapeHtml(c)}" ${ui.classFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
              <select id="cmdbTierSel" class="cmdb-select" style="flex:1;padding:7px 9px;font-size:12px;">
                <option value="all">All Tiers</option>
                ${CI_TIERS.map((t) => `<option value="${escapeHtml(t)}" ${ui.tierFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:610px;overflow-y:auto;">
              ${visible.map((c) => {
                const tCls = c.tier === 'Tier-0 Critical' ? 'cmdb-b-crit' : c.tier === 'Tier-1 Core' ? 'cmdb-b-warn' : 'cmdb-b-info';
                const lCls = c.lifecycle === 'Degraded' ? 'cmdb-b-crit' : c.lifecycle === 'Maintenance' ? 'cmdb-b-warn' : 'cmdb-b-ok';
                return `
                  <div class="cmdb-item st-${escapeHtml(c.lifecycle)} ${activeCi && c.id === activeCi.id ? 'active' : ''}" data-pick-ci="${escapeHtml(c.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
                      <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(c.name)}</strong>
                      <span class="cmdb-badge ${lCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(c.lifecycle)}</span>
                    </div>
                    <div style="font-size:12.5px;font-weight:700;">${escapeHtml(c.displayName)}</div>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                      <span class="cmdb-badge ${tCls}" style="font-size:9.5px;padding:1px 6px;">${escapeHtml(c.ciClass)}</span>
                      <span>${escapeHtml(c.version)} • 👤 ${escapeHtml(c.owner)}</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">No CIs match your filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: CI INSPECTOR & CROSS-HUB OVERLAY -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeCi && live ? `
            <section class="cmdb-card">
              <div class="cmdb-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeCi.id)} — <code>${escapeHtml(activeCi.name)}</code></span>
                  <span class="cmdb-badge ${activeCi.tier === 'Tier-0 Critical' ? 'cmdb-b-crit' : 'cmdb-b-info'}">${escapeHtml(activeCi.tier)}</span>
                  ${live.sloFrozen ? '<span class="cmdb-badge cmdb-b-crit">❄️ PART 21 SLO FREEZE</span>' : ''}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="cmdb-mini-btn" id="cmdbJumpImpactBtn">🕸️ Part 31 Impact Sim</button>
                  <button type="button" class="cmdb-mini-btn" id="cmdbJumpDdBtn">🐶 Part 16 Signals</button>
                  <button type="button" class="cmdb-mini-btn" id="cmdbJumpCveBtn">🛡️ Part 29 CVEs</button>
                </div>
              </div>
              <div class="cmdb-card-body">
                <div>
                  <h3 style="margin:0 0 5px;font-size:17.5px;">${escapeHtml(activeCi.displayName)}</h3>
                  <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.55;">${escapeHtml(activeCi.description)}</div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                    ${(activeCi.tags || []).map((t) => `<span class="cmdb-badge cmdb-b-muted">#${escapeHtml(t)}</span>`).join('')}
                    <span class="cmdb-badge cmdb-b-info">💰 $${activeCi.monthlyCostUsd}/mo</span>
                    <span class="cmdb-badge ${live.staleDays > 30 ? 'cmdb-b-warn' : 'cmdb-b-ok'}">✓ Attested ${live.staleDays}d ago</span>
                  </div>
                </div>

                <!-- Live Cross-Hub Telemetry Overlay -->
                <div>
                  <strong style="font-size:12px;display:block;margin-bottom:7px;color:var(--text-muted);text-transform:uppercase;">⚡ Live Cross-Hub Operational State</strong>
                  <div class="cmdb-live-strip">
                    <div class="cmdb-live-pill">
                      <small>Datadog Health</small>
                      <strong style="color:${live.ddHealth === 'DEGRADED' ? 'var(--status-crit)' : 'var(--status-ok)'};">${escapeHtml(live.ddHealth)}</strong>
                    </div>
                    <div class="cmdb-live-pill">
                      <small>Open Cases (P07)</small>
                      <strong style="color:${live.casesCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${live.casesCount} active</strong>
                    </div>
                    <div class="cmdb-live-pill">
                      <small>Problems (P24)</small>
                      <strong>${live.problemsCount} open</strong>
                    </div>
                    <div class="cmdb-live-pill">
                      <small>CAB RFCs (P26)</small>
                      <strong>${live.changesCount} active</strong>
                    </div>
                    <div class="cmdb-live-pill">
                      <small>Open CVEs (P29)</small>
                      <strong style="color:${live.cvesCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${live.cvesCount} open</strong>
                    </div>
                  </div>
                </div>

                <!-- Upstream & Downstream Dependencies -->
                <div class="cmdb-split">
                  <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                    <strong style="font-size:12px;display:block;margin-bottom:7px;">⬆️ Upstream Consumers (${live.upstream.length})</strong>
                    <div class="cmdb-rel-chips">
                      ${live.upstream.length ? live.upstream.map((e) => `
                        <button type="button" class="cmdb-rel-chip" data-jump-ci-name="${escapeHtml(e.source)}">
                          ${escapeHtml(e.source)} <span style="color:var(--text-muted);font-size:10px;">${escapeHtml(e.type)}</span>
                        </button>
                      `).join('') : `<span style="font-size:12px;color:var(--text-muted);">Top-level entry CI (no upstream callers).</span>`}
                    </div>
                  </div>
                  <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                    <strong style="font-size:12px;display:block;margin-bottom:7px;">⬇️ Downstream Dependencies (${live.downstream.length})</strong>
                    <div class="cmdb-rel-chips">
                      ${live.downstream.length ? live.downstream.map((e) => `
                        <button type="button" class="cmdb-rel-chip" data-jump-ci-name="${escapeHtml(e.target)}">
                          <span style="color:var(--text-muted);font-size:10px;">${escapeHtml(e.type)}</span> ${escapeHtml(e.target)}
                        </button>
                      `).join('') : `<span style="font-size:12px;color:var(--text-muted);">Leaf CI (no downstream dependencies mapped).</span>`}
                    </div>
                  </div>
                </div>

                <!-- Editable Attributes -->
                <div class="cmdb-form-grid">
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Lifecycle State</label>
                    <select id="cmdbEdLife" class="cmdb-select" ${isReadOnly ? 'disabled' : ''}>
                      ${CI_LIFECYCLES.map((l) => `<option value="${escapeHtml(l)}" ${activeCi.lifecycle === l ? 'selected' : ''}>${escapeHtml(l)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Business Tier</label>
                    <select id="cmdbEdTier" class="cmdb-select" ${isReadOnly ? 'disabled' : ''}>
                      ${CI_TIERS.map((t) => `<option value="${escapeHtml(t)}" ${activeCi.tier === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">CI Technical Owner</label>
                    <select id="cmdbEdOwner" class="cmdb-select" ${isReadOnly ? 'disabled' : ''}>
                      ${team.map((t) => `<option value="${escapeHtml(t)}" ${activeCi.owner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Deployed Version / Spec</label>
                    <input type="text" id="cmdbEdVer" class="cmdb-input" style="font-family:var(--font-mono);" value="${escapeHtml(activeCi.version)}" ${isReadOnly ? 'readonly' : ''} />
                  </div>
                </div>

                <!-- Action Footer -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="cmdbAttestBtn" ${isReadOnly ? 'disabled' : ''}>✅ Attest CI Fresh</button>
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="cmdbSpawnCaseBtn" ${isReadOnly ? 'disabled' : ''}>🎫 Spawn CI Case</button>
                  </div>
                  <button type="button" class="btn-primary" id="cmdbSaveCiBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save CI Record</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderRelationshipsTab(isReadOnly) {
    const names = cis.map((c) => c.name);
    return `
      <section class="cmdb-card">
        <div class="cmdb-card-head">
          <span>🔗 CMDB Dependency &amp; Relationship Matrix (${edges.length} edges)</span>
          <button type="button" class="cmdb-mini-btn" id="cmdbJumpImpactBtn2">🕸️ Visualize in Part 31 Impact Graph</button>
        </div>
        <div class="cmdb-card-body">
          ${!isReadOnly ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:11px 13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <select id="cmdbRelSrcSel" class="cmdb-select" style="flex:1;min-width:170px;">
                ${names.map((n) => `<option value="${escapeHtml(n)}" ${ui.newRelSrc === n ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
              </select>
              <select id="cmdbRelTypeSel" class="cmdb-select" style="width:auto;">
                ${REL_TYPES.map((rt) => `<option value="${rt}" ${ui.newRelType === rt ? 'selected' : ''}>${rt}</option>`).join('')}
              </select>
              <select id="cmdbRelTgtSel" class="cmdb-select" style="flex:1;min-width:170px;">
                ${names.map((n) => `<option value="${escapeHtml(n)}" ${ui.newRelTgt === n ? 'selected' : ''}>${escapeHtml(n)}</option>`).join('')}
              </select>
              <label class="checkbox-inline" style="font-size:12px;">
                <input type="checkbox" id="cmdbRelCritChk" ${ui.newRelCrit ? 'checked' : ''} />
                <span>Hard Dependency</span>
              </label>
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="cmdbAddRelBtn">+ Link CIs</button>
            </div>
          ` : ''}

          <div class="cmdb-table-wrap">
            <table class="cmdb-table">
              <thead>
                <tr><th>ID</th><th>Source CI (Consumer)</th><th>Relationship</th><th>Target CI (Provider)</th><th>Impact Type</th><th style="text-align:right;">Action</th></tr>
              </thead>
              <tbody>
                ${edges.map((e) => `
                  <tr>
                    <td style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">${escapeHtml(e.id)}</td>
                    <td><strong><code>${escapeHtml(e.source)}</code></strong></td>
                    <td><span class="cmdb-badge cmdb-b-info">${escapeHtml(e.type)}</span></td>
                    <td><strong><code>${escapeHtml(e.target)}</code></strong></td>
                    <td><span class="cmdb-badge ${e.critical ? 'cmdb-b-crit' : 'cmdb-b-muted'}">${e.critical ? 'HARD (BLAST)' : 'SOFT'}</span></td>
                    <td style="text-align:right;">
                      ${!isReadOnly ? `<button type="button" class="cmdb-mini-btn" style="padding:4px 8px;font-size:11px;" data-del-rel="${escapeHtml(e.id)}">🗑️</button>` : '—'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderDiscoveryTab(unregisteredDisc, isReadOnly) {
    return `
      <section class="cmdb-card">
        <div class="cmdb-card-head">
          <span>📡 Live Hub Auto-Discovery &amp; Shadow CI Reconciliation</span>
          <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="cmdbRunDiscoveryBtn">⚡ Scan Live Hub 3 &amp; Hub 4 Modules</button>
        </div>
        <div class="cmdb-card-body">
          <p style="margin:0;font-size:13px;color:var(--text-secondary);">
            Auto-discovery cross-checks Part 16 Datadog services, Part 19 SSL endpoints, Part 22 AWS/K8s resources, and Part 26 CAB RFCs to uncover unregistered shadow assets.
          </p>
          ${unregisteredDisc.length ? unregisteredDisc.map((d) => `
            <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);border-left:4px solid var(--status-warn);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <div style="flex:1;min-width:240px;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                  <strong><code>${escapeHtml(d.name)}</code></strong>
                  <span class="cmdb-badge cmdb-b-warn">UNREGISTERED SHADOW CI</span>
                  <span class="cmdb-badge cmdb-b-info">${escapeHtml(d.ciClass)}</span>
                  <span class="cmdb-badge cmdb-b-muted">via ${escapeHtml(d.source)}</span>
                </div>
                <strong style="font-size:14px;display:block;">${escapeHtml(d.displayName)}</strong>
                <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${escapeHtml(d.finding)}</div>
              </div>
              <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-adopt-disc="${escapeHtml(d.id)}" ${isReadOnly ? 'disabled' : ''}>
                📥 Register in CMDB
              </button>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:30px;">
              <div style="font-size:28px;margin-bottom:6px;">✅</div>
              <strong>100% Discovery Coverage</strong>
              <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">Every discovered service, database, and certificate across Hubs 2–4 is formally registered in the CMDB.</p>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderScorecardTab(quality) {
    const byClass = CI_CLASSES.map((cls) => ({
      cls,
      count: cis.filter((c) => c.ciClass === cls).length
    })).filter((x) => x.count > 0);

    return `
      <div class="cmdb-split">
        <section class="cmdb-card">
          <div class="cmdb-card-head">
            <span>📊 ITIL v4 CMDB Data Quality Scorecard</span>
            <span class="cmdb-badge ${quality.overall >= 85 ? 'cmdb-b-ok' : 'cmdb-b-warn'}">${quality.overall}% OVERALL</span>
          </div>
          <div class="cmdb-card-body">
            ${[
              ['Owner Attribution Completeness', quality.ownerPct, 'Every CI has an accountable Product/SRE owner'],
              ['30-Day Freshness Attestation', quality.freshPct, `${quality.staleList.length} CI(s) overdue for verification (>30d)`],
              ['Dependency Relationship Coverage', quality.linkedPct, `${quality.orphans.length} orphan CI(s) with zero mapped edges`]
            ].map(([lbl, pct, sub]) => `
              <div class="cmdb-bar-row">
                <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                  <strong>${lbl}</strong>
                  <span style="font-family:var(--font-mono);font-weight:700;color:${pct >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${pct}%</span>
                </div>
                <div class="cmdb-bar-track"><div class="cmdb-bar-fill" style="width:${pct}%;background:${pct >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};"></div></div>
                <div style="font-size:11.5px;color:var(--text-muted);">${sub}</div>
              </div>
            `).join('')}

            ${quality.orphans.length || quality.staleList.length ? `
              <div style="padding:11px 13px;border-radius:11px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.36);font-size:12px;">
                <strong>⚠️ Governance Action Items:</strong>
                ${quality.orphans.map((o) => `<div style="margin-top:4px;">• Orphan CI <code>${escapeHtml(o.name)}</code> has 0 relationships — map dependencies in the Dependency Matrix tab.</div>`).join('')}
                ${quality.staleList.map((s) => `<div style="margin-top:4px;">• Stale CI <code>${escapeHtml(s.name)}</code> last attested ${daysSince(s.attestedAt)} days ago — open in Registry and click Attest CI Fresh.</div>`).join('')}
              </div>
            ` : ''}
          </div>
        </section>

        <section class="cmdb-card">
          <div class="cmdb-card-head">
            <span>🧩 CI Class Distribution &amp; Monthly Cost</span>
            <span class="cmdb-badge cmdb-b-info">${cis.length} Total CIs</span>
          </div>
          <div class="cmdb-card-body">
            ${byClass.map((b) => {
              const pct = Math.round((b.count / Math.max(1, cis.length)) * 100);
              const cost = cis.filter((c) => c.ciClass === b.cls).reduce((acc, x) => acc + Number(x.monthlyCostUsd || 0), 0);
              return `
                <div class="cmdb-bar-row">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                    <strong>${escapeHtml(b.cls)}</strong>
                    <span style="font-family:var(--font-mono);">${b.count} CI(s) • <strong>$${cost.toLocaleString()}/mo</strong></span>
                  </div>
                  <div class="cmdb-bar-track"><div class="cmdb-bar-fill" style="width:${Math.max(8, pct)}%;background:var(--accent-gradient);"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderNewCiModal(team) {
    return `
      <div class="modal-backdrop" id="cmdbModalBackdrop">
        <div class="cmdb-modal-box">
          <div class="cmdb-card-head">
            <span>+ Register New Configuration Item (CI)</span>
            <button type="button" class="icon-btn" id="cmdbCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div class="cmdb-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Technical CI Name (slug) *</label>
                <input type="text" id="cmdbNName" class="cmdb-input" style="font-family:var(--font-mono);" placeholder="e.g. svc-notification-worker" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Display Name *</label>
                <input type="text" id="cmdbNDisp" class="cmdb-input" placeholder="e.g. Email & Slack Notification Worker" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">CI Class</label>
                <select id="cmdbNClass" class="cmdb-select">
                  ${CI_CLASSES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Criticality Tier</label>
                <select id="cmdbNTier" class="cmdb-select">
                  ${CI_TIERS.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Owner</label>
                <select id="cmdbNOwner" class="cmdb-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Version &amp; Monthly Cost ($)</label>
                <div style="display:flex;gap:8px;">
                  <input type="text" id="cmdbNVer" class="cmdb-input" value="v1.0.0" style="flex:1;font-family:var(--font-mono);" />
                  <input type="number" id="cmdbNCost" class="cmdb-input" value="120" min="0" style="width:92px;" />
                </div>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Description *</label>
              <textarea id="cmdbNDesc" class="cmdb-textarea" placeholder="Role in architecture, customer impact, and key dependencies..."></textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="cmdbCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="cmdbSaveNewBtn">Register CI</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeCi, unregisteredDisc, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-cmdb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.cmdbTab; renderUI(ctx); });
    });

    // Header Actions
    q('cmdbNewBtn')?.addEventListener('click', () => { if (!isReadOnly) { ui.showNewModal = true; renderUI(ctx); } });

    q('cmdbExportJsonBtn')?.addEventListener('click', () => {
      downloadFile(JSON.stringify({ schema: 'ops360-cmdb-v1', exportedAt: new Date().toISOString(), cis, edges }, null, 2), `ops360-cmdb-registry-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast(`Exported ${cis.length} CIs & ${edges.length} relationships to JSON.`);
    });

    q('cmdbExportCsvBtn')?.addEventListener('click', () => {
      const head = 'CI ID,Name,Display Name,Class,Tier,Lifecycle,Env,Version,Owner,Monthly USD,Last Attested\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = cis.map((c) => [c.id, c.name, c.displayName, c.ciClass, c.tier, c.lifecycle, c.env, c.version, c.owner, c.monthlyCostUsd, c.attestedAt].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-cmdb-assets-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${cis.length} CMDB CIs to CSV.`);
    });

    q('cmdbAiAuditBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const qual = computeCmdbQuality();
        const ciLines = cis.map((c) => `${c.name} [${c.ciClass} | ${c.tier} | ${c.lifecycle} | ${c.version}] owner=${c.owner}`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as an ITIL v4 Configuration Manager advising Team Lead Dayanidhi.\n\nCMDB HYGIENE: ${qual.overall}% (Orphans: ${qual.orphans.map((o) => o.name).join(', ') || 'None'}; Stale >30d: ${qual.staleList.map((s) => s.name).join(', ') || 'None'})\n\nREGISTERED CIs:\n${ciLines}\n\nProvide: (1) Single-Point-of-Failure Risk across these CIs, (2) Top 2 CMDB Governance Fixes this week, and (3) Shadow Asset Reconciliation recommendation.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('cmdbCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI CMDB Governance Brief.');
    });
    q('cmdbCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Registry Filters & Pickers
    q('cmdbSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#cmdbSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('cmdbClassSel')?.addEventListener('change', (e) => { ui.classFilter = e.target.value; renderUI(ctx); });
    q('cmdbTierSel')?.addEventListener('change', (e) => { ui.tierFilter = e.target.value; renderUI(ctx); });

    q('cmdbResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default CMDB Registry'))) return;
      cis = buildSeedCis();
      edges = buildSeedEdges();
      discovered = buildDiscoveredCandidates();
      ui.selectedId = cis[1].id;
      await persist();
      ctx.toast('Restored default CMDB CI registry.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-ci]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedId = el.dataset.pickCi; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-jump-ci-name]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = cis.find((c) => c.name === btn.dataset.jumpCiName);
        if (hit) { ui.selectedId = hit.id; renderUI(ctx); }
      });
    });

    // Cross-module jumps
    const openImpact = () => {
      if (activeCi) localStorage.setItem('ops360_impact_ci', activeCi.name);
      window.OpsModules?.open('itil-impact-graph');
    };
    q('cmdbJumpImpactBtn')?.addEventListener('click', openImpact);
    q('cmdbJumpImpactBtn2')?.addEventListener('click', openImpact);
    q('cmdbJumpDdBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id || 'obs-datadog-dash';
      window.OpsModules?.open(id);
    });
    q('cmdbJumpCveBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-cve-security'));

    // Edit & Attest CI
    q('cmdbSaveCiBtn')?.addEventListener('click', async () => {
      if (!activeCi || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Update CMDB CI Record'))) return;
      activeCi.lifecycle = q('cmdbEdLife')?.value || activeCi.lifecycle;
      activeCi.tier = q('cmdbEdTier')?.value || activeCi.tier;
      activeCi.owner = q('cmdbEdOwner')?.value || activeCi.owner;
      activeCi.version = (q('cmdbEdVer')?.value || activeCi.version).trim();
      activeCi.updatedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('cmdb:ci_updated', `Updated CMDB CI ${activeCi.name} (${activeCi.lifecycle}, ${activeCi.version}, owner=${activeCi.owner}).`, 'info');
      ctx.toast(`Saved CMDB CI ${activeCi.name}!`);
      renderUI(ctx);
    });

    q('cmdbAttestBtn')?.addEventListener('click', async () => {
      if (!activeCi || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Attest CMDB CI'))) return;
      activeCi.attestedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('cmdb:ci_attested', `${user.name} attested CMDB CI ${activeCi.name} as current.`, 'info');
      ctx.toast(`✅ Attested ${activeCi.name} fresh (0d ago)!`);
      renderUI(ctx);
    });

    q('cmdbSpawnCaseBtn')?.addEventListener('click', async () => {
      if (!activeCi || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn CMDB Review Case'))) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const created = await window.OpsTickets.create({
        itilType: 'Incident',
        subject: `[CMDB ${activeCi.id}] Operational Review for ${activeCi.name} (${activeCi.version})`,
        description: `Spawned from Part 30 CMDB CI Registry.\nCI: ${activeCi.displayName} (${activeCi.ciClass} / ${activeCi.tier})\nEnv: ${activeCi.env}\nLifecycle: ${activeCi.lifecycle}`,
        accountName: 'Internal Platform Governance',
        contactName: activeCi.owner,
        priority: activeCi.tier === 'Tier-0 Critical' ? 'P1' : 'P2',
        status: 'Working',
        queue: 'L3 Engineering Bridge',
        owner: activeCi.owner,
        cmdbCi: activeCi.name,
        origin: 'CMDB Registry',
        tags: ['cmdb', activeCi.name]
      });
      ctx.toast(`🎫 Spawned Salesforce Case #${created.caseNumber} for ${activeCi.name}!`);
    });

    // Relationship Matrix Tab
    q('cmdbRelSrcSel')?.addEventListener('change', (e) => { ui.newRelSrc = e.target.value; });
    q('cmdbRelTypeSel')?.addEventListener('change', (e) => { ui.newRelType = e.target.value; });
    q('cmdbRelTgtSel')?.addEventListener('change', (e) => { ui.newRelTgt = e.target.value; });
    q('cmdbRelCritChk')?.addEventListener('change', (e) => { ui.newRelCrit = e.target.checked; });

    q('cmdbAddRelBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Add CMDB Dependency Edge'))) return;
      const src = q('cmdbRelSrcSel')?.value;
      const type = q('cmdbRelTypeSel')?.value || 'DEPENDS_ON';
      const tgt = q('cmdbRelTgtSel')?.value;
      if (!src || !tgt || src === tgt) {
        ctx.toast('Choose two different CIs to link.');
        return;
      }
      if (edges.some((e) => e.source === src && e.target === tgt && e.type === type)) {
        ctx.toast('That exact CI relationship already exists.');
        return;
      }
      edges.unshift({
        id: 'REL-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
        source: src,
        target: tgt,
        type,
        critical: Boolean(q('cmdbRelCritChk')?.checked)
      });
      await persist();
      window.OpsGuard?.log('cmdb:edge_added', `Linked CMDB edge ${src} --[${type}]--> ${tgt}.`, 'info');
      ctx.toast(`Linked ${src} ${type} ${tgt}!`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-rel]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Delete CMDB Edge'))) return;
        edges = edges.filter((e) => e.id !== btn.dataset.delRel);
        await persist();
        ctx.toast('Removed CI dependency edge.');
        renderUI(ctx);
      });
    });

    // Discovery Tab
    q('cmdbRunDiscoveryBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Run CMDB Auto-Discovery'))) return;
      let foundNew = 0;
      const knownNames = new Set([...cis.map((c) => c.name), ...discovered.map((d) => d.name)]);
      // Scan live cloud resources from Part 22 if loaded
      (window.OpsInfra?.listCloud?.() || []).forEach((res) => {
        if (!knownNames.has(res.id)) {
          discovered.unshift({
            id: 'DISC-' + Date.now().toString(36),
            source: 'Part 22 Live Cloud Scan',
            name: res.id,
            displayName: `${res.type} (${res.sku})`,
            ciClass: /rds|postgres/i.test(res.type) ? 'Database' : /redis|s3/i.test(res.type) ? 'Cache / Queue' : 'Compute Host',
            tier: 'Tier-1 Core',
            env: `prod-${res.region}`,
            version: res.sku,
            monthlyCostUsd: res.monthlyUsd || 0,
            finding: res.note || 'Detected via live AWS resource scan.'
          });
          knownNames.add(res.id);
          foundNew++;
        }
      });
      await persist();
      ctx.toast(foundNew ? `📡 Discovery found +${foundNew} new shadow CI(s)!` : '📡 Discovery scan completed — shadow queue is up to date.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-adopt-disc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Adopt Discovered CMDB CI'))) return;
        const d = unregisteredDisc.find((x) => x.id === btn.dataset.adoptDisc);
        if (!d) return;
        const created = {
          id: 'CI-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
          name: d.name,
          displayName: d.displayName,
          ciClass: d.ciClass,
          tier: d.tier,
          lifecycle: 'Production',
          env: d.env,
          region: d.env,
          version: d.version,
          owner: user.name,
          team: 'Platform Ops',
          repoUrl: 'discovered://auto',
          monthlyCostUsd: d.monthlyCostUsd || 0,
          criticalityScore: d.tier === 'Tier-0 Critical' ? 92 : 76,
          tags: ['auto-discovered', d.ciClass.toLowerCase().replace(/\s+/g, '-')],
          description: d.finding,
          attestedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        cis.unshift(created);
        ui.selectedId = created.id;
        ui.tab = 'registry';
        await persist();
        window.OpsGuard?.log('cmdb:ci_discovered', `Adopted auto-discovered CI ${created.name} (${created.id}) into CMDB.`, 'info');
        ctx.toast(`📥 Registered ${created.name} (${created.id}) in CMDB!`);
        renderUI(ctx);
      });
    });

    // New CI Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('cmdbCloseModalBtn')?.addEventListener('click', closeMod);
    q('cmdbCancelModalBtn')?.addEventListener('click', closeMod);
    q('cmdbModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'cmdbModalBackdrop') closeMod(); });

    q('cmdbSaveNewBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Register CMDB CI'))) return;
      const name = (q('cmdbNName')?.value || '').trim().toLowerCase().replace(/\s+/g, '-');
      const disp = (q('cmdbNDisp')?.value || '').trim();
      const desc = (q('cmdbNDesc')?.value || '').trim();
      if (!name || !disp || !desc) {
        ctx.toast('Technical CI Name, Display Name, and Description are required.');
        return;
      }
      if (cis.some((c) => c.name === name)) {
        ctx.toast(`CI "${name}" already exists in CMDB.`);
        return;
      }
      const tier = q('cmdbNTier')?.value || 'Tier-1 Core';
      const created = {
        id: 'CI-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
        name,
        displayName: disp,
        ciClass: q('cmdbNClass')?.value || 'Microservice',
        tier,
        lifecycle: 'Production',
        env: 'prod-ap-south-1',
        region: 'ap-south-1',
        version: (q('cmdbNVer')?.value || 'v1.0.0').trim(),
        owner: q('cmdbNOwner')?.value || user.name,
        team: 'Product Engineering',
        repoUrl: `git://opscommand/${name}`,
        monthlyCostUsd: Math.max(0, Number(q('cmdbNCost')?.value || 0)),
        criticalityScore: tier === 'Tier-0 Critical' ? 95 : tier === 'Tier-1 Core' ? 82 : 65,
        tags: ['registered', (q('cmdbNClass')?.value || 'service').toLowerCase()],
        description: desc,
        attestedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      cis.unshift(created);
      await persist();
      window.OpsGuard?.log('cmdb:ci_registered', `Registered new CMDB CI ${created.id}: ${created.name} (${created.tier}).`, 'info');
      ui.showNewModal = false;
      ui.selectedId = created.id;
      ui.tab = 'registry';
      ctx.toast(`Registered CMDB CI ${created.id} (${created.name})!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 30 MANIFEST ID)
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