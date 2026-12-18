/* ==========================================================================
   PART 41: OpsCommand 360 — Dual-Track KB & SOP Studio (Hub 7: 1/5)
   File: js/kb-sop-studio.js
   Exposes: window.OpsKB (Dual-Track Store, Leak Guard, SOP Runner & RAG Feed)
   Registers: OpsModules.register('kb-sop-studio', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '41')?.id) ||
    'kb-sop-studio';
  const VAULT_NS = 'kb_sop_studio';

  const KB_STATUSES = ['Draft', 'Peer Review', 'Published', 'Needs Refresh'];
  const KB_CATEGORIES = [
    'Runbook / SOP',
    'Troubleshooting',
    'IAM & SSO',
    'Security & TLS',
    'Billing & Quotas',
    'Onboarding'
  ];

  // Leakage guard patterns that must NEVER appear in Customer-Facing Public KB (Track B)
  const PUBLIC_LEAK_RULES = [
    { label: 'CLI / K8s Command',    re: /\b(kubectl|argocd|helm|aws\s+rds|keytool\s+-import|psql|ssh\s+)\b/i },
    { label: 'Internal Infra Host',  re: /\b(rds-pg-[a-z0-9-]+|redis-rl-[a-z0-9-]+|eks-prod-[a-z0-9-]+|ec2-ops-[a-z0-9-]+|BOM-02|FRA-01)\b/i },
    { label: 'Internal Jira / Flag', re: /\b(ENG-\d+|OPS-\d+|HikariPool-\d+|webhook\.hikari_|saml\.enforce_|export\.csv_in_memory)\b/i },
    { label: 'Secret / Token',       re: /(Bearer\s+[A-Za-z0-9._-]{8,}|sk-[A-Za-z0-9_-]{8,})/i },
    { label: 'Internal Email / IP',  re: /\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}|[a-z0-9._%+-]+@opscommand\.internal)\b/i }
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED DUAL-TRACK KB & SOP ARTICLES (READY FOR PART 42 RAG INDEXING)
     ------------------------------------------------------------------------ */
  function buildSeedArticles() {
    const now = Date.now();
    const day = 86400 * 1000;
    return [
      {
        id: 'KB-101',
        title: 'Webhook Delivery HTTP 504 Timeouts & Connection Pool Recovery',
        service: 'svc-webhook-dispatcher',
        category: 'Runbook / SOP',
        status: 'Published',
        version: 'v2.1',
        owner: 'Dayanidhi',
        reviewer: 'Misba',
        linkedRef: 'KE-0042 / PRB-1001',
        tags: ['504', 'webhook', 'hikaricp', 'timeout', 'rollback', 'dlq'],
        views: 184,
        deflections: 22,
        helpfulUp: 21,
        helpfulDown: 1,
        lastVerifiedAt: new Date(now - 2 * day).toISOString(),
        updatedAt: new Date(now - 2 * day).toISOString(),
        internalSop: [
          '1. Confirm 5xx spike (>2%) and HikariCP active connections pinned at 100% in Part 16 Datadog Signals (`svc-webhook-dispatcher`).',
          '2. Inspect latest deployment commit in Part 23 Deploy Radar; verify `hikari.maxPoolSize` >= `batchConcurrency * 3`.',
          '3. Immediate Mitigation: Flip runtime kill-switch `webhook.hikari_strict_pool_cap` to `0%` in Part 23.',
          '4. If HTTP 504 persists >2 minutes, execute ArgoCD rollback:\n   `argocd app rollback svc-webhook-dispatcher-prod 4122 --prune`',
          '5. Verify p99 latency drops below 450ms and confirm zero dead-letter queue (DLQ) drops before posting customer recovery update.',
          '6. Link Case to `PRB-1001` and log deflection under `KE-0042`.'
        ].join('\n'),
        publicKb: [
          '### Why Am I Seeing Intermittent Webhook 504 Timeouts?',
          'During peak payment settlement windows, downstream webhook delivery can occasionally experience elevated latency or HTTP 504 gateway timeouts.',
          '',
          '### Are Any Webhook Events Lost?',
          '**No.** Every failed webhook attempt is automatically persisted in our durable retry queue and replayed with exponential backoff once connectivity normalizes.',
          '',
          '### Recommended Customer Checks',
          '1. Ensure your webhook receiver returns an HTTP `200–204` status within **5 seconds** (offload heavy DB writes to an async worker).',
          '2. Implement idempotency checks using the `X-Ops-Delivery-Id` header so automatic retries are safely deduplicated.',
          '3. Check our live Statuspage for active regional maintenance notices; if timeouts persist for more than 10 minutes, open a Priority Support Case with two sample Delivery IDs.'
        ].join('\n'),
        changelog: [
          { ver: 'v2.1', at: new Date(now - 2 * day).toISOString(), by: 'Dayanidhi', note: 'Added ArgoCD rollback verification step and idempotency header note.' },
          { ver: 'v2.0', at: new Date(now - 14 * day).toISOString(), by: 'Misba', note: 'Split Internal CLI commands from Customer Public Help Center guide.' }
        ]
      },
      {
        id: 'KB-102',
        title: 'Resolving Okta SCIM SAML 2.0 HTTP 401 Login Redirect Loops',
        service: 'svc-sso-gateway',
        category: 'IAM & SSO',
        status: 'Published',
        version: 'v1.4',
        owner: 'Bhavana',
        reviewer: 'Dayanidhi',
        linkedRef: 'KE-0043 / PRB-1002',
        tags: ['okta', 'saml', 'scim', '401', 'sso', 'nameid'],
        views: 146,
        deflections: 17,
        helpfulUp: 16,
        helpfulDown: 0,
        lastVerifiedAt: new Date(now - 3 * day).toISOString(),
        updatedAt: new Date(now - 3 * day).toISOString(),
        internalSop: [
          '1. Request a SAML Tracer capture (or HAR file scrubbed in Part 15) from the affected newly provisioned user.',
          '2. Check `POST /sso/saml/callback` logs in Part 17 Log Clusterer for `SAML_NAMEID_FORMAT_MISMATCH`.',
          '3. Verify whether the assertion sends `urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified` instead of `emailAddress`.',
          '4. For global impact, toggle kill-switch `saml.enforce_email_nameid_only` to `0%` in Part 23 Deploy Radar.',
          '5. Guide the customer Okta Admin to switch Name ID Format to `EmailAddress` and verify login succeeds.',
          '6. Confirm `svc-sso-gateway` v3.9.2 soft-fallback deployment status under `CHG-3002`.'
        ].join('\n'),
        publicKb: [
          '### Symptom: Newly Provisioned Okta Users Bounce in a 401 Login Loop',
          'Existing users can sign in normally, while newly SCIM-provisioned team members are redirected back to the login screen with an HTTP 401 error.',
          '',
          '### Self-Service Resolution in Okta Admin Console',
          '1. Sign in to your **Okta Admin Console** and navigate to **Applications → OpsCommand 360 → Sign On**.',
          '2. Click **Edit** under **SAML 2.0 Settings** and locate **Name ID Format**.',
          '3. Change the setting from `Unspecified` to **`EmailAddress`** and verify Application Username is set to **Email**.',
          '4. Click **Save** and ask an affected user to test sign-in in a fresh incognito browser window.',
          '',
          'If your IdP policy requires `Unspecified` Name IDs, contact Support and our team can enable compatibility mode on your tenant.'
        ].join('\n'),
        changelog: [
          { ver: 'v1.4', at: new Date(now - 3 * day).toISOString(), by: 'Bhavana', note: 'Verified Okta Admin path & added compatibility mode contact note.' }
        ]
      },
      {
        id: 'KB-103',
        title: 'Exporting Large Enterprise CSV Reports (>150k Rows) Without HTTP 502',
        service: 'svc-sf-sync-bridge',
        category: 'Troubleshooting',
        status: 'Published',
        version: 'v1.2',
        owner: 'Misba',
        reviewer: 'Dayanidhi',
        linkedRef: 'KE-0044 / CHG-3003',
        tags: ['csv', '502', 'export', 'oom', 'utf-8', 'excel'],
        views: 112,
        deflections: 14,
        helpfulUp: 13,
        helpfulDown: 1,
        lastVerifiedAt: new Date(now - 5 * day).toISOString(),
        updatedAt: new Date(now - 5 * day).toISOString(),
        internalSop: [
          '1. Check Part 22 K8s Watch for pod `sf-sync-export` terminating with `OOMKilled (Exit Code 137)` at 2048Mi limit.',
          '2. Verify feature flag `export.csv_in_memory_buffer` is set to `0%` in Part 23.',
          '3. Confirm `CHG-3003` (v2.14.5 chunked 5k-row S3 streaming + 4096Mi limit + `rds-pg-replica-01` routing) is active for the tenant region.',
          '4. Temporary L2 patch if urgent:\n   `kubectl -n prod set resources deploy/svc-sf-sync-bridge --limits=memory=4096Mi`',
          '5. Offer customer pre-split 30-day UTF-8 CSV files if annual export exceeds 150,000 rows.'
        ].join('\n'),
        publicKb: [
          '### Best Practices for Large CSV Report Exports',
          'Reports containing more than **150,000 rows** can exceed standard browser or gateway request timeouts when downloaded synchronously.',
          '',
          '### Recommended Steps',
          '1. Use the **Date Range Filter** to split annual exports into **30-day or quarterly windows** (under 80,000 rows per file).',
          '2. Select **UTF-8 (Excel Compatible)** formatting if your data includes accented or Nordic characters.',
          '3. For recurring enterprise datasets over 200,000 rows, schedule an **Automated Async Export** so a secure download link is emailed when ready.'
        ].join('\n'),
        changelog: [
          { ver: 'v1.2', at: new Date(now - 5 * day).toISOString(), by: 'Misba', note: 'Aligned with streaming cursor release CHG-3003.' }
        ]
      },
      {
        id: 'KB-104',
        title: 'API HTTP 429 Rate Limits, Exponential Backoff & Burst Quota Upgrades',
        service: 'svc-api-edge',
        category: 'Billing & Quotas',
        status: 'Published',
        version: 'v1.6',
        owner: 'Misba',
        reviewer: 'Bhavana',
        linkedRef: 'KE-0046 / CAT-02',
        tags: ['429', 'rate-limit', 'rpm', 'api', 'backoff', 'quota'],
        views: 205,
        deflections: 29,
        helpfulUp: 28,
        helpfulDown: 1,
        lastVerifiedAt: new Date(now - 9 * day).toISOString(),
        updatedAt: new Date(now - 9 * day).toISOString(),
        internalSop: [
          '1. Inspect customer traffic burst on `/v2/orders/batch-sync` in Part 16 & Part 17 logs (`RATE_LIMIT_EXCEEDED`).',
          '2. Verify tenant entitlement tier in Part 07 (Standard=120 RPM, Premier Plus=300 RPM, Enterprise 24/7=500 RPM burst).',
          '3. Submit temporary or permanent burst quota update via Part 12 Service Catalog (`CAT-02`) — auto-updates `redis-rl-bom-01`.',
          '4. Confirm 429 error percentage drops to 0% over a 10-minute window and share the backoff guide with the customer.'
        ].join('\n'),
        publicKb: [
          '### Understanding HTTP 429 (Too Many Requests)',
          'To protect platform stability for all customers, API endpoints enforce per-minute sliding-window request limits based on your subscription tier.',
          '',
          '### How to Handle 429 Responses Smoothly',
          '1. Inspect the **`Retry-After`** HTTP response header (in seconds) before sending the next request.',
          '2. Implement **exponential backoff with jitter** (e.g., wait 2s, 4s, 8s + random 0–500ms) in batch synchronization scripts.',
          '3. Combine individual item updates into batch payloads where supported.',
          '4. Planning a seasonal traffic surge or migration? Contact Support at least 24 hours ahead to request a **Temporary Burst Quota Increase**.'
        ].join('\n'),
        changelog: [
          { ver: 'v1.6', at: new Date(now - 9 * day).toISOString(), by: 'Misba', note: 'Added seasonal burst request guidance and jitter recommendation.' }
        ]
      },
      {
        id: 'KB-105',
        title: 'Legacy Java 8 TLS Handshake Errors (PKIX Path Building Failed)',
        service: 'svc-api-edge',
        category: 'Security & TLS',
        status: 'Needs Refresh',
        version: 'v1.1',
        owner: 'Bhavana',
        reviewer: 'Dayanidhi',
        linkedRef: 'KE-0045 / CVE-2026-15402',
        tags: ['tls', 'pkix', 'java8', 'ssl', 'certificate', 'cipher'],
        views: 94,
        deflections: 11,
        helpfulUp: 11,
        helpfulDown: 0,
        lastVerifiedAt: new Date(now - 74 * day).toISOString(),
        updatedAt: new Date(now - 74 * day).toISOString(),
        internalSop: [
          '1. Verify client JRE version (`java -version`); versions 8u101–8u181 lack the updated DigiCert/Sectigo cross-signed intermediate CA.',
          '2. Validate presented chain from gateway:\n   `openssl s_client -connect legacy-gateway.opscommand.io:443 -showcerts`',
          '3. Confirm customer is NOT attempting deprecated TLS 1.2 CBC ciphers disabled under `CVE-2026-15402`.',
          '4. Send the public intermediate `.pem` bundle and verify TLS 1.2 AEAD GCM or TLS 1.3 handshake completion.'
        ].join('\n'),
        publicKb: [
          '### Fixing `SunCertPathBuilderException: PKIX path building failed` on Java 8',
          'Older Java 8 runtimes may not include modern Root and Intermediate Certificate Authorities in their default truststore, causing TLS handshake failures after routine security certificate rotations.',
          '',
          '### Recommended Fix (Best Option)',
          '1. Upgrade your integration runtime to **Java 8u301+**, **Java 11 LTS**, or **Java 17 LTS**, which include updated CA bundles and TLS 1.3 support out of the box.',
          '',
          '### Alternative: Import Our Intermediate Certificate',
          '1. Download the official DigiCert Global G2 intermediate certificate bundle from our Trust Center.',
          '2. Import the certificate into your JVM `cacerts` truststore and restart your integration service.',
          '3. Confirm your HTTP client supports modern **TLS 1.2 AEAD (GCM)** or **TLS 1.3** cipher suites.'
        ].join('\n'),
        changelog: [
          { ver: 'v1.1', at: new Date(now - 74 * day).toISOString(), by: 'Bhavana', note: 'Added TLS 1.2 GCM cipher requirement note.' }
        ]
      },
      {
        id: 'KB-106',
        title: 'Major Incident (P0/P1) First-15-Minute Triage & Comms Playbook',
        service: 'svc-postgres-primary',
        category: 'Onboarding',
        status: 'Peer Review',
        version: 'v1.0',
        owner: 'Dayanidhi',
        reviewer: 'Bhavana',
        linkedRef: 'MIM-2026-01',
        tags: ['mim', 'p0', 'onboarding', 'comms', 'war-room', 'ic'],
        views: 68,
        deflections: 4,
        helpfulUp: 8,
        helpfulDown: 0,
        lastVerifiedAt: new Date(now - 1 * day).toISOString(),
        updatedAt: new Date(now - 1 * day).toISOString(),
        internalSop: [
          '1. Acknowledge P0/P1 alert within 5 minutes (Part 34 Roster) and verify blast radius in Part 16 Datadog & Part 31 Impact Sim.',
          '2. Declare Major Incident in Part 28 MIM War Room and assign ICS roles (IC, Tech Lead, Comms Lead, Scribe).',
          '3. Publish first external Statuspage & Salesforce Case update within 15 minutes — confirm data safety before root-cause speculation.',
          '4. Check Part 23 Deploy Radar for releases within the last 4 hours and verify kill-switch / rollback availability.',
          '5. After mitigation, schedule a blameless PIR within 48 hours and promote repeatable workarounds into Part 25 KEDB.'
        ].join('\n'),
        publicKb: [
          '### What to Expect During a Priority 0 or Priority 1 Incident',
          'When a high-severity platform issue is detected, our 24/7 Incident Command team mobilizes immediately to restore service and keep your team informed.',
          '',
          '### Our Communication Commitments',
          '1. **Initial Acknowledgment:** Within **15 minutes** for P0 Critical incidents and **30 minutes** for P1 High incidents.',
          '2. **Live Status Updates:** Regular updates posted to our Statuspage and directly on your open Support Case every 15–30 minutes until resolved.',
          '3. **Post-Incident Review (PIR):** A transparent root-cause summary and preventive action plan shared within 5 business days of resolution.'
        ].join('\n'),
        changelog: [
          { ver: 'v1.0', at: new Date(now - 1 * day).toISOString(), by: 'Dayanidhi', note: 'Initial Dual-Track MIM playbook ready for Bhavana peer review.' }
        ]
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let articles = buildSeedArticles();
  let runProgress = {}; // { [articleId]: { [stepIdx]: timestampIso } }

  const ui = {
    tab: 'studio', // 'studio' | 'runner' | 'harvester' | 'governance'
    search: '',
    statusFilter: 'all',
    catFilter: 'all',
    selectedId: 'KB-101',
    applyCaseId: localStorage.getItem('ops360_active_case_id') || '',
    applyTrack: 'public', // 'public' | 'internal'
    showNewModal: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (kbs- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('kbs-styles')) return;
    const style = document.createElement('style');
    style.id = 'kbs-styles';
    style.textContent = `
      .kbs-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .kbs-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .kbs-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .kbs-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .kbs-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .kbs-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .kbs-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .kbs-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .kbs-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .kbs-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .kbs-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .kbs-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .kbs-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .kbs-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .kbs-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .kbs-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .kbs-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .kbs-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .kbs-workbench { display: grid; grid-template-columns: 345px minmax(0, 1fr); gap: 18px; align-items: start; }
      .kbs-dual-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; align-items: stretch; }
      .kbs-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .kbs-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .kbs-item {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        cursor: pointer; display: flex; flex-direction: column; gap: 5px;
        transition: transform 160ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .kbs-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .kbs-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .kbs-item.st-Needs { border-left-color: var(--status-crit); }
      .kbs-item.st-Peer { border-left-color: var(--status-warn); }
      .kbs-item.st-Draft { border-left-color: var(--text-muted); }

      /* Dual Track Editor Boxes */
      .kbs-track-pane {
        padding: 13px 15px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 9px;
      }
      .kbs-track-pane.internal { border-top: 3px solid var(--accent-primary); }
      .kbs-track-pane.public { border-top: 3px solid var(--status-ok); }

      .kbs-leak-banner {
        padding: 10px 13px; border-radius: 11px; font-size: 12px; line-height: 1.5;
        background: rgba(244, 63, 94, 0.12); border: 1px solid rgba(244, 63, 94, 0.42); color: var(--status-crit);
      }
      .kbs-leak-banner.clean {
        background: rgba(16, 185, 129, 0.11); border-color: rgba(16, 185, 129, 0.34); color: var(--status-ok);
      }

      /* Interactive SOP Step Runner */
      .kbs-step-card {
        display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px;
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--accent-primary);
        transition: opacity 150ms ease;
      }
      .kbs-step-card.done { border-left-color: var(--status-ok); opacity: 0.72; }

      .kbs-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .kbs-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .kbs-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .kbs-input, .kbs-select, .kbs-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .kbs-textarea { min-height: 220px; resize: vertical; line-height: 1.58; }
      .kbs-textarea.mono { font-family: var(--font-mono); font-size: 12px; }
      .kbs-input:focus, .kbs-select:focus, .kbs-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .kbs-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .kbs-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .kbs-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .kbs-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .kbs-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .kbs-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .kbs-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .kbs-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .kbs-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .kbs-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .kbs-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .kbs-modal-box {
        width: 100%; max-width: 660px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1080px) {
        .kbs-workbench, .kbs-dual-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .kbs-wrap { gap: 14px; }
        .kbs-header { padding: 16px; }
        .kbs-header h2 { font-size: 17px; }
        .kbs-toolbar { width: 100%; }
        .kbs-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .kbs-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .kbs-stat { padding: 13px 14px; }
        .kbs-stat-val { font-size: 19px; }
        .kbs-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .kbs-tabs::-webkit-scrollbar { display: none; }
        .kbs-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .kbs-split, .kbs-form-grid { grid-template-columns: 1fr; }
        .kbs-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LEAKAGE GUARD, SOP PARSER, HARVESTER & RAG CORPUS EXPORTER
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
    if (Number.isNaN(t)) return 0;
    return Math.max(0, Math.floor((Date.now() - t) / 86400000));
  }

  function bumpVersion(ver) {
    const m = String(ver || 'v1.0').match(/^v?(\d+)\.(\d+)$/i);
    if (!m) return 'v1.1';
    return `v${m[1]}.${Number(m[2]) + 1}`;
  }

  function scanPublicTrackLeaks(text) {
    const raw = String(text || '');
    const findings = [];
    PUBLIC_LEAK_RULES.forEach((rule) => {
      const m = raw.match(rule.re);
      if (m) findings.push({ label: rule.label, match: m[0] });
    });
    return findings;
  }

  function sanitizePublicText(text) {
    let out = String(text || '');
    if (window.OpsGuard?.scrub) out = window.OpsGuard.scrub(out).cleaned;
    out = out
      .replace(/\b(ENG|OPS)-\d+\b/gi, '[internal tracking reference]')
      .replace(/\b(rds-pg-[a-z0-9-]+|redis-rl-[a-z0-9-]+|eks-prod-[a-z0-9-]+|ec2-ops-[a-z0-9-]+)\b/gi, 'our cloud infrastructure')
      .replace(/\b(HikariPool-\d+|webhook\.hikari_[a-z_]+|saml\.enforce_[a-z_]+)\b/gi, 'service configuration');
    return out;
  }

  function parseSopSteps(sopText) {
    const lines = String(sopText || '').split(/\r?\n/);
    const steps = [];
    let current = null;
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      if (/^\d+\.\s+/.test(trimmed)) {
        if (current) steps.push(current);
        current = { text: trimmed.replace(/^\d+\.\s+/, ''), cli: '' };
      } else if (current) {
        const cleanCode = trimmed.replace(/^`+|`+$/g, '');
        if (/^(argocd|kubectl|openssl|aws|curl|psql|helm)/i.test(cleanCode)) {
          current.cli = current.cli ? `${current.cli}\n${cleanCode}` : cleanCode;
        } else {
          current.text += ' ' + trimmed;
        }
      } else {
        steps.push({ text: trimmed, cli: '' });
      }
    });
    if (current) steps.push(current);
    // Also detect inline backtick CLI commands inside step text
    return steps.map((st, idx) => {
      let cli = st.cli;
      if (!cli) {
        const inline = st.text.match(/`((?:argocd|kubectl|openssl|aws|curl|psql)[^`]+)`/i);
        if (inline) cli = inline[1];
      }
      return { idx, text: st.text, cli };
    });
  }

  function gatherHarvestCandidates() {
    const candidates = [];
    const existingRefs = articles.map((a) => `${a.linkedRef || ''} ${a.title}`.toLowerCase()).join(' ');

    // 1. Pull Part 25 KEDB records not yet converted into Dual-Track KB
    (window.OpsKEDB?.list?.() || []).forEach((k) => {
      if (!existingRefs.includes(k.id.toLowerCase())) {
        candidates.push({
          id: 'HRV-' + k.id,
          source: 'Part 25 KEDB Vault',
          refId: k.id,
          title: k.title,
          service: k.service || 'svc-api-edge',
          category: 'Troubleshooting',
          tags: k.signatures || [k.service],
          internalSop: `1. Confirm symptoms: ${k.symptoms}\n2. Root cause verified: ${k.rootCause}\n3. Execute L2 workaround:\n${k.workaroundInternal}\n4. Track permanent fix: ${k.permanentFix || 'Pending release.'}`,
          publicKb: `### Summary\n${k.workaroundCustomer}\n\n### Next Steps\nIf you continue experiencing this behavior after applying the steps above, reply to your Support Case with timestamps and sample request IDs.`
        });
      }
    });

    // 2. Pull Part 28 MIM Blameless PIRs not yet converted into an SOP
    (window.OpsMIM?.list?.() || []).forEach((m) => {
      if (!existingRefs.includes(m.id.toLowerCase())) {
        candidates.push({
          id: 'HRV-' + m.id,
          source: 'Part 28 MIM PIR Studio',
          refId: m.id,
          title: `Recovery Runbook: ${m.title}`,
          service: m.service || 'svc-api-edge',
          category: 'Runbook / SOP',
          tags: [m.severity, m.service, 'pir', 'runbook'],
          internalSop: `1. Verify incident signature on ${m.service} (${m.severity}).\n2. Root Cause Context: ${m.pir?.rootCause || m.title}\n3. Mitigation Playbook: ${m.pir?.wentWell || 'Engage MIM War Room & apply rollback.'}\n4. Preventive Guardrails: ${m.pir?.lessons || 'Verify SLO error budget before closing.'}`,
          publicKb: `### Service Recovery Overview\n${m.pir?.summary || m.title}\n\n### Customer Impact & Protection\n${m.pir?.impact || 'Our team applies automated safeguards to protect customer data integrity during recovery.'}`
        });
      }
    });

    return candidates;
  }

  function buildRagCorpus() {
    return articles.map((a) => ({
      id: a.id,
      title: a.title,
      service: a.service,
      category: a.category,
      status: a.status,
      version: a.version,
      tags: a.tags || [],
      linkedRef: a.linkedRef || '',
      internalSop: a.internalSop,
      publicKb: a.publicKb,
      updatedAt: a.updatedAt
    }));
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE & GLOBAL API: window.OpsKB (FOR PART 42 RAG AI)
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('kb_state_v1');
        if (saved && Array.isArray(saved.articles) && saved.articles.length) {
          articles = saved.articles;
          runProgress = saved.runProgress || {};
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('kb_state_v1', { articles, runProgress }, { pinned: true });
    }
    window.OpsBus?.emit('kb:updated', {
      total: articles.length,
      published: articles.filter((a) => a.status === 'Published').length,
      corpus: buildRagCorpus()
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

  function buildDualTrackMarkdown(a) {
    return [
      `# ${a.id} — ${a.title}`,
      `**Service CI:** \`${a.service}\` | **Category:** ${a.category} | **Status:** ${a.status} | **Version:** ${a.version}`,
      `**Owner:** ${a.owner} | **Reviewer:** ${a.reviewer} | **Linked Ref:** ${a.linkedRef || 'None'}`,
      `**Tags:** ${(a.tags || []).map((t) => `\`${t}\``).join(', ')}`,
      ``,
      `---`,
      `## 🔒 TRACK A — Internal L2 / L3 SRE Runbook (SOP)`,
      a.internalSop,
      ``,
      `---`,
      `## 🌐 TRACK B — Customer-Safe Public Help Center Article`,
      a.publicKb
    ].join('\n');
  }

  const OpsKB = {
    async ready() { await hydrate(); return articles.slice(); },
    list: () => articles.slice(),
    getById: (id) => articles.find((a) => a.id === id) || null,
    getRagCorpus: buildRagCorpus,
    scanPublicLeaks: scanPublicTrackLeaks
  };
  window.OpsKB = OpsKB;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureTicketsEngine()]);
    if (window.OpsTickets?.ready) await window.OpsTickets.ready();
    if (!activeContainer) return;

    const team = getTeamNames();
    const allCases = window.OpsTickets?.list?.() || [];
    const harvestList = gatherHarvestCandidates();

    const publishedCnt = articles.filter((a) => a.status === 'Published').length;
    const staleCnt = articles.filter((a) => daysSince(a.lastVerifiedAt) >= 60 || a.status === 'Needs Refresh').length;
    const totalDeflections = articles.reduce((acc, a) => acc + Number(a.deflections || 0), 0);
    const leakArticlesCnt = articles.filter((a) => scanPublicTrackLeaks(a.publicKb).length > 0).length;

    const q = ui.search.trim().toLowerCase();
    const visible = articles.filter((a) => {
      if (ui.statusFilter !== 'all' && a.status !== ui.statusFilter) return false;
      if (ui.catFilter !== 'all' && a.category !== ui.catFilter) return false;
      if (!q) return true;
      return `${a.id} ${a.title} ${a.service} ${a.category} ${a.owner} ${(a.tags || []).join(' ')} ${a.linkedRef}`.toLowerCase().includes(q);
    });

    let activeArt = articles.find((a) => a.id === ui.selectedId) || visible[0] || articles[0];
    if (activeArt) ui.selectedId = activeArt.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="kbs-wrap">
        <!-- HEADER -->
        <section class="kbs-header">
          <div>
            <h2>
              📖 Dual-Track KB &amp; SOP Studio
              <span class="kbs-badge kbs-b-info">HUB 7 • 1/5 LIVE</span>
              <span class="kbs-badge ${leakArticlesCnt ? 'kbs-b-crit' : 'kbs-b-ok'}">
                ${leakArticlesCnt ? `🚨 ${leakArticlesCnt} PUBLIC LEAK ALERT` : '🛡️ PUBLIC TRACK CLEAN'}
              </span>
            </h2>
            <p>Author synchronized Internal L2/L3 SRE Runbooks alongside Customer-Safe Help Center guides—auto-indexed for Part 42 RAG AI with live leak protection.</p>
          </div>
          <div class="kbs-toolbar">
            <button type="button" class="btn-secondary" id="kbsExportRagBtn">⬇ RAG .json</button>
            <button type="button" class="btn-secondary" id="kbsExportCsvBtn">⬇ SFDC KB .csv</button>
            <button type="button" class="btn-secondary" id="kbsExportMdBtn" ${!activeArt ? 'disabled' : ''}>⬇ Export .md</button>
            <button type="button" class="btn-primary" id="kbsNewBtn" ${isReadOnly ? 'disabled' : ''}>+ New Dual-Track Article</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="kbs-stats">
          <div class="kbs-stat">
            <div class="kbs-stat-lbl">Published Dual-Track Docs</div>
            <div class="kbs-stat-val" style="color:var(--accent-primary);">${publishedCnt} / ${articles.length}</div>
            <div class="kbs-stat-sub">Auto-fed to Part 42 In-Browser RAG</div>
          </div>
          <div class="kbs-stat">
            <div class="kbs-stat-lbl">Total Ticket Deflections</div>
            <div class="kbs-stat-val" style="color:var(--status-ok);">${totalDeflections}</div>
            <div class="kbs-stat-sub">${articles.reduce((s, a) => s + Number(a.views || 0), 0)} total internal + public views</div>
          </div>
          <div class="kbs-stat">
            <div class="kbs-stat-lbl">Freshness SLA (&gt;60d)</div>
            <div class="kbs-stat-val" style="color:${staleCnt ? 'var(--status-warn)' : 'var(--status-ok)'};">${staleCnt ? `${staleCnt} stale` : '100% Fresh'}</div>
            <div class="kbs-stat-sub">90-day enterprise verification policy</div>
          </div>
          <div class="kbs-stat">
            <div class="kbs-stat-lbl">KEDB / PIR Harvest Queue</div>
            <div class="kbs-stat-val" style="color:${harvestList.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${harvestList.length} ready</div>
            <div class="kbs-stat-sub">Unconverted Part 25 KEDBs &amp; Part 28 PIRs</div>
          </div>
        </section>

        <!-- AI DUAL-TRACK ASSISTANT -->
        ${ui.aiBrief ? `
          <section class="kbs-card">
            <div class="kbs-card-head">
              <span>🤖 AI Dual-Track Knowledge Author <span class="kbs-badge kbs-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="kbs-mini-btn" id="kbsCopyAiBtn">📋 Copy</button>
                <button type="button" class="kbs-mini-btn" id="kbsApplyAiPubBtn" ${isReadOnly ? 'disabled' : ''}>↙ Replace Public Track</button>
                <button type="button" class="kbs-mini-btn" id="kbsCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="kbs-card-body">
              <div class="kbs-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="kbs-tabs">
          <button type="button" class="kbs-tab ${ui.tab === 'studio' ? 'active' : ''}" data-kbs-tab="studio">✍️ Dual-Track Studio (${articles.length})</button>
          <button type="button" class="kbs-tab ${ui.tab === 'runner' ? 'active' : ''}" data-kbs-tab="runner">▶️ Interactive SOP Runner</button>
          <button type="button" class="kbs-tab ${ui.tab === 'harvester' ? 'active' : ''}" data-kbs-tab="harvester">🌾 KEDB / PIR Harvester (${harvestList.length})</button>
          <button type="button" class="kbs-tab ${ui.tab === 'governance' ? 'active' : ''}" data-kbs-tab="governance">📊 Freshness &amp; RAG Health</button>
        </div>

        ${ui.tab === 'studio' ? renderStudioTab(visible, activeArt, team, allCases, isReadOnly) : ''}
        ${ui.tab === 'runner' ? renderRunnerTab(activeArt, isReadOnly) : ''}
        ${ui.tab === 'harvester' ? renderHarvesterTab(harvestList, isReadOnly) : ''}
        ${ui.tab === 'governance' ? renderGovernanceTab() : ''}
      </div>

      ${ui.showNewModal ? renderNewModal(team) : ''}
    `;

    wireEvents(ctx, activeArt, harvestList, allCases, team, user, isReadOnly);
  }

  function renderStudioTab(visible, activeArt, team, allCases, isReadOnly) {
    const leaks = activeArt ? scanPublicTrackLeaks(activeArt.publicKb) : [];
    const ageDays = activeArt ? daysSince(activeArt.lastVerifiedAt) : 0;

    return `
      <div class="kbs-workbench">
        <!-- LEFT: ARTICLE LIBRARY -->
        <aside class="kbs-card">
          <div class="kbs-card-head">
            <span>📚 Knowledge Library (${visible.length})</span>
            <button type="button" class="kbs-mini-btn" id="kbsResetBtn" title="Restore demo KB library">↺</button>
          </div>
          <div class="kbs-card-body" style="gap:10px;">
            <input type="search" id="kbsSearchInp" class="kbs-input" value="${escapeHtml(ui.search)}" placeholder="Search KB ID, tag, service..." />
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${['all', ...KB_STATUSES].map((st) => `
                <button type="button" class="kbs-mini-btn" style="padding:4px 8px;font-size:11px;${ui.statusFilter === st ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-kbs-st="${escapeHtml(st)}">
                  ${st === 'all' ? 'All' : st}
                </button>
              `).join('')}
            </div>
            <select id="kbsCatSel" class="kbs-select" style="padding:7px 10px;font-size:12px;">
              <option value="all">All Categories</option>
              ${KB_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${ui.catFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:630px;overflow-y:auto;">
              ${visible.map((a) => {
                const stTag = a.status.split(' ')[0];
                const bCls = a.status === 'Published' ? 'kbs-b-ok' : a.status === 'Peer Review' ? 'kbs-b-warn' : a.status === 'Needs Refresh' ? 'kbs-b-crit' : 'kbs-b-muted';
                return `
                  <div class="kbs-item st-${escapeHtml(stTag)} ${activeArt && a.id === activeArt.id ? 'active' : ''}" data-pick-kb="${escapeHtml(a.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
                      <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(a.id)} • ${escapeHtml(a.version)}</strong>
                      <span class="kbs-badge ${bCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(a.status)}</span>
                    </div>
                    <strong style="font-size:12.5px;line-height:1.35;">${escapeHtml(a.title)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;gap:5px;">
                      <code>${escapeHtml(a.service)}</code>
                      <span>⚡ ${a.deflections} deflected</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:22px;color:var(--text-muted);">No articles match filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: DUAL-TRACK EDITOR -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeArt ? `
            <section class="kbs-card">
              <div class="kbs-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeArt.id)} (${escapeHtml(activeArt.version)})</span>
                  <span class="kbs-badge kbs-b-muted">${escapeHtml(activeArt.category)}</span>
                  <span class="kbs-badge ${ageDays >= 60 ? 'kbs-b-warn' : 'kbs-b-ok'}">Verified ${ageDays}d ago</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="kbs-mini-btn" id="kbsOpenRunnerBtn">▶️ Run SOP</button>
                  <button type="button" class="btn-secondary" style="padding:5px 11px;font-size:12px;" id="kbsAiRewriteBtn" ${ui.aiBusy ? 'disabled' : ''}>
                    ${ui.aiBusy ? '⏳ Translating...' : '🤖 AI Internal → Customer KB'}
                  </button>
                </div>
              </div>
              <div class="kbs-card-body">
                <!-- Metadata Row -->
                <div class="kbs-form-grid">
                  <div style="grid-column: 1 / -1;">
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Article Title</label>
                    <input type="text" id="kbsEdTitle" class="kbs-input" value="${escapeHtml(activeArt.title)}" ${isReadOnly ? 'readonly' : ''} />
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Status &amp; Owner</label>
                    <div style="display:flex;gap:7px;">
                      <select id="kbsEdStatus" class="kbs-select" style="flex:1;" ${isReadOnly ? 'disabled' : ''}>
                        ${KB_STATUSES.map((st) => `<option value="${escapeHtml(st)}" ${activeArt.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                      </select>
                      <select id="kbsEdOwner" class="kbs-select" style="flex:1;" ${isReadOnly ? 'disabled' : ''}>
                        ${team.map((t) => `<option value="${escapeHtml(t)}" ${activeArt.owner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Search Tags (Comma-Separated for RAG)</label>
                    <input type="text" id="kbsEdTags" class="kbs-input" style="font-family:var(--font-mono);" value="${escapeHtml((activeArt.tags || []).join(', '))}" ${isReadOnly ? 'readonly' : ''} />
                  </div>
                </div>

                <!-- LIVE PUBLIC-TRACK LEAKAGE GUARD -->
                ${leaks.length ? `
                  <div class="kbs-leak-banner">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                      <strong>🚨 Public-Track Leakage Guard Triggered (${leaks.length} finding${leaks.length > 1 ? 's' : ''}):</strong>
                      ${!isReadOnly ? `<button type="button" class="kbs-mini-btn" id="kbsScrubPubBtn">🛡️ Auto-Scrub Public Track</button>` : ''}
                    </div>
                    ${leaks.map((l) => `<div style="margin-top:3px;">• <strong>${escapeHtml(l.label)}:</strong> <code>${escapeHtml(l.match)}</code> — remove before publishing externally.</div>`).join('')}
                  </div>
                ` : `
                  <div class="kbs-leak-banner clean">
                    <strong>🛡️ Public-Track Leakage Guard Passed:</strong> Zero internal CLI commands, infra hostnames, Jira keys, or tokens detected in Customer Track B.
                  </div>
                `}

                <!-- SIDE-BY-SIDE DUAL TRACK EDITORS -->
                <div class="kbs-dual-grid">
                  <div class="kbs-track-pane internal">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong style="font-size:13px;">🔒 Track A: Internal L2 / L3 SRE SOP</strong>
                      <button type="button" class="kbs-mini-btn" style="padding:4px 8px;font-size:11px;" id="kbsCopyIntBtn">📋 Copy</button>
                    </div>
                    <textarea id="kbsEdInt" class="kbs-textarea mono" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeArt.internalSop)}</textarea>
                  </div>

                  <div class="kbs-track-pane public">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong style="font-size:13px;">🌐 Track B: Customer-Safe Public KB</strong>
                      <button type="button" class="kbs-mini-btn" style="padding:4px 8px;font-size:11px;" id="kbsCopyPubBtn">📋 Copy</button>
                    </div>
                    <textarea id="kbsEdPub" class="kbs-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeArt.publicKb)}</textarea>
                  </div>
                </div>

                <!-- 1-CLICK DEFLECT TO SALESFORCE CASE BAR -->
                <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-strong);display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                  <strong style="font-size:12.5px;">⚡ Post to Salesforce Case:</strong>
                  <select id="kbsCaseSel" class="kbs-select" style="flex:1;min-width:200px;padding:6px 10px;font-size:12px;" ${isReadOnly ? 'disabled' : ''}>
                    ${allCases.length ? allCases.map((c) => `<option value="${escapeHtml(c.id)}" ${ui.applyCaseId === c.id ? 'selected' : ''}>#${escapeHtml(c.caseNumber)} [${escapeHtml(c.priority)}] ${escapeHtml(c.accountName)}</option>`).join('') : '<option value="">No Part 07 Cases Loaded</option>'}
                  </select>
                  <select id="kbsTrackSel" class="kbs-select" style="width:auto;padding:6px 10px;font-size:12px;" ${isReadOnly ? 'disabled' : ''}>
                    <option value="public" ${ui.applyTrack === 'public' ? 'selected' : ''}>🌐 Track B (Customer Reply)</option>
                    <option value="internal" ${ui.applyTrack === 'internal' ? 'selected' : ''}>🔒 Track A (Internal Chatter)</option>
                  </select>
                  <button type="button" class="btn-secondary" style="padding:6px 12px;font-size:12px;" id="kbsPostCaseBtn" ${isReadOnly || !allCases.length ? 'disabled' : ''}>🚀 Post &amp; Deflect</button>
                </div>

                <!-- SAVE & PUBLISH FOOTER -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    <button type="button" class="kbs-mini-btn" id="kbsVerifyFreshBtn" ${isReadOnly ? 'disabled' : ''}>✅ Attest Fresh (0d)</button>
                    <button type="button" class="kbs-mini-btn" id="kbsSaveDraftBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Draft</button>
                  </div>
                  <button type="button" class="btn-primary" id="kbsPublishBtn" ${isReadOnly ? 'disabled' : ''}>🚀 Publish &amp; Bump Version (${escapeHtml(bumpVersion(activeArt.version))})</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderRunnerTab(activeArt, isReadOnly) {
    if (!activeArt) return '';
    const steps = parseSopSteps(activeArt.internalSop);
    const prog = runProgress[activeArt.id] || {};
    const doneCount = steps.filter((s) => Boolean(prog[s.idx])).length;
    const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;

    return `
      <section class="kbs-card">
        <div class="kbs-card-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>▶️ Interactive SRE Runbook Runner — ${escapeHtml(activeArt.id)}</span>
            <select id="kbsRunPickSel" class="kbs-select" style="width:auto;padding:5px 10px;font-size:12px;">
              ${articles.map((a) => `<option value="${escapeHtml(a.id)}" ${a.id === activeArt.id ? 'selected' : ''}>${escapeHtml(a.id)}: ${escapeHtml(a.title.slice(0, 44))}</option>`).join('')}
            </select>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <span class="kbs-badge ${pct === 100 ? 'kbs-b-ok' : 'kbs-b-info'}">${doneCount}/${steps.length} STEPS (${pct}%)</span>
            <button type="button" class="kbs-mini-btn" id="kbsResetRunBtn">↺ Reset Run</button>
            <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="kbsLogRunAuditBtn" ${isReadOnly ? 'disabled' : ''}>📜 Log Execution to Audit</button>
          </div>
        </div>
        <div class="kbs-card-body">
          <div class="kbs-bar-track"><div class="kbs-bar-fill" style="width:${pct}%;background:${pct === 100 ? 'var(--status-ok)' : 'var(--accent-gradient)'};"></div></div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${steps.map((s) => {
              const ts = prog[s.idx];
              return `
                <div class="kbs-step-card ${ts ? 'done' : ''}">
                  <label style="display:flex;align-items:flex-start;gap:10px;flex:1;min-width:240px;cursor:pointer;">
                    <input type="checkbox" style="margin-top:3px;" data-run-step="${s.idx}" ${ts ? 'checked' : ''} />
                    <div style="flex:1;">
                      <div style="font-size:13px;line-height:1.5;${ts ? 'text-decoration:line-through;' : ''}">
                        <strong>Step ${s.idx + 1}:</strong> ${escapeHtml(s.text)}
                      </div>
                      ${s.cli ? `
                        <div style="margin-top:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:9px;background:var(--bg-input);border:1px solid var(--border-subtle);font-family:var(--font-mono);font-size:11.5px;">
                          <code style="flex:1;word-break:break-all;">${escapeHtml(s.cli)}</code>
                          <button type="button" class="kbs-mini-btn" style="padding:3px 8px;font-size:11px;" data-copy-cli="${escapeHtml(s.cli)}">📋 Copy CLI</button>
                        </div>
                      ` : ''}
                    </div>
                  </label>
                  <span style="font-family:var(--font-mono);font-size:11px;color:${ts ? 'var(--status-ok)' : 'var(--text-muted)'};">
                    ${ts ? `✓ ${new Date(ts).toLocaleTimeString()}` : 'Pending'}
                  </span>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderHarvesterTab(harvestList, isReadOnly) {
    return `
      <section class="kbs-card">
        <div class="kbs-card-head">
          <span>🌾 Knowledge Harvester — Unconverted Part 25 KEDBs &amp; Part 28 PIRs (${harvestList.length})</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="kbs-mini-btn" id="kbsJumpKedbBtn">📚 Open Part 25 KEDB</button>
            <button type="button" class="kbs-mini-btn" id="kbsJumpMimBtn">🚨 Open Part 28 MIM</button>
          </div>
        </div>
        <div class="kbs-card-body">
          <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">
            Automatically detects Known Errors and Post-Incident Reviews that do not yet have a published Dual-Track SOP &amp; Customer Help Center article.
          </p>
          ${harvestList.length ? harvestList.map((h, idx) => `
            <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);border-left:4px solid var(--accent-primary);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <div style="flex:1;min-width:240px;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                  <strong style="font-family:var(--font-mono);">${escapeHtml(h.refId)}</strong>
                  <span class="kbs-badge kbs-b-info">${escapeHtml(h.source)}</span>
                  <span class="kbs-badge kbs-b-muted">${escapeHtml(h.service)}</span>
                </div>
                <strong style="font-size:14px;display:block;margin-bottom:3px;">${escapeHtml(h.title)}</strong>
                <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(h.publicKb.slice(0, 145))}...</div>
              </div>
              <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-harvest-idx="${idx}" ${isReadOnly ? 'disabled' : ''}>
                📥 Draft Dual-Track KB
              </button>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:30px;">
              <div style="font-size:28px;margin-bottom:6px;">✅</div>
              <strong>100% Knowledge Capture Coverage</strong>
              <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">Every active KEDB record and MIM PIR has a corresponding Dual-Track KB &amp; SOP article.</p>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderGovernanceTab() {
    const byDeflect = articles.slice().sort((a, b) => b.deflections - a.deflections);
    const maxDef = Math.max(1, ...byDeflect.map((a) => a.deflections));
    const totalChunks = articles.reduce((acc, a) => acc + parseSopSteps(a.internalSop).length + 2, 0);

    return `
      <div class="kbs-split">
        <section class="kbs-card">
          <div class="kbs-card-head">
            <span>🏆 Top Deflecting Dual-Track Articles</span>
            <span class="kbs-badge kbs-b-ok">Live Deflection Impact</span>
          </div>
          <div class="kbs-card-body">
            ${byDeflect.map((a) => {
              const pct = Math.max(8, Math.round((a.deflections / maxDef) * 100));
              const age = daysSince(a.lastVerifiedAt);
              return `
                <div class="kbs-bar-row">
                  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12.5px;">
                    <strong>${escapeHtml(a.id)} — ${escapeHtml(a.title.slice(0, 40))}</strong>
                    <span style="font-family:var(--font-mono);color:${age >= 60 ? 'var(--status-warn)' : 'var(--status-ok)'};font-weight:700;">${a.deflections} deflected • ${age}d old</span>
                  </div>
                  <div class="kbs-bar-track"><div class="kbs-bar-fill" style="width:${pct}%;background:var(--accent-gradient);"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="kbs-card">
          <div class="kbs-card-head">
            <span>🧠 Part 42 RAG Indexing Readiness &amp; Version Audit</span>
            <span class="kbs-badge kbs-b-ai">${totalChunks} Indexable Chunks</span>
          </div>
          <div class="kbs-card-body">
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.58;">
              <strong>RAG Pipeline Bridge Active:</strong> <code>window.OpsKB.getRagCorpus()</code> exposes <strong>${articles.length} Dual-Track documents</strong> (~${totalChunks} semantic chunks across Track A &amp; Track B) with live <code>OpsBus('kb:updated')</code> synchronization for Part 42 In-Browser RAG AI.
            </div>
            ${articles.map((a) => {
              const latest = (a.changelog || [])[0];
              const age = daysSince(a.lastVerifiedAt);
              return `
                <div style="padding:10px 12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;">
                  <div>
                    <strong>${escapeHtml(a.id)} (${escapeHtml(a.version)})</strong> — ${escapeHtml(a.owner)}<br/>
                    <span style="color:var(--text-muted);">${escapeHtml(latest?.note || 'Published Dual-Track baseline')}</span>
                  </div>
                  <span class="kbs-badge ${age >= 60 ? 'kbs-b-crit' : 'kbs-b-ok'}">${age >= 60 ? `⚠️ ${age}d STALE` : `✓ ${age}d fresh`}</span>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderNewModal(team) {
    return `
      <div class="modal-backdrop" id="kbsModalBackdrop">
        <div class="kbs-modal-box">
          <div class="kbs-card-head">
            <span>+ Author New Dual-Track KB &amp; SOP Article</span>
            <button type="button" class="icon-btn" id="kbsCloseModalBtn">✕</button>
          </div>
          <div style="padding:18px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Article Title *</label>
              <input type="text" id="kbsNTitle" class="kbs-input" placeholder="e.g. Diagnosing Redis Cluster Failover 503 Errors" />
            </div>
            <div class="kbs-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service CI *</label>
                <input type="text" id="kbsNSvc" class="kbs-input" value="svc-api-edge" style="font-family:var(--font-mono);" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Category &amp; Owner</label>
                <div style="display:flex;gap:8px;">
                  <select id="kbsNCat" class="kbs-select" style="flex:1;">
                    ${KB_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                  </select>
                  <select id="kbsNOwner" class="kbs-select" style="width:120px;">
                    ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                  </select>
                </div>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Tags (comma-separated)</label>
              <input type="text" id="kbsNTags" class="kbs-input" style="font-family:var(--font-mono);" placeholder="e.g. redis, 503, failover, runbook" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">🔒 Track A: Internal L2/L3 SRE SOP Steps *</label>
              <textarea id="kbsNInt" class="kbs-textarea mono" style="min-height:110px;" placeholder="1. Check Datadog monitor...\n2. Execute CLI verification..."></textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">🌐 Track B: Customer-Safe Public Help Center Guide</label>
              <textarea id="kbsNPub" class="kbs-textarea" style="min-height:100px;" placeholder="Clear, empathetic self-service explanation without internal infra or CLI details..."></textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="kbsCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="kbsSaveNewBtn">Create Dual-Track KB</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeArt, harvestList, allCases, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-kbs-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.kbsTab; renderUI(ctx); });
    });

    // Header Actions
    q('kbsNewBtn')?.addEventListener('click', () => { if (!isReadOnly) { ui.showNewModal = true; renderUI(ctx); } });

    q('kbsExportMdBtn')?.addEventListener('click', () => {
      if (!activeArt) return;
      downloadFile(buildDualTrackMarkdown(activeArt), `${activeArt.id}-dual-track-kb.md`, 'text/markdown');
      ctx.toast(`Exported ${activeArt.id} Dual-Track Markdown.`);
    });

    q('kbsExportRagBtn')?.addEventListener('click', () => {
      downloadFile(JSON.stringify({ schema: 'ops360-rag-corpus-v1', exportedAt: new Date().toISOString(), documents: buildRagCorpus() }, null, 2), `ops360-rag-corpus-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast(`Exported ${articles.length} Dual-Track docs as RAG JSON corpus.`);
    });

    q('kbsExportCsvBtn')?.addEventListener('click', () => {
      const head = 'KB ID,Version,Status,Title,Service,Category,Owner,Tags,Deflections,Public KB Body\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = articles.map((a) => [a.id, a.version, a.status, a.title, a.service, a.category, a.owner, (a.tags || []).join(' | '), a.deflections, a.publicKb].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-salesforce-kb-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${articles.length} articles to Salesforce Knowledge CSV.`);
    });

    // Library Search & Filters
    q('kbsSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#kbsSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-kbs-st]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.dataset.kbsSt; renderUI(ctx); });
    });

    q('kbsCatSel')?.addEventListener('change', (e) => { ui.catFilter = e.target.value; renderUI(ctx); });

    q('kbsResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default KB & SOP Library'))) return;
      articles = buildSeedArticles();
      runProgress = {};
      ui.selectedId = articles[0].id;
      await persist();
      ctx.toast('Restored default Dual-Track KB & SOP library.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-kb]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedId = el.dataset.pickKb; renderUI(ctx); });
    });

    // Studio Editor Controls
    q('kbsOpenRunnerBtn')?.addEventListener('click', () => { ui.tab = 'runner'; renderUI(ctx); });

    q('kbsCopyIntBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(q('kbsEdInt')?.value || activeArt?.internalSop || '');
      ctx.toast(`Copied Internal SRE SOP (${activeArt?.id}).`);
    });
    q('kbsCopyPubBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(q('kbsEdPub')?.value || activeArt?.publicKb || '');
      ctx.toast(`Copied Customer-Safe Public KB (${activeArt?.id}).`);
    });

    q('kbsScrubPubBtn')?.addEventListener('click', async () => {
      if (!activeArt || isReadOnly) return;
      const cur = q('kbsEdPub')?.value || activeArt.publicKb;
      activeArt.publicKb = sanitizePublicText(cur);
      await persist();
      ctx.toast('🛡️ Auto-scrubbed internal identifiers & secrets from Public Track B.');
      renderUI(ctx);
    });

    const captureEditorFields = () => {
      if (!activeArt) return;
      activeArt.title = (q('kbsEdTitle')?.value || activeArt.title).trim();
      activeArt.status = q('kbsEdStatus')?.value || activeArt.status;
      activeArt.owner = q('kbsEdOwner')?.value || activeArt.owner;
      activeArt.tags = (q('kbsEdTags')?.value || '').split(',').map((t) => t.trim()).filter(Boolean);
      activeArt.internalSop = q('kbsEdInt')?.value ?? activeArt.internalSop;
      activeArt.publicKb = q('kbsEdPub')?.value ?? activeArt.publicKb;
      activeArt.updatedAt = new Date().toISOString();
    };

    q('kbsSaveDraftBtn')?.addEventListener('click', async () => {
      if (!activeArt || isReadOnly) return;
      captureEditorFields();
      await persist();
      window.OpsGuard?.log('kb:draft_saved', `${user.name} saved draft edits on ${activeArt.id} (${activeArt.title}).`, 'info');
      ctx.toast(`💾 Saved ${activeArt.id} to OpsVault (Leak Guard refreshed).`);
      renderUI(ctx);
    });

    q('kbsVerifyFreshBtn')?.addEventListener('click', async () => {
      if (!activeArt || isReadOnly) return;
      captureEditorFields();
      activeArt.lastVerifiedAt = new Date().toISOString();
      if (activeArt.status === 'Needs Refresh') activeArt.status = 'Published';
      await persist();
      window.OpsGuard?.log('kb:attested_fresh', `${user.name} attested ${activeArt.id} as accurate & fresh.`, 'info');
      ctx.toast(`✅ Attested ${activeArt.id} fresh (0d ago)!`);
      renderUI(ctx);
    });

    q('kbsPublishBtn')?.addEventListener('click', async () => {
      if (!activeArt || isReadOnly) return;
      captureEditorFields();
      const leaks = scanPublicTrackLeaks(activeArt.publicKb);
      if (leaks.length) {
        ctx.toast(`🚨 Publish blocked: ${leaks.length} internal leak(s) detected in Public Track B. Scrub first!`, 4200);
        renderUI(ctx);
        return;
      }
      activeArt.version = bumpVersion(activeArt.version);
      activeArt.status = 'Published';
      activeArt.lastVerifiedAt = new Date().toISOString();
      activeArt.changelog = activeArt.changelog || [];
      activeArt.changelog.unshift({
        ver: activeArt.version,
        at: new Date().toISOString(),
        by: user.name,
        note: 'Published verified Dual-Track update & synced to RAG corpus.'
      });
      await persist();
      window.OpsGuard?.log('kb:published', `${user.name} published ${activeArt.id} ${activeArt.version} (Leak Guard CLEAN).`, 'info');
      ctx.toast(`🚀 Published ${activeArt.id} ${activeArt.version} — synced to Part 42 RAG index!`);
      renderUI(ctx);
    });

    // AI Internal SOP -> Customer-Safe Public KB Rewriter
    q('kbsAiRewriteBtn')?.addEventListener('click', async () => {
      if (!activeArt) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      captureEditorFields();
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        ui.aiBrief = await window.OpsAI.ask({
          task: 'tone_rewrite',
          prompt: `Act as an Enterprise Technical Writer converting an Internal SRE Runbook into a Customer-Safe Public Help Center article.\n\nTITLE: ${activeArt.title}\nINTERNAL SOP:\n${activeArt.internalSop}\n\nSTRICT RULES:\n- Remove ALL internal CLI commands (kubectl, argocd, aws), internal cluster/hostnames, Jira keys (ENG-*), and feature flag names.\n- Write clear, empathetic, scannable American English with 3 short Markdown sections: Symptom, Self-Service Resolution Steps, and When to Contact Support.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('kbsCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Customer-Safe KB draft.');
    });
    q('kbsApplyAiPubBtn')?.addEventListener('click', async () => {
      if (!activeArt || !ui.aiBrief?.text || isReadOnly) return;
      activeArt.publicKb = ui.aiBrief.text;
      activeArt.updatedAt = new Date().toISOString();
      await persist();
      ctx.toast(`Inserted AI draft into Track B (Public KB) of ${activeArt.id}!`);
      renderUI(ctx);
    });
    q('kbsCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Post KB / SOP to Active Salesforce Case
    q('kbsCaseSel')?.addEventListener('change', (e) => { ui.applyCaseId = e.target.value; });
    q('kbsTrackSel')?.addEventListener('change', (e) => { ui.applyTrack = e.target.value; });

    q('kbsPostCaseBtn')?.addEventListener('click', async () => {
      if (!activeArt || isReadOnly || !window.OpsTickets) return;
      const cid = q('kbsCaseSel')?.value || allCases[0]?.id;
      const track = q('kbsTrackSel')?.value || 'public';
      const targetCase = window.OpsTickets.getById?.(cid);
      if (!targetCase) { ctx.toast('Select a valid Salesforce Case.'); return; }

      if (track === 'public') {
        const leaks = scanPublicTrackLeaks(activeArt.publicKb);
        if (leaks.length) {
          ctx.toast('🚨 Blocked: Public Track contains internal data. Scrub before posting to customer!', 3800);
          return;
        }
      }
      const body = track === 'public'
        ? `${activeArt.publicKb}\n\n[Help Center Reference: ${activeArt.id} ${activeArt.version}]`
        : `[INTERNAL SOP ${activeArt.id} ${activeArt.version} — Attached by ${user.name}]\n${activeArt.internalSop}`;

      await window.OpsTickets.addFeedEntry(cid, { type: track === 'public' ? 'public' : 'chatter', body });
      activeArt.deflections = Number(activeArt.deflections || 0) + 1;
      activeArt.views = Number(activeArt.views || 0) + 1;
      await persist();
      window.OpsGuard?.log('kb:posted_to_case', `Posted ${activeArt.id} (${track} track) to Case #${targetCase.caseNumber}.`, 'info');
      ctx.toast(`🚀 Posted ${activeArt.id} (${track === 'public' ? 'Customer KB' : 'Internal SOP'}) to Case #${targetCase.caseNumber}!`);
      renderUI(ctx);
    });

    // Interactive SOP Runner Events
    q('kbsRunPickSel')?.addEventListener('change', (e) => { ui.selectedId = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-run-step]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (!activeArt) return;
        const idx = Number(chk.dataset.runStep);
        runProgress[activeArt.id] = runProgress[activeArt.id] || {};
        if (chk.checked) runProgress[activeArt.id][idx] = new Date().toISOString();
        else delete runProgress[activeArt.id][idx];
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-copy-cli]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigator.clipboard?.writeText(btn.dataset.copyCli);
        ctx.toast('📋 Copied CLI command to clipboard.');
      });
    });

    q('kbsResetRunBtn')?.addEventListener('click', async () => {
      if (!activeArt) return;
      runProgress[activeArt.id] = {};
      await persist();
      ctx.toast(`Reset SOP execution steps for ${activeArt.id}.`);
      renderUI(ctx);
    });

    q('kbsLogRunAuditBtn')?.addEventListener('click', () => {
      if (!activeArt || isReadOnly) return;
      const steps = parseSopSteps(activeArt.internalSop);
      const done = steps.filter((s) => Boolean(runProgress[activeArt.id]?.[s.idx])).length;
      window.OpsGuard?.log('kb:sop_executed', `${user.name} executed SOP ${activeArt.id} (${done}/${steps.length} steps completed).`, 'info');
      ctx.toast(`📜 Logged SOP ${activeArt.id} run (${done}/${steps.length} steps) to Part 05 Audit Trail!`);
    });

    // Harvester Tab Events
    q('kbsJumpKedbBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-kedb-vault'));
    q('kbsJumpMimBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-postmortem-studio'));

    activeContainer.querySelectorAll('[data-harvest-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const h = harvestList[Number(btn.dataset.harvestIdx)];
        if (!h) return;
        const created = {
          id: 'KB-' + (101 + articles.length),
          title: h.title,
          service: h.service,
          category: h.category,
          status: 'Peer Review',
          version: 'v1.0',
          owner: user.name,
          reviewer: team.find((t) => t !== user.name) || 'Dayanidhi',
          linkedRef: h.refId,
          tags: h.tags || [h.service],
          views: 1,
          deflections: 0,
          helpfulUp: 1,
          helpfulDown: 0,
          lastVerifiedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          internalSop: h.internalSop,
          publicKb: sanitizePublicText(h.publicKb),
          changelog: [{ ver: 'v1.0', at: new Date().toISOString(), by: user.name, note: `Harvested from ${h.source} (${h.refId}).` }]
        };
        articles.unshift(created);
        ui.selectedId = created.id;
        ui.tab = 'studio';
        await persist();
        window.OpsGuard?.log('kb:harvested', `Drafted Dual-Track article ${created.id} from ${h.source} (${h.refId}).`, 'info');
        ctx.toast(`📥 Harvested ${h.refId} into Dual-Track article ${created.id}!`);
        renderUI(ctx);
      });
    });

    // New Article Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('kbsCloseModalBtn')?.addEventListener('click', closeMod);
    q('kbsCancelModalBtn')?.addEventListener('click', closeMod);
    q('kbsModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'kbsModalBackdrop') closeMod(); });

    q('kbsSaveNewBtn')?.addEventListener('click', async () => {
      const title = (q('kbsNTitle')?.value || '').trim();
      const sop = (q('kbsNInt')?.value || '').trim();
      if (!title || !sop) { ctx.toast('Title and Internal SRE SOP steps are required.'); return; }
      const svc = (q('kbsNSvc')?.value || 'svc-api-edge').trim();
      const tags = (q('kbsNTags')?.value || '').split(',').map((t) => t.trim()).filter(Boolean);
      const created = {
        id: 'KB-' + (101 + articles.length),
        title,
        service: svc,
        category: q('kbsNCat')?.value || KB_CATEGORIES[0],
        status: 'Draft',
        version: 'v1.0',
        owner: q('kbsNOwner')?.value || user.name,
        reviewer: 'Dayanidhi',
        linkedRef: '',
        tags: tags.length ? tags : [svc],
        views: 1,
        deflections: 0,
        helpfulUp: 0,
        helpfulDown: 0,
        lastVerifiedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        internalSop: sop,
        publicKb: (q('kbsNPub')?.value || '').trim() || `### Overview\nOur engineering team has documented verified guidance for ${title}. Contact Support if this issue persists.`,
        changelog: [{ ver: 'v1.0', at: new Date().toISOString(), by: user.name, note: 'Created Dual-Track KB draft.' }]
      };
      articles.unshift(created);
      ui.showNewModal = false;
      ui.selectedId = created.id;
      ui.tab = 'studio';
      await persist();
      window.OpsGuard?.log('kb:created', `Created Dual-Track article ${created.id}: ${created.title}.`, 'info');
      ctx.toast(`Created Dual-Track KB ${created.id}!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 41 MANIFEST ID)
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