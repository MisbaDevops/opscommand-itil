/* ==========================================================================
   PART 17: OpsCommand 360 — Log Pattern & Anomaly Clusterer (Hub 3)
   File: js/obs-log-cluster.js
   Exposes: window.OpsLogs (Log Store, Pattern Fingerprinter & Watcher Engine)
   Registers: Auto-matches Part 17 manifest ID (fallback: 'obs-log-cluster')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '17')?.id) ||
    'obs-log-cluster';
  const VAULT_NS = 'obs_log_cluster';

  const SERVICES = [
    'svc-webhook-dispatcher',
    'svc-sso-gateway',
    'svc-postgres-primary',
    'svc-api-edge',
    'svc-billing-stripe',
    'svc-sf-sync-bridge'
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED PRODUCTION LOG STREAM, WATCHER RULES & RAW INGEST SAMPLES
     ------------------------------------------------------------------------ */
  function buildSeedLogs() {
    const now = Date.now();
    const m = 60000;
    const raw = [
      // Webhook 504 + HikariCP Storm (Case #00491822 / v4.12.3)
      { ago: 2,  level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-01', traceId: 'dd-trace-9f8a7c412', status: 504, latencyMs: 30014, message: 'HikariPool-1 - Connection is not available, request timed out after 30014ms (active=100, idle=0, waiting=48) tenant=acme_fintech_prod invoice=INV-88412' },
      { ago: 3,  level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-02', traceId: 'dd-trace-9f8a7c419', status: 504, latencyMs: 30008, message: 'HikariPool-1 - Connection is not available, request timed out after 30008ms (active=100, idle=0, waiting=52) tenant=acme_fintech_prod invoice=INV-88419' },
      { ago: 4,  level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-01', traceId: 'dd-trace-9f8a7c422', status: 503, latencyMs: 4120,  message: 'CIRCUIT_BREAKER_OPEN for downstream=webhook-delivery-pool failureRate=68.4% retryAfterSec=60 build=v4.12.3' },
      { ago: 6,  level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-02', traceId: 'dd-trace-9f8a7c428', status: 504, latencyMs: 30021, message: 'HikariPool-1 - Connection is not available, request timed out after 30021ms (active=100, idle=0, waiting=61) tenant=acme_fintech_prod invoice=INV-88425' },
      { ago: 7,  level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-eu-01',  traceId: 'dd-trace-9f8a7c431', status: 504, latencyMs: 30005, message: 'HikariPool-1 - Connection is not available, request timed out after 30005ms (active=99, idle=0, waiting=37) tenant=nordic_freight_prod invoice=INV-88431' },
      { ago: 9,  level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-01', traceId: 'dd-trace-9f8a7c439', status: 503, latencyMs: 3890,  message: 'CIRCUIT_BREAKER_OPEN for downstream=webhook-delivery-pool failureRate=71.2% retryAfterSec=60 build=v4.12.3' },
      { ago: 12, level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-02', traceId: 'dd-trace-9f8a7c445', status: 504, latencyMs: 30019, message: 'HikariPool-1 - Connection is not available, request timed out after 30019ms (active=100, idle=0, waiting=44) tenant=acme_fintech_prod invoice=INV-88440' },
      { ago: 15, level: 'WARN',  service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-01', traceId: 'dd-trace-9f8a7c451', status: 200, latencyMs: 4820,  message: 'Slow webhook delivery detected durationMs=4820 target=https://hooks.acmefintech.com/v1/settle attempt=2' },
      { ago: 22, level: 'INFO',  service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-01', traceId: 'dd-trace-9f8a7c499', status: 200, latencyMs: 142,   message: 'Deployment rollout completed service=svc-webhook-dispatcher version=v4.12.3 maxPoolSize=100' },

      // Okta SAML 401 Loop (Case #00491825 / Kinetix Health)
      { ago: 5,  level: 'ERROR', service: 'svc-sso-gateway', host: 'sso-edge-01', traceId: 'dd-trace-3a1c8e901', status: 401, latencyMs: 214, message: 'SAML_NAMEID_FORMAT_MISMATCH expected=emailAddress received=unspecified user=rmehta@kinetixhealth.io ip=103.42.118.21' },
      { ago: 10, level: 'ERROR', service: 'svc-sso-gateway', host: 'sso-edge-02', traceId: 'dd-trace-3a1c8e914', status: 401, latencyMs: 198, message: 'SAML_NAMEID_FORMAT_MISMATCH expected=emailAddress received=unspecified user=dr.patel@kinetixhealth.io ip=103.42.118.44' },
      { ago: 16, level: 'ERROR', service: 'svc-sso-gateway', host: 'sso-edge-01', traceId: 'dd-trace-3a1c8e922', status: 401, latencyMs: 231, message: 'SAML_NAMEID_FORMAT_MISMATCH expected=emailAddress received=unspecified user=nurse.rao@kinetixhealth.io ip=103.42.118.89' },
      { ago: 24, level: 'WARN',  service: 'svc-sso-gateway', host: 'sso-edge-02', traceId: 'dd-trace-3a1c8e950', status: 302, latencyMs: 92,  message: 'Redirect loop guard triggered count=5 tenant=kinetix_health_prod idp=okta-enterprise' },

      // Postgres Primary Saturation & Slow Locks
      { ago: 3,  level: 'WARN',  service: 'svc-postgres-primary', host: 'rds-pg-primary-bom', traceId: 'dd-trace-9f8a7c412', status: 200, latencyMs: 2840, message: 'Slow SQL query durationMs=2840 table=webhook_deliveries lockWaitMs=1920 activeConnections=86%' },
      { ago: 8,  level: 'WARN',  service: 'svc-postgres-primary', host: 'rds-pg-primary-bom', traceId: 'dd-trace-9f8a7c428', status: 200, latencyMs: 3110, message: 'Slow SQL query durationMs=3110 table=webhook_deliveries lockWaitMs=2210 activeConnections=88%' },
      { ago: 14, level: 'WARN',  service: 'svc-postgres-primary', host: 'rds-pg-primary-bom', traceId: 'dd-trace-9f8a7c445', status: 200, latencyMs: 2690, message: 'Slow SQL query durationMs=2690 table=webhook_deliveries lockWaitMs=1780 activeConnections=84%' },
      { ago: 29, level: 'INFO',  service: 'svc-postgres-primary', host: 'rds-pg-replica-01',  traceId: 'dd-trace-pg-chk-01', status: 200, latencyMs: 14,   message: 'Streaming replication lag nominal lagMs=14 walOffset=0/4A82C100' },

      // Envoy API Edge 429 & 504 Upstream Reset
      { ago: 6,  level: 'WARN',  service: 'svc-api-edge', host: 'envoy-ap-01', traceId: 'dd-trace-429-881', status: 429, latencyMs: 19, message: 'RATE_LIMIT_EXCEEDED tenant=cloudscale_retail observedRpm=488 limitRpm=120 path=/v2/orders/batch-sync ip=52.66.114.20' },
      { ago: 11, level: 'WARN',  service: 'svc-api-edge', host: 'envoy-ap-01', traceId: 'dd-trace-429-889', status: 429, latencyMs: 16, message: 'RATE_LIMIT_EXCEEDED tenant=cloudscale_retail observedRpm=512 limitRpm=120 path=/v2/orders/batch-sync ip=52.66.114.21' },
      { ago: 18, level: 'ERROR', service: 'svc-api-edge', host: 'envoy-ap-01', traceId: 'dd-trace-9f8a7c412', status: 504, latencyMs: 30004, message: 'upstream_reset_before_response_started cluster=svc-webhook-dispatcher responseFlags=UT pop=BOM-02' },
      { ago: 25, level: 'INFO',  service: 'svc-api-edge', host: 'envoy-eu-01', traceId: 'dd-trace-edge-ok',  status: 200, latencyMs: 84, message: 'Health probe succeeded pop=FRA-01 activeUpstreams=12/12' },

      // Billing & Salesforce Sync
      { ago: 19, level: 'WARN',  service: 'svc-billing-stripe', host: 'bill-worker-01', traceId: 'dd-trace-bil-771', status: 409, latencyMs: 318, message: 'Duplicate Stripe proration event ignored idempotencyKey=idem_9182a44c tenant=vertex_logistics' },
      { ago: 27, level: 'INFO',  service: 'svc-sf-sync-bridge', host: 'sf-sync-01',     traceId: 'dd-trace-sf-210',  status: 200, latencyMs: 165, message: 'Salesforce Case Feed delta synced records=42 queue=L2_Product_Support' },
      { ago: 34, level: 'INFO',  service: 'svc-sf-sync-bridge', host: 'sf-sync-02',     traceId: 'dd-trace-sf-204',  status: 200, latencyMs: 149, message: 'Salesforce Case Feed delta synced records=38 queue=API_Integrations' }
    ];

    return raw.map((r, idx) => ({
      id: `LOG-${9000 + idx}`,
      ts: new Date(now - r.ago * m).toISOString(),
      level: r.level,
      service: r.service,
      host: r.host,
      traceId: r.traceId,
      status: r.status,
      latencyMs: r.latencyMs,
      message: r.message
    }));
  }

  function buildSeedWatchers() {
    return [
      {
        id: 'WCH-01',
        name: 'HikariCP Pool Exhaustion Watch',
        pattern: 'HikariPool.*Connection is not available',
        service: 'svc-webhook-dispatcher',
        severity: 'P0',
        threshold: 3,
        enabled: true
      },
      {
        id: 'WCH-02',
        name: 'SAML NameID Mismatch Spike',
        pattern: 'SAML_NAMEID_FORMAT_MISMATCH',
        service: 'svc-sso-gateway',
        severity: 'P1',
        threshold: 2,
        enabled: true
      },
      {
        id: 'WCH-03',
        name: 'Circuit Breaker Open State',
        pattern: 'CIRCUIT_BREAKER_OPEN',
        service: 'all',
        severity: 'P0',
        threshold: 2,
        enabled: true
      },
      {
        id: 'WCH-04',
        name: 'Customer API 429 Burst Detector',
        pattern: 'RATE_LIMIT_EXCEEDED',
        service: 'svc-api-edge',
        severity: 'P2',
        threshold: 2,
        enabled: true
      }
    ];
  }

  const RAW_INGEST_SAMPLES = {
    hikari_stack: {
      label: '☕ Spring Boot HikariCP Stack Trace',
      text: `2026-12-09T11:10:02.114Z ERROR [svc-webhook-dispatcher] trace=dd-trace-9f8a7c901 HikariPool-1 - Connection is not available, request timed out after 30012ms tenant=acme_fintech_prod contact=priya.nair@acmefintech.com
2026-12-09T11:10:04.402Z ERROR [svc-webhook-dispatcher] trace=dd-trace-9f8a7c904 java.sql.SQLTransientConnectionException: HikariPool-1 - Connection is not available after 30009ms Authorization: Bearer sk-live-9876543210abcdef123456
2026-12-09T11:10:08.990Z WARN [svc-postgres-primary] trace=dd-trace-9f8a7c904 Slow SQL query durationMs=3410 table=webhook_deliveries lockWaitMs=2490 activeConnections=91%`
    },
    k8s_oom: {
      label: '☸️ Kubernetes OOMKilled + Envoy 502',
      text: `{"timestamp":"2026-12-09T11:14:12Z","level":"ERROR","service":"svc-api-edge","host":"envoy-ap-02","status":502,"latencyMs":1204,"traceId":"dd-trace-oom-401","message":"upstream_reset_before_response_started pod=webhook-worker-7f9b8c-x2k9 reason=OOMKilled exitCode=137"}
{"timestamp":"2026-12-09T11:14:15Z","level":"ERROR","service":"svc-api-edge","host":"envoy-ap-02","status":502,"latencyMs":1188,"traceId":"dd-trace-oom-402","message":"upstream_reset_before_response_started pod=webhook-worker-7f9b8c-m4p1 reason=OOMKilled exitCode=137"}
{"timestamp":"2026-12-09T11:14:19Z","level":"WARN","service":"svc-webhook-dispatcher","host":"k8s-node-bom-04","status":503,"latencyMs":420,"traceId":"dd-trace-oom-403","message":"Pod CrashLoopBackOff restarts=6 memoryLimitMi=2048 rssMi=2047"}`
    },
    okta_jwt: {
      label: '🔐 Okta SAML / JWT Auth Failures',
      text: `2026-12-09T11:18:01Z ERROR [svc-sso-gateway] trace=dd-trace-3a1c8e980 SAML_NAMEID_FORMAT_MISMATCH expected=emailAddress received=unspecified user=ops.admin@kinetixhealth.io ip=103.42.118.92
2026-12-09T11:18:06Z ERROR [svc-sso-gateway] trace=dd-trace-3a1c8e985 JWT_SIGNATURE_EXPIRED kid=okta-key-2024 issuer=https://medcore.okta.com user=sec@medcoreglobal.io`
    }
  };

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let tailTimer = null;
  let logs = buildSeedLogs();
  let watchers = buildSeedWatchers();

  const ui = {
    tab: 'patterns', // 'patterns' | 'explorer' | 'ingest' | 'watchers'
    query: '',
    levelFilter: 'all', // 'all' | 'ERROR' | 'WARN' | 'INFO'
    serviceFilter: 'all',
    selectedPatternKey: '',
    expandedLogId: '',
    liveTail: false,
    ingestText: '',
    ingestService: 'svc-webhook-dispatcher',
    ingestScrub: true,
    aiBusy: false,
    aiBrief: null,
    showNewWatcher: false
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (lgc- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('lgc-styles')) return;
    const style = document.createElement('style');
    style.id = 'lgc-styles';
    style.textContent = `
      .lgc-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .lgc-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .lgc-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .lgc-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .lgc-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .lgc-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .lgc-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .lgc-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .lgc-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .lgc-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .lgc-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .lgc-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .lgc-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .lgc-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .lgc-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .lgc-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .lgc-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .lgc-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }

      /* Pattern Cards */
      .lgc-pat-list { display: flex; flex-direction: column; gap: 12px; }
      .lgc-pat-card {
        padding: 16px 18px; border-radius: 15px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        display: flex; flex-direction: column; gap: 10px; flex-shrink: 0;
        transition: transform 180ms var(--ease-spring), border-color 160ms ease;
      }
      .lgc-pat-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .lgc-pat-card.lv-ERROR { border-left-color: var(--status-crit); }
      .lgc-pat-card.lv-WARN { border-left-color: var(--status-warn); }

      .lgc-tpl-code {
        padding: 10px 13px; border-radius: 10px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.55; word-break: break-word; color: var(--text-primary);
      }
      .lgc-wc {
        display: inline-block; padding: 0 5px; border-radius: 5px;
        background: rgba(14, 165, 233, 0.20); color: var(--accent-primary); font-weight: 700;
      }

      /* Histogram SVG */
      .lgc-histo-box {
        padding: 12px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .lgc-histo-svg { width: 100%; height: 84px; display: block; }

      /* Log Explorer Table */
      .lgc-table-wrap { overflow-x: auto; max-height: 490px; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .lgc-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .lgc-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .lgc-table td { padding: 9px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: top; }
      .lgc-table tbody tr.log-row { cursor: pointer; }
      .lgc-table tbody tr.log-row:hover td { background: var(--bg-hover); }
      .lgc-table tbody tr.log-row.open td { background: rgba(14, 165, 233, 0.11); }

      .lgc-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .lgc-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .lgc-input, .lgc-select, .lgc-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .lgc-textarea { min-height: 170px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .lgc-input:focus, .lgc-select:focus, .lgc-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .lgc-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .lgc-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .lgc-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .lgc-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .lgc-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .lgc-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .lgc-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .lgc-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .lgc-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .lgc-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .lgc-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .lgc-watcher-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 14px; }
      .lgc-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      @media (max-width: 900px) {
        .lgc-wrap { gap: 14px; }
        .lgc-header { padding: 16px; }
        .lgc-header h2 { font-size: 17px; }
        .lgc-toolbar { width: 100%; }
        .lgc-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .lgc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .lgc-stat { padding: 13px 14px; }
        .lgc-stat-val { font-size: 20px; }
        .lgc-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .lgc-tabs::-webkit-scrollbar { display: none; }
        .lgc-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .lgc-watcher-grid, .lgc-form-grid { grid-template-columns: 1fr; }
        .lgc-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. DRAIN3-STYLE PATTERN FINGERPRINTER, FACET SEARCH & LOG PARSER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function scrubText(str) {
    const raw = String(str ?? '');
    if (window.OpsGuard?.scrub) return window.OpsGuard.scrub(raw).cleaned;
    return raw
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
      .replace(/(sk-[A-Za-z0-9_-]{12,})/g, '[REDACTED_KEY]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]');
  }

  function fingerprintMessage(msg) {
    return String(msg || '')
      .replace(/https?:\/\/[^\s]+/gi, '<URL>')
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<UUID>')
      .replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, '<IP>')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<EMAIL>')
      .replace(/\b(INV|REQ|ENG|SF|idem|pod|dd-trace)[-_][A-Za-z0-9_-]+\b/gi, '$1-<*>')
      .replace(/=[0-9]+(?:\.[0-9]+)?(ms|%|s)?\b/gi, '=<NUM>$1')
      .replace(/\b\d+(?:\.\d+)?(ms|%|s|Mi)\b/gi, '<NUM>$1')
      .replace(/\b0\/[0-9A-F]+\b/gi, '<HEX>')
      .replace(/\b\d{3,}\b/g, '<NUM>')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function highlightTemplateHtml(tpl) {
    return escapeHtml(tpl).replace(/&lt;([A-Z*]+)&gt;/g, '<span class="lgc-wc">&lt;$1&gt;</span>');
  }

  function filterLogs(list) {
    const q = ui.query.trim();
    let regexMode = null;
    if (q.startsWith('/') && q.lastIndexOf('/') > 0) {
      const lastSlash = q.lastIndexOf('/');
      try {
        regexMode = new RegExp(q.slice(1, lastSlash), q.slice(lastSlash + 1) || 'i');
      } catch {}
    }

    // Parse Datadog facets: service:foo status:ERROR trace:xyz host:abc
    const tokens = regexMode ? [] : q.split(/\s+/).filter(Boolean);
    const facets = [];
    const freeTerms = [];
    tokens.forEach((tok) => {
      const idx = tok.indexOf(':');
      if (idx > 0 && /^(service|status|level|trace|traceid|host)$/i.test(tok.slice(0, idx))) {
        facets.push({ key: tok.slice(0, idx).toLowerCase(), val: tok.slice(idx + 1).toLowerCase() });
      } else {
        freeTerms.push(tok.toLowerCase());
      }
    });

    return list.filter((entry) => {
      if (ui.levelFilter !== 'all' && entry.level !== ui.levelFilter) return false;
      if (ui.serviceFilter !== 'all' && entry.service !== ui.serviceFilter) return false;
      if (ui.selectedPatternKey && fingerprintMessage(entry.message) !== ui.selectedPatternKey) return false;

      if (regexMode) {
        return regexMode.test(`${entry.service} ${entry.level} ${entry.traceId} ${entry.message}`);
      }

      for (const f of facets) {
        if (f.key === 'service' && !entry.service.toLowerCase().includes(f.val)) return false;
        if ((f.key === 'status' || f.key === 'level') && entry.level.toLowerCase() !== f.val && String(entry.status) !== f.val) return false;
        if ((f.key === 'trace' || f.key === 'traceid') && !String(entry.traceId || '').toLowerCase().includes(f.val)) return false;
        if (f.key === 'host' && !String(entry.host || '').toLowerCase().includes(f.val)) return false;
      }

      if (freeTerms.length) {
        const hay = `${entry.service} ${entry.level} ${entry.host} ${entry.traceId} ${entry.status} ${entry.message}`.toLowerCase();
        if (!freeTerms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }

  function clusterLogs(list) {
    const map = new Map();
    list.forEach((l) => {
      const tpl = fingerprintMessage(l.message);
      if (!map.has(tpl)) {
        map.set(tpl, {
          template: tpl,
          count: 0,
          level: l.level,
          services: new Set(),
          traceIds: new Set(),
          firstTs: l.ts,
          lastTs: l.ts,
          sample: l
        });
      }
      const c = map.get(tpl);
      c.count++;
      if (l.level === 'ERROR') c.level = 'ERROR';
      else if (l.level === 'WARN' && c.level === 'INFO') c.level = 'WARN';
      c.services.add(l.service);
      if (l.traceId) c.traceIds.add(l.traceId);
      if (l.ts < c.firstTs) c.firstTs = l.ts;
      if (l.ts > c.lastTs) c.lastTs = l.ts;
    });

    const total = Math.max(1, list.length);
    return Array.from(map.values())
      .map((c) => {
        const sharePct = Math.round((c.count / total) * 100);
        let anomaly = 'BASELINE';
        if (c.level === 'ERROR' && c.count >= 4) anomaly = `+${Math.min(940, c.count * 85)}% SPIKE`;
        else if (c.level === 'ERROR' && c.count >= 2) anomaly = 'NEW SIGNATURE';
        else if (c.level === 'WARN' && c.count >= 3) anomaly = 'ELEVATED';
        return {
          ...c,
          services: Array.from(c.services),
          traceIds: Array.from(c.traceIds),
          sharePct,
          anomaly
        };
      })
      .sort((a, b) => {
        const sevRank = (lv) => (lv === 'ERROR' ? 3 : lv === 'WARN' ? 2 : 1);
        if (b.count !== a.count) return b.count - a.count;
        return sevRank(b.level) - sevRank(a.level);
      });
  }

  function parseRawLogText(rawText, defaultService, doScrub) {
    const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    lines.forEach((line, idx) => {
      const cleanLine = doScrub ? scrubText(line) : line;
      if (cleanLine.startsWith('{') && cleanLine.endsWith('}')) {
        try {
          const obj = JSON.parse(cleanLine);
          parsed.push({
            id: `ING-${Date.now().toString(36).toUpperCase()}-${idx}`,
            ts: obj.timestamp || obj.ts || new Date().toISOString(),
            level: String(obj.level || obj.status_level || obj.severity || 'INFO').toUpperCase().replace(/^WARNING$/, 'WARN'),
            service: obj.service || defaultService,
            host: obj.host || 'ingested-node',
            traceId: obj.traceId || obj.trace_id || '',
            status: Number(obj.status || obj.http_status || 200),
            latencyMs: Number(obj.latencyMs || obj.durationMs || 0),
            message: obj.message || obj.msg || cleanLine
          });
          return;
        } catch {}
      }

      // Plain syslog / Spring / Envoy line parser
      const lvMatch = cleanLine.match(/\b(ERROR|FATAL|WARN|WARNING|INFO|DEBUG)\b/i);
      const svcMatch = cleanLine.match(/\[(svc-[a-z0-9-]+)\]/i);
      const traceMatch = cleanLine.match(/(?:trace(?:Id)?=)(dd-trace-[a-z0-9-]+|[a-f0-9-]{8,})/i);
      const msMatch = cleanLine.match(/(\d+)\s*ms\b/i);
      const stMatch = cleanLine.match(/\b(500|502|503|504|401|403|404|409|429)\b/);
      let lv = (lvMatch ? lvMatch[1].toUpperCase() : (stMatch ? 'ERROR' : 'INFO'));
      if (lv === 'FATAL') lv = 'ERROR';
      if (lv === 'WARNING') lv = 'WARN';

      parsed.push({
        id: `ING-${Date.now().toString(36).toUpperCase()}-${idx}`,
        ts: new Date().toISOString(),
        level: lv,
        service: svcMatch ? svcMatch[1] : defaultService,
        host: 'ingested-log',
        traceId: traceMatch ? traceMatch[1] : '',
        status: stMatch ? Number(stMatch[1]) : (lv === 'ERROR' ? 500 : 200),
        latencyMs: msMatch ? Number(msMatch[1]) : 0,
        message: cleanLine
      });
    });
    return parsed;
  }

  function buildHistogramSvg(list) {
    const buckets = 16;
    const now = Date.now();
    const spanMs = 40 * 60000;
    const counts = Array.from({ length: buckets }, () => ({ err: 0, warn: 0, info: 0 }));

    list.forEach((l) => {
      const t = new Date(l.ts).getTime();
      if (!Number.isFinite(t)) return;
      const age = Math.max(0, Math.min(spanMs - 1, now - t));
      const bIdx = buckets - 1 - Math.floor((age / spanMs) * buckets);
      const slot = counts[Math.max(0, Math.min(buckets - 1, bIdx))];
      if (l.level === 'ERROR') slot.err++;
      else if (l.level === 'WARN') slot.warn++;
      else slot.info++;
    });

    const maxSum = Math.max(1, ...counts.map((c) => c.err + c.warn + c.info));
    const w = 640;
    const h = 76;
    const barW = w / buckets;

    const bars = counts.map((c, i) => {
      const x = i * barW + 4;
      const bw = Math.max(6, barW - 8);
      const infoH = (c.info / maxSum) * (h - 8);
      const warnH = (c.warn / maxSum) * (h - 8);
      const errH = (c.err / maxSum) * (h - 8);
      let y = h - 4;
      let segs = '';
      if (infoH > 0) { y -= infoH; segs += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${infoH.toFixed(1)}" rx="2" fill="#38bdf8" opacity="0.82" />`; }
      if (warnH > 0) { y -= warnH; segs += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${warnH.toFixed(1)}" rx="2" fill="#f59e0b" opacity="0.90" />`; }
      if (errH > 0)  { y -= errH;  segs += `<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${errH.toFixed(1)}" rx="2" fill="#f43f5e" opacity="0.95" />`; }
      return segs;
    }).join('');

    return `
      <svg class="lgc-histo-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="${h - 4}" x2="${w}" y2="${h - 4}" stroke="currentColor" stroke-opacity="0.16" />
        ${bars}
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     4. LIVE TAIL STREAM, VAULT PERSISTENCE & GLOBAL API: window.OpsLogs
     ------------------------------------------------------------------------ */
  function appendSyntheticTailLog() {
    const pool = [
      { level: 'ERROR', service: 'svc-webhook-dispatcher', host: 'wh-disp-bom-01', traceId: `dd-trace-9f8a7c${Math.floor(500 + Math.random() * 499)}`, status: 504, latencyMs: 30002 + Math.floor(Math.random() * 30), message: `HikariPool-1 - Connection is not available, request timed out after ${30005 + Math.floor(Math.random() * 20)}ms (active=100, idle=0, waiting=${40 + Math.floor(Math.random() * 25)}) tenant=acme_fintech_prod invoice=INV-${88500 + Math.floor(Math.random() * 99)}` },
      { level: 'ERROR', service: 'svc-sso-gateway', host: 'sso-edge-02', traceId: `dd-trace-3a1c8e${Math.floor(500 + Math.random() * 499)}`, status: 401, latencyMs: 185 + Math.floor(Math.random() * 60), message: `SAML_NAMEID_FORMAT_MISMATCH expected=emailAddress received=unspecified user=clinician${Math.floor(10 + Math.random() * 89)}@kinetixhealth.io ip=103.42.118.${Math.floor(10 + Math.random() * 200)}` },
      { level: 'WARN',  service: 'svc-postgres-primary', host: 'rds-pg-primary-bom', traceId: 'dd-trace-pg-live', status: 200, latencyMs: 2400 + Math.floor(Math.random() * 800), message: `Slow SQL query durationMs=${2400 + Math.floor(Math.random() * 800)} table=webhook_deliveries lockWaitMs=${1500 + Math.floor(Math.random() * 600)} activeConnections=${82 + Math.floor(Math.random() * 11)}%` },
      { level: 'INFO',  service: 'svc-sf-sync-bridge', host: 'sf-sync-01', traceId: 'dd-trace-sf-live', status: 200, latencyMs: 120 + Math.floor(Math.random() * 60), message: `Salesforce Case Feed delta synced records=${18 + Math.floor(Math.random() * 40)} queue=L2_Product_Support` }
    ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    logs.unshift({
      id: 'LOG-' + Date.now().toString(36).toUpperCase(),
      ts: new Date().toISOString(),
      ...pick
    });
    if (logs.length > 250) logs.pop();
    if (activeContainer && activeCtx && (ui.tab === 'patterns' || ui.tab === 'explorer')) {
      const ae = document.activeElement;
      if (ae && activeContainer.contains(ae) && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return;
      renderUI(activeCtx);
    }
  }

  function syncLiveTail() {
    if (tailTimer) { clearInterval(tailTimer); tailTimer = null; }
    if (ui.liveTail) {
      tailTimer = setInterval(appendSyntheticTailLog, 2600);
    }
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedW = await window.OpsVault.ns(VAULT_NS).get('log_watchers_v1');
        if (Array.isArray(savedW) && savedW.length) watchers = savedW;
      } catch {}
    }
  }

  async function persistWatchers() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('log_watchers_v1', watchers, { pinned: true });
    }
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

  const OpsLogs = {
    async ready() { await hydrate(); return { logs, watchers }; },
    list: () => logs.slice(),
    clusters: () => clusterLogs(logs),
    fingerprint: fingerprintMessage,
    ingest: (rawText, svc = 'svc-webhook-dispatcher', scrub = true) => {
      const added = parseRawLogText(rawText, svc, scrub);
      logs = [...added, ...logs].slice(0, 300);
      return added.length;
    }
  };
  window.OpsLogs = OpsLogs;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const filtered = filterLogs(logs);
    const clusters = clusterLogs(filtered);
    const errCount = filtered.filter((l) => l.level === 'ERROR').length;
    const warnCount = filtered.filter((l) => l.level === 'WARN').length;
    const spikeClusters = clusters.filter((c) => c.anomaly !== 'BASELINE').length;
    const compressionPct = filtered.length ? Math.max(0, Math.round((1 - clusters.length / filtered.length) * 100)) : 0;

    // Evaluate watchers against all logs
    const evaluatedWatchers = watchers.map((w) => {
      let re = null;
      try { re = new RegExp(w.pattern, 'i'); } catch {}
      const hits = re ? logs.filter((l) => (w.service === 'all' || l.service === w.service) && re.test(l.message)).length : 0;
      const triggered = w.enabled && hits >= w.threshold;
      return { ...w, hits, triggered };
    });
    const triggeredWatchers = evaluatedWatchers.filter((w) => w.triggered).length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="lgc-wrap">
        <!-- HEADER -->
        <section class="lgc-header">
          <div>
            <h2>
              🔬 Log Pattern &amp; Anomaly Clusterer
              <span class="lgc-badge ${spikeClusters ? 'lgc-b-crit' : 'lgc-b-ok'}">
                ${spikeClusters ? `⚡ ${spikeClusters} ANOMALOUS PATTERN(S)` : 'PATTERNS NOMINAL'}
              </span>
            </h2>
            <p>Drain3-style log template fingerprinting, Datadog facet search, PII-safe raw log ingestion, and 1-click Salesforce incident escalation.</p>
          </div>
          <div class="lgc-toolbar">
            <button type="button" class="btn-secondary" id="lgcTailBtn">${ui.liveTail ? '⏸ Stop Live Tail' : '▶ Start Live Tail'}</button>
            <button type="button" class="btn-secondary" id="lgcExportBtn">⬇ Export Clusters .json</button>
            <button type="button" class="btn-primary" id="lgcAiDiagBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Clustering...' : '🤖 AI Log Root-Cause'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="lgc-stats">
          <div class="lgc-stat">
            <div class="lgc-stat-lbl">Filtered Log Events</div>
            <div class="lgc-stat-val">${filtered.length}</div>
            <div class="lgc-stat-sub" style="color:${errCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${errCount} ERROR • ${warnCount} WARN</div>
          </div>
          <div class="lgc-stat">
            <div class="lgc-stat-lbl">Unique Log Patterns</div>
            <div class="lgc-stat-val" style="color:var(--accent-primary);">${clusters.length}</div>
            <div class="lgc-stat-sub">${compressionPct}% noise reduction via fingerprinting</div>
          </div>
          <div class="lgc-stat">
            <div class="lgc-stat-lbl">Spike / New Signatures</div>
            <div class="lgc-stat-val" style="color:${spikeClusters ? 'var(--status-warn)' : 'var(--status-ok)'};">${spikeClusters}</div>
            <div class="lgc-stat-sub">Auto-flagged against baseline</div>
          </div>
          <div class="lgc-stat">
            <div class="lgc-stat-lbl">Triggered Pattern Watchers</div>
            <div class="lgc-stat-val" style="color:${triggeredWatchers ? 'var(--status-crit)' : 'var(--status-ok)'};">${triggeredWatchers} / ${watchers.length}</div>
            <div class="lgc-stat-sub">Real-time regex anomaly rules</div>
          </div>
        </section>

        <!-- AI DIAGNOSIS PANEL -->
        ${ui.aiBrief ? `
          <section class="lgc-card">
            <div class="lgc-card-head">
              <span>🤖 AI Log Anomaly &amp; Root-Cause Diagnosis <span class="lgc-badge lgc-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="lgc-mini-btn" id="lgcCopyAiBtn">📋 Copy</button>
                <button type="button" class="lgc-mini-btn" id="lgcCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="lgc-card-body">
              <div class="lgc-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- GLOBAL SEARCH, FACET BAR & HISTOGRAM -->
        <section class="lgc-card">
          <div class="lgc-card-body" style="gap:12px;">
            <div style="display:flex;flex-wrap:wrap;gap:9px;align-items:center;">
              <input type="search" id="lgcQueryInp" class="lgc-input" style="flex:1;min-width:230px;font-family:var(--font-mono);" value="${escapeHtml(ui.query)}" placeholder="Datadog query: e.g. service:svc-webhook-dispatcher status:ERROR or /Hikari|504/i" />
              <select id="lgcSvcSel" class="lgc-select" style="width:auto;min-width:190px;">
                <option value="all">All Services (${SERVICES.length})</option>
                ${SERVICES.map((s) => `<option value="${escapeHtml(s)}" ${ui.serviceFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
              </select>
              <div style="display:flex;gap:5px;">
                ${['all', 'ERROR', 'WARN', 'INFO'].map((lv) => `
                  <button type="button" class="lgc-mini-btn" data-lv-filter="${lv}"
                    style="${ui.levelFilter === lv ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
                    ${lv === 'all' ? 'All' : lv}
                  </button>
                `).join('')}
              </div>
            </div>

            ${ui.selectedPatternKey ? `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;background:rgba(14,165,233,0.12);border:1px solid rgba(14,165,233,0.32);font-size:12px;">
                <span>🔎 Drilled into pattern: <code>${escapeHtml(ui.selectedPatternKey.slice(0, 95))}</code></span>
                <button type="button" class="lgc-mini-btn" style="padding:3px 9px;" id="lgcClearPatBtn">✕ Clear Pattern Filter</button>
              </div>
            ` : ''}

            <div class="lgc-histo-box">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;color:var(--text-muted);margin-bottom:5px;">
                <strong>📊 Log Volume Timeline (Last 40m)</strong>
                <span><span style="color:#f43f5e;">■ ERROR</span> &nbsp; <span style="color:#f59e0b;">■ WARN</span> &nbsp; <span style="color:#38bdf8;">■ INFO</span></span>
              </div>
              ${buildHistogramSvg(filtered)}
            </div>
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="lgc-tabs">
          <button type="button" class="lgc-tab ${ui.tab === 'patterns' ? 'active' : ''}" data-lgc-tab="patterns">🧬 Clustered Patterns (${clusters.length})</button>
          <button type="button" class="lgc-tab ${ui.tab === 'explorer' ? 'active' : ''}" data-lgc-tab="explorer">📜 Raw Log Explorer (${filtered.length})</button>
          <button type="button" class="lgc-tab ${ui.tab === 'ingest' ? 'active' : ''}" data-lgc-tab="ingest">📥 Ingest &amp; Scrub Logs</button>
          <button type="button" class="lgc-tab ${ui.tab === 'watchers' ? 'active' : ''}" data-lgc-tab="watchers">🚨 Pattern Watchers (${triggeredWatchers})</button>
        </div>

        ${ui.tab === 'patterns' ? renderPatternsTab(clusters, isReadOnly) : ''}
        ${ui.tab === 'explorer' ? renderExplorerTab(filtered) : ''}
        ${ui.tab === 'ingest' ? renderIngestTab() : ''}
        ${ui.tab === 'watchers' ? renderWatchersTab(evaluatedWatchers, isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, clusters, filtered, user, isReadOnly);
    syncLiveTail();
  }

  function renderPatternsTab(clusters, isReadOnly) {
    if (!clusters.length) {
      return `<div class="lgc-card"><div class="lgc-card-body" style="text-align:center;padding:30px;color:var(--text-muted);">No log patterns match your active filter.</div></div>`;
    }

    return `
      <div class="lgc-pat-list">
        ${clusters.map((c, idx) => {
          const lvCls = c.level === 'ERROR' ? 'lgc-b-crit' : c.level === 'WARN' ? 'lgc-b-warn' : 'lgc-b-info';
          const anomCls = c.anomaly.includes('SPIKE') ? 'lgc-b-crit' : c.anomaly === 'NEW SIGNATURE' || c.anomaly === 'ELEVATED' ? 'lgc-b-warn' : 'lgc-b-ok';
          return `
            <article class="lgc-pat-card lv-${escapeHtml(c.level)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                  <span class="lgc-badge ${lvCls}">${escapeHtml(c.level)}</span>
                  <span class="lgc-badge ${anomCls}">${escapeHtml(c.anomaly)}</span>
                  <span class="lgc-badge lgc-b-info">${c.count} event(s) • ${c.sharePct}% share</span>
                  ${c.services.map((s) => `<span class="lgc-badge lgc-b-muted">${escapeHtml(s)}</span>`).join('')}
                </div>
                <span style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">Last seen ${new Date(c.lastTs).toLocaleTimeString()}</span>
              </div>

              <div class="lgc-tpl-code">${highlightTemplateHtml(c.template)}</div>

              <div class="lgc-bar-track">
                <div class="lgc-bar-fill" style="width:${Math.max(4, c.sharePct)}%;background:${c.level === 'ERROR' ? 'var(--status-crit)' : c.level === 'WARN' ? 'var(--status-warn)' : 'var(--accent-primary)'};"></div>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:7px;justify-content:space-between;align-items:center;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="lgc-mini-btn" data-drill-pat="${idx}">🔎 Inspect ${c.count} Raw Log(s)</button>
                  <button type="button" class="lgc-mini-btn" data-open-dd="${escapeHtml(c.services[0] || '')}">🐶 Open Part 16 Signals</button>
                  <button type="button" class="lgc-mini-btn" data-ai-pat="${idx}">🤖 Explain Pattern</button>
                </div>
                ${!isReadOnly ? `
                  <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-spawn-pat="${idx}">🎫 Spawn Salesforce Incident</button>
                ` : ''}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderExplorerTab(filtered) {
    return `
      <section class="lgc-card">
        <div class="lgc-card-head">
          <span>📜 Structured Log Stream (${filtered.length} matching lines — click any row to inspect JSON)</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="lgc-mini-btn" id="lgcScrubAllBtn">🛡️ Scrub All Logs PII</button>
            <button type="button" class="lgc-mini-btn" id="lgcResetLogsBtn">↺ Reset Demo Logs</button>
          </div>
        </div>
        <div class="lgc-card-body">
          <div class="lgc-table-wrap">
            <table class="lgc-table">
              <thead>
                <tr><th>Time</th><th>Level</th><th>Service</th><th>Trace / HTTP</th><th>Log Message</th></tr>
              </thead>
              <tbody>
                ${filtered.slice(0, 120).map((l) => {
                  const isOpen = ui.expandedLogId === l.id;
                  const lvCls = l.level === 'ERROR' ? 'lgc-b-crit' : l.level === 'WARN' ? 'lgc-b-warn' : 'lgc-b-info';
                  return `
                    <tr class="log-row ${isOpen ? 'open' : ''}" data-toggle-log="${escapeHtml(l.id)}">
                      <td style="white-space:nowrap;font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">${(() => { const ms = new Date(l.ts).getTime(); return Number.isFinite(ms) ? new Date(ms).toLocaleTimeString() : '—'; })()}</td>
                      <td><span class="lgc-badge ${lvCls}">${escapeHtml(l.level)}</span></td>
                      <td style="white-space:nowrap;"><strong>${escapeHtml(l.service)}</strong></td>
                      <td style="white-space:nowrap;font-family:var(--font-mono);font-size:11px;">
                        ${l.status ? `<span class="lgc-badge ${l.status >= 500 ? 'lgc-b-crit' : l.status >= 400 ? 'lgc-b-warn' : 'lgc-b-ok'}">${l.status}</span> ` : ''}
                        ${l.traceId ? `<code>${escapeHtml(l.traceId)}</code>` : ''}
                      </td>
                      <td style="font-family:var(--font-mono);font-size:12px;word-break:break-word;">${escapeHtml(l.message)}</td>
                    </tr>
                    ${isOpen ? `
                      <tr>
                        <td colspan="5" style="background:var(--bg-elevated);padding:13px 15px;">
                          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
                            <strong style="font-size:12px;">Structured Log Event (${escapeHtml(l.id)} • Host: ${escapeHtml(l.host)})</strong>
                            <div style="display:flex;gap:6px;">
                              <button type="button" class="lgc-mini-btn" style="padding:4px 9px;font-size:11px;" data-filter-trace="${escapeHtml(l.traceId || '')}" ${!l.traceId ? 'disabled' : ''}>🔗 Filter by Trace</button>
                              <button type="button" class="lgc-mini-btn" style="padding:4px 9px;font-size:11px;" data-copy-log="${escapeHtml(l.id)}">📋 Copy Safe JSON</button>
                            </div>
                          </div>
                          <div class="lgc-code-box" style="max-height:190px;">${escapeHtml(JSON.stringify({ ...l, fingerprint: fingerprintMessage(l.message) }, null, 2))}</div>
                        </td>
                      </tr>
                    ` : ''}
                  `;
                }).join('') || `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">No log lines match your query.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderIngestTab() {
    return `
      <section class="lgc-card">
        <div class="lgc-card-head">
          <span>📥 Ingest Raw Logs, NDJSON, or Stack Traces</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(RAW_INGEST_SAMPLES).map(([k, s]) => `<button type="button" class="lgc-mini-btn" data-ingest-sample="${k}">${escapeHtml(s.label)}</button>`).join('')}
            <button type="button" class="lgc-mini-btn" id="lgcUploadFileBtn">⬆ Upload .log / .json</button>
            <input type="file" id="lgcFileInp" accept=".log,.txt,.json,.ndjson" hidden />
          </div>
        </div>
        <div class="lgc-card-body">
          <div class="lgc-form-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Default Service Tag (if missing in line)</label>
              <select id="lgcIngSvcSel" class="lgc-select">
                ${SERVICES.map((s) => `<option value="${escapeHtml(s)}" ${ui.ingestService === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
              </select>
            </div>
            <div style="display:flex;align-items:flex-end;">
              <label class="checkbox-inline" style="font-size:12.5px;padding-bottom:9px;">
                <input type="checkbox" id="lgcIngScrubChk" ${ui.ingestScrub ? 'checked' : ''} />
                <span>🛡️ Auto-Scrub API Keys, Bearer Tokens &amp; Emails (Part 05 Guard)</span>
              </label>
            </div>
          </div>

          <textarea id="lgcIngArea" class="lgc-textarea" placeholder="Paste raw Datadog NDJSON exports, Envoy/Nginx error logs, or Java/Node stack traces (1 event per line)...">${escapeHtml(ui.ingestText)}</textarea>

          <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn-secondary" id="lgcClearIngBtn">Clear</button>
            <button type="button" class="btn-primary" id="lgcRunIngBtn">⚡ Parse, Scrub &amp; Cluster Logs</button>
          </div>
        </div>
      </section>
    `;
  }

  function renderWatchersTab(evaluatedWatchers, isReadOnly) {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <span style="font-size:13px;color:var(--text-secondary);">Pattern watchers continuously scan ingested and streaming logs for high-signal regex error signatures.</span>
        ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:7px 14px;font-size:12.5px;" id="lgcToggleNewWchBtn">${ui.showNewWatcher ? '✕ Close Form' : '+ Add Pattern Watcher'}</button>` : ''}
      </div>

      ${ui.showNewWatcher && !isReadOnly ? `
        <section class="lgc-card">
          <div class="lgc-card-head"><span>+ New Regex Log Anomaly Watcher</span></div>
          <div class="lgc-card-body">
            <div class="lgc-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Watcher Name *</label>
                <input type="text" id="lgcWName" class="lgc-input" placeholder="e.g. Kubernetes OOMKilled Detector" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Regex / Keyword Pattern *</label>
                <input type="text" id="lgcWPat" class="lgc-input" style="font-family:var(--font-mono);" placeholder="e.g. OOMKilled|CrashLoopBackOff" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service Scope</label>
                <select id="lgcWSvc" class="lgc-select">
                  <option value="all">All Services</option>
                  ${SERVICES.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
                </select>
              </div>
              <div class="lgc-form-grid" style="gap:8px;">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Severity</label>
                  <select id="lgcWSev" class="lgc-select">
                    <option value="P0">P0</option>
                    <option value="P1" selected>P1</option>
                    <option value="P2">P2</option>
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Hit Threshold</label>
                  <input type="number" id="lgcWTh" class="lgc-input" value="2" min="1" max="500" />
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="lgcSaveWchBtn">💾 Save Watcher to Vault</button>
            </div>
          </div>
        </section>
      ` : ''}

      <div class="lgc-watcher-grid">
        ${evaluatedWatchers.map((w) => `
          <article class="lgc-pat-card ${w.triggered ? 'lv-ERROR' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;align-items:center;">
                <strong>${escapeHtml(w.id)}</strong>
                <span class="lgc-badge ${w.triggered ? 'lgc-b-crit' : w.enabled ? 'lgc-b-ok' : 'lgc-b-muted'}">${w.triggered ? 'TRIGGERED' : w.enabled ? 'WATCHING' : 'PAUSED'}</span>
                <span class="lgc-badge ${w.severity === 'P0' ? 'lgc-b-crit' : w.severity === 'P1' ? 'lgc-b-warn' : 'lgc-b-info'}">${escapeHtml(w.severity)}</span>
              </div>
              <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;">${w.hits} / ${w.threshold} hits</span>
            </div>
            <h3 style="margin:0;font-size:15px;">${escapeHtml(w.name)}</h3>
            <div class="lgc-tpl-code" style="padding:8px 11px;">/${escapeHtml(w.pattern)}/i &nbsp; <span style="color:var(--text-muted);">(${escapeHtml(w.service)})</span></div>
            <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
              <button type="button" class="lgc-mini-btn" data-filter-watcher="${escapeHtml(w.pattern)}">🔎 Filter Matching Logs</button>
              ${!isReadOnly ? `
                <div style="display:flex;gap:6px;">
                  <button type="button" class="lgc-mini-btn" data-toggle-wch="${escapeHtml(w.id)}">${w.enabled ? '⏸ Pause' : '▶ Enable'}</button>
                  <button type="button" class="lgc-mini-btn" data-del-wch="${escapeHtml(w.id)}">🗑️</button>
                </div>
              ` : ''}
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, clusters, filtered, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Header Controls
    q('lgcTailBtn')?.addEventListener('click', () => {
      ui.liveTail = !ui.liveTail;
      syncLiveTail();
      ctx.toast(ui.liveTail ? 'Started Live Log Tail (2.6s stream).' : 'Stopped Live Log Tail.');
      renderUI(ctx);
    });

    q('lgcExportBtn')?.addEventListener('click', () => {
      const payload = {
        schema: 'ops360-log-clusters-v1',
        exportedAt: new Date().toISOString(),
        exportedBy: user.name,
        totalLogs: filtered.length,
        clusters: clusters.map((c) => ({
          level: c.level,
          anomaly: c.anomaly,
          count: c.count,
          sharePct: c.sharePct,
          services: c.services,
          template: c.template
        }))
      };
      downloadFile(JSON.stringify(payload, null, 2), `ops360-log-clusters-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast(`Exported ${clusters.length} clustered log pattern(s).`);
    });

    const runAiOnClusters = async (targetClusters, heading) => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const summary = targetClusters.slice(0, 6).map((c) =>
          `[${c.level} | ${c.count} hits | ${c.anomaly} | ${c.services.join(',')}] ${c.template}`
        ).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `${heading}\nAct as a Principal SRE advising Team Lead Dayanidhi on these clustered production log signatures:\n\n${summary}\n\nProvide: (1) Likely Root Cause & Upstream/Downstream Link, (2) Immediate Remediation Command / Workaround, and (3) Exact Engineering Handoff Note for Jira.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    };

    q('lgcAiDiagBtn')?.addEventListener('click', () => {
      runAiOnClusters(clusters, 'Fleet-Wide Log Pattern Anomaly Diagnosis:');
    });

    q('lgcCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Log Root-Cause Diagnosis.');
    });
    q('lgcCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Search & Facets
    q('lgcQueryInp')?.addEventListener('input', (e) => {
      ui.query = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#lgcQueryInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    q('lgcSvcSel')?.addEventListener('change', (e) => { ui.serviceFilter = e.target.value; renderUI(ctx); });
    activeContainer.querySelectorAll('[data-lv-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.levelFilter = btn.dataset.lvFilter; renderUI(ctx); });
    });
    q('lgcClearPatBtn')?.addEventListener('click', () => { ui.selectedPatternKey = ''; renderUI(ctx); });

    // Sub-tabs
    activeContainer.querySelectorAll('[data-lgc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.lgcTab; renderUI(ctx); });
    });

    // Pattern Cluster Actions
    activeContainer.querySelectorAll('[data-drill-pat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = clusters[Number(btn.dataset.drillPat)];
        if (!c) return;
        ui.selectedPatternKey = c.template;
        ui.tab = 'explorer';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-dd]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ddId = window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id || 'obs-datadog-dash';
        window.OpsModules?.open(ddId);
      });
    });

    activeContainer.querySelectorAll('[data-ai-pat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = clusters[Number(btn.dataset.aiPat)];
        if (c) runAiOnClusters([c], `Deep Diagnosis for Single Log Pattern (${c.count} hits):`);
      });
    });

    activeContainer.querySelectorAll('[data-spawn-pat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const c = clusters[Number(btn.dataset.spawnPat)];
        if (!c) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const svcName = c.services[0] || 'svc-core-api';
        const created = await window.OpsTickets.create({
          itilType: 'Incident',
          subject: `[LOG ${c.anomaly}] ${svcName}: ${c.template.slice(0, 68)}`,
          description: `Auto-spawned from Part 17 Log Pattern & Anomaly Clusterer.\nPattern (${c.count} hits, ${c.sharePct}% share):\n${c.template}\n\nSample Raw Event:\n${scrubText(c.sample?.message || '')}`,
          accountName: 'Global Platform Fleet',
          contactName: user.name,
          priority: c.level === 'ERROR' ? 'P0' : 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: user.name,
          cmdbCi: svcName,
          datadogTraceId: c.traceIds[0] || '',
          origin: 'Datadog Log Clusterer',
          tags: ['log-anomaly', c.level.toLowerCase(), svcName]
        });
        window.OpsGuard?.log('logs:case_spawned', `Spawned Salesforce Case #${created.caseNumber} from log cluster (${c.count} hits on ${svcName}).`, 'warn');
        ctx.toast(`Spawned Salesforce Case #${created.caseNumber} from log anomaly!`);
      });
    });

    // Explorer Tab
    activeContainer.querySelectorAll('[data-toggle-log]').forEach((row) => {
      row.addEventListener('click', () => {
        const id = row.dataset.toggleLog;
        ui.expandedLogId = ui.expandedLogId === id ? '' : id;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-filter-trace]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tid = btn.dataset.filterTrace;
        if (!tid) return;
        ui.query = `trace:${tid}`;
        ui.selectedPatternKey = '';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-copy-log]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hit = logs.find((x) => x.id === btn.dataset.copyLog);
        if (!hit) return;
        navigator.clipboard?.writeText(scrubText(JSON.stringify(hit, null, 2)));
        ctx.toast('Copied PII-sanitized log JSON.');
      });
    });

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';
    q('lgcScrubAllBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Scrub Logs PII'))) return;
      logs = logs.map((l) => ({ ...l, message: scrubText(l.message) }));
      window.OpsGuard?.log('logs:scrubbed_all', `Scrubbed PII/secrets across ${logs.length} loaded log events.`, 'info');
      ctx.toast(`Scrubbed PII & secrets across ${logs.length} log entries.`);
      renderUI(ctx);
    });

    q('lgcResetLogsBtn')?.addEventListener('click', () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo Log Stream'))) return;
      logs = buildSeedLogs();
      ui.selectedPatternKey = '';
      ui.query = '';
      ctx.toast('Restored default production log stream.');
      renderUI(ctx);
    });

    // Ingest Tab
    activeContainer.querySelectorAll('[data-ingest-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = RAW_INGEST_SAMPLES[btn.dataset.ingestSample];
        if (!s) return;
        ui.ingestText = s.text;
        renderUI(ctx);
      });
    });

    q('lgcUploadFileBtn')?.addEventListener('click', () => q('lgcFileInp')?.click());
    q('lgcFileInp')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      ui.ingestText = (await f.text()).slice(0, 120000);
      ctx.toast(`Loaded ${f.name} — click Parse, Scrub & Cluster Logs.`);
      renderUI(ctx);
    });

    q('lgcIngSvcSel')?.addEventListener('change', (e) => { ui.ingestService = e.target.value; });
    q('lgcIngScrubChk')?.addEventListener('change', (e) => { ui.ingestScrub = e.target.checked; });
    q('lgcIngArea')?.addEventListener('input', (e) => { ui.ingestText = e.target.value; });
    q('lgcClearIngBtn')?.addEventListener('click', () => { ui.ingestText = ''; renderUI(ctx); });

    q('lgcRunIngBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Ingest Raw Log Events'))) return;
      const txt = (q('lgcIngArea')?.value || '').trim();
      if (!txt) { ctx.toast('Paste or upload log lines first.'); return; }
      const added = parseRawLogText(txt, ui.ingestService, ui.ingestScrub);
      if (!added.length) { ctx.toast('No valid log lines found.'); return; }
      logs = [...added, ...logs].slice(0, 300);
      ui.ingestText = '';
      ui.tab = 'patterns';
      window.OpsGuard?.log('logs:ingested', `Ingested ${added.length} log line(s) (PII Scrub=${ui.ingestScrub}).`, 'info');
      ctx.toast(`Ingested & clustered ${added.length} log event(s)!`);
      renderUI(ctx);
    });

    // Watchers Tab
    q('lgcToggleNewWchBtn')?.addEventListener('click', () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Toggle Log Watcher Builder'))) return;
      ui.showNewWatcher = !ui.showNewWatcher;
      renderUI(ctx);
    });
    q('lgcSaveWchBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Create Log Pattern Watcher'))) return;
      const name = (q('lgcWName')?.value || '').trim();
      const pattern = (q('lgcWPat')?.value || '').trim();
      if (!name || !pattern) { ctx.toast('Watcher Name and Regex Pattern are required.'); return; }
      try { new RegExp(pattern, 'i'); } catch (err) { ctx.toast(`Invalid Regex: ${err.message}`); return; }

      watchers.unshift({
        id: 'WCH-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        name,
        pattern,
        service: q('lgcWSvc')?.value || 'all',
        severity: q('lgcWSev')?.value || 'P1',
        threshold: Math.max(1, Number(q('lgcWTh')?.value || 2)),
        enabled: true
      });
      await persistWatchers();
      ui.showNewWatcher = false;
      ctx.toast(`Saved pattern watcher "${name}" to OpsVault.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-filter-watcher]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.query = `/${btn.dataset.filterWatcher}/i`;
        ui.selectedPatternKey = '';
        ui.tab = 'explorer';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-toggle-wch]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Toggle Log Pattern Watcher'))) return;
        const w = watchers.find((x) => x.id === btn.dataset.toggleWch);
        if (!w) return;
        w.enabled = !w.enabled;
        await persistWatchers();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-wch]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Delete Log Pattern Watcher'))) return;
        watchers = watchers.filter((x) => x.id !== btn.dataset.delWch);
        await persistWatchers();
        ctx.toast('Removed pattern watcher.');
        renderUI(ctx);
      });
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 17 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      if (tailTimer) { clearInterval(tailTimer); tailTimer = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();