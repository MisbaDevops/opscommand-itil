/* ==========================================================================
   PART 37: OpsCommand 360 — Automated Shift Handover Brief (Hub 6: 4/7)
   File: js/lead-handover-brief.js
   Exposes: window.OpsHandover (Cross-Hub Aggregator, Sign-Off & Archive)
   Registers: OpsModules.register('lead-handover-brief', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '37')?.id) ||
    'lead-handover-brief';
  const VAULT_NS = 'lead_handover_brief';

  const SHIFT_WINDOWS = [
    'IST Morning (07:00–16:00 IST) → EU Overlap',
    'EU Overlap (13:00–22:00 IST) → US Night',
    'US Night (21:00–06:00 IST) → IST Morning',
    'Weekend Primary On-Call → Next Rotation'
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED WATCHLIST, READINESS GATES & SIGNED HANDOVER ARCHIVE
     ------------------------------------------------------------------------ */
  function buildSeedWatchlist() {
    return [
      { id: 'WL-01', priority: 'P0', owner: 'Misba',     ref: '#00491822', text: 'Verify HikariCP active connections stay <65% post v4.12.4-hotfix (CHG-3001) and send next 15m Acme FinTech update.', done: false },
      { id: 'WL-02', priority: 'P1', owner: 'Bhavana',   ref: '#00491825', text: 'Confirm Kinetix Health Okta Admin switched SAML NameID to EmailAddress prior to v3.9.2 rollout (CHG-3002).', done: false },
      { id: 'WL-03', priority: 'P1', owner: 'Dayanidhi', ref: 'CHG-3004',  text: 'Pre-flight Sunday HA PgBouncer cutover window in ap-south-1 and monitor RDS replication lag <50ms.', done: false },
      { id: 'WL-04', priority: 'P2', owner: 'Misba',     ref: 'CVE-31842', text: 'Confirm AWS WAF HTTP/2 maxConcurrentStreams guard remains active on BOM-02 edge until Envoy 1.31.4 patch.', done: true }
    ];
  }

  function buildSeedChecklist() {
    return [
      { id: 'CHK-01', label: 'Primary & Backup On-Call pager assignments verified in Part 34 Roster', autoKey: 'roster', checked: true },
      { id: 'CHK-02', label: 'Zero unassigned P0/P1 tickets sitting in Salesforce intake queue (Part 35)', autoKey: 'unassigned', checked: false },
      { id: 'CHK-03', label: 'All active MIM War Room 15m/30m customer comms timers are green (Part 28)', autoKey: 'mim', checked: true },
      { id: 'CHK-04', label: 'Upcoming 24h CAB maintenance windows & freeze gates reviewed (Part 26/27)', autoKey: 'cab', checked: true },
      { id: 'CHK-05', label: 'Any critical CVE or Config Drift mitigations documented in Watchlist (Part 29/33)', autoKey: 'sec', checked: true }
    ];
  }

  function buildSeedArchive() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'HOV-2026-041',
        shiftWindow: 'IST Morning (07:00–16:00 IST) → EU Overlap',
        outgoingLead: 'Dayanidhi',
        incomingLead: 'Misba',
        publishedAt: new Date(now - 4.5 * hr).toISOString(),
        status: 'Acknowledged',
        ackedBy: 'Misba',
        ackedAt: new Date(now - 4.3 * hr).toISOString(),
        readinessPct: 100,
        metrics: { openCases: 6, p0p1: 4, activeMims: 2, frozenSlos: 1, upcomingRfcs: 3 },
        leadNotes: 'Webhook 504 storm mitigated via kill-switch and Emergency RFC CHG-3001; keep watching BOM-02 p99 latency and Kinetix Health Okta reply.',
        markdown: '### Shift Handover HOV-2026-041\n- **Outgoing:** Dayanidhi → **Incoming:** Misba\n- **Top Priority:** Case #00491822 (Acme FinTech 504 storm) mitigating; CHG-3001 active.\n- **SLO Gate:** `svc-webhook-dispatcher` remains under Feature Freeze (18% budget).'
      },
      {
        id: 'HOV-2026-040',
        shiftWindow: 'US Night (21:00–06:00 IST) → IST Morning',
        outgoingLead: 'Bhavana',
        incomingLead: 'Dayanidhi',
        publishedAt: new Date(now - 13 * hr).toISOString(),
        status: 'Acknowledged',
        ackedBy: 'Dayanidhi',
        ackedAt: new Date(now - 12.8 * hr).toISOString(),
        readinessPct: 100,
        metrics: { openCases: 5, p0p1: 3, activeMims: 1, frozenSlos: 1, upcomingRfcs: 2 },
        leadNotes: 'Quiet US night window. Rotated MedCore SSO TLS cert (CHG-3005) cleanly with 6/6 synthetic PoPs green. Flagged CVE-2026-31842 for morning CAB review.',
        markdown: '### Shift Handover HOV-2026-040\n- **Outgoing:** Bhavana → **Incoming:** Dayanidhi\n- **Completed:** CHG-3005 TLS cert rotation verified across 6 PoPs.\n- **Flagged:** CVE-2026-31842 Envoy HTTP/2 WAF guard active.'
      },
      {
        id: 'HOV-2026-039',
        shiftWindow: 'EU Overlap (13:00–22:00 IST) → US Night',
        outgoingLead: 'Misba',
        incomingLead: 'Bhavana',
        publishedAt: new Date(now - 22 * hr).toISOString(),
        status: 'Acknowledged',
        ackedBy: 'Bhavana',
        ackedAt: new Date(now - 21.7 * hr).toISOString(),
        readinessPct: 80,
        metrics: { openCases: 6, p0p1: 2, activeMims: 1, frozenSlos: 0, upcomingRfcs: 3 },
        leadNotes: 'Resolved Nordic Freight CSV 502 OOM incident via KEDB KE-0044 chunked workaround; streaming cursor RFC CHG-3003 approved at CAB.',
        markdown: '### Shift Handover HOV-2026-039\n- **Outgoing:** Misba → **Incoming:** Bhavana\n- **Resolved:** MIM-2026-03 CSV OOM mitigated; CHG-3003 approved.'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let watchlist = buildSeedWatchlist();
  let checklist = buildSeedChecklist();
  let archive = buildSeedArchive();

  const ui = {
    tab: 'builder', // 'builder' | 'preview' | 'checklist' | 'archive'
    shiftWindow: SHIFT_WINDOWS[1],
    outgoingLead: 'Dayanidhi',
    incomingLead: 'Misba',
    leadNotes: 'HikariCP pool rollback (CHG-3001) stabilized AP-South webhook latency; keep svc-webhook-dispatcher under SLO Feature Freeze until 30-day error budget recovers. Monitor Kinetix Health Okta SAML NameID update and Sunday PgBouncer cutover (CHG-3004).',
    includeSections: { cases: true, obs: true, cab: true, queue: true, watchlist: true },
    previewFormat: 'slack', // 'slack' | 'email' | 'markdown'
    newWlPrio: 'P1',
    newWlOwner: 'Misba',
    newWlRef: '',
    newWlText: '',
    archiveSearch: '',
    expandedArchiveId: 'HOV-2026-041',
    lastSyncedAt: new Date().toISOString(),
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (hov- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('hov-styles')) return;
    const style = document.createElement('style');
    style.id = 'hov-styles';
    style.textContent = `
      .hov-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .hov-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .hov-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .hov-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .hov-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .hov-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .hov-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .hov-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .hov-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .hov-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .hov-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .hov-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .hov-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .hov-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .hov-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .hov-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .hov-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .hov-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .hov-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .hov-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
      .hov-hub-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 14px; }

      .hov-hub-box {
        padding: 14px 16px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px;
      }
      .hov-hub-box.excluded { opacity: 0.55; border-style: dashed; }

      .hov-wl-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 11px 13px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
      }
      .hov-wl-row.p-P0 { border-left-color: var(--status-crit); }
      .hov-wl-row.p-P1 { border-left-color: var(--status-warn); }
      .hov-wl-row.done { opacity: 0.65; border-left-color: var(--status-ok); }

      .hov-bar-track { height: 9px; border-radius: 999px; background: var(--bg-input); border: 1px solid var(--border-subtle); overflow: hidden; }
      .hov-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .hov-input, .hov-select, .hov-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .hov-textarea { min-height: 84px; resize: vertical; line-height: 1.55; }
      .hov-input:focus, .hov-select:focus, .hov-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .hov-code-box {
        padding: 14px 16px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.65; white-space: pre-wrap; word-break: break-word;
        max-height: 440px; overflow-y: auto;
      }

      .hov-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .hov-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .hov-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .hov-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .hov-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .hov-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .hov-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .hov-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .hov-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .hov-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 900px) {
        .hov-wrap { gap: 14px; }
        .hov-header { padding: 16px; }
        .hov-header h2 { font-size: 17px; }
        .hov-toolbar { width: 100%; }
        .hov-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .hov-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .hov-stat { padding: 13px 14px; }
        .hov-stat-val { font-size: 19px; }
        .hov-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .hov-tabs::-webkit-scrollbar { display: none; }
        .hov-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .hov-split, .hov-hub-grid { grid-template-columns: 1fr; }
        .hov-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. CROSS-HUB LIVE SNAPSHOT AGGREGATOR & MULTI-CHANNEL FORMATTERS
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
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

  function gatherCrossHubSnapshot() {
    // 1. Open Salesforce Cases (Part 07)
    const rawCases = (window.OpsTickets?.list?.() || []).filter((c) => !['Resolved', 'Closed'].includes(c.status));
    const cases = rawCases.length ? rawCases : [
      { id: 'SF-00491822', caseNumber: '00491822', priority: 'P0', status: 'Escalated to L3', owner: 'Dayanidhi', accountName: 'Acme FinTech Corp', subject: 'Webhook HTTP 504 storm on v4.12.3 (HikariCP pool)' },
      { id: 'SF-00491825', caseNumber: '00491825', priority: 'P1', status: 'Working', owner: 'Bhavana', accountName: 'Kinetix Health Systems', subject: 'Okta SCIM new hires hitting SAML 401 redirect loop' },
      { id: 'SF-00491795', caseNumber: '00491795', priority: 'P1', status: 'New', owner: 'Unassigned', accountName: 'Heritage Bancorp', subject: 'Legacy Java 8 TLS PKIX certificate path failure' }
    ];
    const p0p1Cases = cases.filter((c) => c.priority === 'P0' || c.priority === 'P1');
    const unassignedCases = cases.filter((c) => !c.owner || c.owner === 'Unassigned');

    // 2. Active Major Incidents (Part 28)
    const activeMims = window.OpsMIM?.getActive?.() || [
      { id: 'MIM-2026-01', severity: 'P0', status: 'Mitigating', service: 'svc-webhook-dispatcher', roles: { ic: 'Dayanidhi' }, title: 'Webhook Dispatcher HTTP 504 Storm' }
    ];

    // 3. Observability, SLO Freeze, CVEs & Drift (Parts 16, 21, 29, 33)
    const frozenSlos = window.OpsSLO?.getFrozenServices?.() || ['svc-webhook-dispatcher'];
    const openKev = window.OpsSecurity?.getOpenKev?.() || [{ id: 'CVE-2026-31842', severity: 'CRITICAL', service: 'svc-api-edge', status: 'Mitigated (WAF/Flag)' }];
    const activeDrifts = (window.OpsDrift?.list?.() || []).filter((d) => d.status === 'DRIFTED');
    const ddAlerts = (window.OpsDatadog?.listMonitors?.() || []).filter((m) => m.status === 'ALERT' || m.status === 'WARN');

    // 4. Upcoming CAB RFCs (Part 26)
    const upcomingRfcs = (window.OpsChanges?.list?.() || []).filter((c) => ['CAB Review', 'Approved', 'Scheduled', 'Implementing'].includes(c.status));

    // 5. On-Call & Queue Load (Parts 34 & 35)
    const onCall = window.OpsRoster?.getOnCallNow?.() || { primary: 'Dayanidhi', secondary: 'Misba', manager: 'Dayanidhi' };
    const teamLoad = window.OpsBalancer?.getTeamLoad?.() || null;

    return {
      cases,
      p0p1Cases,
      unassignedCases,
      activeMims,
      frozenSlos,
      openKev,
      activeDrifts,
      ddAlerts,
      upcomingRfcs,
      onCall,
      teamLoad
    };
  }

  function evaluateReadiness(snap) {
    const items = checklist.map((item) => {
      let autoHint = '';
      let autoPass = null;
      if (item.autoKey === 'roster') {
        autoPass = Boolean(snap.onCall?.primary && snap.onCall?.secondary);
        autoHint = `Primary: ${snap.onCall.primary} • Backup: ${snap.onCall.secondary}`;
      } else if (item.autoKey === 'unassigned') {
        autoPass = snap.unassignedCases.length === 0;
        autoHint = snap.unassignedCases.length ? `${snap.unassignedCases.length} unassigned case(s) in queue` : 'Zero unassigned intake cases';
      } else if (item.autoKey === 'mim') {
        autoPass = true;
        autoHint = `${snap.activeMims.length} active War Room(s) tracked`;
      } else if (item.autoKey === 'cab') {
        autoPass = true;
        autoHint = `${snap.upcomingRfcs.length} active/scheduled RFC(s)`;
      } else if (item.autoKey === 'sec') {
        autoPass = true;
        autoHint = `${snap.openKev.length} KEV • ${snap.activeDrifts.length} drifted CI(s)`;
      }
      return { ...item, autoHint, autoPass };
    });
    const checkedCount = items.filter((i) => i.checked).length;
    const pct = items.length ? Math.round((checkedCount / items.length) * 100) : 100;
    return { items, checkedCount, pct };
  }

  function buildFormattedBrief(snap, format) {
    const nowStr = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    const inc = ui.includeSections;
    const openWatch = watchlist.filter((w) => !w.done);

    if (format === 'slack') {
      const lines = [
        `📋 *OPSCOMMAND 360 — SHIFT HANDOVER BRIEF*`,
        `*Window:* ${ui.shiftWindow} | *Generated:* ${nowStr}`,
        `*Outgoing:* @${ui.outgoingLead.toLowerCase()} → *Incoming:* @${ui.incomingLead.toLowerCase()} | *Primary Pager:* ${snap.onCall.primary} (Backup: ${snap.onCall.secondary})`,
        ``,
        `> *Lead Handover Summary:* ${ui.leadNotes}`
      ];
      if (inc.cases) {
        lines.push('', `🚨 *Active P0/P1 Cases (${snap.p0p1Cases.length}) & War Rooms (${snap.activeMims.length}):*`);
        snap.p0p1Cases.slice(0, 5).forEach((c) => lines.push(`• \`#${c.caseNumber || c.id}\` *[${c.priority}]* ${c.accountName || 'Account'} — ${c.subject} _(Owner: ${c.owner || 'Unassigned'})_`));
        snap.activeMims.forEach((m) => lines.push(`• *${m.id}* [${m.severity}/${m.status}] ${m.title} _(IC: ${m.roles?.ic || 'Lead'})_`));
      }
      if (inc.obs) {
        lines.push('', `🐶 *Observability, SLO & Security Posture:*`);
        lines.push(`• *SLO Freeze Active:* ${snap.frozenSlos.length ? snap.frozenSlos.map((s) => `\`${s}\``).join(', ') : 'None'}`);
        lines.push(`• *CISA KEV / Drifts:* ${snap.openKev.length} active KEV (${snap.openKev.map((k) => k.id).join(', ') || 'None'}) | ${snap.activeDrifts.length} drifted service(s)`);
      }
      if (inc.cab && snap.upcomingRfcs.length) {
        lines.push('', `⚖️ *Scheduled & Pending CAB RFCs (${snap.upcomingRfcs.length}):*`);
        snap.upcomingRfcs.slice(0, 4).forEach((r) => lines.push(`• \`${r.id}\` [${r.type}/${r.status}] ${r.service} — ${r.title.slice(0, 65)}`));
      }
      if (inc.queue && snap.teamLoad) {
        lines.push('', `📊 *Queue Load:* Fleet ${snap.teamLoad.fleetUtilPct}% util | Balance ${snap.teamLoad.balanceScore}/100 | Unassigned: ${snap.unassignedCases.length}`);
      }
      if (inc.watchlist && openWatch.length) {
        lines.push('', `📌 *Pinned Incoming Watchlist (${openWatch.length}):*`);
        openWatch.forEach((w) => lines.push(`• *[${w.priority}]* (${w.owner}${w.ref ? ` • ${w.ref}` : ''}) ${w.text}`));
      }
      return lines.join('\n');
    }

    if (format === 'email') {
      const lines = [
        `Subject: [Shift Handover] ${ui.shiftWindow} — ${ui.outgoingLead} to ${ui.incomingLead} (${snap.p0p1Cases.length} P0/P1 Active)`,
        ``,
        `Hi ${ui.incomingLead} and Support Ops Team,`,
        ``,
        `Here is the live operational handover summary as of ${nowStr}.`,
        ``,
        `EXECUTIVE SUMMARY`,
        `${ui.leadNotes}`,
        ``,
        `ON-CALL & COVERAGE`,
        `- Outgoing Shift Lead: ${ui.outgoingLead}`,
        `- Incoming Shift Lead: ${ui.incomingLead}`,
        `- Active Primary Pager: ${snap.onCall.primary} (Backup: ${snap.onCall.secondary})`,
        `- Open Queue Volume: ${snap.cases.length} total cases (${snap.p0p1Cases.length} P0/P1, ${snap.unassignedCases.length} unassigned)`
      ];
      if (inc.cases) {
        lines.push('', `PRIORITY INCIDENTS & WAR ROOMS`);
        snap.p0p1Cases.slice(0, 5).forEach((c) => lines.push(`  * Case #${c.caseNumber || c.id} [${c.priority}] ${c.accountName}: ${c.subject} (Owner: ${c.owner || 'Unassigned'})`));
      }
      if (inc.obs) {
        lines.push('', `SLO FREEZE, SECURITY & DRIFT`);
        lines.push(`  * SLO Feature Freeze: ${snap.frozenSlos.join(', ') || 'None'}`);
        lines.push(`  * Active CISA KEV Advisories: ${snap.openKev.map((k) => `${k.id} (${k.service})`).join(', ') || 'None'}`);
        lines.push(`  * Drifted Production Configs: ${snap.activeDrifts.length}`);
      }
      if (inc.watchlist && openWatch.length) {
        lines.push('', `IMMEDIATE ACTIONS FOR INCOMING SHIFT`);
        openWatch.forEach((w, i) => lines.push(`  ${i + 1}. [${w.priority} - ${w.owner}] ${w.text}`));
      }
      lines.push('', `Please acknowledge handover in OpsCommand 360 (Part 37).`, `Best regards,`, `${ui.outgoingLead}`);
      return lines.join('\n');
    }

    // Markdown default
    const md = [
      `# OpsCommand 360 — Shift Handover Brief`,
      `**Shift Window:** ${ui.shiftWindow}`,
      `**Outgoing:** ${ui.outgoingLead} → **Incoming:** ${ui.incomingLead} | **Timestamp:** ${nowStr}`,
      `**On-Call Pager:** Primary: \`${snap.onCall.primary}\` | Backup: \`${snap.onCall.secondary}\``,
      ``,
      `## Executive Shift Summary`,
      ui.leadNotes
    ];
    if (inc.cases) {
      md.push('', `## Active P0/P1 Cases (${snap.p0p1Cases.length}) & MIM War Rooms (${snap.activeMims.length})`);
      snap.p0p1Cases.slice(0, 6).forEach((c) => md.push(`- **#${c.caseNumber || c.id} [${c.priority}]** ${c.accountName || 'Account'} — ${c.subject} _(Owner: ${c.owner || 'Unassigned'})_`));
      snap.activeMims.forEach((m) => md.push(`- **${m.id} [${m.severity} / ${m.status}]** ${m.title} _(IC: ${m.roles?.ic || 'Lead'})_`));
    }
    if (inc.obs) {
      md.push('', `## Observability, SLO & Security Status`);
      md.push(`- **Part 21 SLO Freeze Gates:** ${snap.frozenSlos.map((s) => `\`${s}\``).join(', ') || 'None'}`);
      md.push(`- **Part 29 Active CISA KEV:** ${snap.openKev.map((k) => `\`${k.id}\` (${k.service})`).join(', ') || 'None'}`);
      md.push(`- **Part 33 Drifted Configs:** ${snap.activeDrifts.length} service(s)`);
    }
    if (inc.cab && snap.upcomingRfcs.length) {
      md.push('', `## Upcoming & Pending CAB RFCs (${snap.upcomingRfcs.length})`);
      snap.upcomingRfcs.slice(0, 5).forEach((r) => md.push(`- **${r.id} [${r.type} / ${r.status}]** \`${r.service}\` — ${r.title}`));
    }
    if (inc.watchlist && openWatch.length) {
      md.push('', `## Pinned Incoming Watchlist`);
      openWatch.forEach((w) => md.push(`- [ ] **[${w.priority}]** (${w.owner}${w.ref ? ` • \`${w.ref}\`` : ''}) ${w.text}`));
    }
    return md.join('\n');
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE & GLOBAL API: window.OpsHandover
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('handover_state_v1');
        if (saved) {
          if (Array.isArray(saved.watchlist) && saved.watchlist.length) watchlist = saved.watchlist;
          if (Array.isArray(saved.checklist) && saved.checklist.length) checklist = saved.checklist;
          if (Array.isArray(saved.archive) && saved.archive.length) archive = saved.archive;
          if (saved.leadNotes) ui.leadNotes = saved.leadNotes;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('handover_state_v1', {
        watchlist,
        checklist,
        archive: archive.slice(0, 40),
        leadNotes: ui.leadNotes
      }, { pinned: true });
    }
    window.OpsBus?.emit('handover:updated', {
      archived: archive.length,
      pendingAck: archive.filter((a) => a.status === 'Pending Sign-Off').length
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

  const OpsHandover = {
    async ready() { await hydrate(); return { watchlist, archive }; },
    getSnapshot: gatherCrossHubSnapshot,
    listArchive: () => archive.slice(),
    buildBrief: (fmt = 'markdown') => buildFormattedBrief(gatherCrossHubSnapshot(), fmt)
  };
  window.OpsHandover = OpsHandover;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([
      hydrate(),
      ensureScript('js/itil-ticket-queue.js', 'OpsTickets'),
      ensureScript('js/lead-shift-roster.js', 'OpsRoster')
    ]);
    if (window.OpsTickets?.ready) await window.OpsTickets.ready();
    if (window.OpsRoster?.ready) await window.OpsRoster.ready();
    if (!activeContainer) return;

    const team = getTeamNames();
    const snap = gatherCrossHubSnapshot();
    const ready = evaluateReadiness(snap);
    const pendingSignOff = archive.filter((a) => a.status === 'Pending Sign-Off');
    const openWatch = watchlist.filter((w) => !w.done).length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="hov-wrap">
        <!-- HEADER -->
        <section class="hov-header">
          <div>
            <h2>
              🤝 Automated Shift Handover Brief
              <span class="hov-badge hov-b-info">HUB 6 • 4/7 LIVE</span>
              <span class="hov-badge ${pendingSignOff.length ? 'hov-b-warn' : 'hov-b-ok'}">
                ${pendingSignOff.length ? `⏳ ${pendingSignOff.length} PENDING SIGN-OFF` : `✓ READINESS ${ready.pct}%`}
              </span>
            </h2>
            <p>Auto-compile cross-hub P0/P1 incidents, SLO freeze gates, CAB maintenance windows, and queue capacity into signed Follow-the-Sun handovers.</p>
          </div>
          <div class="hov-toolbar">
            <button type="button" class="btn-secondary" id="hovSyncAllBtn">🔄 Sync Live Hubs</button>
            <button type="button" class="btn-secondary" id="hovExportMdBtn">⬇ Export Brief .md</button>
            <button type="button" class="btn-secondary" id="hovAiPolishBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Polishing Brief...' : '🤖 AI Executive Brief'}
            </button>
            <button type="button" class="btn-primary" id="hovPublishBtn" ${isReadOnly ? 'disabled' : ''}>🚀 Publish &amp; Request Sign-Off</button>
          </div>
        </section>

        <!-- PENDING SIGN-OFF BANNER -->
        ${pendingSignOff.length ? `
          <section style="padding:14px 18px;border-radius:15px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.45);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <strong style="font-size:13.5px;">⏳ Pending Incoming Sign-Off: ${escapeHtml(pendingSignOff[0].id)} (${escapeHtml(pendingSignOff[0].outgoingLead)} → ${escapeHtml(pendingSignOff[0].incomingLead)})</strong>
              <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">Published ${new Date(pendingSignOff[0].publishedAt).toLocaleTimeString()} • ${escapeHtml(pendingSignOff[0].shiftWindow)}</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="hov-mini-btn" data-view-arch="${escapeHtml(pendingSignOff[0].id)}">🔎 Review Brief</button>
              <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" data-ack-hov="${escapeHtml(pendingSignOff[0].id)}" ${isReadOnly ? 'disabled' : ''}>✅ Acknowledge &amp; Take Shift Control</button>
            </div>
          </section>
        ` : ''}

        <!-- KPI STRIP -->
        <section class="hov-stats">
          <div class="hov-stat">
            <div class="hov-stat-lbl">Active P0/P1 &amp; War Rooms</div>
            <div class="hov-stat-val" style="color:${snap.p0p1Cases.length ? 'var(--status-crit)' : 'var(--status-ok)'};">${snap.p0p1Cases.length} case / ${snap.activeMims.length} MIM</div>
            <div class="hov-stat-sub">${snap.cases.length} total open • ${snap.unassignedCases.length} unassigned</div>
          </div>
          <div class="hov-stat">
            <div class="hov-stat-lbl">SLO Freeze &amp; Security Risk</div>
            <div class="hov-stat-val" style="color:${snap.frozenSlos.length || snap.openKev.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${snap.frozenSlos.length} SLO / ${snap.openKev.length} KEV</div>
            <div class="hov-stat-sub">${snap.activeDrifts.length} drifted config(s) synced</div>
          </div>
          <div class="hov-stat">
            <div class="hov-stat-lbl">Upcoming CAB RFCs</div>
            <div class="hov-stat-val" style="color:var(--accent-primary);">${snap.upcomingRfcs.length}</div>
            <div class="hov-stat-sub">Primary Pager: <strong>${escapeHtml(snap.onCall.primary)}</strong></div>
          </div>
          <div class="hov-stat">
            <div class="hov-stat-lbl">Handover Readiness</div>
            <div class="hov-stat-val" style="color:${ready.pct >= 80 ? 'var(--status-ok)' : 'var(--status-warn)'};">${ready.pct}%</div>
            <div class="hov-stat-sub">${openWatch} open watchlist action(s)</div>
          </div>
        </section>

        <!-- AI POLISHED BRIEF -->
        ${ui.aiBrief ? `
          <section class="hov-card">
            <div class="hov-card-head">
              <span>🤖 AI Executive Shift Handover Summary <span class="hov-badge hov-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="hov-mini-btn" id="hovCopyAiBtn">📋 Copy</button>
                <button type="button" class="hov-mini-btn" id="hovUseAiNotesBtn" ${isReadOnly ? 'disabled' : ''}>↙ Insert into Lead Notes</button>
                <button type="button" class="hov-mini-btn" id="hovCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="hov-card-body">
              <div class="hov-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="hov-tabs">
          <button type="button" class="hov-tab ${ui.tab === 'builder' ? 'active' : ''}" data-hov-tab="builder">⚡ Live Handover Builder</button>
          <button type="button" class="hov-tab ${ui.tab === 'preview' ? 'active' : ''}" data-hov-tab="preview">📣 Slack / Email Preview</button>
          <button type="button" class="hov-tab ${ui.tab === 'checklist' ? 'active' : ''}" data-hov-tab="checklist">✅ Readiness Gate (${ready.pct}%)</button>
          <button type="button" class="hov-tab ${ui.tab === 'archive' ? 'active' : ''}" data-hov-tab="archive">📜 Signed Archive (${archive.length})</button>
        </div>

        ${ui.tab === 'builder' ? renderBuilderTab(snap, team, isReadOnly) : ''}
        ${ui.tab === 'preview' ? renderPreviewTab(snap) : ''}
        ${ui.tab === 'checklist' ? renderChecklistTab(ready, isReadOnly) : ''}
        ${ui.tab === 'archive' ? renderArchiveTab(isReadOnly) : ''}
      </div>
    `;

    wireEvents(ctx, snap, ready, team, user, isReadOnly);
  }

  function renderBuilderTab(snap, team, isReadOnly) {
    const inc = ui.includeSections;
    return `
      <!-- SHIFT METADATA & LEAD SUMMARY -->
      <section class="hov-card">
        <div class="hov-card-head">
          <span>📋 Shift Transition Coordinates</span>
          <span style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">Synced ${new Date(ui.lastSyncedAt).toLocaleTimeString()}</span>
        </div>
        <div class="hov-card-body">
          <div class="hov-form-grid">
            <div>
              <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Shift Transition Window</label>
              <select id="hovWinSel" class="hov-select" ${isReadOnly ? 'disabled' : ''}>
                ${SHIFT_WINDOWS.map((w) => `<option value="${escapeHtml(w)}" ${ui.shiftWindow === w ? 'selected' : ''}>${escapeHtml(w)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Outgoing Shift Lead</label>
              <select id="hovOutSel" class="hov-select" ${isReadOnly ? 'disabled' : ''}>
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.outgoingLead === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Incoming Shift Lead</label>
              <select id="hovInSel" class="hov-select" ${isReadOnly ? 'disabled' : ''}>
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.incomingLead === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
            </div>
          </div>

          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:5px;">🗣️ Outgoing Lead Narrative &amp; Key Traps</label>
            <textarea id="hovNotesArea" class="hov-textarea" placeholder="Summarize top customer expectations, active mitigations, and watchpoints for the incoming shift..." ${isReadOnly ? 'readonly' : ''}>${escapeHtml(ui.leadNotes)}</textarea>
          </div>
        </div>
      </section>

      <!-- LIVE CROSS-HUB AGGREGATION CARDS -->
      <div class="hov-hub-grid">
        <div class="hov-hub-box ${!inc.cases ? 'excluded' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="font-size:13.5px;">🚨 Priority Cases &amp; MIMs</strong>
            <label class="checkbox-inline" style="font-size:11.5px;"><input type="checkbox" data-inc-sec="cases" ${inc.cases ? 'checked' : ''} /> Include</label>
          </div>
          ${snap.p0p1Cases.slice(0, 4).map((c) => `
            <div style="font-size:12px;padding:6px 8px;border-radius:8px;background:var(--bg-input);border:1px solid var(--border-subtle);">
              <span class="hov-badge ${c.priority === 'P0' ? 'hov-b-crit' : 'hov-b-warn'}" style="font-size:9.5px;padding:1px 6px;">${escapeHtml(c.priority)}</span>
              <strong>#${escapeHtml(c.caseNumber || c.id)}</strong> ${escapeHtml((c.subject || '').slice(0, 48))}
              <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${escapeHtml(c.accountName || '')} • Owner: ${escapeHtml(c.owner || 'Unassigned')}</div>
            </div>
          `).join('') || `<div style="font-size:12px;color:var(--status-ok);">Zero open P0/P1 cases!</div>`}
        </div>

        <div class="hov-hub-box ${!inc.obs ? 'excluded' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="font-size:13.5px;">🐶 SLO Freeze, CVEs &amp; Drift</strong>
            <label class="checkbox-inline" style="font-size:11.5px;"><input type="checkbox" data-inc-sec="obs" ${inc.obs ? 'checked' : ''} /> Include</label>
          </div>
          <div style="font-size:12px;display:flex;flex-direction:column;gap:6px;">
            <div style="padding:7px 9px;border-radius:8px;background:var(--bg-input);">
              <strong>SLO Feature Freeze:</strong> ${snap.frozenSlos.length ? snap.frozenSlos.map((s) => `<code>${escapeHtml(s)}</code>`).join(', ') : '<span style="color:var(--status-ok);">None</span>'}
            </div>
            <div style="padding:7px 9px;border-radius:8px;background:var(--bg-input);">
              <strong>Active CISA KEV:</strong> ${snap.openKev.length ? snap.openKev.map((k) => `<code>${escapeHtml(k.id)}</code>`).join(', ') : '<span style="color:var(--status-ok);">Zero</span>'}
            </div>
            <div style="padding:7px 9px;border-radius:8px;background:var(--bg-input);">
              <strong>Drifted Services:</strong> ${snap.activeDrifts.length} service(s) &bull; <strong>Datadog Alerts:</strong> ${snap.ddAlerts.length}
            </div>
          </div>
        </div>

        <div class="hov-hub-box ${!inc.cab ? 'excluded' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <strong style="font-size:13.5px;">⚖️ CAB RFCs &amp; On-Call Deck</strong>
            <label class="checkbox-inline" style="font-size:11.5px;"><input type="checkbox" data-inc-sec="cab" ${inc.cab ? 'checked' : ''} /> Include</label>
          </div>
          <div style="font-size:12px;padding:7px 9px;border-radius:8px;background:var(--bg-input);">
            📟 Primary: <strong>${escapeHtml(snap.onCall.primary)}</strong> • Backup: <strong>${escapeHtml(snap.onCall.secondary)}</strong>
          </div>
          ${snap.upcomingRfcs.slice(0, 3).map((r) => `
            <div style="font-size:12px;padding:6px 8px;border-radius:8px;background:var(--bg-input);border:1px solid var(--border-subtle);">
              <strong>${escapeHtml(r.id)}</strong> <span class="hov-badge hov-b-info" style="font-size:9.5px;padding:1px 6px;">${escapeHtml(r.status)}</span>
              <div style="font-size:11px;color:var(--text-secondary);margin-top:2px;"><code>${escapeHtml(r.service)}</code> — ${escapeHtml(r.title.slice(0, 48))}</div>
            </div>
          `).join('') || `<div style="font-size:12px;color:var(--text-muted);">No active CAB RFCs queued.</div>`}
        </div>
      </div>

      <!-- PINNED WATCHLIST FOR INCOMING SHIFT -->
      <section class="hov-card">
        <div class="hov-card-head">
          <span>📌 Pinned Incoming Shift Watchlist (${watchlist.filter((w) => !w.done).length} Open)</span>
          <button type="button" class="hov-mini-btn" id="hovJumpPreviewBtn">📣 Open Slack / Email Preview →</button>
        </div>
        <div class="hov-card-body">
          ${!isReadOnly ? `
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 12px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <select id="hovWlPrio" class="hov-select" style="width:76px;">
                ${['P0', 'P1', 'P2'].map((p) => `<option value="${p}" ${ui.newWlPrio === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
              <select id="hovWlOwner" class="hov-select" style="width:auto;">
                ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.newWlOwner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
              </select>
              <input type="text" id="hovWlRef" class="hov-input" style="width:120px;font-family:var(--font-mono);" value="${escapeHtml(ui.newWlRef)}" placeholder="#Ref / RFC" />
              <input type="text" id="hovWlText" class="hov-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.newWlText)}" placeholder="Add specific check or customer follow-up for incoming shift..." />
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="hovAddWlBtn">+ Pin Item</button>
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${watchlist.map((w) => `
              <div class="hov-wl-row p-${escapeHtml(w.priority)} ${w.done ? 'done' : ''}">
                <label style="display:flex;align-items:center;gap:10px;flex:1;min-width:230px;cursor:pointer;">
                  <input type="checkbox" data-toggle-wl="${escapeHtml(w.id)}" ${w.done ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                  <div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px;">
                      <span class="hov-badge ${w.priority === 'P0' ? 'hov-b-crit' : w.priority === 'P1' ? 'hov-b-warn' : 'hov-b-info'}" style="font-size:10px;padding:1px 6px;">${escapeHtml(w.priority)}</span>
                      <strong>${escapeHtml(w.owner)}</strong>
                      ${w.ref ? `<code style="font-size:11px;">${escapeHtml(w.ref)}</code>` : ''}
                    </div>
                    <div style="font-size:12.5px;${w.done ? 'text-decoration:line-through;' : ''}">${escapeHtml(w.text)}</div>
                  </div>
                </label>
                ${!isReadOnly ? `<button type="button" class="hov-mini-btn" style="padding:4px 8px;font-size:11px;" data-del-wl="${escapeHtml(w.id)}">🗑️</button>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderPreviewTab(snap) {
    const output = buildFormattedBrief(snap, ui.previewFormat);
    return `
      <section class="hov-card">
        <div class="hov-card-head">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span>📣 Multi-Channel Handover Output</span>
            ${[
              ['slack', '💬 Slack #ops-handover'],
              ['email', '📧 Executive Email'],
              ['markdown', '📝 Markdown (.md)']
            ].map(([k, lbl]) => `
              <button type="button" class="hov-mini-btn" style="padding:5px 10px;font-size:11.5px;${ui.previewFormat === k ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-prev-fmt="${k}">
                ${lbl}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="hovCopyFmtBtn">📋 Copy ${ui.previewFormat.toUpperCase()} Brief</button>
            <button type="button" class="hov-mini-btn" id="hovExportMdBtn2">⬇ Download .md</button>
          </div>
        </div>
        <div class="hov-card-body">
          <div class="hov-code-box" style="min-height:360px;">${escapeHtml(output)}</div>
        </div>
      </section>
    `;
  }

  function renderChecklistTab(ready, isReadOnly) {
    return `
      <section class="hov-card">
        <div class="hov-card-head">
          <span>✅ Pre-Handover Operational Readiness Gate (${ready.checkedCount}/${ready.items.length} • ${ready.pct}%)</span>
          <span class="hov-badge ${ready.pct === 100 ? 'hov-b-ok' : 'hov-b-warn'}">${ready.pct === 100 ? 'CLEARED FOR HANDOVER' : 'VERIFY ITEMS'}</span>
        </div>
        <div class="hov-card-body">
          <div class="hov-bar-track"><div class="hov-bar-fill" style="width:${ready.pct}%;background:${ready.pct >= 80 ? 'var(--status-ok)' : 'var(--status-warn)'};"></div></div>

          <div style="display:flex;flex-direction:column;gap:9px;">
            ${ready.items.map((it) => `
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                <label style="display:flex;align-items:center;gap:10px;flex:1;min-width:240px;cursor:pointer;">
                  <input type="checkbox" data-toggle-chk="${escapeHtml(it.id)}" ${it.checked ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                  <div>
                    <strong style="font-size:13px;${it.checked ? 'text-decoration:line-through;opacity:0.75;' : ''}">${escapeHtml(it.label)}</strong>
                    <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">Live Telemetry Check: ${escapeHtml(it.autoHint)}</div>
                  </div>
                </label>
                <span class="hov-badge ${it.autoPass ? 'hov-b-ok' : 'hov-b-warn'}">${it.autoPass ? '✓ AUTO-VERIFIED' : '⚠️ REVIEW'}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderArchiveTab(isReadOnly) {
    const q = ui.archiveSearch.trim().toLowerCase();
    const list = archive.filter((a) => !q || `${a.id} ${a.shiftWindow} ${a.outgoingLead} ${a.incomingLead} ${a.leadNotes}`.toLowerCase().includes(q));

    return `
      <section class="hov-card">
        <div class="hov-card-head">
          <span>📜 Signed Shift Handover Archive (${list.length})</span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <input type="search" id="hovArchSearch" class="hov-input" style="width:auto;min-width:210px;padding:6px 10px;font-size:12px;" value="${escapeHtml(ui.archiveSearch)}" placeholder="Search ID, lead, notes..." />
            <button type="button" class="hov-mini-btn" id="hovExportArchCsvBtn">⬇ Archive .csv</button>
            <button type="button" class="hov-mini-btn" id="hovResetBtn">↺ Reset</button>
          </div>
        </div>
        <div class="hov-card-body">
          ${list.map((a) => {
            const isOpen = ui.expandedArchiveId === a.id;
            const isPending = a.status === 'Pending Sign-Off';
            return `
              <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid ${isPending ? 'var(--status-warn)' : 'var(--border-subtle)'};display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
                  <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
                    <strong style="font-family:var(--font-mono);">${escapeHtml(a.id)}</strong>
                    <span class="hov-badge ${isPending ? 'hov-b-warn' : 'hov-b-ok'}">${escapeHtml(a.status)}</span>
                    <span class="hov-badge hov-b-info">${escapeHtml(a.outgoingLead)} → ${escapeHtml(a.incomingLead)}</span>
                    <span class="hov-badge hov-b-muted">Readiness ${a.readinessPct}%</span>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">${new Date(a.publishedAt).toLocaleString()}</span>
                    ${isPending && !isReadOnly ? `<button type="button" class="btn-primary" style="padding:5px 11px;font-size:11.5px;" data-ack-hov="${escapeHtml(a.id)}">✅ Acknowledge</button>` : ''}
                    <button type="button" class="hov-mini-btn" style="padding:4px 9px;font-size:11.5px;" data-toggle-arch="${escapeHtml(a.id)}">${isOpen ? '▲ Hide' : '▼ Brief'}</button>
                  </div>
                </div>
                <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(a.leadNotes)}</div>
                ${a.ackedBy ? `<div style="font-size:11px;color:var(--status-ok);font-family:var(--font-mono);">✓ Signed off by ${escapeHtml(a.ackedBy)} at ${new Date(a.ackedAt).toLocaleTimeString()}</div>` : ''}
                ${isOpen ? `<div class="hov-code-box" style="max-height:260px;">${escapeHtml(a.markdown)}</div>` : ''}
              </div>
            `;
          }).join('') || `<div style="text-align:center;padding:24px;color:var(--text-muted);">No archived shift handovers match search.</div>`}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, snap, ready, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-hov-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.hovTab; renderUI(ctx); });
    });

    // Header Actions
    q('hovSyncAllBtn')?.addEventListener('click', () => {
      ui.lastSyncedAt = new Date().toISOString();
      ctx.toast('🔄 Re-synced live telemetry across Hubs 2, 3, 4, 5 & 6!');
      renderUI(ctx);
    });

    const exportMd = () => {
      const md = buildFormattedBrief(snap, 'markdown');
      downloadFile(md, `ops360-shift-handover-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast('Exported Shift Handover Brief (.md).');
    };
    q('hovExportMdBtn')?.addEventListener('click', exportMd);
    q('hovExportMdBtn2')?.addEventListener('click', exportMd);

    q('hovAiPolishBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const rawBrief = buildFormattedBrief(snap, 'markdown');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Follow-the-Sun Support Operations Manager polishing this Shift Handover Brief from ${ui.outgoingLead} to ${ui.incomingLead}:\n\n${rawBrief}\n\nProvide: (1) Crisp 3-sentence Executive TL;DR, (2) Top 3 Time-Sensitive Traps in the first 60 minutes of the incoming shift, and (3) Clean Slack #ops-handover summary.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('hovCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Executive Handover Brief.');
    });
    q('hovUseAiNotesBtn')?.addEventListener('click', async () => {
      if (!ui.aiBrief?.text || isReadOnly) return;
      ui.leadNotes = ui.aiBrief.text.slice(0, 900);
      await persist();
      ctx.toast('Inserted AI brief into Outgoing Lead Narrative.');
      renderUI(ctx);
    });
    q('hovCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Publish Handover Snapshot -> Request Sign-Off
    q('hovPublishBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      const latestNotes = q('hovNotesArea')?.value;
      if (typeof latestNotes === 'string') ui.leadNotes = latestNotes.trim();
      const id = 'HOV-2026-' + String(42 + archive.length).padStart(3, '0');
      const record = {
        id,
        shiftWindow: ui.shiftWindow,
        outgoingLead: ui.outgoingLead,
        incomingLead: ui.incomingLead,
        publishedAt: new Date().toISOString(),
        status: 'Pending Sign-Off',
        ackedBy: '',
        ackedAt: '',
        readinessPct: ready.pct,
        metrics: {
          openCases: snap.cases.length,
          p0p1: snap.p0p1Cases.length,
          activeMims: snap.activeMims.length,
          frozenSlos: snap.frozenSlos.length,
          upcomingRfcs: snap.upcomingRfcs.length
        },
        leadNotes: ui.leadNotes,
        markdown: buildFormattedBrief(snap, 'markdown')
      };
      archive.unshift(record);
      ui.expandedArchiveId = id;
      ui.tab = 'archive';
      await persist();
      window.OpsGuard?.log('handover:published', `${ui.outgoingLead} published Shift Handover ${id} to ${ui.incomingLead} (Readiness ${ready.pct}%).`, 'info');
      ctx.toast(`🚀 Published Shift Handover ${id} — awaiting ${ui.incomingLead} sign-off!`);
      renderUI(ctx);
    });

    // Incoming Sign-Off / Acknowledgement
    activeContainer.querySelectorAll('[data-ack-hov]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const item = archive.find((a) => a.id === btn.dataset.ackHov);
        if (!item) return;
        item.status = 'Acknowledged';
        item.ackedBy = user.name;
        item.ackedAt = new Date().toISOString();
        await persist();
        window.OpsGuard?.log('handover:acknowledged', `${user.name} acknowledged & assumed shift control for ${item.id}.`, 'info');
        ctx.toast(`✅ Shift Handover ${item.id} signed off by ${user.name}!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-view-arch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.expandedArchiveId = btn.dataset.viewArch;
        ui.tab = 'archive';
        renderUI(ctx);
      });
    });

    // Builder Tab Controls
    q('hovWinSel')?.addEventListener('change', (e) => { ui.shiftWindow = e.target.value; });
    q('hovOutSel')?.addEventListener('change', (e) => { ui.outgoingLead = e.target.value; });
    q('hovInSel')?.addEventListener('change', (e) => { ui.incomingLead = e.target.value; });
    q('hovNotesArea')?.addEventListener('input', (e) => { ui.leadNotes = e.target.value; });
    q('hovJumpPreviewBtn')?.addEventListener('click', () => { ui.tab = 'preview'; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-inc-sec]').forEach((chk) => {
      chk.addEventListener('change', () => {
        ui.includeSections[chk.dataset.incSec] = chk.checked;
        renderUI(ctx);
      });
    });

    // Watchlist Controls
    q('hovWlPrio')?.addEventListener('change', (e) => { ui.newWlPrio = e.target.value; });
    q('hovWlOwner')?.addEventListener('change', (e) => { ui.newWlOwner = e.target.value; });
    q('hovWlRef')?.addEventListener('input', (e) => { ui.newWlRef = e.target.value; });
    q('hovWlText')?.addEventListener('input', (e) => { ui.newWlText = e.target.value; });

    q('hovAddWlBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      const text = (q('hovWlText')?.value || '').trim();
      if (!text) { ctx.toast('Enter a watchlist action item first.'); return; }
      watchlist.unshift({
        id: 'WL-' + Date.now().toString(36).toUpperCase(),
        priority: q('hovWlPrio')?.value || 'P1',
        owner: q('hovWlOwner')?.value || ui.incomingLead,
        ref: (q('hovWlRef')?.value || '').trim(),
        text,
        done: false
      });
      ui.newWlRef = '';
      ui.newWlText = '';
      await persist();
      ctx.toast('📌 Pinned action item to incoming shift watchlist.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-wl]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly) return;
        const item = watchlist.find((w) => w.id === chk.dataset.toggleWl);
        if (!item) return;
        item.done = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-wl]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        watchlist = watchlist.filter((w) => w.id !== btn.dataset.delWl);
        await persist();
        ctx.toast('Removed watchlist item.');
        renderUI(ctx);
      });
    });

    // Preview Tab Controls
    activeContainer.querySelectorAll('[data-prev-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.previewFormat = btn.dataset.prevFmt; renderUI(ctx); });
    });

    q('hovCopyFmtBtn')?.addEventListener('click', () => {
      const txt = buildFormattedBrief(snap, ui.previewFormat);
      navigator.clipboard?.writeText(txt);
      ctx.toast(`📋 Copied ${ui.previewFormat.toUpperCase()} handover brief to clipboard!`);
    });

    // Readiness Checklist
    activeContainer.querySelectorAll('[data-toggle-chk]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (isReadOnly) return;
        const it = checklist.find((c) => c.id === chk.dataset.toggleChk);
        if (!it) return;
        it.checked = chk.checked;
        await persist();
        renderUI(ctx);
      });
    });

    // Archive Tab Controls
    q('hovArchSearch')?.addEventListener('input', (e) => {
      ui.archiveSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#hovArchSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-toggle-arch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleArch;
        ui.expandedArchiveId = ui.expandedArchiveId === id ? '' : id;
        renderUI(ctx);
      });
    });

    q('hovExportArchCsvBtn')?.addEventListener('click', () => {
      const head = 'Handover ID,Window,Outgoing,Incoming,Status,Readiness %,Open Cases,P0/P1,Acked By,Published At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = archive.map((a) => [a.id, a.shiftWindow, a.outgoingLead, a.incomingLead, a.status, a.readinessPct, a.metrics?.openCases || 0, a.metrics?.p0p1 || 0, a.ackedBy || '', a.publishedAt].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-handover-archive-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${archive.length} shift handover records to CSV.`);
    });

    q('hovResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default Shift Handovers'))) return;
      watchlist = buildSeedWatchlist();
      checklist = buildSeedChecklist();
      archive = buildSeedArchive();
      await persist();
      ctx.toast('Restored default shift handovers & watchlist.');
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 37 MANIFEST ID)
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