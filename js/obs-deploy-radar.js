/* ==========================================================================
   PART 23: OpsCommand 360 — CI/CD Deployment & Rollback Radar (Hub 3 Finale)
   File: js/obs-deploy-radar.js
   Exposes: window.OpsDeploys (Release Radar, Rollback Engine, Flags & DORA)
   Registers: Auto-matches Part 23 manifest ID (fallback: 'obs-deploy-radar')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '23')?.id) ||
    'obs-deploy-radar';
  const VAULT_NS = 'obs_deploy_radar';

  /* ------------------------------------------------------------------------
     1. SEEDED DEPLOYMENTS, FEATURE FLAGS & CI/CD WEBHOOK PRESETS
     ------------------------------------------------------------------------ */
  function buildSeedDeploys() {
    const now = Date.now();
    const m = 60000;
    return [
      {
        id: 'DEP-4123',
        service: 'svc-webhook-dispatcher',
        version: 'v4.12.3',
        prevVersion: 'v4.12.2',
        env: 'prod-ap-south-1',
        pipeline: 'ArgoCD / GitHub Actions',
        commitSha: 'a94f12c',
        prNumber: '#1842',
        author: 'arjun.k (Platform Eng)',
        deployedAt: new Date(now - 36 * m).toISOString(),
        leadTimeMin: 48,
        status: 'DEGRADED', // 'HEALTHY' | 'CANARY' | 'DEGRADED' | 'ROLLED BACK'
        riskScore: 94,
        preErrPct: 0.32,
        postErrPct: 6.30,
        preP99Ms: 390,
        postP99Ms: 4410,
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822',
        jiraKey: 'ENG-4419',
        changeSummary: 'Lowered HikariCP maxPoolSize from 250 → 100 and increased batchConcurrency to 64 to reduce idle DB memory.',
        diffPreview: [
          '- hikari.maxPoolSize: 250',
          '+ hikari.maxPoolSize: 100',
          '- hikari.connectionTimeoutMs: 5000',
          '+ hikari.connectionTimeoutMs: 30000',
          '+ webhook.batchConcurrency: 64'
        ].join('\n'),
        rollbackCmd: 'argocd app rollback svc-webhook-dispatcher-prod 4122 --prune && kubectl -n prod rollout status deploy/svc-webhook-dispatcher',
        telemetryCurve: [0.3, 0.35, 0.28, 0.32, 0.4, 1.9, 4.2, 5.8, 6.4, 6.3] // deploy marker at index 4
      },
      {
        id: 'DEP-3910',
        service: 'svc-sso-gateway',
        version: 'v3.9.1',
        prevVersion: 'v3.9.0',
        env: 'prod-global',
        pipeline: 'GitHub Actions',
        commitSha: '7e21b08',
        prNumber: '#1837',
        author: 'meera.s (IAM Security)',
        deployedAt: new Date(now - 68 * m).toISOString(),
        leadTimeMin: 74,
        status: 'CANARY',
        riskScore: 76,
        preErrPct: 0.25,
        postErrPct: 2.70,
        preP99Ms: 185,
        postP99Ms: 248,
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825',
        jiraKey: 'ENG-4398',
        changeSummary: 'Enabled strict SAML 2.0 NameID format validation (rejects urn:unspecified for newly SCIM-provisioned users).',
        diffPreview: [
          '- saml.allowUnspecifiedNameId: true',
          '+ saml.allowUnspecifiedNameId: false',
          '+ saml.requireEmailNameIdFormat: true'
        ].join('\n'),
        rollbackCmd: 'kubectl -n prod set image deploy/svc-sso-gateway sso=registry.opscommand.io/sso:v3.9.0',
        telemetryCurve: [0.22, 0.28, 0.24, 0.25, 0.3, 1.1, 1.8, 2.3, 2.6, 2.7]
      },
      {
        id: 'DEP-2144',
        service: 'svc-sf-sync-bridge',
        version: 'v2.14.4',
        prevVersion: 'v2.14.3',
        env: 'prod-eu-central-1',
        pipeline: 'ArgoCD',
        commitSha: 'c408d91',
        prNumber: '#1831',
        author: 'vikas.r (Integrations)',
        deployedAt: new Date(now - 140 * m).toISOString(),
        leadTimeMin: 52,
        status: 'HEALTHY',
        riskScore: 41,
        preErrPct: 0.08,
        postErrPct: 0.09,
        preP99Ms: 175,
        postP99Ms: 182,
        linkedCaseId: '',
        linkedCaseNumber: '',
        jiraKey: 'ENG-4382',
        changeSummary: 'Added UTF-8 BOM option for Excel CSV exports and bumped Salesforce Bulk API retry backoff.',
        diffPreview: [
          '+ export.csvUtf8BomHeader: true',
          '+ sf.bulkApiRetryBackoffSec: [2, 8, 24]'
        ].join('\n'),
        rollbackCmd: 'argocd app rollback svc-sf-sync-bridge-eu 2143',
        telemetryCurve: [0.09, 0.08, 0.07, 0.08, 0.11, 0.10, 0.08, 0.09, 0.09, 0.08]
      },
      {
        id: 'DEP-5200',
        service: 'svc-api-edge',
        version: 'v5.2.0',
        prevVersion: 'v5.1.9',
        env: 'prod-multi-region',
        pipeline: 'Terraform + GitHub Actions',
        commitSha: '1b99e4a',
        prNumber: '#1825',
        author: 'nisha.d (Edge SRE)',
        deployedAt: new Date(now - 310 * m).toISOString(),
        leadTimeMin: 35,
        status: 'HEALTHY',
        riskScore: 18,
        preErrPct: 0.14,
        postErrPct: 0.11,
        preP99Ms: 149,
        postP99Ms: 138,
        linkedCaseId: 'SF-00491814',
        linkedCaseNumber: '00491814',
        jiraKey: 'ENG-4360',
        changeSummary: 'Upgraded Envoy 1.31 sliding-window Redis quota filter and reduced TLS 1.3 session resumption latency.',
        diffPreview: [
          '- envoy.version: 1.30.4',
          '+ envoy.version: 1.31.2',
          '+ tls.sessionTicketsRotationHours: 12'
        ].join('\n'),
        rollbackCmd: 'kubectl -n edge rollout undo deployment/svc-api-edge',
        telemetryCurve: [0.15, 0.14, 0.13, 0.14, 0.12, 0.11, 0.12, 0.11, 0.10, 0.11]
      },
      {
        id: 'DEP-4610',
        service: 'svc-billing-stripe',
        version: 'v4.6.1',
        prevVersion: 'v4.6.0',
        env: 'prod-us-east-1',
        pipeline: 'GitHub Actions',
        commitSha: '9d52f11',
        prNumber: '#1819',
        author: 'rohit.m (Billing Eng)',
        deployedAt: new Date(now - 520 * m).toISOString(),
        leadTimeMin: 61,
        status: 'HEALTHY',
        riskScore: 22,
        preErrPct: 0.12,
        postErrPct: 0.09,
        preP99Ms: 242,
        postP99Ms: 235,
        linkedCaseId: 'SF-00491811',
        linkedCaseNumber: '00491811',
        jiraKey: 'ENG-4345',
        changeSummary: 'Enforced unique idempotency constraint on Stripe proration events to stop duplicate invoice charges.',
        diffPreview: [
          '+ billing.enforceIdempotencyKey: true',
          '+ stripe.dedupWindowHours: 24'
        ].join('\n'),
        rollbackCmd: 'kubectl -n billing rollout undo deployment/svc-billing-stripe',
        telemetryCurve: [0.13, 0.12, 0.11, 0.12, 0.10, 0.09, 0.09, 0.08, 0.09, 0.09]
      }
    ];
  }

  function buildSeedFlags() {
    return [
      {
        id: 'FLG-01',
        key: 'webhook.hikari_strict_pool_cap',
        service: 'svc-webhook-dispatcher',
        rolloutPct: 100,
        enabled: true,
        risk: 'HIGH',
        owner: 'Platform Eng',
        desc: 'Caps HikariCP pool at 100 active connections & enables 64-thread batch dispatch (suspected trigger for 504 storm).'
      },
      {
        id: 'FLG-02',
        key: 'saml.enforce_email_nameid_only',
        service: 'svc-sso-gateway',
        rolloutPct: 35,
        enabled: true,
        risk: 'HIGH',
        owner: 'IAM Security',
        desc: 'Rejects SAML assertions with unspecified NameID format; killing this flag restores Okta SCIM logins immediately.'
      },
      {
        id: 'FLG-03',
        key: 'export.csv_in_memory_buffer',
        service: 'svc-sf-sync-bridge',
        rolloutPct: 50,
        enabled: true,
        risk: 'MEDIUM',
        owner: 'Integrations',
        desc: 'Buffers CSV exports in memory instead of chunked streaming (triggers Exit 137 OOMKilled above 150k rows).'
      },
      {
        id: 'FLG-04',
        key: 'edge.adaptive_rate_limit_v2',
        service: 'svc-api-edge',
        rolloutPct: 100,
        enabled: true,
        risk: 'LOW',
        owner: 'Edge SRE',
        desc: 'Envoy 1.31 Redis sliding-window rate limiter with burst forgiveness for Enterprise 24/7 accounts.'
      },
      {
        id: 'FLG-05',
        key: 'billing.stripe_idempotency_guard',
        service: 'svc-billing-stripe',
        rolloutPct: 100,
        enabled: true,
        risk: 'LOW',
        owner: 'Billing Eng',
        desc: 'Blocks duplicate Stripe invoice proration retries cleanly via Postgres ON CONFLICT.'
      }
    ];
  }

  const WEBHOOK_PRESETS = {
    hotfix_webhook: {
      label: '✅ Webhook Hotfix v4.12.4 (Restore Pool 250)',
      json: JSON.stringify({
        service: 'svc-webhook-dispatcher',
        version: 'v4.12.4-hotfix',
        env: 'prod-ap-south-1',
        pipeline: 'ArgoCD Emergency Hotfix',
        commitSha: 'f88c21e',
        prNumber: '#1849',
        author: 'Dayanidhi / Platform SRE',
        riskScore: 24,
        changeSummary: 'Restored HikariCP maxPoolSize to 250 and reverted batchConcurrency to 16 to resolve Case #00491822.',
        diffPreview: '- hikari.maxPoolSize: 100\n+ hikari.maxPoolSize: 250\n- webhook.batchConcurrency: 64\n+ webhook.batchConcurrency: 16'
      }, null, 2)
    },
    risky_db: {
      label: '⚠️ Risky Schema Deploy (Hits SLO Freeze)',
      json: JSON.stringify({
        service: 'svc-webhook-dispatcher',
        version: 'v4.13.0-rc1',
        env: 'prod-ap-south-1',
        pipeline: 'GitHub Actions',
        commitSha: 'e120a99',
        prNumber: '#1852',
        author: 'dev.bot',
        riskScore: 88,
        changeSummary: 'Non-critical feature release adding custom webhook retry headers (blocked when Feature Freeze active).',
        diffPreview: '+ webhook.customHeaderRewrite: true'
      }, null, 2)
    }
  };

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let deploys = buildSeedDeploys();
  let flags = buildSeedFlags();

  const ui = {
    tab: 'radar', // 'radar' | 'flags' | 'dora' | 'ingest'
    statusFilter: 'all', // 'all' | 'DEGRADED' | 'CANARY' | 'HEALTHY' | 'ROLLED BACK'
    selectedDeployId: 'DEP-4123',
    webhookJson: WEBHOOK_PRESETS.hotfix_webhook.json,
    overrideFreeze: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (dep- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('dep-styles')) return;
    const style = document.createElement('style');
    style.id = 'dep-styles';
    style.textContent = `
      .dep-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .dep-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .dep-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .dep-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .dep-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .dep-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .dep-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .dep-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .dep-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .dep-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .dep-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .dep-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .dep-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .dep-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .dep-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .dep-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .dep-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .dep-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .dep-workbench { display: grid; grid-template-columns: 380px minmax(0, 1fr); gap: 18px; align-items: start; }
      .dep-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      .dep-item {
        padding: 14px 16px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .dep-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .dep-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .dep-item.st-DEGRADED { border-left-color: var(--status-crit); }
      .dep-item.st-CANARY { border-left-color: var(--status-warn); }
      .dep-item.st-ROLLED { border-left-color: var(--accent-secondary); opacity: 0.86; }

      .dep-svg { width: 100%; height: 144px; display: block; overflow: visible; }

      .dep-diff-box {
        padding: 12px 14px; border-radius: 11px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.65; overflow-x: auto;
      }
      .dep-diff-add { color: var(--status-ok); font-weight: 700; }
      .dep-diff-del { color: var(--status-crit); font-weight: 700; }

      .dep-flag-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(410px, 1fr)); gap: 15px; }
      .dep-flag-card {
        padding: 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); display: flex; flex-direction: column; gap: 11px;
        border-left: 4px solid var(--status-ok); flex-shrink: 0;
      }
      .dep-flag-card.killed { border-left-color: var(--text-muted); opacity: 0.78; }
      .dep-flag-card.high-risk { border-left-color: var(--status-crit); }

      .dep-dora-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
      .dep-dora-box {
        padding: 18px 20px; border-radius: 16px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 7px;
      }

      .dep-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .dep-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .dep-input, .dep-select, .dep-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .dep-textarea { min-height: 195px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.55; }
      .dep-input:focus, .dep-select:focus, .dep-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .dep-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 300px; overflow-y: auto;
      }

      .dep-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .dep-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .dep-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .dep-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .dep-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .dep-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .dep-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .dep-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .dep-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .dep-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .dep-danger-btn {
        padding: 8px 15px; border-radius: 999px; border: 1px solid rgba(244, 63, 94, 0.65);
        background: linear-gradient(135deg, #e11d48, #f43f5e); color: #ffffff;
        font-size: 12.5px; font-weight: 700; cursor: pointer;
        box-shadow: 0 8px 20px -6px rgba(225, 29, 72, 0.52);
      }
      .dep-danger-btn:hover:not(:disabled) { filter: brightness(1.08); transform: translateY(-1px); }
      .dep-danger-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1020px) {
        .dep-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .dep-wrap { gap: 14px; }
        .dep-header { padding: 16px; }
        .dep-header h2 { font-size: 17px; }
        .dep-toolbar { width: 100%; }
        .dep-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .dep-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .dep-stat { padding: 13px 14px; }
        .dep-stat-val { font-size: 20px; }
        .dep-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .dep-tabs::-webkit-scrollbar { display: none; }
        .dep-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .dep-split, .dep-flag-grid { grid-template-columns: 1fr; }
        .dep-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. CORRELATION SVG, DORA MATH, FREEZE CHECK & PERSISTENCE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function isServiceFrozen(serviceId) {
    const frozenList = window.OpsSLO?.getFrozenServices?.() || [];
    return frozenList.includes(serviceId);
  }

  function buildCorrelationSvg(dep) {
    const rawPts = Array.isArray(dep?.telemetryCurve) && dep.telemetryCurve.length ? dep.telemetryCurve : [0.2, 0.2, 0.2, 0.2, 0.2];
    const pts = rawPts.map((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
    const w = 540;
    const h = 138;
    const padT = 16;
    const padB = 20;
    const plotH = h - padT - padB;
    const maxV = Math.max(1.5, ...pts) * 1.15;
    const col = dep.status === 'DEGRADED' ? '#f43f5e' : dep.status === 'CANARY' ? '#f59e0b' : dep.status === 'ROLLED BACK' ? '#06b6d4' : '#10b981';

    const coords = pts.map((v, i) => {
      const x = pts.length > 1 ? (i / (pts.length - 1)) * w : w / 2;
      const y = padT + plotH - (v / maxV) * plotH;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

    const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const areaD = `${lineD} L${w},${padT + plotH} L0,${padT + plotH} Z`;
    const deployIdx = Math.min(coords.length - 1, 4);
    const deployX = coords[deployIdx]?.[0] || w * 0.44;
    const gid = 'depG_' + Math.random().toString(36).slice(2, 7);

    return `
      <svg class="dep-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${col}" stop-opacity="0.34" />
            <stop offset="100%" stop-color="${col}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="0" y1="${padT + plotH}" x2="${w}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.16" />
        <line x1="${deployX}" y1="${padT}" x2="${deployX}" y2="${padT + plotH}" stroke="#38bdf8" stroke-width="2" stroke-dasharray="5 4" />
        <rect x="${Math.max(4, deployX - 52)}" y="2" width="104" height="16" rx="8" fill="#0284c7" />
        <text x="${Math.max(56, deployX)}" y="13" text-anchor="middle" fill="#ffffff" font-size="9.5" font-family="monospace" font-weight="700">DEPLOY ${escapeHtml(dep.version)}</text>
        <path d="${areaD}" fill="url(#${gid})" />
        <path d="${lineD}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;
  }

  function renderDiffLines(diffText) {
    return String(diffText || '').split('\n').map((line) => {
      if (line.startsWith('+')) return `<div class="dep-diff-add">${escapeHtml(line)}</div>`;
      if (line.startsWith('-')) return `<div class="dep-diff-del">${escapeHtml(line)}</div>`;
      return `<div>${escapeHtml(line)}</div>`;
    }).join('');
  }

  function computeDora() {
    const total = deploys.length;
    const failed = deploys.filter((d) => d.status === 'DEGRADED' || d.status === 'ROLLED BACK').length;
    const cfrPct = total ? Math.round((failed / total) * 100) : 0;
    const avgLeadMin = total ? Math.round(deploys.reduce((a, b) => a + Number(b.leadTimeMin || 45), 0) / total) : 0;
    const rolledCount = deploys.filter((d) => d.status === 'ROLLED BACK').length;
    const mttrMin = rolledCount ? 14 : 28;
    const freqPerDay = Number((total / 1.5).toFixed(1));
    return { total, failed, cfrPct, avgLeadMin, mttrMin, freqPerDay };
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('deploy_radar_v1');
        if (saved && Array.isArray(saved.deploys) && saved.deploys.length) {
          deploys = saved.deploys;
          flags = saved.flags || flags;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('deploy_radar_v1', { deploys, flags }, { pinned: true });
    }
    window.OpsBus?.emit('obs:deploys_updated', {
      total: deploys.length,
      degraded: deploys.filter((d) => d.status === 'DEGRADED').length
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

  const OpsDeploys = {
    async ready() { await hydrate(); return { deploys, flags }; },
    listDeploys: () => deploys.slice(),
    listFlags: () => flags.slice(),
    getDora: computeDora
  };
  window.OpsDeploys = OpsDeploys;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const dora = computeDora();
    const degradedCount = deploys.filter((d) => d.status === 'DEGRADED').length;
    const canaryCount = deploys.filter((d) => d.status === 'CANARY').length;
    const activeFlags = flags.filter((f) => f.enabled).length;

    const visibleDeploys = deploys.filter((d) => ui.statusFilter === 'all' ? true : d.status === ui.statusFilter);
    let activeDep = deploys.find((d) => d.id === ui.selectedDeployId) || visibleDeploys[0] || deploys[0];
    if (activeDep) ui.selectedDeployId = activeDep.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="dep-wrap">
        <!-- HEADER -->
        <section class="dep-header">
          <div>
            <h2>
              🚀 CI/CD Deployment &amp; Rollback Radar
              <span class="dep-badge dep-b-ok">HUB 3 • 8/8 COMPLETE</span>
              <span class="dep-badge ${degradedCount ? 'dep-b-crit' : 'dep-b-ok'}">
                ${degradedCount ? `🚨 ${degradedCount} REGRESSING DEPLOY` : '✓ ALL RELEASES STABLE'}
              </span>
            </h2>
            <p>Correlate GitHub Actions &amp; ArgoCD deploys with live Datadog anomalies, enforce SLO Freeze Gates, flip runtime kill-switches, and trigger 1-click rollbacks.</p>
          </div>
          <div class="dep-toolbar">
            <button type="button" class="btn-secondary" id="depExportCsvBtn">⬇ Export Releases .csv</button>
            <button type="button" class="btn-primary" id="depAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing Release...' : '🤖 AI Rollback &amp; Risk Brief'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="dep-stats">
          <div class="dep-stat">
            <div class="dep-stat-lbl">Regressing / Canary Deploys</div>
            <div class="dep-stat-val" style="color:${degradedCount ? 'var(--status-crit)' : canaryCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${degradedCount} err / ${canaryCount} canary</div>
            <div class="dep-stat-sub">${deploys.length} tracked production releases</div>
          </div>
          <div class="dep-stat">
            <div class="dep-stat-lbl">Change Failure Rate (CFR)</div>
            <div class="dep-stat-val" style="color:${dora.cfrPct > 15 ? 'var(--status-warn)' : 'var(--status-ok)'};">${dora.cfrPct}%</div>
            <div class="dep-stat-sub">DORA Elite Target: ≤ 15%</div>
          </div>
          <div class="dep-stat">
            <div class="dep-stat-lbl">Mean Time to Recovery</div>
            <div class="dep-stat-val" style="color:var(--status-ok);">${dora.mttrMin} min</div>
            <div class="dep-stat-sub">DORA Elite Target: &lt; 60 min</div>
          </div>
          <div class="dep-stat">
            <div class="dep-stat-lbl">Live Runtime Feature Flags</div>
            <div class="dep-stat-val" style="color:var(--accent-primary);">${activeFlags} / ${flags.length}</div>
            <div class="dep-stat-sub">Instant kill-switches armed</div>
          </div>
        </section>

        <!-- AI ROLLBACK BRIEF -->
        ${ui.aiBrief ? `
          <section class="dep-card">
            <div class="dep-card-head">
              <span>🤖 AI Change-Risk &amp; Rollback Decision Brief <span class="dep-badge dep-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="dep-mini-btn" id="depCopyAiBtn">📋 Copy</button>
                <button type="button" class="dep-mini-btn" id="depCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="dep-card-body">
              <div class="dep-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="dep-tabs">
          <button type="button" class="dep-tab ${ui.tab === 'radar' ? 'active' : ''}" data-dep-tab="radar">🚀 Deployment Radar (${deploys.length})</button>
          <button type="button" class="dep-tab ${ui.tab === 'flags' ? 'active' : ''}" data-dep-tab="flags">🚩 Feature Flags &amp; Kill-Switches (${flags.length})</button>
          <button type="button" class="dep-tab ${ui.tab === 'dora' ? 'active' : ''}" data-dep-tab="dora">📊 DORA Metrics Scorecard</button>
          <button type="button" class="dep-tab ${ui.tab === 'ingest' ? 'active' : ''}" data-dep-tab="ingest">🔌 CI/CD Release Webhook</button>
        </div>

        ${ui.tab === 'radar' ? renderRadarTab(visibleDeploys, activeDep, isReadOnly) : ''}
        ${ui.tab === 'flags' ? renderFlagsTab(isReadOnly) : ''}
        ${ui.tab === 'dora' ? renderDoraTab(dora) : ''}
        ${ui.tab === 'ingest' ? renderIngestTab(isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, activeDep, dora, user, isReadOnly);
  }

  function renderRadarTab(visibleDeploys, activeDep, isReadOnly) {
    const frozen = activeDep ? isServiceFrozen(activeDep.service) : false;
    return `
      <div class="dep-workbench">
        <!-- LEFT: DEPLOYMENT TIMELINE -->
        <aside class="dep-card">
          <div class="dep-card-head">
            <span>📜 Production Release Feed</span>
            <button type="button" class="dep-mini-btn" id="depResetBtn" title="Restore demo releases">↺</button>
          </div>
          <div class="dep-card-body" style="gap:10px;">
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['all', 'DEGRADED', 'CANARY', 'HEALTHY', 'ROLLED BACK'].map((st) => `
                <button type="button" class="dep-mini-btn" style="padding:4px 8px;font-size:11px;${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-dep-filter="${st}">
                  ${st === 'all' ? 'All' : st}
                </button>
              `).join('')}
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:580px;overflow-y:auto;">
              ${visibleDeploys.map((d) => {
                const stCls = d.status === 'DEGRADED' ? 'dep-b-crit' : d.status === 'CANARY' ? 'dep-b-warn' : d.status === 'ROLLED BACK' ? 'dep-b-info' : 'dep-b-ok';
                const rowSt = d.status === 'ROLLED BACK' ? 'ROLLED' : d.status;
                return `
                  <div class="dep-item st-${rowSt} ${activeDep && d.id === activeDep.id ? 'active' : ''}" data-pick-dep="${escapeHtml(d.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                      <strong style="font-size:13px;">${escapeHtml(d.service)}</strong>
                      <span class="dep-badge ${stCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(d.status)}</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11.5px;">
                      <span><strong>${escapeHtml(d.version)}</strong> • ${escapeHtml(d.commitSha)}</span>
                      <span style="color:${d.riskScore >= 70 ? 'var(--status-crit)' : 'var(--text-muted)'};">Risk ${d.riskScore}/100</span>
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;">
                      <span>${escapeHtml(d.author)}</span>
                      <span>${new Date(d.deployedAt).toLocaleTimeString()}</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:22px;color:var(--text-muted);font-size:12.5px;">No deployments match this filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: CORRELATION INSPECTOR & 1-CLICK ROLLBACK -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeDep ? `
            <section class="dep-card">
              <div class="dep-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeDep.service)} <code>${escapeHtml(activeDep.version)}</code></span>
                  <span class="dep-badge ${activeDep.status === 'DEGRADED' ? 'dep-b-crit' : activeDep.status === 'CANARY' ? 'dep-b-warn' : activeDep.status === 'ROLLED BACK' ? 'dep-b-info' : 'dep-b-ok'}">${escapeHtml(activeDep.status)}</span>
                  ${frozen ? '<span class="dep-badge dep-b-crit">❄️ PART 21 SLO FREEZE ACTIVE</span>' : ''}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${activeDep.linkedCaseId ? `<button type="button" class="dep-mini-btn" data-open-case="${escapeHtml(activeDep.linkedCaseId)}">🔎 Case #${escapeHtml(activeDep.linkedCaseNumber)}</button>` : ''}
                  <button type="button" class="dep-mini-btn" id="depJumpDdBtn">🐶 Part 16 Signals</button>
                  <button type="button" class="dep-mini-btn" id="depJumpSloBtn">🎯 Part 21 SLO</button>
                </div>
              </div>
              <div class="dep-card-body">
                <!-- Pre vs Post Deploy Error Correlation Chart -->
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                    <strong>📈 Pre-Deploy vs. Post-Deploy Error Rate Correlation (%)</strong>
                    <span style="font-family:var(--font-mono);color:${activeDep.postErrPct > activeDep.preErrPct * 2 ? 'var(--status-crit)' : 'var(--status-ok)'};">
                      Error: ${activeDep.preErrPct}% → <strong>${activeDep.postErrPct}%</strong> &nbsp;|&nbsp; p99: ${activeDep.preP99Ms}ms → <strong>${activeDep.postP99Ms}ms</strong>
                    </span>
                  </div>
                  ${buildCorrelationSvg(activeDep)}
                </div>

                <!-- Release Metadata & Summary -->
                <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.55;">
                  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:6px;font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">
                    <span>ID: <strong>${escapeHtml(activeDep.id)}</strong></span>
                    <span>• Env: <strong>${escapeHtml(activeDep.env)}</strong></span>
                    <span>• Pipeline: <strong>${escapeHtml(activeDep.pipeline)}</strong></span>
                    <span>• PR: <strong>${escapeHtml(activeDep.prNumber)}</strong></span>
                    ${activeDep.jiraKey ? `<span>• Jira: <strong>${escapeHtml(activeDep.jiraKey)}</strong></span>` : ''}
                  </div>
                  <strong>Change Summary:</strong> ${escapeHtml(activeDep.changeSummary)}
                </div>

                <!-- Config / Code Diff Preview -->
                <div>
                  <strong style="font-size:12px;display:block;margin-bottom:6px;">🧬 Deployed Config / Code Diff (${escapeHtml(activeDep.prevVersion)} → ${escapeHtml(activeDep.version)})</strong>
                  <div class="dep-diff-box">${renderDiffLines(activeDep.diffPreview)}</div>
                </div>

                <!-- Rollback Command + 1-Click Execution -->
                <div style="padding:13px 15px;border-radius:12px;background:rgba(244,63,94,0.08);border:1px solid rgba(244,63,94,0.28);display:flex;flex-direction:column;gap:10px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <strong style="font-size:12.5px;">⏪ Rollback Runbook Command (Target: <code>${escapeHtml(activeDep.prevVersion)}</code>)</strong>
                    <button type="button" class="dep-mini-btn" id="depCopyRbCmdBtn">📋 Copy Rollback CLI</button>
                  </div>
                  <code style="font-size:11.5px;display:block;padding:8px 10px;border-radius:8px;background:var(--bg-input);word-break:break-all;">${escapeHtml(activeDep.rollbackCmd)}</code>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">
                    <span style="font-size:11.5px;color:var(--text-secondary);">Executing rollback updates Part 16 Datadog spike state, logs to Part 05 Audit Trail, and posts to any linked Salesforce Case.</span>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                      ${!isReadOnly && !activeDep.linkedCaseId ? `<button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="depSpawnCaseBtn">🎫 Link Change Incident</button>` : ''}
                      ${!isReadOnly && activeDep.status !== 'ROLLED BACK' ? `
                        <button type="button" class="dep-danger-btn" id="depExecRollbackBtn">⏪ Roll Back to ${escapeHtml(activeDep.prevVersion)}</button>
                      ` : `<span class="dep-badge dep-b-ok">✓ Rollback Completed</span>`}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderFlagsTab(isReadOnly) {
    return `
      <div class="dep-flag-grid">
        ${flags.map((f) => {
          const isKilled = !f.enabled || f.rolloutPct === 0;
          const cardCls = isKilled ? 'killed' : f.risk === 'HIGH' ? 'high-risk' : '';
          return `
            <article class="dep-flag-card ${cardCls}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                    <strong>${escapeHtml(f.id)}</strong>
                    <span class="dep-badge ${isKilled ? 'dep-b-muted' : 'dep-b-ok'}">${isKilled ? 'KILLED (0%)' : `LIVE ${f.rolloutPct}%`}</span>
                    <span class="dep-badge ${f.risk === 'HIGH' ? 'dep-b-crit' : f.risk === 'MEDIUM' ? 'dep-b-warn' : 'dep-b-info'}">${escapeHtml(f.risk)} RISK</span>
                  </div>
                  <code style="font-size:13px;font-weight:700;">${escapeHtml(f.key)}</code>
                  <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${escapeHtml(f.service)} &bull; Owner: ${escapeHtml(f.owner)}</div>
                </div>
                ${!isReadOnly ? `
                  <button type="button" class="${isKilled ? 'dep-mini-btn' : 'dep-danger-btn'}" style="padding:5px 11px;font-size:11.5px;" data-kill-flag="${escapeHtml(f.id)}">
                    ${isKilled ? '▶ Re-Enable' : '⚡ Kill Switch'}
                  </button>
                ` : ''}
              </div>

              <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(f.desc)}</div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px;">
                  <span>Progressive Canary Traffic</span>
                  <strong style="font-family:var(--font-mono);">${f.enabled ? f.rolloutPct : 0}%</strong>
                </div>
                <input type="range" min="0" max="100" step="5" value="${f.enabled ? f.rolloutPct : 0}" style="width:100%;accent-color:var(--accent-primary);" data-flag-slider="${escapeHtml(f.id)}" ${isReadOnly ? 'disabled' : ''} />
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderDoraTab(dora) {
    const cards = [
      {
        title: '🚀 Deployment Frequency',
        val: `${dora.freqPerDay} / day`,
        tier: 'ELITE',
        badge: 'dep-b-ok',
        bench: 'Elite: Multiple deploys per day • High: 1/day–1/week'
      },
      {
        title: '⏱️ Lead Time for Changes',
        val: `${dora.avgLeadMin} min`,
        tier: 'ELITE',
        badge: 'dep-b-ok',
        bench: 'Elite: < 1 day • Commit merged to live production'
      },
      {
        title: '💥 Change Failure Rate (CFR)',
        val: `${dora.cfrPct}%`,
        tier: dora.cfrPct <= 15 ? 'ELITE' : 'HIGH',
        badge: dora.cfrPct <= 15 ? 'dep-b-ok' : 'dep-b-warn',
        bench: 'Elite: 0–15% • % of releases causing degradation or rollback'
      },
      {
        title: '🚑 Mean Time to Recovery (MTTR)',
        val: `${dora.mttrMin} min`,
        tier: 'ELITE',
        badge: 'dep-b-ok',
        bench: 'Elite: < 60 min • Accelerated via 1-click kill-switches & rollbacks'
      }
    ];

    return `
      <section class="dep-card">
        <div class="dep-card-head">
          <span>📊 DORA DevOps &amp; Release Reliability Scorecard</span>
          <span class="dep-badge dep-b-info">4 Key Engineering Metrics</span>
        </div>
        <div class="dep-card-body">
          <div class="dep-dora-grid">
            ${cards.map((c) => `
              <div class="dep-dora-box">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong style="font-size:13px;color:var(--text-secondary);">${c.title}</strong>
                  <span class="dep-badge ${c.badge}">${c.tier}</span>
                </div>
                <div style="font-family:var(--font-display);font-size:28px;font-weight:800;">${c.val}</div>
                <div style="font-size:11.5px;color:var(--text-muted);">${c.bench}</div>
              </div>
            `).join('')}
          </div>

          <div style="display:flex;flex-direction:column;gap:9px;">
            <strong style="font-size:13px;">🛡️ Release Stability by Service</strong>
            ${deploys.map((d) => {
              const stability = Math.max(10, 100 - d.riskScore);
              const col = stability >= 70 ? 'var(--status-ok)' : stability >= 40 ? 'var(--status-warn)' : 'var(--status-crit)';
              return `
                <div style="padding:10px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;flex-wrap:wrap;gap:6px;">
                    <span><strong>${escapeHtml(d.service)}</strong> <code>${escapeHtml(d.version)}</code> (${escapeHtml(d.status)})</span>
                    <span style="font-family:var(--font-mono);font-weight:700;color:${col};">Stability ${stability}% • Risk ${d.riskScore}/100</span>
                  </div>
                  <div class="dep-bar-track"><div class="dep-bar-fill" style="width:${stability}%;background:${col};"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderIngestTab(isReadOnly) {
    return `
      <section class="dep-card">
        <div class="dep-card-head">
          <span>🔌 GitHub Actions / ArgoCD Release Event Webhook &amp; Freeze Gate Check</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(WEBHOOK_PRESETS).map(([k, p]) => `<button type="button" class="dep-mini-btn" data-wh-preset="${k}">${escapeHtml(p.label)}</button>`).join('')}
          </div>
        </div>
        <div class="dep-card-body">
          <p style="margin:0;font-size:13px;color:var(--text-secondary);">
            Simulate an inbound CI/CD deployment notification. If the target service is under a <strong>Part 21 SLO Feature Freeze</strong>, non-hotfix releases are automatically blocked unless Team Lead override is checked.
          </p>
          <textarea id="depWhArea" class="dep-textarea">${escapeHtml(ui.webhookJson)}</textarea>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="depOverrideChk" ${ui.overrideFreeze ? 'checked' : ''} ${!(window.OpsGuard ? window.OpsGuard.can('cab:approve_rfc') : window.OpsModules?.getUser()?.role === 'lead') ? 'disabled title="Team Lead only (cab:approve_rfc)"' : ''} />
              <span>🔓 Emergency Hotfix / Team Lead SLO Freeze Override</span>
            </label>
            <button type="button" class="btn-primary" id="depIngestWhBtn" ${isReadOnly ? 'disabled' : ''}>🚀 Validate Gate &amp; Record Deployment</button>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeDep, dora, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';
    const canApproveRfc = window.OpsGuard ? window.OpsGuard.can('cab:approve_rfc') : user.role === 'lead';

    // Sub-tabs
    activeContainer.querySelectorAll('[data-dep-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.depTab; renderUI(ctx); });
    });

    // Header Actions
    q('depExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Deploy ID,Service,Version,Previous,Env,Status,Risk Score,Pre Err %,Post Err %,Pre p99 ms,Post p99 ms,Author,Deployed At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = deploys.map((d) => [
        d.id, d.service, d.version, d.prevVersion, d.env, d.status, d.riskScore,
        d.preErrPct, d.postErrPct, d.preP99Ms, d.postP99Ms, d.author, d.deployedAt
      ].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-deploy-radar-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${deploys.length} CI/CD deployment records to CSV.`);
    });

    q('depAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const depLines = deploys.map((d) =>
          `${d.service} ${d.version} [${d.status}, risk=${d.riskScore}]: err ${d.preErrPct}%->${d.postErrPct}%, p99 ${d.preP99Ms}ms->${d.postP99Ms}ms — ${d.changeSummary}`
        ).join('\n');
        const flagLines = flags.filter((f) => f.enabled && f.risk === 'HIGH').map((f) => `${f.key} (${f.rolloutPct}% on ${f.service})`).join(', ');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Staff Release & SRE Engineer advising Team Lead Dayanidhi.\n\nRECENT DEPLOYS:\n${depLines}\n\nHIGH-RISK ACTIVE FLAGS: ${flagLines || 'None'}\nDORA CFR: ${dora.cfrPct}% | MTTR: ${dora.mttrMin}m\n\nProvide: (1) Immediate Rollback vs. Kill-Switch Recommendation, (2) Blast-Radius Verification Steps after Rollback, and (3) CI/CD Guardrail to prevent recurrence.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('depCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Rollback & Risk Brief.');
    });
    q('depCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Radar Tab
    activeContainer.querySelectorAll('[data-dep-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.depFilter; renderUI(ctx); });
    });

    q('depResetBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo Deployments & Flags'))) return;
      deploys = buildSeedDeploys();
      flags = buildSeedFlags();
      ui.selectedDeployId = deploys[0].id;
      await persist();
      ctx.toast('Restored demo CI/CD deployments & feature flags.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-dep]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedDeployId = el.dataset.pickDep; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    q('depJumpDdBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id || 'obs-datadog-dash';
      window.OpsModules?.open(id);
    });

    q('depJumpSloBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '21')?.id || 'obs-slo-budget';
      window.OpsModules?.open(id);
    });

    q('depCopyRbCmdBtn')?.addEventListener('click', () => {
      if (!activeDep) return;
      navigator.clipboard?.writeText(activeDep.rollbackCmd);
      ctx.toast(`Copied rollback CLI for ${activeDep.service}.`);
    });

    q('depSpawnCaseBtn')?.addEventListener('click', async () => {
      if (!activeDep || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Link Deployment to Salesforce Case'))) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const created = await window.OpsTickets.create({
        itilType: 'Change',
        subject: `[DEPLOY ${activeDep.status}] ${activeDep.service} ${activeDep.version} (Risk ${activeDep.riskScore}/100)`,
        description: `Linked from Part 23 CI/CD Deployment Radar (${activeDep.id}).\nCommit: ${activeDep.commitSha} (${activeDep.prNumber})\nChange: ${activeDep.changeSummary}\nPre/Post Error: ${activeDep.preErrPct}% -> ${activeDep.postErrPct}%`,
        accountName: 'Global Platform Fleet',
        contactName: user.name,
        priority: activeDep.status === 'DEGRADED' ? 'P0' : 'P2',
        status: 'Working',
        queue: 'L3 Engineering Bridge',
        owner: user.name,
        cmdbCi: activeDep.service,
        origin: 'CI/CD Deploy Radar',
        tags: ['deployment', activeDep.version, activeDep.service]
      });
      activeDep.linkedCaseId = created.id;
      activeDep.linkedCaseNumber = created.caseNumber;
      await persist();
      ctx.toast(`Linked Salesforce Case #${created.caseNumber} to ${activeDep.version}!`);
      renderUI(ctx);
    });

    q('depExecRollbackBtn')?.addEventListener('click', async () => {
      if (!activeDep || isReadOnly) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', `Rollback ${activeDep.service} to ${activeDep.prevVersion}`)) return;

      activeDep.status = 'ROLLED BACK';
      activeDep.postErrPct = activeDep.preErrPct;
      activeDep.postP99Ms = activeDep.preP99Ms;
      activeDep.riskScore = 15;
      activeDep.telemetryCurve = [...activeDep.telemetryCurve.slice(0, 8), activeDep.preErrPct * 1.4, activeDep.preErrPct];

      // Auto-mitigate matching Part 16 Datadog service spike if loaded
      const ddSvc = window.OpsDatadog?.getServiceById?.(activeDep.service);
      if (ddSvc && ddSvc.spiking) {
        ddSvc.spiking = false;
      }

      // Auto-post update to linked Salesforce Case if loaded
      if (activeDep.linkedCaseId && window.OpsTickets?.addFeedEntry) {
        await window.OpsTickets.addFeedEntry(activeDep.linkedCaseId, {
          type: 'chatter',
          body: `⏪ Emergency Rollback executed by ${user.name} via Part 23 Deploy Radar: ${activeDep.service} reverted from ${activeDep.version} → ${activeDep.prevVersion}. Error rate & p99 latency returning to baseline.`
        }).catch(() => {});
      }

      await persist();
      window.OpsGuard?.log('deploy:rollback_executed', `${user.name} rolled back ${activeDep.service} from ${activeDep.version} to ${activeDep.prevVersion}.`, 'warn');
      ctx.toast(`⏪ Rolled back ${activeDep.service} → ${activeDep.prevVersion}! Telemetry recovering.`);
      renderUI(ctx);
    });

    // Feature Flags Tab
    activeContainer.querySelectorAll('[data-kill-flag]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Toggle Runtime Feature Flag'))) return;
        const f = flags.find((x) => x.id === btn.dataset.killFlag);
        if (!f) return;
        if (f.enabled && f.rolloutPct > 0) {
          f.enabled = false;
          f.rolloutPct = 0;
          window.OpsGuard?.log('deploy:flag_killed', `${user.name} triggered KILL-SWITCH on flag ${f.key} (${f.service}).`, 'warn');
          ctx.toast(`⚡ Kill-Switch engaged on ${f.key} → 0% traffic!`);
        } else {
          f.enabled = true;
          f.rolloutPct = 25;
          window.OpsGuard?.log('deploy:flag_enabled', `${user.name} re-enabled flag ${f.key} at 25% canary.`, 'info');
          ctx.toast(`Re-enabled ${f.key} at 25% canary rollout.`);
        }
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-flag-slider]').forEach((sl) => {
      sl.addEventListener('change', async (e) => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Adjust Feature Flag Rollout'))) {
          renderUI(ctx);
          return;
        }
        const f = flags.find((x) => x.id === sl.dataset.flagSlider);
        if (!f) return;
        const pct = Number(e.target.value || 0);
        f.rolloutPct = pct;
        f.enabled = pct > 0;
        await persist();
        window.OpsGuard?.log('deploy:flag_rollout', `${user.name} set flag ${f.key} rollout to ${pct}%.`, 'info');
        ctx.toast(`Updated ${f.key} rollout → ${pct}%.`);
        renderUI(ctx);
      });
    });

    // Webhook Ingest Tab
    activeContainer.querySelectorAll('[data-wh-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = WEBHOOK_PRESETS[btn.dataset.whPreset];
        if (!p) return;
        ui.webhookJson = p.json;
        renderUI(ctx);
      });
    });

    q('depWhArea')?.addEventListener('input', (e) => { ui.webhookJson = e.target.value; });
    q('depOverrideChk')?.addEventListener('change', (e) => {
      if (!canApproveRfc || (window.OpsGuard && !window.OpsGuard.guardAction('cab:approve_rfc', 'Override SLO Feature Freeze'))) {
        e.target.checked = false;
        ui.overrideFreeze = false;
        return;
      }
      ui.overrideFreeze = e.target.checked;
    });

    q('depIngestWhBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Record CI/CD Deployment Webhook'))) return;
      try {
        const payload = JSON.parse(q('depWhArea')?.value || '{}');
        if (!payload.service || !payload.version) {
          throw new Error('Payload requires "service" and "version" fields.');
        }

        const frozen = isServiceFrozen(payload.service);
        const isHotfix = /hotfix|revert|fix/i.test(payload.version) || (canApproveRfc && ui.overrideFreeze);
        if (frozen && !isHotfix) {
          window.OpsGuard?.log('deploy:blocked_by_slo_freeze', `Blocked deployment ${payload.service} ${payload.version} due to Part 21 SLO Feature Freeze.`, 'warn');
          ctx.toast(`❄️ BLOCKED by Part 21 SLO Feature Freeze on ${payload.service}! Enable Team Lead override or mark as hotfix.`, 4200);
          return;
        }

        const prev = deploys.find((d) => d.service === payload.service);
        const rawRisk = Number(payload.riskScore);
        const risk = Math.max(5, Math.min(99, (payload.riskScore !== '' && payload.riskScore != null && Number.isFinite(rawRisk)) ? rawRisk : 30));
        const customCurve = Array.isArray(payload.telemetryCurve) && payload.telemetryCurve.length
          ? payload.telemetryCurve.map((v) => Number.isFinite(Number(v)) ? Number(v) : 0)
          : null;
        const newDep = {
          id: 'DEP-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(100 + Math.random() * 899),
          service: payload.service,
          version: payload.version,
          prevVersion: prev?.version || 'v1.0.0',
          env: payload.env || 'prod-ap-south-1',
          pipeline: payload.pipeline || 'CI/CD Webhook',
          commitSha: payload.commitSha || Math.random().toString(16).slice(2, 9),
          prNumber: payload.prNumber || '#1850',
          author: payload.author || user.name,
          deployedAt: new Date().toISOString(),
          leadTimeMin: 32,
          status: risk >= 75 ? 'CANARY' : 'HEALTHY',
          riskScore: risk,
          preErrPct: prev?.postErrPct ?? 0.25,
          postErrPct: isHotfix ? 0.28 : (risk >= 75 ? 1.8 : 0.22),
          preP99Ms: prev?.postP99Ms ?? 240,
          postP99Ms: isHotfix ? 210 : (risk >= 75 ? 680 : 195),
          linkedCaseId: prev?.linkedCaseId || '',
          linkedCaseNumber: prev?.linkedCaseNumber || '',
          jiraKey: payload.jiraKey || '',
          changeSummary: payload.changeSummary || 'Recorded via CI/CD Deployment Webhook.',
          diffPreview: payload.diffPreview || '+ release.verified: true',
          rollbackCmd: `kubectl -n prod rollout undo deployment/${payload.service}`,
          telemetryCurve: customCurve || (isHotfix ? [6.2, 5.8, 5.1, 4.4, 3.2, 1.4, 0.6, 0.35, 0.29, 0.28] : [0.22, 0.24, 0.21, 0.23, 0.25, 0.24, 0.22, 0.23, 0.21, 0.22])
        };

        deploys.unshift(newDep);
        ui.selectedDeployId = newDep.id;
        ui.tab = 'radar';
        await persist();
        window.OpsGuard?.log('deploy:recorded', `Recorded production release ${newDep.service} ${newDep.version} (${newDep.status}).`, 'info');
        ctx.toast(`🚀 Recorded deployment ${newDep.service} ${newDep.version}!`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Webhook JSON error: ${err.message}`, 3600);
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 23 MANIFEST ID)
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