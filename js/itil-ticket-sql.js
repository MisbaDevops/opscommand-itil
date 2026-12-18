/* ==========================================================================
   PART 15: OpsCommand 360 — In-Browser Ticket SQL & Salesforce SOQL Workbench
   File: js/itil-ticket-sql.js
   Exposes: window.OpsSQL (In-Browser SQL/SOQL Engine & Virtual Table Bridge)
   Registers: Auto-matches Part 15 manifest ID (fallback: 'itil-ticket-sql')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '15')?.id) ||
    'itil-ticket-sql';
  const VAULT_NS = 'itil_ticket_sql';

  /* ------------------------------------------------------------------------
     1. BUILT-IN SALESFORCE SOQL & ITIL SQL QUERY PRESETS
     ------------------------------------------------------------------------ */
  const PRESET_QUERIES = [
    {
      id: 'pre_p0_p1',
      name: '🔥 Open P0 / P1 Critical Cases (SOQL)',
      category: 'Ticketing',
      desc: 'Active high-severity Salesforce cases with account, owner, queue, and Datadog trace ID.',
      sql: `SELECT CaseNumber, Priority, Status, Account.Name, Owner.Name, Queue, DatadogTraceId\nFROM Case\nWHERE Priority IN ('P0', 'P1') AND Status != 'Resolved'\nORDER BY Priority ASC\nLIMIT 25`
    },
    {
      id: 'pre_workload',
      name: '👥 Active Case Workload by Specialist',
      category: 'Team Lead',
      desc: 'Group open Salesforce cases across Dayanidhi, Misba, and Bhavana to balance shift load.',
      sql: `SELECT Owner.Name AS Specialist, COUNT(*) AS CaseCount\nFROM Case\nWHERE Status != 'Resolved'\nGROUP BY Owner.Name\nORDER BY CaseCount DESC`
    },
    {
      id: 'pre_queue_dist',
      name: '📥 Queue Distribution & Volume Breakdown',
      category: 'Team Lead',
      desc: 'Count total cases routed across L2, API & Integrations, L3 Bridge, and Billing queues.',
      sql: `SELECT Queue, COUNT(*) AS TotalCases\nFROM Case\nGROUP BY Queue\nORDER BY TotalCases DESC`
    },
    {
      id: 'pre_dsat_rescue',
      name: '🚨 Unrecovered Detractor Surveys (DSAT)',
      category: 'CSAT',
      desc: 'Pull 1★–3★ customer surveys from Part 14 that still need recovery outreach.',
      sql: `SELECT SurveyId, CaseNumber, AccountName, Owner, Rating, CES, RootCause, RecoveryStatus\nFROM CSAT_Survey\nWHERE Rating <= 3 AND RecoveryStatus != 'Recovered / Flipped'\nORDER BY Rating ASC`
    },
    {
      id: 'pre_csat_agent',
      name: '⭐ Average CSAT & Effort Score by Owner',
      category: 'CSAT',
      desc: 'Aggregate average CSAT star rating and Customer Effort Score (CES) per team member.',
      sql: `SELECT Owner, COUNT(*) AS Surveys, AVG(Rating) AS AvgRating, AVG(CES) AS AvgCES\nFROM CSAT_Survey\nGROUP BY Owner\nORDER BY AvgRating DESC`
    },
    {
      id: 'pre_pending_gates',
      name: '⚖️ Pending Service Request Approval Gates',
      category: 'Catalog',
      desc: 'Query Part 12 ITIL Service Requests currently waiting on Team Lead sign-off.',
      sql: `SELECT RequestId, CatalogCode, Title, AccountName, Risk, RequestedBy, Status\nFROM ServiceRequest\nWHERE Status = 'Pending Approval'\nORDER BY RequestId ASC`
    },
    {
      id: 'pre_enterprise_vip',
      name: '🏢 Enterprise 24/7 VIP Cases (LIKE Filter)',
      category: 'Ticketing',
      desc: 'Filter all Enterprise 24/7 entitlement cases with linked Jira keys and CMDB CIs.',
      sql: `SELECT CaseNumber, Account.Name, Entitlement, Priority, Status, JiraKey, CmdbCi\nFROM Case\nWHERE Entitlement LIKE '%Enterprise%'\nORDER BY Priority ASC`
    },
    {
      id: 'pre_audit_trail',
      name: '🛡️ Recent RBAC & Security Audit Events',
      category: 'Governance',
      desc: 'Inspect latest hash-chained actions logged in Part 05 Security & Audit Ledger.',
      sql: `SELECT Action, Actor, Role, Severity, Details, Timestamp\nFROM AuditLog\nORDER BY Timestamp DESC\nLIMIT 20`
    }
  ];

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let savedQueries = [];
  let queryHistory = [];

  const ui = {
    tab: 'studio', // 'studio' | 'saved' | 'history' | 'schema'
    sql: PRESET_QUERIES[0].sql,
    nlPrompt: '',
    nlBusy: false,
    aiSummaryBusy: false,
    aiSummary: null,
    selectedTable: 'Case',
    result: null,
    error: '',
    saveName: '',
    showSaveRow: false
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (sql- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('sql-styles')) return;
    const style = document.createElement('style');
    style.id = 'sql-styles';
    style.textContent = `
      .sql-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .sql-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .sql-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .sql-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .sql-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .sql-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .sql-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .sql-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .sql-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .sql-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .sql-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .sql-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .sql-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .sql-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .sql-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .sql-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .sql-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .sql-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }

      .sql-workbench { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 18px; align-items: start; }
      .sql-preset-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 14px; }

      .sql-schema-item {
        padding: 11px 13px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); cursor: pointer;
        transition: border-color var(--dur-fast), transform var(--dur-fast);
      }
      .sql-schema-item:hover { border-color: var(--accent-primary); transform: translateY(-1px); }
      .sql-schema-item.active { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.12); }

      .sql-col-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
      .sql-col-chip {
        padding: 3px 8px; border-radius: 7px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-family: var(--font-mono);
        font-size: 11px; cursor: pointer;
      }
      .sql-col-chip:hover { border-color: var(--accent-primary); color: var(--accent-primary); }

      .sql-input, .sql-select {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .sql-editor {
        width: 100%; min-height: 150px; padding: 14px 16px; border-radius: 12px;
        border: 1px solid var(--border-strong); background: var(--bg-input); color: var(--text-primary);
        font-family: var(--font-mono); font-size: 13px; line-height: 1.6; resize: vertical; outline: none;
        tab-size: 2;
      }
      .sql-input:focus, .sql-select:focus, .sql-editor:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .sql-table-wrap { overflow-x: auto; max-height: 440px; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .sql-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .sql-table th {
        text-align: left; padding: 11px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap; font-family: var(--font-mono);
      }
      .sql-table td { padding: 10px 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; max-width: 300px; word-break: break-word; }
      .sql-table tbody tr:hover td { background: var(--bg-hover); }

      .sql-chart-box {
        display: flex; flex-direction: column; gap: 8px; padding: 13px 15px; border-radius: 12px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle);
      }
      .sql-bar-row { display: grid; grid-template-columns: 165px 1fr 70px; gap: 10px; align-items: center; font-size: 12px; }
      .sql-bar-track { height: 9px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .sql-bar-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 320ms var(--ease-spring); }

      .sql-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .sql-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .sql-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .sql-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .sql-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .sql-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .sql-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .sql-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .sql-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .sql-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .sql-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 280px; overflow-y: auto;
      }

      .sql-case-link {
        background: rgba(14, 165, 233, 0.14); border: 1px solid rgba(14, 165, 233, 0.35);
        color: var(--accent-primary); border-radius: 7px; padding: 2px 8px;
        font-family: var(--font-mono); font-size: 12px; font-weight: 700; cursor: pointer;
      }
      .sql-case-link:hover { background: var(--accent-gradient); color: #fff; }

      @media (max-width: 960px) {
        .sql-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .sql-wrap { gap: 14px; }
        .sql-header { padding: 16px; }
        .sql-header h2 { font-size: 17px; }
        .sql-toolbar { width: 100%; }
        .sql-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .sql-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .sql-stat { padding: 13px 14px; }
        .sql-stat-val { font-size: 20px; }
        .sql-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .sql-tabs::-webkit-scrollbar { display: none; }
        .sql-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .sql-preset-grid { grid-template-columns: 1fr; }
        .sql-bar-row { grid-template-columns: 110px 1fr 52px; }
        .sql-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. VIRTUAL TABLE REGISTRY (LIVE BRIDGE TO PARTS 05, 07, 12 & 14)
     ------------------------------------------------------------------------ */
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

  async function ensureLiveDataSources() {
    await Promise.all([
      ensureScript('js/itil-ticket-queue.js', 'OpsTickets'),
      ensureScript('js/itil-service-catalog.js', 'OpsCatalog'),
      ensureScript('js/itil-csat-pulse.js', 'OpsCSAT')
    ]);
    await Promise.all([
      window.OpsTickets?.ready?.().catch(() => {}),
      window.OpsCatalog?.ready?.().catch(() => {}),
      window.OpsCSAT?.ready?.().catch(() => {})
    ]);
  }

  function buildVirtualTables() {
    const rawCases = window.OpsTickets?.list?.() || [];
    const casesRows = rawCases.map((c) => ({
      Id: c.id || '',
      CaseNumber: c.caseNumber || '',
      ItilType: c.itilType || 'Incident',
      Subject: c.subject || '',
      AccountName: c.accountName || '',
      'Account.Name': c.accountName || '',
      ContactName: c.contactName || '',
      'Contact.Name': c.contactName || '',
      Entitlement: c.entitlement || 'Standard',
      Priority: c.priority || 'P2',
      Status: c.status || 'New',
      Queue: c.queue || 'L2 Product Support',
      Owner: c.owner || 'Unassigned',
      'Owner.Name': c.owner || 'Unassigned',
      Origin: c.origin || 'Portal',
      CmdbCi: c.cmdbCi || '',
      DatadogTraceId: c.datadogTraceId || '',
      JiraKey: c.jiraKey || '',
      Tags: Array.isArray(c.tags) ? c.tags.join(', ') : String(c.tags || ''),
      CreatedDate: c.createdAt || ''
    }));

    const rawReqs = window.OpsCatalog?.listRequests?.() || [];
    const reqRows = rawReqs.map((r) => ({
      RequestId: r.id || '',
      CatalogCode: r.catalogCode || '',
      Title: r.title || '',
      Category: r.category || '',
      Risk: r.risk || 'Medium',
      AccountName: r.accountName || '',
      RequestedBy: r.requestedBy || '',
      AssignedTo: r.assignedTo || '',
      Status: r.status || '',
      ApprovedBy: r.approvedBy || '',
      LinkedCaseNumber: r.linkedCaseNumber || '',
      DueAt: r.dueAt || ''
    }));

    const rawSurveys = window.OpsCSAT?.list?.() || [];
    const csatRows = rawSurveys.map((s) => ({
      SurveyId: s.id || '',
      CaseId: s.caseId || '',
      CaseNumber: s.caseNumber || '',
      AccountName: s.accountName || '',
      ContactName: s.contactName || '',
      Entitlement: s.entitlement || '',
      Owner: s.owner || '',
      Rating: Number(s.rating || 0),
      CES: Number(s.ces || 0),
      RootCause: s.rootCause || '',
      RecoveryStatus: s.recoveryStatus || '',
      Comment: s.comment || '',
      SubmittedAt: s.submittedAt || ''
    }));

    const rawAudits = window.OpsGuard?.getAuditLog?.() || window.OpsGuard?.getLogs?.() || window.OpsGuard?.listAudit?.() || [];
    const auditRows = (Array.isArray(rawAudits) ? rawAudits : []).slice(0, 200).map((a, idx) => ({
      LogId: a.id || `AUD-${idx + 1}`,
      Action: a.action || a.event || '',
      Actor: a.actor || a.user || 'System',
      Role: a.role || '',
      Severity: a.severity || a.level || 'info',
      Details: a.detail || a.details || a.message || '',
      Timestamp: a.ts || a.timestamp || a.at || ''
    }));

    return {
      Case: {
        name: 'Case',
        aliases: ['case', 'cases', 'ticket', 'tickets', 'sf_cases'],
        icon: '🎫',
        source: 'Part 07 (OpsTickets)',
        columns: ['CaseNumber', 'Priority', 'Status', 'Account.Name', 'Owner.Name', 'Queue', 'Entitlement', 'ItilType', 'Subject', 'CmdbCi', 'DatadogTraceId', 'JiraKey', 'Origin', 'Tags', 'CreatedDate'],
        rows: casesRows
      },
      ServiceRequest: {
        name: 'ServiceRequest',
        aliases: ['servicerequest', 'servicerequests', 'service_requests', 'requests', 'catalog'],
        icon: '📋',
        source: 'Part 12 (OpsCatalog)',
        columns: ['RequestId', 'CatalogCode', 'Title', 'Category', 'Risk', 'AccountName', 'RequestedBy', 'AssignedTo', 'Status', 'ApprovedBy', 'LinkedCaseNumber', 'DueAt'],
        rows: reqRows
      },
      CSAT_Survey: {
        name: 'CSAT_Survey',
        aliases: ['csat_survey', 'csat_surveys', 'csat', 'surveys', 'dsat'],
        icon: '💬',
        source: 'Part 14 (OpsCSAT)',
        columns: ['SurveyId', 'CaseNumber', 'AccountName', 'ContactName', 'Owner', 'Rating', 'CES', 'RootCause', 'RecoveryStatus', 'Entitlement', 'Comment', 'SubmittedAt'],
        rows: csatRows
      },
      AuditLog: {
        name: 'AuditLog',
        aliases: ['auditlog', 'auditlogs', 'audit_log', 'audit_logs', 'audit'],
        icon: '🛡️',
        source: 'Part 05 (OpsGuard)',
        columns: ['LogId', 'Action', 'Actor', 'Role', 'Severity', 'Details', 'Timestamp'],
        rows: auditRows
      }
    };
  }

  /* ------------------------------------------------------------------------
     4. ZERO-DEPENDENCY IN-BROWSER SQL & SALESFORCE SOQL QUERY ENGINE
     ------------------------------------------------------------------------ */
  function splitTopLevel(str, delimiterRegex) {
    const out = [];
    let cur = '';
    let quoteChar = '';
    let depth = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if ((ch === "'" || ch === '"') && str[i - 1] !== '\\') {
        if (!quoteChar) quoteChar = ch;
        else if (quoteChar === ch) quoteChar = '';
        cur += ch;
        continue;
      }
      if (!quoteChar) {
        if (ch === '(') depth++;
        else if (ch === ')' && depth > 0) depth--;
        if (depth === 0) {
          const rest = str.slice(i);
          const m = rest.match(delimiterRegex);
          if (m && m.index === 0) {
            out.push(cur.trim());
            cur = '';
            i += m[0].length - 1;
            continue;
          }
        }
      }
      cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }

  function stripOuterParens(str) {
    let s = str.trim();
    while (s.startsWith('(') && s.endsWith(')')) {
      let depth = 0;
      let q = '';
      let enclosesAll = true;
      for (let i = 0; i < s.length; i++) {
        const ch = s[i];
        if ((ch === "'" || ch === '"') && s[i - 1] !== '\\') {
          if (!q) q = ch;
          else if (q === ch) q = '';
          continue;
        }
        if (q) continue;
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        if (depth === 0 && i < s.length - 1) { enclosesAll = false; break; }
      }
      if (!enclosesAll) break;
      s = s.slice(1, -1).trim();
    }
    return s;
  }

  function stripSqlComments(raw) {
    let out = '';
    let q = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if ((ch === "'" || ch === '"') && raw[i - 1] !== '\\') {
        if (!q) q = ch;
        else if (q === ch) q = '';
        out += ch;
        continue;
      }
      if (!q && ch === '-' && raw[i + 1] === '-') {
        while (i < raw.length && raw[i] !== '\n') i++;
        out += ' ';
        continue;
      }
      out += ch;
    }
    return out;
  }

  function resolveField(row, fieldName) {
    if (!row || !fieldName) return undefined;
    const clean = fieldName.trim().replace(/^["`]|["`]$/g, '');
    if (clean in row) return row[clean];
    const lower = clean.toLowerCase();
    for (const k of Object.keys(row)) {
      if (k.toLowerCase() === lower) return row[k];
    }
    // Support Salesforce dot-to-flat fallback (e.g. Account.Name -> AccountName)
    const flat = lower.replace(/\./g, '');
    for (const k of Object.keys(row)) {
      if (k.toLowerCase().replace(/\./g, '') === flat) return row[k];
    }
    return undefined;
  }

  function parseLiteral(raw) {
    const t = raw.trim();
    if (/^'(.*)'$/s.test(t)) return t.slice(1, -1).replace(/\\'/g, "'");
    if (/^"(.*)"$/s.test(t)) return t.slice(1, -1);
    if (/^null$/i.test(t)) return null;
    if (/^true$/i.test(t)) return true;
    if (/^false$/i.test(t)) return false;
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    return t;
  }

  function evalCondition(row, condStr) {
    const raw = condStr.trim();
    const s = stripOuterParens(raw);
    if (s !== raw) return evalWhere(row, s);

    // IS NULL / IS NOT NULL
    let m = s.match(/^([A-Za-z0-9_.`"]+)\s+IS\s+(NOT\s+)?NULL$/i);
    if (m) {
      const val = resolveField(row, m[1]);
      const isNull = val === null || val === undefined || String(val).trim() === '';
      return m[2] ? !isNull : isNull;
    }

    // IN (...) / NOT IN (...)
    m = s.match(/^([A-Za-z0-9_.`"]+)\s+(NOT\s+)?IN\s*\(([\s\S]+)\)$/i);
    if (m) {
      const val = resolveField(row, m[1]);
      const items = splitTopLevel(m[3], /^,/).map(parseLiteral);
      const found = items.some((it) => String(it).toLowerCase() === String(val ?? '').toLowerCase());
      return m[2] ? !found : found;
    }

    // LIKE / NOT LIKE
    m = s.match(/^([A-Za-z0-9_.`"]+)\s+(NOT\s+)?LIKE\s+([\s\S]+)$/i);
    if (m) {
      const val = String(resolveField(row, m[1]) ?? '');
      const pattern = String(parseLiteral(m[3]));
      const esc = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
      const matched = new RegExp(`^${esc}$`, 'i').test(val);
      return m[2] ? !matched : matched;
    }

    // Binary comparison (=, !=, <>, >=, <=, >, <)
    m = s.match(/^([A-Za-z0-9_.`"]+)\s*(!=|<>|>=|<=|=|>|<)\s*([\s\S]+)$/);
    if (!m) {
      throw new Error(`Unsupported WHERE condition: "${s}"`);
    }

    const leftRaw = resolveField(row, m[1]);
    const op = m[2];
    const rightVal = parseLiteral(m[3]);

    const bothNum =
      typeof rightVal === 'number' &&
      leftRaw !== '' &&
      leftRaw !== null &&
      leftRaw !== undefined &&
      !Number.isNaN(Number(leftRaw));

    const lv = bothNum ? Number(leftRaw) : String(leftRaw ?? '').toLowerCase();
    const rv = bothNum ? rightVal : String(rightVal ?? '').toLowerCase();

    switch (op) {
      case '=': return lv === rv;
      case '!=':
      case '<>': return lv !== rv;
      case '>': return lv > rv;
      case '<': return lv < rv;
      case '>=': return lv >= rv;
      case '<=': return lv <= rv;
      default: return false;
    }
  }

  function evalWhere(row, whereClause) {
    if (!whereClause) return true;
    const orBranches = splitTopLevel(whereClause, /^\bOR\b/i);
    return orBranches.some((branch) => {
      const andParts = splitTopLevel(branch, /^\bAND\b/i);
      return andParts.every((cond) => evalCondition(row, cond));
    });
  }

  function executeQuery(rawSql) {
    const t0 = performance.now();
    const cleaned = stripSqlComments(String(rawSql || ''))
      .replace(/;\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) throw new Error('Enter a SELECT query to run.');

    const match = cleaned.match(
      /^SELECT\s+([\s\S]+?)\s+FROM\s+([A-Za-z0-9_]+)(?:\s+WHERE\s+([\s\S]+?))?(?:\s+GROUP\s+BY\s+([A-Za-z0-9_.,\s]+?))?(?:\s+ORDER\s+BY\s+([\s\S]+?))?(?:\s+LIMIT\s+(\d+))?$/i
    );
    if (!match) {
      throw new Error('Syntax error. Expected: SELECT <fields> FROM <Table> [WHERE ...] [GROUP BY ...] [ORDER BY ...] [LIMIT n]');
    }

    const [, selectPart, fromRaw, wherePart, groupByPart, orderByPart, limitPart] = match;
    const tables = buildVirtualTables();
    const targetKey = Object.keys(tables).find((k) => tables[k].aliases.includes(fromRaw.toLowerCase()));
    if (!targetKey) {
      throw new Error(`Unknown table "${fromRaw}". Available tables: ${Object.keys(tables).join(', ')}`);
    }

    const tableMeta = tables[targetKey];
    let rows = tableMeta.rows.filter((r) => evalWhere(r, wherePart));
    const totalMatched = rows.length;

    // Parse SELECT items
    const selectItems = splitTopLevel(selectPart, /^,/).map((item) => {
      const asMatch = item.match(/^([\s\S]+?)\s+AS\s+([A-Za-z0-9_]+)$/i);
      const expr = (asMatch ? asMatch[1] : item).trim();
      const alias = (asMatch ? asMatch[2] : expr).trim();
      const aggMatch = expr.match(/^(COUNT|AVG|SUM|MIN|MAX)\s*\(\s*([^)]+)\s*\)$/i);
      return {
        raw: item,
        expr,
        alias,
        aggFn: aggMatch ? aggMatch[1].toUpperCase() : null,
        aggField: aggMatch ? aggMatch[2].trim() : null
      };
    });

    const hasAgg = selectItems.some((s) => s.aggFn);
    const isAggregate = Boolean(groupByPart) || hasAgg;
    let outputColumns = [];
    let outputRows = [];

    const calcAgg = (fn, field, groupRows) => {
      if (fn === 'COUNT') {
        if (field === '*') return groupRows.length;
        return groupRows.filter((r) => {
          const v = resolveField(r, field);
          return v !== undefined && v !== null && String(v) !== '';
        }).length;
      }
      const nums = groupRows
        .map((r) => resolveField(r, field))
        .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
        .map((v) => Number(v))
        .filter((n) => Number.isFinite(n));
      if (!nums.length) return 0;
      if (fn === 'SUM') return Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
      if (fn === 'AVG') return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
      if (fn === 'MIN') return Math.min(...nums);
      if (fn === 'MAX') return Math.max(...nums);
      return 0;
    };

    if (isAggregate) {
      const groupFields = groupByPart ? groupByPart.split(',').map((s) => s.trim()).filter(Boolean) : [];
      const groups = new Map();
      if (groupFields.length) {
        rows.forEach((r) => {
          const key = groupFields.map((gf) => String(resolveField(r, gf) ?? 'Unassigned')).join(' || ');
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(r);
        });
      } else {
        groups.set('__ALL__', rows);
      }

      outputColumns = selectItems.map((s) => s.alias);
      groups.forEach((gRows) => {
        const obj = {};
        selectItems.forEach((si) => {
          obj[si.alias] = si.aggFn
            ? calcAgg(si.aggFn, si.aggField, gRows)
            : (resolveField(gRows[0], si.expr) ?? '—');
        });
        outputRows.push(obj);
      });
    } else if (selectItems.length === 1 && selectItems[0].expr === '*') {
      outputColumns = tableMeta.columns.slice();
      outputRows = rows.map((r) => {
        const obj = {};
        outputColumns.forEach((c) => { obj[c] = resolveField(r, c) ?? ''; });
        return obj;
      });
    } else {
      outputColumns = selectItems.map((s) => s.alias);
      outputRows = rows.map((r) => {
        const obj = {};
        selectItems.forEach((si) => { obj[si.alias] = resolveField(r, si.expr) ?? ''; });
        return obj;
      });
    }

    // ORDER BY
    if (orderByPart) {
      const parts = orderByPart.trim().split(/\s+/);
      const col = parts[0];
      const dir = (parts[1] || 'ASC').toUpperCase() === 'DESC' ? -1 : 1;
      outputRows.sort((a, b) => {
        const va = resolveField(a, col);
        const vb = resolveField(b, col);
        const na = Number(va);
        const nb = Number(vb);
        if (va !== '' && vb !== '' && Number.isFinite(na) && Number.isFinite(nb)) {
          return (na - nb) * dir;
        }
        return String(va ?? '').localeCompare(String(vb ?? '')) * dir;
      });
    }

    // LIMIT
    if (limitPart !== undefined) {
      outputRows = outputRows.slice(0, Math.max(0, Number(limitPart)));
    }

    return {
      tableName: tableMeta.name,
      columns: outputColumns,
      rows: outputRows,
      totalMatched,
      isAggregate,
      executionMs: Math.max(0.2, Number((performance.now() - t0).toFixed(1))),
      sql: rawSql.trim(),
      executedAt: new Date().toISOString()
    };
  }

  /* ------------------------------------------------------------------------
     5. NATURAL LANGUAGE -> SQL/SOQL TRANSLATOR (AI + ZERO-KEY FALLBACK)
     ------------------------------------------------------------------------ */
  function localNlToSql(prompt) {
    const p = prompt.toLowerCase();
    if (/(csat|dsat|survey|detractor|rating|ces)/i.test(p)) {
      if (/(average|avg|by owner|by agent|by specialist|group)/i.test(p)) {
        return `SELECT Owner, COUNT(*) AS Surveys, AVG(Rating) AS AvgRating, AVG(CES) AS AvgCES\nFROM CSAT_Survey\nGROUP BY Owner\nORDER BY AvgRating DESC`;
      }
      if (/(detractor|unhappy|low|bad|dsat|1|2|3)/i.test(p)) {
        return `SELECT SurveyId, CaseNumber, AccountName, Owner, Rating, RootCause, RecoveryStatus\nFROM CSAT_Survey\nWHERE Rating <= 3\nORDER BY Rating ASC`;
      }
      return `SELECT SurveyId, CaseNumber, AccountName, Owner, Rating, CES, RecoveryStatus\nFROM CSAT_Survey\nORDER BY Rating ASC`;
    }

    if (/(service request|catalog|approval|pending gate)/i.test(p)) {
      if (/pending/i.test(p)) {
        return `SELECT RequestId, CatalogCode, Title, AccountName, Risk, RequestedBy, Status\nFROM ServiceRequest\nWHERE Status = 'Pending Approval'`;
      }
      return `SELECT RequestId, Title, Category, Risk, AccountName, AssignedTo, Status\nFROM ServiceRequest\nORDER BY RequestId DESC`;
    }

    if (/(audit|rbac|security log|policy)/i.test(p)) {
      return `SELECT Action, Actor, Role, Severity, Details, Timestamp\nFROM AuditLog\nORDER BY Timestamp DESC\nLIMIT 25`;
    }

    // Default to Case (SOQL)
    const where = [];
    if (/\bp0\b/i.test(p) && /\bp1\b/i.test(p)) where.push(`Priority IN ('P0', 'P1')`);
    else if (/\bp0\b|critical/i.test(p)) where.push(`Priority = 'P0'`);
    else if (/\bp1\b|high/i.test(p)) where.push(`Priority = 'P1'`);

    if (/misba/i.test(p)) where.push(`Owner.Name = 'Misba'`);
    else if (/bhavana/i.test(p)) where.push(`Owner.Name = 'Bhavana'`);
    else if (/dayanidhi/i.test(p)) where.push(`Owner.Name = 'Dayanidhi'`);

    if (/open|active|unresolved/i.test(p)) where.push(`Status != 'Resolved'`);
    else if (/escalat/i.test(p)) where.push(`Status LIKE '%Escalat%'`);

    if (/enterprise/i.test(p)) where.push(`Entitlement LIKE '%Enterprise%'`);

    if (/(count|group|by owner|by specialist|workload)/i.test(p)) {
      return `SELECT Owner.Name AS Specialist, COUNT(*) AS CaseCount\nFROM Case${where.length ? `\nWHERE ${where.join(' AND ')}` : ''}\nGROUP BY Owner.Name\nORDER BY CaseCount DESC`;
    }
    if (/by queue/i.test(p)) {
      return `SELECT Queue, COUNT(*) AS CaseCount\nFROM Case${where.length ? `\nWHERE ${where.join(' AND ')}` : ''}\nGROUP BY Queue\nORDER BY CaseCount DESC`;
    }

    return `SELECT CaseNumber, Priority, Status, Account.Name, Owner.Name, Queue, Subject\nFROM Case${where.length ? `\nWHERE ${where.join(' AND ')}` : ''}\nORDER BY Priority ASC\nLIMIT 25`;
  }

  /* ------------------------------------------------------------------------
     6. VAULT PERSISTENCE, EXPORTS & GLOBAL API: window.OpsSQL
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const sq = await window.OpsVault.ns(VAULT_NS).get('saved_queries_v1');
        const hist = await window.OpsVault.ns(VAULT_NS).get('query_history_v1');
        if (Array.isArray(sq)) savedQueries = sq;
        if (Array.isArray(hist)) queryHistory = hist;
      } catch {}
    }
  }

  async function persist() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    await ns.set('saved_queries_v1', savedQueries.slice(0, 40), { pinned: true });
    await ns.set('query_history_v1', queryHistory.slice(0, 25));
  }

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

  function resultsToCsv(res) {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = res.columns.map(esc).join(',');
    const body = res.rows.map((r) => res.columns.map((c) => esc(r[c])).join(',')).join('\n');
    return `${head}\n${body}`;
  }

  function resultsToMarkdown(res) {
    const head = `| ${res.columns.join(' | ')} |`;
    const sep = `| ${res.columns.map(() => '---').join(' | ')} |`;
    const rows = res.rows.map((r) => `| ${res.columns.map((c) => String(r[c] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`);
    return [head, sep, ...rows].join('\n');
  }

  function findCaseIdByNumber(caseNum) {
    const clean = String(caseNum || '').trim();
    const list = window.OpsTickets?.list?.() || [];
    return list.find((c) => String(c.caseNumber) === clean)?.id || '';
  }

  const OpsSQL = {
    query: executeQuery,
    tables: buildVirtualTables,
    nlToSql: localNlToSql,
    presets: () => PRESET_QUERIES.slice()
  };
  window.OpsSQL = OpsSQL;

  /* ------------------------------------------------------------------------
     7. UI RENDERER
     ------------------------------------------------------------------------ */
  function runCurrentSql(recordHistory = true) {
    try {
      const res = executeQuery(ui.sql);
      ui.result = res;
      ui.error = '';
      if (recordHistory) {
        queryHistory.unshift({
          id: 'QH-' + Date.now().toString(36),
          sql: res.sql,
          tableName: res.tableName,
          rowCount: res.rows.length,
          executionMs: res.executionMs,
          at: res.executedAt
        });
        queryHistory = queryHistory.slice(0, 25);
        persist();
      }
      return true;
    } catch (err) {
      ui.error = err.message;
      ui.result = null;
      return false;
    }
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureLiveDataSources()]);

    const tables = buildVirtualTables();
    const tableList = Object.values(tables);
    const totalRecords = tableList.reduce((acc, t) => acc + t.rows.length, 0);

    // Execute initial query automatically on first mount
    if (!ui.result && !ui.error) {
      runCurrentSql(false);
    }

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };

    activeContainer.innerHTML = `
      <div class="sql-wrap">
        <!-- HEADER -->
        <section class="sql-header">
          <div>
            <h2>
              🧮 In-Browser Ticket SQL &amp; Salesforce SOQL Workbench
              <span class="sql-badge sql-b-ok">HUB 2 • 9/9 COMPLETE</span>
            </h2>
            <p>Query live Salesforce Cases, Service Requests, CSAT Surveys, and RBAC Audit Logs using SQL or SOQL—with instant charting and NL-to-SQL AI.</p>
          </div>
          <div class="sql-toolbar">
            <button type="button" class="btn-secondary" id="sqlExportCsvBtn" ${!ui.result?.rows?.length ? 'disabled' : ''}>⬇ CSV</button>
            <button type="button" class="btn-secondary" id="sqlExportJsonBtn" ${!ui.result?.rows?.length ? 'disabled' : ''}>⬇ JSON</button>
            <button type="button" class="btn-primary" id="sqlAiSumBtn" ${!ui.result?.rows?.length || ui.aiSummaryBusy ? 'disabled' : ''}>
              ${ui.aiSummaryBusy ? '⏳ Summarizing...' : '🤖 AI Summarize Results'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="sql-stats">
          <div class="sql-stat">
            <div class="sql-stat-lbl">Live Virtual Tables</div>
            <div class="sql-stat-val">${tableList.length}</div>
            <div class="sql-stat-sub">Case • ServiceRequest • CSAT • Audit</div>
          </div>
          <div class="sql-stat">
            <div class="sql-stat-lbl">Queryable Live Records</div>
            <div class="sql-stat-val" style="color:var(--accent-primary);">${totalRecords}</div>
            <div class="sql-stat-sub">Synced in real time from Parts 05–14</div>
          </div>
          <div class="sql-stat">
            <div class="sql-stat-lbl">Last Query Latency</div>
            <div class="sql-stat-val" style="color:var(--status-ok);">${ui.result ? `${ui.result.executionMs}ms` : '—'}</div>
            <div class="sql-stat-sub">${ui.result ? `${ui.result.rows.length} row(s) returned (${ui.result.tableName})` : 'Ready to execute'}</div>
          </div>
          <div class="sql-stat">
            <div class="sql-stat-lbl">Saved &amp; Preset Queries</div>
            <div class="sql-stat-val">${PRESET_QUERIES.length + savedQueries.length}</div>
            <div class="sql-stat-sub">${savedQueries.length} custom saved in OpsVault</div>
          </div>
        </section>

        <!-- AI SUMMARY OUTPUT -->
        ${ui.aiSummary ? `
          <section class="sql-card">
            <div class="sql-card-head">
              <span>🤖 AI Executive Query Insight <span class="sql-badge sql-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiSummary.engine.toUpperCase())} • ${ui.aiSummary.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="sql-mini-btn" id="sqlCopyAiBtn">📋 Copy</button>
                <button type="button" class="sql-mini-btn" id="sqlCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="sql-card-body">
              <div class="sql-code-box">${escapeHtml(ui.aiSummary.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="sql-tabs">
          <button type="button" class="sql-tab ${ui.tab === 'studio' ? 'active' : ''}" data-sql-tab="studio">⚡ SQL / SOQL Studio</button>
          <button type="button" class="sql-tab ${ui.tab === 'saved' ? 'active' : ''}" data-sql-tab="saved">📚 Saved &amp; Presets (${PRESET_QUERIES.length + savedQueries.length})</button>
          <button type="button" class="sql-tab ${ui.tab === 'history' ? 'active' : ''}" data-sql-tab="history">📜 Query History (${queryHistory.length})</button>
          <button type="button" class="sql-tab ${ui.tab === 'schema' ? 'active' : ''}" data-sql-tab="schema">🗺️ Schema Dictionary</button>
        </div>

        ${ui.tab === 'studio' ? renderStudioTab(tableList) : ''}
        ${ui.tab === 'saved' ? renderSavedTab() : ''}
        ${ui.tab === 'history' ? renderHistoryTab() : ''}
        ${ui.tab === 'schema' ? renderSchemaTab(tableList) : ''}
      </div>
    `;

    wireEvents(ctx, tables, user);
  }

  function renderStudioTab(tableList) {
    const res = ui.result;
    // Detect chartable aggregate result (1 label col + 1 numeric col)
    let chartHtml = '';
    if (res && res.isAggregate && res.rows.length > 0 && res.columns.length >= 2) {
      const labelCol = res.columns[0];
      const numCol = res.columns.find((c, idx) => idx > 0 && res.rows.some((r) => r[c] !== '' && r[c] !== null && r[c] !== undefined && Number.isFinite(Number(r[c]))));
      if (numCol) {
        const maxVal = Math.max(1, ...res.rows.map((r) => Number(r[numCol]) || 0));
        chartHtml = `
          <div class="sql-chart-box">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;color:var(--text-secondary);">
              <span>📊 Live Aggregate Chart — ${escapeHtml(numCol)} by ${escapeHtml(labelCol)}</span>
              <span class="sql-badge sql-b-info">${res.rows.length} group(s)</span>
            </div>
            ${res.rows.map((r) => {
              const val = Number(r[numCol]) || 0;
              const pct = Math.max(4, Math.round((val / maxVal) * 100));
              return `
                <div class="sql-bar-row">
                  <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHtml(r[labelCol])}">${escapeHtml(r[labelCol])}</strong>
                  <div class="sql-bar-track"><div class="sql-bar-fill" style="width:${pct}%;"></div></div>
                  <span style="text-align:right;font-family:var(--font-mono);font-weight:700;">${escapeHtml(val)}</span>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }
    }

    return `
      <div class="sql-workbench">
        <!-- LEFT: LIVE SCHEMA EXPLORER -->
        <aside class="sql-card">
          <div class="sql-card-head">
            <span>🗄️ Live Schema Explorer</span>
            <button type="button" class="sql-mini-btn" id="sqlRefreshDataBtn" title="Refresh live counts">↻</button>
          </div>
          <div class="sql-card-body" style="gap:10px;">
            ${tableList.map((t) => {
              const isSel = ui.selectedTable === t.name;
              return `
                <div class="sql-schema-item ${isSel ? 'active' : ''}" data-select-table="${escapeHtml(t.name)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="font-size:13px;">${t.icon} ${escapeHtml(t.name)}</strong>
                    <span class="sql-badge sql-b-info">${t.rows.length} rows</span>
                  </div>
                  <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(t.source)}</div>
                  ${isSel ? `
                    <div class="sql-col-chips">
                      ${t.columns.map((col) => `<button type="button" class="sql-col-chip" data-insert-col="${escapeHtml(col)}" title="Click to insert into editor">${escapeHtml(col)}</button>`).join('')}
                    </div>
                    <div style="margin-top:9px;">
                      <button type="button" class="sql-mini-btn" style="width:100%;font-size:11.5px;" data-quick-preview="${escapeHtml(t.name)}">▶ Preview Top 15 Rows</button>
                    </div>
                  ` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </aside>

        <!-- RIGHT: EDITOR + RESULTS -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          <!-- NL-to-SQL & CODE EDITOR -->
          <section class="sql-card">
            <div class="sql-card-head">
              <span>⚡ SQL / Salesforce SOQL Editor <span style="font-size:11px;font-weight:500;color:var(--text-muted);margin-left:6px;">(Ctrl + Enter to Run)</span></span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <select id="sqlQuickPresetSel" class="sql-select" style="width:auto;padding:5px 10px;font-size:12px;">
                  <option value="">⚡ Load Quick Preset...</option>
                  ${PRESET_QUERIES.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('')}
                </select>
                <button type="button" class="sql-mini-btn" id="sqlToggleSaveBtn">💾 Save Query</button>
              </div>
            </div>
            <div class="sql-card-body">
              <!-- Natural Language AI Translator -->
              <div style="display:flex;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:12px;background:rgba(14,165,233,0.09);border:1px solid rgba(14,165,233,0.26);">
                <input type="text" id="sqlNlInp" class="sql-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.nlPrompt)}" placeholder="Ask in plain English: e.g. 'Show open P0 and P1 cases for Misba' or 'Average CSAT by owner'..." />
                <button type="button" class="btn-secondary" id="sqlNlGenBtn" ${ui.nlBusy ? 'disabled' : ''}>
                  ${ui.nlBusy ? '⏳ Translating...' : '✨ NL → SOQL'}
                </button>
              </div>

              ${ui.showSaveRow ? `
                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                  <input type="text" id="sqlSaveNameInp" class="sql-input" style="flex:1;" value="${escapeHtml(ui.saveName)}" placeholder="Name this query (e.g. Shift Handover P1 Queue)..." />
                  <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12.5px;" id="sqlConfirmSaveBtn">Save to Vault</button>
                  <button type="button" class="sql-mini-btn" id="sqlCancelSaveBtn">Cancel</button>
                </div>
              ` : ''}

              <textarea id="sqlEditorArea" class="sql-editor" spellcheck="false">${escapeHtml(ui.sql)}</textarea>

              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="btn-primary" id="sqlRunBtn">▶ Run Query</button>
                  <button type="button" class="sql-mini-btn" id="sqlCopyQueryBtn">📋 Copy SQL</button>
                  <button type="button" class="sql-mini-btn" id="sqlCopyMdBtn" ${!res?.rows?.length ? 'disabled' : ''}>📝 Copy Markdown Table</button>
                </div>
                <span style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">
                  Supports: SELECT • WHERE (IN/LIKE/AND/OR) • GROUP BY • COUNT/AVG/SUM • ORDER BY • LIMIT
                </span>
              </div>
            </div>
          </section>

          <!-- RESULTS PANEL -->
          <section class="sql-card">
            <div class="sql-card-head">
              <span>📊 Query Output</span>
              ${res ? `
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <span class="sql-badge sql-b-ok">${res.rows.length} row(s)</span>
                  <span class="sql-badge sql-b-info">${res.executionMs}ms</span>
                  <span class="sql-badge sql-b-muted">FROM ${escapeHtml(res.tableName)}</span>
                </div>
              ` : '<span class="sql-badge sql-b-warn">No Results</span>'}
            </div>
            <div class="sql-card-body">
              ${ui.error ? `
                <div style="padding:12px 15px;border-radius:11px;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.36);color:var(--status-crit);font-family:var(--font-mono);font-size:12.5px;">
                  ⚠️ ${escapeHtml(ui.error)}
                </div>
              ` : res ? `
                ${chartHtml}
                <div class="sql-table-wrap">
                  <table class="sql-table">
                    <thead>
                      <tr>${res.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                      ${res.rows.map((row) => `
                        <tr>
                          ${res.columns.map((col) => {
                            const val = row[col];
                            if (/^(casenumber|linkedcasenumber)$/i.test(col) && val) {
                              const cid = findCaseIdByNumber(val);
                              if (cid) {
                                return `<td><button type="button" class="sql-case-link" data-open-case="${escapeHtml(cid)}" title="Open Case #${escapeHtml(val)} in Part 08">#${escapeHtml(val)}</button></td>`;
                              }
                            }
                            if (/^priority$/i.test(col)) {
                              const cls = val === 'P0' ? 'sql-b-crit' : val === 'P1' ? 'sql-b-warn' : 'sql-b-info';
                              return `<td><span class="sql-badge ${cls}">${escapeHtml(val)}</span></td>`;
                            }
                            return `<td>${escapeHtml(val === '' || val === null || val === undefined ? '—' : val)}</td>`;
                          }).join('')}
                        </tr>
                      `).join('') || `<tr><td colspan="${Math.max(1, res.columns.length)}" style="text-align:center;padding:24px;color:var(--text-muted);">Query succeeded — 0 matching rows.</td></tr>`}
                    </tbody>
                  </table>
                </div>
              ` : `<div style="text-align:center;padding:26px;color:var(--text-muted);">Run a SQL/SOQL query above to inspect live OpsCommand 360 records.</div>`}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderSavedTab() {
    return `
      ${savedQueries.length ? `
        <section class="sql-card">
          <div class="sql-card-head">
            <span>⭐ Custom Vault Queries (${savedQueries.length})</span>
          </div>
          <div class="sql-card-body">
            <div class="sql-preset-grid">
              ${savedQueries.map((q) => `
                <article style="padding:15px;border-radius:14px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="font-size:14px;">${escapeHtml(q.name)}</strong>
                    <button type="button" class="sql-mini-btn" style="padding:3px 7px;" data-del-saved="${escapeHtml(q.id)}" title="Delete">🗑️</button>
                  </div>
                  <div class="sql-code-box" style="max-height:110px;padding:9px 11px;font-size:11.5px;">${escapeHtml(q.sql)}</div>
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-size:11px;color:var(--text-muted);">Saved by ${escapeHtml(q.savedBy || 'Team')}</span>
                    <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-run-saved="${escapeHtml(q.id)}">▶ Load &amp; Run</button>
                  </div>
                </article>
              `).join('')}
            </div>
          </div>
        </section>
      ` : ''}

      <section class="sql-card">
        <div class="sql-card-head">
          <span>📚 Built-In Salesforce SOQL &amp; ITIL Analytics Library (${PRESET_QUERIES.length})</span>
        </div>
        <div class="sql-card-body">
          <div class="sql-preset-grid">
            ${PRESET_QUERIES.map((p) => `
              <article style="padding:15px;border-radius:14px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong style="font-size:14px;">${escapeHtml(p.name)}</strong>
                  <span class="sql-badge sql-b-info">${escapeHtml(p.category)}</span>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(p.desc)}</div>
                <div class="sql-code-box" style="max-height:115px;padding:9px 11px;font-size:11.5px;">${escapeHtml(p.sql)}</div>
                <div style="display:flex;justify-content:flex-end;">
                  <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-run-preset="${escapeHtml(p.id)}">▶ Load &amp; Run</button>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderHistoryTab() {
    return `
      <section class="sql-card">
        <div class="sql-card-head">
          <span>📜 Recent Query Execution History (${queryHistory.length})</span>
          ${queryHistory.length ? `<button type="button" class="sql-mini-btn" id="sqlClearHistBtn">🗑️ Clear History</button>` : ''}
        </div>
        <div class="sql-card-body">
          ${queryHistory.length ? `
            <div style="display:flex;flex-direction:column;gap:9px;">
              ${queryHistory.map((h) => `
                <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
                  <div style="flex:1;min-width:220px;">
                    <div style="display:flex;gap:6px;align-items:center;margin-bottom:5px;flex-wrap:wrap;">
                      <span class="sql-badge sql-b-info">${escapeHtml(h.tableName)}</span>
                      <span class="sql-badge sql-b-ok">${h.rowCount} row(s)</span>
                      <span class="sql-badge sql-b-muted">${h.executionMs}ms</span>
                      <span style="font-size:11px;color:var(--text-muted);">${new Date(h.at).toLocaleTimeString()}</span>
                    </div>
                    <code style="font-size:11.5px;display:block;white-space:pre-wrap;">${escapeHtml(h.sql)}</code>
                  </div>
                  <button type="button" class="sql-mini-btn" data-rerun-hist="${escapeHtml(h.id)}">▶ Re-Run</button>
                </div>
              `).join('')}
            </div>
          ` : `<div style="text-align:center;padding:28px;color:var(--text-muted);">No query history recorded yet. Execute a query in the Studio tab!</div>`}
        </div>
      </section>
    `;
  }

  function renderSchemaTab(tableList) {
    return `
      <div class="sql-preset-grid">
        ${tableList.map((t) => `
          <section class="sql-card">
            <div class="sql-card-head">
              <span>${t.icon} Table: ${escapeHtml(t.name)}</span>
              <span class="sql-badge sql-b-info">${t.rows.length} live rows</span>
            </div>
            <div class="sql-card-body">
              <div style="font-size:12px;color:var(--text-secondary);">
                <strong>Source:</strong> ${escapeHtml(t.source)}<br/>
                <strong>Accepted FROM Aliases:</strong> <code>${escapeHtml(t.aliases.join(', '))}</code>
              </div>
              <div class="sql-col-chips">
                ${t.columns.map((c) => `<span class="sql-col-chip" style="cursor:default;">${escapeHtml(c)}</span>`).join('')}
              </div>
              <button type="button" class="sql-mini-btn" data-quick-preview="${escapeHtml(t.name)}">▶ Query SELECT * FROM ${escapeHtml(t.name)}</button>
            </div>
          </section>
        `).join('')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     8. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, tables, user) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Tabs
    activeContainer.querySelectorAll('[data-sql-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.sqlTab; renderUI(ctx); });
    });

    // Header Exports & AI Summary
    q('sqlExportCsvBtn')?.addEventListener('click', () => {
      if (!ui.result?.rows?.length) return;
      downloadFile(resultsToCsv(ui.result), `ops360-sql-${ui.result.tableName.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${ui.result.rows.length} row(s) to CSV.`);
    });

    q('sqlExportJsonBtn')?.addEventListener('click', () => {
      if (!ui.result?.rows?.length) return;
      downloadFile(JSON.stringify(ui.result.rows, null, 2), `ops360-sql-${ui.result.tableName.toLowerCase()}.json`, 'application/json');
      ctx.toast(`Exported ${ui.result.rows.length} row(s) to JSON.`);
    });

    q('sqlAiSumBtn')?.addEventListener('click', async () => {
      if (!ui.result?.rows?.length) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiSummaryBusy = true;
      renderUI(ctx);
      try {
        const preview = JSON.stringify(ui.result.rows.slice(0, 20), null, 2);
        ui.aiSummary = await window.OpsAI.ask({
          task: 'general',
          prompt: `Act as an ITIL Operations Analyst summarizing live SQL/SOQL query output for Team Lead Dayanidhi.\nQuery:\n${ui.result.sql}\n\nReturned ${ui.result.rows.length} row(s) from ${ui.result.tableName}:\n${preview}\n\nProvide 3 concise, concrete operational takeaways and the single highest-priority next action.`
        });
      } finally {
        ui.aiSummaryBusy = false;
        renderUI(ctx);
      }
    });

    q('sqlCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiSummary?.text || '');
      ctx.toast('Copied AI Query Insight.');
    });
    q('sqlCloseAiBtn')?.addEventListener('click', () => { ui.aiSummary = null; renderUI(ctx); });

    // Schema Explorer
    q('sqlRefreshDataBtn')?.addEventListener('click', () => {
      runCurrentSql(false);
      ctx.toast('Synced live tables from Parts 05, 07, 12 & 14.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-select-table]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        ui.selectedTable = el.dataset.selectTable;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-insert-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = btn.dataset.insertCol;
        const editor = q('sqlEditorArea');
        if (editor) {
          const start = editor.selectionStart ?? editor.value.length;
          const end = editor.selectionEnd ?? editor.value.length;
          editor.value = editor.value.slice(0, start) + col + editor.value.slice(end);
          ui.sql = editor.value;
          editor.focus();
          editor.setSelectionRange(start + col.length, start + col.length);
        }
      });
    });

    activeContainer.querySelectorAll('[data-quick-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tbl = btn.dataset.quickPreview;
        ui.sql = `SELECT *\nFROM ${tbl}\nLIMIT 15`;
        ui.tab = 'studio';
        runCurrentSql(true);
        renderUI(ctx);
      });
    });

    // Studio Editor Controls
    q('sqlEditorArea')?.addEventListener('input', (e) => { ui.sql = e.target.value; });
    q('sqlEditorArea')?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        ui.sql = e.target.value;
        runCurrentSql(true);
        renderUI(ctx);
      }
    });

    q('sqlRunBtn')?.addEventListener('click', () => {
      ui.sql = q('sqlEditorArea')?.value || ui.sql;
      const ok = runCurrentSql(true);
      if (ok) ctx.toast(`Query returned ${ui.result.rows.length} row(s) in ${ui.result.executionMs}ms.`);
      renderUI(ctx);
    });

    q('sqlQuickPresetSel')?.addEventListener('change', (e) => {
      const p = PRESET_QUERIES.find((x) => x.id === e.target.value);
      if (!p) return;
      ui.sql = p.sql;
      runCurrentSql(true);
      ctx.toast(`Executed preset: ${p.name}`);
      renderUI(ctx);
    });

    q('sqlCopyQueryBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(q('sqlEditorArea')?.value || ui.sql);
      ctx.toast('Copied SQL/SOQL query to clipboard.');
    });

    q('sqlCopyMdBtn')?.addEventListener('click', () => {
      if (!ui.result?.rows?.length) return;
      navigator.clipboard?.writeText(resultsToMarkdown(ui.result));
      ctx.toast('Copied results as Markdown table.');
    });

    // Save Custom Query
    q('sqlToggleSaveBtn')?.addEventListener('click', () => { ui.showSaveRow = !ui.showSaveRow; renderUI(ctx); });
    q('sqlCancelSaveBtn')?.addEventListener('click', () => { ui.showSaveRow = false; renderUI(ctx); });
    q('sqlSaveNameInp')?.addEventListener('input', (e) => { ui.saveName = e.target.value; });
    q('sqlConfirmSaveBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Save SQL Query')) return;
      const name = (q('sqlSaveNameInp')?.value || '').trim();
      const sqlText = (q('sqlEditorArea')?.value || ui.sql || '').trim();
      if (!name || !sqlText) { ctx.toast('Enter a query name first.'); return; }
      savedQueries.unshift({
        id: 'SQ-' + Date.now().toString(36),
        name,
        sql: sqlText,
        savedBy: user.name,
        savedAt: new Date().toISOString()
      });
      await persist();
      ui.saveName = '';
      ui.showSaveRow = false;
      ctx.toast(`Saved query "${name}" to OpsVault.`);
      renderUI(ctx);
    });

    // NL -> SOQL Translator
    q('sqlNlInp')?.addEventListener('input', (e) => { ui.nlPrompt = e.target.value; });
    q('sqlNlGenBtn')?.addEventListener('click', async () => {
      const prompt = (q('sqlNlInp')?.value || '').trim();
      if (!prompt) { ctx.toast('Describe what you want to query in plain English first.'); return; }
      ui.nlPrompt = prompt;
      ui.nlBusy = true;
      renderUI(ctx);
      try {
        let generated = localNlToSql(prompt);
        if (window.OpsAI) {
          const cfg = window.OpsAI.getConfig();
          const hasLive = cfg.mode !== 'local' && (cfg.activeProvider === 'ollama' || Boolean((cfg.keys?.[cfg.activeProvider] || '').trim()));
          if (hasLive) {
            const schemaDesc = Object.values(tables).map((t) => `${t.name}(${t.columns.join(', ')})`).join('\n');
            const res = await window.OpsAI.ask({
              task: 'general',
              prompt: `Convert this request into ONE valid SQL/SOQL SELECT query ONLY (no markdown fences, no explanation). Use ONLY these tables & columns:\n${schemaDesc}\n\nRequest: ${prompt}`
            });
            const cleaned = (res.text || '').replace(/```sql|```soql|```/gi, '').trim();
            if (/^SELECT\s+/i.test(cleaned)) generated = cleaned;
          }
        }
        ui.sql = generated;
        runCurrentSql(true);
        ctx.toast('Translated request to SQL/SOQL and executed!');
      } finally {
        ui.nlBusy = false;
        renderUI(ctx);
      }
    });

    // Clickable CaseNumber Drill-Down to Part 08
    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // Saved & Presets Tab
    activeContainer.querySelectorAll('[data-run-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = PRESET_QUERIES.find((x) => x.id === btn.dataset.runPreset);
        if (!p) return;
        ui.sql = p.sql;
        ui.tab = 'studio';
        runCurrentSql(true);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-run-saved]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = savedQueries.find((x) => x.id === btn.dataset.runSaved);
        if (!s) return;
        ui.sql = s.sql;
        ui.tab = 'studio';
        runCurrentSql(true);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-saved]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Delete Saved SQL Query')) return;
        savedQueries = savedQueries.filter((x) => x.id !== btn.dataset.delSaved);
        await persist();
        ctx.toast('Deleted saved query.');
        renderUI(ctx);
      });
    });

    // History Tab
    activeContainer.querySelectorAll('[data-rerun-hist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const h = queryHistory.find((x) => x.id === btn.dataset.rerunHist);
        if (!h) return;
        ui.sql = h.sql;
        ui.tab = 'studio';
        runCurrentSql(false);
        renderUI(ctx);
      });
    });

    q('sqlClearHistBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Clear SQL Query History')) return;
      queryHistory = [];
      await persist();
      ctx.toast('Cleared query history.');
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     9. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 15 MANIFEST ID)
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