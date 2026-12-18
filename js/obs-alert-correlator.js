/* ==========================================================================
   PART 20: OpsCommand 360 — Alert Noise Correlator & AIOps Deduplication
   File: js/obs-alert-correlator.js
   Exposes: window.OpsAlerts (Correlation, Deduplication & Suppression Engine)
   Registers: Auto-matches Part 20 manifest ID (fallback: 'obs-alert-correlator')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '20')?.id) ||
    'obs-alert-correlator';
  const VAULT_NS = 'obs_alert_correlator';

  // Service dependency groups so cascading downstream alerts collapse into one root cluster
  const TOPOLOGY_GROUPS = {
    'svc-webhook-dispatcher': 'grp_webhook_pipeline',
    'svc-postgres-primary':   'grp_webhook_pipeline',
    'svc-sso-gateway':        'grp_identity_sso',
    'svc-api-edge':           'grp_edge_quota',
    'redis-rate-limiter':     'grp_edge_quota',
    'svc-billing-stripe':     'grp_billing_core',
    'svc-sf-sync-bridge':     'grp_crm_sync'
  };

  /* ------------------------------------------------------------------------
     1. SEEDED RAW MULTI-TOOL ALERTS & AIOPS SUPPRESSION RULES
     ------------------------------------------------------------------------ */
  function buildSeedAlerts() {
    const now = Date.now();
    const m = 60000;
    return [
      // STORM 1: Webhook 504 + HikariCP + Postgres Lock Cascade (Case #00491822)
      {
        id: 'ALR-5001', source: 'Datadog APM', service: 'svc-webhook-dispatcher', severity: 'P0',
        title: 'HikariCP Connection Pool Exhausted (100/100 active)',
        detail: 'jvm.hikaricp.connections.usage=96.4% on wh-disp-bom-01/02 after build v4.12.3 deploy',
        fingerprint: 'fp_hikari_pool_exhausted', traceId: 'dd-trace-9f8a7c412',
        linkedCaseId: 'SF-00491822', linkedCaseNumber: '00491822',
        hitCount: 4, state: 'OPEN', suppressedBy: '', isRootSuspect: true,
        firstSeen: new Date(now - 31 * m).toISOString(), lastSeen: new Date(now - 2 * m).toISOString()
      },
      {
        id: 'ALR-5002', source: 'Datadog Monitor', service: 'svc-webhook-dispatcher', severity: 'P0',
        title: 'p99 Latency > 1200ms & HTTP 504 Surge (6.3%)',
        detail: 'p99=4,410ms across ap-south-1 and eu-central-1 webhook delivery workers',
        fingerprint: 'fp_webhook_504_surge', traceId: 'dd-trace-9f8a7c412',
        linkedCaseId: 'SF-00491822', linkedCaseNumber: '00491822',
        hitCount: 3, state: 'OPEN', suppressedBy: '', isRootSuspect: false,
        firstSeen: new Date(now - 28 * m).toISOString(), lastSeen: new Date(now - 1 * m).toISOString()
      },
      {
        id: 'ALR-5003', source: 'Synthetics (BOM/FRA)', service: 'svc-webhook-dispatcher', severity: 'P0',
        title: 'Global Synthetic Probe Failing: POST /v2/webhooks/dispatch',
        detail: '3/6 PoPs returning HTTP 504 Gateway Timeout (>3000ms)',
        fingerprint: 'fp_syn_webhook_fail', traceId: 'dd-trace-9f8a7c412',
        linkedCaseId: 'SF-00491822', linkedCaseNumber: '00491822',
        hitCount: 2, state: 'OPEN', suppressedBy: '', isRootSuspect: false,
        firstSeen: new Date(now - 26 * m).toISOString(), lastSeen: new Date(now - 2 * m).toISOString()
      },
      {
        id: 'ALR-5004', source: 'AWS CloudWatch', service: 'svc-postgres-primary', severity: 'P1',
        title: 'RDS Postgres Primary Active Connections > 85%',
        detail: 'rds-pg-primary-bom lockWaitMs=2210ms on table webhook_deliveries',
        fingerprint: 'fp_pg_conn_lock', traceId: 'dd-trace-9f8a7c412',
        linkedCaseId: 'SF-00491822', linkedCaseNumber: '00491822',
        hitCount: 2, state: 'OPEN', suppressedBy: '', isRootSuspect: false,
        firstSeen: new Date(now - 24 * m).toISOString(), lastSeen: new Date(now - 3 * m).toISOString()
      },
      {
        id: 'ALR-5005', source: 'PagerDuty Bridge', service: 'svc-webhook-dispatcher', severity: 'P0',
        title: 'Circuit Breaker OPEN on webhook-delivery-pool',
        detail: 'failureRate=71.2% — automatic retryAfterSec=60 engaged',
        fingerprint: 'fp_cb_open_webhook', traceId: 'dd-trace-9f8a7c412',
        linkedCaseId: 'SF-00491822', linkedCaseNumber: '00491822',
        hitCount: 2, state: 'OPEN', suppressedBy: '', isRootSuspect: false,
        firstSeen: new Date(now - 22 * m).toISOString(), lastSeen: new Date(now - 4 * m).toISOString()
      },

      // STORM 2: Okta SAML 401 Redirect Loop (Case #00491825)
      {
        id: 'ALR-5011', source: 'Datadog Logs', service: 'svc-sso-gateway', severity: 'P1',
        title: 'SAML_NAMEID_FORMAT_MISMATCH Spike (Kinetix Health)',
        detail: 'Expected emailAddress, received unspecified for SCIM-provisioned users',
        fingerprint: 'fp_saml_nameid_mismatch', traceId: 'dd-trace-3a1c8e901',
        linkedCaseId: 'SF-00491825', linkedCaseNumber: '00491825',
        hitCount: 4, state: 'OPEN', suppressedBy: '', isRootSuspect: true,
        firstSeen: new Date(now - 52 * m).toISOString(), lastSeen: new Date(now - 5 * m).toISOString()
      },
      {
        id: 'ALR-5012', source: 'Synthetics (BOM)', service: 'svc-sso-gateway', severity: 'P1',
        title: 'Okta SAML SSO Callback Degraded (HTTP 401)',
        detail: 'Assertion expected HTTP 200 on POST /sso/saml/callback, received 401',
        fingerprint: 'fp_syn_sso_401', traceId: 'dd-trace-3a1c8e901',
        linkedCaseId: 'SF-00491825', linkedCaseNumber: '00491825',
        hitCount: 2, state: 'OPEN', suppressedBy: '', isRootSuspect: false,
        firstSeen: new Date(now - 46 * m).toISOString(), lastSeen: new Date(now - 7 * m).toISOString()
      },

      // STORM 3: API Edge 429 Burst (Case #00491814)
      {
        id: 'ALR-5021', source: 'Envoy Edge', service: 'svc-api-edge', severity: 'P2',
        title: 'Customer API 429 Rate-Limit Burst (CloudScale Retail)',
        detail: 'observedRpm=488 vs limitRpm=120 on /v2/orders/batch-sync (Q4 load test)',
        fingerprint: 'fp_edge_429_cloudscale', traceId: 'dd-trace-429-881',
        linkedCaseId: 'SF-00491814', linkedCaseNumber: '00491814',
        hitCount: 3, state: 'ACKED', suppressedBy: '', isRootSuspect: true,
        firstSeen: new Date(now - 38 * m).toISOString(), lastSeen: new Date(now - 6 * m).toISOString()
      },
      {
        id: 'ALR-5022', source: 'Redis Telemetry', service: 'redis-rate-limiter', severity: 'P2',
        title: 'SlidingWindowQuotaCheck Rejections > 300/min',
        detail: 'redis-rl-bom-01 throttling tenant=cloudscale_retail pending Part 12 bump',
        fingerprint: 'fp_redis_rl_reject', traceId: 'dd-trace-429-881',
        linkedCaseId: 'SF-00491814', linkedCaseNumber: '00491814',
        hitCount: 2, state: 'ACKED', suppressedBy: '', isRootSuspect: false,
        firstSeen: new Date(now - 35 * m).toISOString(), lastSeen: new Date(now - 8 * m).toISOString()
      },

      // SUPPRESSED / FLAPPING NOISE
      {
        id: 'ALR-5031', source: 'Kubernetes Events', service: 'svc-sf-sync-bridge', severity: 'P3',
        title: 'Non-Prod Staging Pod Readiness Probe Flap (x7)',
        detail: 'staging-sf-sync-03 transient readiness timeout during nightly sandbox refresh',
        fingerprint: 'fp_staging_flap', traceId: '',
        linkedCaseId: '', linkedCaseNumber: '',
        hitCount: 7, state: 'SUPPRESSED', suppressedBy: 'RULE-01', isRootSuspect: false,
        firstSeen: new Date(now - 64 * m).toISOString(), lastSeen: new Date(now - 14 * m).toISOString()
      },
      {
        id: 'ALR-5032', source: 'Sentry Error', service: 'svc-billing-stripe', severity: 'P3',
        title: 'Duplicate Stripe Webhook Idempotency 409 (Info Noise)',
        detail: 'Safely ignored duplicate Stripe retry idem_9182a44c',
        fingerprint: 'fp_stripe_409_info', traceId: 'dd-trace-bil-771',
        linkedCaseId: 'SF-00491811', linkedCaseNumber: '00491811',
        hitCount: 5, state: 'SUPPRESSED', suppressedBy: 'RULE-02', isRootSuspect: false,
        firstSeen: new Date(now - 49 * m).toISOString(), lastSeen: new Date(now - 19 * m).toISOString()
      }
    ];
  }

  function buildSeedRules() {
    return [
      {
        id: 'RULE-01',
        name: 'Suppress Staging / Non-Prod Flapping Probes',
        type: 'Suppress',
        pattern: 'staging|sandbox|readiness probe flap',
        service: 'all',
        windowMin: 30,
        enabled: true,
        hitMatches: 7
      },
      {
        id: 'RULE-02',
        name: 'Auto-Mute Benigh Stripe 409 Idempotency Retries',
        type: 'Suppress',
        pattern: 'idempotency 409|duplicate stripe',
        service: 'svc-billing-stripe',
        windowMin: 60,
        enabled: true,
        hitMatches: 5
      },
      {
        id: 'RULE-03',
        name: 'Topology Correlate Webhook ↔ Postgres Pool Alerts',
        type: 'Correlate',
        pattern: 'hikari|504|postgres|circuit breaker',
        service: 'svc-webhook-dispatcher',
        windowMin: 15,
        enabled: true,
        hitMatches: 13
      },
      {
        id: 'RULE-04',
        name: 'Flapping Damper (≥ 5 Transitions in 10m)',
        type: 'Dampen',
        pattern: 'flap|transient|timeout',
        service: 'all',
        windowMin: 10,
        enabled: true,
        hitMatches: 4
      }
    ];
  }

  const WEBHOOK_SAMPLES = {
    datadog_504: {
      label: '🐶 Datadog 504 Cascade Alert',
      json: JSON.stringify({
        source: 'Datadog Webhook',
        service: 'svc-webhook-dispatcher',
        severity: 'P0',
        title: 'Envoy Upstream 504 Burst on BOM-02 Edge',
        detail: 'upstream_reset_before_response_started (HikariPool-1 wait > 30000ms)',
        traceId: 'dd-trace-9f8a7c412',
        fingerprint: 'fp_webhook_504_surge'
      }, null, 2)
    },
    pagerduty_oom: {
      label: '📟 PagerDuty K8s OOMKilled Storm',
      json: JSON.stringify({
        source: 'PagerDuty v3',
        service: 'svc-sf-sync-bridge',
        severity: 'P1',
        title: 'Pod CrashLoopBackOff: sf-sync-worker OOMKilled (Exit 137)',
        detail: 'Container heap hit 2048Mi limit during large UTF-8 CSV export',
        traceId: 'dd-trace-oom-401',
        fingerprint: 'fp_k8s_oom_sfsync'
      }, null, 2)
    },
    staging_noise: {
      label: '🔇 Staging Flap (Triggers Auto-Suppress)',
      json: JSON.stringify({
        source: 'Kubernetes Events',
        service: 'svc-api-edge',
        severity: 'P3',
        title: 'Staging Readiness Probe Flap on sandbox-edge-02',
        detail: 'Transient staging pod restart during CI deploy',
        fingerprint: 'fp_staging_flap_edge'
      }, null, 2)
    }
  };

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let alerts = buildSeedAlerts();
  let rules = buildSeedRules();

  const ui = {
    tab: 'clusters', // 'clusters' | 'ledger' | 'rules' | 'webhook'
    clusterFilter: 'all', // 'all' | 'OPEN' | 'ACKED' | 'RESOLVED'
    ledgerSearch: '',
    ledgerStateFilter: 'all',
    expandedClusterId: 'CLU-grp_webhook_pipeline',
    showNewRule: false,
    webhookJson: WEBHOOK_SAMPLES.datadog_504.json,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (alc- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('alc-styles')) return;
    const style = document.createElement('style');
    style.id = 'alc-styles';
    style.textContent = `
      .alc-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .alc-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .alc-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .alc-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .alc-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .alc-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .alc-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .alc-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .alc-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .alc-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .alc-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .alc-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .alc-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .alc-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .alc-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .alc-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .alc-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .alc-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      /* Correlated Incident Cluster Cards */
      .alc-cluster-list { display: flex; flex-direction: column; gap: 16px; }
      .alc-cluster {
        padding: 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md), var(--glass-rim); border-left: 5px solid var(--status-info);
        display: flex; flex-direction: column; gap: 13px; flex-shrink: 0; height: auto;
      }
      .alc-cluster.sev-P0 { border-left-color: var(--status-crit); }
      .alc-cluster.sev-P1 { border-left-color: var(--status-warn); }
      .alc-cluster.st-RESOLVED { border-left-color: var(--status-ok); opacity: 0.84; }

      .alc-root-banner {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 11px 14px; border-radius: 12px; background: rgba(14, 165, 233, 0.10);
        border: 1px solid rgba(14, 165, 233, 0.28); font-size: 12.5px;
      }

      .alc-child-list { display: flex; flex-direction: column; gap: 7px; }
      .alc-child-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 10px 13px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px;
      }

      .alc-table-wrap { overflow-x: auto; max-height: 480px; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .alc-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .alc-table th {
        text-align: left; padding: 11px 13px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .alc-table td { padding: 10px 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .alc-table tbody tr:hover td { background: var(--bg-hover); }

      .alc-rule-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 14px; }
      .alc-rule-card {
        padding: 17px 19px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); display: flex; flex-direction: column; gap: 10px;
        flex-shrink: 0; height: auto;
      }

      .alc-input, .alc-select, .alc-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .alc-textarea { min-height: 185px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .alc-input:focus, .alc-select:focus, .alc-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }
      .alc-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .alc-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .alc-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .alc-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .alc-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .alc-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .alc-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .alc-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .alc-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .alc-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .alc-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .alc-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .alc-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .alc-bar-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 320ms var(--ease-spring); }

      @media (max-width: 900px) {
        .alc-wrap { gap: 14px; }
        .alc-header { padding: 16px; }
        .alc-header h2 { font-size: 17px; }
        .alc-toolbar { width: 100%; }
        .alc-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .alc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .alc-stat { padding: 13px 14px; }
        .alc-stat-val { font-size: 20px; }
        .alc-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .alc-tabs::-webkit-scrollbar { display: none; }
        .alc-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .alc-rule-grid, .alc-form-grid { grid-template-columns: 1fr; }
        .alc-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. AIOPS CORRELATION, DEDUPLICATION & SUPPRESSION ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function sevRank(sev) {
    return sev === 'P0' ? 4 : sev === 'P1' ? 3 : sev === 'P2' ? 2 : 1;
  }

  function matchSuppressionRule(alertObj) {
    for (const r of rules) {
      if (!r.enabled || r.type !== 'Suppress') continue;
      if (r.service !== 'all' && r.service !== alertObj.service) continue;
      try {
        const re = new RegExp(r.pattern, 'i');
        if (re.test(`${alertObj.title} ${alertObj.detail} ${alertObj.service}`)) {
          return r;
        }
      } catch {}
    }
    return null;
  }

  function ingestAlert(payload) {
    const nowIso = new Date().toISOString();
    const fp = payload.fingerprint || `fp_${String(payload.service || 'svc').replace(/\W+/g, '_')}_${String(payload.title || 'alr').toLowerCase().slice(0, 24).replace(/\W+/g, '_')}`;

    // 1. Check Suppression Rules
    const suppressMatch = matchSuppressionRule(payload);
    if (suppressMatch) {
      suppressMatch.hitMatches = (suppressMatch.hitMatches || 0) + 1;
    }

    // 2. Deduplicate by fingerprint if already present
    const existing = alerts.find((a) => a.fingerprint === fp && a.state !== 'RESOLVED');
    if (existing) {
      existing.hitCount = (existing.hitCount || 1) + 1;
      existing.lastSeen = nowIso;
      if (payload.detail) existing.detail = payload.detail;
      return { action: 'DEDUPED', alert: existing };
    }

    const created = {
      id: 'ALR-' + Math.floor(5100 + Math.random() * 880),
      source: payload.source || 'Webhook Ingest',
      service: payload.service || 'svc-api-edge',
      severity: payload.severity || 'P1',
      title: payload.title || 'Unnamed Operational Alert',
      detail: payload.detail || '',
      fingerprint: fp,
      traceId: payload.traceId || '',
      linkedCaseId: payload.linkedCaseId || '',
      linkedCaseNumber: payload.linkedCaseNumber || '',
      hitCount: 1,
      state: suppressMatch ? 'SUPPRESSED' : 'OPEN',
      suppressedBy: suppressMatch ? suppressMatch.id : '',
      isRootSuspect: Boolean(payload.isRootSuspect),
      firstSeen: nowIso,
      lastSeen: nowIso
    };

    alerts.unshift(created);
    return { action: suppressMatch ? 'SUPPRESSED' : 'CREATED', alert: created };
  }

  function buildCorrelatedClusters() {
    const activeAlerts = alerts.filter((a) => a.state !== 'SUPPRESSED');
    const groups = new Map();

    activeAlerts.forEach((a) => {
      const topoKey = TOPOLOGY_GROUPS[a.service] || `svc_${a.service}`;
      const clusterId = `CLU-${topoKey}`;
      if (!groups.has(clusterId)) {
        groups.set(clusterId, {
          id: clusterId,
          topoKey,
          items: [],
          services: new Set(),
          sources: new Set(),
          traceIds: new Set(),
          rawHits: 0,
          severity: 'P3',
          linkedCaseId: '',
          linkedCaseNumber: '',
          firstSeen: a.firstSeen,
          lastSeen: a.lastSeen
        });
      }
      const g = groups.get(clusterId);
      g.items.push(a);
      g.services.add(a.service);
      g.sources.add(a.source);
      if (a.traceId) g.traceIds.add(a.traceId);
      g.rawHits += Number(a.hitCount || 1);
      if (sevRank(a.severity) > sevRank(g.severity)) g.severity = a.severity;
      if (!g.linkedCaseId && a.linkedCaseId) {
        g.linkedCaseId = a.linkedCaseId;
        g.linkedCaseNumber = a.linkedCaseNumber;
      }
      if (a.firstSeen < g.firstSeen) g.firstSeen = a.firstSeen;
      if (a.lastSeen > g.lastSeen) g.lastSeen = a.lastSeen;
    });

    return Array.from(groups.values())
      .map((g) => {
        const rootAlert =
          g.items.find((x) => x.isRootSuspect) ||
          g.items.slice().sort((a, b) => sevRank(b.severity) - sevRank(a.severity) || a.firstSeen.localeCompare(b.firstSeen))[0];

        const allResolved = g.items.every((x) => x.state === 'RESOLVED');
        const anyOpen = g.items.some((x) => x.state === 'OPEN');
        const status = allResolved ? 'RESOLVED' : anyOpen ? 'OPEN' : 'ACKED';
        const confidence = Math.min(98, 76 + g.sources.size * 5 + (g.traceIds.size ? 6 : 0));

        return {
          ...g,
          status,
          confidence,
          rootAlert,
          title: rootAlert?.title || 'Correlated Incident Cluster',
          services: Array.from(g.services),
          sources: Array.from(g.sources),
          traceIds: Array.from(g.traceIds)
        };
      })
      .sort((a, b) => {
        const stOrder = (s) => (s === 'OPEN' ? 3 : s === 'ACKED' ? 2 : 1);
        if (stOrder(b.status) !== stOrder(a.status)) return stOrder(b.status) - stOrder(a.status);
        return sevRank(b.severity) - sevRank(a.severity);
      });
  }

  function computeStats(clusters) {
    const totalRawHits = alerts.reduce((acc, a) => acc + Number(a.hitCount || 1), 0);
    const suppressedHits = alerts.filter((a) => a.state === 'SUPPRESSED').reduce((acc, a) => acc + Number(a.hitCount || 1), 0);
    const openClusters = clusters.filter((c) => c.status === 'OPEN').length;
    const actionableClusters = clusters.filter((c) => c.status !== 'RESOLVED').length;
    const noiseReductionPct = totalRawHits > 0
      ? Math.max(0, Number((((totalRawHits - actionableClusters) / totalRawHits) * 100).toFixed(1)))
      : 100;
    return { totalRawHits, suppressedHits, openClusters, actionableClusters, noiseReductionPct };
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE, HUB 3 SYNC & GLOBAL API: window.OpsAlerts
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedA = await window.OpsVault.ns(VAULT_NS).get('alerts_v1');
        const savedR = await window.OpsVault.ns(VAULT_NS).get('rules_v1');
        if (Array.isArray(savedA) && savedA.length) alerts = savedA;
        if (Array.isArray(savedR) && savedR.length) rules = savedR;
      } catch {}
    }
  }

  async function persist() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    await ns.set('alerts_v1', alerts.slice(0, 120), { pinned: true });
    await ns.set('rules_v1', rules, { pinned: true });
    const clusters = buildCorrelatedClusters();
    window.OpsBus?.emit('obs:alerts_updated', computeStats(clusters));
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

  async function syncLiveHub3Signals() {
    let added = 0;
    let deduped = 0;

    // 1. Pull alerting monitors from Part 16 (OpsDatadog)
    const ddMons = window.OpsDatadog?.listMonitors?.() || [];
    ddMons.filter((m) => m.status === 'ALERT' || m.status === 'WARN').forEach((m) => {
      const r = ingestAlert({
        source: 'Part 16 Datadog',
        service: m.serviceId,
        severity: m.severity || 'P1',
        title: m.name,
        detail: `${m.signal}: ${m.currentValue} (Threshold ${m.threshold})`,
        fingerprint: `fp_dd_${m.id}`,
        linkedCaseNumber: m.linkedCaseNumber || ''
      });
      if (r.action === 'CREATED') added++;
      else deduped++;
    });

    // 2. Pull failing probes from Part 19 (OpsSynthetics)
    const synProbes = window.OpsSynthetics?.listProbes?.() || [];
    synProbes.filter((p) => p.enabled && (p.status === 'FAIL' || p.status === 'DEGRADED')).forEach((p) => {
      const r = ingestAlert({
        source: 'Part 19 Synthetics',
        service: p.service,
        severity: p.status === 'FAIL' ? 'P0' : 'P1',
        title: `Synthetic ${p.status}: ${p.name}`,
        detail: p.lastError || `HTTP ${p.httpStatus} in ${p.latencyMs}ms`,
        fingerprint: `fp_syn_${p.id}`,
        linkedCaseId: p.linkedCaseId || '',
        linkedCaseNumber: p.linkedCaseNumber || ''
      });
      if (r.action === 'CREATED') added++;
      else deduped++;
    });

    // 3. Pull spike log clusters from Part 17 (OpsLogs)
    const logClusters = window.OpsLogs?.clusters?.() || [];
    logClusters.filter((c) => c.level === 'ERROR' && c.anomaly !== 'BASELINE').slice(0, 3).forEach((c) => {
      const svc = c.services[0] || 'svc-webhook-dispatcher';
      const r = ingestAlert({
        source: 'Part 17 Log Cluster',
        service: svc,
        severity: c.anomaly.includes('SPIKE') ? 'P0' : 'P1',
        title: `Log Pattern ${c.anomaly} (${c.count} hits)`,
        detail: c.template.slice(0, 140),
        fingerprint: `fp_log_${svc}_${c.template.slice(0, 22).replace(/\W+/g, '_')}`,
        traceId: c.traceIds[0] || ''
      });
      if (r.action === 'CREATED') added++;
      else deduped++;
    });

    await persist();
    return { added, deduped };
  }

  const OpsAlerts = {
    async ready() { await hydrate(); return { alerts, rules, clusters: buildCorrelatedClusters() }; },
    listAlerts: () => alerts.slice(),
    listClusters: buildCorrelatedClusters,
    listRules: () => rules.slice(),
    ingest: async (payload) => {
      const res = ingestAlert(payload);
      await persist();
      return res;
    },
    syncHub3: syncLiveHub3Signals
  };
  window.OpsAlerts = OpsAlerts;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const clusters = buildCorrelatedClusters();
    const st = computeStats(clusters);
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="alc-wrap">
        <!-- HEADER -->
        <section class="alc-header">
          <div>
            <h2>
              🧠 Alert Noise Correlator &amp; AIOps Deduplication Engine
              <span class="alc-badge alc-b-ok">⚡ ${st.noiseReductionPct}% NOISE REDUCED</span>
            </h2>
            <p>Collapse multi-tool Datadog, PagerDuty, CloudWatch &amp; Synthetic alert storms into root-cause incidents with smart deduplication and suppression rules.</p>
          </div>
          <div class="alc-toolbar">
            <button type="button" class="btn-secondary" id="alcSyncHub3Btn">🔄 Sync Hub 3 Signals</button>
            <button type="button" class="btn-secondary" id="alcSimStormBtn" ${isReadOnly ? 'disabled' : ''}>🔥 Simulate Alert Storm</button>
            <button type="button" class="btn-secondary" id="alcExportBtn">⬇ Export .json</button>
            <button type="button" class="btn-primary" id="alcAiBriefBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Synthesizing...' : '🤖 AI Storm Synthesis'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="alc-stats">
          <div class="alc-stat">
            <div class="alc-stat-lbl">AIOps Noise Compression</div>
            <div class="alc-stat-val" style="color:var(--status-ok);">${st.noiseReductionPct}%</div>
            <div class="alc-stat-sub">${st.totalRawHits} raw alerts → ${st.actionableClusters} incident(s)</div>
          </div>
          <div class="alc-stat">
            <div class="alc-stat-lbl">Open Incident Clusters</div>
            <div class="alc-stat-val" style="color:${st.openClusters ? 'var(--status-crit)' : 'var(--status-ok)'};">${st.openClusters}</div>
            <div class="alc-stat-sub">${clusters.length} total correlated groups</div>
          </div>
          <div class="alc-stat">
            <div class="alc-stat-lbl">Suppressed / Muted Noise</div>
            <div class="alc-stat-val" style="color:var(--accent-primary);">${st.suppressedHits}</div>
            <div class="alc-stat-sub">Blocked before paging on-call</div>
          </div>
          <div class="alc-stat">
            <div class="alc-stat-lbl">Active AIOps Rules</div>
            <div class="alc-stat-val">${rules.filter((r) => r.enabled).length} / ${rules.length}</div>
            <div class="alc-stat-sub">Correlate, suppress &amp; dampen</div>
          </div>
        </section>

        <!-- AI STORM SYNTHESIS PANEL -->
        ${ui.aiBrief ? `
          <section class="alc-card">
            <div class="alc-card-head">
              <span>🤖 AI Alert Storm Root-Cause Synthesis <span class="alc-badge alc-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="alc-mini-btn" id="alcCopyAiBtn">📋 Copy</button>
                <button type="button" class="alc-mini-btn" id="alcCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="alc-card-body">
              <div class="alc-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="alc-tabs">
          <button type="button" class="alc-tab ${ui.tab === 'clusters' ? 'active' : ''}" data-alc-tab="clusters">🧠 Correlated Incidents (${clusters.length})</button>
          <button type="button" class="alc-tab ${ui.tab === 'ledger' ? 'active' : ''}" data-alc-tab="ledger">📜 Raw Alert Ledger (${alerts.length})</button>
          <button type="button" class="alc-tab ${ui.tab === 'rules' ? 'active' : ''}" data-alc-tab="rules">🛡️ Suppression &amp; Routing Rules (${rules.length})</button>
          <button type="button" class="alc-tab ${ui.tab === 'webhook' ? 'active' : ''}" data-alc-tab="webhook">🔌 Webhook Simulator</button>
        </div>

        ${ui.tab === 'clusters' ? renderClustersTab(clusters, isReadOnly) : ''}
        ${ui.tab === 'ledger' ? renderLedgerTab() : ''}
        ${ui.tab === 'rules' ? renderRulesTab(isReadOnly) : ''}
        ${ui.tab === 'webhook' ? renderWebhookTab(isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, clusters, user, isReadOnly);
  }

  function renderClustersTab(clusters, isReadOnly) {
    const visible = clusters.filter((c) => ui.clusterFilter === 'all' ? true : c.status === ui.clusterFilter);
    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${['all', 'OPEN', 'ACKED', 'RESOLVED'].map((st) => `
            <button type="button" class="alc-mini-btn" data-clu-filter="${st}"
              style="${ui.clusterFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
              ${st === 'all' ? `All Clusters (${clusters.length})` : st}
            </button>
          `).join('')}
        </div>
        <button type="button" class="alc-mini-btn" id="alcResetDemoBtn">↺ Reset Demo Storms</button>
      </div>

      <div class="alc-cluster-list">
        ${visible.map((c) => {
          const isOpen = ui.expandedClusterId === c.id;
          const sevCls = c.severity === 'P0' ? 'alc-b-crit' : c.severity === 'P1' ? 'alc-b-warn' : 'alc-b-info';
          const stCls = c.status === 'OPEN' ? 'alc-b-crit' : c.status === 'ACKED' ? 'alc-b-warn' : 'alc-b-ok';
          const compressPct = Math.round(((c.rawHits - 1) / Math.max(1, c.rawHits)) * 100);

          return `
            <article class="alc-cluster sev-${escapeHtml(c.severity)} st-${escapeHtml(c.status)}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
                    <span class="alc-badge ${sevCls}">${escapeHtml(c.severity)}</span>
                    <span class="alc-badge ${stCls}">${escapeHtml(c.status)}</span>
                    <span class="alc-badge alc-b-ai">⚡ ${c.rawHits} raw hits → 1 incident (${compressPct}% compressed)</span>
                    ${c.services.map((s) => `<span class="alc-badge alc-b-muted">${escapeHtml(s)}</span>`).join('')}
                  </div>
                  <h3 style="margin:0;font-size:16.5px;">${escapeHtml(c.title)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">
                    Sources Correlated: <strong>${escapeHtml(c.sources.join(' • '))}</strong> &bull; Latest hit: ${new Date(c.lastSeen).toLocaleTimeString()}
                  </div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="alc-mini-btn" data-toggle-cluster="${escapeHtml(c.id)}">
                    ${isOpen ? `▲ Hide ${c.items.length} Child Alerts` : `▼ Inspect ${c.items.length} Child Alerts`}
                  </button>
                  ${c.linkedCaseId ? `<button type="button" class="alc-mini-btn" data-open-case="${escapeHtml(c.linkedCaseId)}">🔎 Case #${escapeHtml(c.linkedCaseNumber)}</button>` : ''}
                </div>
              </div>

              <!-- Probable Root Cause Banner -->
              <div class="alc-root-banner">
                <div>
                  <strong>🎯 Probable Root Culprit (${c.confidence}% AIOps Confidence):</strong>
                  <span style="color:var(--text-secondary);"> ${escapeHtml(c.rootAlert?.service)} — ${escapeHtml(c.rootAlert?.detail)}</span>
                </div>
                ${c.traceIds[0] ? `<code style="font-size:11.5px;">${escapeHtml(c.traceIds[0])}</code>` : ''}
              </div>

              <!-- Expandable Child Alerts -->
              ${isOpen ? `
                <div class="alc-child-list">
                  ${c.items.map((item) => `
                    <div class="alc-child-row">
                      <div style="flex:1;min-width:220px;">
                        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px;">
                          <span class="alc-badge ${item.isRootSuspect ? 'alc-b-crit' : 'alc-b-muted'}" style="font-size:10px;padding:2px 7px;">
                            ${item.isRootSuspect ? 'ROOT SUSPECT' : 'SYMPTOM'}
                          </span>
                          <span class="alc-badge alc-b-info" style="font-size:10px;padding:2px 7px;">${escapeHtml(item.source)}</span>
                          <strong>${escapeHtml(item.title)}</strong>
                        </div>
                        <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(item.detail)}</div>
                      </div>
                      <div style="display:flex;align-items:center;gap:6px;font-family:var(--font-mono);font-size:11.5px;">
                        <span class="alc-badge alc-b-warn">x${item.hitCount} deduped</span>
                        <span style="color:var(--text-muted);">${new Date(item.lastSeen).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              <!-- Action Bar -->
              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${!isReadOnly && c.status === 'OPEN' ? `<button type="button" class="alc-mini-btn" data-ack-cluster="${escapeHtml(c.id)}">👍 Acknowledge Storm</button>` : ''}
                  ${!isReadOnly && c.status !== 'RESOLVED' ? `<button type="button" class="alc-mini-btn" data-resolve-cluster="${escapeHtml(c.id)}">✅ Resolve Cluster</button>` : ''}
                  <button type="button" class="alc-mini-btn" data-ai-cluster="${escapeHtml(c.id)}">🤖 AI Root-Cause Brief</button>
                </div>
                ${!isReadOnly && !c.linkedCaseId ? `
                  <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-spawn-cluster-case="${escapeHtml(c.id)}">🎫 Spawn Master Salesforce Incident</button>
                ` : ''}
              </div>
            </article>
          `;
        }).join('') || `<div class="alc-card"><div class="alc-card-body" style="text-align:center;padding:30px;color:var(--text-muted);">No correlated incident clusters in this filter.</div></div>`}
      </div>
    `;
  }

  function renderLedgerTab() {
    const q = ui.ledgerSearch.trim().toLowerCase();
    const list = alerts.filter((a) => {
      if (ui.ledgerStateFilter !== 'all' && a.state !== ui.ledgerStateFilter) return false;
      if (!q) return true;
      return `${a.id} ${a.source} ${a.service} ${a.title} ${a.detail} ${a.fingerprint}`.toLowerCase().includes(q);
    });

    return `
      <section class="alc-card">
        <div class="alc-card-head">
          <span>📜 Deduplicated Raw Alert Ledger (${list.length} distinct signatures)</span>
          <span class="alc-badge alc-b-info">Fingerprint-Based Dedup</span>
        </div>
        <div class="alc-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <input type="search" id="alcLedgerSearch" class="alc-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.ledgerSearch)}" placeholder="Search alert title, source, service, or fingerprint..." />
            <select id="alcLedgerStateSel" class="alc-select" style="width:auto;">
              <option value="all" ${ui.ledgerStateFilter === 'all' ? 'selected' : ''}>All States</option>
              <option value="OPEN" ${ui.ledgerStateFilter === 'OPEN' ? 'selected' : ''}>OPEN</option>
              <option value="ACKED" ${ui.ledgerStateFilter === 'ACKED' ? 'selected' : ''}>ACKED</option>
              <option value="SUPPRESSED" ${ui.ledgerStateFilter === 'SUPPRESSED' ? 'selected' : ''}>SUPPRESSED</option>
              <option value="RESOLVED" ${ui.ledgerStateFilter === 'RESOLVED' ? 'selected' : ''}>RESOLVED</option>
            </select>
          </div>

          <div class="alc-table-wrap">
            <table class="alc-table">
              <thead>
                <tr><th>Sev / State</th><th>Source &amp; Service</th><th>Alert Signature &amp; Detail</th><th>Dedup Hits</th><th>Last Seen</th></tr>
              </thead>
              <tbody>
                ${list.map((a) => {
                  const sCls = a.state === 'OPEN' ? 'alc-b-crit' : a.state === 'ACKED' ? 'alc-b-warn' : a.state === 'SUPPRESSED' ? 'alc-b-muted' : 'alc-b-ok';
                  const pCls = a.severity === 'P0' ? 'alc-b-crit' : a.severity === 'P1' ? 'alc-b-warn' : 'alc-b-info';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">
                        <span class="alc-badge ${pCls}">${escapeHtml(a.severity)}</span>
                        <span class="alc-badge ${sCls}" style="margin-left:3px;">${escapeHtml(a.state)}</span>
                        ${a.suppressedBy ? `<div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">via ${escapeHtml(a.suppressedBy)}</div>` : ''}
                      </td>
                      <td style="white-space:nowrap;">
                        <strong>${escapeHtml(a.service)}</strong><br/>
                        <span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(a.source)}</span>
                      </td>
                      <td>
                        <strong>${escapeHtml(a.title)}</strong><br/>
                        <span style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(a.detail)}</span><br/>
                        <code style="font-size:10.5px;">${escapeHtml(a.fingerprint)}</code>
                      </td>
                      <td style="white-space:nowrap;font-family:var(--font-mono);font-weight:800;">x${a.hitCount}</td>
                      <td style="white-space:nowrap;font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">${new Date(a.lastSeen).toLocaleTimeString()}</td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">No alerts match filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderRulesTab(isReadOnly) {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <span style="font-size:13px;color:var(--text-secondary);">Active rules automatically suppress staging noise, dampen flapping monitors, and group cascading failures.</span>
        ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:7px 14px;font-size:12.5px;" id="alcToggleRuleFormBtn">${ui.showNewRule ? '✕ Close Form' : '+ Add AIOps Rule'}</button>` : ''}
      </div>

      ${ui.showNewRule && !isReadOnly ? `
        <section class="alc-card">
          <div class="alc-card-head"><span>+ Create Suppression / Correlation Rule</span></div>
          <div class="alc-card-body">
            <div class="alc-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Rule Name *</label>
                <input type="text" id="alcRName" class="alc-input" placeholder="e.g. Silence Planned Maintenance DB Alerts" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Rule Action Type</label>
                <select id="alcRType" class="alc-select">
                  <option value="Suppress">🔇 Suppress (Auto-Mute Noise)</option>
                  <option value="Correlate">🧠 Correlate (Group into Master Incident)</option>
                  <option value="Dampen">🌊 Dampen (Block Flapping Alerts)</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Match Regex Pattern *</label>
                <input type="text" id="alcRPat" class="alc-input" style="font-family:var(--font-mono);" placeholder="e.g. maintenance|backup|sandbox" />
              </div>
              <div class="alc-form-grid" style="gap:8px;">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service Scope</label>
                  <input type="text" id="alcRSvc" class="alc-input" value="all" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Window (Min)</label>
                  <input type="number" id="alcRWin" class="alc-input" value="30" min="1" max="1440" />
                </div>
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="alcSaveRuleBtn">💾 Save Rule to OpsVault</button>
            </div>
          </div>
        </section>
      ` : ''}

      <div class="alc-rule-grid">
        ${rules.map((r) => `
          <article class="alc-rule-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;align-items:center;">
                <strong>${escapeHtml(r.id)}</strong>
                <span class="alc-badge ${r.type === 'Suppress' ? 'alc-b-warn' : r.type === 'Correlate' ? 'alc-b-ai' : 'alc-b-info'}">${escapeHtml(r.type.toUpperCase())}</span>
                <span class="alc-badge ${r.enabled ? 'alc-b-ok' : 'alc-b-muted'}">${r.enabled ? 'ACTIVE' : 'PAUSED'}</span>
              </div>
              <span style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">${r.hitMatches || 0} matches • ${r.windowMin}m window</span>
            </div>
            <h3 style="margin:0;font-size:15px;">${escapeHtml(r.name)}</h3>
            <div style="padding:8px 11px;border-radius:9px;background:var(--bg-input);border:1px solid var(--border-subtle);font-family:var(--font-mono);font-size:12px;">
              /${escapeHtml(r.pattern)}/i &nbsp;<span style="color:var(--text-muted);">(${escapeHtml(r.service)})</span>
            </div>
            ${!isReadOnly ? `
              <div style="display:flex;justify-content:flex-end;gap:6px;">
                <button type="button" class="alc-mini-btn" data-toggle-rule="${escapeHtml(r.id)}">${r.enabled ? '⏸ Pause' : '▶ Enable'}</button>
                <button type="button" class="alc-mini-btn" data-del-rule="${escapeHtml(r.id)}">🗑️</button>
              </div>
            ` : ''}
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderWebhookTab(isReadOnly) {
    return `
      <section class="alc-card">
        <div class="alc-card-head">
          <span>🔌 Inbound Alert Webhook Simulator (Datadog / PagerDuty / Alertmanager)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(WEBHOOK_SAMPLES).map(([k, s]) => `<button type="button" class="alc-mini-btn" data-wh-sample="${k}">${escapeHtml(s.label)}</button>`).join('')}
          </div>
        </div>
        <div class="alc-card-body">
          <p style="margin:0;font-size:13px;color:var(--text-secondary);">
            Fire a simulated JSON alert webhook into the correlation engine to verify real-time fingerprint deduplication, topology grouping, or suppression rules.
          </p>
          <textarea id="alcWhArea" class="alc-textarea">${escapeHtml(ui.webhookJson)}</textarea>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn-primary" id="alcFireWhBtn" ${isReadOnly ? 'disabled' : ''}>⚡ Ingest &amp; Correlate Alert Webhook</button>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, clusters, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';

    // Sub-tabs
    activeContainer.querySelectorAll('[data-alc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.alcTab; renderUI(ctx); });
    });

    // Header Actions
    q('alcSyncHub3Btn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Sync Hub 3 Telemetry Signals'))) return;
      const { added, deduped } = await syncLiveHub3Signals();
      ctx.toast(`Synced Hub 3 telemetry: +${added} new alert(s), ${deduped} deduplicated.`);
      renderUI(ctx);
    });

    q('alcSimStormBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Simulate Alert Storm'))) return;
      const burst = [
        { source: 'Datadog APM', service: 'svc-webhook-dispatcher', severity: 'P0', title: 'HikariCP Connection Pool Exhausted (100/100 active)', detail: 'wh-disp-eu-01 waiting queue jumped to 74 threads', fingerprint: 'fp_hikari_pool_exhausted', traceId: 'dd-trace-9f8a7c412' },
        { source: 'Envoy Edge', service: 'svc-webhook-dispatcher', severity: 'P0', title: 'p99 Latency > 1200ms & HTTP 504 Surge (6.3%)', detail: 'BOM-02 & FRA-01 504 rate climbed to 9.1%', fingerprint: 'fp_webhook_504_surge', traceId: 'dd-trace-9f8a7c412' },
        { source: 'AWS CloudWatch', service: 'svc-postgres-primary', severity: 'P1', title: 'RDS Postgres Primary Active Connections > 85%', detail: 'rds-pg-primary-bom active connections reached 92%', fingerprint: 'fp_pg_conn_lock', traceId: 'dd-trace-9f8a7c412' },
        { source: 'Kubernetes Events', service: 'svc-api-edge', severity: 'P3', title: 'Staging Readiness Probe Flap (x1)', detail: 'Suppressed staging canary restart', fingerprint: 'fp_staging_flap_storm' }
      ];
      let dedupCount = 0;
      let supCount = 0;
      burst.forEach((b) => {
        const res = ingestAlert(b);
        if (res.action === 'DEDUPED') dedupCount++;
        if (res.action === 'SUPPRESSED') supCount++;
      });
      await persist();
      window.OpsGuard?.log('alerts:storm_simulated', `Simulated 4-alert cascade: ${dedupCount} deduped into active storm, ${supCount} auto-suppressed.`, 'info');
      ctx.toast(`🔥 Storm absorbed! ${dedupCount} deduped into existing cluster, ${supCount} auto-suppressed — zero new pages!`);
      renderUI(ctx);
    });

    q('alcExportBtn')?.addEventListener('click', () => {
      const payload = {
        schema: 'ops360-alert-correlator-v1',
        exportedAt: new Date().toISOString(),
        exportedBy: user.name,
        stats: computeStats(clusters),
        clusters: clusters.map((c) => ({ id: c.id, severity: c.severity, status: c.status, title: c.title, rawHits: c.rawHits, services: c.services, sources: c.sources })),
        rules
      };
      downloadFile(JSON.stringify(payload, null, 2), `ops360-aiops-alerts-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast('Exported AIOps correlated alert report (.json).');
    });

    const runAiSynthesis = async (targetClusters, label) => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const lines = targetClusters.map((c) =>
          `[${c.severity} | ${c.status} | ${c.rawHits} raw hits | ${c.services.join(',')}] ${c.title}\n  Root Suspect: ${c.rootAlert?.detail}\n  Sources: ${c.sources.join(', ')}`
        ).join('\n\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `${label}\nAct as a Principal AIOps SRE advising Team Lead Dayanidhi. Synthesize these correlated alert storms:\n\n${lines}\n\nProvide: (1) Single-Sentence Executive Root Cause, (2) Exact Containment Order (what to fix first to silence cascading alerts), and (3) On-Call Fatigue Reduction Recommendation.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    };

    q('alcAiBriefBtn')?.addEventListener('click', () => runAiSynthesis(clusters, 'Fleet-Wide Alert Storm Synthesis:'));
    q('alcCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Storm Synthesis.');
    });
    q('alcCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Clusters Tab
    activeContainer.querySelectorAll('[data-clu-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.clusterFilter = btn.dataset.cluFilter; renderUI(ctx); });
    });

    q('alcResetDemoBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo Alert Storms'))) return;
      alerts = buildSeedAlerts();
      rules = buildSeedRules();
      await persist();
      ctx.toast('Restored demo alert storms & AIOps rules.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-cluster]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleCluster;
        ui.expandedClusterId = ui.expandedClusterId === id ? '' : id;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-ack-cluster]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Acknowledge Alert Cluster'))) return;
        const c = clusters.find((x) => x.id === btn.dataset.ackCluster);
        if (!c) return;
        c.items.forEach((i) => { if (i.state === 'OPEN') i.state = 'ACKED'; });
        await persist();
        window.OpsGuard?.log('alerts:cluster_acked', `Acknowledged correlated storm ${c.id} (${c.rawHits} raw hits) by ${user.name}.`, 'info');
        ctx.toast(`Acknowledged storm cluster (${c.items.length} child alerts silenced).`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-resolve-cluster]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const c = clusters.find((x) => x.id === btn.dataset.resolveCluster);
        if (!c) return;
        c.items.forEach((i) => { i.state = 'RESOLVED'; });
        await persist();
        window.OpsGuard?.log('alerts:cluster_resolved', `Resolved correlated storm ${c.id} (${c.title}).`, 'info');
        ctx.toast(`Resolved cluster "${c.title}".`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-ai-cluster]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = clusters.find((x) => x.id === btn.dataset.aiCluster);
        if (c) runAiSynthesis([c], `Deep Root-Cause Synthesis for Cluster ${c.id}:`);
      });
    });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    activeContainer.querySelectorAll('[data-spawn-cluster-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const c = clusters.find((x) => x.id === btn.dataset.spawnClusterCase);
        if (!c) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Incident',
          subject: `[AIOPS STORM ${c.severity}] ${c.title} (${c.rawHits} correlated alerts)`,
          description: `Master Incident spawned from Part 20 Alert Noise Correlator.\nServices: ${c.services.join(', ')}\nSources: ${c.sources.join(', ')}\nRoot Suspect (${c.confidence}%): ${c.rootAlert?.detail}`,
          accountName: 'Global Platform Fleet',
          contactName: user.name,
          priority: c.severity || 'P1',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: user.name,
          cmdbCi: c.services[0] || 'svc-core-api',
          datadogTraceId: c.traceIds[0] || '',
          origin: 'AIOps Alert Correlator',
          tags: ['aiops-storm', 'master-incident', c.services[0] || 'platform']
        });
        c.items.forEach((i) => {
          i.linkedCaseId = created.id;
          i.linkedCaseNumber = created.caseNumber;
        });
        await persist();
        window.OpsGuard?.log('alerts:master_case_spawned', `Spawned Master Incident Case #${created.caseNumber} from storm ${c.id}.`, 'warn');
        ctx.toast(`Spawned Master Salesforce Incident #${created.caseNumber}!`);
        renderUI(ctx);
      });
    });

    // Ledger Tab
    q('alcLedgerSearch')?.addEventListener('input', (e) => {
      ui.ledgerSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#alcLedgerSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('alcLedgerStateSel')?.addEventListener('change', (e) => { ui.ledgerStateFilter = e.target.value; renderUI(ctx); });

    // Rules Tab
    q('alcToggleRuleFormBtn')?.addEventListener('click', () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Open AIOps Rule Builder'))) return;
      ui.showNewRule = !ui.showNewRule;
      renderUI(ctx);
    });
    q('alcSaveRuleBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Create AIOps Suppression Rule'))) return;
      const name = (q('alcRName')?.value || '').trim();
      const pattern = (q('alcRPat')?.value || '').trim();
      if (!name || !pattern) { ctx.toast('Rule Name and Regex Pattern are required.'); return; }
      try { new RegExp(pattern, 'i'); } catch (err) { ctx.toast(`Invalid Regex: ${err.message}`); return; }
      const newRule = {
        id: 'RULE-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        name,
        type: q('alcRType')?.value || 'Suppress',
        pattern,
        service: (q('alcRSvc')?.value || 'all').trim() || 'all',
        windowMin: Math.max(1, Number(q('alcRWin')?.value || 30)),
        enabled: true,
        hitMatches: 0
      };
      rules.unshift(newRule);
      await persist();
      window.OpsGuard?.log('alerts:rule_created', `Created AIOps ${newRule.type} rule ${newRule.id}: ${newRule.name}.`, 'info');
      ui.showNewRule = false;
      ctx.toast(`Saved AIOps rule "${name}" to OpsVault.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-rule]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Toggle AIOps Suppression Rule'))) return;
        const r = rules.find((x) => x.id === btn.dataset.toggleRule);
        if (!r) return;
        r.enabled = !r.enabled;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-rule]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Delete AIOps Suppression Rule'))) return;
        rules = rules.filter((x) => x.id !== btn.dataset.delRule);
        await persist();
        ctx.toast('Removed AIOps rule.');
        renderUI(ctx);
      });
    });

    // Webhook Simulator Tab
    activeContainer.querySelectorAll('[data-wh-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = WEBHOOK_SAMPLES[btn.dataset.whSample];
        if (!s) return;
        ui.webhookJson = s.json;
        renderUI(ctx);
      });
    });

    q('alcWhArea')?.addEventListener('input', (e) => { ui.webhookJson = e.target.value; });
    q('alcFireWhBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Ingest AIOps Webhook Alert'))) return;
      try {
        const parsed = JSON.parse(q('alcWhArea')?.value || '{}');
        if (!parsed.title) throw new Error('Payload must include a "title" field.');
        const res = ingestAlert(parsed);
        await persist();
        ui.tab = res.action === 'SUPPRESSED' ? 'ledger' : 'clusters';
        ctx.toast(`Webhook processed → ${res.action} (${res.alert.id}).`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Webhook JSON error: ${err.message}`, 3600);
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 20 MANIFEST ID)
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