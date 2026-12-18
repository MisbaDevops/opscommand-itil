/* ==========================================================================
   PART 25: OpsCommand 360 — Known Error Database (KEDB) Vault (Hub 4)
   File: js/itil-kedb-vault.js
   Exposes: window.OpsKEDB (KEDB Store, Symptom Matcher & Deflection Engine)
   Registers: OpsModules.register('itil-kedb-vault', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '25')?.id) ||
    'itil-kedb-vault';
  const VAULT_NS = 'itil_kedb_vault';

  const KEDB_STATUSES = ['Active', 'Under Review', 'Fix Deployed', 'Retired'];
  const AVG_MIN_SAVED_PER_DEFLECTION = 35;

  /* ------------------------------------------------------------------------
     1. SEEDED KNOWN ERROR RECORDS (CORRELATED WITH PARTS 07–24)
     ------------------------------------------------------------------------ */
  function buildSeedEntries() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'KE-0042',
        problemId: 'PRB-1001',
        title: 'Webhook Dispatcher HTTP 504 Storm — HikariCP Pool Exhausted (v4.12.3)',
        service: 'svc-webhook-dispatcher',
        status: 'Active',
        severity: 'P0',
        owner: 'Dayanidhi',
        jiraKey: 'ENG-4419',
        signatures: ['504', 'HikariPool-1', 'Connection is not available', 'CIRCUIT_BREAKER_OPEN', 'v4.12.3', 'webhook'],
        symptoms: 'Payment and settlement webhooks time out after 30,000ms with HTTP 504 from BOM-02 / FRA-01 edge PoPs; HikariCP active connections pinned at 100/100.',
        rootCause: 'Release v4.12.3 lowered hikari.maxPoolSize from 250 to 100 while increasing batchConcurrency to 64, starving DB threads during peak settlement bursts.',
        workaroundInternal: '1. In Part 23 (Deploy Radar), flip kill-switch `webhook.hikari_strict_pool_cap` to 0%.\n2. If 504s persist >2m, execute rollback to v4.12.2:\n   argocd app rollback svc-webhook-dispatcher-prod 4122 --prune\n3. Verify HikariCP pool drops below 65% in Part 16 Datadog Signals.',
        workaroundCustomer: 'Hi there — we have identified the root cause of the intermittent webhook delivery timeouts affecting your endpoint. Our SRE team is rolling back a recent connection-pool configuration change to restore full throughput immediately, and queued webhook events will replay automatically with zero data loss. We will confirm once delivery latency returns to baseline.',
        permanentFix: 'Restore maxPoolSize=250 in v4.12.4-hotfix, deploy PgBouncer transaction pooler in ap-south-1, and add CI config-ratio lint guardrail.',
        deflections: 14,
        helpfulUp: 13,
        helpfulDown: 1,
        verifiedAt: new Date(now - 0.6 * hr).toISOString(),
        updatedAt: new Date(now - 0.6 * hr).toISOString()
      },
      {
        id: 'KE-0043',
        problemId: 'PRB-1002',
        title: 'Okta SCIM New Users Hit SAML HTTP 401 Redirect Loop',
        service: 'svc-sso-gateway',
        status: 'Active',
        severity: 'P1',
        owner: 'Bhavana',
        jiraKey: 'ENG-4398',
        signatures: ['401', 'SAML_NAMEID_FORMAT_MISMATCH', 'Okta', 'SCIM', 'unspecified', 'redirect loop'],
        symptoms: 'Newly SCIM-provisioned users cannot sign in via Okta SSO and bounce in a 302/401 loop on POST /sso/saml/callback, while legacy users log in normally.',
        rootCause: 'v3.9.1 enabled strict SAML NameID format validation (`emailAddress`), rejecting Okta SCIM assertions sent with `urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified`.',
        workaroundInternal: '1. Kill feature flag `saml.enforce_email_nameid_only` in Part 23 (Deploy Radar) for immediate global relief.\n2. Or guide customer Okta Admin: Applications -> OpsCommand -> Sign On -> SAML Settings -> Name ID Format = `EmailAddress`.\n3. Re-test login with SAML Tracer confirming emailAddress claim.',
        workaroundCustomer: 'Hi there — we traced the SSO login 401 error for your newly provisioned hires to a NameID format mismatch in the Okta SAML assertion (`unspecified` vs. `EmailAddress`). As an immediate fix, please set the Name ID Format to **EmailAddress** under your Okta SAML Sign-On settings (or confirm if you would like us to temporarily relax strict validation on your tenant while you update Okta).',
        permanentFix: 'Ship svc-sso-gateway v3.9.2 with soft-fallback NameID parser and structured deprecation telemetry.',
        deflections: 9,
        helpfulUp: 9,
        helpfulDown: 0,
        verifiedAt: new Date(now - 2.2 * hr).toISOString(),
        updatedAt: new Date(now - 2.2 * hr).toISOString()
      },
      {
        id: 'KE-0044',
        problemId: 'PRB-1003',
        title: 'Large UTF-8 CSV Exports (>150k Rows) Fail with HTTP 502 / Pod Exit 137',
        service: 'svc-sf-sync-bridge',
        status: 'Active',
        severity: 'P1',
        owner: 'Misba',
        jiraKey: 'ENG-4382',
        signatures: ['502', 'OOMKilled', 'Exit 137', 'export-csv', 'UTF-8', 'BOM', 'CSV'],
        symptoms: 'GET /v2/reports/export-csv returns HTTP 502 Bad Gateway after ~5 seconds when exporting >150,000 rows; pod sf-sync-export terminates with Exit Code 137.',
        rootCause: 'v2.14.4 UTF-8 BOM fix buffered the entire query result in heap memory instead of chunked streaming, exhausting the 2048Mi container limit.',
        workaroundInternal: '1. Set flag `export.csv_in_memory_buffer` to 0% in Part 23.\n2. If customer needs Nordic/UTF-8 Excel characters urgently, split export into 30-day date ranges (<80k rows per file).\n3. Apply temporary RAM patch to 4096Mi via Part 22 FinOps CLI.',
        workaroundCustomer: 'Hi there — large CSV exports over 150,000 rows are currently hitting a memory ceiling in our export worker. Until our streaming fix lands shortly, splitting the report into 30-day date windows (under 80,000 rows per export) completes cleanly with full UTF-8 Excel formatting. Let us know if you would like us to generate the split files for you directly.',
        permanentFix: 'Refactor ExportWorker to stream 5k-row chunks directly to S3 presigned URLs + route SELECT to rds-pg-replica-01.',
        deflections: 7,
        helpfulUp: 6,
        helpfulDown: 1,
        verifiedAt: new Date(now - 5 * hr).toISOString(),
        updatedAt: new Date(now - 5 * hr).toISOString()
      },
      {
        id: 'KE-0045',
        problemId: '',
        title: 'Legacy Java 8 Clients Fail TLS Handshake (PKIX Path Building Failed)',
        service: 'svc-api-edge',
        status: 'Active',
        severity: 'P2',
        owner: 'Dayanidhi',
        jiraKey: 'ENG-4290',
        signatures: ['PKIX', 'TLS', 'Java 8', 'handshake', 'intermediate CA', 'SSLHandshakeException'],
        symptoms: 'Older Java 8u101–8u181 integration clients throw `SunCertPathBuilderException: unable to find valid certification path` after edge certificate rotation.',
        rootCause: 'Legacy Java 8 JRE truststores lack the newer cross-signed intermediate CA chain used on TLS 1.3 edge endpoints.',
        workaroundInternal: '1. Verify client chain via `openssl s_client -connect legacy-gateway.opscommand.io:443 -showcerts`.\n2. Provide customer the DigiCert/Sectigo intermediate PEM bundle.\n3. Have customer import via `keytool -importcert -alias ops-inter -keystore $JAVA_HOME/jre/lib/security/cacerts -file intermediate.pem`.',
        workaroundCustomer: 'Hi there — the `PKIX path building failed` error occurs because your Java 8 runtime truststore is missing our updated intermediate CA certificate. Importing the attached intermediate `.pem` certificate into your Java `cacerts` keystore (or upgrading to Java 8u301+ / Java 17) resolves the TLS handshake immediately without code changes.',
        permanentFix: 'Maintain dual intermediate chain bundle on legacy-gateway endpoints until customer migrates off Java 8.',
        deflections: 11,
        helpfulUp: 11,
        helpfulDown: 0,
        verifiedAt: new Date(now - 14 * hr).toISOString(),
        updatedAt: new Date(now - 14 * hr).toISOString()
      },
      {
        id: 'KE-0046',
        problemId: '',
        title: 'HTTP 429 Rate-Limit Exceeded on /v2/orders/batch-sync (120 RPM Tier)',
        service: 'svc-api-edge',
        status: 'Active',
        severity: 'P2',
        owner: 'Misba',
        jiraKey: 'ENG-4360',
        signatures: ['429', 'RATE_LIMIT_EXCEEDED', 'Retry-After', 'batch-sync', 'RPM', 'throttle'],
        symptoms: 'Enterprise or Premier Plus customers running seasonal load tests receive HTTP 429 with `Retry-After: 45` on `/v2/orders/batch-sync`.',
        rootCause: 'Default sandbox/standard sliding-window quota is capped at 120 RPM in Redis rate limiter (`redis-rl-bom-01`).',
        workaroundInternal: '1. Confirm customer entitlement (Enterprise 24/7 or Premier Plus) in Part 07.\n2. Submit a temporary 500 RPM quota bump via Part 12 Service Catalog (`CAT-02`).\n3. Share exponential backoff cURL/SDK snippet honoring `Retry-After` header.',
        workaroundCustomer: 'Hi there — your integration is currently hitting the default 120 requests/minute tier ceiling on `/v2/orders/batch-sync`. I have initiated a quota bump to 500 RPM for your account via our Service Catalog, and we recommend honoring the `Retry-After` header with exponential backoff during peak batch jobs.',
        permanentFix: 'Self-service burst quota toggle in customer Admin Portal (planned Q1 2027).',
        deflections: 16,
        helpfulUp: 15,
        helpfulDown: 1,
        verifiedAt: new Date(now - 19 * hr).toISOString(),
        updatedAt: new Date(now - 19 * hr).toISOString()
      },
      {
        id: 'KE-0041',
        problemId: 'PRB-1004',
        title: 'Duplicate Stripe Proration Invoice on Concurrent Webhook Retry (HTTP 409)',
        service: 'svc-billing-stripe',
        status: 'Fix Deployed',
        severity: 'P2',
        owner: 'Misba',
        jiraKey: 'ENG-4345',
        signatures: ['409', 'Stripe', 'duplicate invoice', 'proration', 'idempotency', 'billing_ledger'],
        symptoms: 'Customers upgrading seats during billing cycle receive two proration charges; logs show HTTP 409 on `uniq_idem_key_invoice`.',
        rootCause: 'Pre-v4.6.1 billing worker lacked a database UNIQUE constraint on `idempotency_key` when Stripe delivered concurrent webhook retries.',
        workaroundInternal: '1. Verify duplicate invoice ID in Stripe dashboard.\n2. Submit Credit Memo request in Part 12 Catalog (`CAT-04`) for Team Lead sign-off.\n3. Confirm tenant runs on v4.6.1+ where HTTP 409 retries are safely ignored.',
        workaroundCustomer: 'Hi there — we confirmed a duplicate proration charge caused by a concurrent billing webhook retry. We have already queued a full credit memo for the duplicate invoice with zero impact to your active service, and deployed an idempotency safeguard so this cannot recur.',
        permanentFix: 'Deployed in v4.6.1 (`uniq_idem_key_invoice` Postgres constraint + 24h Stripe dedup window).',
        deflections: 6,
        helpfulUp: 6,
        helpfulDown: 0,
        verifiedAt: new Date(now - 30 * hr).toISOString(),
        updatedAt: new Date(now - 12 * hr).toISOString()
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let entries = buildSeedEntries();
  let pendingPromotions = [];

  const ui = {
    tab: 'vault', // 'vault' | 'matcher' | 'bridge' | 'analytics'
    search: '',
    statusFilter: 'all',
    serviceFilter: 'all',
    selectedId: 'KE-0042',
    applyCaseId: localStorage.getItem('ops360_active_case_id') || '',
    applyMode: 'public', // 'public' | 'chatter'
    matcherCaseId: '',
    matcherText: '',
    showNewModal: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (kedb- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('kedb-styles')) return;
    const style = document.createElement('style');
    style.id = 'kedb-styles';
    style.textContent = `
      .kedb-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .kedb-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .kedb-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .kedb-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .kedb-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .kedb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .kedb-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .kedb-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .kedb-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .kedb-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .kedb-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .kedb-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .kedb-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .kedb-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .kedb-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .kedb-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .kedb-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .kedb-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .kedb-workbench { display: grid; grid-template-columns: 365px minmax(0, 1fr); gap: 18px; align-items: start; }
      .kedb-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .kedb-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .kedb-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .kedb-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .kedb-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .kedb-item.sev-P0 { border-left-color: var(--status-crit); }
      .kedb-item.sev-P1 { border-left-color: var(--status-warn); }
      .kedb-item.st-Fix { border-left-color: var(--status-ok); }
      .kedb-item.st-Retired { border-left-color: var(--text-muted); opacity: 0.72; }

      .kedb-sig-list { display: flex; flex-wrap: wrap; gap: 5px; }
      .kedb-sig {
        padding: 2px 8px; border-radius: 7px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); font-family: var(--font-mono);
        font-size: 11px; color: var(--accent-primary); font-weight: 600;
      }

      .kedb-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 13px; line-height: 1.58;
      }
      .kedb-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 300px; overflow-y: auto;
      }

      .kedb-match-card {
        padding: 16px 18px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--accent-primary);
        display: flex; flex-direction: column; gap: 10px;
      }

      .kedb-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .kedb-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .kedb-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .kedb-input, .kedb-select, .kedb-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .kedb-textarea { min-height: 92px; resize: vertical; line-height: 1.55; }
      .kedb-input:focus, .kedb-select:focus, .kedb-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .kedb-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .kedb-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .kedb-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .kedb-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .kedb-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .kedb-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .kedb-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .kedb-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .kedb-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .kedb-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .kedb-modal-box {
        width: 100%; max-width: 660px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1020px) {
        .kedb-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .kedb-wrap { gap: 14px; }
        .kedb-header { padding: 16px; }
        .kedb-header h2 { font-size: 17px; }
        .kedb-toolbar { width: 100%; }
        .kedb-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .kedb-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .kedb-stat { padding: 13px 14px; }
        .kedb-stat-val { font-size: 20px; }
        .kedb-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .kedb-tabs::-webkit-scrollbar { display: none; }
        .kedb-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .kedb-split, .kedb-form-grid { grid-template-columns: 1fr; }
        .kedb-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE, PART 24 BRIDGE & SMART SYMPTOM MATCHING ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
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

  async function loadPendingPromotions() {
    const collected = [];
    if (window.OpsVault) {
      try {
        const bridged = await window.OpsVault.ns('itil_kedb_bridge').get('promoted_entries');
        if (Array.isArray(bridged)) {
          bridged.forEach((b) => collected.push(b));
        }
      } catch {}
    }

    // Also inspect live Part 24 Problems marked Known Error
    const liveKnown = window.OpsProblems?.getKnownErrors?.() || [];
    liveKnown.forEach((p) => {
      if (!collected.some((x) => x.problemId === p.id)) {
        collected.push({
          kedbId: p.kedbId || `KE-${p.id.replace(/\D+/g, '')}`,
          problemId: p.id,
          title: p.title,
          service: p.service,
          symptoms: p.impactSummary,
          rootCause: p.whys?.[4] || p.whys?.[3] || '',
          workaround: p.workaround,
          permanentFix: p.permanentFix,
          promotedBy: p.owner,
          promotedAt: p.updatedAt
        });
      }
    });

    pendingPromotions = collected.map((item) => ({
      ...item,
      alreadyImported: entries.some((e) => e.id === item.kedbId || (item.problemId && e.problemId === item.problemId))
    }));
  }

  async function hydrate() {
    if (!hydrated) {
      hydrated = true;
      if (window.OpsVault) {
        try {
          const saved = await window.OpsVault.ns(VAULT_NS).get('kedb_entries_v1');
          if (Array.isArray(saved) && saved.length) entries = saved;
        } catch {}
      }
    }
    await loadPendingPromotions();
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('kedb_entries_v1', entries, { pinned: true });
    }
    window.OpsBus?.emit('kedb:updated', {
      total: entries.length,
      active: entries.filter((e) => e.status === 'Active').length,
      deflections: entries.reduce((a, b) => a + Number(b.deflections || 0), 0)
    });
  }

  function scoreSymptomMatches(rawInput) {
    const text = String(rawInput || '').trim().toLowerCase();
    if (!text) return [];
    const tokens = Array.from(new Set(text.split(/[^a-z0-9._-]+/).filter((t) => t.length >= 3)));

    return entries
      .filter((e) => e.status !== 'Retired')
      .map((e) => {
        let score = 0;
        const matchedSigs = [];
        (e.signatures || []).forEach((sig) => {
          if (text.includes(sig.toLowerCase())) {
            score += 28;
            matchedSigs.push(sig);
          }
        });
        if (text.includes(e.service.toLowerCase())) {
          score += 24;
          matchedSigs.push(e.service);
        }
        const corpus = `${e.title} ${e.symptoms} ${e.rootCause}`.toLowerCase();
        tokens.forEach((tok) => {
          if (corpus.includes(tok)) score += 6;
        });
        const confidence = Math.min(99, score);
        return { entry: e, confidence, matchedSigs };
      })
      .filter((m) => m.confidence >= 18)
      .sort((a, b) => b.confidence - a.confidence);
  }

  function buildKedbMarkdown(e) {
    return [
      `# Known Error Record — ${e.id}`,
      `**Title:** ${e.title}`,
      `**Service CI:** \`${e.service}\` | **Status:** ${e.status} | **Severity:** ${e.severity} | **Owner:** ${e.owner}`,
      `**Problem Link:** ${e.problemId || 'None'} | **Jira:** ${e.jiraKey || 'N/A'} | **Deflections:** ${e.deflections}`,
      `**Error Signatures:** ${(e.signatures || []).map((s) => `\`${s}\``).join(', ')}`,
      ``,
      `## Symptoms`,
      e.symptoms,
      ``,
      `## Root Cause`,
      e.rootCause,
      ``,
      `## Internal L2 / SRE Workaround`,
      '```',
      e.workaroundInternal,
      '```',
      ``,
      `## Customer-Safe Response (Salesforce Quick Text)`,
      `> ${e.workaroundCustomer}`,
      ``,
      `## Permanent Fix`,
      e.permanentFix || '_Pending engineering release._'
    ].join('\n');
  }

  const OpsKEDB = {
    async ready() { await hydrate(); return entries.slice(); },
    list: () => entries.slice(),
    getById: (id) => entries.find((e) => e.id === id) || null,
    match: scoreSymptomMatches
  };
  window.OpsKEDB = OpsKEDB;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureTicketsEngine()]);
    if (!activeContainer) return;
    if (window.OpsTickets) await window.OpsTickets.ready();

    const allCases = window.OpsTickets?.list?.() || [];
    const team = getTeamNames();
    const activeEntries = entries.filter((e) => e.status === 'Active');
    const totalDeflections = entries.reduce((a, b) => a + Number(b.deflections || 0), 0);
    const hoursSaved = ((totalDeflections * AVG_MIN_SAVED_PER_DEFLECTION) / 60).toFixed(1);
    const totalUp = entries.reduce((a, b) => a + Number(b.helpfulUp || 0), 0);
    const totalDown = entries.reduce((a, b) => a + Number(b.helpfulDown || 0), 0);
    const successPct = (totalUp + totalDown) ? Math.round((totalUp / (totalUp + totalDown)) * 100) : 100;
    const unimportedCount = pendingPromotions.filter((p) => !p.alreadyImported).length;

    const services = Array.from(new Set(entries.map((e) => e.service))).sort();
    const q = ui.search.trim().toLowerCase();
    const visible = entries.filter((e) => {
      if (ui.statusFilter !== 'all' && e.status !== ui.statusFilter) return false;
      if (ui.serviceFilter !== 'all' && e.service !== ui.serviceFilter) return false;
      if (!q) return true;
      return `${e.id} ${e.title} ${e.service} ${e.symptoms} ${e.rootCause} ${(e.signatures || []).join(' ')} ${e.problemId} ${e.jiraKey}`.toLowerCase().includes(q);
    });

    let activeEntry = entries.find((e) => e.id === ui.selectedId) || visible[0] || entries[0];
    if (activeEntry) ui.selectedId = activeEntry.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="kedb-wrap">
        <!-- HEADER -->
        <section class="kedb-header">
          <div>
            <h2>
              📚 Known Error Database (KEDB) Vault
              <span class="kedb-badge kedb-b-info">HUB 4 • 2/6 LIVE</span>
              <span class="kedb-badge kedb-b-ok">⚡ ${totalDeflections} TICKETS DEFLECTED</span>
            </h2>
            <p>Verified root causes, L2 CLI workarounds, customer-safe Salesforce replies, and real-time symptom matching wired to Part 24 Problem RCA.</p>
          </div>
          <div class="kedb-toolbar">
            <button type="button" class="btn-secondary" id="kedbExportCsvBtn">⬇ Export KB .csv</button>
            <button type="button" class="btn-secondary" id="kedbExportMdBtn" ${!activeEntry ? 'disabled' : ''}>⬇ Export .md</button>
            <button type="button" class="btn-secondary" id="kedbAiTailorBtn" ${ui.aiBusy || !activeEntry ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Polishing...' : '🤖 AI Workaround &amp; KB Brief'}
            </button>
            <button type="button" class="btn-primary" id="kedbNewBtn" ${isReadOnly ? 'disabled' : ''}>+ Log Known Error</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="kedb-stats">
          <div class="kedb-stat">
            <div class="kedb-stat-lbl">Active Known Errors</div>
            <div class="kedb-stat-val" style="color:var(--accent-primary);">${activeEntries.length} / ${entries.length}</div>
            <div class="kedb-stat-sub">${entries.filter((e) => e.status === 'Fix Deployed').length} permanently fixed • ${services.length} services</div>
          </div>
          <div class="kedb-stat">
            <div class="kedb-stat-lbl">Deflections &amp; MTTR Saved</div>
            <div class="kedb-stat-val" style="color:var(--status-ok);">${totalDeflections} (~${hoursSaved}h)</div>
            <div class="kedb-stat-sub">Est. ${AVG_MIN_SAVED_PER_DEFLECTION} min saved per workaround reuse</div>
          </div>
          <div class="kedb-stat">
            <div class="kedb-stat-lbl">Workaround Success Rate</div>
            <div class="kedb-stat-val" style="color:${successPct >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${successPct}%</div>
            <div class="kedb-stat-sub">${totalUp} verified helpful • ${totalDown} failed</div>
          </div>
          <div class="kedb-stat">
            <div class="kedb-stat-lbl">Part 24 Problem Bridge</div>
            <div class="kedb-stat-val" style="color:${unimportedCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${unimportedCount} pending</div>
            <div class="kedb-stat-sub">${pendingPromotions.length} total RCA link(s) detected</div>
          </div>
        </section>

        <!-- AI BRIEF PANEL -->
        ${ui.aiBrief ? `
          <section class="kedb-card">
            <div class="kedb-card-head">
              <span>🤖 AI KEDB &amp; Workaround Assistant <span class="kedb-badge kedb-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="kedb-mini-btn" id="kedbCopyAiBtn">📋 Copy</button>
                <button type="button" class="kedb-mini-btn" id="kedbCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="kedb-card-body">
              <div class="kedb-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="kedb-tabs">
          <button type="button" class="kedb-tab ${ui.tab === 'vault' ? 'active' : ''}" data-kedb-tab="vault">📚 KEDB Vault (${entries.length})</button>
          <button type="button" class="kedb-tab ${ui.tab === 'matcher' ? 'active' : ''}" data-kedb-tab="matcher">🔎 Smart Symptom Matcher</button>
          <button type="button" class="kedb-tab ${ui.tab === 'bridge' ? 'active' : ''}" data-kedb-tab="bridge">🔗 Part 24 Bridge (${unimportedCount} New)</button>
          <button type="button" class="kedb-tab ${ui.tab === 'analytics' ? 'active' : ''}" data-kedb-tab="analytics">📊 Deflection Analytics</button>
        </div>

        ${ui.tab === 'vault' ? renderVaultTab(visible, activeEntry, services, allCases, isReadOnly) : ''}
        ${ui.tab === 'matcher' ? renderMatcherTab(allCases, isReadOnly) : ''}
        ${ui.tab === 'bridge' ? renderBridgeTab(isReadOnly) : ''}
        ${ui.tab === 'analytics' ? renderAnalyticsTab(services, team) : ''}
      </div>

      ${ui.showNewModal ? renderNewEntryModal(team) : ''}
    `;

    wireEvents(ctx, activeEntry, allCases, team, user, isReadOnly);
  }

  function renderVaultTab(visible, activeEntry, services, allCases, isReadOnly) {
    return `
      <div class="kedb-workbench">
        <!-- LEFT: SEARCHABLE KEDB LEDGER -->
        <aside class="kedb-card">
          <div class="kedb-card-head">
            <span>🗂️ Known Errors (${visible.length})</span>
            <button type="button" class="kedb-mini-btn" id="kedbResetBtn" title="Restore demo KEDB">↺</button>
          </div>
          <div class="kedb-card-body" style="gap:10px;">
            <input type="search" id="kedbSearchInp" class="kedb-input" value="${escapeHtml(ui.search)}" placeholder="Search error code (504, 401, PKIX), service..." />
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['all', ...KEDB_STATUSES].map((st) => `
                <button type="button" class="kedb-mini-btn" style="padding:4px 8px;font-size:11px;${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-kedb-st="${escapeHtml(st)}">
                  ${st === 'all' ? 'All' : st}
                </button>
              `).join('')}
            </div>
            <select id="kedbSvcFilterSel" class="kedb-select" style="padding:7px 10px;font-size:12px;">
              <option value="all">All Services (${services.length})</option>
              ${services.map((s) => `<option value="${escapeHtml(s)}" ${ui.serviceFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
            </select>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:610px;overflow-y:auto;">
              ${visible.map((e) => {
                const stTag = e.status.startsWith('Fix') ? 'Fix' : e.status;
                const stCls = e.status === 'Active' ? 'kedb-b-ai' : e.status === 'Fix Deployed' ? 'kedb-b-ok' : e.status === 'Under Review' ? 'kedb-b-warn' : 'kedb-b-muted';
                const sevCls = e.severity === 'P0' ? 'kedb-b-crit' : e.severity === 'P1' ? 'kedb-b-warn' : 'kedb-b-info';
                return `
                  <div class="kedb-item sev-${escapeHtml(e.severity)} st-${escapeHtml(stTag)} ${activeEntry && e.id === activeEntry.id ? 'active' : ''}" data-pick-kedb="${escapeHtml(e.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                      <div style="display:flex;gap:5px;align-items:center;">
                        <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(e.id)}</strong>
                        <span class="kedb-badge ${sevCls}" style="font-size:10px;padding:2px 6px;">${escapeHtml(e.severity)}</span>
                      </div>
                      <span class="kedb-badge ${stCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(e.status)}</span>
                    </div>
                    <strong style="font-size:13px;line-height:1.35;">${escapeHtml(e.title)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:6px;">
                      <code>${escapeHtml(e.service)}</code>
                      <span>⚡ ${e.deflections} deflected</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">No Known Errors match filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: KNOWN ERROR RUNBOOK & SALESFORCE DEFLECTION STUDIO -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeEntry ? `
            <section class="kedb-card">
              <div class="kedb-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeEntry.id)} — <code>${escapeHtml(activeEntry.service)}</code></span>
                  ${activeEntry.problemId ? `<span class="kedb-badge kedb-b-info">🔍 ${escapeHtml(activeEntry.problemId)}</span>` : ''}
                  ${activeEntry.jiraKey ? `<span class="kedb-badge kedb-b-muted">${escapeHtml(activeEntry.jiraKey)}</span>` : ''}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                  <select id="kedbStatusSel" class="kedb-select" style="width:auto;padding:5px 10px;font-size:12px;" ${isReadOnly ? 'disabled' : ''}>
                    ${KEDB_STATUSES.map((st) => `<option value="${escapeHtml(st)}" ${activeEntry.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                  </select>
                  ${activeEntry.problemId ? `<button type="button" class="kedb-mini-btn" id="kedbJumpPrbBtn">🔍 Open Part 24 RCA</button>` : ''}
                </div>
              </div>
              <div class="kedb-card-body">
                <div>
                  <h3 style="margin:0 0 8px;font-size:17px;">${escapeHtml(activeEntry.title)}</h3>
                  <div class="kedb-sig-list">
                    ${(activeEntry.signatures || []).map((s) => `<span class="kedb-sig">${escapeHtml(s)}</span>`).join('')}
                  </div>
                </div>

                <!-- Symptoms & Root Cause -->
                <div class="kedb-split">
                  <div class="kedb-box">
                    <strong style="display:block;font-size:11.5px;text-transform:uppercase;color:var(--text-muted);margin-bottom:5px;">🩺 Observed Symptoms</strong>
                    ${escapeHtml(activeEntry.symptoms)}
                  </div>
                  <div class="kedb-box">
                    <strong style="display:block;font-size:11.5px;text-transform:uppercase;color:var(--text-muted);margin-bottom:5px;">🧬 Verified Root Cause</strong>
                    ${escapeHtml(activeEntry.rootCause)}
                  </div>
                </div>

                <!-- L2 Internal Workaround -->
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">🛠️ Internal L2 / SRE Workaround &amp; CLI Steps</strong>
                    <button type="button" class="kedb-mini-btn" id="kedbCopyIntBtn">📋 Copy Internal Steps</button>
                  </div>
                  <div class="kedb-code-box">${escapeHtml(activeEntry.workaroundInternal)}</div>
                </div>

                <!-- Customer-Safe Salesforce Quick Text -->
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:13px;">💬 Customer-Safe Workaround (Salesforce Quick Text)</strong>
                    <button type="button" class="kedb-mini-btn" id="kedbCopyCustBtn">📋 Copy Customer Reply</button>
                  </div>
                  <div class="kedb-box" style="border-left:3px solid var(--status-ok);">${escapeHtml(activeEntry.workaroundCustomer)}</div>
                </div>

                <!-- Permanent Fix Status -->
                <div class="kedb-box" style="background:rgba(14,165,233,0.08);border-color:rgba(14,165,233,0.28);">
                  <strong style="font-size:12px;">🔧 Permanent Engineering Fix:</strong>
                  <span style="color:var(--text-secondary);"> ${escapeHtml(activeEntry.permanentFix || 'Tracking under engineering backlog.')}</span>
                </div>

                <!-- 1-CLICK APPLY TO SALESFORCE CASE BAR -->
                <div style="padding:13px 15px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-strong);display:flex;flex-direction:column;gap:10px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                    <strong style="font-size:13px;">⚡ Apply Workaround Directly to Active Salesforce Case</strong>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <button type="button" class="kedb-mini-btn" data-vote="up" title="Workaround resolved case">👍 Worked (${activeEntry.helpfulUp})</button>
                      <button type="button" class="kedb-mini-btn" data-vote="down" title="Workaround did not help">👎 Failed (${activeEntry.helpfulDown})</button>
                    </div>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                    <select id="kedbApplyCaseSel" class="kedb-select" style="flex:1;min-width:220px;" ${isReadOnly ? 'disabled' : ''}>
                      ${allCases.length ? allCases.map((c) => `
                        <option value="${escapeHtml(c.id)}" ${ui.applyCaseId === c.id ? 'selected' : ''}>
                          #${escapeHtml(c.caseNumber)} [${escapeHtml(c.priority)}] ${escapeHtml(c.accountName)} — ${escapeHtml((c.subject || '').slice(0, 42))}
                        </option>
                      `).join('') : '<option value="">No Part 07 Cases Loaded</option>'}
                    </select>
                    <select id="kedbApplyModeSel" class="kedb-select" style="width:auto;" ${isReadOnly ? 'disabled' : ''}>
                      <option value="public" ${ui.applyMode === 'public' ? 'selected' : ''}>📧 Post Customer Reply</option>
                      <option value="chatter" ${ui.applyMode === 'chatter' ? 'selected' : ''}>🔒 Post Internal CLI Note</option>
                    </select>
                    <button type="button" class="btn-primary" id="kedbApplyCaseBtn" ${isReadOnly || !allCases.length ? 'disabled' : ''}>🚀 Post &amp; Count Deflection</button>
                  </div>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderMatcherTab(allCases, isReadOnly) {
    const matches = scoreSymptomMatches(ui.matcherText);
    return `
      <section class="kedb-card">
        <div class="kedb-card-head">
          <span>🔎 Smart Symptom-to-KEDB Matcher</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="kedbMatchCaseSel" class="kedb-select" style="width:auto;min-width:250px;padding:6px 10px;font-size:12px;">
              <option value="">⚡ Load Symptoms from Salesforce Case...</option>
              ${allCases.map((c) => `<option value="${escapeHtml(c.id)}" ${ui.matcherCaseId === c.id ? 'selected' : ''}>#${escapeHtml(c.caseNumber)} — ${escapeHtml(c.accountName)} (${escapeHtml(c.priority)})</option>`).join('')}
            </select>
            <button type="button" class="kedb-mini-btn" id="kedbAiMatchBtn" ${ui.aiBusy || !ui.matcherText.trim() ? 'disabled' : ''}>🤖 AI Deep Match</button>
          </div>
        </div>
        <div class="kedb-card-body">
          <textarea id="kedbMatchArea" class="kedb-textarea" placeholder="Paste customer error message, HTTP status (e.g. 504 HikariPool, 401 SAML_NAMEID_FORMAT_MISMATCH, 502 Exit 137, PKIX Java 8), or pick a live Salesforce Case above...">${escapeHtml(ui.matcherText)}</textarea>

          ${ui.matcherText.trim() ? (matches.length ? `
            <div style="display:flex;flex-direction:column;gap:12px;">
              <strong style="font-size:13px;">🎯 Top Matching Known Errors (${matches.length} found)</strong>
              ${matches.map((m) => `
                <article class="kedb-match-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                      <strong>${escapeHtml(m.entry.id)}</strong>
                      <span class="kedb-badge ${m.confidence >= 60 ? 'kedb-b-ok' : 'kedb-b-warn'}">${m.confidence}% MATCH</span>
                      <span class="kedb-badge kedb-b-muted">${escapeHtml(m.entry.service)}</span>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="kedb-mini-btn" data-open-kedb="${escapeHtml(m.entry.id)}">📖 Open Runbook</button>
                      ${!isReadOnly && ui.matcherCaseId ? `<button type="button" class="btn-primary" style="padding:5px 11px;font-size:12px;" data-quick-apply="${escapeHtml(m.entry.id)}">📧 Post to Case</button>` : ''}
                    </div>
                  </div>
                  <strong style="font-size:14.5px;">${escapeHtml(m.entry.title)}</strong>
                  <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(m.entry.workaroundCustomer)}</div>
                  ${m.matchedSigs.length ? `<div class="kedb-sig-list">${m.matchedSigs.map((s) => `<span class="kedb-sig">✓ ${escapeHtml(s)}</span>`).join('')}</div>` : ''}
                </article>
              `).join('')}
            </div>
          ` : `
            <div style="text-align:center;padding:24px;color:var(--text-muted);font-size:13px;">
              No exact KEDB signature match found yet. Click <strong>🤖 AI Deep Match</strong> above or log a new Known Error.
            </div>
          `) : `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;color:var(--text-secondary);">
              <span>Quick test queries:</span>
              <button type="button" class="kedb-mini-btn" data-sample-q="HikariPool-1 504 timeout on webhook dispatch">504 HikariCP Storm</button>
              <button type="button" class="kedb-mini-btn" data-sample-q="Okta SCIM user getting 401 SAML_NAMEID_FORMAT_MISMATCH">Okta 401 SAML Loop</button>
              <button type="button" class="kedb-mini-btn" data-sample-q="Java 8 client throwing PKIX SSLHandshakeException">Java 8 PKIX TLS</button>
              <button type="button" class="kedb-mini-btn" data-sample-q="CSV export returning 502 Exit 137 OOMKilled">CSV 502 OOM</button>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderBridgeTab(isReadOnly) {
    return `
      <section class="kedb-card">
        <div class="kedb-card-head">
          <span>🔗 Part 24 Problem Management → KEDB Promotion Queue (${pendingPromotions.length})</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="kedb-mini-btn" id="kedbRefreshBridgeBtn">🔄 Refresh Bridge</button>
            <button type="button" class="kedb-mini-btn" id="kedbOpenPart24Btn">🔍 Open Part 24 Studio</button>
          </div>
        </div>
        <div class="kedb-card-body">
          ${pendingPromotions.length ? pendingPromotions.map((p, idx) => `
            <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <div style="flex:1;min-width:240px;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                  <strong>${escapeHtml(p.kedbId)}</strong>
                  <span class="kedb-badge kedb-b-info">From ${escapeHtml(p.problemId)}</span>
                  <span class="kedb-badge kedb-b-muted">${escapeHtml(p.service)}</span>
                  <span class="kedb-badge ${p.alreadyImported ? 'kedb-b-ok' : 'kedb-b-warn'}">${p.alreadyImported ? '✓ SYNCED IN VAULT' : 'READY TO IMPORT'}</span>
                </div>
                <strong style="font-size:14px;display:block;margin-bottom:3px;">${escapeHtml(p.title)}</strong>
                <div style="font-size:12px;color:var(--text-secondary);">Workaround: ${escapeHtml((p.workaround || 'None documented').slice(0, 140))}</div>
              </div>
              <div>
                ${p.alreadyImported
                  ? `<button type="button" class="kedb-mini-btn" data-sync-promo="${idx}" ${isReadOnly ? 'disabled' : ''}>↻ Refresh Record</button>`
                  : `<button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-sync-promo="${idx}" ${isReadOnly ? 'disabled' : ''}>📥 Publish to KEDB Vault</button>`}
              </div>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">
              No pending promotions from Part 24. Open <strong>Part 24 (Problem Mgmt &amp; 5-Whys RCA)</strong> and click <strong>📚 Promote to KEDB</strong> on any Problem to push it here automatically.
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderAnalyticsTab(services, team) {
    const byDeflection = entries.slice().sort((a, b) => b.deflections - a.deflections);
    const maxDef = Math.max(1, ...byDeflection.map((e) => e.deflections));

    const svcStats = services.map((svc) => {
      const list = entries.filter((e) => e.service === svc);
      const defs = list.reduce((a, b) => a + Number(b.deflections || 0), 0);
      return { svc, count: list.length, defs };
    }).sort((a, b) => b.defs - a.defs);
    const maxSvcDef = Math.max(1, ...svcStats.map((s) => s.defs));

    return `
      <div class="kedb-split">
        <section class="kedb-card">
          <div class="kedb-card-head">
            <span>🏆 Top Deflected Known Errors (MTTR Saved)</span>
            <span class="kedb-badge kedb-b-ok">35m / Deflection</span>
          </div>
          <div class="kedb-card-body">
            ${byDeflection.map((e) => {
              const pct = Math.max(6, Math.round((e.deflections / maxDef) * 100));
              const hrs = ((e.deflections * AVG_MIN_SAVED_PER_DEFLECTION) / 60).toFixed(1);
              return `
                <div class="kedb-bar-row">
                  <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;flex-wrap:wrap;">
                    <strong>${escapeHtml(e.id)} — ${escapeHtml(e.title.slice(0, 44))}</strong>
                    <span style="font-family:var(--font-mono);color:var(--status-ok);font-weight:700;">${e.deflections} (~${hrs}h)</span>
                  </div>
                  <div class="kedb-bar-track"><div class="kedb-bar-fill" style="width:${pct}%;background:var(--accent-gradient);"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="kedb-card">
          <div class="kedb-card-head">
            <span>🧩 Deflections by Service CI &amp; Ownership</span>
            <span class="kedb-badge kedb-b-info">${services.length} Services</span>
          </div>
          <div class="kedb-card-body">
            ${svcStats.map((s) => {
              const pct = Math.max(8, Math.round((s.defs / maxSvcDef) * 100));
              return `
                <div class="kedb-bar-row">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                    <code>${escapeHtml(s.svc)}</code>
                    <span style="font-family:var(--font-mono);">${s.count} KEDB • <strong>${s.defs} deflected</strong></span>
                  </div>
                  <div class="kedb-bar-track"><div class="kedb-bar-fill" style="width:${pct}%;background:var(--status-ok);"></div></div>
                </div>
              `;
            }).join('')}

            <div style="padding-top:8px;border-top:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;gap:8px;">
              ${team.map((name) => {
                const owned = entries.filter((e) => e.owner.toLowerCase() === name.toLowerCase()).length;
                return `<span class="kedb-badge kedb-b-muted">👤 ${escapeHtml(name)}: ${owned} KEDB article(s)</span>`;
              }).join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderNewEntryModal(team) {
    return `
      <div class="modal-backdrop" id="kedbModalBackdrop">
        <div class="kedb-modal-box">
          <div class="kedb-card-head">
            <span>+ Publish New Known Error (KEDB) Article</span>
            <button type="button" class="icon-btn" id="kedbCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Known Error Title *</label>
              <input type="text" id="kedbNTitle" class="kedb-input" placeholder="e.g. Redis Cluster Failover 503 During Key Rotation" />
            </div>
            <div class="kedb-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service CI *</label>
                <input type="text" id="kedbNSvc" class="kedb-input" value="svc-api-edge" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Severity &amp; Owner</label>
                <div style="display:flex;gap:8px;">
                  <select id="kedbNSev" class="kedb-select" style="width:92px;">
                    <option value="P0">P0</option>
                    <option value="P1" selected>P1</option>
                    <option value="P2">P2</option>
                  </select>
                  <select id="kedbNOwner" class="kedb-select" style="flex:1;">
                    ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Error Signatures / Keywords (comma-separated)</label>
              <input type="text" id="kedbNSigs" class="kedb-input" style="font-family:var(--font-mono);" placeholder="e.g. 503, REDIS_READONLY, failover, ECONNRESET" />
            </div>
            <div class="kedb-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Symptoms *</label>
                <textarea id="kedbNSymp" class="kedb-textarea" placeholder="What customers and Datadog monitors observe..."></textarea>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Verified Root Cause *</label>
                <textarea id="kedbNRoot" class="kedb-textarea" placeholder="Underlying bug, config, or limit..."></textarea>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Internal L2 / SRE CLI Workaround *</label>
              <textarea id="kedbNInt" class="kedb-textarea" style="font-family:var(--font-mono);" placeholder="1. Run command or flip flag..."></textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Customer-Safe Reply (Salesforce Quick Text)</label>
              <textarea id="kedbNCust" class="kedb-textarea" placeholder="Empathetic, clear workaround message safe to send to customers..."></textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="kedbCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="kedbSaveNewBtn">Publish to KEDB</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  async function postWorkaroundToCase(entry, caseId, mode, ctx, user) {
    if (!entry || !caseId || !window.OpsTickets) return;
    const targetCase = window.OpsTickets.getById?.(caseId);
    if (!targetCase) { ctx.toast('Selected Salesforce Case not found.'); return; }

    const body = mode === 'public'
      ? `${entry.workaroundCustomer}\n\n[Ref: Known Error ${entry.id}]`
      : `[KEDB ${entry.id} INTERNAL RUNBOOK APPLIED by ${user.name}]\n${entry.workaroundInternal}`;

    await window.OpsTickets.addFeedEntry(caseId, { type: mode, body });
    entry.deflections = Number(entry.deflections || 0) + 1;
    entry.helpfulUp = Number(entry.helpfulUp || 0) + 1;
    entry.updatedAt = new Date().toISOString();
    await persist();

    window.OpsGuard?.log('kedb:applied_to_case', `Applied Known Error ${entry.id} (${mode}) to Salesforce Case #${targetCase.caseNumber}.`, 'info');
    ctx.toast(`🚀 Posted ${entry.id} workaround to Case #${targetCase.caseNumber} (+1 Deflection)!`);
  }

  function wireEvents(ctx, activeEntry, allCases, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-kedb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.kedbTab; renderUI(ctx); });
    });

    // Header Actions
    q('kedbNewBtn')?.addEventListener('click', () => {
      if (isReadOnly) return;
      ui.showNewModal = true;
      renderUI(ctx);
    });

    q('kedbExportMdBtn')?.addEventListener('click', () => {
      if (!activeEntry) return;
      downloadFile(buildKedbMarkdown(activeEntry), `${activeEntry.id}-known-error.md`, 'text/markdown');
      ctx.toast(`Exported ${activeEntry.id} Markdown runbook.`);
    });

    q('kedbExportCsvBtn')?.addEventListener('click', () => {
      const head = 'KEDB ID,Problem ID,Title,Service,Status,Severity,Owner,Signatures,Deflections,Helpful Up,Permanent Fix\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = entries.map((e) => [
        e.id, e.problemId, e.title, e.service, e.status, e.severity,
        e.owner, (e.signatures || []).join(' | '), e.deflections, e.helpfulUp, e.permanentFix
      ].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-kedb-knowledge-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${entries.length} Known Error articles to Salesforce KB CSV.`);
    });

    q('kedbAiTailorBtn')?.addEventListener('click', async () => {
      if (!activeEntry) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        ui.aiBrief = await window.OpsAI.ask({
          task: 'tone_rewrite',
          prompt: `Act as a Principal Support Knowledge Architect for OpsCommand 360. Review Known Error ${activeEntry.id} (${activeEntry.title} on ${activeEntry.service}).\n\nRoot Cause: ${activeEntry.rootCause}\nInternal Workaround: ${activeEntry.workaroundInternal}\nCustomer Reply: ${activeEntry.workaroundCustomer}\n\nProvide: (1) A crisp Public Help-Center FAQ summary (3 bullets), (2) A Slack #incident-updates 2-line L2 alert snippet, and (3) Any missing verification check before closing deflected cases.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('kedbCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI KEDB Brief.');
    });
    q('kedbCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Vault Tab Controls
    q('kedbSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#kedbSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-kedb-st]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.kedbSt; renderUI(ctx); });
    });

    q('kedbSvcFilterSel')?.addEventListener('change', (e) => { ui.serviceFilter = e.target.value; renderUI(ctx); });

    q('kedbResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default Known Error Database'))) return;
      entries = buildSeedEntries();
      ui.selectedId = entries[0].id;
      await persist();
      ctx.toast('Restored default Known Error Database.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-kedb]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedId = el.dataset.pickKedb; renderUI(ctx); });
    });

    q('kedbStatusSel')?.addEventListener('change', async (e) => {
      if (!activeEntry || isReadOnly) return;
      activeEntry.status = e.target.value;
      activeEntry.updatedAt = new Date().toISOString();
      await persist();
      window.OpsGuard?.log('kedb:status_changed', `Set Known Error ${activeEntry.id} status → ${activeEntry.status}.`, 'info');
      ctx.toast(`${activeEntry.id} status updated to ${activeEntry.status}.`);
      renderUI(ctx);
    });

    q('kedbJumpPrbBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '24')?.id || 'itil-problem-rca';
      window.OpsModules?.open(id);
    });

    q('kedbCopyIntBtn')?.addEventListener('click', () => {
      if (!activeEntry) return;
      navigator.clipboard?.writeText(activeEntry.workaroundInternal);
      ctx.toast(`Copied internal CLI steps for ${activeEntry.id}.`);
    });

    q('kedbCopyCustBtn')?.addEventListener('click', () => {
      if (!activeEntry) return;
      navigator.clipboard?.writeText(activeEntry.workaroundCustomer);
      ctx.toast(`Copied customer-safe Salesforce Quick Text for ${activeEntry.id}.`);
    });

    activeContainer.querySelectorAll('[data-vote]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!activeEntry || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Vote on KEDB Workaround Helpfulness'))) return;
        if (btn.dataset.vote === 'up') {
          activeEntry.helpfulUp = Number(activeEntry.helpfulUp || 0) + 1;
          ctx.toast(`Marked ${activeEntry.id} workaround as helpful!`);
        } else {
          activeEntry.helpfulDown = Number(activeEntry.helpfulDown || 0) + 1;
          ctx.toast(`Logged workaround gap on ${activeEntry.id} for Problem Manager review.`);
        }
        await persist();
        renderUI(ctx);
      });
    });

    q('kedbApplyCaseSel')?.addEventListener('change', (e) => { ui.applyCaseId = e.target.value; });
    q('kedbApplyModeSel')?.addEventListener('change', (e) => { ui.applyMode = e.target.value; });

    q('kedbApplyCaseBtn')?.addEventListener('click', async () => {
      if (!activeEntry || isReadOnly) return;
      const cid = q('kedbApplyCaseSel')?.value || allCases[0]?.id;
      const mode = q('kedbApplyModeSel')?.value || 'public';
      await postWorkaroundToCase(activeEntry, cid, mode, ctx, user);
      renderUI(ctx);
    });

    // Smart Matcher Tab
    q('kedbMatchCaseSel')?.addEventListener('change', (e) => {
      ui.matcherCaseId = e.target.value;
      const found = window.OpsTickets?.getById?.(e.target.value);
      if (found) {
        ui.matcherText = `[${found.priority} | ${found.cmdbCi || found.queue}] ${found.subject}\n${found.description || ''}`;
      }
      renderUI(ctx);
    });

    q('kedbMatchArea')?.addEventListener('input', (e) => {
      ui.matcherText = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#kedbMatchArea');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-sample-q]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.matcherText = btn.dataset.sampleQ; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-open-kedb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.selectedId = btn.dataset.openKedb;
        ui.tab = 'vault';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-quick-apply]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || !ui.matcherCaseId) return;
        const entry = entries.find((e) => e.id === btn.dataset.quickApply);
        await postWorkaroundToCase(entry, ui.matcherCaseId, 'public', ctx, user);
        renderUI(ctx);
      });
    });

    q('kedbAiMatchBtn')?.addEventListener('click', async () => {
      if (!ui.matcherText.trim()) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const catalog = entries.map((e) => `${e.id} [${e.service} | ${e.status}]: ${e.title} | Sigs: ${(e.signatures || []).join(', ')}`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Match these incoming support symptoms against our KEDB catalog:\n\nINCOMING SYMPTOMS:\n${ui.matcherText}\n\nKEDB CATALOG:\n${catalog}\n\nIdentify the best matching KEDB ID (or state if this is a net-new issue), explain why in 2 lines, and draft a tailored customer workaround message.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    // Part 24 Bridge Tab
    q('kedbRefreshBridgeBtn')?.addEventListener('click', async () => {
      await loadPendingPromotions();
      ctx.toast(`Checked Part 24 Problem Bridge (${pendingPromotions.length} linked record(s)).`);
      renderUI(ctx);
    });

    q('kedbOpenPart24Btn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '24')?.id || 'itil-problem-rca';
      window.OpsModules?.open(id);
    });

    activeContainer.querySelectorAll('[data-sync-promo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const p = pendingPromotions[Number(btn.dataset.syncPromo)];
        if (!p) return;
        const existing = entries.find((e) => e.id === p.kedbId || (p.problemId && e.problemId === p.problemId));
        if (existing) {
          existing.title = p.title || existing.title;
          existing.symptoms = p.symptoms || existing.symptoms;
          existing.rootCause = p.rootCause || existing.rootCause;
          existing.workaroundInternal = p.workaround || existing.workaroundInternal;
          existing.permanentFix = p.permanentFix || existing.permanentFix;
          existing.updatedAt = new Date().toISOString();
          ui.selectedId = existing.id;
        } else {
          const created = {
            id: p.kedbId || `KE-${String(47 + entries.length).padStart(4, '0')}`,
            problemId: p.problemId || '',
            title: p.title || 'Promoted Known Error',
            service: p.service || 'svc-core-api',
            status: 'Active',
            severity: 'P1',
            owner: p.promotedBy || user.name,
            jiraKey: '',
            signatures: [p.service || 'error', p.problemId || 'rca'],
            symptoms: p.symptoms || 'Promoted from Part 24 Problem Management.',
            rootCause: p.rootCause || 'See linked Part 24 5-Whys RCA.',
            workaroundInternal: p.workaround || 'Document internal CLI steps here.',
            workaroundCustomer: `Hi there — our engineering team has confirmed this as a Known Error (${p.kedbId || 'KEDB'}). Workaround: ${p.workaround || 'Our team is actively applying a mitigation.'}`,
            permanentFix: p.permanentFix || '',
            deflections: 0,
            helpfulUp: 1,
            helpfulDown: 0,
            verifiedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };
          entries.unshift(created);
          ui.selectedId = created.id;
        }
        await persist();
        await loadPendingPromotions();
        ui.tab = 'vault';
        window.OpsGuard?.log('kedb:synced_from_problem', `Published/synced Known Error ${ui.selectedId} from Part 24 (${p.problemId}).`, 'info');
        ctx.toast(`📚 Published ${ui.selectedId} into KEDB Vault!`);
        renderUI(ctx);
      });
    });

    // New Known Error Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('kedbCloseModalBtn')?.addEventListener('click', closeMod);
    q('kedbCancelModalBtn')?.addEventListener('click', closeMod);
    q('kedbModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'kedbModalBackdrop') closeMod(); });

    q('kedbSaveNewBtn')?.addEventListener('click', async () => {
      const title = (q('kedbNTitle')?.value || '').trim();
      const symptoms = (q('kedbNSymp')?.value || '').trim();
      const rootCause = (q('kedbNRoot')?.value || '').trim();
      const workInt = (q('kedbNInt')?.value || '').trim();
      if (!title || !symptoms || !rootCause || !workInt) {
        ctx.toast('Title, Symptoms, Root Cause, and Internal Workaround are required.');
        return;
      }
      const sigs = (q('kedbNSigs')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      const svc = (q('kedbNSvc')?.value || 'svc-core-api').trim();
      const created = {
        id: 'KE-' + String(47 + entries.length).padStart(4, '0'),
        problemId: '',
        title,
        service: svc,
        status: 'Active',
        severity: q('kedbNSev')?.value || 'P1',
        owner: q('kedbNOwner')?.value || user.name,
        jiraKey: '',
        signatures: sigs.length ? sigs : [svc],
        symptoms,
        rootCause,
        workaroundInternal: workInt,
        workaroundCustomer: (q('kedbNCust')?.value || '').trim() || `We have identified this known issue on ${svc} and are applying a verified workaround while our engineering team finalizes the permanent fix.`,
        permanentFix: 'Tracked in engineering backlog.',
        deflections: 0,
        helpfulUp: 1,
        helpfulDown: 0,
        verifiedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      entries.unshift(created);
      await persist();
      window.OpsGuard?.log('kedb:created', `Published new Known Error ${created.id}: ${created.title}.`, 'info');
      ui.showNewModal = false;
      ui.selectedId = created.id;
      ui.tab = 'vault';
      ctx.toast(`Published Known Error ${created.id}!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 25 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        window.OpsBus.on('problem:promoted_to_kedb', async () => {
          await loadPendingPromotions();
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