/* ==========================================================================
   PART 13: OpsCommand 360 — Bug Repro Sandbox, HAR/JSON Inspector & Eng Bridge
   File: js/itil-repro-sandbox.js
   Exposes: window.OpsRepro (HAR Parser, JSON Diff & L3 Packet Generator)
   Registers: OpsModules.register('itil-repro-sandbox', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-repro-sandbox';
  const VAULT_NS = 'itil_repro_sandbox';

  /* ------------------------------------------------------------------------
     1. BUILT-IN INCIDENT HAR CAPTURES & PAYLOAD DIFF PRESETS
     ------------------------------------------------------------------------ */
  const HAR_SAMPLES = {
    webhook_504: {
      label: '🔥 Webhook 504 Storm (v4.12.3)',
      entries: [
        {
          id: 'e1',
          startedDateTime: '2026-12-08T15:40:02.114Z',
          time: 142,
          request: {
            method: 'GET',
            url: 'https://api.opscommand.io/v2/tenants/acme-fintech/health',
            headers: [
              { name: 'Authorization', value: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.acme_secret_token_9912' },
              { name: 'X-Datadog-Trace-Id', value: 'dd-trace-9f8a7c412' }
            ],
            postData: ''
          },
          response: {
            status: 200,
            statusText: 'OK',
            headers: [{ name: 'content-type', value: 'application/json' }, { name: 'x-envoy-upstream-service-time', value: '38' }],
            body: JSON.stringify({ status: 'ok', region: 'ap-south-1', build: 'v4.12.3' }, null, 2)
          }
        },
        {
          id: 'e2',
          startedDateTime: '2026-12-08T15:40:04.510Z',
          time: 30018,
          request: {
            method: 'POST',
            url: 'https://api.opscommand.io/v2/webhooks/dispatch',
            headers: [
              { name: 'Authorization', value: 'Bearer sk-live-9876543210abcdef1234567890' },
              { name: 'Content-Type', value: 'application/json' },
              { name: 'X-Datadog-Trace-Id', value: 'dd-trace-9f8a7c412' },
              { name: 'X-Tenant-Id', value: 'acme_fintech_prod' }
            ],
            postData: JSON.stringify({ event: 'payment.settled', invoiceId: 'INV-88412', amount: 12500, webhookTimeoutMs: 30000 }, null, 2)
          },
          response: {
            status: 504,
            statusText: 'Gateway Timeout',
            headers: [{ name: 'content-type', value: 'application/json' }, { name: 'x-envoy-upstream-service-time', value: '30004' }, { name: 'x-edge-pop', value: 'BOM-02' }],
            body: JSON.stringify({
              error: 'UPSTREAM_DEADLINE_EXCEEDED',
              message: 'svc-webhook-dispatcher timed out after 30000ms waiting for HikariCP connection pool slot (100/100 active)',
              traceId: 'dd-trace-9f8a7c412',
              contact: 'priya.nair@acmefintech.com'
            }, null, 2)
          }
        },
        {
          id: 'e3',
          startedDateTime: '2026-12-08T15:40:35.020Z',
          time: 4820,
          request: {
            method: 'POST',
            url: 'https://api.opscommand.io/v2/webhooks/retry',
            headers: [
              { name: 'Content-Type', value: 'application/json' },
              { name: 'X-Datadog-Trace-Id', value: 'dd-trace-9f8a7c412' }
            ],
            postData: JSON.stringify({ deliveryId: 'wh_del_44910', attempt: 2 }, null, 2)
          },
          response: {
            status: 503,
            statusText: 'Service Unavailable',
            headers: [{ name: 'retry-after', value: '60' }],
            body: JSON.stringify({ error: 'CIRCUIT_BREAKER_OPEN', service: 'svc-webhook-dispatcher', retryAfterSec: 60 }, null, 2)
          }
        }
      ]
    },
    saml_401: {
      label: '🔐 Okta SAML 401 Loop',
      entries: [
        {
          id: 's1',
          startedDateTime: '2026-12-08T14:12:11.004Z',
          time: 215,
          request: {
            method: 'POST',
            url: 'https://auth.opscommand.io/sso/saml/callback',
            headers: [
              { name: 'Content-Type', value: 'application/x-www-form-urlencoded' },
              { name: 'Cookie', value: 'sid=00D5g000008xYz!AQEAQ_SECRET_SESSION_COOKIE_VALUE' },
              { name: 'X-Datadog-Trace-Id', value: 'dd-trace-3a1c8e901' }
            ],
            postData: 'RelayState=%2Fworkspace&SAMLResponse=PHNhbWxwOlJlc3BvbnNlPk5hbWVJRD11bnNwZWNpZmllZDwvc2FtbHA6UmVzcG9uc2U%2B'
          },
          response: {
            status: 401,
            statusText: 'Unauthorized',
            headers: [{ name: 'content-type', value: 'application/json' }, { name: 'location', value: '/sso/login?err=nameid_mismatch' }],
            body: JSON.stringify({
              error: 'SAML_NAMEID_FORMAT_MISMATCH',
              expected: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
              received: 'urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified',
              scimProvisionedUser: 'rmehta@kinetixhealth.io',
              traceId: 'dd-trace-3a1c8e901'
            }, null, 2)
          }
        },
        {
          id: 's2',
          startedDateTime: '2026-12-08T14:12:11.490Z',
          time: 88,
          request: {
            method: 'GET',
            url: 'https://auth.opscommand.io/sso/login?err=nameid_mismatch',
            headers: [{ name: 'X-Datadog-Trace-Id', value: 'dd-trace-3a1c8e901' }],
            postData: ''
          },
          response: {
            status: 302,
            statusText: 'Found',
            headers: [{ name: 'location', value: 'https://kinetix.okta.com/app/opscommand/sso/saml' }],
            body: ''
          }
        }
      ]
    },
    rate_429: {
      label: '⚡ API 429 Rate-Limit Burst',
      entries: [
        {
          id: 'r1',
          startedDateTime: '2026-12-08T13:05:00.200Z',
          time: 42,
          request: {
            method: 'POST',
            url: 'https://api.opscommand.io/v2/orders/batch-sync',
            headers: [
              { name: 'X-API-Key', value: 'DD_API_KEY=9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d' },
              { name: 'Content-Type', value: 'application/json' }
            ],
            postData: JSON.stringify({ batchSize: 500, mode: 'upsert' }, null, 2)
          },
          response: {
            status: 429,
            statusText: 'Too Many Requests',
            headers: [
              { name: 'x-ratelimit-limit', value: '120' },
              { name: 'x-ratelimit-remaining', value: '0' },
              { name: 'retry-after', value: '45' }
            ],
            body: JSON.stringify({ error: 'RATE_LIMIT_EXCEEDED', tier: 'Premier Plus', limitRpm: 120, observedRpm: 488 }, null, 2)
          }
        }
      ]
    }
  };

  const DIFF_PRESETS = {
    webhook_schema: {
      label: 'Webhook Deploy v4.12.2 → v4.12.3',
      leftLabel: 'Working Payload (v4.12.2)',
      rightLabel: 'Failing Payload (v4.12.3)',
      left: JSON.stringify({
        service: 'svc-webhook-dispatcher',
        version: 'v4.12.2',
        hikariPool: { maxPoolSize: 250, connectionTimeoutMs: 5000, leakDetectionMs: 10000 },
        webhook: { retryBackoffSec: [5, 15, 60], timeoutMs: 15000, idempotencyHeader: 'X-Idempotency-Key' },
        region: 'ap-south-1'
      }, null, 2),
      right: JSON.stringify({
        service: 'svc-webhook-dispatcher',
        version: 'v4.12.3',
        hikariPool: { maxPoolSize: 100, connectionTimeoutMs: 30000 },
        webhook: { retryBackoffSec: [1, 2, 4], timeoutMs: 30000, batchConcurrency: 64 },
        region: 'ap-south-1',
        circuitBreaker: 'OPEN'
      }, null, 2)
    },
    saml_assertion: {
      label: 'Okta SAML Existing vs. SCIM User',
      leftLabel: 'Working SAML Assertion',
      rightLabel: 'Failing SCIM Assertion',
      left: JSON.stringify({
        issuer: 'http://www.okta.com/exk98a1b2c',
        nameIdFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress',
        nameId: 'admin@kinetixhealth.io',
        attributes: { role: 'specialist', scimSynced: true, mfaVerified: true },
        clockSkewSec: 2
      }, null, 2),
      right: JSON.stringify({
        issuer: 'http://www.okta.com/exk98a1b2c',
        nameIdFormat: 'urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified',
        nameId: '00u78x912kinetix',
        attributes: { role: 'specialist', scimSynced: 'true', mfaVerified: true },
        clockSkewSec: 2
      }, null, 2)
    }
  };

  const API_PRESETS = [
    { label: '🐶 Live Datadog Status API', method: 'GET', url: 'https://status.datadoghq.com/api/v2/status.json', headers: '{"Accept":"application/json"}', body: '', sim: false },
    { label: '🐙 Live GitHub Zen API', method: 'GET', url: 'https://api.github.com/zen', headers: '{"Accept":"text/plain"}', body: '', sim: false },
    { label: '🧪 Live HTTPBin Echo (POST)', method: 'POST', url: 'https://httpbin.org/post', headers: '{"Content-Type":"application/json","X-OpsCommand-Test":"true"}', body: '{"caseNumber":"00491822","service":"svc-webhook-dispatcher","test":"repro-check"}', sim: false },
    { label: '🔥 Simulate Webhook 504 (Offline)', method: 'POST', url: 'https://api.opscommand.io/v2/webhooks/dispatch', headers: '{"Content-Type":"application/json","X-Datadog-Trace-Id":"dd-trace-9f8a7c412"}', body: '{"event":"payment.settled","invoiceId":"INV-88412"}', sim: true }
  ];

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let savedRepros = [];

  const ui = {
    tab: 'har', // 'har' | 'replay' | 'diff' | 'bridge'
    boundCaseId: localStorage.getItem('ops360_active_case_id') || '',

    // HAR Tab
    harEntries: HAR_SAMPLES.webhook_504.entries.slice(),
    harSourceName: HAR_SAMPLES.webhook_504.label,
    harSelectedId: 'e2',
    harFilter: '',
    harOnlyErrors: false,
    harScrubbed: false,

    // Replayer Tab
    reqMethod: 'GET',
    reqUrl: 'https://status.datadoghq.com/api/v2/status.json',
    reqHeaders: '{\n  "Accept": "application/json"\n}',
    reqBody: '',
    reqSimulate: false,
    reqBusy: false,
    reqResult: null, // { status, statusText, latencyMs, headers, body, simulated, ts }

    // Diff Tab
    diffLeftLabel: DIFF_PRESETS.webhook_schema.leftLabel,
    diffRightLabel: DIFF_PRESETS.webhook_schema.rightLabel,
    diffLeft: DIFF_PRESETS.webhook_schema.left,
    diffRight: DIFF_PRESETS.webhook_schema.right,
    diffOnlyChanges: true,

    // Bridge Tab
    bridgeFormat: 'jira', // 'jira' | 'github'
    bridgeEnv: 'Production • AP-South-1 / EU-West-1 (Build v4.12.3)',
    bridgeSteps: '1. Configure enterprise webhook endpoint on tenant cluster\n2. Send POST /v2/webhooks/dispatch with valid payload\n3. Observe Envoy returning HTTP 504 after 30,000ms (HikariCP pool 100/100)',
    bridgeExpected: 'HTTP 200 OK delivered in < 250ms p95 latency.',
    bridgeActual: 'HTTP 504 Gateway Timeout (UPSTREAM_DEADLINE_EXCEEDED) followed by 503 Circuit Breaker Open.',
    bridgeJiraKey: '',

    // Shared AI Drawer
    aiBusy: false,
    aiTitle: '',
    aiText: '',
    aiMeta: ''
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (rpr- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('rpr-styles')) return;
    const style = document.createElement('style');
    style.id = 'rpr-styles';
    style.textContent = `
      .rpr-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .rpr-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .rpr-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .rpr-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .rpr-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .rpr-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .rpr-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .rpr-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .rpr-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .rpr-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .rpr-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .rpr-context-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
        padding: 12px 18px; border-radius: var(--radius-md); background: rgba(14, 165, 233, 0.10);
        border: 1px solid rgba(14, 165, 233, 0.30); backdrop-filter: blur(14px);
      }

      .rpr-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .rpr-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .rpr-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .rpr-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .rpr-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .rpr-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .rpr-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }

      .rpr-split { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 18px; align-items: start; }
      .rpr-split-eq { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      .rpr-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .rpr-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .rpr-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .rpr-table tbody tr { cursor: pointer; }
      .rpr-table tbody tr:hover td { background: var(--bg-hover); }
      .rpr-table tbody tr.sel-row td { background: rgba(14, 165, 233, 0.14); }

      .rpr-lat-track { width: 82px; height: 6px; border-radius: 999px; background: var(--bg-elevated); overflow: hidden; margin-top: 3px; }
      .rpr-lat-fill { height: 100%; border-radius: 999px; }

      .rpr-input, .rpr-select, .rpr-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .rpr-textarea { min-height: 155px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .rpr-input:focus, .rpr-select:focus, .rpr-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .rpr-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 290px; overflow-y: auto;
      }

      .rpr-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .rpr-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .rpr-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .rpr-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .rpr-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .rpr-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .rpr-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .rpr-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .rpr-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .rpr-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .rpr-diff-row {
        display: grid; grid-template-columns: 1.1fr 0.7fr 1fr 1fr; gap: 10px; align-items: center;
        padding: 9px 12px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono); font-size: 12px;
      }
      .rpr-diff-row.d-changed { border-left: 4px solid var(--status-warn); }
      .rpr-diff-row.d-removed { border-left: 4px solid var(--status-crit); }
      .rpr-diff-row.d-added { border-left: 4px solid var(--status-ok); }
      .rpr-diff-row.d-type { border-left: 4px solid var(--accent-primary); }

      .rpr-check-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 9px; }
      .rpr-check-pill {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 9px 12px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12px; font-weight: 600;
      }

      @media (max-width: 900px) {
        .rpr-wrap { gap: 14px; }
        .rpr-header { padding: 16px; }
        .rpr-header h2 { font-size: 17px; }
        .rpr-toolbar { width: 100%; }
        .rpr-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .rpr-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .rpr-stat { padding: 13px 14px; }
        .rpr-stat-val { font-size: 20px; }
        .rpr-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .rpr-tabs::-webkit-scrollbar { display: none; }
        .rpr-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .rpr-split, .rpr-split-eq { grid-template-columns: 1fr; }
        .rpr-diff-row { grid-template-columns: 1fr; gap: 4px; }
        .rpr-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. CORE ENGINES: HAR PARSER, SECRET SCRUBBER, cURL BUILDER & JSON DIFF
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function scrubText(str) {
    const raw = String(str ?? '');
    if (window.OpsGuard?.scrub) return window.OpsGuard.scrub(raw).cleaned;
    return raw
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED_TOKEN]')
      .replace(/(sk-[A-Za-z0-9_-]{12,})/g, '[REDACTED_API_KEY]')
      .replace(/(sid=|session=|cookie=)[^;\s]+/gi, '$1[REDACTED_COOKIE]');
  }

  function parseHarJson(rawText, fileName = 'Uploaded HAR') {
    const parsed = JSON.parse(rawText);
    const rawEntries = parsed?.log?.entries || parsed?.entries;
    if (!Array.isArray(rawEntries) || !rawEntries.length) {
      throw new Error('No log.entries array found inside HAR file.');
    }
    return {
      sourceName: fileName,
      entries: rawEntries.slice(0, 120).map((e, idx) => ({
        id: `har_${idx + 1}`,
        startedDateTime: e.startedDateTime || new Date().toISOString(),
        time: Math.max(0, Math.round(Number.isFinite(Number(e.time)) ? Number(e.time) : 0)),
        request: {
          method: e.request?.method || 'GET',
          url: e.request?.url || '',
          headers: Array.isArray(e.request?.headers) ? e.request.headers : [],
          postData: e.request?.postData?.text || ''
        },
        response: {
          status: Number(e.response?.status || 0),
          statusText: e.response?.statusText || '',
          headers: Array.isArray(e.response?.headers) ? e.response.headers : [],
          body: e.response?.content?.text || ''
        }
      }))
    };
  }

  function scrubHarEntries(entries) {
    const sensitiveHeaderRe = /^(authorization|cookie|set-cookie|x-api-key|x-auth-token|proxy-authorization|dd-api-key)$/i;
    let count = 0;
    const cleaned = entries.map((e) => {
      const scrubHeaders = (arr) => (arr || []).map((h) => {
        if (sensitiveHeaderRe.test(h.name || '')) {
          count++;
          return { name: h.name, value: '[REDACTED_HEADER_SECRET]' };
        }
        const sv = scrubText(h.value);
        if (sv !== h.value) count++;
        return { name: h.name, value: sv };
      });
      const pd = scrubText(e.request.postData);
      const bd = scrubText(e.response.body);
      if (pd !== e.request.postData) count++;
      if (bd !== e.response.body) count++;
      return {
        ...e,
        request: { ...e.request, headers: scrubHeaders(e.request.headers), postData: pd },
        response: { ...e.response, headers: scrubHeaders(e.response.headers), body: bd }
      };
    });
    return { cleaned, count };
  }

  function buildSanitizedCurl(entry) {
    if (!entry) return '';
    const sensitiveRe = /^(authorization|cookie|x-api-key|x-auth-token|dd-api-key)$/i;
    const parts = [`curl -i -X ${entry.request.method} '${entry.request.url}'`];
    (entry.request.headers || []).forEach((h) => {
      if (!h.name || /^(:|host|content-length|user-agent)/i.test(h.name)) return;
      const val = sensitiveRe.test(h.name) ? '[REDACTED]' : scrubText(h.value);
      parts.push(`  -H '${h.name}: ${val}'`);
    });
    if (entry.request.postData && entry.request.method !== 'GET') {
      const safeBody = scrubText(entry.request.postData).replace(/'/g, "'\\''");
      parts.push(`  --data-raw '${safeBody}'`);
    }
    return parts.join(' \\\n');
  }

  function computeJsonDiff(leftStr, rightStr) {
    let a, b;
    try { a = JSON.parse(leftStr); } catch (err) { return { error: `Left JSON Error: ${err.message}`, rows: [] }; }
    try { b = JSON.parse(rightStr); } catch (err) { return { error: `Right JSON Error: ${err.message}`, rows: [] }; }

    const rows = [];
    const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);

    function walk(va, vb, path) {
      const ta = typeOf(va);
      const tb = typeOf(vb);
      if (ta !== tb) {
        rows.push({ path: path || '(root)', kind: 'type', left: JSON.stringify(va), right: JSON.stringify(vb) });
        return;
      }
      if (ta === 'object') {
        const keys = new Set([...Object.keys(va), ...Object.keys(vb)]);
        keys.forEach((k) => {
          const nextPath = path ? `${path}.${k}` : k;
          if (!(k in va)) rows.push({ path: nextPath, kind: 'added', left: '—', right: JSON.stringify(vb[k]) });
          else if (!(k in vb)) rows.push({ path: nextPath, kind: 'removed', left: JSON.stringify(va[k]), right: '—' });
          else walk(va[k], vb[k], nextPath);
        });
      } else if (ta === 'array') {
        const same = JSON.stringify(va) === JSON.stringify(vb);
        rows.push({ path: path || '(root)', kind: same ? 'same' : 'changed', left: JSON.stringify(va), right: JSON.stringify(vb) });
      } else {
        const same = va === vb;
        rows.push({ path: path || '(root)', kind: same ? 'same' : 'changed', left: JSON.stringify(va), right: JSON.stringify(vb) });
      }
    }

    walk(a, b, '');
    return { error: '', rows };
  }

  function buildBridgePacket(boundCase, selectedHar, diffRes) {
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi' };
    const caseNum = boundCase?.caseNumber || 'UNLINKED';
    const account = boundCase?.accountName || 'Enterprise Account';
    const trace = boundCase?.datadogTraceId || selectedHar?.request?.headers?.find((h) => /trace/i.test(h.name))?.value || 'Pending Capture';
    const ci = boundCase?.cmdbCi || 'svc-core-api';
    const curl = selectedHar ? buildSanitizedCurl(selectedHar) : '# Attach or run a HAR/API capture';
    const diffSummary = (diffRes?.rows || [])
      .filter((r) => r.kind !== 'same')
      .slice(0, 8)
      .map((r) => `- \`${r.path}\` (${r.kind.toUpperCase()}): \`${r.left}\` → \`${r.right}\``)
      .join('\n') || '- No schema/config delta attached.';

    const failLine = selectedHar
      ? `${selectedHar.request.method} ${selectedHar.request.url} → HTTP ${selectedHar.response.status} (${selectedHar.time}ms)`
      : 'See reproduction steps below';

    if (ui.bridgeFormat === 'github') {
      return [
        `## 🐞 [L3 Bug] Case #${caseNum} — ${boundCase?.subject || 'Production Regression'}`,
        ``,
        `| Field | Value |`,
        `|---|---|`,
        `| **Salesforce Case** | #${caseNum} (${boundCase?.priority || 'P1'}) |`,
        `| **Customer Account** | ${account} |`,
        `| **Environment** | ${ui.bridgeEnv} |`,
        `| **CMDB Service CI** | \`${ci}\` |`,
        `| **Datadog Trace ID** | \`${trace}\` |`,
        `| **Escalated By** | ${user.name} |`,
        ``,
        `### Reproduction Steps`,
        scrubText(ui.bridgeSteps),
        ``,
        `### Expected vs. Actual`,
        `- **Expected:** ${scrubText(ui.bridgeExpected)}`,
        `- **Actual:** ${scrubText(ui.bridgeActual)}`,
        `- **Observed Network Failure:** \`${failLine}\``,
        ``,
        `### Sanitized cURL Reproducer`,
        '```bash',
        curl,
        '```',
        ``,
        `### Payload / Config Diff`,
        diffSummary
      ].join('\n');
    }

    return [
      `h2. [L3 Escalation] Salesforce Case #${caseNum} — ${boundCase?.subject || 'Production Issue'}`,
      ``,
      `*Priority:* ${boundCase?.priority || 'P1'} | *Account:* ${account} | *Service CI:* {{${ci}}}`,
      `*Environment:* ${ui.bridgeEnv}`,
      `*Datadog Trace:* {{${trace}}} | *Reported By:* ${user.name}`,
      ``,
      `h3. 1. Verified Reproduction Steps`,
      scrubText(ui.bridgeSteps),
      ``,
      `h3. 2. Expected vs. Actual Behavior`,
      `* *Expected:* ${scrubText(ui.bridgeExpected)}`,
      `* *Actual:* ${scrubText(ui.bridgeActual)}`,
      `* *Captured Failure:* {{${failLine}}}`,
      ``,
      `h3. 3. PII-Sanitized cURL Reproducer`,
      `{code:bash}`,
      curl,
      `{code}`,
      ``,
      `h3. 4. Detected Payload / Schema Delta`,
      diffSummary
    ].join('\n');
  }

  function evaluateReadiness(boundCase, selectedHar, diffRes, packetText) {
    const piiLeft = window.OpsGuard ? window.OpsGuard.scrub(packetText).totalRedactions : 0;
    const checks = [
      { label: 'Bound Salesforce Case', ok: Boolean(boundCase) },
      { label: 'Failing HAR / HTTP Trace', ok: Boolean(selectedHar) },
      { label: 'Datadog Trace ID Attached', ok: Boolean(boundCase?.datadogTraceId || /dd-trace-/i.test(packetText)) },
      { label: 'Repro Steps & Expected/Actual', ok: ui.bridgeSteps.trim().length > 20 && ui.bridgeActual.trim().length > 10 },
      { label: 'Payload / Config Diff Verified', ok: (diffRes?.rows || []).some((r) => r.kind !== 'same') },
      { label: 'Zero PII / Secret Leaks', ok: piiLeft === 0 }
    ];
    const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    return { checks, score, piiLeft };
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE, DOWNLOADS & GLOBAL API: window.OpsRepro
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('saved_repros_v1');
        if (Array.isArray(saved)) savedRepros = saved;
      } catch {}
    }
  }

  async function persistRepros() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('saved_repros_v1', savedRepros.slice(0, 30), { pinned: true });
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

  const OpsRepro = {
    parseHar: parseHarJson,
    scrubHar: scrubHarEntries,
    toCurl: buildSanitizedCurl,
    diffJson: computeJsonDiff,
    listSaved: () => savedRepros.slice()
  };
  window.OpsRepro = OpsRepro;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  function statusBadgeCls(code) {
    if (code >= 500 || code === 0) return 'rpr-b-crit';
    if (code >= 400) return 'rpr-b-warn';
    if (code >= 300) return 'rpr-b-info';
    return 'rpr-b-ok';
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureTicketsEngine()]);
    if (window.OpsTickets) await window.OpsTickets.ready();

    const allCases = window.OpsTickets?.list?.() || [];
    let boundCase = ui.boundCaseId ? window.OpsTickets?.getById?.(ui.boundCaseId) : null;
    if (!boundCase && allCases.length) {
      boundCase = allCases[0];
      ui.boundCaseId = boundCase.id;
    }

    const errorCount = ui.harEntries.filter((e) => e.response.status >= 400 || e.response.status === 0).length;
    const maxLat = Math.max(1, ...ui.harEntries.map((e) => e.time || 0));
    const selectedHar = ui.harEntries.find((e) => e.id === ui.harSelectedId) || ui.harEntries[0] || null;
    const diffRes = computeJsonDiff(ui.diffLeft, ui.diffRight);
    const diffChanges = (diffRes.rows || []).filter((r) => r.kind !== 'same').length;
    const packetText = buildBridgePacket(boundCase, selectedHar, diffRes);
    const readiness = evaluateReadiness(boundCase, selectedHar, diffRes, packetText);

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="rpr-wrap">
        <!-- HEADER -->
        <section class="rpr-header">
          <div>
            <h2>
              🐞 Bug Repro Sandbox, HAR/JSON Inspector &amp; Engineering Bridge
              <span class="rpr-badge ${readiness.score >= 80 ? 'rpr-b-ok' : 'rpr-b-warn'}">
                L3 READINESS: ${readiness.score}%
              </span>
            </h2>
            <p>Inspect sanitized HAR waterfalls, replay live HTTP APIs, diff breaking JSON payloads, and ship zero-bounce Jira/GitHub escalation packets.</p>
          </div>
          <div class="rpr-toolbar">
            <button type="button" class="btn-secondary" id="rprExportBundleBtn">⬇ Export Repro Bundle (.json)</button>
            <button type="button" class="btn-primary" id="rprAiDiagnoseBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Diagnosing...' : '🤖 AI Root-Cause Brief'}
            </button>
          </div>
        </section>

        <!-- BOUND SALESFORCE CASE CONTEXT BAR -->
        <section class="rpr-context-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong style="font-size:13px;">🔗 Bound Salesforce Case:</strong>
            <select id="rprCaseSel" class="rpr-select" style="width:auto;min-width:270px;padding:7px 11px;">
              ${allCases.length ? allCases.map((c) => `
                <option value="${escapeHtml(c.id)}" ${boundCase && c.id === boundCase.id ? 'selected' : ''}>
                  #${escapeHtml(c.caseNumber)} [${c.priority}] ${escapeHtml(c.accountName)} — ${escapeHtml(c.subject.slice(0, 38))}
                </option>
              `).join('') : '<option value="">Standalone Sandbox Session</option>'}
            </select>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${boundCase?.cmdbCi ? `<span class="rpr-badge rpr-b-muted">🗺️ ${escapeHtml(boundCase.cmdbCi)}</span>` : ''}
            ${boundCase?.datadogTraceId ? `<span class="rpr-badge rpr-b-ai">🐶 ${escapeHtml(boundCase.datadogTraceId)}</span>` : ''}
            ${boundCase?.jiraKey ? `<span class="rpr-badge rpr-b-info">🔷 ${escapeHtml(boundCase.jiraKey)}</span>` : ''}
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="rpr-stats">
          <div class="rpr-stat">
            <div class="rpr-stat-lbl">HAR Network Entries</div>
            <div class="rpr-stat-val">${ui.harEntries.length}</div>
            <div class="rpr-stat-sub" style="color:${errorCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${errorCount} failing (4xx/5xx) • Peak ${maxLat}ms</div>
          </div>
          <div class="rpr-stat">
            <div class="rpr-stat-lbl">Payload Schema Deltas</div>
            <div class="rpr-stat-val" style="color:${diffChanges ? 'var(--status-warn)' : 'var(--status-ok)'};">${diffChanges}</div>
            <div class="rpr-stat-sub">Expected vs. Actual key diffs</div>
          </div>
          <div class="rpr-stat">
            <div class="rpr-stat-lbl">Last API Replay</div>
            <div class="rpr-stat-val" style="font-size:21px;margin-top:8px;">
              ${ui.reqResult ? `HTTP ${ui.reqResult.status} (${ui.reqResult.latencyMs}ms)` : 'Ready'}
            </div>
            <div class="rpr-stat-sub">${ui.reqResult ? (ui.reqResult.simulated ? 'Offline Simulated Mode' : 'Live Browser Fetch') : 'Test endpoints in Tab 2'}</div>
          </div>
          <div class="rpr-stat">
            <div class="rpr-stat-lbl">Zero-Bounce L3 Score</div>
            <div class="rpr-stat-val" style="color:${readiness.score >= 80 ? 'var(--status-ok)' : 'var(--status-warn)'};">${readiness.score}%</div>
            <div class="rpr-stat-sub">${readiness.piiLeft === 0 ? '✓ PII-free packet verified' : `⚠️ ${readiness.piiLeft} secret(s) detected`}</div>
          </div>
        </section>

        <!-- SHARED AI OUTPUT PANEL -->
        ${ui.aiText ? `
          <section class="rpr-card">
            <div class="rpr-card-head">
              <span>🤖 ${escapeHtml(ui.aiTitle)} <span class="rpr-badge rpr-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiMeta)}</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="rpr-mini-btn" id="rprCopyAiBtn">📋 Copy</button>
                <button type="button" class="rpr-mini-btn" id="rprCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="rpr-card-body">
              <div class="rpr-code-box" style="max-height:340px;">${escapeHtml(ui.aiText)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="rpr-tabs">
          <button type="button" class="rpr-tab ${ui.tab === 'har' ? 'active' : ''}" data-rpr-tab="har">🕸️ HAR Waterfall (${ui.harEntries.length})</button>
          <button type="button" class="rpr-tab ${ui.tab === 'replay' ? 'active' : ''}" data-rpr-tab="replay">⚡ Live API Replayer</button>
          <button type="button" class="rpr-tab ${ui.tab === 'diff' ? 'active' : ''}" data-rpr-tab="diff">🧬 JSON / Payload Diff (${diffChanges})</button>
          <button type="button" class="rpr-tab ${ui.tab === 'bridge' ? 'active' : ''}" data-rpr-tab="bridge">🚀 L3 Jira / GitHub Bridge (${readiness.score}%)</button>
        </div>

        ${ui.tab === 'har' ? renderHarTab(selectedHar, maxLat) : ''}
        ${ui.tab === 'replay' ? renderReplayTab() : ''}
        ${ui.tab === 'diff' ? renderDiffTab(diffRes) : ''}
        ${ui.tab === 'bridge' ? renderBridgeTab(boundCase, packetText, readiness, isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, boundCase, selectedHar, diffRes, packetText, isReadOnly, user);
  }

  function renderHarTab(selectedHar, maxLat) {
    const q = ui.harFilter.trim().toLowerCase();
    const list = ui.harEntries.filter((e) => {
      if (ui.harOnlyErrors && e.response.status < 400 && e.response.status !== 0) return false;
      if (!q) return true;
      return e.request.url.toLowerCase().includes(q) || String(e.response.status).includes(q) || e.request.method.toLowerCase().includes(q);
    });

    return `
      <section class="rpr-card">
        <div class="rpr-card-head">
          <span>🕸️ HAR Capture Loader &amp; Secret Sanitizer — <span style="color:var(--accent-secondary);">${escapeHtml(ui.harSourceName)}</span></span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(HAR_SAMPLES).map(([k, s]) => `<button type="button" class="rpr-mini-btn" data-har-sample="${k}">${escapeHtml(s.label)}</button>`).join('')}
            <button type="button" class="rpr-mini-btn" id="rprUploadHarBtn">⬆ Upload .har</button>
            <input type="file" id="rprHarFileInp" accept=".har,.json,application/json" hidden />
            <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="rprScrubHarBtn">
              ${ui.harScrubbed ? '✓ HAR Scrubbed' : '🛡️ Scrub All Secrets'}
            </button>
          </div>
        </div>
        <div class="rpr-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <input type="search" id="rprHarSearch" class="rpr-input" style="flex:1;min-width:200px;" value="${escapeHtml(ui.harFilter)}" placeholder="Filter URL, HTTP status (504, 401, 429), or method..." />
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="rprHarErrChk" ${ui.harOnlyErrors ? 'checked' : ''} />
              <span>Failing Requests Only (4xx / 5xx)</span>
            </label>
          </div>

          <div class="rpr-split">
            <!-- LEFT: WATERFALL TABLE -->
            <div style="overflow-x:auto;max-height:460px;border:1px solid var(--border-subtle);border-radius:12px;">
              <table class="rpr-table">
                <thead><tr><th>Status</th><th>Method &amp; Endpoint</th><th>Latency</th></tr></thead>
                <tbody>
                  ${list.map((e) => {
                    const latPct = Math.max(6, Math.round(((e.time || 1) / maxLat) * 100));
                    const latCol = e.time > 3000 ? 'var(--status-crit)' : e.time > 500 ? 'var(--status-warn)' : 'var(--status-ok)';
                    const shortUrl = e.request.url.replace(/^https?:\/\/[^/]+/, '');
                    return `
                      <tr class="${selectedHar && e.id === selectedHar.id ? 'sel-row' : ''}" data-pick-har="${escapeHtml(e.id)}">
                        <td><span class="rpr-badge ${statusBadgeCls(e.response.status)}">${e.response.status}</span></td>
                        <td style="max-width:280px;word-break:break-all;">
                          <strong>${escapeHtml(e.request.method)}</strong> <code style="font-size:11px;">${escapeHtml(shortUrl || e.request.url)}</code>
                        </td>
                        <td style="white-space:nowrap;">
                          <span style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;">${e.time}ms</span>
                          <div class="rpr-lat-track"><div class="rpr-lat-fill" style="width:${latPct}%;background:${latCol};"></div></div>
                        </td>
                      </tr>
                    `;
                  }).join('') || `<tr><td colspan="3" style="text-align:center;padding:22px;color:var(--text-muted);">No HAR entries match filter.</td></tr>`}
                </tbody>
              </table>
            </div>

            <!-- RIGHT: SELECTED ENTRY INSPECTOR -->
            <div style="display:flex;flex-direction:column;gap:11px;">
              ${selectedHar ? `
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="rpr-badge ${statusBadgeCls(selectedHar.response.status)}">HTTP ${selectedHar.response.status} ${escapeHtml(selectedHar.response.statusText)}</span>
                    <span class="rpr-badge rpr-b-muted">${selectedHar.time}ms</span>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="rpr-mini-btn" id="rprCopyCurlBtn">📋 Copy Safe cURL</button>
                    <button type="button" class="rpr-mini-btn" id="rprSendReplayBtn">⚡ Replay Request</button>
                  </div>
                </div>
                <div style="font-family:var(--font-mono);font-size:12px;word-break:break-all;padding:9px 11px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <strong>${escapeHtml(selectedHar.request.method)}</strong> ${escapeHtml(selectedHar.request.url)}
                </div>
                <div>
                  <strong style="font-size:12px;display:block;margin-bottom:5px;">Request Headers (${selectedHar.request.headers.length})</strong>
                  <div class="rpr-code-box" style="max-height:115px;">${escapeHtml(selectedHar.request.headers.map((h) => `${h.name}: ${h.value}`).join('\n') || 'None')}</div>
                </div>
                ${selectedHar.request.postData ? `
                  <div>
                    <strong style="font-size:12px;display:block;margin-bottom:5px;">Request Body</strong>
                    <div class="rpr-code-box" style="max-height:115px;">${escapeHtml(selectedHar.request.postData)}</div>
                  </div>
                ` : ''}
                <div>
                  <strong style="font-size:12px;display:block;margin-bottom:5px;">Response Body</strong>
                  <div class="rpr-code-box" style="max-height:150px;">${escapeHtml(selectedHar.response.body || '(Empty response body)')}</div>
                </div>
              ` : `<div style="padding:26px;text-align:center;color:var(--text-muted);">Select any network request from the waterfall to inspect headers and payload.</div>`}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderReplayTab() {
    const r = ui.reqResult;
    return `
      <section class="rpr-card">
        <div class="rpr-card-head">
          <span>⚡ In-Browser HTTP / Webhook Replayer</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${API_PRESETS.map((p, i) => `<button type="button" class="rpr-mini-btn" data-api-preset="${i}">${escapeHtml(p.label)}</button>`).join('')}
          </div>
        </div>
        <div class="rpr-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:9px;align-items:center;">
            <select id="rprMethodSel" class="rpr-select" style="width:115px;">
              ${['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => `<option value="${m}" ${ui.reqMethod === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
            <input type="url" id="rprUrlInp" class="rpr-input" style="flex:1;min-width:220px;font-family:var(--font-mono);" value="${escapeHtml(ui.reqUrl)}" placeholder="https://api.example.com/v2/endpoint" />
            <button type="button" class="btn-primary" id="rprSendReqBtn" ${ui.reqBusy ? 'disabled' : ''}>
              ${ui.reqBusy ? '⏳ Sending...' : '▶ Send Request'}
            </button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between;">
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="rprSimChk" ${ui.reqSimulate ? 'checked' : ''} />
              <span>Offline Sandbox Simulation Mode (use when private internal APIs block browser CORS)</span>
            </label>
            <button type="button" class="rpr-mini-btn" id="rprReplayCurlBtn">📋 Copy Sanitized cURL</button>
          </div>

          <div class="rpr-split-eq">
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Request Headers (JSON Object)</label>
                <textarea id="rprHeadersArea" class="rpr-textarea" style="min-height:110px;">${escapeHtml(ui.reqHeaders)}</textarea>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Request JSON Body (POST / PUT / PATCH)</label>
                <textarea id="rprBodyArea" class="rpr-textarea" style="min-height:130px;" placeholder='{"key":"value"}'>${escapeHtml(ui.reqBody)}</textarea>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <strong style="font-size:13px;">Live Response Inspector</strong>
                ${r ? `
                  <div style="display:flex;gap:6px;">
                    <span class="rpr-badge ${statusBadgeCls(r.status)}">HTTP ${r.status} ${escapeHtml(r.statusText)}</span>
                    <span class="rpr-badge rpr-b-info">${r.latencyMs}ms</span>
                    ${r.simulated ? '<span class="rpr-badge rpr-b-warn">SIMULATED</span>' : '<span class="rpr-badge rpr-b-ok">LIVE FETCH</span>'}
                  </div>
                ` : '<span class="rpr-badge rpr-b-muted">Awaiting Send</span>'}
              </div>
              <div class="rpr-code-box" style="min-height:245px;max-height:330px;">${r ? escapeHtml(r.body) : 'Click "▶ Send Request" to execute a live public API call (Datadog Status, GitHub, HTTPBin) or test an offline webhook simulation.'}</div>
              ${r ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="rpr-mini-btn" id="rprAddToHarBtn">+ Append Response to HAR Waterfall</button>
                  <button type="button" class="rpr-mini-btn" id="rprCopyRespBtn">📋 Copy Response</button>
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderDiffTab(diffRes) {
    const visibleRows = (diffRes.rows || []).filter((r) => ui.diffOnlyChanges ? r.kind !== 'same' : true);
    return `
      <section class="rpr-card">
        <div class="rpr-card-head">
          <span>🧬 JSON / API Payload Diff &amp; Breaking-Change Detector</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(DIFF_PRESETS).map(([k, p]) => `<button type="button" class="rpr-mini-btn" data-diff-preset="${k}">${escapeHtml(p.label)}</button>`).join('')}
            <button type="button" class="rpr-mini-btn" id="rprFormatJsonBtn">✨ Pretty Format</button>
            <button type="button" class="rpr-mini-btn" id="rprScrubDiffBtn">🛡️ Scrub PII</button>
          </div>
        </div>
        <div class="rpr-card-body">
          <div class="rpr-split-eq">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--status-ok);margin-bottom:5px;">1. ${escapeHtml(ui.diffLeftLabel)}</label>
              <textarea id="rprDiffLeftArea" class="rpr-textarea" style="min-height:195px;">${escapeHtml(ui.diffLeft)}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--status-crit);margin-bottom:5px;">2. ${escapeHtml(ui.diffRightLabel)}</label>
              <textarea id="rprDiffRightArea" class="rpr-textarea" style="min-height:195px;">${escapeHtml(ui.diffRight)}</textarea>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="rprOnlyDiffChk" ${ui.diffOnlyChanges ? 'checked' : ''} />
              <span>Show Changed / Breaking Keys Only</span>
            </label>
            <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12.5px;" id="rprRunDiffBtn">↻ Compare Payloads</button>
          </div>

          ${diffRes.error ? `
            <div style="padding:11px 14px;border-radius:10px;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.36);color:var(--status-crit);font-size:12.5px;">
              ⚠️ ${escapeHtml(diffRes.error)}
            </div>
          ` : `
            <div style="display:flex;flex-direction:column;gap:7px;">
              ${visibleRows.map((r) => {
                const badgeCls = r.kind === 'added' ? 'rpr-b-ok' : r.kind === 'removed' ? 'rpr-b-crit' : r.kind === 'type' ? 'rpr-b-ai' : r.kind === 'changed' ? 'rpr-b-warn' : 'rpr-b-muted';
                return `
                  <div class="rpr-diff-row d-${r.kind}">
                    <strong style="word-break:break-all;">${escapeHtml(r.path)}</strong>
                    <div><span class="rpr-badge ${badgeCls}">${r.kind.toUpperCase()}</span></div>
                    <div style="color:var(--text-secondary);word-break:break-all;">${escapeHtml(r.left)}</div>
                    <div style="color:var(--text-primary);font-weight:600;word-break:break-all;">${escapeHtml(r.right)}</div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:22px;color:var(--status-ok);font-weight:600;">✓ Payloads are 100% identical!</div>`}
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderBridgeTab(boundCase, packetText, readiness, isReadOnly) {
    return `
      <div class="rpr-split">
        <!-- LEFT: REPRO CONTEXT & ANTI-BOUNCE CHECKLIST -->
        <section class="rpr-card">
          <div class="rpr-card-head">
            <span>🚀 Zero-Bounce L3 Escalation Builder</span>
            <span class="rpr-badge ${readiness.score >= 80 ? 'rpr-b-ok' : 'rpr-b-warn'}">${readiness.score}% Ready</span>
          </div>
          <div class="rpr-card-body">
            <div class="rpr-check-grid">
              ${readiness.checks.map((ch) => `
                <div class="rpr-check-pill">
                  <span>${escapeHtml(ch.label)}</span>
                  <span class="rpr-badge ${ch.ok ? 'rpr-b-ok' : 'rpr-b-warn'}">${ch.ok ? '✓' : 'Missing'}</span>
                </div>
              `).join('')}
            </div>

            <div class="rpr-split-eq">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Target Environment</label>
                <input type="text" id="rprEnvInp" class="rpr-input" value="${escapeHtml(ui.bridgeEnv)}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Jira / GitHub Issue Key</label>
                <input type="text" id="rprJiraKeyInp" class="rpr-input" value="${escapeHtml(ui.bridgeJiraKey || boundCase?.jiraKey || 'ENG-4425')}" />
              </div>
            </div>

            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Verified Reproduction Steps</label>
              <textarea id="rprStepsArea" class="rpr-textarea" style="min-height:95px;">${escapeHtml(ui.bridgeSteps)}</textarea>
            </div>

            <div class="rpr-split-eq">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Expected Result</label>
                <input type="text" id="rprExpInp" class="rpr-input" value="${escapeHtml(ui.bridgeExpected)}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Actual Failing Result</label>
                <input type="text" id="rprActInp" class="rpr-input" value="${escapeHtml(ui.bridgeActual)}" />
              </div>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="rpr-mini-btn" id="rprRefreshPacketBtn">↻ Refresh Generated Packet</button>
            </div>
          </div>
        </section>

        <!-- RIGHT: SANITIZED JIRA / GITHUB OUTPUT -->
        <section class="rpr-card">
          <div class="rpr-card-head">
            <span>📄 Generated Sanitized Engineering Packet</span>
            <div style="display:flex;gap:5px;">
              <button type="button" class="rpr-mini-btn" data-b-fmt="jira" style="${ui.bridgeFormat === 'jira' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">🔷 Jira Wiki</button>
              <button type="button" class="rpr-mini-btn" data-b-fmt="github" style="${ui.bridgeFormat === 'github' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">🐙 GitHub MD</button>
            </div>
          </div>
          <div class="rpr-card-body">
            <div class="rpr-code-box" style="min-height:310px;max-height:400px;">${escapeHtml(packetText)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;">
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" class="btn-secondary" id="rprCopyPacketBtn">📋 Copy Packet</button>
                <button type="button" class="rpr-mini-btn" id="rprSaveVaultBtn" ${isReadOnly ? 'disabled title="Read-Only mode"' : ''}>💾 Save Repro Snapshot</button>
              </div>
              ${boundCase && !isReadOnly ? `
                <button type="button" class="btn-primary" id="rprEscalateCaseBtn">🚀 Escalate Case #${escapeHtml(boundCase.caseNumber)} to L3</button>
              ` : ''}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, boundCase, selectedHar, diffRes, packetText, isReadOnly, user) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Context Binder & Tabs
    q('rprCaseSel')?.addEventListener('change', (e) => {
      ui.boundCaseId = e.target.value;
      if (ui.boundCaseId) localStorage.setItem('ops360_active_case_id', ui.boundCaseId);
      ui.bridgeJiraKey = '';
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-rpr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.rprTab; renderUI(ctx); });
    });

    // Header Actions
    q('rprExportBundleBtn')?.addEventListener('click', () => {
      const bundle = {
        schema: 'ops360-repro-bundle-v1',
        exportedAt: new Date().toISOString(),
        exportedBy: user.name,
        caseNumber: boundCase?.caseNumber || null,
        harSource: ui.harSourceName,
        harEntries: scrubHarEntries(ui.harEntries).cleaned,
        diffRows: (diffRes.rows || []).filter((r) => r.kind !== 'same'),
        engineeringPacket: packetText
      };
      downloadFile(JSON.stringify(bundle, null, 2), `ops360-repro-${boundCase?.caseNumber || 'sandbox'}.json`, 'application/json');
      ctx.toast('Exported sanitized Repro Bundle (.json).');
    });

    q('rprAiDiagnoseBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const res = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `As a Staff SRE reviewing a bug reproduction from Product Support (${user.name}) for Salesforce Case #${boundCase?.caseNumber || 'Sandbox'} (${boundCase?.accountName || 'Enterprise'}), analyze the failing HTTP trace and JSON payload diff below. Provide: (1) Most Likely Root Cause, (2) Immediate Support Workaround, and (3) Exact Code/Config Fix for L3 Engineering:\n\nFAILING HAR ENTRY:\n${JSON.stringify(selectedHar ? scrubHarEntries([selectedHar]).cleaned[0] : 'None', null, 2)}\n\nJSON DIFF DELTAS:\n${JSON.stringify((diffRes.rows || []).filter((r) => r.kind !== 'same').slice(0, 10), null, 2)}`
        });
        ui.aiTitle = `AI Bug Repro & Root-Cause Brief (Case #${boundCase?.caseNumber || 'Sandbox'})`;
        ui.aiText = res.text;
        ui.aiMeta = `${res.engine.toUpperCase()} • ${res.latencyMs}ms`;
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('rprCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiText || '');
      ctx.toast('Copied AI Root-Cause Brief.');
    });
    q('rprCloseAiBtn')?.addEventListener('click', () => { ui.aiText = ''; renderUI(ctx); });

    // HAR Tab
    activeContainer.querySelectorAll('[data-har-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = HAR_SAMPLES[btn.dataset.harSample];
        if (!s) return;
        ui.harEntries = s.entries.map((x) => JSON.parse(JSON.stringify(x)));
        ui.harSourceName = s.label;
        ui.harSelectedId = ui.harEntries.find((e) => e.response.status >= 400)?.id || ui.harEntries[0]?.id || '';
        ui.harScrubbed = false;
        ctx.toast(`Loaded sample HAR: ${s.label}`);
        renderUI(ctx);
      });
    });

    q('rprUploadHarBtn')?.addEventListener('click', () => q('rprHarFileInp')?.click());
    q('rprHarFileInp')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const parsed = parseHarJson(await f.text(), f.name);
        ui.harEntries = parsed.entries;
        ui.harSourceName = parsed.sourceName;
        ui.harSelectedId = parsed.entries.find((x) => x.response.status >= 400)?.id || parsed.entries[0]?.id || '';
        ui.harScrubbed = false;
        ctx.toast(`Parsed ${parsed.entries.length} HTTP entries from ${f.name}.`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`HAR parse error: ${err.message}`, 4000);
      }
    });

    q('rprScrubHarBtn')?.addEventListener('click', () => {
      const { cleaned, count } = scrubHarEntries(ui.harEntries);
      ui.harEntries = cleaned;
      ui.harScrubbed = true;
      window.OpsGuard?.log('repro:har_scrubbed', `Scrubbed ${count} secret/PII fields from HAR capture '${ui.harSourceName}'.`, 'info');
      ctx.toast(`Scrubbed ${count} sensitive token(s)/header(s) from HAR waterfall.`);
      renderUI(ctx);
    });

    q('rprHarSearch')?.addEventListener('input', (e) => {
      ui.harFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#rprHarSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('rprHarErrChk')?.addEventListener('change', (e) => { ui.harOnlyErrors = e.target.checked; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-pick-har]').forEach((row) => {
      row.addEventListener('click', () => { ui.harSelectedId = row.dataset.pickHar; renderUI(ctx); });
    });

    q('rprCopyCurlBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(buildSanitizedCurl(selectedHar));
      ctx.toast('Copied PII-sanitized cURL command.');
    });

    q('rprSendReplayBtn')?.addEventListener('click', () => {
      if (!selectedHar) return;
      ui.reqMethod = selectedHar.request.method;
      ui.reqUrl = selectedHar.request.url;
      const hObj = {};
      (selectedHar.request.headers || []).forEach((h) => {
        if (!/^(authorization|cookie)/i.test(h.name)) hObj[h.name] = h.value;
      });
      ui.reqHeaders = JSON.stringify(hObj, null, 2);
      ui.reqBody = selectedHar.request.postData || '';
      ui.reqSimulate = /opscommand\.io/i.test(ui.reqUrl);
      ui.tab = 'replay';
      ctx.toast('Loaded HAR request into API Replayer.');
      renderUI(ctx);
    });

    // Replayer Tab
    activeContainer.querySelectorAll('[data-api-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = API_PRESETS[Number(btn.dataset.apiPreset)];
        if (!p) return;
        ui.reqMethod = p.method;
        ui.reqUrl = p.url;
        ui.reqHeaders = p.headers;
        ui.reqBody = p.body;
        ui.reqSimulate = p.sim;
        ui.reqResult = null;
        renderUI(ctx);
      });
    });

    q('rprMethodSel')?.addEventListener('change', (e) => { ui.reqMethod = e.target.value; });
    q('rprUrlInp')?.addEventListener('input', (e) => { ui.reqUrl = e.target.value; });
    q('rprHeadersArea')?.addEventListener('input', (e) => { ui.reqHeaders = e.target.value; });
    q('rprBodyArea')?.addEventListener('input', (e) => { ui.reqBody = e.target.value; });
    q('rprSimChk')?.addEventListener('change', (e) => { ui.reqSimulate = e.target.checked; });

    q('rprReplayCurlBtn')?.addEventListener('click', () => {
      let hArr = [];
      try {
        const obj = JSON.parse(q('rprHeadersArea')?.value || '{}');
        hArr = Object.entries(obj).map(([name, value]) => ({ name, value: String(value) }));
      } catch {}
      const fake = { request: { method: ui.reqMethod, url: ui.reqUrl, headers: hArr, postData: ui.reqBody } };
      navigator.clipboard?.writeText(buildSanitizedCurl(fake));
      ctx.toast('Copied sanitized cURL from Replayer.');
    });

    q('rprSendReqBtn')?.addEventListener('click', async () => {
      const url = (q('rprUrlInp')?.value || '').trim();
      if (!url) { ctx.toast('Enter a target URL.'); return; }
      ui.reqUrl = url;
      ui.reqMethod = q('rprMethodSel')?.value || 'GET';
      ui.reqHeaders = q('rprHeadersArea')?.value || '{}';
      ui.reqBody = q('rprBodyArea')?.value || '';
      ui.reqSimulate = Boolean(q('rprSimChk')?.checked);

      let parsedHeaders = {};
      try { parsedHeaders = ui.reqHeaders.trim() ? JSON.parse(ui.reqHeaders) : {}; }
      catch (err) { ctx.toast(`Invalid Headers JSON: ${err.message}`, 3600); return; }

      ui.reqBusy = true;
      renderUI(ctx);

      const t0 = performance.now();
      try {
        if (ui.reqSimulate) {
          await new Promise((r) => setTimeout(r, 380));
          const is504 = /webhook/i.test(url);
          ui.reqResult = {
            status: is504 ? 504 : 200,
            statusText: is504 ? 'Gateway Timeout (Simulated)' : 'OK (Simulated)',
            latencyMs: Math.round(performance.now() - t0),
            headers: { 'content-type': 'application/json', 'x-opscommand-sandbox': 'simulated' },
            body: JSON.stringify(is504 ? {
              error: 'UPSTREAM_DEADLINE_EXCEEDED',
              simulatedRepro: true,
              service: 'svc-webhook-dispatcher',
              traceId: boundCase?.datadogTraceId || 'dd-trace-9f8a7c412'
            } : { ok: true, simulatedRepro: true, echoedUrl: url }, null, 2),
            simulated: true,
            ts: new Date().toISOString()
          };
        } else {
          const init = { method: ui.reqMethod, headers: parsedHeaders };
          if (ui.reqMethod !== 'GET' && ui.reqMethod !== 'HEAD' && ui.reqBody.trim()) init.body = ui.reqBody;
          const resp = await fetch(url, init);
          const text = await resp.text();
          let formatted = text;
          try { formatted = JSON.stringify(JSON.parse(text), null, 2); } catch {}
          const respHeaders = {};
          resp.headers.forEach((v, k) => { respHeaders[k] = v; });
          ui.reqResult = {
            status: resp.status,
            statusText: resp.statusText,
            latencyMs: Math.round(performance.now() - t0),
            headers: respHeaders,
            body: formatted.slice(0, 12000),
            simulated: false,
            ts: new Date().toISOString()
          };
        }
      } catch (err) {
        ui.reqResult = {
          status: 0,
          statusText: 'CORS / Network Blocked',
          latencyMs: Math.round(performance.now() - t0),
          headers: {},
          body: `Live browser fetch blocked by CORS or unreachable host:\n${err.message}\n\nTip: Enable "Offline Sandbox Simulation Mode" above, or copy the cURL command to run in your local terminal.`,
          simulated: false,
          ts: new Date().toISOString()
        };
      } finally {
        ui.reqBusy = false;
        renderUI(ctx);
      }
    });

    q('rprCopyRespBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.reqResult?.body || '');
      ctx.toast('Copied response body.');
    });

    q('rprAddToHarBtn')?.addEventListener('click', () => {
      if (!ui.reqResult) return;
      let hArr = [];
      try { hArr = Object.entries(JSON.parse(ui.reqHeaders || '{}')).map(([name, value]) => ({ name, value: String(value) })); } catch {}
      const newEntry = {
        id: 'rep_' + Date.now().toString(36),
        startedDateTime: ui.reqResult.ts,
        time: ui.reqResult.latencyMs,
        request: { method: ui.reqMethod, url: ui.reqUrl, headers: hArr, postData: ui.reqBody },
        response: {
          status: ui.reqResult.status,
          statusText: ui.reqResult.statusText,
          headers: Object.entries(ui.reqResult.headers || {}).map(([name, value]) => ({ name, value })),
          body: ui.reqResult.body
        }
      };
      ui.harEntries.unshift(newEntry);
      ui.harSelectedId = newEntry.id;
      ui.tab = 'har';
      ctx.toast('Appended live replay response to HAR Waterfall.');
      renderUI(ctx);
    });

    // Diff Tab
    activeContainer.querySelectorAll('[data-diff-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = DIFF_PRESETS[btn.dataset.diffPreset];
        if (!p) return;
        ui.diffLeftLabel = p.leftLabel;
        ui.diffRightLabel = p.rightLabel;
        ui.diffLeft = p.left;
        ui.diffRight = p.right;
        renderUI(ctx);
      });
    });

    q('rprDiffLeftArea')?.addEventListener('input', (e) => { ui.diffLeft = e.target.value; });
    q('rprDiffRightArea')?.addEventListener('input', (e) => { ui.diffRight = e.target.value; });
    q('rprOnlyDiffChk')?.addEventListener('change', (e) => { ui.diffOnlyChanges = e.target.checked; renderUI(ctx); });
    q('rprRunDiffBtn')?.addEventListener('click', () => renderUI(ctx));

    q('rprFormatJsonBtn')?.addEventListener('click', () => {
      try { ui.diffLeft = JSON.stringify(JSON.parse(ui.diffLeft), null, 2); } catch {}
      try { ui.diffRight = JSON.stringify(JSON.parse(ui.diffRight), null, 2); } catch {}
      renderUI(ctx);
    });
    q('rprScrubDiffBtn')?.addEventListener('click', () => {
      ui.diffLeft = scrubText(ui.diffLeft);
      ui.diffRight = scrubText(ui.diffRight);
      ctx.toast('Scrubbed sensitive tokens from both JSON payloads.');
      renderUI(ctx);
    });

    // Bridge Tab
    q('rprEnvInp')?.addEventListener('input', (e) => { ui.bridgeEnv = e.target.value; });
    q('rprJiraKeyInp')?.addEventListener('input', (e) => { ui.bridgeJiraKey = e.target.value; });
    q('rprStepsArea')?.addEventListener('input', (e) => { ui.bridgeSteps = e.target.value; });
    q('rprExpInp')?.addEventListener('input', (e) => { ui.bridgeExpected = e.target.value; });
    q('rprActInp')?.addEventListener('input', (e) => { ui.bridgeActual = e.target.value; });
    q('rprRefreshPacketBtn')?.addEventListener('click', () => renderUI(ctx));

    activeContainer.querySelectorAll('[data-b-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.bridgeFormat = btn.dataset.bFmt; renderUI(ctx); });
    });

    q('rprCopyPacketBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(packetText);
      ctx.toast(`Copied ${ui.bridgeFormat === 'jira' ? 'Jira Wiki' : 'GitHub Markdown'} L3 Packet!`);
    });

    q('rprSaveVaultBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Save Repro Snapshot'))) return;
      savedRepros.unshift({
        id: 'RPR-' + Date.now().toString(36).toUpperCase(),
        caseNumber: boundCase?.caseNumber || 'SANDBOX',
        harSource: ui.harSourceName,
        packet: packetText,
        savedBy: user.name,
        savedAt: new Date().toISOString()
      });
      await persistRepros();
      ctx.toast(`Saved Repro Snapshot to Vault (${savedRepros.length} stored).`);
    });

    q('rprEscalateCaseBtn')?.addEventListener('click', async () => {
      if (!boundCase || isReadOnly) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Escalate Repro Packet to L3')) return;
      const jiraKey = (q('rprJiraKeyInp')?.value || ui.bridgeJiraKey || boundCase.jiraKey || 'ENG-4425').trim();
      await window.OpsTickets.update(boundCase.id, {
        status: 'Escalated to L3',
        queue: 'L3 Engineering Bridge',
        jiraKey
      });
      await window.OpsTickets.addFeedEntry(boundCase.id, {
        type: 'chatter',
        body: `🐞 Verified Bug Repro escalated to L3 Engineering (${jiraKey}) by ${user.name}.\nSanitized HAR & cURL packet attached and copied to clipboard.`
      });
      navigator.clipboard?.writeText(packetText);
      window.OpsGuard?.log('repro:l3_escalated', `Escalated verified Bug Repro for Case #${boundCase.caseNumber} under ${jiraKey}.`, 'warn');
      ctx.toast(`Escalated Case #${boundCase.caseNumber} to L3 (${jiraKey}) & copied packet!`);
      renderUI(ctx);
    });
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
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();