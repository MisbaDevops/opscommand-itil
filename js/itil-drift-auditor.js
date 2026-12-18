/* ==========================================================================
   PART 33: OpsCommand 360 — Config Drift & Payload Diff Auditor (Hub 5 Finale)
   File: js/itil-drift-auditor.js
   Exposes: window.OpsDrift (Recursive Diff Engine, RFC 6902 Patch & Baselines)
   Registers: OpsModules.register('itil-drift-auditor', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '33')?.id) ||
    'itil-drift-auditor';
  const VAULT_NS = 'itil_drift_auditor';

  /* ------------------------------------------------------------------------
     1. SEEDED FLEET DRIFT RECORDS & PAYLOAD DIFF PRESETS
     ------------------------------------------------------------------------ */
  function buildSeedDrifts() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'DRF-01',
        service: 'svc-webhook-dispatcher',
        env: 'prod-ap-south-1',
        baselineRef: 'v4.12.2-golden',
        liveRef: 'v4.12.3-live',
        severity: 'CRITICAL',
        status: 'DRIFTED', // 'DRIFTED' | 'RECONCILED' | 'RFC QUEUED' | 'ACCEPTED'
        owner: 'Dayanidhi',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        rfcQueued: false,
        detectedAt: new Date(now - 0.8 * hr).toISOString(),
        summary: 'Unauthorized HikariCP maxPoolSize reduction (250 -> 100) paired with 4x batchConcurrency increase triggered P0 504 storm.',
        reconcileCli: `argocd app diff svc-webhook-dispatcher-prod --revision v4.12.2\nargocd app sync svc-webhook-dispatcher-prod --revision v4.12.2 --prune`,
        baseline: {
          release: 'v4.12.2',
          hikari: { maxPoolSize: 250, minIdle: 30, connectionTimeoutMs: 5000, leakDetectionThresholdMs: 15000 },
          webhook: { batchConcurrency: 16, retryBackoffSec: [2, 10, 30], dlqEnabled: true },
          k8s: { hpaMaxReplicas: 14, memoryLimitMi: 4096 }
        },
        live: {
          release: 'v4.12.3',
          hikari: { maxPoolSize: 100, minIdle: 10, connectionTimeoutMs: 30000, leakDetectionThresholdMs: 15000 },
          webhook: { batchConcurrency: 64, retryBackoffSec: [2, 10, 30], dlqEnabled: true },
          k8s: { hpaMaxReplicas: 8, memoryLimitMi: 2048 }
        },
        regionParity: { 'ap-south-1': 'DRIFTED', 'eu-central-1': 'DRIFTED', 'us-east-1': 'IN SYNC', 'staging': 'IN SYNC' }
      },
      {
        id: 'DRF-02',
        service: 'svc-api-edge',
        env: 'prod-multi-region (BOM-02 vs FRA-01)',
        baselineRef: 'envoy-1.31.4-hardened',
        liveRef: 'envoy-1.31.2-bom02',
        severity: 'CRITICAL',
        status: 'DRIFTED',
        owner: 'Misba',
        linkedCaseId: '',
        linkedCaseNumber: '',
        rfcQueued: false,
        detectedAt: new Date(now - 2.1 * hr).toISOString(),
        summary: 'BOM-02 edge listener drifted on HTTP/2 maxConcurrentStreams (100 -> 1000) & TLS minimum protocol, exposing CVE-2026-31842 vector.',
        reconcileCli: `kubectl -n edge apply -f envoy-golden-hardened.yaml\nkubectl -n edge rollout restart daemonset/svc-api-edge`,
        baseline: {
          envoyVersion: '1.31.4',
          http2: { maxConcurrentStreams: 100, headerTableSizeKb: 4, rapidResetWafGuard: true },
          tls: { minVersion: 'TLSv1.3', cbcCiphersDisabled: true },
          rateLimit: { defaultRpm: 120, enterpriseBurstRpm: 500 }
        },
        live: {
          envoyVersion: '1.31.2',
          http2: { maxConcurrentStreams: 1000, headerTableSizeKb: 64, rapidResetWafGuard: true },
          tls: { minVersion: 'TLSv1.2', cbcCiphersDisabled: true },
          rateLimit: { defaultRpm: 120, enterpriseBurstRpm: 500 }
        },
        regionParity: { 'ap-south-1': 'DRIFTED', 'eu-central-1': 'IN SYNC', 'us-east-1': 'IN SYNC', 'staging': 'IN SYNC' }
      },
      {
        id: 'DRF-03',
        service: 'svc-sso-gateway',
        env: 'prod-global',
        baselineRef: 'v3.9.0-saml-compat',
        liveRef: 'v3.9.1-strict-canary',
        severity: 'HIGH',
        status: 'DRIFTED',
        owner: 'Bhavana',
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        rfcQueued: true,
        detectedAt: new Date(now - 3.6 * hr).toISOString(),
        summary: 'Strict SAML NameID format flag toggled in prod-global without matching staging canary, causing HTTP 401 loops for Okta SCIM users.',
        reconcileCli: `kubectl -n prod set env deploy/svc-sso-gateway SAML_ALLOW_UNSPECIFIED_NAMEID=true SAML_STRICT_EMAIL_ONLY=false`,
        baseline: {
          version: 'v3.9.0',
          saml: { allowUnspecifiedNameId: true, requireEmailNameIdFormat: false, x509ThumbprintPinning: true, clockSkewSec: 120 },
          scim: { autoProvisionGroups: true, retryLimit: 3 }
        },
        live: {
          version: 'v3.9.1',
          saml: { allowUnspecifiedNameId: false, requireEmailNameIdFormat: true, x509ThumbprintPinning: true, clockSkewSec: 120 },
          scim: { autoProvisionGroups: true, retryLimit: 3 }
        },
        regionParity: { 'ap-south-1': 'DRIFTED', 'eu-central-1': 'IN SYNC', 'us-east-1': 'IN SYNC', 'staging': 'IN SYNC' }
      },
      {
        id: 'DRF-04',
        service: 'svc-sf-sync-bridge',
        env: 'prod-eu-central-1',
        baselineRef: 'v2.14.3-streaming',
        liveRef: 'v2.14.4-bom-patch',
        severity: 'HIGH',
        status: 'RFC QUEUED',
        owner: 'Misba',
        linkedCaseId: '',
        linkedCaseNumber: '00491764',
        rfcQueued: true,
        detectedAt: new Date(now - 7.5 * hr).toISOString(),
        summary: 'CSV UTF-8 BOM patch accidentally enabled in-memory buffering & pointed heavy export SELECT queries back to primary RDS.',
        reconcileCli: `kubectl -n prod set resources deploy/svc-sf-sync-bridge --limits=memory=4096Mi\nkubectl -n prod set env deploy/svc-sf-sync-bridge EXPORT_IN_MEMORY_BUFFER=false DB_READ_REPLICA_ENABLED=true`,
        baseline: {
          version: 'v2.14.3',
          export: { streamingChunkRows: 5000, inMemoryBuffer: false, utf8BomHeader: false, sanitizeCsvFormulas: true },
          database: { readReplicaEnabled: true, queryTimeoutMs: 45000 },
          k8s: { memoryLimitMi: 4096 }
        },
        live: {
          version: 'v2.14.4',
          export: { streamingChunkRows: 5000, inMemoryBuffer: true, utf8BomHeader: true, sanitizeCsvFormulas: false },
          database: { readReplicaEnabled: false, queryTimeoutMs: 45000 },
          k8s: { memoryLimitMi: 2048 }
        },
        regionParity: { 'ap-south-1': 'IN SYNC', 'eu-central-1': 'DRIFTED', 'us-east-1': 'IN SYNC', 'staging': 'DRIFTED' }
      },
      {
        id: 'DRF-05',
        service: 'svc-postgres-primary',
        env: 'prod-ap-south-1 (RDS Parameter Group)',
        baselineRef: 'pg16-prod-standard',
        liveRef: 'rds-pg-primary-bom',
        severity: 'MEDIUM',
        status: 'DRIFTED',
        owner: 'Dayanidhi',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        rfcQueued: false,
        detectedAt: new Date(now - 14 * hr).toISOString(),
        summary: 'RDS parameter group shows lock_timeout=0 (unlimited) and work_mem drifted from Terraform baseline during maintenance tuning.',
        reconcileCli: `aws rds modify-db-parameter-group --db-parameter-group-name pg16-prod-bom --parameters "ParameterName=lock_timeout,ParameterValue=5000,ApplyMethod=immediate"`,
        baseline: {
          engine: 'PostgreSQL 16.4',
          max_connections: 300,
          lock_timeout_ms: 5000,
          statement_timeout_ms: 30000,
          log_min_duration_statement_ms: 1000,
          pgbouncer_pool_mode: 'transaction'
        },
        live: {
          engine: 'PostgreSQL 16.4',
          max_connections: 200,
          lock_timeout_ms: 0,
          statement_timeout_ms: 60000,
          log_min_duration_statement_ms: 1000,
          pgbouncer_pool_mode: 'disabled'
        },
        regionParity: { 'ap-south-1': 'DRIFTED', 'eu-central-1': 'IN SYNC', 'us-east-1': 'IN SYNC', 'staging': 'IN SYNC' }
      }
    ];
  }

  const CUSTOM_DIFF_PRESETS = {
    sf_webhook: {
      label: '🎫 Salesforce Webhook JSON (Working vs Broken)',
      left: JSON.stringify({
        event: 'settlement.completed',
        tenant: 'acme_fintech_prod',
        apiVersion: 'v2',
        headers: { 'X-Signature-Algo': 'HMAC-SHA256', 'Authorization': 'Bearer sk-live-demo998877665544' },
        delivery: { timeoutMs: 5000, retries: 3, poolSize: 250 },
        contact: 'priya.nair@acmefintech.com'
      }, null, 2),
      right: JSON.stringify({
        event: 'settlement.completed',
        tenant: 'acme_fintech_prod',
        apiVersion: 'v2',
        headers: { 'X-Signature-Algo': 'HMAC-SHA256', 'Authorization': 'Bearer sk-live-demo998877665544', 'X-Custom-Header': 'enabled' },
        delivery: { timeoutMs: 30000, retries: 1, poolSize: 100 },
        contact: 'priya.nair@acmefintech.com'
      }, null, 2)
    },
    k8s_env: {
      label: '☸️ Kubernetes .env (Staging vs Prod)',
      left: `NODE_ENV=production\nHIKARI_MAX_POOL_SIZE=250\nWEBHOOK_BATCH_CONCURRENCY=16\nSAML_ALLOW_UNSPECIFIED=true\nDB_READ_REPLICA=rds-pg-replica-01\nAPI_KEY=sk-live-secret1234567890`,
      right: `NODE_ENV=production\nHIKARI_MAX_POOL_SIZE=100\nWEBHOOK_BATCH_CONCURRENCY=64\nSAML_ALLOW_UNSPECIFIED=false\nENABLE_DEBUG_TRACE=true\nAPI_KEY=sk-live-secret1234567890`
    },
    yaml_helm: {
      label: '📄 Helm Values (v4.12.2 vs v4.12.3)',
      left: `replicaCount: 6\nmaxReplicas: 14\nmemoryLimit: 4096Mi\ncpuLimit: 1500m\nhikariPool: 250\ntlsMinVersion: TLSv1.3`,
      right: `replicaCount: 4\nmaxReplicas: 8\nmemoryLimit: 2048Mi\ncpuLimit: 1000m\nhikariPool: 100\ntlsMinVersion: TLSv1.2`
    }
  };

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let drifts = buildSeedDrifts();

  const ui = {
    tab: 'monitor', // 'monitor' | 'diff' | 'parity' | 'cli'
    search: '',
    statusFilter: 'all',
    selectedId: 'DRF-01',
    // Custom Payload Diff Workbench
    leftLabel: 'Baseline / Working Payload',
    rightLabel: 'Live / Drifted Payload',
    leftText: CUSTOM_DIFF_PRESETS.sf_webhook.left,
    rightText: CUSTOM_DIFF_PRESETS.sf_webhook.right,
    scrubSecrets: true,
    onlyChanges: true,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (drf- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('drf-styles')) return;
    const style = document.createElement('style');
    style.id = 'drf-styles';
    style.textContent = `
      .drf-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .drf-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .drf-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .drf-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .drf-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .drf-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .drf-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .drf-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .drf-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .drf-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .drf-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .drf-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .drf-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .drf-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .drf-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .drf-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .drf-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .drf-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .drf-workbench { display: grid; grid-template-columns: 355px minmax(0, 1fr); gap: 18px; align-items: start; }
      .drf-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      .drf-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .drf-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .drf-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .drf-item.sev-CRITICAL { border-left-color: var(--status-crit); }
      .drf-item.sev-HIGH { border-left-color: var(--status-warn); }
      .drf-item.st-RECONCILED { border-left-color: var(--status-ok); opacity: 0.80; }

      /* Structural Diff Table */
      .drf-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .drf-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .drf-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .drf-table td { padding: 9px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; font-family: var(--font-mono); font-size: 12px; word-break: break-word; }
      .drf-row-CHANGED td { background: rgba(245, 158, 11, 0.08); }
      .drf-row-ADDED td { background: rgba(16, 185, 129, 0.09); }
      .drf-row-REMOVED td { background: rgba(244, 63, 94, 0.09); }

      .drf-val-old { color: var(--status-crit); text-decoration: line-through; opacity: 0.92; }
      .drf-val-new { color: var(--status-ok); font-weight: 700; }

      .drf-input, .drf-select, .drf-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .drf-textarea { min-height: 210px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .drf-input:focus, .drf-select:focus, .drf-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .drf-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .drf-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .drf-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .drf-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .drf-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .drf-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .drf-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .drf-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .drf-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .drf-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .drf-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1020px) {
        .drf-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .drf-wrap { gap: 14px; }
        .drf-header { padding: 16px; }
        .drf-header h2 { font-size: 17px; }
        .drf-toolbar { width: 100%; }
        .drf-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .drf-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .drf-stat { padding: 13px 14px; }
        .drf-stat-val { font-size: 20px; }
        .drf-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .drf-tabs::-webkit-scrollbar { display: none; }
        .drf-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .drf-split { grid-template-columns: 1fr; }
        .drf-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. RECURSIVE STRUCTURAL DIFF, PARSER, HASH & RFC 6902 PATCH ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function scrubText(str) {
    const raw = String(str ?? '');
    if (window.OpsGuard?.scrub) return window.OpsGuard.scrub(raw).cleaned;
    return raw
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
      .replace(/(sk-[A-Za-z0-9_-]{10,})/g, '[REDACTED_KEY]')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]');
  }

  function quickHash(obj) {
    const str = typeof obj === 'string' ? obj : JSON.stringify(obj || {});
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'sha-' + (h >>> 0).toString(16).padStart(8, '0');
  }

  function parseFlexibleConfig(rawText, doScrub) {
    const cleaned = doScrub ? scrubText(rawText) : String(rawText || '');
    const trimmed = cleaned.trim();
    if (!trimmed) return { format: 'Empty', data: {} };

    // 1. JSON
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return { format: 'JSON', data: JSON.parse(trimmed) };
      } catch (err) {
        return { format: 'JSON (Parse Error)', error: err.message, data: {} };
      }
    }

    // 2. .env (KEY=VAL) or indentation-aware YAML (key: val / nested blocks / lists)
    const obj = {};
    let envHits = 0;
    let yamlHits = 0;
    const stack = [{ indent: -1, container: obj, key: null, parent: null }];

    const stripQuotes = (s) => s.replace(/^["']|["']$/g, '');
    trimmed.split(/\r?\n/).forEach((rawLine, idx) => {
      const stripped = rawLine.trim();
      if (!stripped || stripped.startsWith('#') || stripped.startsWith('//') || stripped === '---' || stripped === '...') return;
      const indent = rawLine.search(/\S|$/);
      while (stack.length > 1 && indent <= stack[stack.length - 1].indent) {
        stack.pop();
      }
      const frame = stack[stack.length - 1];
      let target = frame.container;

      if (stripped.startsWith('- ')) {
        const itemRaw = stripped.slice(2).trim();
        if (!Array.isArray(target)) {
          if (frame.parent && frame.key && isPlainObj(frame.container) && Object.keys(frame.container).length === 0) {
            const arr = [];
            frame.parent[frame.key] = arr;
            frame.container = arr;
            target = arr;
          } else {
            return;
          }
        }
        const iCol = itemRaw.indexOf(':');
        if (iCol > 0 && (itemRaw[iCol + 1] === ' ' || iCol === itemRaw.length - 1)) {
          const itemObj = {};
          const k = itemRaw.slice(0, iCol).trim();
          const v = stripQuotes(itemRaw.slice(iCol + 1).trim());
          itemObj[k] = v === '' ? {} : coerceScalar(v);
          target.push(itemObj);
          stack.push({ indent: indent + 2, container: itemObj, key: null, parent: null });
        } else {
          target.push(coerceScalar(stripQuotes(itemRaw)));
        }
        yamlHits++;
        return;
      }

      if (Array.isArray(target)) target = obj;
      const eq = stripped.indexOf('=');
      const col = stripped.indexOf(':');
      if (eq > 0 && (col < 0 || eq < col)) {
        const k = stripped.slice(0, eq).trim();
        const v = stripQuotes(stripped.slice(eq + 1).trim());
        target[k] = coerceScalar(v);
        envHits++;
      } else if (col > 0 && (col === stripped.length - 1 || /^\s/.test(stripped.slice(col + 1)))) {
        const k = stripped.slice(0, col).trim();
        const vRaw = stripped.slice(col + 1).trim();
        if (vRaw === '') {
          const child = {};
          target[k] = child;
          stack.push({ indent, container: child, key: k, parent: target });
        } else {
          target[k] = coerceScalar(stripQuotes(vRaw));
        }
        yamlHits++;
      } else if (col > 0) {
        const k = stripped.slice(0, col).trim();
        const v = stripQuotes(stripped.slice(col + 1).trim());
        target[k] = coerceScalar(v);
        yamlHits++;
      } else {
        target[`line_${idx + 1}`] = stripped;
      }
    });
    return { format: envHits > yamlHits ? 'ENV / Key-Value' : 'YAML / Config', data: obj };
  }

  function coerceScalar(v) {
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v === 'null' || v === '~') return null;
    if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
    return v;
  }

  function isPlainObj(x) {
    return x !== null && typeof x === 'object' && !Array.isArray(x);
  }

  function isDiffContainer(x) {
    return x !== null && typeof x === 'object';
  }

  function escapeJsonPtrToken(key) {
    return String(key).replace(/~/g, '~0').replace(/\//g, '~1');
  }

  function formatVal(v) {
    if (v === undefined) return '—';
    if (typeof v === 'string') return `"${v}"`;
    return JSON.stringify(v);
  }

  function deepDiff(leftObj, rightObj, prefix = '', ptrPrefix = '') {
    const rows = [];
    const lIsArr = Array.isArray(leftObj);
    const rIsArr = Array.isArray(rightObj);
    if (lIsArr !== rIsArr && (isDiffContainer(leftObj) || isDiffContainer(rightObj))) {
      const p = prefix || '(root)';
      const jp = ptrPrefix || '/';
      rows.push({ path: p, jsonPtr: jp, kind: 'CHANGED', left: leftObj, right: rightObj });
      return rows;
    }

    const lKeys = isDiffContainer(leftObj) ? Object.keys(leftObj) : [];
    const rKeys = isDiffContainer(rightObj) ? Object.keys(rightObj) : [];
    const allKeys = Array.from(new Set([...lKeys, ...rKeys]));
    if (!lIsArr && !rIsArr) allKeys.sort();

    allKeys.forEach((k) => {
      const path = prefix ? (lIsArr || rIsArr ? `${prefix}[${k}]` : `${prefix}.${k}`) : String(k);
      const jsonPtr = `${ptrPrefix}/${escapeJsonPtrToken(k)}`;
      const inL = Boolean(leftObj) && Object.prototype.hasOwnProperty.call(leftObj, k);
      const inR = Boolean(rightObj) && Object.prototype.hasOwnProperty.call(rightObj, k);
      const lv = inL ? leftObj[k] : undefined;
      const rv = inR ? rightObj[k] : undefined;

      if (inL && !inR) {
        rows.push({ path, jsonPtr, kind: 'REMOVED', left: lv, right: undefined });
      } else if (!inL && inR) {
        rows.push({ path, jsonPtr, kind: 'ADDED', left: undefined, right: rv });
      } else if (isDiffContainer(lv) && isDiffContainer(rv) && Array.isArray(lv) === Array.isArray(rv)) {
        rows.push(...deepDiff(lv, rv, path, jsonPtr));
      } else if (JSON.stringify(lv) !== JSON.stringify(rv)) {
        rows.push({ path, jsonPtr, kind: 'CHANGED', left: lv, right: rv });
      } else {
        rows.push({ path, jsonPtr, kind: 'UNCHANGED', left: lv, right: rv });
      }
    });
    return rows;
  }

  function buildJsonPatch(diffRows, reverseToBaseline = false) {
    return diffRows
      .filter((r) => r.kind !== 'UNCHANGED')
      .map((r) => {
        if (!reverseToBaseline) {
          if (r.kind === 'ADDED') return { op: 'add', path: r.jsonPtr, value: r.right };
          if (r.kind === 'REMOVED') return { op: 'remove', path: r.jsonPtr };
          return { op: 'replace', path: r.jsonPtr, value: r.right };
        }
        // Reverse patch: transform live back to golden baseline
        if (r.kind === 'ADDED') return { op: 'remove', path: r.jsonPtr };
        if (r.kind === 'REMOVED') return { op: 'add', path: r.jsonPtr, value: r.left };
        return { op: 'replace', path: r.jsonPtr, value: r.left };
      });
  }

  function buildUnifiedDiffText(diffRows) {
    return diffRows
      .filter((r) => r.kind !== 'UNCHANGED')
      .map((r) => {
        if (r.kind === 'REMOVED') return `- ${r.path}: ${formatVal(r.left)}`;
        if (r.kind === 'ADDED') return `+ ${r.path}: ${formatVal(r.right)}`;
        return `- ${r.path}: ${formatVal(r.left)}\n+ ${r.path}: ${formatVal(r.right)}`;
      })
      .join('\n') || '# Zero differences detected.';
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE & GLOBAL API: window.OpsDrift
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('drift_records_v1');
        if (Array.isArray(saved) && saved.length) drifts = saved;
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('drift_records_v1', drifts, { pinned: true });
    }
    window.OpsBus?.emit('drift:updated', {
      total: drifts.length,
      drifted: drifts.filter((d) => d.status === 'DRIFTED').length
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

  const OpsDrift = {
    async ready() { await hydrate(); return drifts.slice(); },
    list: () => drifts.slice(),
    diff: deepDiff,
    patch: buildJsonPatch,
    parse: parseFlexibleConfig
  };
  window.OpsDrift = OpsDrift;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const activeDrifts = drifts.filter((d) => d.status === 'DRIFTED');
    const critCount = activeDrifts.filter((d) => d.severity === 'CRITICAL').length;
    const totalKeysDrifted = drifts.reduce((acc, d) => {
      const changes = deepDiff(d.baseline, d.live).filter((r) => r.kind !== 'UNCHANGED').length;
      return acc + changes;
    }, 0);
    const parityPct = drifts.length ? Math.round((drifts.filter((d) => d.status === 'RECONCILED' || d.status === 'ACCEPTED').length / drifts.length) * 100) : 100;

    const q = ui.search.trim().toLowerCase();
    const visible = drifts.filter((d) => {
      if (ui.statusFilter !== 'all' && d.status !== ui.statusFilter) return false;
      if (!q) return true;
      return `${d.id} ${d.service} ${d.env} ${d.owner} ${d.summary}`.toLowerCase().includes(q);
    });
    let activeDrift = drifts.find((d) => d.id === ui.selectedId) || visible[0] || drifts[0];
    if (activeDrift) ui.selectedId = activeDrift.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="drf-wrap">
        <!-- HEADER -->
        <section class="drf-header">
          <div>
            <h2>
              🧬 Config Drift &amp; Payload Diff Auditor
              <span class="drf-badge drf-b-ok">HUB 5 • 4/4 COMPLETE</span>
              <span class="drf-badge ${critCount ? 'drf-b-crit' : activeDrifts.length ? 'drf-b-warn' : 'drf-b-ok'}">
                ${critCount ? `🚨 ${critCount} CRITICAL DRIFT(S)` : activeDrifts.length ? `⚠️ ${activeDrifts.length} DRIFTED` : '✓ ALL IN SYNC'}
              </span>
            </h2>
            <p>Detect unauthorized production config skew against Golden Baselines, diff JSON/YAML/.env payloads with PII scrubbing, and generate RFC 6902 patches.</p>
          </div>
          <div class="drf-toolbar">
            <button type="button" class="btn-secondary" id="drfExportCsvBtn">⬇ Export Drift .csv</button>
            <button type="button" class="btn-primary" id="drfAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Auditing Drift...' : '🤖 AI Drift &amp; Rollback Audit'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="drf-stats">
          <div class="drf-stat">
            <div class="drf-stat-lbl">Active Drifted Services</div>
            <div class="drf-stat-val" style="color:${critCount ? 'var(--status-crit)' : activeDrifts.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${activeDrifts.length} / ${drifts.length}</div>
            <div class="drf-stat-sub">${critCount} Critical • ${drifts.filter((d) => d.status === 'RECONCILED').length} reconciled</div>
          </div>
          <div class="drf-stat">
            <div class="drf-stat-lbl">Drifted Config Keys</div>
            <div class="drf-stat-val" style="color:var(--status-warn);">${totalKeysDrifted}</div>
            <div class="drf-stat-sub">Across prod-ap-south-1, EU &amp; Global</div>
          </div>
          <div class="drf-stat">
            <div class="drf-stat-lbl">Golden Baseline Parity</div>
            <div class="drf-stat-val" style="color:${parityPct >= 80 ? 'var(--status-ok)' : 'var(--accent-primary)'};">${parityPct}%</div>
            <div class="drf-stat-sub">Reconciled or CAB-accepted configs</div>
          </div>
          <div class="drf-stat">
            <div class="drf-stat-lbl">PII &amp; Secret Scrubber</div>
            <div class="drf-stat-val" style="color:var(--status-ok);font-size:20px;margin-top:8px;">PART 05 ACTIVE</div>
            <div class="drf-stat-sub">Redacts tokens &amp; emails before diffing</div>
          </div>
        </section>

        <!-- AI DRIFT AUDIT PANEL -->
        ${ui.aiBrief ? `
          <section class="drf-card">
            <div class="drf-card-head">
              <span>🤖 AI Configuration Drift &amp; Risk Analysis <span class="drf-badge drf-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="drf-mini-btn" id="drfCopyAiBtn">📋 Copy</button>
                <button type="button" class="drf-mini-btn" id="drfCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="drf-card-body">
              <div class="drf-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="drf-tabs">
          <button type="button" class="drf-tab ${ui.tab === 'monitor' ? 'active' : ''}" data-drf-tab="monitor">📡 Fleet Drift Monitor (${drifts.length})</button>
          <button type="button" class="drf-tab ${ui.tab === 'diff' ? 'active' : ''}" data-drf-tab="diff">⚡ Payload Diff Workbench</button>
          <button type="button" class="drf-tab ${ui.tab === 'parity' ? 'active' : ''}" data-drf-tab="parity">🌍 Multi-Region Parity Matrix</button>
          <button type="button" class="drf-tab ${ui.tab === 'cli' ? 'active' : ''}" data-drf-tab="cli">⌨️ Reconciliation CLI &amp; Patches</button>
        </div>

        ${ui.tab === 'monitor' ? renderMonitorTab(visible, activeDrift, isReadOnly) : ''}
        ${ui.tab === 'diff' ? renderCustomDiffTab() : ''}
        ${ui.tab === 'parity' ? renderParityTab() : ''}
        ${ui.tab === 'cli' ? renderCliTab(activeDrift) : ''}
      </div>
    `;

    wireEvents(ctx, activeDrift, user, isReadOnly);
  }

  function renderMonitorTab(visible, activeDrift, isReadOnly) {
    const diffRows = activeDrift ? deepDiff(activeDrift.baseline, activeDrift.live) : [];
    const changedRows = diffRows.filter((r) => r.kind !== 'UNCHANGED');
    const baseHash = activeDrift ? quickHash(activeDrift.baseline) : '';
    const liveHash = activeDrift ? quickHash(activeDrift.live) : '';

    return `
      <div class="drf-workbench">
        <!-- LEFT: DRIFT LEDGER -->
        <aside class="drf-card">
          <div class="drf-card-head">
            <span>🔎 Service Drift Queue (${visible.length})</span>
            <button type="button" class="drf-mini-btn" id="drfResetBtn" title="Restore demo drifts">↺</button>
          </div>
          <div class="drf-card-body" style="gap:10px;">
            <input type="search" id="drfSearchInp" class="drf-input" value="${escapeHtml(ui.search)}" placeholder="Search service, env, owner..." />
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['all', 'DRIFTED', 'RFC QUEUED', 'RECONCILED', 'ACCEPTED'].map((st) => `
                <button type="button" class="drf-mini-btn" style="padding:4px 8px;font-size:11px;${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-drf-st="${st}">
                  ${st === 'all' ? 'All' : st}
                </button>
              `).join('')}
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:600px;overflow-y:auto;">
              ${visible.map((d) => {
                const cnt = deepDiff(d.baseline, d.live).filter((r) => r.kind !== 'UNCHANGED').length;
                const sCls = d.status === 'RECONCILED' || d.status === 'ACCEPTED' ? 'drf-b-ok' : d.severity === 'CRITICAL' ? 'drf-b-crit' : 'drf-b-warn';
                return `
                  <div class="drf-item sev-${escapeHtml(d.severity)} st-${escapeHtml(d.status)} ${activeDrift && d.id === activeDrift.id ? 'active' : ''}" data-pick-drf="${escapeHtml(d.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
                      <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(d.service)}</strong>
                      <span class="drf-badge ${sCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(d.status)}</span>
                    </div>
                    <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(d.env)}</div>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;font-family:var(--font-mono);">
                      <span>${cnt} drifted key(s)</span>
                      <span>👤 ${escapeHtml(d.owner)}</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:22px;color:var(--text-muted);">No drift records match filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: STRUCTURAL DIFF INSPECTOR -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeDrift ? `
            <section class="drf-card">
              <div class="drf-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeDrift.id)} — <code>${escapeHtml(activeDrift.service)}</code></span>
                  <span class="drf-badge ${activeDrift.status === 'RECONCILED' ? 'drf-b-ok' : activeDrift.severity === 'CRITICAL' ? 'drf-b-crit' : 'drf-b-warn'}">${changedRows.length ? `${changedRows.length} DIFF(S)` : 'IN SYNC'}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${activeDrift.linkedCaseId ? `<button type="button" class="drf-mini-btn" data-open-case="${escapeHtml(activeDrift.linkedCaseId)}">🔎 Case #${escapeHtml(activeDrift.linkedCaseNumber)}</button>` : ''}
                  <button type="button" class="drf-mini-btn" id="drfJumpCmdbBtn">🗄️ Part 30 CMDB</button>
                  <button type="button" class="drf-mini-btn" id="drfLoadToCustomBtn">⚡ Open in Workbench</button>
                </div>
              </div>
              <div class="drf-card-body">
                <div style="padding:11px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.55;">
                  <div style="display:flex;flex-wrap:wrap;gap:10px;font-family:var(--font-mono);font-size:11px;color:var(--text-muted);margin-bottom:5px;">
                    <span>Golden: <strong style="color:var(--status-ok);">${escapeHtml(activeDrift.baselineRef)} (${baseHash})</strong></span>
                    <span>Live: <strong style="color:${baseHash === liveHash ? 'var(--status-ok)' : 'var(--status-crit)'};">${escapeHtml(activeDrift.liveRef)} (${liveHash})</strong></span>
                  </div>
                  ${escapeHtml(activeDrift.summary)}
                </div>

                <!-- Structural Key Diff Table -->
                <div class="drf-table-wrap">
                  <table class="drf-table">
                    <thead>
                      <tr><th>Config Path</th><th>Delta</th><th>Golden Baseline</th><th>Live Production</th></tr>
                    </thead>
                    <tbody>
                      ${diffRows.map((r) => {
                        const bCls = r.kind === 'CHANGED' ? 'drf-b-warn' : r.kind === 'ADDED' ? 'drf-b-ok' : r.kind === 'REMOVED' ? 'drf-b-crit' : 'drf-b-muted';
                        return `
                          <tr class="drf-row-${r.kind}">
                            <td><strong>${escapeHtml(r.path)}</strong></td>
                            <td><span class="drf-badge ${bCls}" style="font-size:10px;padding:1px 6px;">${r.kind}</span></td>
                            <td class="${r.kind === 'CHANGED' || r.kind === 'REMOVED' ? 'drf-val-old' : ''}">${escapeHtml(formatVal(r.left))}</td>
                            <td class="${r.kind === 'CHANGED' || r.kind === 'ADDED' ? 'drf-val-new' : ''}">${escapeHtml(formatVal(r.right))}</td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>

                <!-- Action Bar -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="drfCopyPatchBtn">📋 Copy RFC 6902 Fix Patch</button>
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="drfQueueRfcBtn" ${isReadOnly ? 'disabled' : ''}>
                      ${activeDrift.rfcQueued ? '⚖️ RFC Queued (Part 26)' : '⚖️ Queue Reconcile RFC'}
                    </button>
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="drfSpawnCaseBtn" ${isReadOnly ? 'disabled' : ''}>🎫 Spawn Drift Case</button>
                  </div>
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    ${!isReadOnly && changedRows.length ? `
                      <button type="button" class="drf-mini-btn" id="drfAcceptBaseBtn" title="Promote live config to new Golden Baseline">✓ Promote as Golden</button>
                      <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" id="drfReconcileBtn">⏪ Reconcile to Golden</button>
                    ` : `<span class="drf-badge drf-b-ok">✓ Zero Drift</span>`}
                  </div>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderCustomDiffTab() {
    const parsedL = parseFlexibleConfig(ui.leftText, ui.scrubSecrets);
    const parsedR = parseFlexibleConfig(ui.rightText, ui.scrubSecrets);
    const parseErr = parsedL.error || parsedR.error;
    const allRows = parseErr ? [] : deepDiff(parsedL.data, parsedR.data);
    const displayRows = ui.onlyChanges ? allRows.filter((r) => r.kind !== 'UNCHANGED') : allRows;
    const changedCnt = allRows.filter((r) => r.kind !== 'UNCHANGED').length;
    const addedCnt = allRows.filter((r) => r.kind === 'ADDED').length;
    const remCnt = allRows.filter((r) => r.kind === 'REMOVED').length;
    const modCnt = allRows.filter((r) => r.kind === 'CHANGED').length;

    return `
      <section class="drf-card">
        <div class="drf-card-head">
          <span>⚡ Custom JSON / YAML / .env Payload Diff Workbench</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(CUSTOM_DIFF_PRESETS).map(([k, p]) => `<button type="button" class="drf-mini-btn" data-diff-preset="${k}">${escapeHtml(p.label)}</button>`).join('')}
          </div>
        </div>
        <div class="drf-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;">
            <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;">
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="drfScrubChk" ${ui.scrubSecrets ? 'checked' : ''} />
                <span>🛡️ Auto-Scrub API Keys, Bearer Tokens &amp; Emails</span>
              </label>
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="drfOnlyChgChk" ${ui.onlyChanges ? 'checked' : ''} />
                <span>Show Changed Keys Only (${changedCnt}/${allRows.length})</span>
              </label>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="drf-mini-btn" id="drfSwapSidesBtn">⇄ Swap Sides</button>
              <button type="button" class="drf-mini-btn" id="drfCopyUnifiedBtn">📋 Copy Unified Diff</button>
              <button type="button" class="drf-mini-btn" id="drfCopyCustomPatchBtn">📋 Copy RFC 6902 Patch</button>
            </div>
          </div>

          <div class="drf-split">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                <strong style="font-size:12px;">Left: ${escapeHtml(ui.leftLabel)} <span class="drf-badge drf-b-muted" style="margin-left:4px;">${escapeHtml(parsedL.format)}</span></strong>
                <button type="button" class="drf-mini-btn" style="padding:3px 8px;font-size:11px;" id="drfUpLeftBtn">⬆ Upload</button>
                <input type="file" id="drfFileLeft" accept=".json,.env,.yaml,.yml,.txt,.conf" hidden />
              </div>
              <textarea id="drfLeftArea" class="drf-textarea" spellcheck="false">${escapeHtml(ui.leftText)}</textarea>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                <strong style="font-size:12px;">Right: ${escapeHtml(ui.rightLabel)} <span class="drf-badge drf-b-muted" style="margin-left:4px;">${escapeHtml(parsedR.format)}</span></strong>
                <button type="button" class="drf-mini-btn" style="padding:3px 8px;font-size:11px;" id="drfUpRightBtn">⬆ Upload</button>
                <input type="file" id="drfFileRight" accept=".json,.env,.yaml,.yml,.txt,.conf" hidden />
              </div>
              <textarea id="drfRightArea" class="drf-textarea" spellcheck="false">${escapeHtml(ui.rightText)}</textarea>
            </div>
          </div>

          ${parseErr ? `
            <div style="padding:11px 14px;border-radius:11px;background:rgba(244,63,94,0.12);border:1px solid rgba(244,63,94,0.36);color:var(--status-crit);font-family:var(--font-mono);font-size:12px;">
              ⚠️ Parse Error: ${escapeHtml(parseErr)}
            </div>
          ` : `
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <span class="drf-badge drf-b-warn">~ ${modCnt} Modified</span>
              <span class="drf-badge drf-b-ok">+ ${addedCnt} Added</span>
              <span class="drf-badge drf-b-crit">- ${remCnt} Removed</span>
              <span class="drf-badge drf-b-muted">= ${allRows.length - changedCnt} Unchanged</span>
            </div>

            <div class="drf-table-wrap">
              <table class="drf-table">
                <thead>
                  <tr><th>Path</th><th>Status</th><th>Left (Baseline)</th><th>Right (Live)</th></tr>
                </thead>
                <tbody>
                  ${displayRows.map((r) => {
                    const bCls = r.kind === 'CHANGED' ? 'drf-b-warn' : r.kind === 'ADDED' ? 'drf-b-ok' : r.kind === 'REMOVED' ? 'drf-b-crit' : 'drf-b-muted';
                    return `
                      <tr class="drf-row-${r.kind}">
                        <td><strong>${escapeHtml(r.path)}</strong></td>
                        <td><span class="drf-badge ${bCls}" style="font-size:10px;padding:1px 6px;">${r.kind}</span></td>
                        <td class="${r.kind === 'CHANGED' || r.kind === 'REMOVED' ? 'drf-val-old' : ''}">${escapeHtml(formatVal(r.left))}</td>
                        <td class="${r.kind === 'CHANGED' || r.kind === 'ADDED' ? 'drf-val-new' : ''}">${escapeHtml(formatVal(r.right))}</td>
                      </tr>
                    `;
                  }).join('') || `<tr><td colspan="4" style="text-align:center;padding:24px;color:var(--status-ok);font-family:var(--font-sans);">✓ Both payloads are structurally identical!</td></tr>`}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderParityTab() {
    const regions = ['ap-south-1', 'eu-central-1', 'us-east-1', 'staging'];
    return `
      <section class="drf-card">
        <div class="drf-card-head">
          <span>🌍 Cross-Region Configuration Parity &amp; Golden Checksum Matrix</span>
          <span class="drf-badge drf-b-info">4 Environments Audited</span>
        </div>
        <div class="drf-card-body">
          <div class="drf-table-wrap">
            <table class="drf-table">
              <thead>
                <tr>
                  <th>Service CI</th>
                  <th>Golden Checksum</th>
                  ${regions.map((r) => `<th>${escapeHtml(r)}</th>`).join('')}
                  <th style="text-align:right;">Inspect</th>
                </tr>
              </thead>
              <tbody>
                ${drifts.map((d) => `
                  <tr>
                    <td><strong>${escapeHtml(d.service)}</strong><br/><span style="font-size:11px;color:var(--text-muted);font-family:var(--font-sans);">${escapeHtml(d.baselineRef)}</span></td>
                    <td><code>${quickHash(d.baseline)}</code></td>
                    ${regions.map((reg) => {
                      const st = d.status === 'RECONCILED' ? 'IN SYNC' : (d.regionParity?.[reg] || 'IN SYNC');
                      return `<td><span class="drf-badge ${st === 'DRIFTED' ? 'drf-b-crit' : 'drf-b-ok'}">${st === 'DRIFTED' ? '⚠️ DRIFT' : '✓ SYNC'}</span></td>`;
                    }).join('')}
                    <td style="text-align:right;">
                      <button type="button" class="drf-mini-btn" data-jump-drf="${escapeHtml(d.id)}">🔎 Diff</button>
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

  function renderCliTab(activeDrift) {
    const patchJson = activeDrift ? JSON.stringify(buildJsonPatch(deepDiff(activeDrift.baseline, activeDrift.live), true), null, 2) : '[]';
    return `
      <div class="drf-split">
        <section class="drf-card">
          <div class="drf-card-head">
            <span>⌨️ Fleet Reconciliation CLI Runbooks</span>
            <button type="button" class="drf-mini-btn" id="drfCopyAllCliBtn">📋 Copy Active CLI</button>
          </div>
          <div class="drf-card-body">
            ${drifts.map((d) => `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:7px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong><code>${escapeHtml(d.service)}</code> (${escapeHtml(d.id)})</strong>
                  <span class="drf-badge ${d.status === 'RECONCILED' ? 'drf-b-ok' : 'drf-b-warn'}">${escapeHtml(d.status)}</span>
                </div>
                <div class="drf-code-box" style="max-height:110px;padding:9px 11px;">${escapeHtml(d.reconcileCli)}</div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="drf-card">
          <div class="drf-card-head">
            <span>🩹 RFC 6902 Rollback Patch — ${escapeHtml(activeDrift?.service || '')}</span>
            <button type="button" class="drf-mini-btn" id="drfCopyPatchBtn2">📋 Copy JSON Patch</button>
          </div>
          <div class="drf-card-body">
            <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">
              Apply this RFC 6902 JSON Patch against the drifted production payload to restore exact Golden Baseline parity (${escapeHtml(activeDrift?.baselineRef || '')}).
            </p>
            <div class="drf-code-box" style="min-height:260px;">${escapeHtml(patchJson)}</div>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeDrift, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-drf-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.drfTab; renderUI(ctx); });
    });

    // Header Actions
    q('drfExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Drift ID,Service,Env,Severity,Status,Baseline,Live,Drifted Keys,Owner\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = drifts.map((d) => [
        d.id, d.service, d.env, d.severity, d.status, d.baselineRef, d.liveRef,
        deepDiff(d.baseline, d.live).filter((r) => r.kind !== 'UNCHANGED').length, d.owner
      ].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-config-drift-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${drifts.length} config drift audit records to CSV.`);
    });

    q('drfAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const diffSummary = drifts.map((d) => {
          const chg = deepDiff(d.baseline, d.live).filter((r) => r.kind !== 'UNCHANGED').map((r) => `${r.path}: ${formatVal(r.left)} -> ${formatVal(r.right)}`).join('; ');
          return `[${d.severity} | ${d.status}] ${d.service} (${d.env}): ${chg || 'IN SYNC'}`;
        }).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Principal GitOps & Platform SRE advising Team Lead Dayanidhi on production configuration drift:\n\n${diffSummary}\n\nProvide: (1) Highest-Risk Drift to Reconcile Immediately and Why, (2) Safe Order of Reconciliation to avoid secondary outages, and (3) One GitOps CI Policy (OPA/ArgoCD) to prevent recurrence.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('drfCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Drift Audit Brief.');
    });
    q('drfCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Monitor Tab Filters & Pickers
    q('drfSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#drfSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-drf-st]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.drfSt; renderUI(ctx); });
    });

    q('drfResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default Fleet Drift Snapshots'))) return;
      drifts = buildSeedDrifts();
      ui.selectedId = drifts[0].id;
      await persist();
      ctx.toast('Restored default fleet configuration drift snapshots.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-drf]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedId = el.dataset.pickDrf; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-jump-drf]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.selectedId = btn.dataset.jumpDrf; ui.tab = 'monitor'; renderUI(ctx); });
    });

    // Cross-Module Jumps
    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    q('drfJumpCmdbBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-cmdb-explorer'));

    q('drfLoadToCustomBtn')?.addEventListener('click', () => {
      if (!activeDrift) return;
      ui.leftLabel = `${activeDrift.service} (${activeDrift.baselineRef})`;
      ui.rightLabel = `${activeDrift.service} (${activeDrift.liveRef})`;
      ui.leftText = JSON.stringify(activeDrift.baseline, null, 2);
      ui.rightText = JSON.stringify(activeDrift.live, null, 2);
      ui.tab = 'diff';
      renderUI(ctx);
    });

    // Copy RFC 6902 Fix Patch
    const copyActivePatch = () => {
      if (!activeDrift) return;
      const patch = buildJsonPatch(deepDiff(activeDrift.baseline, activeDrift.live), true);
      navigator.clipboard?.writeText(JSON.stringify(patch, null, 2));
      ctx.toast(`Copied RFC 6902 rollback patch (${patch.length} op(s)) for ${activeDrift.service}.`);
    };
    q('drfCopyPatchBtn')?.addEventListener('click', copyActivePatch);
    q('drfCopyPatchBtn2')?.addEventListener('click', copyActivePatch);

    // Reconcile to Golden Baseline
    q('drfReconcileBtn')?.addEventListener('click', async () => {
      if (!activeDrift || isReadOnly) return;
      activeDrift.live = JSON.parse(JSON.stringify(activeDrift.baseline));
      activeDrift.liveRef = `${activeDrift.baselineRef} (reconciled)`;
      activeDrift.status = 'RECONCILED';
      Object.keys(activeDrift.regionParity || {}).forEach((k) => { activeDrift.regionParity[k] = 'IN SYNC'; });
      await persist();
      window.OpsGuard?.log('drift:reconciled', `${user.name} reconciled ${activeDrift.service} (${activeDrift.id}) back to Golden Baseline ${activeDrift.baselineRef}.`, 'info');
      ctx.toast(`⏪ Reconciled ${activeDrift.service} back to Golden Baseline (${activeDrift.baselineRef})!`);
      renderUI(ctx);
    });

    // Promote Live as New Golden Baseline
    q('drfAcceptBaseBtn')?.addEventListener('click', async () => {
      if (!activeDrift || isReadOnly) return;
      activeDrift.baseline = JSON.parse(JSON.stringify(activeDrift.live));
      activeDrift.baselineRef = `${activeDrift.liveRef}-golden`;
      activeDrift.status = 'ACCEPTED';
      Object.keys(activeDrift.regionParity || {}).forEach((k) => { activeDrift.regionParity[k] = 'IN SYNC'; });
      await persist();
      window.OpsGuard?.log('drift:baseline_promoted', `${user.name} promoted live config of ${activeDrift.service} to new Golden Baseline.`, 'warn');
      ctx.toast(`✓ Promoted live ${activeDrift.service} payload as new Golden Baseline.`);
      renderUI(ctx);
    });

    // Bridge -> Part 26 CAB RFC
    q('drfQueueRfcBtn')?.addEventListener('click', async () => {
      if (!activeDrift || isReadOnly) return;
      const changes = deepDiff(activeDrift.baseline, activeDrift.live).filter((r) => r.kind !== 'UNCHANGED');
      activeDrift.rfcQueued = true;
      if (activeDrift.status === 'DRIFTED') activeDrift.status = 'RFC QUEUED';
      await persist();

      if (window.OpsVault) {
        const queue = (await window.OpsVault.ns('itil_cab_bridge').get('draft_rfcs')) || [];
        const draft = {
          problemId: activeDrift.id,
          title: `[DRIFT RECONCILE] Restore ${activeDrift.service} to ${activeDrift.baselineRef} (${changes.length} keys)`,
          service: activeDrift.service,
          priority: activeDrift.severity === 'CRITICAL' ? 'P0' : 'P1',
          implementationPlan: `Execute reconciliation CLI:\n${activeDrift.reconcileCli}\n\nTarget keys:\n${buildUnifiedDiffText(changes)}`,
          rollbackPlan: `Re-apply previous live config snapshot (${activeDrift.liveRef}).`,
          requestedBy: user.name,
          createdAt: new Date().toISOString()
        };
        await window.OpsVault.ns('itil_cab_bridge').set('draft_rfcs', [draft, ...queue.filter((x) => x.problemId !== activeDrift.id)], { pinned: true });
      }
      window.OpsBus?.emit('problem:draft_rfc', { problemId: activeDrift.id });
      window.OpsGuard?.log('drift:rfc_queued', `Queued Drift Reconciliation RFC for ${activeDrift.service} in Part 26 CAB.`, 'info');
      ctx.toast(`⚖️ Queued Drift Reconciliation RFC for ${activeDrift.service} in Part 26 CAB!`);
      renderUI(ctx);
    });

    // Spawn Drift Case in Part 07
    q('drfSpawnCaseBtn')?.addEventListener('click', async () => {
      if (!activeDrift || isReadOnly) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const diffTxt = buildUnifiedDiffText(deepDiff(activeDrift.baseline, activeDrift.live));
      const created = await window.OpsTickets.create({
        itilType: 'Incident',
        subject: `[CONFIG DRIFT ${activeDrift.severity}] ${activeDrift.service} (${activeDrift.env})`,
        description: `Detected by Part 33 Config Drift Auditor (${activeDrift.id}).\n${activeDrift.summary}\n\nDiff:\n${diffTxt}`,
        accountName: 'Internal Platform Governance',
        contactName: activeDrift.owner,
        priority: activeDrift.severity === 'CRITICAL' ? 'P0' : 'P1',
        status: 'Working',
        queue: 'L3 Engineering Bridge',
        owner: activeDrift.owner,
        cmdbCi: activeDrift.service,
        origin: 'Config Drift Auditor',
        tags: ['config-drift', activeDrift.service]
      });
      activeDrift.linkedCaseId = created.id;
      activeDrift.linkedCaseNumber = created.caseNumber;
      await persist();
      ctx.toast(`🎫 Spawned Drift Case #${created.caseNumber} for ${activeDrift.service}!`);
      renderUI(ctx);
    });

    // Custom Payload Diff Workbench Events
    activeContainer.querySelectorAll('[data-diff-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = CUSTOM_DIFF_PRESETS[btn.dataset.diffPreset];
        if (!p) return;
        ui.leftLabel = 'Baseline / Before';
        ui.rightLabel = 'Live / After';
        ui.leftText = p.left;
        ui.rightText = p.right;
        renderUI(ctx);
      });
    });

    q('drfScrubChk')?.addEventListener('change', (e) => { ui.scrubSecrets = e.target.checked; renderUI(ctx); });
    q('drfOnlyChgChk')?.addEventListener('change', (e) => { ui.onlyChanges = e.target.checked; renderUI(ctx); });
    q('drfSwapSidesBtn')?.addEventListener('click', () => {
      const tmp = ui.leftText;
      ui.leftText = ui.rightText;
      ui.rightText = tmp;
      renderUI(ctx);
    });

    let diffDebounce = null;
    const onTextEdit = (side, el) => {
      if (side === 'left') ui.leftText = el.value;
      else ui.rightText = el.value;
      clearTimeout(diffDebounce);
      const pos = el.selectionStart;
      diffDebounce = setTimeout(() => {
        renderUI(ctx).then(() => {
          const nextEl = activeContainer?.querySelector(side === 'left' ? '#drfLeftArea' : '#drfRightArea');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
        });
      }, 320);
    };
    q('drfLeftArea')?.addEventListener('input', (e) => onTextEdit('left', e.target));
    q('drfRightArea')?.addEventListener('input', (e) => onTextEdit('right', e.target));

    q('drfUpLeftBtn')?.addEventListener('click', () => q('drfFileLeft')?.click());
    q('drfUpRightBtn')?.addEventListener('click', () => q('drfFileRight')?.click());
    q('drfFileLeft')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      ui.leftLabel = f.name;
      ui.leftText = (await f.text()).slice(0, 120000);
      renderUI(ctx);
    });
    q('drfFileRight')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      ui.rightLabel = f.name;
      ui.rightText = (await f.text()).slice(0, 120000);
      renderUI(ctx);
    });

    q('drfCopyUnifiedBtn')?.addEventListener('click', () => {
      const pl = parseFlexibleConfig(ui.leftText, ui.scrubSecrets);
      const pr = parseFlexibleConfig(ui.rightText, ui.scrubSecrets);
      navigator.clipboard?.writeText(buildUnifiedDiffText(deepDiff(pl.data, pr.data)));
      ctx.toast('Copied PII-safe Unified Diff.');
    });

    q('drfCopyCustomPatchBtn')?.addEventListener('click', () => {
      const pl = parseFlexibleConfig(ui.leftText, ui.scrubSecrets);
      const pr = parseFlexibleConfig(ui.rightText, ui.scrubSecrets);
      const patch = buildJsonPatch(deepDiff(pl.data, pr.data), false);
      navigator.clipboard?.writeText(JSON.stringify(patch, null, 2));
      ctx.toast(`Copied RFC 6902 JSON Patch (${patch.length} op(s)).`);
    });

    q('drfCopyAllCliBtn')?.addEventListener('click', () => {
      const cli = drifts.filter((d) => d.status === 'DRIFTED').map((d) => `# ${d.service} (${d.id})\n${d.reconcileCli}`).join('\n\n');
      navigator.clipboard?.writeText(cli || '# All services in sync.');
      ctx.toast('Copied active drift reconciliation CLI commands.');
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 33 MANIFEST ID)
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