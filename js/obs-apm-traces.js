/* ==========================================================================
   PART 18: OpsCommand 360 — Distributed APM Trace & Flamegraph Explorer
   File: js/obs-apm-traces.js
   Exposes: window.OpsAPM (Distributed Trace Store, Critical Path & Diff Engine)
   Registers: Auto-matches Part 18 manifest ID (fallback: 'obs-apm-traces')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '18')?.id) ||
    'obs-apm-traces';
  const VAULT_NS = 'obs_apm_traces';

  const SERVICE_COLORS = {
    'svc-api-edge': '#0ea5e9',
    'svc-webhook-dispatcher': '#8b5cf6',
    'svc-postgres-primary': '#f59e0b',
    'svc-sso-gateway': '#ec4899',
    'svc-billing-stripe': '#10b981',
    'svc-sf-sync-bridge': '#06b6d4',
    'redis-rate-limiter': '#ef4444'
  };

  /* ------------------------------------------------------------------------
     1. SEEDED DISTRIBUTED TRACES (CORRELATED WITH HUB 2 CASES & PARTS 16-17)
     ------------------------------------------------------------------------ */
  function buildSeedTraces() {
    const now = Date.now();
    const m = 60000;
    return [
      {
        traceId: 'dd-trace-9f8a7c412',
        rootService: 'svc-api-edge',
        resource: 'POST /v2/webhooks/dispatch',
        env: 'prod-ap-south-1',
        build: 'v4.12.3',
        httpStatus: 504,
        status: 'ERROR',
        durationMs: 30018,
        accountName: 'Acme FinTech Corp',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        startedAt: new Date(now - 6 * m).toISOString(),
        spans: [
          {
            spanId: 'sp-100', parentId: null, service: 'svc-api-edge',
            operation: 'envoy.proxy.ingress', resource: 'POST /v2/webhooks/dispatch',
            startMs: 0, durationMs: 30018, status: 'ERROR', host: 'envoy-ap-01',
            tags: { 'http.method': 'POST', 'http.status_code': 504, 'edge.pop': 'BOM-02', 'envoy.response_flags': 'UT', 'tenant': 'acme_fintech_prod' }
          },
          {
            spanId: 'sp-101', parentId: 'sp-100', service: 'svc-api-edge',
            operation: 'jwt.auth.verify', resource: 'RS256 Tenant Token Check',
            startMs: 4, durationMs: 11, status: 'OK', host: 'envoy-ap-01',
            tags: { 'auth.issuer': 'opscommand-idp', 'cache.hit': true }
          },
          {
            spanId: 'sp-102', parentId: 'sp-100', service: 'svc-webhook-dispatcher',
            operation: 'http.server.handle', resource: 'WebhookController.dispatch',
            startMs: 18, durationMs: 29986, status: 'ERROR', host: 'wh-disp-bom-01',
            tags: { 'service.version': 'v4.12.3', 'invoice.id': 'INV-88412', 'error.type': 'UPSTREAM_DEADLINE_EXCEEDED', 'circuit_breaker': 'TRIPPING' }
          },
          {
            spanId: 'sp-103', parentId: 'sp-102', service: 'svc-webhook-dispatcher',
            operation: 'payload.sign.hmac', resource: 'HMAC-SHA256 Webhook Signer',
            startMs: 22, durationMs: 14, status: 'OK', host: 'wh-disp-bom-01',
            tags: { 'crypto.algo': 'HMAC-SHA256', 'payload.bytes': 1420 }
          },
          {
            spanId: 'sp-104', parentId: 'sp-102', service: 'svc-webhook-dispatcher',
            operation: 'hikaricp.pool.acquire', resource: 'HikariPool-1.getConnection()',
            startMs: 38, durationMs: 26840, status: 'ERROR', host: 'wh-disp-bom-01',
            tags: {
              'pool.name': 'HikariPool-1', 'pool.max_size': 100, 'pool.active': 100, 'pool.waiting': 48,
              'error.message': 'SQLTransientConnectionException: Connection is not available, request timed out (build v4.12.3 lowered maxPoolSize 250 -> 100)'
            }
          },
          {
            spanId: 'sp-105', parentId: 'sp-102', service: 'svc-postgres-primary',
            operation: 'pg.query', resource: 'UPDATE webhook_deliveries SET status=$1 WHERE id=$2',
            startMs: 26882, durationMs: 3112, status: 'WARN', host: 'rds-pg-primary-bom',
            tags: {
              'db.system': 'postgresql', 'db.table': 'webhook_deliveries', 'db.lock_wait_ms': 2210,
              'db.connections_pct': '88%', 'db.statement': 'UPDATE webhook_deliveries SET status=$1, attempts=attempts+1 WHERE delivery_id=$2 FOR UPDATE'
            }
          }
        ]
      },
      {
        traceId: 'dd-trace-3a1c8e901',
        rootService: 'svc-api-edge',
        resource: 'POST /sso/saml/callback',
        env: 'prod-global',
        build: 'v3.9.1',
        httpStatus: 401,
        status: 'ERROR',
        durationMs: 215,
        accountName: 'Kinetix Health Systems',
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        startedAt: new Date(now - 14 * m).toISOString(),
        spans: [
          {
            spanId: 'sp-200', parentId: null, service: 'svc-api-edge',
            operation: 'envoy.proxy.ingress', resource: 'POST /sso/saml/callback',
            startMs: 0, durationMs: 215, status: 'ERROR', host: 'envoy-ap-01',
            tags: { 'http.method': 'POST', 'http.status_code': 401, 'tenant': 'kinetix_health_prod' }
          },
          {
            spanId: 'sp-201', parentId: 'sp-200', service: 'svc-sso-gateway',
            operation: 'saml.assertion.parse', resource: 'SamlCallbackHandler.process',
            startMs: 12, durationMs: 194, status: 'ERROR', host: 'sso-edge-01',
            tags: { 'idp.provider': 'Okta Enterprise', 'service.version': 'v3.9.1' }
          },
          {
            spanId: 'sp-202', parentId: 'sp-201', service: 'svc-sso-gateway',
            operation: 'saml.signature.verify', resource: 'X509 Certificate Chain Check',
            startMs: 18, durationMs: 42, status: 'OK', host: 'sso-edge-01',
            tags: { 'cert.valid': true, 'cert.expiry': '2029-12-01' }
          },
          {
            spanId: 'sp-203', parentId: 'sp-201', service: 'svc-sso-gateway',
            operation: 'saml.nameid.resolve', resource: 'Map NameID -> User Email',
            startMs: 64, durationMs: 136, status: 'ERROR', host: 'sso-edge-01',
            tags: {
              'saml.expected_format': 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
              'saml.received_format': 'urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified',
              'error.code': 'SAML_NAMEID_FORMAT_MISMATCH', 'scim.user': 'rmehta@kinetixhealth.io'
            }
          }
        ]
      },
      {
        traceId: 'dd-trace-429-881',
        rootService: 'svc-api-edge',
        resource: 'POST /v2/orders/batch-sync',
        env: 'prod-multi-region',
        build: 'v5.2.0',
        httpStatus: 429,
        status: 'WARN',
        durationMs: 42,
        accountName: 'CloudScale Retail',
        linkedCaseId: 'SF-00491814',
        linkedCaseNumber: '00491814',
        startedAt: new Date(now - 21 * m).toISOString(),
        spans: [
          {
            spanId: 'sp-300', parentId: null, service: 'svc-api-edge',
            operation: 'envoy.proxy.ingress', resource: 'POST /v2/orders/batch-sync',
            startMs: 0, durationMs: 42, status: 'WARN', host: 'envoy-ap-01',
            tags: { 'http.method': 'POST', 'http.status_code': 429, 'tenant': 'cloudscale_retail', 'client.ip': '52.66.114.20' }
          },
          {
            spanId: 'sp-301', parentId: 'sp-300', service: 'redis-rate-limiter',
            operation: 'redis.evalsha', resource: 'SlidingWindowQuotaCheck',
            startMs: 6, durationMs: 28, status: 'WARN', host: 'redis-rl-bom-01',
            tags: { 'ratelimit.limit_rpm': 120, 'ratelimit.observed_rpm': 488, 'ratelimit.retry_after_sec': 45, 'quota.tier': 'Premier Plus' }
          }
        ]
      },
      {
        traceId: 'dd-trace-bil-771',
        rootService: 'svc-api-edge',
        resource: 'POST /v2/billing/prorate',
        env: 'prod-us-east-1',
        build: 'v4.6.1',
        httpStatus: 409,
        status: 'WARN',
        durationMs: 318,
        accountName: 'Vertex Logistics Ltd',
        linkedCaseId: 'SF-00491811',
        linkedCaseNumber: '00491811',
        startedAt: new Date(now - 29 * m).toISOString(),
        spans: [
          {
            spanId: 'sp-400', parentId: null, service: 'svc-api-edge',
            operation: 'envoy.proxy.ingress', resource: 'POST /v2/billing/prorate',
            startMs: 0, durationMs: 318, status: 'WARN', host: 'envoy-us-01',
            tags: { 'http.method': 'POST', 'http.status_code': 409, 'tenant': 'vertex_logistics' }
          },
          {
            spanId: 'sp-401', parentId: 'sp-400', service: 'svc-billing-stripe',
            operation: 'billing.proration.exec', resource: 'StripeProrationService.apply',
            startMs: 14, durationMs: 292, status: 'WARN', host: 'bill-worker-01',
            tags: { 'idempotency.key': 'idem_9182a44c', 'stripe.invoice': 'INV-2026-88412' }
          },
          {
            spanId: 'sp-402', parentId: 'sp-401', service: 'svc-postgres-primary',
            operation: 'pg.query', resource: 'INSERT INTO billing_ledger ... ON CONFLICT',
            startMs: 28, durationMs: 118, status: 'WARN', host: 'rds-pg-primary-bom',
            tags: { 'db.system': 'postgresql', 'conflict.constraint': 'uniq_idem_key_invoice' }
          },
          {
            spanId: 'sp-403', parentId: 'sp-401', service: 'svc-billing-stripe',
            operation: 'stripe.api.get_invoice', resource: 'GET api.stripe.com/v1/invoices',
            startMs: 152, durationMs: 146, status: 'OK', host: 'bill-worker-01',
            tags: { 'http.status_code': 200, 'stripe.status': 'already_finalized' }
          }
        ]
      },
      {
        traceId: 'dd-trace-sf-210',
        rootService: 'svc-api-edge',
        resource: 'POST /v2/webhooks/dispatch (Healthy Baseline v4.12.2)',
        env: 'prod-ap-south-1',
        build: 'v4.12.2',
        httpStatus: 200,
        status: 'OK',
        durationMs: 165,
        accountName: 'Acme FinTech Corp',
        linkedCaseId: '',
        linkedCaseNumber: '',
        startedAt: new Date(now - 55 * m).toISOString(),
        spans: [
          {
            spanId: 'sp-500', parentId: null, service: 'svc-api-edge',
            operation: 'envoy.proxy.ingress', resource: 'POST /v2/webhooks/dispatch',
            startMs: 0, durationMs: 165, status: 'OK', host: 'envoy-ap-01',
            tags: { 'http.method': 'POST', 'http.status_code': 200, 'edge.pop': 'BOM-02' }
          },
          {
            spanId: 'sp-501', parentId: 'sp-500', service: 'svc-webhook-dispatcher',
            operation: 'http.server.handle', resource: 'WebhookController.dispatch',
            startMs: 12, durationMs: 146, status: 'OK', host: 'wh-disp-bom-01',
            tags: { 'service.version': 'v4.12.2', 'pool.max_size': 250, 'pool.active': 62 }
          },
          {
            spanId: 'sp-502', parentId: 'sp-501', service: 'svc-webhook-dispatcher',
            operation: 'hikaricp.pool.acquire', resource: 'HikariPool-1.getConnection()',
            startMs: 16, durationMs: 6, status: 'OK', host: 'wh-disp-bom-01',
            tags: { 'pool.name': 'HikariPool-1', 'pool.active': 62, 'pool.idle': 188 }
          },
          {
            spanId: 'sp-503', parentId: 'sp-501', service: 'svc-postgres-primary',
            operation: 'pg.query', resource: 'UPDATE webhook_deliveries SET status=$1 WHERE id=$2',
            startMs: 24, durationMs: 42, status: 'OK', host: 'rds-pg-primary-bom',
            tags: { 'db.system': 'postgresql', 'db.lock_wait_ms': 2, 'db.connections_pct': '38%' }
          },
          {
            spanId: 'sp-504', parentId: 'sp-501', service: 'svc-sf-sync-bridge',
            operation: 'sf.chatter.emit', resource: 'Notify Delivery Event',
            startMs: 70, durationMs: 82, status: 'OK', host: 'sf-sync-01',
            tags: { 'sf.object': 'CaseFeed', 'http.status_code': 201 }
          }
        ]
      }
    ];
  }

  const SAMPLE_OTEL_JSON = JSON.stringify({
    traceId: 'dd-trace-otel-7741',
    rootService: 'svc-api-edge',
    resource: 'GET /v2/reports/export-csv',
    env: 'prod-eu-west-1',
    build: 'v5.2.1',
    httpStatus: 502,
    status: 'ERROR',
    durationMs: 4820,
    accountName: 'Nordic Freight Group',
    spans: [
      { spanId: 'ot-1', parentId: null, service: 'svc-api-edge', operation: 'envoy.proxy.ingress', resource: 'GET /v2/reports/export-csv', startMs: 0, durationMs: 4820, status: 'ERROR', host: 'envoy-eu-01', tags: { 'http.status_code': 502 } },
      { spanId: 'ot-2', parentId: 'ot-1', service: 'svc-sf-sync-bridge', operation: 'csv.stream.generate', resource: 'ExportWorker.streamUTF8', startMs: 18, durationMs: 4780, status: 'ERROR', host: 'sf-sync-02', tags: { 'error.message': 'Container OOMKilled (exitCode 137) at 2048Mi heap' } },
      { spanId: 'ot-3', parentId: 'ot-2', service: 'svc-postgres-primary', operation: 'pg.query', resource: 'SELECT * FROM case_exports WHERE org=$1', startMs: 42, durationMs: 1920, status: 'OK', host: 'rds-pg-replica-01', tags: { 'db.rows_returned': 185000 } }
    ]
  }, null, 2);

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let traces = buildSeedTraces();

  const ui = {
    tab: 'waterfall', // 'waterfall' | 'topology' | 'compare' | 'ingest'
    viewMode: 'waterfall', // 'waterfall' | 'flamegraph'
    selectedTraceId: 'dd-trace-9f8a7c412',
    selectedSpanId: 'sp-104',
    search: '',
    statusFilter: 'all', // 'all' | 'ERROR' | 'WARN' | 'OK' | 'SLOW'
    serviceFilter: 'all',
    compareLeftId: 'dd-trace-9f8a7c412',
    compareRightId: 'dd-trace-sf-210',
    ingestJson: '',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (apm- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('apm-styles')) return;
    const style = document.createElement('style');
    style.id = 'apm-styles';
    style.textContent = `
      .apm-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .apm-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .apm-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .apm-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .apm-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .apm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .apm-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .apm-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .apm-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .apm-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .apm-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .apm-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .apm-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .apm-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .apm-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .apm-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .apm-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .apm-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }

      .apm-workbench { display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 18px; align-items: start; }
      .apm-split-eq { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      .apm-trace-item {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        cursor: pointer; display: flex; flex-direction: column; gap: 5px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .apm-trace-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .apm-trace-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .apm-trace-item.st-ERROR { border-left-color: var(--status-crit); }
      .apm-trace-item.st-WARN { border-left-color: var(--status-warn); }

      /* Waterfall Timeline */
      .apm-wf-wrap { display: flex; flex-direction: column; gap: 6px; }
      .apm-wf-scale {
        display: grid; grid-template-columns: 270px 1fr; gap: 12px; padding: 0 10px 6px;
        border-bottom: 1px solid var(--border-subtle); font-family: var(--font-mono); font-size: 10.5px; color: var(--text-muted);
      }
      .apm-wf-row {
        display: grid; grid-template-columns: 270px 1fr; gap: 12px; align-items: center;
        padding: 8px 10px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); cursor: pointer;
        transition: border-color 150ms ease, background 150ms ease;
      }
      .apm-wf-row:hover { border-color: var(--accent-primary); }
      .apm-wf-row.selected { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.14); }
      .apm-wf-track {
        position: relative; height: 22px; border-radius: 7px; background: var(--bg-input);
        overflow: hidden; border: 1px solid var(--border-subtle);
      }
      .apm-wf-bar {
        position: absolute; top: 2px; bottom: 2px; border-radius: 5px; min-width: 5px;
        display: flex; align-items: center; padding: 0 6px; font-family: var(--font-mono);
        font-size: 10.5px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }
      .apm-wf-bar.is-crit-path { outline: 2px solid #f43f5e; outline-offset: -1px; }

      /* Flamegraph Stacked View */
      .apm-flame-wrap { display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 12px; background: var(--bg-input); border: 1px solid var(--border-subtle); }
      .apm-flame-level { position: relative; height: 32px; width: 100%; }
      .apm-flame-block {
        position: absolute; top: 0; height: 30px; border-radius: 7px; padding: 0 8px;
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        font-family: var(--font-mono); font-size: 11px; font-weight: 700; color: #fff;
        cursor: pointer; overflow: hidden; white-space: nowrap; min-width: 14px;
        border: 1px solid rgba(255, 255, 255, 0.35);
        transition: transform 150ms ease, filter 150ms ease;
      }
      .apm-flame-block:hover { filter: brightness(1.12); transform: translateY(-1px); z-index: 5; }
      .apm-flame-block.selected { box-shadow: 0 0 0 2.5px #ffffff, 0 0 0 4.5px var(--accent-primary); z-index: 6; }

      /* Span Tags Grid */
      .apm-tag-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px; }
      .apm-tag-item {
        padding: 9px 11px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono); font-size: 11.5px; word-break: break-word;
      }
      .apm-tag-item small { display: block; font-size: 10px; color: var(--text-muted); margin-bottom: 2px; }

      /* Topology SVG */
      .apm-topo-box {
        padding: 14px; border-radius: 14px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); overflow-x: auto;
      }
      .apm-topo-svg { width: 100%; min-width: 680px; height: 330px; display: block; }
      .apm-topo-node { cursor: pointer; transition: opacity 150ms ease; }
      .apm-topo-node:hover { opacity: 0.88; }

      .apm-input, .apm-select, .apm-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .apm-textarea { min-height: 200px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .apm-input:focus, .apm-select:focus, .apm-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .apm-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 300px; overflow-y: auto;
      }

      .apm-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .apm-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .apm-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .apm-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .apm-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .apm-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .apm-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .apm-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .apm-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .apm-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .apm-diff-row {
        display: grid; grid-template-columns: 1.2fr 0.7fr 0.7fr 0.8fr; gap: 10px; align-items: center;
        padding: 10px 13px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono); font-size: 12px;
      }

      @media (max-width: 1020px) {
        .apm-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .apm-wrap { gap: 14px; }
        .apm-header { padding: 16px; }
        .apm-header h2 { font-size: 17px; }
        .apm-toolbar { width: 100%; }
        .apm-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .apm-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .apm-stat { padding: 13px 14px; }
        .apm-stat-val { font-size: 20px; }
        .apm-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .apm-tabs::-webkit-scrollbar { display: none; }
        .apm-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .apm-wf-scale, .apm-wf-row { grid-template-columns: 1fr; gap: 6px; }
        .apm-split-eq, .apm-diff-row { grid-template-columns: 1fr; }
        .apm-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. TRACE TREE, SELF-TIME, CRITICAL PATH & SERVICE DIFF CALCULATORS
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function serviceColor(svc) {
    return SERVICE_COLORS[svc] || '#3b82f6';
  }

  function scrubText(str) {
    const raw = String(str ?? '');
    if (window.OpsGuard?.scrub) return window.OpsGuard.scrub(raw).cleaned;
    return raw.replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]').replace(/(sk-[A-Za-z0-9_-]{12,})/g, '[REDACTED_KEY]');
  }

  function analyzeTrace(trace) {
    const spans = Array.isArray(trace?.spans) ? trace.spans : [];
    const byId = new Map(spans.map((s) => [s.spanId, s]));
    const childrenMap = new Map();
    spans.forEach((s) => {
      const pid = s.parentId || '__ROOT__';
      if (!childrenMap.has(pid)) childrenMap.set(pid, []);
      childrenMap.get(pid).push(s);
    });

    const ordered = [];
    function walk(parentId, depth) {
      const kids = (childrenMap.get(parentId) || []).slice().sort((a, b) => a.startMs - b.startMs);
      kids.forEach((sp) => {
        const directKids = childrenMap.get(sp.spanId) || [];
        const childDur = directKids.reduce((acc, k) => acc + (k.durationMs || 0), 0);
        const selfMs = Math.max(0, (sp.durationMs || 0) - childDur);
        const pct = trace.durationMs ? Number(((sp.durationMs / trace.durationMs) * 100).toFixed(1)) : 0;
        const selfPct = trace.durationMs ? Number(((selfMs / trace.durationMs) * 100).toFixed(1)) : 0;
        ordered.push({ ...sp, depth, selfMs, pct, selfPct });
        walk(sp.spanId, depth + 1);
      });
    }
    walk('__ROOT__', 0);

    // Fallback if parent pointers were disconnected in an imported OTel file
    if (ordered.length < spans.length) {
      const seen = new Set(ordered.map((x) => x.spanId));
      spans.forEach((sp) => {
        if (!seen.has(sp.spanId)) {
          const pct = trace.durationMs ? Number((((sp.durationMs || 0) / trace.durationMs) * 100).toFixed(1)) : 0;
          ordered.push({ ...sp, depth: 0, selfMs: sp.durationMs || 0, pct, selfPct: pct });
        }
      });
    }

    // Bottleneck = span with highest selfMs (or error leaf)
    let bottleneck = ordered[0] || null;
    ordered.forEach((sp) => {
      if (!bottleneck || sp.selfMs > bottleneck.selfMs) bottleneck = sp;
    });

    // Service breakdown
    const svcMap = {};
    ordered.forEach((sp) => {
      svcMap[sp.service] = (svcMap[sp.service] || 0) + sp.selfMs;
    });

    return { ordered, bottleneck, svcMap, maxDepth: Math.max(0, ...ordered.map((x) => x.depth)), byId };
  }

  function compareTwoTraces(leftTrace, rightTrace) {
    if (!leftTrace || !rightTrace) return [];
    const la = analyzeTrace(leftTrace);
    const ra = analyzeTrace(rightTrace);
    const allServices = Array.from(new Set([...Object.keys(la.svcMap), ...Object.keys(ra.svcMap)]));
    return allServices.map((svc) => {
      const lMs = la.svcMap[svc] || 0;
      const rMs = ra.svcMap[svc] || 0;
      const delta = lMs - rMs;
      return { service: svc, leftMs: lMs, rightMs: rMs, deltaMs: delta };
    }).sort((a, b) => Math.abs(b.deltaMs) - Math.abs(a.deltaMs));
  }

  function getFilteredTraces() {
    const q = ui.search.trim().toLowerCase();
    return traces.filter((t) => {
      if (ui.statusFilter === 'SLOW' && t.durationMs < 1000) return false;
      if (ui.statusFilter !== 'all' && ui.statusFilter !== 'SLOW' && t.status !== ui.statusFilter) return false;
      if (ui.serviceFilter !== 'all' && !t.spans.some((s) => s.service === ui.serviceFilter)) return false;
      if (!q) return true;
      return (
        t.traceId.toLowerCase().includes(q) ||
        t.resource.toLowerCase().includes(q) ||
        (t.accountName || '').toLowerCase().includes(q) ||
        t.spans.some((s) => s.service.toLowerCase().includes(q) || s.operation.toLowerCase().includes(q))
      );
    });
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE, CORRELATION & GLOBAL API: window.OpsAPM
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('apm_traces_v1');
        if (Array.isArray(saved) && saved.length) traces = saved;
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('apm_traces_v1', traces.slice(0, 40), { pinned: true });
    }
  }

  function ensureScript(src, globalName) {
    if (window[globalName]) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(Boolean(window[globalName]));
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

  const OpsAPM = {
    async ready() { await hydrate(); return traces.slice(); },
    list: () => traces.slice(),
    getById: (tid) => traces.find((t) => t.traceId === tid) || null,
    analyze: analyzeTrace
  };
  window.OpsAPM = OpsAPM;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const filtered = getFilteredTraces();
    let activeTrace = traces.find((t) => t.traceId === ui.selectedTraceId) || filtered[0] || traces[0];
    if (activeTrace) ui.selectedTraceId = activeTrace.traceId;

    const analysis = activeTrace ? analyzeTrace(activeTrace) : null;
    let activeSpan = analysis?.ordered.find((s) => s.spanId === ui.selectedSpanId) || analysis?.bottleneck || analysis?.ordered[0] || null;
    if (activeSpan) ui.selectedSpanId = activeSpan.spanId;

    const errTraces = traces.filter((t) => t.status === 'ERROR').length;
    const slowTraces = traces.filter((t) => t.durationMs >= 1000).length;
    const totalSpans = traces.reduce((acc, t) => acc + (t.spans?.length || 0), 0);
    const allServices = Array.from(new Set(traces.flatMap((t) => t.spans.map((s) => s.service))));

    // Correlated logs from Part 17 if loaded
    const correlatedLogs = (window.OpsLogs?.list?.() || []).filter(
      (l) => activeTrace && l.traceId === activeTrace.traceId
    );

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="apm-wrap">
        <!-- HEADER -->
        <section class="apm-header">
          <div>
            <h2>
              🔥 Distributed APM Trace &amp; Flamegraph Explorer
              <span class="apm-badge ${errTraces ? 'apm-b-crit' : 'apm-b-ok'}">
                ${errTraces ? `${errTraces} ERROR TRACE(S)` : 'ALL TRACES HEALTHY'}
              </span>
            </h2>
            <p>Inspect end-to-end distributed span waterfalls, flamegraphs, critical-path bottlenecks, service topology, and correlated Part 17 logs.</p>
          </div>
          <div class="apm-toolbar">
            <button type="button" class="btn-secondary" id="apmExportBtn">⬇ Export Trace .json</button>
            <button type="button" class="btn-primary" id="apmAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing Critical Path...' : '🤖 AI Bottleneck Diagnosis'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="apm-stats">
          <div class="apm-stat">
            <div class="apm-stat-lbl">Captured Traces</div>
            <div class="apm-stat-val">${traces.length}</div>
            <div class="apm-stat-sub">${totalSpans} spans across ${allServices.length} services</div>
          </div>
          <div class="apm-stat">
            <div class="apm-stat-lbl">Failing / Slow Traces</div>
            <div class="apm-stat-val" style="color:${errTraces ? 'var(--status-crit)' : 'var(--status-ok)'};">${errTraces} err / ${slowTraces} slow</div>
            <div class="apm-stat-sub">Threshold: HTTP 5xx/4xx or ≥ 1,000ms</div>
          </div>
          <div class="apm-stat">
            <div class="apm-stat-lbl">Active Trace Bottleneck</div>
            <div class="apm-stat-val" style="font-size:19px;margin-top:8px;color:var(--status-warn);">${analysis?.bottleneck ? `${analysis.bottleneck.selfMs}ms (${analysis.bottleneck.selfPct}%)` : '—'}</div>
            <div class="apm-stat-sub">${analysis?.bottleneck ? `${escapeHtml(analysis.bottleneck.service)} • ${escapeHtml(analysis.bottleneck.operation)}` : 'Select a trace'}</div>
          </div>
          <div class="apm-stat">
            <div class="apm-stat-lbl">Correlated Logs (Part 17)</div>
            <div class="apm-stat-val" style="color:var(--accent-primary);">${correlatedLogs.length}</div>
            <div class="apm-stat-sub">Matching <code>${escapeHtml(activeTrace?.traceId || '—')}</code></div>
          </div>
        </section>

        <!-- AI CRITICAL-PATH BRIEF -->
        ${ui.aiBrief ? `
          <section class="apm-card">
            <div class="apm-card-head">
              <span>🤖 AI Critical-Path Bottleneck Diagnosis <span class="apm-badge apm-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="apm-mini-btn" id="apmCopyAiBtn">📋 Copy</button>
                <button type="button" class="apm-mini-btn" id="apmCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="apm-card-body">
              <div class="apm-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="apm-tabs">
          <button type="button" class="apm-tab ${ui.tab === 'waterfall' ? 'active' : ''}" data-apm-tab="waterfall">🔥 Trace Waterfall &amp; Flamegraph</button>
          <button type="button" class="apm-tab ${ui.tab === 'topology' ? 'active' : ''}" data-apm-tab="topology">🕸️ Service Topology Map</button>
          <button type="button" class="apm-tab ${ui.tab === 'compare' ? 'active' : ''}" data-apm-tab="compare">⚖️ Trace Diff &amp; Regression</button>
          <button type="button" class="apm-tab ${ui.tab === 'ingest' ? 'active' : ''}" data-apm-tab="ingest">📥 Ingest OTel / Datadog JSON</button>
        </div>

        ${ui.tab === 'waterfall' ? renderWaterfallTab(filtered, activeTrace, analysis, activeSpan, correlatedLogs, allServices, isReadOnly) : ''}
        ${ui.tab === 'topology' ? renderTopologyTab() : ''}
        ${ui.tab === 'compare' ? renderCompareTab() : ''}
        ${ui.tab === 'ingest' ? renderIngestTab() : ''}
      </div>
    `;

    wireEvents(ctx, activeTrace, analysis, activeSpan, user, isReadOnly);
  }

  function renderWaterfallTab(filtered, activeTrace, analysis, activeSpan, correlatedLogs, allServices, isReadOnly) {
    return `
      <div class="apm-workbench">
        <!-- LEFT: TRACE LIST -->
        <aside class="apm-card">
          <div class="apm-card-head">
            <span>🔎 Trace Stream (${filtered.length})</span>
            <button type="button" class="apm-mini-btn" id="apmResetTracesBtn" title="Restore demo traces">↺</button>
          </div>
          <div class="apm-card-body" style="gap:10px;">
            <input type="search" id="apmSearchInp" class="apm-input" value="${escapeHtml(ui.search)}" placeholder="Search traceId, endpoint, service..." />
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${['all', 'ERROR', 'WARN', 'SLOW', 'OK'].map((st) => `
                <button type="button" class="apm-mini-btn" style="padding:4px 8px;font-size:11px;${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-st-filter="${st}">
                  ${st === 'all' ? 'All' : st}
                </button>
              `).join('')}
            </div>
            <select id="apmSvcFilterSel" class="apm-select" style="padding:7px 10px;font-size:12px;">
              <option value="all">All Services (${allServices.length})</option>
              ${allServices.map((s) => `<option value="${escapeHtml(s)}" ${ui.serviceFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
            </select>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:540px;overflow-y:auto;">
              ${filtered.map((t) => {
                const stCls = t.status === 'ERROR' ? 'apm-b-crit' : t.status === 'WARN' ? 'apm-b-warn' : 'apm-b-ok';
                return `
                  <div class="apm-trace-item st-${escapeHtml(t.status)} ${activeTrace && t.traceId === activeTrace.traceId ? 'active' : ''}" data-pick-trace="${escapeHtml(t.traceId)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <span class="apm-badge ${stCls}" style="font-size:10px;padding:2px 7px;">HTTP ${t.httpStatus}</span>
                      <strong style="font-family:var(--font-mono);font-size:12px;color:${t.durationMs >= 1000 ? 'var(--status-crit)' : 'var(--text-primary)'};">${t.durationMs.toLocaleString()}ms</strong>
                    </div>
                    <strong style="font-size:12.5px;line-height:1.35;">${escapeHtml(t.resource)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);display:flex;justify-content:space-between;gap:6px;">
                      <span>${escapeHtml(t.traceId)}</span>
                      <span>${t.spans.length} spans</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:20px;color:var(--text-muted);font-size:12.5px;">No traces match filters.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: WATERFALL / FLAMEGRAPH + SPAN INSPECTOR -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeTrace && analysis ? `
            <section class="apm-card">
              <div class="apm-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeTrace.resource)}</span>
                  <code style="font-size:11.5px;">${escapeHtml(activeTrace.traceId)}</code>
                  <span class="apm-badge ${activeTrace.status === 'ERROR' ? 'apm-b-crit' : activeTrace.status === 'WARN' ? 'apm-b-warn' : 'apm-b-ok'}">HTTP ${activeTrace.httpStatus} • ${activeTrace.durationMs.toLocaleString()}ms</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="apm-mini-btn" data-view-mode="waterfall" style="${ui.viewMode === 'waterfall' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">📊 Waterfall</button>
                  <button type="button" class="apm-mini-btn" data-view-mode="flamegraph" style="${ui.viewMode === 'flamegraph' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">🔥 Flamegraph</button>
                  ${activeTrace.linkedCaseId ? `<button type="button" class="apm-mini-btn" data-open-case="${escapeHtml(activeTrace.linkedCaseId)}">🔎 Case #${escapeHtml(activeTrace.linkedCaseNumber)}</button>` : ''}
                  ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:6px 11px;font-size:12px;" id="apmSpawnCaseBtn">🎫 Escalate Trace</button>` : ''}
                </div>
              </div>
              <div class="apm-card-body">
                <!-- Service Color Legend -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:11.5px;">
                  ${Object.entries(analysis.svcMap).map(([svc, ms]) => `
                    <span class="apm-badge apm-b-muted" style="border-left:4px solid ${serviceColor(svc)};">
                      ${escapeHtml(svc)}: <strong>${ms}ms</strong>
                    </span>
                  `).join('')}
                  <span style="margin-left:auto;font-size:11px;color:var(--text-muted);">🔴 Red outline = Critical Bottleneck Span</span>
                </div>

                ${ui.viewMode === 'waterfall' ? renderWaterfallRows(activeTrace, analysis, activeSpan) : renderFlamegraph(activeTrace, analysis, activeSpan)}
              </div>
            </section>

            <!-- SPAN INSPECTOR & CORRELATED LOGS -->
            ${activeSpan ? `
              <section class="apm-card">
                <div class="apm-card-head">
                  <span>
                    🔎 Span Inspector: <code style="font-size:12px;">${escapeHtml(activeSpan.operation)}</code>
                    <span class="apm-badge ${activeSpan.status === 'ERROR' ? 'apm-b-crit' : activeSpan.status === 'WARN' ? 'apm-b-warn' : 'apm-b-ok'}" style="margin-left:6px;">${escapeHtml(activeSpan.status)}</span>
                  </span>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="apm-mini-btn" id="apmJumpDdBtn">🐶 Open Part 16 Signals</button>
                    <button type="button" class="apm-mini-btn" id="apmJumpLogsBtn">🔬 Open Part 17 Logs</button>
                  </div>
                </div>
                <div class="apm-card-body">
                  <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    <span class="apm-badge apm-b-info">Service: ${escapeHtml(activeSpan.service)}</span>
                    <span class="apm-badge apm-b-muted">Host: ${escapeHtml(activeSpan.host || 'unknown')}</span>
                    <span class="apm-badge apm-b-warn">Total: ${activeSpan.durationMs}ms (${activeSpan.pct}%)</span>
                    <span class="apm-badge apm-b-ai">Self Time: ${activeSpan.selfMs}ms (${activeSpan.selfPct}%)</span>
                    <span class="apm-badge apm-b-muted">Offset: +${activeSpan.startMs}ms</span>
                  </div>

                  <div style="font-family:var(--font-mono);font-size:12.5px;padding:10px 13px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                    <strong>Resource:</strong> ${escapeHtml(activeSpan.resource)}
                  </div>

                  <div>
                    <strong style="font-size:12px;display:block;margin-bottom:7px;">🏷️ Span Tags &amp; Diagnostic Attributes</strong>
                    <div class="apm-tag-grid">
                      ${Object.entries(activeSpan.tags || {}).map(([k, v]) => `
                        <div class="apm-tag-item">
                          <small>${escapeHtml(k)}</small>
                          <span style="color:${/error/i.test(k) ? 'var(--status-crit)' : 'var(--text-primary)'};font-weight:600;">${escapeHtml(v)}</span>
                        </div>
                      `).join('') || `<div style="font-size:12px;color:var(--text-muted);">No tags attached to this span.</div>`}
                    </div>
                  </div>

                  ${correlatedLogs.length ? `
                    <div>
                      <strong style="font-size:12px;display:block;margin-bottom:7px;">📜 Correlated Logs from Part 17 (${correlatedLogs.length})</strong>
                      <div style="display:flex;flex-direction:column;gap:6px;">
                        ${correlatedLogs.slice(0, 4).map((l) => `
                          <div style="padding:8px 11px;border-radius:9px;background:var(--bg-input);border:1px solid var(--border-subtle);font-family:var(--font-mono);font-size:11.5px;">
                            <span class="apm-badge ${l.level === 'ERROR' ? 'apm-b-crit' : 'apm-b-warn'}" style="font-size:10px;padding:1px 6px;">${escapeHtml(l.level)}</span>
                            <strong>${escapeHtml(l.service)}</strong> — ${escapeHtml(l.message)}
                          </div>
                        `).join('')}
                      </div>
                    </div>
                  ` : ''}
                </div>
              </section>
            ` : ''}
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderWaterfallRows(trace, analysis, activeSpan) {
    const total = Math.max(1, trace.durationMs);
    const t25 = Math.round(total * 0.25);
    const t50 = Math.round(total * 0.50);
    const t75 = Math.round(total * 0.75);

    return `
      <div class="apm-wf-wrap">
        <div class="apm-wf-scale">
          <span>Service &amp; Operation</span>
          <div style="display:flex;justify-content:space-between;">
            <span>0ms</span><span>${t25}ms</span><span>${t50}ms</span><span>${t75}ms</span><span>${total.toLocaleString()}ms</span>
          </div>
        </div>
        ${analysis.ordered.map((sp) => {
          const leftPct = Math.min(96, (sp.startMs / total) * 100);
          const widthPct = Math.max(1.8, Math.min(100 - leftPct, (sp.durationMs / total) * 100));
          const isBot = analysis.bottleneck && sp.spanId === analysis.bottleneck.spanId;
          const isSel = activeSpan && sp.spanId === activeSpan.spanId;
          const col = sp.status === 'ERROR' ? '#f43f5e' : serviceColor(sp.service);
          return `
            <div class="apm-wf-row ${isSel ? 'selected' : ''}" data-pick-span="${escapeHtml(sp.spanId)}">
              <div style="padding-left:${sp.depth * 14}px;min-width:0;">
                <div style="display:flex;align-items:center;gap:6px;">
                  <span style="width:8px;height:8px;border-radius:50%;background:${serviceColor(sp.service)};flex-shrink:0;"></span>
                  <strong style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(sp.service)}</strong>
                  ${sp.status === 'ERROR' ? '<span style="color:var(--status-crit);font-size:11px;font-weight:800;">ERR</span>' : ''}
                </div>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                  ${escapeHtml(sp.operation)}
                </div>
              </div>
              <div class="apm-wf-track">
                <div class="apm-wf-bar ${isBot ? 'is-crit-path' : ''}" style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;background:${col};">
                  ${sp.durationMs.toLocaleString()}ms
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderFlamegraph(trace, analysis, activeSpan) {
    const total = Math.max(1, trace.durationMs);
    const levels = [];
    for (let d = 0; d <= analysis.maxDepth; d++) {
      levels.push(analysis.ordered.filter((s) => s.depth === d));
    }

    return `
      <div class="apm-flame-wrap">
        <div style="font-size:11.5px;color:var(--text-muted);margin-bottom:4px;">Click any flame block to inspect its tags, SQL query, and self-time breakdown:</div>
        ${levels.map((row) => `
          <div class="apm-flame-level">
            ${row.map((sp) => {
              const leftPct = Math.min(95, (sp.startMs / total) * 100);
              const widthPct = Math.max(4, Math.min(100 - leftPct, (sp.durationMs / total) * 100));
              const col = sp.status === 'ERROR' ? '#e11d48' : serviceColor(sp.service);
              const isSel = activeSpan && sp.spanId === activeSpan.spanId;
              return `
                <div class="apm-flame-block ${isSel ? 'selected' : ''}" data-pick-span="${escapeHtml(sp.spanId)}"
                  style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;background:${col};"
                  title="${escapeHtml(sp.service)} • ${escapeHtml(sp.operation)} (${sp.durationMs}ms)">
                  <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(sp.service)}:${escapeHtml(sp.operation)}</span>
                  <span>${sp.durationMs}ms</span>
                </div>
              `;
            }).join('')}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderTopologyTab() {
    const nodes = [
      { id: 'svc-api-edge', x: 75, y: 155, status: 'OK', sub: 'p99 138ms • Edge' },
      { id: 'svc-webhook-dispatcher', x: 345, y: 62, status: 'ERROR', sub: '504 Storm • v4.12.3' },
      { id: 'svc-sso-gateway', x: 345, y: 155, status: 'WARN', sub: '401 SAML Loop' },
      { id: 'svc-billing-stripe', x: 345, y: 248, status: 'WARN', sub: '409 Idempotency' },
      { id: 'svc-postgres-primary', x: 645, y: 112, status: 'WARN', sub: '88% Conn Pool' },
      { id: 'svc-sf-sync-bridge', x: 645, y: 235, status: 'OK', sub: 'Healthy Sync' }
    ];
    const edges = [
      { from: 'svc-api-edge', to: 'svc-webhook-dispatcher', label: '30,018ms • ERR', color: '#f43f5e' },
      { from: 'svc-api-edge', to: 'svc-sso-gateway', label: '215ms • 401', color: '#f59e0b' },
      { from: 'svc-api-edge', to: 'svc-billing-stripe', label: '318ms • 409', color: '#f59e0b' },
      { from: 'svc-webhook-dispatcher', to: 'svc-postgres-primary', label: 'HikariCP Wait', color: '#f43f5e' },
      { from: 'svc-webhook-dispatcher', to: 'svc-sf-sync-bridge', label: '82ms • OK', color: '#10b981' },
      { from: 'svc-billing-stripe', to: 'svc-postgres-primary', label: '118ms • Lock', color: '#f59e0b' }
    ];
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

    return `
      <section class="apm-card">
        <div class="apm-card-head">
          <span>🕸️ Live Distributed Service Dependency Map (Click any Service Node to Filter Traces)</span>
          <span class="apm-badge apm-b-info">6 Instrumented Services</span>
        </div>
        <div class="apm-card-body">
          <div class="apm-topo-box">
            <svg class="apm-topo-svg" viewBox="0 0 820 320" aria-label="Service Dependency Map">
              <defs>
                <marker id="apmArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor" opacity="0.6" />
                </marker>
              </defs>
              ${edges.map((e) => {
                const a = byId[e.from];
                const b = byId[e.to];
                const x1 = a.x + 150;
                const y1 = a.y + 24;
                const x2 = b.x - 6;
                const y2 = b.y + 24;
                const mx = (x1 + x2) / 2;
                const my = (y1 + y2) / 2;
                return `
                  <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="${e.color}" stroke-width="2.6" stroke-dasharray="${e.color === '#f43f5e' ? '6 4' : 'none'}" marker-end="url(#apmArrow)" opacity="0.88" />
                  <rect x="${mx - 48}" y="${my - 11}" width="96" height="19" rx="9" fill="rgba(15,23,42,0.82)" stroke="${e.color}" stroke-width="1" />
                  <text x="${mx}" y="${my + 2}" text-anchor="middle" fill="#f8fafc" font-size="9.5" font-family="monospace" font-weight="700">${escapeHtml(e.label)}</text>
                `;
              }).join('')}

              ${nodes.map((n) => {
                const ring = n.status === 'ERROR' ? '#f43f5e' : n.status === 'WARN' ? '#f59e0b' : '#10b981';
                return `
                  <g class="apm-topo-node" data-topo-svc="${escapeHtml(n.id)}">
                    <rect x="${n.x}" y="${n.y}" width="154" height="48" rx="12" fill="rgba(15,23,42,0.86)" stroke="${ring}" stroke-width="2.2" />
                    <circle cx="${n.x + 14}" cy="${n.y + 18}" r="4.5" fill="${serviceColor(n.id)}" />
                    <text x="${n.x + 25}" y="${n.y + 21}" fill="#ffffff" font-size="10.5" font-family="monospace" font-weight="700">${escapeHtml(n.id.replace('svc-', ''))}</text>
                    <text x="${n.x + 14}" y="${n.y + 37}" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">${escapeHtml(n.sub)}</text>
                  </g>
                `;
              }).join('')}
            </svg>
          </div>
        </div>
      </section>
    `;
  }

  function renderCompareTab() {
    const leftT = traces.find((t) => t.traceId === ui.compareLeftId) || traces[0];
    const rightT = traces.find((t) => t.traceId === ui.compareRightId) || traces[traces.length - 1];
    const rows = compareTwoTraces(leftT, rightT);
    const totalDelta = (leftT?.durationMs || 0) - (rightT?.durationMs || 0);

    return `
      <section class="apm-card">
        <div class="apm-card-head">
          <span>⚖️ Trace-to-Trace Latency Regression Diff</span>
          <span class="apm-badge ${totalDelta > 0 ? 'apm-b-crit' : 'apm-b-ok'}">
            Total Delta: ${totalDelta >= 0 ? '+' : ''}${totalDelta.toLocaleString()}ms
          </span>
        </div>
        <div class="apm-card-body">
          <div class="apm-split-eq">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--status-crit);margin-bottom:5px;">Trace A (Target / Regression)</label>
              <select id="apmCmpLeftSel" class="apm-select">
                ${traces.map((t) => `<option value="${escapeHtml(t.traceId)}" ${leftT && t.traceId === leftT.traceId ? 'selected' : ''}>${escapeHtml(t.traceId)} — ${escapeHtml(t.resource)} (${t.durationMs}ms)</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--status-ok);margin-bottom:5px;">Trace B (Baseline Reference)</label>
              <select id="apmCmpRightSel" class="apm-select">
                ${traces.map((t) => `<option value="${escapeHtml(t.traceId)}" ${rightT && t.traceId === rightT.traceId ? 'selected' : ''}>${escapeHtml(t.traceId)} — ${escapeHtml(t.resource)} (${t.durationMs}ms)</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            <div class="apm-diff-row" style="background:transparent;border:none;font-size:11px;color:var(--text-muted);font-weight:700;">
              <span>SERVICE</span><span>TRACE A SELF-TIME</span><span>TRACE B SELF-TIME</span><span>REGRESSION DELTA</span>
            </div>
            ${rows.map((r) => `
              <div class="apm-diff-row">
                <strong style="display:flex;align-items:center;gap:7px;">
                  <span style="width:9px;height:9px;border-radius:50%;background:${serviceColor(r.service)};"></span>
                  ${escapeHtml(r.service)}
                </strong>
                <span>${r.leftMs.toLocaleString()}ms</span>
                <span>${r.rightMs.toLocaleString()}ms</span>
                <span>
                  <span class="apm-badge ${r.deltaMs > 100 ? 'apm-b-crit' : r.deltaMs < 0 ? 'apm-b-ok' : 'apm-b-muted'}">
                    ${r.deltaMs >= 0 ? '+' : ''}${r.deltaMs.toLocaleString()}ms
                  </span>
                </span>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderIngestTab() {
    return `
      <section class="apm-card">
        <div class="apm-card-head">
          <span>📥 Ingest OpenTelemetry / Datadog APM Trace JSON</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="apm-mini-btn" id="apmLoadOtelSampleBtn">⚡ Load Sample OOM 502 Trace</button>
            <button type="button" class="apm-mini-btn" id="apmUploadTraceBtn">⬆ Upload .json</button>
            <input type="file" id="apmTraceFileInp" accept=".json,application/json" hidden />
          </div>
        </div>
        <div class="apm-card-body">
          <p style="margin:0;font-size:13px;color:var(--text-secondary);">
            Paste a sanitized Datadog or OpenTelemetry trace JSON object with a <code>spans[]</code> array. Sensitive values are auto-scrubbed via Part 05 and saved to OpsVault.
          </p>
          <textarea id="apmIngestArea" class="apm-textarea" placeholder='${escapeHtml(SAMPLE_OTEL_JSON)}'>${escapeHtml(ui.ingestJson)}</textarea>
          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="apmClearIngBtn">Clear</button>
            <button type="button" class="btn-primary" id="apmRunIngBtn">🔥 Parse &amp; Open in Flamegraph</button>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeTrace, analysis, activeSpan, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-apm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.apmTab; renderUI(ctx); });
    });

    // Header Actions
    q('apmExportBtn')?.addEventListener('click', () => {
      if (!activeTrace) return;
      downloadFile(JSON.stringify(activeTrace, null, 2), `${activeTrace.traceId}.json`, 'application/json');
      ctx.toast(`Exported trace ${activeTrace.traceId}.json.`);
    });

    q('apmAiBtn')?.addEventListener('click', async () => {
      if (!activeTrace || !analysis) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const spanSummary = analysis.ordered.map((s) =>
          `${'  '.repeat(s.depth)}[${s.status}] ${s.service} :: ${s.operation} (total=${s.durationMs}ms, self=${s.selfMs}ms, tags=${JSON.stringify(s.tags || {})})`
        ).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Staff Distributed Systems SRE analyzing APM Trace ${activeTrace.traceId} (${activeTrace.resource}, HTTP ${activeTrace.httpStatus}, ${activeTrace.durationMs}ms) for Team Lead Dayanidhi.\n\nSPANS:\n${spanSummary}\n\nProvide: (1) Exact Critical-Path Bottleneck & Why It Happened, (2) Immediate Rollback / Mitigation Action, and (3) Concise Jira Note for L3 Engineering.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('apmCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Critical-Path Diagnosis.');
    });
    q('apmCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Waterfall Filters & Pickers
    q('apmSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#apmSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-st-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.stFilter; renderUI(ctx); });
    });

    q('apmSvcFilterSel')?.addEventListener('change', (e) => { ui.serviceFilter = e.target.value; renderUI(ctx); });

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';
    q('apmResetTracesBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo APM Traces'))) return;
      traces = buildSeedTraces();
      ui.selectedTraceId = traces[0].traceId;
      ui.selectedSpanId = traces[0].spans[4]?.spanId || traces[0].spans[0].spanId;
      await persist();
      ctx.toast('Restored default distributed APM traces.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-trace]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.selectedTraceId = el.dataset.pickTrace;
        const found = traces.find((t) => t.traceId === ui.selectedTraceId);
        const an = found ? analyzeTrace(found) : null;
        ui.selectedSpanId = an?.bottleneck?.spanId || found?.spans?.[0]?.spanId || '';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-view-mode]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.viewMode = btn.dataset.viewMode; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-pick-span]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedSpanId = el.dataset.pickSpan; renderUI(ctx); });
    });

    // Cross-Module Jumps
    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    q('apmJumpDdBtn')?.addEventListener('click', () => {
      const ddId = window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id || 'obs-datadog-dash';
      window.OpsModules?.open(ddId);
    });

    q('apmJumpLogsBtn')?.addEventListener('click', () => {
      const lgId = window.OpsModules?.manifest?.find((m) => String(m.part) === '17')?.id || 'obs-log-cluster';
      window.OpsModules?.open(lgId);
    });

    q('apmSpawnCaseBtn')?.addEventListener('click', async () => {
      if (!activeTrace || !analysis || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Escalate APM Trace'))) return;
      const ok = await ensureScript('js/itil-ticket-queue.js', 'OpsTickets');
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const bot = analysis.bottleneck;
      const created = await window.OpsTickets.create({
        itilType: 'Incident',
        subject: `[APM ${activeTrace.httpStatus}] ${activeTrace.resource} (${activeTrace.durationMs}ms — ${bot?.service || activeTrace.rootService})`,
        description: `Escalated from Part 18 Distributed APM Trace Explorer.\nTrace ID: ${activeTrace.traceId}\nDuration: ${activeTrace.durationMs}ms\nBottleneck Span: ${bot?.service} :: ${bot?.operation} (${bot?.selfMs}ms self-time)\nTags: ${scrubText(JSON.stringify(bot?.tags || {}))}`,
        accountName: activeTrace.accountName || 'Global Platform Fleet',
        contactName: user.name,
        priority: activeTrace.status === 'ERROR' ? 'P0' : 'P1',
        status: 'Escalated to L3',
        queue: 'L3 Engineering Bridge',
        owner: user.name,
        cmdbCi: bot?.service || activeTrace.rootService,
        datadogTraceId: activeTrace.traceId,
        origin: 'Datadog APM Traces',
        tags: ['apm-trace', 'critical-path', bot?.service || 'api']
      });
      activeTrace.linkedCaseId = created.id;
      activeTrace.linkedCaseNumber = created.caseNumber;
      await persist();
      window.OpsGuard?.log('apm:trace_escalated', `Spawned Salesforce Case #${created.caseNumber} from trace ${activeTrace.traceId}.`, 'warn');
      ctx.toast(`Spawned Salesforce Case #${created.caseNumber} linked to ${activeTrace.traceId}!`);
      renderUI(ctx);
    });

    // Topology Node Click -> Filter Traces
    activeContainer.querySelectorAll('[data-topo-svc]').forEach((node) => {
      node.addEventListener('click', () => {
        ui.serviceFilter = node.dataset.topoSvc;
        ui.tab = 'waterfall';
        ctx.toast(`Filtered traces involving ${ui.serviceFilter}.`);
        renderUI(ctx);
      });
    });

    // Compare Tab
    q('apmCmpLeftSel')?.addEventListener('change', (e) => { ui.compareLeftId = e.target.value; renderUI(ctx); });
    q('apmCmpRightSel')?.addEventListener('change', (e) => { ui.compareRightId = e.target.value; renderUI(ctx); });

    // Ingest Tab
    q('apmLoadOtelSampleBtn')?.addEventListener('click', () => { ui.ingestJson = SAMPLE_OTEL_JSON; renderUI(ctx); });
    q('apmUploadTraceBtn')?.addEventListener('click', () => q('apmTraceFileInp')?.click());
    q('apmTraceFileInp')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      ui.ingestJson = (await f.text()).slice(0, 160000);
      ctx.toast(`Loaded ${f.name} — click Parse & Open in Flamegraph.`);
      renderUI(ctx);
    });
    q('apmIngestArea')?.addEventListener('input', (e) => { ui.ingestJson = e.target.value; });
    q('apmClearIngBtn')?.addEventListener('click', () => { ui.ingestJson = ''; renderUI(ctx); });

    q('apmRunIngBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Ingest Distributed APM Trace'))) return;
      const raw = (q('apmIngestArea')?.value || '').trim();
      if (!raw) { ctx.toast('Paste or upload a trace JSON first.'); return; }
      try {
        const parsed = JSON.parse(scrubText(raw));
        if (!Array.isArray(parsed.spans) || !parsed.spans.length) {
          throw new Error('JSON must contain a non-empty spans[] array.');
        }
        const safeNum = (v, fb) => { const n = Number(v); return (v !== '' && v !== null && v !== undefined && Number.isFinite(n)) ? n : fb; };
        const normSpans = parsed.spans.map((s, idx) => ({
          spanId: s.spanId || `sp-${idx + 1}`,
          parentId: s.parentId ?? (idx === 0 ? null : parsed.spans[0].spanId || 'sp-1'),
          service: s.service || 'svc-unknown',
          operation: s.operation || 'span.exec',
          resource: s.resource || s.operation || 'operation',
          startMs: Math.max(0, safeNum(s.startMs, 0)),
          durationMs: Math.max(1, safeNum(s.durationMs, 1)),
          status: s.status || 'OK',
          host: s.host || 'imported-host',
          tags: s.tags && typeof s.tags === 'object' ? s.tags : {}
        }));
        const computedMax = Math.max(...normSpans.map((s) => s.startMs + s.durationMs), 1);
        const rawDur = safeNum(parsed.durationMs, 0);
        const totalDur = rawDur > 0 ? rawDur : computedMax;
        const normalized = {
          traceId: parsed.traceId || `dd-trace-ing-${Date.now().toString(36)}`,
          rootService: parsed.rootService || parsed.spans[0].service || 'svc-api-edge',
          resource: parsed.resource || parsed.spans[0].resource || 'Imported Trace',
          env: parsed.env || 'prod',
          build: parsed.build || 'custom',
          httpStatus: Math.max(100, safeNum(parsed.httpStatus, 200)),
          status: parsed.status || (normSpans.some((s) => s.status === 'ERROR') ? 'ERROR' : 'OK'),
          durationMs: totalDur,
          accountName: parsed.accountName || 'Imported Capture',
          linkedCaseId: '',
          linkedCaseNumber: '',
          startedAt: parsed.startedAt || new Date().toISOString(),
          spans: normSpans
        };
        traces.unshift(normalized);
        await persist();
        ui.selectedTraceId = normalized.traceId;
        ui.selectedSpanId = analyzeTrace(normalized).bottleneck?.spanId || normalized.spans[0].spanId;
        ui.ingestJson = '';
        ui.tab = 'waterfall';
        window.OpsGuard?.log('apm:trace_ingested', `Ingested OTel/Datadog trace ${normalized.traceId} (${normalized.spans.length} spans).`, 'info');
        ctx.toast(`Ingested trace ${normalized.traceId} into Flamegraph!`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Trace JSON error: ${err.message}`, 4000);
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 18 MANIFEST ID)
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