/* ==========================================================================
   PART 05 (v1.2): OpsCommand 360 — Multi-User RBAC, PII Scrubber & Audit Log
   File: js/itil-rbac-guard.js
   Tracks: Dayanidhi (Team Lead), Misba (Specialist), Bhavana (Specialist)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-rbac-guard';
  const VAULT_NS = 'ops_rbac_guard';
  const POLICY_LS_KEY = 'ops360_rbac_policy_v1';
  const ROSTER_LOGGED_KEY = 'ops360_rbac_roster_v2_logged';

  const SAMPLE_DIRTY_PAYLOAD = [
    '=== Salesforce Service Cloud Case #00491822 + Datadog Trace ===',
    'Customer: Priya Nair (priya.nair@acmecorp-fin.com) | Phone: +91 98450-11223',
    'Billing Card Last Attempt: 4532-8910-4412-9088 | PAN: ABCDE1234F',
    'Salesforce Session Header: 00D5g000004XkLm!AQ0AQH9x8812kLmNpQrStUvWxYz991029384756',
    'Datadog Config: DD_API_KEY=9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d',
    'AWS Webhook Worker: AKIAIOSFODNN7EXAMPLE on host 10.42.19.88',
    'Auth Header: Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0ZW5hbnQiOiJhY21lIn0.fakesig789',
    'Error: HTTP 504 Gateway Timeout on POST /v2/cases/sync'
  ].join('\n');

  // Hoisted UI state so async boot hooks never hit a Temporal Dead Zone
  let activeContainer = null;
  let activeCtx = null;
  const ui = {
    tab: 'scrubber',
    rawInput: SAMPLE_DIRTY_PAYLOAD,
    auditFilter: '',
    auditActor: 'all',
    auditSev: 'all',
    chainCheck: null,
    aiAuditOutput: null,
    aiBusy: false
  };

  const DEFAULT_PERMISSIONS = [
    { key: 'ticket:view', label: 'View Salesforce / ITIL Ticket Queues', category: 'Ticketing', specialist: true, lead: true, exec: true },
    { key: 'ticket:edit', label: 'Create, Reply & Escalate Support Cases', category: 'Ticketing', specialist: true, lead: true, exec: false },
    { key: 'ticket:bulk_actions', label: 'Bulk Reassign / Bulk Close Queue Cases', category: 'Ticketing', specialist: false, lead: true, exec: false },
    { key: 'datadog:inspect', label: 'Inspect Datadog Dashboards, Logs & APM', category: 'Observability', specialist: true, lead: true, exec: true },
    { key: 'datadog:tune_alerts', label: 'Modify Alert Thresholds & Synthetics', category: 'Observability', specialist: false, lead: true, exec: false },
    { key: 'cab:submit_rfc', label: 'Submit Normal / Emergency Change (RFC)', category: 'ITIL Governance', specialist: true, lead: true, exec: false },
    { key: 'cab:approve_rfc', label: 'Approve / Reject CAB Changes & Freezes', category: 'ITIL Governance', specialist: false, lead: true, exec: false },
    { key: 'lead:qa_grade', label: 'Grade Specialist Tickets & Log 1-on-1s', category: 'Team Lead', specialist: false, lead: true, exec: false },
    { key: 'lead:roster_edit', label: 'Edit Shift Rosters & On-Call Schedules', category: 'Team Lead', specialist: false, lead: true, exec: false },
    { key: 'lead:export_qbr', label: 'Export Executive KPI & QBR Reports', category: 'Team Lead', specialist: false, lead: true, exec: true },
    { key: 'ai:configure_byok', label: 'Manage BYOK AI Keys & Custom Endpoints', category: 'Platform Security', specialist: true, lead: true, exec: false },
    { key: 'vault:wipe_unpinned', label: 'Wipe Unpinned Storage / Purge Logs', category: 'Platform Security', specialist: false, lead: true, exec: false }
  ];

  const BUILTIN_SCRUB_RULES = [
    { id: 'sf_session', name: 'Salesforce Session / Org Token', enabled: true, tag: 'REDACTED_SF_TOKEN', pattern: '\\b00D[a-zA-Z0-9]{12,15}![a-zA-Z0-9_.]{20,}\\b', flags: 'g' },
    { id: 'dd_keys', name: 'Datadog API / App Key', enabled: true, tag: 'REDACTED_DD_KEY', pattern: '\\b(?:dd_api_key|dd_app_key|DD-API-KEY|DD-APPLICATION-KEY)[=:\\s]+["\']?[a-fA-F0-9]{32,40}["\']?', flags: 'gi' },
    { id: 'aws_key', name: 'AWS Access Key ID', enabled: true, tag: 'REDACTED_AWS_KEY', pattern: '\\b(?:AKIA|ASIA)[0-9A-Z]{16}\\b', flags: 'g' },
    { id: 'api_keys', name: 'AI / GitHub / Slack API Keys', enabled: true, tag: 'REDACTED_API_KEY', pattern: '\\b(?:sk-[a-zA-Z0-9_-]{16,}|ghp_[a-zA-Z0-9]{20,}|github_pat_[a-zA-Z0-9_]{20,}|AIzaSy[a-zA-Z0-9_-]{20,}|gsk_[a-zA-Z0-9]{20,}|xox[baprs]-[a-zA-Z0-9-]{10,})\\b', flags: 'g' },
    { id: 'jwt', name: 'JSON Web Tokens (JWT)', enabled: true, tag: 'REDACTED_JWT', pattern: '\\beyJ[a-zA-Z0-9_-]+\\.eyJ[a-zA-Z0-9_-]+\\.[a-zA-Z0-9_-]+\\b', flags: 'g' },
    { id: 'bearer', name: 'HTTP Bearer / Auth Headers', enabled: true, tag: 'REDACTED_AUTH', pattern: '(?:Bearer|Basic)\\s+[a-zA-Z0-9._+/=-]{14,}', flags: 'gi' },
    { id: 'email', name: 'Customer Email Addresses', enabled: true, tag: 'REDACTED_EMAIL', pattern: '\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b', flags: 'g' },
    { id: 'ipv4', name: 'IPv4 Host / Client Addresses', enabled: true, tag: 'REDACTED_IP', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b', flags: 'g' },
    { id: 'card', name: 'Payment / Credit Card Numbers', enabled: true, tag: 'REDACTED_CARD', pattern: '\\b(?:\\d[ -]*?){13,16}\\b', flags: 'g' },
    { id: 'phone', name: 'Phone Numbers (Intl / IN / US)', enabled: true, tag: 'REDACTED_PHONE', pattern: '(?:\\+?\\d{1,3}[\\s.-]?)?(?:\\(\\d{3}\\)|\\d{3})[\\s.-]?\\d{3}[\\s.-]?\\d{4}\\b', flags: 'g' },
    { id: 'pan_id', name: 'Govt IDs (SSN / PAN Format)', enabled: true, tag: 'REDACTED_GOV_ID', pattern: '\\b(?:\\d{3}-\\d{2}-\\d{4}|[A-Z]{5}[0-9]{4}[A-Z])\\b', flags: 'g' }
  ];

  function injectStyles() {
    if (document.getElementById('rbg-styles')) return;
    const style = document.createElement('style');
    style.id = 'rbg-styles';
    style.textContent = `
      .rbg-wrap { display: flex; flex-direction: column; gap: 16px; max-width: 1260px; margin: 0 auto; }
      .rbg-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
        padding: 18px 20px; border-radius: var(--radius-lg); background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .rbg-header h2 { margin: 0 0 4px; font-size: 19px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .rbg-header p { margin: 0; font-size: 12.5px; color: var(--text-secondary); }
      .rbg-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; }
      .rbg-stat {
        padding: 14px 16px; border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .rbg-stat-lbl { font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .rbg-stat-val { font-size: 21px; font-weight: 800; font-family: var(--font-mono); margin: 3px 0; }
      .rbg-stat-sub { font-size: 11.5px; color: var(--text-secondary); }
      .rbg-tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px; }
      .rbg-tab {
        padding: 8px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);
        background: var(--bg-surface); color: var(--text-secondary); font-size: 12.5px; font-weight: 600; cursor: pointer;
      }
      .rbg-tab:hover { border-color: var(--accent-primary); color: var(--text-primary); }
      .rbg-tab.active { background: rgba(124, 92, 255, 0.16); border-color: var(--accent-primary); color: var(--text-primary); }
      .rbg-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); overflow: hidden;
      }
      .rbg-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-weight: 700; font-size: 13px;
      }
      .rbg-card-body { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
      .rbg-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      @media (max-width: 900px) { .rbg-grid-2 { grid-template-columns: 1fr; } }
      .rbg-input, .rbg-select, .rbg-textarea {
        width: 100%; padding: 9px 11px; border-radius: var(--radius-sm);
        border: 1px solid var(--border-strong); background: var(--bg-root);
        color: var(--text-primary); font-size: 12.5px; outline: none; font-family: var(--font-sans);
      }
      .rbg-textarea { min-height: 180px; resize: vertical; font-family: var(--font-mono); font-size: 12px; line-height: 1.5; }
      .rbg-rule-chips { display: flex; flex-wrap: wrap; gap: 7px; }
      .rbg-rule-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px;
        border: 1px solid var(--border-subtle); background: var(--bg-elevated);
        font-size: 11.5px; color: var(--text-secondary); cursor: pointer; user-select: none;
      }
      .rbg-rule-pill.on { border-color: rgba(16, 185, 129, 0.45); background: rgba(16, 185, 129, 0.12); color: var(--text-primary); }
      .rbg-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10.5px; font-weight: 700; font-family: var(--font-mono);
      }
      .rbg-b-ok { background: rgba(16, 185, 129, 0.16); color: var(--status-ok); }
      .rbg-b-warn { background: rgba(245, 158, 11, 0.18); color: var(--status-warn); }
      .rbg-b-crit { background: rgba(239, 68, 68, 0.2); color: var(--status-crit); }
      .rbg-b-ai { background: rgba(124, 92, 255, 0.18); color: #a78bfa; }
      .rbg-b-muted { background: rgba(148, 163, 184, 0.16); color: var(--text-secondary); }
      .rbg-table { width: 100%; border-collapse: collapse; font-size: 12px; }
      .rbg-table th {
        text-align: left; padding: 8px 10px; font-size: 10.5px; text-transform: uppercase;
        color: var(--text-muted); border-bottom: 1px solid var(--border-subtle);
      }
      .rbg-table td { padding: 8px 10px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .rbg-ai-box {
        padding: 14px; border-radius: var(--radius-md); background: rgba(124, 92, 255, 0.08);
        border: 1px solid rgba(124, 92, 255, 0.3); font-family: var(--font-mono); font-size: 12px;
        white-space: pre-wrap; line-height: 1.55; max-height: 320px; overflow-y: auto;
      }
      .rbg-mini-btn {
        padding: 4px 9px; border-radius: 5px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 11px;
        font-weight: 600; cursor: pointer;
      }
      .rbg-toggle-row {
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        padding: 11px 14px; border-radius: var(--radius-sm); background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px;
      }
    `;
    document.head.appendChild(style);
  }

  function defaultPolicy() {
    return {
      idleTimeoutMin: 30,
      execReadOnlyGuard: true,
      enforceScrubBeforeCopy: true,
      permissions: DEFAULT_PERMISSIONS.map((p) => ({ ...p })),
      rules: BUILTIN_SCRUB_RULES.map((r) => ({ ...r })),
      customRules: []
    };
  }

  function loadPolicy() {
    const base = defaultPolicy();
    try {
      const saved = JSON.parse(localStorage.getItem(POLICY_LS_KEY) || 'null');
      if (!saved) return base;
      const savedPerms = Array.isArray(saved.permissions) ? saved.permissions : [];
      const mergedPerms = base.permissions.map((dp) => {
        const hit = savedPerms.find((p) => p && p.key === dp.key);
        if (!hit) return { ...dp };
        return { ...dp, ...hit, exec: dp.key === 'cab:approve_rfc' ? false : Boolean(hit.exec) };
      });
      const savedRules = Array.isArray(saved.rules) ? saved.rules : [];
      const mergedRules = base.rules.map((dr) => {
        const hit = savedRules.find((r) => r && r.id === dr.id);
        return hit ? { ...dr, enabled: hit.enabled !== false } : { ...dr };
      });
      return {
        ...base,
        ...saved,
        permissions: mergedPerms,
        rules: mergedRules,
        customRules: Array.isArray(saved.customRules) ? saved.customRules : []
      };
    } catch {
      return base;
    }
  }

  let policy = loadPolicy();
  let auditEntries = [];
  let hydratePromise = null;

  function savePolicy() {
    localStorage.setItem(POLICY_LS_KEY, JSON.stringify(policy));
    window.OpsVault?.ns(VAULT_NS).set('rbac_policy', policy, { pinned: true }).catch(() => {});
    resetIdleTimer();
  }

  function computeChainHash(prevHash, entryCore) {
    const str = `${prevHash}|${entryCore.ts}|${entryCore.actor}|${entryCore.role}|${entryCore.action}|${entryCore.severity}|${entryCore.detail}`;
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
  }

  function hydrateAuditLog() {
    if (hydratePromise) return hydratePromise;
    hydratePromise = (async () => {
      if (window.OpsVault) {
        try {
          const stored = await window.OpsVault.ns(VAULT_NS).get('audit_trail');
          if (Array.isArray(stored)) auditEntries = stored;
        } catch {}
      }
      if (auditEntries.length === 0) {
        appendAuditSync('rbac:initialized', 'OpsCommand 360 RBAC Guard & tamper-evident ITIL audit ledger initialized.', 'info', false, 'Dayanidhi', 'lead');
      }
      if (!localStorage.getItem(ROSTER_LOGGED_KEY)) {
        localStorage.setItem(ROSTER_LOGGED_KEY, '1');
        appendAuditSync('rbac:account_added', 'Provisioned Misba with Product Support Specialist access (Specialist role locked).', 'info', false, 'Misba', 'specialist');
        appendAuditSync('rbac:account_added', 'Provisioned Bhavana with Product Support Specialist access (Specialist role locked).', 'info', false, 'Bhavana', 'specialist');
      }
    })();
    return hydratePromise;
  }

  let persistAuditTimer = null;
  function schedulePersistAudit() {
    if (!window.OpsVault) return;
    if (persistAuditTimer) clearTimeout(persistAuditTimer);
    persistAuditTimer = setTimeout(() => {
      window.OpsVault.ns(VAULT_NS).set('audit_trail', auditEntries, { pinned: true }).catch(() => {});
    }, 400);
  }

  function nextAuditId() {
    const maxNum = auditEntries.reduce((mx, e) => {
      const n = parseInt(String(e?.id || '').replace(/\D/g, ''), 10);
      return Number.isFinite(n) ? Math.max(mx, n) : mx;
    }, auditEntries.length);
    return 'AUD-' + String(maxNum + 1).padStart(4, '0');
  }

  function appendAuditSync(action, detail = '', severity = 'info', emitEvent = true, actorOverride = null, roleOverride = null) {
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const prevHash = auditEntries.length ? auditEntries[0].hash : 'GENESIS_00000000';
    const core = {
      id: nextAuditId(),
      ts: new Date().toISOString(),
      actor: actorOverride || user.name || 'Dayanidhi',
      role: roleOverride || user.role || 'lead',
      action: String(action),
      severity,
      detail: String(detail).slice(0, 360),
      prevHash
    };
    core.hash = computeChainHash(prevHash, core);
    auditEntries.unshift(core);
    if (auditEntries.length > 500) auditEntries.pop();
    schedulePersistAudit();
    if (emitEvent) window.OpsBus?.emit('rbac:audit_appended', core);
    if (activeContainer && ui.tab === 'audit') renderUI(activeCtx);
    return core;
  }

  async function appendAudit(action, detail = '', severity = 'info', emitEvent = true, actorOverride = null, roleOverride = null) {
    await hydrateAuditLog();
    return appendAuditSync(action, detail, severity, emitEvent, actorOverride, roleOverride);
  }

  function verifyAuditChain() {
    if (!auditEntries.length) return { valid: true, checked: 0, brokenAt: null };
    for (let i = auditEntries.length - 1; i >= 0; i--) {
      const entry = auditEntries[i];
      const isTail = i === auditEntries.length - 1;
      const expectedPrev = isTail
        ? ((auditEntries.length >= 500 && /^[0-9a-f]{16}$/i.test(String(entry.prevHash || ''))) ? entry.prevHash : 'GENESIS_00000000')
        : auditEntries[i + 1].hash;
      const expectedHash = computeChainHash(expectedPrev, entry);
      if (entry.prevHash !== expectedPrev || entry.hash !== expectedHash) {
        return { valid: false, checked: auditEntries.length - i, brokenAt: entry.id };
      }
    }
    return { valid: true, checked: auditEntries.length, brokenAt: null };
  }

  function runScrubber(inputText) {
    let cleaned = String(inputText || '');
    let totalRedactions = 0;
    const counts = {};
    const allRules = [...policy.rules, ...policy.customRules].filter((r) => r.enabled !== false);

    for (const r of allRules) {
      try {
        const re = new RegExp(r.pattern, r.flags || 'g');
        let hits = 0;
        cleaned = cleaned.replace(re, () => {
          hits++;
          totalRedactions++;
          return `[${r.tag || 'REDACTED'}]`;
        });
        if (hits > 0) counts[r.name] = hits;
      } catch {}
    }
    return { cleaned, totalRedactions, counts };
  }

  let idleTimer = null;
  let lastActivityAt = Date.now();

  function triggerIdleLock() {
    const shell = document.getElementById('appShell');
    if (!shell || shell.hidden) return;
    appendAudit('auth:idle_auto_lock', `Workspace automatically locked after ${policy.idleTimeoutMin}m of inactivity.`, 'warn');
    document.getElementById('topLockBtn')?.click();
  }

  function resetIdleTimer() {
    lastActivityAt = Date.now();
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    const mins = Number(policy.idleTimeoutMin || 0);
    if (mins > 0) idleTimer = setTimeout(triggerIdleLock, mins * 60 * 1000);
  }

  ['mousemove', 'keydown', 'mousedown', 'touchstart'].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (Date.now() - lastActivityAt > 15000) resetIdleTimer();
    }, { passive: true });
  });

  const OpsGuard = {
    getPolicy: () => ({ ...policy }),
    getAuditLog: () => auditEntries.slice(),
    verifyChain: verifyAuditChain,
    scrub: runScrubber,
    log: (action, detail, severity = 'info') => appendAudit(action, detail, severity),

    can(permissionKey, roleOverride = null) {
      const role = roleOverride || window.OpsModules?.getUser()?.role || 'specialist';
      const perm = policy.permissions.find((p) => p.key === permissionKey);
      if (!perm) return role === 'lead';
      if (role === 'exec' && policy.execReadOnlyGuard && !['ticket:view', 'datadog:inspect', 'lead:export_qbr'].includes(permissionKey)) {
        return false;
      }
      return Boolean(perm[role]);
    },

    guardAction(permissionKey, actionLabelOrCb = 'This action', customLabel = '') {
      const isFn = typeof actionLabelOrCb === 'function';
      const actionLabel = isFn ? (customLabel || 'This action') : actionLabelOrCb;
      if (this.can(permissionKey)) {
        if (isFn) actionLabelOrCb();
        return true;
      }
      const user = window.OpsModules?.getUser() || { name: 'User', role: 'specialist' };
      appendAudit('rbac:denied', `Blocked "${actionLabel}" (${permissionKey}) for ${user.name} under '${user.role}' role.`, 'warn');
      window.OpsModules?.toast(`Access Denied: ${user.name} (${user.role.toUpperCase()}) cannot perform "${actionLabel}".`);
      return false;
    }
  };

  window.OpsGuard = OpsGuard;

  function wireBusAuditing() {
    const bus = window.OpsBus;
    if (!bus) return;
    bus.on('auth:unlocked', (p) => {
      resetIdleTimer();
      appendAudit('auth:unlocked', `Signed into OpsCommand 360 as ${p.user} (${p.role} workspace).`, 'info', false, p.user, p.role);
    });
    bus.on('auth:locked', (p) => {
      appendAudit('auth:locked', `Session locked by ${p.user || 'active user'}.`, 'info', false, p.user);
    });
    bus.on('role:changed', (p) => {
      appendAudit('rbac:role_switch', `Active workspace perspective switched to '${p.role}'.`, 'info', false, p.user, p.role);
    });
    bus.on('ai:completed', (p) => {
      appendAudit('ai:invocation', `AI task '${p.task}' executed via ${p.engine} (${p.latencyMs}ms).`, 'info', false);
    });
    bus.on('feeds:synced', (p) => {
      appendAudit('feeds:live_sync', `Synced ${p.vendorCount} vendors, ${p.incidentCount} active incidents, ${p.cveCount} CVEs.`, 'info', false);
    });
    bus.on('vault:gist_synced', (p) => {
      appendAudit('vault:gist_sync', `GitHub Gist synced (${p.mode}) — +${p.mergeStats?.added || 0} added, ${p.mergeStats?.updated || 0} updated.`, 'info', false);
    });
    bus.on('ticket:draft_from_feed', (p) => {
      appendAudit('ticket:feed_draft', `Created case draft from live outage feed: ${p.subject}`, 'warn', false);
    });
  }

  wireBusAuditing();
  hydrateAuditLog().then(() => resetIdleTimer());

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrateAuditLog();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const role = user.role || 'lead';
    const scrubRes = runScrubber(ui.rawInput);
    const enabledRulesCount = [...policy.rules, ...policy.customRules].filter((r) => r.enabled !== false).length;
    const chainStatus = ui.chainCheck || verifyAuditChain();

    activeContainer.innerHTML = `
      <div class="rbg-wrap">
        <section class="rbg-header">
          <div>
            <h2>
              🔐 RBAC Guard, PII Scrubber &amp; ITIL Audit Trail
              <span class="rbg-badge ${chainStatus.valid ? 'rbg-b-ok' : 'rbg-b-crit'}">
                ${chainStatus.valid ? 'CHAIN VERIFIED' : 'CHAIN TAMPER ALERT'}
              </span>
            </h2>
            <p>Signed in as <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(role.toUpperCase())}) • Multi-user access control for Dayanidhi, Misba &amp; Bhavana.</p>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn-secondary" id="rbgVerifyBtn">✓ Verify Audit Chain</button>
            <button type="button" class="btn-primary" id="rbgLockNowBtn">🔒 Lock / Switch User</button>
          </div>
        </section>

        <section class="rbg-stats">
          <div class="rbg-stat">
            <div class="rbg-stat-lbl">Active User &amp; Role</div>
            <div class="rbg-stat-val" style="font-size:16px;margin-top:6px;color:var(--accent-secondary);">${escapeHtml(user.name)} (${escapeHtml(role.toUpperCase())})</div>
            <div class="rbg-stat-sub">${policy.permissions.filter((p) => p[role]).length} / ${policy.permissions.length} capabilities granted</div>
          </div>
          <div class="rbg-stat">
            <div class="rbg-stat-lbl">Authorized Accounts</div>
            <div class="rbg-stat-val">${(window.OpsModules?.getAccounts() || []).length}</div>
            <div class="rbg-stat-sub">Dayanidhi • Misba • Bhavana</div>
          </div>
          <div class="rbg-stat">
            <div class="rbg-stat-lbl">Audit Ledger Entries</div>
            <div class="rbg-stat-val">${auditEntries.length}</div>
            <div class="rbg-stat-sub">${enabledRulesCount} active PII/Secret rules</div>
          </div>
          <div class="rbg-stat">
            <div class="rbg-stat-lbl">Idle Auto-Lock</div>
            <div class="rbg-stat-val">${policy.idleTimeoutMin ? policy.idleTimeoutMin + 'm' : 'OFF'}</div>
            <div class="rbg-stat-sub">Auto-locks unattended sessions</div>
          </div>
        </section>

        <div class="rbg-tabs">
          <button type="button" class="rbg-tab ${ui.tab === 'scrubber' ? 'active' : ''}" data-rbg-tab="scrubber">🛡️ PII &amp; Log Scrubber Studio</button>
          <button type="button" class="rbg-tab ${ui.tab === 'rbac' ? 'active' : ''}" data-rbg-tab="rbac">👥 Accounts &amp; RBAC Matrix</button>
          <button type="button" class="rbg-tab ${ui.tab === 'audit' ? 'active' : ''}" data-rbg-tab="audit">📜 Immutable ITIL Audit Log (${auditEntries.length})</button>
          <button type="button" class="rbg-tab ${ui.tab === 'policies' ? 'active' : ''}" data-rbg-tab="policies">⏱️ Session &amp; Guardrail Policies</button>
        </div>

        ${ui.tab === 'scrubber' ? renderScrubberTab(scrubRes) : ''}
        ${ui.tab === 'rbac' ? renderRbacTab(user) : ''}
        ${ui.tab === 'audit' ? renderAuditTab(chainStatus) : ''}
        ${ui.tab === 'policies' ? renderPoliciesTab(role) : ''}
      </div>
    `;

    wireEvents(ctx, scrubRes, role);
  }

  function renderScrubberTab(scrubRes) {
    const breakdown = Object.entries(scrubRes.counts);
    return `
      <div class="rbg-card">
        <div class="rbg-card-head">
          <span>Active Enterprise Secret &amp; PII Detectors (Click to Toggle)</span>
          <span class="rbg-badge ${scrubRes.totalRedactions ? 'rbg-b-crit' : 'rbg-b-ok'}">
            ${scrubRes.totalRedactions} Sensitive Token(s) Scrubbed
          </span>
        </div>
        <div class="rbg-card-body">
          <div class="rbg-rule-chips">
            ${[...policy.rules, ...policy.customRules].map((r) => `
              <button type="button" class="rbg-rule-pill ${r.enabled !== false ? 'on' : ''}" data-toggle-rule="${escapeHtml(r.id)}">
                <span>${r.enabled !== false ? '✓' : '○'}</span>
                <span>${escapeHtml(r.name)}</span>
                ${r.custom ? '<span style="font-size:10px;opacity:.7;">(custom)</span>' : ''}
              </button>
            `).join('')}
          </div>

          <div class="rbg-grid-2">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:12.5px;">Raw Salesforce Case / Datadog Log / HAR Input</strong>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="rbg-mini-btn" id="rbgLoadSampleBtn">Load Sample</button>
                  <button type="button" class="rbg-mini-btn" id="rbgClearRawBtn">Clear</button>
                </div>
              </div>
              <textarea id="rbgRawTextarea" class="rbg-textarea" placeholder="Paste customer logs, Salesforce threads, or stacktraces here...">${escapeHtml(ui.rawInput)}</textarea>
            </div>

            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:12.5px;">Sanitized Safe Output (Ready for Jira / Slack / AI)</strong>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="rbg-mini-btn" id="rbgCopyCleanBtn">📋 Copy Safe Text</button>
                  <button type="button" class="rbg-mini-btn" id="rbgAiScanBtn" ${ui.aiBusy ? 'disabled' : ''}>${ui.aiBusy ? '⏳ Auditing...' : '🤖 AI Compliance Audit'}</button>
                </div>
              </div>
              <textarea id="rbgCleanTextarea" class="rbg-textarea" readonly>${escapeHtml(scrubRes.cleaned)}</textarea>
            </div>
          </div>

          ${breakdown.length ? `
            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:11.5px;">
              <strong style="color:var(--text-secondary);">Redaction Breakdown:</strong>
              ${breakdown.map(([name, cnt]) => `<span class="rbg-badge rbg-b-warn">${escapeHtml(name)}: ${cnt}</span>`).join('')}
            </div>
          ` : ''}

          ${ui.aiAuditOutput ? `
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:12.5px;">🤖 AI SOC2 / GDPR Redaction Audit (${escapeHtml(ui.aiAuditOutput.engine.toUpperCase())})</strong>
                <button type="button" class="rbg-mini-btn" id="rbgCloseAiBtn">✕ Hide</button>
              </div>
              <div class="rbg-ai-box">${escapeHtml(ui.aiAuditOutput.text)}</div>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="rbg-card">
        <div class="rbg-card-head">
          <span>➕ Add Custom Company / Tenant Redaction Regex</span>
          <span class="rbg-badge rbg-b-ai">Applies Instantly</span>
        </div>
        <div class="rbg-card-body">
          <div style="display:grid;grid-template-columns:1fr 1.4fr 1fr auto;gap:8px;">
            <input type="text" id="rbgCustomName" class="rbg-input" placeholder="Rule Name (e.g. Tenant Org ID)" />
            <input type="text" id="rbgCustomRegex" class="rbg-input" placeholder="Regex (e.g. TENANT-[0-9]{6})" />
            <input type="text" id="rbgCustomTag" class="rbg-input" placeholder="Mask Tag (e.g. REDACTED_TENANT)" />
            <button type="button" class="btn-primary" id="rbgAddRuleBtn">+ Add Rule</button>
          </div>
          ${policy.customRules.length ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:4px;">
              ${policy.customRules.map((r) => `
                <span class="rbg-badge rbg-b-muted">
                  ${escapeHtml(r.name)}: <code>/${escapeHtml(r.pattern)}/</code>
                  <button type="button" data-del-custom-rule="${escapeHtml(r.id)}" style="background:none;border:none;color:var(--status-crit);cursor:pointer;margin-left:4px;">✕</button>
                </span>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderRbacTab(activeUser) {
    const accounts = window.OpsModules?.getAccounts() || [];
    const isLead = activeUser.role === 'lead';
    return `
      <div class="rbg-card">
        <div class="rbg-card-head">
          <span>🪪 Authorized Workspace Accounts (Login Access)</span>
          <span class="rbg-badge rbg-b-ok">${accounts.length} Provisioned Users</span>
        </div>
        <div class="rbg-card-body" style="overflow-x:auto;">
          <table class="rbg-table">
            <thead>
              <tr><th>Member</th><th>Username</th><th>Designation</th><th>Allowed Role(s)</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${accounts.map((acc) => {
                const isCurrent = acc.id === activeUser.id;
                const leadCapable = acc.allowedRoles.includes('lead');
                return `
                  <tr>
                    <td><strong>${escapeHtml(acc.displayName)}</strong></td>
                    <td><code>${escapeHtml(acc.id)}</code></td>
                    <td>${escapeHtml(acc.title)}</td>
                    <td>
                      ${acc.allowedRoles.map((r) => `<span class="rbg-badge ${r === 'lead' ? 'rbg-b-ai' : 'rbg-b-ok'}">${escapeHtml(r.toUpperCase())}</span>`).join(' ')}
                      ${!leadCapable ? '<span style="font-size:11px;color:var(--text-muted);margin-left:4px;">(Locked to Specialist)</span>' : ''}
                    </td>
                    <td>${isCurrent ? '<span class="rbg-badge rbg-b-ok">● SIGNED IN</span>' : '<span class="rbg-badge rbg-b-muted">READY</span>'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="rbg-card">
        <div class="rbg-card-head">
          <span>👥 Role-Based Capability Matrix ${!isLead ? '<span class="rbg-badge rbg-b-warn">READ-ONLY FOR SPECIALIST</span>' : ''}</span>
          <div style="display:flex;gap:8px;">
            <button type="button" class="rbg-mini-btn" id="rbgTestGuardBtn">🧪 Test Active Role Guard</button>
            ${isLead ? '<button type="button" class="rbg-mini-btn" id="rbgResetRbacBtn">↺ Reset Defaults</button>' : ''}
          </div>
        </div>
        <div class="rbg-card-body" style="overflow-x:auto;">
          <table class="rbg-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Capability &amp; Permission Key</th>
                <th style="text-align:center;">Product Support Specialist<br/><small style="font-weight:400;">(Misba, Bhavana, Dayanidhi)</small></th>
                <th style="text-align:center;">Team Lead<br/><small style="font-weight:400;">(Dayanidhi)</small></th>
                <th style="text-align:center;">Executive View<br/><small style="font-weight:400;">(Dayanidhi)</small></th>
              </tr>
            </thead>
            <tbody>
              ${policy.permissions.map((p) => `
                <tr>
                  <td><span class="rbg-badge rbg-b-muted">${escapeHtml(p.category)}</span></td>
                  <td>
                    <strong>${escapeHtml(p.label)}</strong><br/>
                    <code style="font-size:10.5px;">${escapeHtml(p.key)}</code>
                  </td>
                  <td style="text-align:center;"><input type="checkbox" data-perm-key="${escapeHtml(p.key)}" data-perm-role="specialist" ${p.specialist ? 'checked' : ''} ${!isLead ? 'disabled' : ''} /></td>
                  <td style="text-align:center;"><input type="checkbox" data-perm-key="${escapeHtml(p.key)}" data-perm-role="lead" ${p.lead ? 'checked' : ''} ${!isLead ? 'disabled' : ''} /></td>
                  <td style="text-align:center;"><input type="checkbox" data-perm-key="${escapeHtml(p.key)}" data-perm-role="exec" ${p.exec ? 'checked' : ''} ${!isLead ? 'disabled' : ''} /></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAuditTab(chainStatus) {
    const q = ui.auditFilter.trim().toLowerCase();
    const accounts = window.OpsModules?.getAccounts() || [];
    const list = auditEntries.filter((e) => {
      if (ui.auditSev !== 'all' && e.severity !== ui.auditSev) return false;
      if (ui.auditActor !== 'all' && e.actor.toLowerCase() !== ui.auditActor.toLowerCase()) return false;
      if (!q) return true;
      return e.action.toLowerCase().includes(q) || e.detail.toLowerCase().includes(q) || e.actor.toLowerCase().includes(q) || e.id.toLowerCase().includes(q);
    });

    return `
      <div class="rbg-card">
        <div class="rbg-card-head">
          <span>📜 Hash-Chained ITIL Action Audit Trail (${chainStatus.valid ? `✓ ${chainStatus.checked} entries intact` : `⚠️ Broken at ${escapeHtml(chainStatus.brokenAt)}`})</span>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            <button type="button" class="rbg-mini-btn" id="rbgAiAuditLogBtn" ${ui.aiBusy ? 'disabled' : ''}>🤖 AI Security Review</button>
            <button type="button" class="rbg-mini-btn" id="rbgExportCsvBtn">⬇ Export .csv</button>
            <button type="button" class="rbg-mini-btn" id="rbgExportJsonBtn">⬇ Export .json</button>
          </div>
        </div>
        <div class="rbg-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <input type="search" id="rbgAuditSearch" class="rbg-input" style="flex:1;min-width:200px;" value="${escapeHtml(ui.auditFilter)}" placeholder="Filter audit trail by action, actor, or detail..." />
            <select id="rbgAuditActorSel" class="rbg-select" style="width:155px;">
              <option value="all" ${ui.auditActor === 'all' ? 'selected' : ''}>All Users</option>
              ${accounts.map((a) => `<option value="${escapeHtml(a.displayName)}" ${ui.auditActor === a.displayName ? 'selected' : ''}>${escapeHtml(a.displayName)}</option>`).join('')}
            </select>
            <select id="rbgAuditSevSel" class="rbg-select" style="width:150px;">
              <option value="all" ${ui.auditSev === 'all' ? 'selected' : ''}>All Severities</option>
              <option value="info" ${ui.auditSev === 'info' ? 'selected' : ''}>Info</option>
              <option value="warn" ${ui.auditSev === 'warn' ? 'selected' : ''}>Warning / Denied</option>
              <option value="crit" ${ui.auditSev === 'crit' ? 'selected' : ''}>Critical</option>
            </select>
            <button type="button" class="btn-secondary" id="rbgAddNoteBtn">+ Log Manual ITIL Note</button>
          </div>

          ${ui.aiAuditOutput ? `<div class="rbg-ai-box">${escapeHtml(ui.aiAuditOutput.text)}</div>` : ''}

          <div style="overflow-x:auto;max-height:430px;">
            <table class="rbg-table">
              <thead>
                <tr><th>ID &amp; Time</th><th>Actor / Role</th><th>Action</th><th>Severity</th><th>Details</th><th>Chain Hash</th></tr>
              </thead>
              <tbody>
                ${list.slice(0, 120).map((e) => `
                  <tr>
                    <td style="white-space:nowrap;">
                      <strong>${escapeHtml(e.id)}</strong><br/>
                      <span style="font-size:10.5px;color:var(--text-muted);">${new Date(e.ts).toLocaleString()}</span>
                    </td>
                    <td>
                      <strong>${escapeHtml(e.actor)}</strong><br/>
                      <span class="rbg-badge ${e.role === 'lead' ? 'rbg-b-ai' : 'rbg-b-ok'}">${escapeHtml(e.role)}</span>
                    </td>
                    <td><code>${escapeHtml(e.action)}</code></td>
                    <td><span class="rbg-badge ${e.severity === 'crit' ? 'rbg-b-crit' : e.severity === 'warn' ? 'rbg-b-warn' : 'rbg-b-ok'}">${escapeHtml(e.severity.toUpperCase())}</span></td>
                    <td style="max-width:360px;color:var(--text-secondary);">${escapeHtml(e.detail)}</td>
                    <td><code style="font-size:10.5px;">${escapeHtml(e.hash)}</code></td>
                  </tr>
                `).join('') || `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:18px;">No audit records match your filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderPoliciesTab(role) {
    const locked = role !== 'lead';
    return `
      <div class="rbg-card">
        <div class="rbg-card-head">
          <span>⏱️ Workspace Session Protection &amp; Compliance Guardrails</span>
          ${locked ? '<span class="rbg-badge rbg-b-warn">TEAM LEAD ONLY</span>' : ''}
        </div>
        <div class="rbg-card-body">
          <div class="rbg-toggle-row">
            <div>
              <strong>Automatic Idle Session Lock</strong><br/>
              <small style="color:var(--text-muted);">Returns to the liquid-glass login gate after inactivity.</small>
            </div>
            <select id="rbgIdleSelect" class="rbg-select" style="width:170px;" ${locked ? 'disabled' : ''}>
              <option value="0" ${policy.idleTimeoutMin === 0 ? 'selected' : ''}>Disabled (Manual Lock)</option>
              <option value="5" ${policy.idleTimeoutMin === 5 ? 'selected' : ''}>5 Minutes (Strict)</option>
              <option value="15" ${policy.idleTimeoutMin === 15 ? 'selected' : ''}>15 Minutes</option>
              <option value="30" ${policy.idleTimeoutMin === 30 ? 'selected' : ''}>30 Minutes (Recommended)</option>
              <option value="60" ${policy.idleTimeoutMin === 60 ? 'selected' : ''}>60 Minutes</option>
            </select>
          </div>

          <label class="rbg-toggle-row">
            <div>
              <strong>Strict Executive Read-Only Guard</strong><br/>
              <small style="color:var(--text-muted);">Blocks write/delete mutations when demonstrating dashboards in Exec perspective.</small>
            </div>
            <input type="checkbox" id="rbgExecGuardCheck" ${policy.execReadOnlyGuard ? 'checked' : ''} ${locked ? 'disabled' : ''} />
          </label>

          <label class="rbg-toggle-row">
            <div>
              <strong>Enforce Pre-Share PII Scrubbing Advisory</strong><br/>
              <small style="color:var(--text-muted);">Flags raw Salesforce/Datadog payloads before external sharing or AI submission.</small>
            </div>
            <input type="checkbox" id="rbgScrubAdvCheck" ${policy.enforceScrubBeforeCopy ? 'checked' : ''} ${locked ? 'disabled' : ''} />
          </label>
        </div>
      </div>
    `;
  }

  function wireEvents(ctx, scrubRes, role) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    q('rbgLockNowBtn')?.addEventListener('click', () => {
      appendAudit('auth:manual_lock', 'Manual workspace lock / user switch initiated from Part 05.', 'info');
      document.getElementById('topLockBtn')?.click();
    });

    q('rbgVerifyBtn')?.addEventListener('click', () => {
      ui.chainCheck = verifyAuditChain();
      ctx.toast(ui.chainCheck.valid
        ? `Audit chain verified intact (${ui.chainCheck.checked} hash-linked entries).`
        : `Integrity warning: Chain break detected at ${ui.chainCheck.brokenAt}!`, 4000);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-rbg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.tab = btn.dataset.rbgTab;
        ui.aiAuditOutput = null;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-toggle-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (role === 'exec' || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Toggle PII Scrubber Rule'))) return;
        const id = btn.dataset.toggleRule;
        const toggleIn = (arr) => arr.forEach((r) => { if (r.id === id) r.enabled = r.enabled === false; });
        toggleIn(policy.rules);
        toggleIn(policy.customRules);
        savePolicy();
        renderUI(ctx);
      });
    });

    q('rbgRawTextarea')?.addEventListener('input', (e) => {
      ui.rawInput = e.target.value;
      const res = runScrubber(ui.rawInput);
      const outEl = q('rbgCleanTextarea');
      if (outEl) outEl.value = res.cleaned;
    });

    q('rbgLoadSampleBtn')?.addEventListener('click', () => { ui.rawInput = SAMPLE_DIRTY_PAYLOAD; renderUI(ctx); });
    q('rbgClearRawBtn')?.addEventListener('click', () => { ui.rawInput = ''; ui.aiAuditOutput = null; renderUI(ctx); });
    q('rbgCopyCleanBtn')?.addEventListener('click', () => {
      const fresh = runScrubber(ui.rawInput);
      navigator.clipboard?.writeText(fresh.cleaned);
      appendAudit('rbac:scrub_copied', `Copied sanitized log/case payload (${fresh.totalRedactions} items masked).`, 'info');
      ctx.toast(`Copied sanitized output (${fresh.totalRedactions} sensitive items redacted).`);
    });

    q('rbgAiScanBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 (AI Gateway) first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const safeText = runScrubber(ui.rawInput).cleaned;
        ui.aiAuditOutput = await window.OpsAI.ask({
          task: 'general',
          prompt: `Perform a quick SOC2/GDPR compliance check on this ALREADY-REDACTED support log before pasting into a Jira engineering ticket. Point out if any subtle customer identifiers, internal hostnames, or secrets remain:\n\n${safeText}`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });
    q('rbgCloseAiBtn')?.addEventListener('click', () => { ui.aiAuditOutput = null; renderUI(ctx); });

    q('rbgAddRuleBtn')?.addEventListener('click', () => {
      if (role === 'exec' || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Add Custom PII Rule'))) return;
      const name = (q('rbgCustomName')?.value || '').trim();
      const pattern = (q('rbgCustomRegex')?.value || '').trim();
      const tag = (q('rbgCustomTag')?.value || 'REDACTED_CUSTOM').trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      if (!name || !pattern) { ctx.toast('Enter both a Rule Name and Regex pattern.'); return; }
      try { new RegExp(pattern, 'g'); } catch (err) { ctx.toast(`Invalid Regex: ${err.message}`); return; }

      policy.customRules.push({ id: 'cust_' + Date.now().toString(36), name, pattern, tag, flags: 'g', enabled: true, custom: true });
      savePolicy();
      appendAudit('rbac:custom_rule_added', `Added custom PII regex detector '${name}' (/${pattern}/).`, 'info');
      ctx.toast(`Added custom detector '${name}'.`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-custom-rule]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (role === 'exec' || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Delete Custom PII Rule'))) return;
        policy.customRules = policy.customRules.filter((r) => r.id !== btn.dataset.delCustomRule);
        savePolicy();
        ctx.toast('Removed custom detector.');
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-perm-key]').forEach((chk) => {
      chk.addEventListener('change', () => {
        if (role !== 'lead') return;
        const key = chk.dataset.permKey;
        const targetRole = chk.dataset.permRole;
        const perm = policy.permissions.find((p) => p.key === key);
        if (perm) {
          perm[targetRole] = chk.checked;
          savePolicy();
          appendAudit('rbac:policy_changed', `Permission '${key}' set to ${chk.checked} for role '${targetRole}'.`, 'warn');
          ctx.toast(`Updated '${key}' for ${targetRole.toUpperCase()}.`);
        }
      });
    });

    q('rbgTestGuardBtn')?.addEventListener('click', () => {
      const allowed = OpsGuard.guardAction('cab:approve_rfc', 'Approve Emergency CAB RFC');
      if (allowed) ctx.toast('Access Granted: Current role is authorized to approve Emergency CAB RFCs.');
    });

    q('rbgResetRbacBtn')?.addEventListener('click', () => {
      if (role !== 'lead') { ctx.toast('Access Denied: Only Team Lead can reset RBAC defaults.'); return; }
      policy.permissions = DEFAULT_PERMISSIONS.map((p) => ({ ...p }));
      savePolicy();
      appendAudit('rbac:policy_reset', 'Restored default RBAC permission matrix.', 'warn');
      ctx.toast('Restored default RBAC matrix.');
      renderUI(ctx);
    });

    q('rbgAuditSearch')?.addEventListener('input', (e) => {
      ui.auditFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#rbgAuditSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('rbgAuditActorSel')?.addEventListener('change', (e) => { ui.auditActor = e.target.value; renderUI(ctx); });
    q('rbgAuditSevSel')?.addEventListener('change', (e) => { ui.auditSev = e.target.value; renderUI(ctx); });

    q('rbgAddNoteBtn')?.addEventListener('click', async () => {
      if (role === 'exec') { ctx.toast('Access Denied: Executive view is read-only.'); return; }
      const note = prompt('Enter manual ITIL compliance or handover audit note:');
      if (!note || !note.trim()) return;
      await appendAudit('itil:manual_note', note.trim(), 'info');
      ctx.toast('Appended signed entry to ITIL Audit Trail.');
      renderUI(ctx);
    });

    q('rbgExportCsvBtn')?.addEventListener('click', () => {
      const header = 'ID,Timestamp,Actor,Role,Action,Severity,Detail,Hash\n';
      const rows = auditEntries.map((e) =>
        [e.id, e.ts, e.actor, e.role, e.action, e.severity, `"${String(e.detail).replace(/"/g, '""')}"`, e.hash].join(',')
      ).join('\n');
      downloadFile(header + rows, `opscommand360-audit-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast('Exported ITIL Audit Trail (.csv).');
    });
    q('rbgExportJsonBtn')?.addEventListener('click', () => {
      downloadFile(JSON.stringify({ verified: verifyAuditChain(), entries: auditEntries }, null, 2), `opscommand360-audit-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast('Exported ITIL Audit Trail (.json).');
    });

    q('rbgAiAuditLogBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 (AI Gateway) first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const recent = auditEntries.slice(0, 25).map((e) => `[${e.ts}] ${e.actor}(${e.role}) ${e.action} [${e.severity}]: ${e.detail}`).join('\n');
        ui.aiAuditOutput = await window.OpsAI.ask({
          task: 'general',
          prompt: `Review these recent ITIL workspace audit events for Dayanidhi, Misba, and Bhavana for anomalies, access denials, or compliance recommendations:\n\n${recent}`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('rbgIdleSelect')?.addEventListener('change', (e) => {
      if (role !== 'lead') return;
      policy.idleTimeoutMin = Number(e.target.value);
      savePolicy();
      appendAudit('rbac:idle_policy', `Idle auto-lock updated to ${policy.idleTimeoutMin ? policy.idleTimeoutMin + ' minutes' : 'Disabled'}.`, 'info');
      ctx.toast(`Idle auto-lock set to ${policy.idleTimeoutMin ? policy.idleTimeoutMin + 'm' : 'Disabled'}.`);
      renderUI(ctx);
    });
    q('rbgExecGuardCheck')?.addEventListener('change', (e) => {
      if (role !== 'lead') return;
      policy.execReadOnlyGuard = e.target.checked;
      savePolicy();
      ctx.toast(`Executive Read-Only Guard ${e.target.checked ? 'enabled' : 'disabled'}.`);
    });
    q('rbgScrubAdvCheck')?.addEventListener('change', (e) => {
      if (role !== 'lead') return;
      policy.enforceScrubBeforeCopy = e.target.checked;
      savePolicy();
      ctx.toast(`Pre-share PII advisory ${e.target.checked ? 'enabled' : 'disabled'}.`);
    });
  }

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