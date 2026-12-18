/* ==========================================================================
   PART 08: OpsCommand 360 — Deep Ticket Inspector & Salesforce Service Console
   File: js/itil-ticket-studio.js
   Connects to: window.OpsTickets (Part 07), OpsAI (03), OpsFeeds (04), OpsGuard (05)
   Registers: OpsModules.register('itil-ticket-studio', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-ticket-studio';
  const ACTIVE_CASE_LS = 'ops360_active_case_id';

  // Hoisted UI state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let unsubSelect = null;
  let unsubTickets = null;

  const ui = {
    caseId: localStorage.getItem(ACTIVE_CASE_LS) || '',
    switcherQuery: '',
    composerMode: 'public', // 'public' | 'chatter'
    composerText: '',
    feedFilter: 'all', // 'all' | 'public' | 'chatter'
    rightTab: 'ai', // 'ai' | 'telemetry' | 'l3'
    aiBusy: false,
    aiOutputTitle: '',
    aiOutputText: '',
    aiOutputMeta: '',
    l3Packet: '',
    l3JiraDraft: '',
    l3Severity: 'Sev-1 Engineering Bug',
    l3Env: 'Production (AP-South / EU-West)'
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS CSS (tks- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('tks-styles')) return;
    const style = document.createElement('style');
    style.id = 'tks-styles';
    style.textContent = `
      .tks-wrap { display: flex; flex-direction: column; gap: 18px; max-width: 1460px; margin: 0 auto; }

      .tks-topbar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
        padding: 18px 22px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .tks-topbar h2 { margin: 0 0 4px; font-size: 19px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .tks-topbar-sub { font-size: 13px; color: var(--text-secondary); }
      .tks-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      /* 3-Column Salesforce Service Console Grid */
      .tks-grid {
        display: grid;
        grid-template-columns: 285px minmax(0, 1.45fr) 365px;
        gap: 18px;
        align-items: start;
      }
      @media (max-width: 1220px) { .tks-grid { grid-template-columns: 260px minmax(0, 1fr); } }
      @media (max-width: 860px) { .tks-grid { grid-template-columns: 1fr; } }

      .tks-col { display: flex; flex-direction: column; gap: 16px; min-width: 0; }

      .tks-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden;
      }
      .tks-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        padding: 13px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 13.5px; font-weight: 700;
      }
      .tks-card-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 13px; }

      /* Left Case Switcher */
      .tks-switch-list { display: flex; flex-direction: column; gap: 7px; max-height: 290px; overflow-y: auto; padding-right: 2px; }
      .tks-switch-item {
        width: 100%; text-align: left; padding: 10px 12px; border-radius: 11px;
        border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--text-primary);
        cursor: pointer; display: flex; flex-direction: column; gap: 4px;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .tks-switch-item:hover { border-color: var(--accent-primary); transform: translateX(2px); }
      .tks-switch-item.active {
        background: rgba(124, 92, 255, 0.16); border-color: var(--accent-primary);
        box-shadow: 0 0 0 2px rgba(124, 92, 255, 0.14);
      }

      /* Milestones */
      .tks-mile-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 9px 11px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px;
      }

      /* Controls */
      .tks-input, .tks-select, .tks-textarea {
        width: 100%; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none;
        font-family: var(--font-sans); transition: border-color var(--dur-fast), box-shadow var(--dur-fast);
      }
      .tks-textarea { min-height: 128px; resize: vertical; line-height: 1.6; }
      .tks-input:focus, .tks-select:focus, .tks-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(124, 92, 255, 0.16);
      }

      .tks-props-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(145px, 1fr)); gap: 10px; }
      .tks-prop label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-muted); margin-bottom: 4px; }

      /* Composer Mode Switcher */
      .tks-mode-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
      }
      .tks-mode-group {
        display: inline-flex; padding: 4px; border-radius: 11px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); gap: 4px;
      }
      .tks-mode-btn {
        border: none; background: transparent; color: var(--text-secondary); padding: 7px 13px;
        border-radius: 8px; font-size: 12.5px; font-weight: 700; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .tks-mode-btn.active-public { background: linear-gradient(135deg, #0284c7, #06b6d4); color: #fff; box-shadow: 0 6px 16px -4px rgba(6,182,212,0.5); }
      .tks-mode-btn.active-chatter { background: linear-gradient(135deg, #d97706, #f59e0b); color: #fff; box-shadow: 0 6px 16px -4px rgba(245,158,11,0.45); }

      .tks-composer-wrap.mode-chatter {
        padding: 14px; border-radius: 13px; background: rgba(245, 158, 11, 0.08);
        border: 1px solid rgba(245, 158, 11, 0.34);
      }
      .tks-composer-wrap.mode-public {
        padding: 14px; border-radius: 13px; background: rgba(6, 182, 212, 0.07);
        border: 1px solid rgba(6, 182, 212, 0.3);
      }

      .tks-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .tks-chip {
        padding: 5px 10px; border-radius: 999px; border: 1px solid var(--border-subtle);
        background: var(--bg-elevated); color: var(--text-secondary); font-size: 11.5px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .tks-chip:hover { border-color: var(--accent-primary); color: var(--text-primary); transform: translateY(-1px); }

      /* Chronological Case Feed */
      .tks-feed-list { display: flex; flex-direction: column; gap: 12px; }
      .tks-feed-item {
        padding: 14px 16px; border-radius: 13px; border: 1px solid var(--border-subtle);
        background: var(--bg-elevated); display: flex; flex-direction: column; gap: 7px;
      }
      .tks-feed-item.feed-public { border-left: 4px solid var(--accent-secondary); }
      .tks-feed-item.feed-chatter { border-left: 4px solid var(--status-warn); background: rgba(245, 158, 11, 0.06); }
      .tks-feed-meta {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px;
        font-size: 12px; color: var(--text-muted);
      }
      .tks-feed-body { font-size: 13.5px; color: var(--text-primary); white-space: pre-wrap; line-height: 1.6; }

      /* Right Rail Tabs */
      .tks-rtabs {
        display: flex; gap: 4px; padding: 5px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .tks-rtab {
        flex: 1; padding: 7px 8px; border: none; border-radius: 8px; background: transparent;
        color: var(--text-secondary); font-size: 12px; font-weight: 700; cursor: pointer;
        transition: all var(--dur-fast);
      }
      .tks-rtab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .tks-ai-box {
        padding: 14px 16px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.34); font-family: var(--font-mono);
        font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; max-height: 360px; overflow-y: auto;
      }

      .tks-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .tks-b-p0 { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .tks-b-p1 { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .tks-b-p2 { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .tks-b-p3, .tks-b-p4 { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }
      .tks-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .tks-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }

      .tks-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .tks-mini-btn:hover { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. HELPERS, MERGE FIELDS & STANDALONE DOSSIER EXPORTER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function resolveMergeFields(template, c, user) {
    const firstName = (c.contactName || 'Customer').split(/\s+/)[0];
    return String(template || '')
      .replace(/\{!Contact\.FirstName\}/g, firstName)
      .replace(/\{!Contact\.Name\}/g, c.contactName || 'Customer')
      .replace(/\{!Account\.Name\}/g, c.accountName || 'Account')
      .replace(/\{!Case\.CaseNumber\}/g, c.caseNumber || '')
      .replace(/\{!Case\.Priority\}/g, c.priority || '')
      .replace(/\{!Case\.DatadogTrace\}/g, c.datadogTraceId || 'N/A')
      .replace(/\{!Case\.JiraKey\}/g, c.jiraKey || 'Pending')
      .replace(/\{!User\.Name\}/g, user?.name || 'Dayanidhi');
  }

  function buildL3Packet(c, env, sev) {
    const rawDesc = c.description || 'No description recorded.';
    const safeDesc = window.OpsGuard ? window.OpsGuard.scrub(rawDesc).cleaned : rawDesc;
    const recentNotes = (c.feed || [])
      .slice(0, 4)
      .map((f) => `- [${new Date(f.ts).toISOString()}] (${f.type.toUpperCase()} by ${f.author}): ${window.OpsGuard ? window.OpsGuard.scrub(f.body).cleaned : f.body}`)
      .join('\n');

    return [
      `# L3 Engineering Escalation — Salesforce Case #${c.caseNumber}`,
      ``,
      `**Severity:** ${sev} | **ITIL Priority:** ${c.priority} (${c.itilType})`,
      `**Customer Account:** ${c.accountName} (${c.entitlement})`,
      `**Environment:** ${env}`,
      `**CMDB Configuration Item:** \`${c.cmdbCi || 'Unmapped'}\``,
      `**Datadog Trace ID:** \`${c.datadogTraceId || 'Pending Capture'}\``,
      `**Linked Master Incident:** ${c.parentCaseId ? `#${c.parentCaseId.replace('SF-', '')}` : 'Standalone'}`,
      `**Escalated By:** ${window.OpsModules?.getUser()?.name || 'Dayanidhi'}`,
      ``,
      `## 1. Problem Summary (PII-Sanitized)`,
      `**Subject:** ${c.subject}`,
      safeDesc,
      ``,
      `## 2. Support Diagnostics & Chronology`,
      recentNotes || '- Initial L2 triage completed; telemetry attached.',
      ``,
      `## 3. Requested Engineering Action`,
      `- Inspect Datadog APM flamegraph & backend logs for trace \`${c.datadogTraceId || 'TBD'}\`.`,
      `- Confirm workaround or hotfix ETA so Support can update Salesforce Case #${c.caseNumber} within SLA.`
    ].join('\n');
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

  function buildOfflineCaseHtml(c) {
    const feedRows = (c.feed || []).map((f) => `
      <div class="feed ${f.type}">
        <div class="meta"><strong>${f.type === 'public' ? 'Public Email-to-Case' : 'Internal Chatter'}</strong> • ${escapeHtml(f.author)} • ${new Date(f.ts).toLocaleString()}</div>
        <div>${escapeHtml(f.body).replace(/\n/g, '<br/>')}</div>
      </div>
    `).join('') || '<p>No timeline updates recorded.</p>';

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Case #${escapeHtml(c.caseNumber)} — OpsCommand 360 Dossier</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0b1120; color: #f8fafc; padding: 32px; max-width: 980px; margin: 0 auto; line-height: 1.6; }
  body.light { background: #f8fafc; color: #0f172a; }
  .card { background: rgba(30,41,59,.7); border: 1px solid rgba(148,163,184,.25); border-radius: 14px; padding: 20px 24px; margin-bottom: 18px; }
  body.light .card { background: #fff; border-color: #cbd5e1; }
  .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; font-size: 13px; }
  .feed { padding: 12px 14px; border-radius: 10px; margin-bottom: 10px; border-left: 4px solid #06b6d4; background: rgba(15,23,42,.45); }
  body.light .feed { background: #f1f5f9; }
  .feed.chatter { border-left-color: #f59e0b; }
  .meta { font-size: 11.5px; opacity: .75; margin-bottom: 5px; }
  button { padding: 8px 14px; border-radius: 8px; border: none; background: #6366f1; color: #fff; font-weight: 600; cursor: pointer; margin-left: 8px; }
  pre { white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: 12.5px; }
</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
    <div>
      <h1 style="margin:0;">Salesforce Case #${escapeHtml(c.caseNumber)} [${escapeHtml(c.priority)}]</h1>
      <p style="margin:4px 0 0;opacity:.8;">${escapeHtml(c.subject)}</p>
    </div>
    <div>
      <button onclick="document.body.classList.toggle('light')">Toggle Theme</button>
      <button onclick="window.print()">Print / PDF</button>
    </div>
  </div>
  <div class="card grid">
    <div><strong>Account:</strong> ${escapeHtml(c.accountName)}</div>
    <div><strong>Contact:</strong> ${escapeHtml(c.contactName)}</div>
    <div><strong>Entitlement:</strong> ${escapeHtml(c.entitlement)}</div>
    <div><strong>Status:</strong> ${escapeHtml(c.status)}</div>
    <div><strong>Queue:</strong> ${escapeHtml(c.queue)}</div>
    <div><strong>Owner:</strong> ${escapeHtml(c.owner)}</div>
    <div><strong>Datadog Trace:</strong> ${escapeHtml(c.datadogTraceId || 'N/A')}</div>
    <div><strong>Jira L3 Key:</strong> ${escapeHtml(c.jiraKey || 'N/A')}</div>
    <div><strong>CMDB CI:</strong> ${escapeHtml(c.cmdbCi || 'N/A')}</div>
  </div>
  <div class="card">
    <h3 style="margin-top:0;">Case Description</h3>
    <pre>${escapeHtml(c.description || '')}</pre>
  </div>
  ${c.aiTriage ? `<div class="card"><h3 style="margin-top:0;">AI Triage & Root-Cause Brief</h3><pre>${escapeHtml(c.aiTriage)}</pre></div>` : ''}
  <div class="card">
    <h3 style="margin-top:0;">Chronological Case Feed (${(c.feed || []).length})</h3>
    ${feedRows}
  </div>
</body>
</html>`;
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a.displayName);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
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

  /* ------------------------------------------------------------------------
     3. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    const ready = await ensureTicketsEngine();
    if (!ready || !window.OpsTickets) {
      activeContainer.innerHTML = `
        <div class="slot-card">
          <h2>🔎 Deep Ticket Inspector requires Part 07</h2>
          <p>Make sure <code>js/itil-ticket-queue.js</code> (Part 07) is in your <code>js/</code> folder so Part 08 can inspect live Salesforce &amp; ITIL cases.</p>
          <button type="button" class="btn-primary" onclick="window.OpsModules.open('itil-ticket-queue')">Open Part 07 Queue</button>
        </div>`;
      return;
    }

    await window.OpsTickets.ready();
    const allCases = window.OpsTickets.list();
    if (!allCases.length) {
      activeContainer.innerHTML = `<div class="slot-card"><h2>No Cases in Queue</h2><button class="btn-primary" onclick="window.OpsModules.open('itil-ticket-queue')">Go to Part 07 to Create a Case</button></div>`;
      return;
    }

    let c = ui.caseId ? window.OpsTickets.getById(ui.caseId) : null;
    if (!c) {
      c = allCases[0];
      ui.caseId = c.id;
      localStorage.setItem(ACTIVE_CASE_LS, c.id);
    }

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';
    const team = getTeamNames();
    const sla = window.OpsTickets.getSlaMeta(c);
    const children = window.OpsTickets.getChildren(c.id);
    const parentCase = c.parentCaseId ? window.OpsTickets.getById(c.parentCaseId) : null;

    // Live Part 04 Outage Correlation Check
    const liveIncidents = window.OpsFeeds?.getActiveIncidents?.() || [];
    const liveFeedCount = liveIncidents.length;

    // Switcher list
    const sq = ui.switcherQuery.trim().toLowerCase();
    const switchList = allCases.filter((item) => !sq || item.caseNumber.includes(sq) || item.subject.toLowerCase().includes(sq) || item.accountName.toLowerCase().includes(sq));

    // Milestones calculation
    const hasPublicReply = (c.feed || []).some((f) => f.type === 'public');
    const isResolved = c.status === 'Resolved' || c.status === 'Closed';
    const composerPiiHits = ui.composerMode === 'public' && window.OpsGuard
      ? window.OpsGuard.scrub(ui.composerText).totalRedactions
      : 0;

    // Filtered Feed
    const visibleFeed = (c.feed || []).filter((f) => ui.feedFilter === 'all' ? true : f.type === ui.feedFilter);

    activeContainer.innerHTML = `
      <div class="tks-wrap">
        <!-- CONSOLE HEADER BAR -->
        <section class="tks-topbar">
          <div>
            <h2>
              🔎 Salesforce Service Console
              <span class="tks-badge tks-b-${c.priority.toLowerCase()}">${c.priority}</span>
              <span class="tks-badge tks-b-ai">Case #${escapeHtml(c.caseNumber)}</span>
              <span class="tks-badge ${sla.cls === 'tkq-p0' ? 'tks-b-p0' : sla.cls === 'tkq-p1' ? 'tks-b-p1' : 'tks-b-ok'}">⏱️ ${escapeHtml(sla.text)}</span>
            </h2>
            <div class="tks-topbar-sub">
              <strong>${escapeHtml(c.accountName)}</strong> &bull; Contact: ${escapeHtml(c.contactName)} (${escapeHtml(c.entitlement)})
              ${liveFeedCount ? ` &bull; <span style="color:var(--status-warn);font-weight:600;">📡 ${liveFeedCount} Live Vendor Outage(s) Active in Part 04</span>` : ''}
            </div>
          </div>
          <div class="tks-actions">
            <button type="button" class="btn-secondary" id="tksBackQueueBtn">← Queue (Part 07)</button>
            <button type="button" class="btn-secondary" id="tksExportHtmlBtn">📄 Export Dossier (.html)</button>
            <button type="button" class="btn-secondary" id="tksToKbBtn" ${ui.aiBusy ? 'disabled' : ''}>📚 AI → KB/SOP</button>
            ${!isResolved && !isReadOnly ? `<button type="button" class="btn-primary" id="tksResolveBtn">✅ Resolve Case</button>` : ''}
          </div>
        </section>

        <!-- 3-COLUMN WORKSPACE -->
        <div class="tks-grid">

          <!-- LEFT RAIL: CASE SWITCHER, MILESTONES & RELATIONS -->
          <div class="tks-col">
            <div class="tks-card">
              <div class="tks-card-head">
                <span>🎫 Case Switcher (${allCases.length})</span>
              </div>
              <div class="tks-card-body">
                <input type="search" id="tksSwitchSearch" class="tks-input" value="${escapeHtml(ui.switcherQuery)}" placeholder="Switch Case #, Account..." />
                <div class="tks-switch-list">
                  ${switchList.map((item) => `
                    <button type="button" class="tks-switch-item ${item.id === c.id ? 'active' : ''}" data-pick-case="${escapeHtml(item.id)}">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <strong style="font-size:12px;">#${escapeHtml(item.caseNumber)}</strong>
                        <span class="tks-badge tks-b-${item.priority.toLowerCase()}">${item.priority}</span>
                      </div>
                      <div style="font-size:12px;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.subject)}</div>
                      <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(item.accountName)} • ${escapeHtml(item.owner)}</div>
                    </button>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="tks-card">
              <div class="tks-card-head">
                <span>⏱️ Salesforce Milestones</span>
                <span class="tks-badge tks-b-ai">${escapeHtml(c.entitlement)}</span>
              </div>
              <div class="tks-card-body">
                <div class="tks-mile-row">
                  <span>1. First Response</span>
                  <span class="tks-badge ${hasPublicReply ? 'tks-b-ok' : 'tks-b-p1'}">${hasPublicReply ? '✓ MET' : 'PENDING'}</span>
                </div>
                <div class="tks-mile-row">
                  <span>2. Next Customer Update</span>
                  <span class="tks-badge ${isResolved ? 'tks-b-ok' : sla.atRisk ? 'tks-b-p1' : 'tks-b-p2'}">${isResolved ? '✓ DONE' : '30m CADENCE'}</span>
                </div>
                <div class="tks-mile-row">
                  <span>3. Target Resolution</span>
                  <span class="tks-badge ${sla.breached ? 'tks-b-p0' : isResolved ? 'tks-b-ok' : 'tks-b-p2'}">${escapeHtml(sla.text)}</span>
                </div>
              </div>
            </div>

            <div class="tks-card">
              <div class="tks-card-head"><span>🔗 ITIL Incident Hierarchy</span></div>
              <div class="tks-card-body" style="font-size:12.5px;">
                ${parentCase ? `
                  <div>
                    <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;font-weight:700;">Parent Master Incident</div>
                    <button type="button" class="tks-switch-item" style="margin-top:6px;" data-pick-case="${escapeHtml(parentCase.id)}">
                      <strong>#${escapeHtml(parentCase.caseNumber)} [${parentCase.priority}]</strong>
                      <span style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(parentCase.subject)}</span>
                    </button>
                  </div>
                ` : ''}
                ${children.length ? `
                  <div>
                    <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;font-weight:700;">Linked Child Cases (${children.length})</div>
                    <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;">
                      ${children.map((ch) => `
                        <button type="button" class="tks-switch-item" data-pick-case="${escapeHtml(ch.id)}">
                          <strong>#${escapeHtml(ch.caseNumber)} • ${escapeHtml(ch.accountName)}</strong>
                          <span style="font-size:11px;color:var(--text-muted);">Owner: ${escapeHtml(ch.owner)} • ${escapeHtml(ch.status)}</span>
                        </button>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
                ${!parentCase && !children.length ? `<div style="color:var(--text-muted);">Standalone ${escapeHtml(c.itilType)}. Link duplicate cases in Part 07 Bulk Actions.</div>` : ''}
              </div>
            </div>
          </div>

          <!-- CENTER STAGE: CASE FIELDS, DUAL COMPOSER & CHRONOLOGICAL FEED -->
          <div class="tks-col">
            <div class="tks-card">
              <div class="tks-card-head">
                <span>📋 Case Properties &amp; ITIL Classification</span>
                <button type="button" class="tks-mini-btn" id="tksSavePropsBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Properties</button>
              </div>
              <div class="tks-card-body">
                <div class="tks-prop">
                  <label>Case Subject</label>
                  <input type="text" id="tksSubjInp" class="tks-input" style="font-weight:700;font-size:14.5px;" value="${escapeHtml(c.subject)}" ${isReadOnly ? 'readonly' : ''} />
                </div>

                <div class="tks-props-grid">
                  <div class="tks-prop">
                    <label>Priority</label>
                    <select id="tksPrioSel" class="tks-select" ${isReadOnly ? 'disabled' : ''}>
                      ${window.OpsTickets.priorities.map((p) => `<option value="${p}" ${c.priority === p ? 'selected' : ''}>${p}</option>`).join('')}
                    </select>
                  </div>
                  <div class="tks-prop">
                    <label>Status</label>
                    <select id="tksStatSel" class="tks-select" ${isReadOnly ? 'disabled' : ''}>
                      ${window.OpsTickets.statuses.map((s) => `<option value="${escapeHtml(s)}" ${c.status === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="tks-prop">
                    <label>Support Queue</label>
                    <select id="tksQueueSel" class="tks-select" ${isReadOnly ? 'disabled' : ''}>
                      ${window.OpsTickets.queues.map((qn) => `<option value="${escapeHtml(qn)}" ${c.queue === qn ? 'selected' : ''}>${escapeHtml(qn)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="tks-prop">
                    <label>Case Owner</label>
                    <select id="tksOwnerSel" class="tks-select" ${isReadOnly ? 'disabled' : ''}>
                      ${['Unassigned', ...team].map((o) => `<option value="${escapeHtml(o)}" ${c.owner === o ? 'selected' : ''}>${escapeHtml(o)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <div style="padding:13px 15px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:5px;">Reported Issue Description</div>
                  <div style="font-size:13.5px;white-space:pre-wrap;line-height:1.58;">${escapeHtml(c.description || 'No description provided.')}</div>
                </div>
              </div>
            </div>

            <!-- DUAL COMPOSER: EMAIL-TO-CASE vs INTERNAL CHATTER -->
            <div class="tks-card">
              <div class="tks-card-head">
                <span>✍️ Response &amp; Chatter Composer</span>
                <span style="font-size:12px;color:var(--text-muted);">Posting as <strong>${escapeHtml(user.name)}</strong></span>
              </div>
              <div class="tks-card-body">
                <div class="tks-mode-bar">
                  <div class="tks-mode-group">
                    <button type="button" class="tks-mode-btn ${ui.composerMode === 'public' ? 'active-public' : ''}" data-comp-mode="public">📧 Public Email-to-Case</button>
                    <button type="button" class="tks-mode-btn ${ui.composerMode === 'chatter' ? 'active-chatter' : ''}" data-comp-mode="chatter">🔒 Internal Chatter</button>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    <button type="button" class="tks-mini-btn" id="tksAiDraftBtn" ${ui.aiBusy || isReadOnly ? 'disabled' : ''}>✨ AI Draft</button>
                    <button type="button" class="tks-mini-btn" id="tksAiToneBtn" ${ui.aiBusy || isReadOnly ? 'disabled' : ''}>💎 AI Polish Tone</button>
                    <button type="button" class="tks-mini-btn" id="tksScrubCompBtn" ${isReadOnly ? 'disabled' : ''}>🛡️ Scrub PII</button>
                  </div>
                </div>

                <div class="tks-composer-wrap mode-${ui.composerMode}">
                  <div class="tks-chips" style="margin-bottom:10px;">
                    ${ui.composerMode === 'public' ? `
                      <button type="button" class="tks-chip" data-insert-snip="ack">⚡ Quick Ack</button>
                      <button type="button" class="tks-chip" data-insert-snip="diag">🔍 Request HAR/Logs</button>
                      <button type="button" class="tks-chip" data-insert-snip="eta">⏱️ 30m Update</button>
                      <button type="button" class="tks-chip" data-insert-snip="resolved">✅ Resolution Close</button>
                    ` : `
                      <button type="button" class="tks-chip" data-insert-mention="@Dayanidhi">@Dayanidhi (Lead)</button>
                      <button type="button" class="tks-chip" data-insert-mention="@Misba">@Misba</button>
                      <button type="button" class="tks-chip" data-insert-mention="@Bhavana">@Bhavana</button>
                      <button type="button" class="tks-chip" data-insert-snip="handoff">🤝 Shift Handoff</button>
                    `}
                  </div>

                  <textarea id="tksComposerTextarea" class="tks-textarea" ${isReadOnly ? 'readonly' : ''} placeholder="${ui.composerMode === 'public' ? `Write customer-facing Email-to-Case reply to ${c.contactName}...` : 'Write internal Salesforce Chatter note visible only to Support & Engineering...'}">${escapeHtml(ui.composerText)}</textarea>

                  ${composerPiiHits > 0 ? `
                    <div style="margin-top:8px;padding:8px 11px;border-radius:9px;background:rgba(244,63,94,0.14);border:1px solid rgba(244,63,94,0.35);font-size:12px;color:var(--status-crit);">
                      ⚠️ <strong>PII / Secret Guard:</strong> Detected ${composerPiiHits} sensitive token(s) in your public reply draft. Click <strong>🛡️ Scrub PII</strong> before sending.
                    </div>
                  ` : ''}

                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:11px;flex-wrap:wrap;gap:8px;">
                    <span style="font-size:12px;color:var(--text-muted);">
                      ${ui.composerMode === 'public' ? `Visible to customer: ${escapeHtml(c.contactEmail || c.contactName)}` : 'Internal Team Only (Salesforce Chatter)'}
                    </span>
                    <button type="button" class="btn-primary" id="tksPostFeedBtn" ${isReadOnly ? 'disabled' : ''}>
                      ${ui.composerMode === 'public' ? '📧 Send Customer Reply' : '🔒 Post Internal Chatter'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <!-- CHRONOLOGICAL CASE FEED -->
            <div class="tks-card">
              <div class="tks-card-head">
                <span>🕒 Chronological Case Feed (${visibleFeed.length})</span>
                <div class="tks-chips">
                  <button type="button" class="tks-chip" data-feed-filter="all" style="${ui.feedFilter === 'all' ? 'border-color:var(--accent-primary);color:var(--text-primary);' : ''}">All</button>
                  <button type="button" class="tks-chip" data-feed-filter="public" style="${ui.feedFilter === 'public' ? 'border-color:var(--accent-secondary);color:var(--text-primary);' : ''}">📧 Public</button>
                  <button type="button" class="tks-chip" data-feed-filter="chatter" style="${ui.feedFilter === 'chatter' ? 'border-color:var(--status-warn);color:var(--text-primary);' : ''}">🔒 Chatter</button>
                </div>
              </div>
              <div class="tks-card-body">
                <div class="tks-feed-list">
                  ${visibleFeed.map((f, idx) => `
                    <article class="tks-feed-item feed-${f.type}">
                      <div class="tks-feed-meta">
                        <div>
                          <span class="tks-badge ${f.type === 'public' ? 'tks-b-p2' : 'tks-b-p1'}">${f.type === 'public' ? '📧 PUBLIC REPLY' : '🔒 CHATTER'}</span>
                          <strong style="margin-left:6px;color:var(--text-primary);">${escapeHtml(f.author)}</strong>
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;">
                          <span>${new Date(f.ts).toLocaleString()}</span>
                          ${isLead && f.type === 'public' ? `<button type="button" class="tks-mini-btn" style="padding:3px 8px;font-size:11px;" data-qa-feed-idx="${idx}">✅ QA Grade</button>` : ''}
                        </div>
                      </div>
                      <div class="tks-feed-body">${escapeHtml(f.body)}</div>
                    </article>
                  `).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:13px;">No feed entries in this filter yet.</div>`}
                </div>
              </div>
            </div>
          </div>

          <!-- RIGHT RAIL: AI COPILOT, TELEMETRY & L3 ENGINEERING ESCALATION -->
          <div class="tks-col">
            <div class="tks-card">
              <div class="tks-card-body" style="padding:14px;">
                <div class="tks-rtabs">
                  <button type="button" class="tks-rtab ${ui.rightTab === 'ai' ? 'active' : ''}" data-rtab="ai">🤖 AI Copilot</button>
                  <button type="button" class="tks-rtab ${ui.rightTab === 'telemetry' ? 'active' : ''}" data-rtab="telemetry">🐶 Telemetry</button>
                  <button type="button" class="tks-rtab ${ui.rightTab === 'l3' ? 'active' : ''}" data-rtab="l3">🚀 L3 Bridge</button>
                </div>

                ${ui.rightTab === 'ai' ? renderRightAiTab(c, isLead, isReadOnly) : ''}
                ${ui.rightTab === 'telemetry' ? renderRightTelemetryTab(c, liveIncidents, isReadOnly) : ''}
                ${ui.rightTab === 'l3' ? renderRightL3Tab(c, isReadOnly) : ''}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    wireEvents(ctx, c, user, isReadOnly);
  }

  function renderRightAiTab(c, isLead, isReadOnly) {
    const activeText = ui.aiOutputText || c.aiTriage || '';
    const activeTitle = ui.aiOutputTitle || (c.aiTriage ? 'Saved Case AI Triage' : 'Ready for Analysis');
    return `
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:6px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="btn-primary" style="padding:8px 10px;font-size:12px;" id="tksAiTriageBtn" ${ui.aiBusy ? 'disabled' : ''}>✨ AI Triage &amp; RCA</button>
          <button type="button" class="btn-secondary" style="padding:8px 10px;font-size:12px;" id="tksAiExecBtn" ${ui.aiBusy ? 'disabled' : ''}>📊 Team Lead Summary</button>
          <button type="button" class="btn-secondary" style="padding:8px 10px;font-size:12px;" id="tksAiLogBtn" ${ui.aiBusy ? 'disabled' : ''}>🐶 Analyze Trace/Error</button>
          ${isLead ? `<button type="button" class="btn-secondary" style="padding:8px 10px;font-size:12px;" id="tksAiQaLatestBtn" ${ui.aiBusy ? 'disabled' : ''}>✅ Grade Latest Reply</button>` : `<button type="button" class="btn-secondary" style="padding:8px 10px;font-size:12px;" id="tksAiWorkaroundBtn" ${ui.aiBusy ? 'disabled' : ''}>📚 Suggest Workaround</button>`}
        </div>

        ${ui.aiBusy ? `<div style="padding:18px;text-align:center;color:var(--accent-secondary);font-weight:600;">⏳ Running OpsAI Engine...</div>` : ''}

        ${activeText ? `
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:12px;">
              <strong>${escapeHtml(activeTitle)}</strong>
              <span style="color:var(--text-muted);">${escapeHtml(ui.aiOutputMeta)}</span>
            </div>
            <div class="tks-ai-box">${escapeHtml(activeText)}</div>
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
              <button type="button" class="tks-mini-btn" id="tksCopyAiOutBtn">📋 Copy</button>
              <button type="button" class="tks-mini-btn" id="tksSendAiToCompBtn">↳ Send to Composer</button>
              ${!isReadOnly ? '<button type="button" class="tks-mini-btn" id="tksPinAiChatterBtn">🔒 Save to Chatter</button>' : ''}
            </div>
          </div>
        ` : `<div style="font-size:12.5px;color:var(--text-muted);padding:10px 2px;">Use the AI buttons above to triage Case #${escapeHtml(c.caseNumber)}, draft a Team Lead status summary, or analyze error signatures with zero API spend or BYOK.</div>`}
      </div>
    `;
  }

  function renderRightTelemetryTab(c, liveIncidents, isReadOnly) {
    return `
      <div style="display:flex;flex-direction:column;gap:11px;margin-top:6px;">
        <div class="tks-prop">
          <label>Datadog Trace ID</label>
          <input type="text" id="tksTraceInp" class="tks-input" value="${escapeHtml(c.datadogTraceId || '')}" placeholder="dd-trace-..." ${isReadOnly ? 'readonly' : ''} />
        </div>
        <div class="tks-prop">
          <label>CMDB Configuration Item (CI)</label>
          <input type="text" id="tksCiInp" class="tks-input" value="${escapeHtml(c.cmdbCi || '')}" placeholder="e.g. svc-webhook-dispatcher" ${isReadOnly ? 'readonly' : ''} />
        </div>
        <div class="tks-prop">
          <label>Linked Jira / Engineering Key</label>
          <input type="text" id="tksJiraInp" class="tks-input" value="${escapeHtml(c.jiraKey || '')}" placeholder="e.g. ENG-4419" ${isReadOnly ? 'readonly' : ''} />
        </div>
        <div class="tks-prop">
          <label>Tags (comma-separated)</label>
          <input type="text" id="tksTagsInp" class="tks-input" value="${escapeHtml((c.tags || []).join(', '))}" placeholder="504-storm, renewal-risk" ${isReadOnly ? 'readonly' : ''} />
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-primary" style="flex:1;padding:8px;" id="tksSaveTelBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Telemetry Links</button>
          <button type="button" class="btn-secondary" style="padding:8px 11px;" id="tksOpenDdBtn">📈 Open Datadog</button>
        </div>

        <div style="padding:12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12px;">
          <div style="font-weight:700;margin-bottom:5px;">📡 Live Part 04 External Outage Watch</div>
          ${liveIncidents.length ? liveIncidents.slice(0, 3).map((inc) => `
            <div style="margin-top:5px;padding-top:5px;border-top:1px solid var(--border-subtle);">
              <strong style="color:var(--status-warn);">${escapeHtml(inc.vendor)}:</strong> ${escapeHtml(inc.title)}
            </div>
          `).join('') : `<div style="color:var(--status-ok);">✓ No active external vendor outages reported in Part 04.</div>`}
        </div>
      </div>
    `;
  }

  function renderRightL3Tab(c, isReadOnly) {
    const packet = ui.l3Packet || buildL3Packet(c, ui.l3Env, ui.l3Severity);
    return `
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:6px;">
        <div class="tks-prop">
          <label>Escalation Severity</label>
          <select id="tksL3SevSel" class="tks-select">
            <option value="Sev-0 Production Down" ${ui.l3Severity === 'Sev-0 Production Down' ? 'selected' : ''}>Sev-0 Production Down</option>
            <option value="Sev-1 Engineering Bug" ${ui.l3Severity === 'Sev-1 Engineering Bug' ? 'selected' : ''}>Sev-1 Engineering Bug</option>
            <option value="Sev-2 Performance / Regression" ${ui.l3Severity === 'Sev-2 Performance / Regression' ? 'selected' : ''}>Sev-2 Performance / Regression</option>
          </select>
        </div>
        <div class="tks-prop">
          <label>Target Environment</label>
          <input type="text" id="tksL3EnvInp" class="tks-input" value="${escapeHtml(ui.l3Env)}" />
        </div>
        <div class="tks-prop">
          <label>Jira / GitHub Ticket ID</label>
          <input type="text" id="tksL3JiraInp" class="tks-input" value="${escapeHtml(ui.l3JiraDraft || c.jiraKey || 'ENG-' + (4420 + Math.floor(Math.random() * 80)))}" />
        </div>
        <div class="tks-prop">
          <label>Auto-Sanitized Engineering Packet (Markdown)</label>
          <textarea id="tksL3PacketArea" class="tks-textarea" style="min-height:190px;font-family:var(--font-mono);font-size:11.5px;">${escapeHtml(packet)}</textarea>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn-secondary" style="flex:1;padding:8px;" id="tksCopyL3Btn">📋 Copy Packet</button>
          <button type="button" class="btn-primary" style="flex:1;padding:8px;" id="tksEscalateNowBtn" ${isReadOnly ? 'disabled' : ''}>🚀 Escalate to L3</button>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     4. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, c, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Topbar
    q('tksBackQueueBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-ticket-queue'));
    q('tksExportHtmlBtn')?.addEventListener('click', () => {
      downloadFile(buildOfflineCaseHtml(c), `case-${c.caseNumber}-dossier.html`, 'text/html');
      ctx.toast(`Exported standalone Case #${c.caseNumber} Dossier (.html).`);
    });

    q('tksResolveBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Resolve Support Case')) return;
      await window.OpsTickets.update(c.id, { status: 'Resolved' });
      await window.OpsTickets.addFeedEntry(c.id, { type: 'chatter', body: `Case marked Resolved by ${user.name}.` });
      window.OpsGuard?.log('ticket:resolved', `Resolved Salesforce Case #${c.caseNumber} (${c.accountName}).`, 'info');
      ctx.toast(`Case #${c.caseNumber} marked Resolved.`);
      renderUI(ctx);
    });

    q('tksToKbBtn')?.addEventListener('click', async () => {
      await runAiHelper(ctx, c, 'general', 'AI Draft KB & Internal SOP',
        `Convert Salesforce Case #${c.caseNumber} into a clean Dual-Track Knowledge Article: (1) Customer-Facing Help Article (symptom + resolution) and (2) Internal L2 Troubleshooting SOP Runbook (Datadog checks + Jira reference):\n\nSubject: ${c.subject}\nDescription: ${c.description}\nTrace: ${c.datadogTraceId}\nCI: ${c.cmdbCi}\nFeed: ${JSON.stringify((c.feed || []).slice(0, 5))}`,
        async (text) => {
          if (window.OpsVault) {
            await window.OpsVault.ns('itil_kb_drafts').set(`kb_case_${c.caseNumber}`, {
              caseNumber: c.caseNumber,
              title: c.subject,
              content: text,
              createdBy: user.name,
              createdAt: new Date().toISOString()
            }, { pinned: true });
            ctx.toast(`Saved AI KB/SOP draft for Case #${c.caseNumber} to Vault (ready for Part 41).`);
          }
        }
      );
    });

    // Left Case Switcher
    q('tksSwitchSearch')?.addEventListener('input', (e) => {
      ui.switcherQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#tksSwitchSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-pick-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.caseId = btn.dataset.pickCase;
        localStorage.setItem(ACTIVE_CASE_LS, ui.caseId);
        ui.aiOutputText = '';
        ui.l3Packet = '';
        ui.l3JiraDraft = '';
        renderUI(ctx);
      });
    });

    // Center Properties Save
    q('tksSavePropsBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Edit Case Properties'))) return;
      await window.OpsTickets.update(c.id, {
        subject: q('tksSubjInp')?.value.trim() || c.subject,
        priority: q('tksPrioSel')?.value || c.priority,
        status: q('tksStatSel')?.value || c.status,
        queue: q('tksQueueSel')?.value || c.queue,
        owner: q('tksOwnerSel')?.value || c.owner
      });
      ctx.toast(`Saved properties for Case #${c.caseNumber}.`);
      renderUI(ctx);
    });

    // Composer Modes & Quick Text Snippets
    activeContainer.querySelectorAll('[data-comp-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.composerMode = btn.dataset.compMode;
        renderUI(ctx);
      });
    });

    q('tksComposerTextarea')?.addEventListener('input', (e) => {
      ui.composerText = e.target.value;
    });

    const snippets = {
      ack: `Hi {!Contact.FirstName},\n\nThank you for reaching out regarding Case #{!Case.CaseNumber}. I have taken ownership of this issue for {!Account.Name} and am actively inspecting our telemetry logs.\n\nI will provide our next concrete update within 30 minutes.\n\nBest regards,\n{!User.Name}`,
      diag: `Hi {!Contact.FirstName},\n\nTo accelerate root-cause analysis on Case #{!Case.CaseNumber}, could you please share:\n1. Approximate UTC timestamp of the last failed request\n2. A browser HAR capture or full HTTP response headers (with sensitive tokens masked)\n\nThank you,\n{!User.Name}`,
      eta: `Hi {!Contact.FirstName},\n\nQuick update on Case #{!Case.CaseNumber}: our Product Support and L3 Engineering teams are actively tracking trace {!Case.DatadogTrace} under {!Case.JiraKey}. We will share our next checkpoint in 30 minutes.\n\nBest,\n{!User.Name}`,
      resolved: `Hi {!Contact.FirstName},\n\nWe have verified that the fix for Case #{!Case.CaseNumber} is live and healthy for {!Account.Name}. Please confirm everything looks good on your end and let us know if we can assist further.\n\nBest regards,\n{!User.Name}`,
      handoff: `@Dayanidhi Shift Handoff for Case #{!Case.CaseNumber} ({!Account.Name}):\n- Current State: Active investigation\n- Datadog Trace: {!Case.DatadogTrace} | Jira: {!Case.JiraKey}\n- Next Action Needed: Follow up with customer at next SLA checkpoint.`
    };

    activeContainer.querySelectorAll('[data-insert-snip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        ui.composerText = resolveMergeFields(snippets[chip.dataset.insertSnip] || '', c, user);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-insert-mention]').forEach((chip) => {
      chip.addEventListener('click', () => {
        ui.composerText = `${ui.composerText ? ui.composerText + ' ' : ''}${chip.dataset.insertMention} `;
        renderUI(ctx);
        q('tksComposerTextarea')?.focus();
      });
    });

    q('tksScrubCompBtn')?.addEventListener('click', () => {
      if (!window.OpsGuard) { ctx.toast('Part 05 PII Scrubber not loaded.'); return; }
      const res = window.OpsGuard.scrub(ui.composerText);
      ui.composerText = res.cleaned;
      ctx.toast(`Scrubbed ${res.totalRedactions} sensitive item(s) from draft.`);
      renderUI(ctx);
    });

    q('tksAiDraftBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const res = await window.OpsAI.ask({
          task: 'tone_rewrite',
          prompt: ui.composerMode === 'public'
            ? `Draft a clear, empathetic Salesforce Email-to-Case customer update from ${user.name} to ${c.contactName} at ${c.accountName} for Case #${c.caseNumber} [${c.priority}]: "${c.subject}". Context: ${c.description}. Jira: ${c.jiraKey || 'in triage'}.`
            : `Draft a crisp internal Salesforce Chatter handoff note from ${user.name} summarizing Case #${c.caseNumber} (${c.subject}), Datadog Trace (${c.datadogTraceId || 'pending'}), and next L2/L3 steps.`
        });
        ui.composerText = res.text;
        ctx.toast(`AI drafted ${ui.composerMode === 'public' ? 'customer reply' : 'Chatter note'} (${res.engine.toUpperCase()}).`);
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('tksAiToneBtn')?.addEventListener('click', async () => {
      if (!ui.composerText.trim()) { ctx.toast('Type a draft message in the composer first.'); return; }
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const res = await window.OpsAI.rewriteTone(`Rewrite this support reply for ${c.contactName} (${c.accountName}) to sound calm, empathetic, executive-ready, and ownership-driven:\n\n${ui.composerText}`);
        ui.composerText = res.text;
        ctx.toast(`Tone polished (${res.engine.toUpperCase()}).`);
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('tksPostFeedBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Post Case Reply'))) return;
      const body = (q('tksComposerTextarea')?.value || '').trim();
      if (!body) { ctx.toast('Enter a message before posting.'); return; }
      await window.OpsTickets.addFeedEntry(c.id, { type: ui.composerMode, body });
      if (ui.composerMode === 'public' && c.status === 'New') {
        await window.OpsTickets.update(c.id, { status: 'Working', owner: c.owner === 'Unassigned' ? user.name : c.owner });
      }
      window.OpsGuard?.log('ticket:feed_posted', `Posted ${ui.composerMode} entry on Case #${c.caseNumber}.`, 'info');
      ui.composerText = '';
      ctx.toast(ui.composerMode === 'public' ? 'Sent public Email-to-Case reply.' : 'Posted internal Salesforce Chatter note.');
      renderUI(ctx);
    });

    // Feed Filters & Team Lead Inline QA Grade
    activeContainer.querySelectorAll('[data-feed-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.feedFilter = btn.dataset.feedFilter; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-qa-feed-idx]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const visibleFeed = (c.feed || []).filter((f) => ui.feedFilter === 'all' ? true : f.type === ui.feedFilter);
        const entry = visibleFeed[Number(btn.dataset.qaFeedIdx)];
        if (!entry) return;
        ui.rightTab = 'ai';
        await runAiHelper(ctx, c, 'qa_grade', `Team Lead QA Audit (${entry.author})`,
          `Grade this public Salesforce support reply written by ${entry.author} for Case #${c.caseNumber} (${c.subject}):\n\n${entry.body}`);
      });
    });

    // Right Rail Tabs & Actions
    activeContainer.querySelectorAll('[data-rtab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.rightTab = btn.dataset.rtab; renderUI(ctx); });
    });

    q('tksAiTriageBtn')?.addEventListener('click', async () => {
      await runAiHelper(ctx, c, 'triage', 'AI Triage & Root Cause',
        `Salesforce Case #${c.caseNumber} [${c.priority}|${c.status}] ${c.accountName}: ${c.subject}\nDescription: ${c.description}\nDatadog Trace: ${c.datadogTraceId || 'none'}`,
        async (text) => { await window.OpsTickets.update(c.id, { aiTriage: text }); }
      );
    });

    q('tksAiExecBtn')?.addEventListener('click', async () => {
      await runAiHelper(ctx, c, 'handover', 'Executive & Team Lead Summary',
        `Write a 5-bullet Executive / Team Lead status summary for Dayanidhi on Salesforce Case #${c.caseNumber} (${c.accountName}, ${c.priority}, Owner: ${c.owner}, Jira: ${c.jiraKey || 'none'}):\nSubject: ${c.subject}\nDescription: ${c.description}\nRecent Feed: ${JSON.stringify((c.feed || []).slice(0, 4))}`);
    });

    q('tksAiLogBtn')?.addEventListener('click', async () => {
      await runAiHelper(ctx, c, 'log_analysis', 'Datadog Trace & Error Analysis',
        `Analyze the error symptoms and Datadog trace (${c.datadogTraceId || 'unlinked'}) for Case #${c.caseNumber} on CMDB CI ${c.cmdbCi || 'unknown'}:\nSubject: ${c.subject}\nDescription: ${c.description}`);
    });

    q('tksAiQaLatestBtn')?.addEventListener('click', async () => {
      const latestPub = (c.feed || []).find((f) => f.type === 'public');
      if (!latestPub) { ctx.toast('No public customer replies on this case yet to grade.'); return; }
      await runAiHelper(ctx, c, 'qa_grade', `Team Lead QA Audit (${latestPub.author})`,
        `Grade this Salesforce reply by ${latestPub.author} on Case #${c.caseNumber}:\n\n${latestPub.body}`);
    });

    q('tksAiWorkaroundBtn')?.addEventListener('click', async () => {
      await runAiHelper(ctx, c, 'general', 'Suggested ITIL Workaround',
        `Suggest immediate customer workarounds and KEDB verification steps for Case #${c.caseNumber}: ${c.subject}\n${c.description}`);
    });

    q('tksCopyAiOutBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiOutputText || c.aiTriage || '');
      ctx.toast('Copied AI output to clipboard.');
    });
    q('tksSendAiToCompBtn')?.addEventListener('click', () => {
      ui.composerText = ui.aiOutputText || c.aiTriage || '';
      ctx.toast('Loaded AI output into Composer.');
      renderUI(ctx);
    });
    q('tksPinAiChatterBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Save AI Triage to Case Chatter'))) return;
      const body = ui.aiOutputText || c.aiTriage;
      if (!body) return;
      await window.OpsTickets.addFeedEntry(c.id, { type: 'chatter', body: `[AI Brief — ${ui.aiOutputTitle || 'Triage'}]\n${body}` });
      ctx.toast('Pinned AI analysis to Internal Chatter.');
      renderUI(ctx);
    });

    // Telemetry Tab
    q('tksSaveTelBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Save Telemetry Trace Link'))) return;
      const tags = (q('tksTagsInp')?.value || '').split(',').map((t) => t.trim()).filter(Boolean);
      await window.OpsTickets.update(c.id, {
        datadogTraceId: q('tksTraceInp')?.value.trim() || '',
        cmdbCi: q('tksCiInp')?.value.trim() || '',
        jiraKey: q('tksJiraInp')?.value.trim() || '',
        tags
      });
      ctx.toast('Updated Datadog / CMDB / Jira telemetry links.');
      renderUI(ctx);
    });
    q('tksOpenDdBtn')?.addEventListener('click', () => window.OpsModules?.open('obs-datadog-dash'));

    // L3 Bridge Tab
    q('tksL3SevSel')?.addEventListener('change', (e) => {
      ui.l3Severity = e.target.value;
      ui.l3Packet = buildL3Packet(c, ui.l3Env, ui.l3Severity);
      renderUI(ctx);
    });
    q('tksL3EnvInp')?.addEventListener('input', (e) => { ui.l3Env = e.target.value; });
    q('tksL3JiraInp')?.addEventListener('input', (e) => { ui.l3JiraDraft = e.target.value; });
    q('tksCopyL3Btn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(q('tksL3PacketArea')?.value || '');
      ctx.toast('Copied PII-sanitized L3 Engineering Packet (Markdown).');
    });
    q('tksEscalateNowBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Escalate Case to L3'))) return;
      const jiraKey = (q('tksL3JiraInp')?.value || '').trim() || 'ENG-4499';
      const packetText = q('tksL3PacketArea')?.value || buildL3Packet(c, ui.l3Env, ui.l3Severity);
      await window.OpsTickets.update(c.id, {
        status: 'Escalated to L3',
        queue: 'L3 Engineering Bridge',
        jiraKey
      });
      await window.OpsTickets.addFeedEntry(c.id, {
        type: 'chatter',
        body: `🚀 Escalated to L3 Engineering (${jiraKey} • ${ui.l3Severity}). Sanitized packet generated & copied.`
      });
      navigator.clipboard?.writeText(packetText);
      window.OpsGuard?.log('ticket:l3_escalated', `Escalated Case #${c.caseNumber} to L3 Engineering (${jiraKey}).`, 'warn');
      ctx.toast(`Case #${c.caseNumber} escalated to L3 (${jiraKey}) & packet copied!`);
      renderUI(ctx);
    });
  }

  async function runAiHelper(ctx, c, task, title, prompt, onDone) {
    if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
    ui.rightTab = 'ai';
    ui.aiBusy = true;
    renderUI(ctx);
    try {
      const res = await window.OpsAI.ask({ task, prompt });
      ui.aiOutputTitle = title;
      ui.aiOutputText = res.text;
      ui.aiOutputMeta = `${res.engine.toUpperCase()} • ${res.latencyMs}ms`;
      if (typeof onDone === 'function') await onDone(res.text);
    } finally {
      ui.aiBusy = false;
      renderUI(ctx);
    }
  }

  /* ------------------------------------------------------------------------
     5. REGISTER WITH MASTER SHELL
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      const savedId = localStorage.getItem(ACTIVE_CASE_LS);
      if (savedId) ui.caseId = savedId;
      renderUI(ctx);

      unsubSelect = ctx.bus.on('ticket:select_for_studio', (p) => {
        if (p?.id) {
          ui.caseId = p.id;
          localStorage.setItem(ACTIVE_CASE_LS, p.id);
          if (activeContainer) renderUI(ctx);
        }
      });
      unsubTickets = ctx.bus.on('tickets:updated', () => {
        if (activeContainer && !ui.aiBusy) renderUI(ctx);
      });
    },
    unmount() {
      if (unsubSelect) { unsubSelect(); unsubSelect = null; }
      if (unsubTickets) { unsubTickets(); unsubTickets = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();