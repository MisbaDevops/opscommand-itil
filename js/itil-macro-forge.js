/* ==========================================================================
   PART 11: OpsCommand 360 — Salesforce Quick Text Macros & AI Tone Rewriter
   File: js/itil-macro-forge.js
   Exposes: window.OpsMacros (Global Quick Text & merge-field resolver)
   Registers: OpsModules.register('itil-macro-forge', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-macro-forge';
  const VAULT_NS = 'itil_macros';

  const CATEGORIES = [
    'Incident / P0-P1',
    'De-Escalation',
    'Diagnostic Intake',
    'L3 Escalation',
    'Billing & Entitlement',
    'Resolution & CSAT',
    'Internal Chatter'
  ];

  const MERGE_FIELDS = [
    '{!Contact.FirstName}',
    '{!Contact.Name}',
    '{!Account.Name}',
    '{!Case.CaseNumber}',
    '{!Case.Priority}',
    '{!Case.DatadogTrace}',
    '{!Case.JiraKey}',
    '{!Case.CMDB_CI}',
    '{!SLA.Remaining}',
    '{!User.Name}',
    '{!User.Title}'
  ];

  const TONE_MODES = [
    { id: 'deescalate', label: '🤝 Empathetic De-Escalation', desc: 'Calm, zero blame, high ownership, clear next SLA checkpoint.' },
    { id: 'executive', label: '📊 Executive / C-Suite Brief', desc: 'Bottom-line-up-front (BLUF), business impact, mitigation & ETA.' },
    { id: 'friendly', label: '💬 Plain-English Friendly', desc: 'Warm, jargon-free American English for non-technical stakeholders.' },
    { id: 'technical', label: '🔧 Crisp Technical L2→L3', desc: 'Signal-dense, reproduction-first summary for Engineering / SRE.' },
    { id: 'outage', label: '📡 Proactive Outage Update', desc: 'Transparent status update with cadence commitment for Major Incidents.' },
    { id: 'chatter', label: '⚡ 3-Bullet Internal Chatter', desc: 'Fast-scan internal handoff note for Dayanidhi, Misba & Bhavana.' }
  ];

  const BLAME_PATTERNS = [
    { re: /\b(you failed to|your fault|your team didn'?t|your firewall|your end)\b/gi, tip: 'Avoid blaming customer infrastructure directly; frame around collaborative verification.' },
    { re: /\b(as i (already|previously) (said|stated|told)|we told you)\b/gi, tip: 'Replace defensive phrasing with "To recap our findings so far..."' },
    { re: /\b(not our (bug|issue|problem)|nothing we can do|cannot help)\b/gi, tip: 'Pivot from refusal to what you CAN investigate or guide them through.' },
    { re: /\b(obviously|simply|just do|calm down|actually)\b/gi, tip: 'Cut dismissive adverbs ("simply", "obviously") that escalate frustration.' }
  ];

  const ROUGH_PRESETS = [
    {
      label: '🔥 Blunt Firewall Blame',
      mode: 'deescalate',
      text: 'We told you yesterday this is not our bug. Your firewall is obviously blocking our webhook IP and you failed to whitelist it on your end, so there is nothing we can do until your network team fixes it.'
    },
    {
      label: '⚙️ Overly Technical Stacktrace',
      mode: 'friendly',
      text: 'Checked dd-trace-9f8a7c412 on svc-webhook-dispatcher. HikariCP connection pool hit 100/100 active threads causing upstream Envoy 504 DEADLINE_EXCEEDED due to unindexed lock contention after v4.12.3.'
    },
    {
      label: '⏱️ Missed SLA Apology',
      mode: 'executive',
      text: 'Sorry for the late reply on Case #{!Case.CaseNumber}, we had a crazy queue today and L3 Engineering has not responded to ENG-4419 yet. Will let you know whenever they reply.'
    },
    {
      label: '🤝 Rough Shift Handoff',
      mode: 'chatter',
      text: 'Hey Dayanidhi going off shift now, Acme is still mad about the 504 error, I checked Datadog trace dd-trace-9f8a7c412 and opened ENG-4419, someone needs to message Priya in 20 mins.'
    }
  ];

  function buildSeedMacros() {
    const now = new Date().toISOString();
    return [
      {
        id: 'mac_ack',
        slash: '/ack',
        title: 'Enterprise First Response & Ownership Ack',
        category: 'Incident / P0-P1',
        channel: 'public',
        approved: true,
        favorite: true,
        usageCount: 42,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nThank you for flagging this immediately. I have taken personal ownership of Case #{!Case.CaseNumber} ({!Case.Priority}) for {!Account.Name}.\n\nI am currently reviewing our live telemetry for {!Case.CMDB_CI} and correlating the exact failure window. You will receive my next concrete update within **30 minutes** (or sooner if we isolate the fix first).\n\nBest regards,\n{!User.Name}\n{!User.Title}`
      },
      {
        id: 'mac_p0',
        slash: '/p0',
        title: 'Major Incident (P0/P1) Active War-Room Update',
        category: 'Incident / P0-P1',
        channel: 'public',
        approved: true,
        favorite: true,
        usageCount: 31,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nHere is our latest status update for {!Account.Name} regarding Case #{!Case.CaseNumber}:\n\n- **Current Status:** Our Product Support and L3 Engineering bridge has confirmed elevated errors on {!Case.CMDB_CI} (Reference: {!Case.JiraKey}).\n- **Mitigation Underway:** Engineering is actively deploying a targeted fix and monitoring recovery in real time.\n- **Next Update:** We will share our next checkpoint in **30 minutes**.\n\nWe sincerely appreciate your patience while we restore full service stability.\n\nBest regards,\n{!User.Name}`
      },
      {
        id: 'mac_sorry',
        slash: '/sorry',
        title: 'Executive De-Escalation & Renewal-Risk Apology',
        category: 'De-Escalation',
        channel: 'public',
        approved: true,
        favorite: true,
        usageCount: 19,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nI sincerely apologize for the operational impact this issue has caused the {!Account.Name} team—this is not the level of reliability you expect from us, and I take full ownership of driving Case #{!Case.CaseNumber} to resolution.\n\nI have looped in our Product Support Team Lead and escalated directly with Engineering under {!Case.JiraKey} (Trace: {!Case.DatadogTrace}). We are prioritizing a verified workaround alongside the permanent fix, and I will keep you updated every 30 minutes until normal operation is confirmed.\n\nThank you for your partnership,\n{!User.Name}`
      },
      {
        id: 'mac_har',
        slash: '/har',
        title: 'Request Sanitized HAR, Trace & Repro Window',
        category: 'Diagnostic Intake',
        channel: 'public',
        approved: true,
        favorite: false,
        usageCount: 27,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nTo pinpoint the exact root cause on Case #{!Case.CaseNumber} without delay, could you please share:\n\n1. The approximate **UTC timestamp** of a recent failed request\n2. A browser **HAR capture** or full HTTP response headers (please mask any active auth tokens)\n3. Confirmation of whether all users or a specific tenant/role are affected\n\nOnce received, we will trace it end-to-end immediately.\n\nBest regards,\n{!User.Name}`
      },
      {
        id: 'mac_l3',
        slash: '/l3',
        title: 'L3 Engineering Escalation Confirmation (Customer)',
        category: 'L3 Escalation',
        channel: 'public',
        approved: true,
        favorite: false,
        usageCount: 24,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nFollowing our L2 diagnostics on Case #{!Case.CaseNumber}, we reproduced the behavior and correlated trace {!Case.DatadogTrace}. I have escalated a full engineering package to our L3 team under **{!Case.JiraKey}**.\n\nI remain your primary point of contact and am actively tracking Engineering's progress. I will follow up as soon as we have a confirmed workaround or fix ETA.\n\nBest regards,\n{!User.Name}`
      },
      {
        id: 'mac_workaround',
        slash: '/workaround',
        title: 'KEDB Verified Workaround Delivery',
        category: 'Incident / P0-P1',
        channel: 'public',
        approved: true,
        favorite: false,
        usageCount: 15,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nWhile Engineering finalizes the permanent fix under {!Case.JiraKey}, we have validated a temporary workaround to unblock {!Account.Name} immediately:\n\n1. [Step 1 — Configuration / Retry Adjustment]\n2. [Step 2 — Verify HTTP 200 response]\n\nPlease let me know once you have tested this so I can monitor your traffic on {!Case.CMDB_CI} and keep Case #{!Case.CaseNumber} open until the permanent patch ships.\n\nBest,\n{!User.Name}`
      },
      {
        id: 'mac_billing',
        slash: '/billing',
        title: 'Billing / Proration & Duplicate Invoice Check',
        category: 'Billing & Entitlement',
        channel: 'public',
        approved: true,
        favorite: false,
        usageCount: 12,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nThank you for contacting us regarding the billing inquiry on Case #{!Case.CaseNumber} for {!Account.Name}. I have submitted a review request with our Billing Operations team ({!Case.JiraKey}) to verify the proration calculation and issue any required credit note.\n\nNo service interruption will occur while this is reconciled, and I will share the updated invoice statement shortly.\n\nBest regards,\n{!User.Name}`
      },
      {
        id: 'mac_close',
        slash: '/close',
        title: 'Verified Resolution & CSAT Closing Note',
        category: 'Resolution & CSAT',
        channel: 'public',
        approved: true,
        favorite: true,
        usageCount: 38,
        updatedAt: now,
        body: `Hi {!Contact.FirstName},\n\nWe have verified that the fix for Case #{!Case.CaseNumber} is live and telemetry for {!Account.Name} is operating cleanly.\n\nI will move this case to **Resolved**—if anything resurfaces, simply reply directly to reopen it immediately. You may also receive a brief 1-question survey; your feedback helps our support team improve.\n\nThank you for working with us,\n{!User.Name}`
      },
      {
        id: 'mac_handoff',
        slash: '/handoff',
        title: 'Team Lead / Follow-the-Sun Chatter Handoff',
        category: 'Internal Chatter',
        channel: 'chatter',
        approved: true,
        favorite: true,
        usageCount: 29,
        updatedAt: now,
        body: `@Dayanidhi @Misba @Bhavana — Shift Handoff for Case #{!Case.CaseNumber} ({!Account.Name} | {!Case.Priority})\n- **SLA Remaining:** {!SLA.Remaining}\n- **Telemetry:** CI={!Case.CMDB_CI} | Datadog={!Case.DatadogTrace} | Jira={!Case.JiraKey}\n- **Completed:** Customer acknowledged; diagnostics attached.\n- **Next Action Required:** Post next customer cadence update and chase L3 ETA.`
      },
      {
        id: 'mac_chatter_l3',
        slash: '/chatterl3',
        title: 'Internal L2→L3 Evidence Summary (Chatter)',
        category: 'Internal Chatter',
        channel: 'chatter',
        approved: true,
        favorite: false,
        usageCount: 17,
        updatedAt: now,
        body: `Internal Escalation Summary — Case #{!Case.CaseNumber} ({!Account.Name})\n- **Service CI:** {!Case.CMDB_CI}\n- **Datadog Trace:** {!Case.DatadogTrace}\n- **Jira Link:** {!Case.JiraKey}\n- **Impact:** {!Case.Priority} — Customer awaiting mitigation ETA.\n- **Owner:** {!User.Name}`
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let macros = buildSeedMacros();
  let hydrated = false;

  const ui = {
    tab: 'library', // 'library' | 'rewriter' | 'builder' | 'export'
    selectedCaseId: localStorage.getItem('ops360_active_case_id') || '',
    search: '',
    categoryFilter: 'all',
    channelFilter: 'all',
    onlyFavorites: false,
    selectedMacroId: 'mac_ack',

    // AI Tone Rewriter State
    rawDraft: ROUGH_PRESETS[0].text,
    toneMode: 'deescalate',
    rewrittenText: '',
    rewriteMeta: '',
    rewriteBusy: false,

    // Builder State
    editId: '',
    bSlash: '',
    bTitle: '',
    bCategory: 'Incident / P0-P1',
    bChannel: 'public',
    bApproved: true,
    bBody: '',
    bAiIdea: '',
    bAiBusy: false
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (mcf- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('mcf-styles')) return;
    const style = document.createElement('style');
    style.id = 'mcf-styles';
    style.textContent = `
      .mcf-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .mcf-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .mcf-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .mcf-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .mcf-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .mcf-context-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
        padding: 13px 18px; border-radius: var(--radius-md); background: rgba(124, 92, 255, 0.1);
        border: 1px solid rgba(124, 92, 255, 0.3); backdrop-filter: blur(14px);
      }

      .mcf-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .mcf-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .mcf-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .mcf-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .mcf-split { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 18px; align-items: start; }

      .mcf-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim); overflow: hidden;
      }
      .mcf-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .mcf-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }

      .mcf-list { display: flex; flex-direction: column; gap: 9px; max-height: 540px; overflow-y: auto; padding-right: 3px; }
      .mcf-item {
        width: 100%; text-align: left; padding: 13px 15px; border-radius: 12px;
        border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--text-primary);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .mcf-item:hover { border-color: var(--accent-primary); transform: translateX(3px); }
      .mcf-item.active {
        background: rgba(124, 92, 255, 0.16); border-color: var(--accent-primary);
        box-shadow: 0 0 0 2px rgba(124, 92, 255, 0.16);
      }

      .mcf-preview-box {
        padding: 16px 18px; border-radius: 13px; background: var(--bg-input);
        border: 1px solid var(--border-strong); font-size: 13.5px; line-height: 1.65;
        white-space: pre-wrap; min-height: 190px; max-height: 360px; overflow-y: auto;
      }

      .mcf-input, .mcf-select, .mcf-textarea {
        width: 100%; padding: 10px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13.5px; outline: none; font-family: var(--font-sans);
      }
      .mcf-textarea { min-height: 170px; resize: vertical; line-height: 1.6; }
      .mcf-input:focus, .mcf-select:focus, .mcf-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 4px rgba(124, 92, 255, 0.16);
      }

      .mcf-tone-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 9px; }
      .mcf-tone-btn {
        padding: 11px 12px; border-radius: 11px; border: 1px solid var(--border-subtle);
        background: var(--bg-elevated); color: var(--text-secondary); text-align: left; cursor: pointer;
        display: flex; flex-direction: column; gap: 4px; transition: all var(--dur-fast) var(--ease-spring);
      }
      .mcf-tone-btn:hover { border-color: var(--accent-primary); color: var(--text-primary); transform: translateY(-2px); }
      .mcf-tone-btn.active {
        background: rgba(124, 92, 255, 0.17); border-color: var(--accent-primary); color: var(--text-primary);
        box-shadow: 0 0 0 2px rgba(124, 92, 255, 0.16);
      }

      .mcf-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .mcf-chip {
        padding: 5px 10px; border-radius: 999px; border: 1px solid var(--border-subtle);
        background: var(--bg-elevated); color: var(--text-secondary); font-size: 11.5px; font-weight: 600;
        font-family: var(--font-mono); cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .mcf-chip:hover { border-color: var(--accent-secondary); color: var(--text-primary); transform: translateY(-1px); }

      .mcf-metrics-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; }
      .mcf-metric {
        padding: 10px 12px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); text-align: center;
      }
      .mcf-metric small { display: block; font-size: 10px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .mcf-metric strong { font-family: var(--font-mono); font-size: 15px; }

      .mcf-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .mcf-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .mcf-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .mcf-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .mcf-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .mcf-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .mcf-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .mcf-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .mcf-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .mcf-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .mcf-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      /* Mobile-First Native Optimization */
      @media (max-width: 900px) {
        .mcf-wrap { gap: 14px; }
        .mcf-header { padding: 16px; }
        .mcf-header h2 { font-size: 17px; }
        .mcf-toolbar { width: 100%; }
        .mcf-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .mcf-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .mcf-tabs::-webkit-scrollbar { display: none; }
        .mcf-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .mcf-split, .mcf-form-grid { grid-template-columns: 1fr; }
        .mcf-metrics-row { grid-template-columns: repeat(2, 1fr); }
        .mcf-card-body { padding: 14px; }
        .mcf-list { max-height: 310px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. MERGE-FIELD RESOLVER, TONE ANALYZER & VAULT PERSISTENCE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getFallbackPreviewCase() {
    return {
      id: 'SF-PREVIEW',
      caseNumber: '00491822',
      accountName: 'Acme FinTech Corp',
      contactName: 'Priya Nair',
      contactEmail: 'priya.nair@acmefintech.com',
      priority: 'P1',
      status: 'Working',
      datadogTraceId: 'dd-trace-9f8a7c412',
      jiraKey: 'ENG-4419',
      cmdbCi: 'svc-webhook-dispatcher',
      slaDueAt: new Date(Date.now() + 24 * 60000).toISOString()
    };
  }

  function resolveText(template, caseObj) {
    const c = caseObj || getFallbackPreviewCase();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', title: 'Product Support Team Lead' };
    const firstName = (c.contactName || 'Customer').split(/\s+/)[0];
    const slaMeta = window.OpsTickets?.getSlaMeta ? window.OpsTickets.getSlaMeta(c) : { text: '24m left' };

    return String(template || '')
      .replace(/\{!Contact\.FirstName\}/g, firstName)
      .replace(/\{!Contact\.Name\}/g, c.contactName || 'Customer')
      .replace(/\{!Account\.Name\}/g, c.accountName || 'Account')
      .replace(/\{!Case\.CaseNumber\}/g, c.caseNumber || '00000000')
      .replace(/\{!Case\.Priority\}/g, c.priority || 'P2')
      .replace(/\{!Case\.DatadogTrace\}/g, c.datadogTraceId || 'Pending Trace')
      .replace(/\{!Case\.JiraKey\}/g, c.jiraKey || 'Pending Jira')
      .replace(/\{!Case\.CMDB_CI\}/g, c.cmdbCi || 'Core Service')
      .replace(/\{!SLA\.Remaining\}/g, slaMeta.text || 'On Track')
      .replace(/\{!User\.Name\}/g, user.name || 'Dayanidhi')
      .replace(/\{!User\.Title\}/g, user.title || 'Product Support Specialist');
  }

  function analyzeDraftQuality(text) {
    const clean = String(text || '').trim();
    const words = clean ? clean.split(/\s+/).length : 0;
    const lower = clean.toLowerCase();
    const blameHits = [];
    BLAME_PATTERNS.forEach((bp) => {
      const m = clean.match(bp.re);
      if (m) blameHits.push({ phrase: m[0], tip: bp.tip });
    });

    const hasEmpathy = /(apologize|sorry|understand|appreciate|thank you|disruption|impact)/i.test(lower);
    const hasOwnership = /(i have|personal ownership|monitoring|i will|my next|actively|tracking)/i.test(lower);
    const hasNextStep = /(within \d+|minutes|hours|next update|checkpoint|workaround|eta|confirm)/i.test(lower);

    let score = 52;
    if (hasEmpathy) score += 16;
    if (hasOwnership) score += 16;
    if (hasNextStep) score += 14;
    if (words >= 25 && words <= 180) score += 5;
    score -= blameHits.length * 16;
    score = Math.max(12, Math.min(99, score));

    const piiCount = window.OpsGuard ? window.OpsGuard.scrub(clean).totalRedactions : 0;
    return { words, readSec: Math.max(5, Math.round(words / 3.2)), score, blameHits, hasEmpathy, hasOwnership, hasNextStep, piiCount };
  }

  function localToneRewrite(rawText, modeId, caseObj) {
    const resolved = resolveText(rawText, caseObj);
    const c = caseObj || getFallbackPreviewCase();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', title: 'Product Support Specialist' };
    const firstName = (c.contactName || 'there').split(/\s+/)[0];

    if (modeId === 'executive') {
      return [
        `Hi ${firstName},`,
        ``,
        `**Executive Summary — Case #${c.caseNumber} (${c.accountName}):**`,
        `- **Current Impact:** We are actively prioritizing this ${c.priority} issue affecting ${c.cmdbCi || 'your production workflow'}.`,
        `- **Root Cause & Action:** Our Product Support and Engineering leads are validating telemetry (${c.datadogTraceId || 'active trace'}) under ${c.jiraKey || 'active engineering review'}.`,
        `- **Next Checkpoint:** You will receive a concrete mitigation or resolution update within **30 minutes**.`,
        ``,
        `Best regards,`,
        `${user.name} — ${user.title}`
      ].join('\n');
    }

    if (modeId === 'technical') {
      return [
        `### Technical Summary — Case #${c.caseNumber} [${c.priority}]`,
        `- **Account / CI:** ${c.accountName} • \`${c.cmdbCi || 'svc-core'}\``,
        `- **Trace / Jira:** \`${c.datadogTraceId || 'pending'}\` | \`${c.jiraKey || 'pending'}\``,
        `- **Observed Behavior:** ${resolved.replace(/\s+/g, ' ').slice(0, 260)}`,
        `- **Requested Engineering Action:** Confirm root-cause span in Datadog APM and provide mitigation/workaround ETA.`
      ].join('\n');
    }

    if (modeId === 'chatter') {
      return [
        `@Dayanidhi @Misba @Bhavana — Case #${c.caseNumber} (${c.accountName} | ${c.priority}):`,
        `1. **Status:** ${resolved.replace(/\s+/g, ' ').slice(0, 160)}`,
        `2. **Links:** CI \`${c.cmdbCi || 'N/A'}\` • Trace \`${c.datadogTraceId || 'N/A'}\` • Jira \`${c.jiraKey || 'N/A'}\``,
        `3. **Next Step:** Send next customer cadence update before SLA checkpoint.`
      ].join('\n');
    }

    if (modeId === 'outage') {
      return [
        `Hi ${firstName},`,
        ``,
        `We want to keep the ${c.accountName} team proactively informed on Case #${c.caseNumber}. Our Engineering and Support bridge is actively mitigating degraded behavior on ${c.cmdbCi || 'our service'} (${c.jiraKey || 'Active Bridge'}).`,
        ``,
        `We are monitoring recovery live and will share our next verified update within **30 minutes**. Thank you for your continued patience.`,
        ``,
        `Best regards,`,
        `${user.name}`
      ].join('\n');
    }

    if (modeId === 'friendly') {
      return [
        `Hi ${firstName},`,
        ``,
        `Thanks for reaching out about Case #${c.caseNumber}. I looked into what happened on our side and confirmed the issue impacting ${c.accountName}.`,
        ``,
        `Our team is already working on the fix (${c.jiraKey || 'active investigation'}) so everything runs smoothly again. I will check back in with you in **30 minutes** with our latest progress—and feel free to reply anytime if you see anything new.`,
        ``,
        `Warm regards,`,
        `${user.name}`
      ].join('\n');
    }

    // Default: Empathetic De-Escalation
    return [
      `Hi ${firstName},`,
      ``,
      `Thank you for bringing this to our attention, and I sincerely apologize for the disruption this has caused the ${c.accountName} team.`,
      ``,
      `I have taken direct ownership of Case #${c.caseNumber} and am partnering with our Engineering specialists (${c.jiraKey || 'L3 Bridge'}) to validate both the telemetry (${c.datadogTraceId || 'active logs'}) and configuration steps together—so we can resolve this as quickly as possible.`,
      ``,
      `**Next Steps:** I will provide a concrete update within **30 minutes** (or sooner once verified). Thank you for your patience while we get this fixed.`,
      ``,
      `Best regards,`,
      `${user.name} — ${user.title}`
    ].join('\n');
  }

  async function hydrateMacros() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('macros_library_v1');
        if (Array.isArray(saved) && saved.length) macros = saved;
      } catch {}
    }
  }

  async function persistMacros() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('macros_library_v1', macros, { pinned: true });
    }
    window.OpsBus?.emit('macros:updated', { count: macros.length });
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

  /* ------------------------------------------------------------------------
     3. GLOBAL API: window.OpsMacros
     ------------------------------------------------------------------------ */
  const OpsMacros = {
    async ready() { await hydrateMacros(); return macros.slice(); },
    list: () => macros.slice(),
    findBySlash: (cmd) => macros.find((m) => m.slash.toLowerCase() === String(cmd || '').toLowerCase()) || null,
    resolve: resolveText,
    analyzeQuality: analyzeDraftQuality
  };
  window.OpsMacros = OpsMacros;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrateMacros(), ensureTicketsEngine()]);
    if (window.OpsTickets) await window.OpsTickets.ready();

    const allCases = window.OpsTickets?.list?.() || [];
    let boundCase = ui.selectedCaseId ? window.OpsTickets?.getById?.(ui.selectedCaseId) : null;
    if (!boundCase && allCases.length) {
      boundCase = allCases[0];
      ui.selectedCaseId = boundCase.id;
    }
    const previewCase = boundCase || getFallbackPreviewCase();

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="mcf-wrap">
        <!-- HEADER -->
        <section class="mcf-header">
          <div>
            <h2>
              📝 Smart Macros, Salesforce Quick Text &amp; AI Tone Rewriter
              <span class="mcf-badge mcf-b-info">${macros.length} QUICK TEXTS</span>
            </h2>
            <p>Live Salesforce merge-field preview, blame-word &amp; PII guardrails, 6-mode AI tone polishing, and 1-click Case Feed posting.</p>
          </div>
          <div class="mcf-toolbar">
            <button type="button" class="btn-secondary" id="mcfGoRewriterBtn">💎 AI Tone Studio</button>
            <button type="button" class="btn-primary" id="mcfNewMacroBtn" ${isReadOnly ? 'disabled' : ''}>+ Forge New Macro</button>
          </div>
        </section>

        <!-- LIVE SALESFORCE CASE CONTEXT BINDER -->
        <section class="mcf-context-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong style="font-size:13px;">🔗 Bound Salesforce Case (Live Merge Context):</strong>
            <select id="mcfCaseBinderSel" class="mcf-select" style="width:auto;min-width:270px;padding:7px 11px;">
              ${allCases.length ? allCases.map((c) => `
                <option value="${escapeHtml(c.id)}" ${boundCase && c.id === boundCase.id ? 'selected' : ''}>
                  #${escapeHtml(c.caseNumber)} [${c.priority}] ${escapeHtml(c.accountName)} — ${escapeHtml(c.contactName)}
                </option>
              `).join('') : '<option value="">Demo Case #00491822 — Acme FinTech Corp</option>'}
            </select>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;">
            <span class="mcf-badge mcf-b-ai">Contact: ${escapeHtml(previewCase.contactName)}</span>
            ${previewCase.jiraKey ? `<span class="mcf-badge mcf-b-info">Jira: ${escapeHtml(previewCase.jiraKey)}</span>` : ''}
            ${previewCase.datadogTraceId ? `<span class="mcf-badge mcf-b-muted">Trace: ${escapeHtml(previewCase.datadogTraceId)}</span>` : ''}
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="mcf-tabs">
          <button type="button" class="mcf-tab ${ui.tab === 'library' ? 'active' : ''}" data-mcf-tab="library">⚡ Quick Text Library (${macros.length})</button>
          <button type="button" class="mcf-tab ${ui.tab === 'rewriter' ? 'active' : ''}" data-mcf-tab="rewriter">💎 AI Tone &amp; De-Escalation Lab</button>
          <button type="button" class="mcf-tab ${ui.tab === 'builder' ? 'active' : ''}" data-mcf-tab="builder">🛠️ Macro &amp; Slash Forge</button>
          <button type="button" class="mcf-tab ${ui.tab === 'export' ? 'active' : ''}" data-mcf-tab="export">📦 Salesforce CSV / Team Pack</button>
        </div>

        ${ui.tab === 'library' ? renderLibraryTab(previewCase, isLead, isReadOnly, Boolean(boundCase)) : ''}
        ${ui.tab === 'rewriter' ? renderRewriterTab(previewCase, isReadOnly, Boolean(boundCase)) : ''}
        ${ui.tab === 'builder' ? renderBuilderTab(previewCase, isLead, isReadOnly) : ''}
        ${ui.tab === 'export' ? renderExportTab(isLead) : ''}
      </div>
    `;

    wireEvents(ctx, previewCase, boundCase, isLead, isReadOnly);
  }

  function renderLibraryTab(previewCase, isLead, isReadOnly, hasRealCase) {
    const q = ui.search.trim().toLowerCase();
    const list = macros.filter((m) => {
      if (ui.categoryFilter !== 'all' && m.category !== ui.categoryFilter) return false;
      if (ui.channelFilter !== 'all' && m.channel !== ui.channelFilter) return false;
      if (ui.onlyFavorites && !m.favorite) return false;
      if (!q) return true;
      return m.title.toLowerCase().includes(q) || m.slash.toLowerCase().includes(q) || m.body.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
    });

    const activeMac = macros.find((m) => m.id === ui.selectedMacroId) || list[0] || macros[0];
    const resolved = activeMac ? resolveText(activeMac.body, previewCase) : '';
    const qual = analyzeDraftQuality(resolved);

    return `
      <div class="mcf-split">
        <!-- LEFT: SEARCHABLE QUICK TEXT LIST -->
        <section class="mcf-card">
          <div class="mcf-card-head">
            <span>⚡ Salesforce Quick Text &amp; Slash Catalog</span>
            <label class="checkbox-inline" style="font-size:12px;">
              <input type="checkbox" id="mcfFavOnlyChk" ${ui.onlyFavorites ? 'checked' : ''} />
              <span>⭐ Favorites</span>
            </label>
          </div>
          <div class="mcf-card-body">
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <input type="search" id="mcfSearchInp" class="mcf-input" style="flex:1;min-width:170px;" value="${escapeHtml(ui.search)}" placeholder="Search /slash, title, or text..." />
              <select id="mcfCatSel" class="mcf-select" style="width:auto;">
                <option value="all">All Categories</option>
                ${CATEGORIES.map((cat) => `<option value="${escapeHtml(cat)}" ${ui.categoryFilter === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
              </select>
              <select id="mcfChanSel" class="mcf-select" style="width:auto;">
                <option value="all" ${ui.channelFilter === 'all' ? 'selected' : ''}>All Channels</option>
                <option value="public" ${ui.channelFilter === 'public' ? 'selected' : ''}>📧 Public</option>
                <option value="chatter" ${ui.channelFilter === 'chatter' ? 'selected' : ''}>🔒 Chatter</option>
              </select>
            </div>

            <div class="mcf-list">
              ${list.map((m) => `
                <button type="button" class="mcf-item ${activeMac && m.id === activeMac.id ? 'active' : ''}" data-pick-mac="${escapeHtml(m.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div style="display:flex;align-items:center;gap:7px;">
                      <code style="font-weight:700;color:var(--accent-secondary);">${escapeHtml(m.slash)}</code>
                      <strong style="font-size:13.5px;">${escapeHtml(m.title)}</strong>
                    </div>
                    <span>${m.favorite ? '⭐' : ''}</span>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
                    <span class="mcf-badge ${m.channel === 'public' ? 'mcf-b-info' : 'mcf-b-warn'}">${m.channel === 'public' ? '📧 PUBLIC' : '🔒 CHATTER'}</span>
                    <span class="mcf-badge mcf-b-muted">${escapeHtml(m.category)}</span>
                    ${m.approved ? '<span class="mcf-badge mcf-b-ok">✓ Lead Approved</span>' : ''}
                    <span style="margin-left:auto;font-size:11px;color:var(--text-muted);">Used ${m.usageCount || 0}×</span>
                  </div>
                </button>
              `).join('') || `<div style="text-align:center;padding:26px;color:var(--text-muted);">No macros match your filter.</div>`}
            </div>
          </div>
        </section>

        <!-- RIGHT: LIVE RESOLVED PREVIEW & DIRECT POST -->
        <section class="mcf-card">
          ${activeMac ? `
            <div class="mcf-card-head">
              <span>${escapeHtml(activeMac.slash)} — Live Resolved Preview</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="mcf-mini-btn" id="mcfToggleFavBtn">${activeMac.favorite ? '★ Unstar' : '☆ Star'}</button>
                <button type="button" class="mcf-mini-btn" id="mcfEditMacBtn" ${isReadOnly ? 'disabled' : ''}>✏️ Edit</button>
                ${isLead ? `<button type="button" class="mcf-mini-btn" id="mcfDelMacBtn">🗑️</button>` : ''}
              </div>
            </div>
            <div class="mcf-card-body">
              <div class="mcf-metrics-row">
                <div class="mcf-metric"><small>Quality Score</small><strong style="color:${qual.score >= 80 ? 'var(--status-ok)' : 'var(--status-warn)'};">${qual.score}/100</strong></div>
                <div class="mcf-metric"><small>Words</small><strong>${qual.words}</strong></div>
                <div class="mcf-metric"><small>Read Time</small><strong>${qual.readSec}s</strong></div>
                <div class="mcf-metric"><small>PII Alerts</small><strong style="color:${qual.piiCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${qual.piiCount}</strong></div>
              </div>

              <div class="mcf-preview-box">${escapeHtml(resolved)}</div>

              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn-primary" id="mcfCopyResolvedBtn">📋 Copy Resolved</button>
                  <button type="button" class="btn-secondary" id="mcfSendToRewriterBtn">💎 Polish in AI Tone Lab</button>
                </div>
                ${hasRealCase && !isReadOnly ? `
                  <button type="button" class="btn-secondary" id="mcfPostDirectBtn" style="border-color:var(--accent-secondary);">
                    ${activeMac.channel === 'public' ? '📧 Post to Case #' + escapeHtml(previewCase.caseNumber) : '🔒 Post Chatter to #' + escapeHtml(previewCase.caseNumber)}
                  </button>
                ` : ''}
              </div>
            </div>
          ` : `<div class="mcf-card-body" style="text-align:center;padding:30px;color:var(--text-muted);">Select a Quick Text macro on the left to preview.</div>`}
        </section>
      </div>
    `;
  }

  function renderRewriterTab(previewCase, isReadOnly, hasRealCase) {
    const resolvedInput = resolveText(ui.rawDraft, previewCase);
    const inputQual = analyzeDraftQuality(resolvedInput);
    const outQual = ui.rewrittenText ? analyzeDraftQuality(ui.rewrittenText) : null;

    return `
      <section class="mcf-card">
        <div class="mcf-card-head">
          <span>💎 AI Customer De-Escalation &amp; Tone Rewriter Studio</span>
          <span class="mcf-badge mcf-b-ai">Zero-Key + BYOK Hybrid</span>
        </div>
        <div class="mcf-card-body">
          <!-- Presets -->
          <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;">
            <span style="font-size:12px;font-weight:700;color:var(--text-muted);">Try Rough Draft:</span>
            ${ROUGH_PRESETS.map((p, idx) => `<button type="button" class="mcf-chip" data-rough-preset="${idx}">${escapeHtml(p.label)}</button>`).join('')}
          </div>

          <!-- 6 Tone Modes -->
          <div class="mcf-tone-grid">
            ${TONE_MODES.map((t) => `
              <button type="button" class="mcf-tone-btn ${ui.toneMode === t.id ? 'active' : ''}" data-pick-tone="${t.id}">
                <strong style="font-size:12.5px;">${escapeHtml(t.label)}</strong>
                <span style="font-size:11px;color:var(--text-muted);line-height:1.35;">${escapeHtml(t.desc)}</span>
              </button>
            `).join('')}
          </div>

          <div class="mcf-split">
            <!-- BEFORE -->
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:13px;">1. Original Rough / Technical Draft</strong>
                <span class="mcf-badge ${inputQual.score >= 75 ? 'mcf-b-ok' : inputQual.score >= 50 ? 'mcf-b-warn' : 'mcf-b-crit'}">
                  Draft Score: ${inputQual.score}/100
                </span>
              </div>
              <textarea id="mcfRawDraftArea" class="mcf-textarea" placeholder="Paste your raw reply, technical notes, or frustrated draft here...">${escapeHtml(ui.rawDraft)}</textarea>

              ${inputQual.blameHits.length ? `
                <div style="padding:11px 13px;border-radius:11px;background:rgba(244,63,94,0.12);border:1px solid rgba(244,63,94,0.34);font-size:12px;">
                  <strong style="color:var(--status-crit);">⚠️ Escalation / Blame Phrases Detected (${inputQual.blameHits.length}):</strong>
                  ${inputQual.blameHits.map((b) => `<div style="margin-top:4px;">• <code>"${escapeHtml(b.phrase)}"</code> — ${escapeHtml(b.tip)}</div>`).join('')}
                </div>
              ` : `<div style="font-size:12px;color:var(--status-ok);">✓ No blame or defensive phrases detected in your draft.</div>`}

              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn-primary" id="mcfRunRewriteBtn" ${ui.rewriteBusy ? 'disabled' : ''}>
                  ${ui.rewriteBusy ? '⏳ Polishing Tone...' : '✨ Rewrite with Active AI Engine'}
                </button>
                <button type="button" class="btn-secondary" id="mcfRunLocalRewriteBtn" ${ui.rewriteBusy ? 'disabled' : ''}>🛡️ Instant Zero-Key Rewrite</button>
                <button type="button" class="mcf-mini-btn" id="mcfScrubDraftBtn">🔒 Scrub PII</button>
              </div>
            </div>

            <!-- AFTER -->
            <div style="display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong style="font-size:13px;">2. Polished Executive / Empathetic Output</strong>
                ${outQual ? `<span class="mcf-badge mcf-b-ok">Polished Score: ${outQual.score}/100 • ${escapeHtml(ui.rewriteMeta)}</span>` : '<span class="mcf-badge mcf-b-muted">Awaiting Rewrite</span>'}
              </div>
              <textarea id="mcfOutDraftArea" class="mcf-textarea" placeholder="Your polished customer reply or Chatter brief will appear here...">${escapeHtml(ui.rewrittenText)}</textarea>

              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;">
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  <button type="button" class="btn-primary" id="mcfCopyOutBtn" ${!ui.rewrittenText ? 'disabled' : ''}>📋 Copy Output</button>
                  <button type="button" class="btn-secondary" id="mcfSaveOutAsMacroBtn" ${!ui.rewrittenText || isReadOnly ? 'disabled' : ''}>💾 Save as Macro</button>
                </div>
                ${hasRealCase && !isReadOnly ? `
                  <button type="button" class="btn-secondary" id="mcfPostOutBtn" ${!ui.rewrittenText ? 'disabled' : ''}>
                    ${ui.toneMode === 'chatter' ? '🔒 Post to Chatter' : '📧 Post to Case #' + escapeHtml(previewCase.caseNumber)}
                  </button>
                ` : ''}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderBuilderTab(previewCase, isLead, isReadOnly) {
    const livePreview = resolveText(ui.bBody, previewCase);
    return `
      <div class="mcf-split">
        <section class="mcf-card">
          <div class="mcf-card-head">
            <span>🛠️ ${ui.editId ? 'Edit Quick Text Macro' : 'Forge New Salesforce Quick Text'}</span>
            ${ui.editId ? `<button type="button" class="mcf-mini-btn" id="mcfResetBuilderBtn">+ Start Blank</button>` : ''}
          </div>
          <div class="mcf-card-body">
            <!-- 1-Line AI Macro Generator -->
            <div style="padding:12px 14px;border-radius:12px;background:rgba(124,92,255,0.1);border:1px solid rgba(124,92,255,0.28);display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="mcfAiIdeaInp" class="mcf-input" style="flex:1;min-width:200px;" value="${escapeHtml(ui.bAiIdea)}" placeholder="AI Macro Co-Author: e.g. Politely ask enterprise client to rotate expired SAML cert..." />
              <button type="button" class="btn-primary" id="mcfAiDraftMacBtn" ${ui.bAiBusy || isReadOnly ? 'disabled' : ''}>
                ${ui.bAiBusy ? '⏳ Drafting...' : '✨ AI Generate Macro'}
              </button>
            </div>

            <div class="mcf-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Slash Shortcut *</label>
                <input type="text" id="mcfBSlash" class="mcf-input" value="${escapeHtml(ui.bSlash)}" placeholder="/certrotate" ${isReadOnly ? 'readonly' : ''} />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Macro Title *</label>
                <input type="text" id="mcfBTitle" class="mcf-input" value="${escapeHtml(ui.bTitle)}" placeholder="SAML Certificate Rotation Guide" ${isReadOnly ? 'readonly' : ''} />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Category</label>
                <select id="mcfBCat" class="mcf-select" ${isReadOnly ? 'disabled' : ''}>
                  ${CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${ui.bCategory === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Channel</label>
                <select id="mcfBChan" class="mcf-select" ${isReadOnly ? 'disabled' : ''}>
                  <option value="public" ${ui.bChannel === 'public' ? 'selected' : ''}>📧 Public Email-to-Case</option>
                  <option value="chatter" ${ui.bChannel === 'chatter' ? 'selected' : ''}>🔒 Internal Salesforce Chatter</option>
                </select>
              </div>
            </div>

            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">Tap to Insert Salesforce Merge Field:</label>
              <div class="mcf-chips">
                ${MERGE_FIELDS.map((mf) => `<button type="button" class="mcf-chip" data-insert-mf="${escapeHtml(mf)}">${escapeHtml(mf)}</button>`).join('')}
              </div>
            </div>

            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Template Body *</label>
              <textarea id="mcfBBody" class="mcf-textarea" placeholder="Hi {!Contact.FirstName},..." ${isReadOnly ? 'readonly' : ''}>${escapeHtml(ui.bBody)}</textarea>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
              ${isLead ? `
                <label class="checkbox-inline" style="font-size:12.5px;">
                  <input type="checkbox" id="mcfBApproved" ${ui.bApproved ? 'checked' : ''} />
                  <span>✓ Mark as Team Lead Approved (Official Playbook)</span>
                </label>
              ` : '<span style="font-size:12px;color:var(--text-muted);">Saved to shared specialist Quick Text vault</span>'}
              <button type="button" class="btn-primary" id="mcfSaveMacroBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Macro to Library</button>
            </div>
          </div>
        </section>

        <section class="mcf-card">
          <div class="mcf-card-head">
            <span>👁️ Real-Time Resolved Preview (Case #${escapeHtml(previewCase.caseNumber)})</span>
            <span class="mcf-badge mcf-b-ok">LIVE MERGE</span>
          </div>
          <div class="mcf-card-body">
            <div class="mcf-preview-box">${escapeHtml(livePreview || 'Start typing your macro template on the left to watch Salesforce merge fields resolve live...')}</div>
          </div>
        </section>
      </div>
    `;
  }

  function renderExportTab(isLead) {
    return `
      <section class="mcf-card">
        <div class="mcf-card-head">
          <span>📦 Export / Import Salesforce Quick Text Packs</span>
          <span class="mcf-badge mcf-b-info">${macros.length} Stored Macros</span>
        </div>
        <div class="mcf-card-body">
          <p style="margin:0;font-size:13px;color:var(--text-secondary);">
            Export your entire Quick Text catalog directly to a <strong>Salesforce Data Loader CSV</strong> (<code>Name,Message,Category,Channel</code>) or share a portable <strong>JSON Team Pack</strong> between Dayanidhi, Misba, and Bhavana.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn-primary" id="mcfExportSfCsvBtn">⬇ Export Salesforce Quick Text (.csv)</button>
            <button type="button" class="btn-secondary" id="mcfExportJsonBtn">⬇ Export Team Pack (.json)</button>
            <button type="button" class="btn-secondary" id="mcfImportJsonBtn">⬆ Import &amp; Merge Pack (.json)</button>
            <input type="file" id="mcfImportFileInp" accept=".json,application/json" hidden />
            ${isLead ? '<button type="button" class="mcf-mini-btn" id="mcfRestoreSeedBtn">↺ Restore Default 10 Macros</button>' : ''}
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, previewCase, boundCase, isLead, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Header & Context Binder
    q('mcfCaseBinderSel')?.addEventListener('change', (e) => {
      ui.selectedCaseId = e.target.value;
      if (ui.selectedCaseId) localStorage.setItem('ops360_active_case_id', ui.selectedCaseId);
      renderUI(ctx);
    });

    q('mcfGoRewriterBtn')?.addEventListener('click', () => { ui.tab = 'rewriter'; renderUI(ctx); });
    q('mcfNewMacroBtn')?.addEventListener('click', () => {
      ui.editId = '';
      ui.bSlash = '/';
      ui.bTitle = '';
      ui.bBody = `Hi {!Contact.FirstName},\n\nRegarding Case #{!Case.CaseNumber} for {!Account.Name}:\n\nBest regards,\n{!User.Name}`;
      ui.tab = 'builder';
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-mcf-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.mcfTab; renderUI(ctx); });
    });

    // Library Tab
    q('mcfSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#mcfSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('mcfCatSel')?.addEventListener('change', (e) => { ui.categoryFilter = e.target.value; renderUI(ctx); });
    q('mcfChanSel')?.addEventListener('change', (e) => { ui.channelFilter = e.target.value; renderUI(ctx); });
    q('mcfFavOnlyChk')?.addEventListener('change', (e) => { ui.onlyFavorites = e.target.checked; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-pick-mac]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.selectedMacroId = btn.dataset.pickMac; renderUI(ctx); });
    });

    const activeMac = macros.find((m) => m.id === ui.selectedMacroId) || macros[0];

    q('mcfToggleFavBtn')?.addEventListener('click', async () => {
      if (!activeMac) return;
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Toggle Favorite Quick Text'))) return;
      activeMac.favorite = !activeMac.favorite;
      await persistMacros();
      renderUI(ctx);
    });

    q('mcfEditMacBtn')?.addEventListener('click', () => {
      if (!activeMac || isReadOnly) return;
      ui.editId = activeMac.id;
      ui.bSlash = activeMac.slash;
      ui.bTitle = activeMac.title;
      ui.bCategory = activeMac.category;
      ui.bChannel = activeMac.channel;
      ui.bApproved = Boolean(activeMac.approved);
      ui.bBody = activeMac.body;
      ui.tab = 'builder';
      renderUI(ctx);
    });

    q('mcfDelMacBtn')?.addEventListener('click', async () => {
      if (!activeMac || !isLead) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Delete Quick Text Macro')) return;
      if (!confirm(`Delete macro "${activeMac.title}" (${activeMac.slash})?`)) return;
      macros = macros.filter((m) => m.id !== activeMac.id);
      ui.selectedMacroId = macros[0]?.id || '';
      await persistMacros();
      ctx.toast(`Deleted macro ${activeMac.slash}.`);
      renderUI(ctx);
    });

    q('mcfCopyResolvedBtn')?.addEventListener('click', async () => {
      if (!activeMac) return;
      const text = resolveText(activeMac.body, previewCase);
      navigator.clipboard?.writeText(text);
      if (!isReadOnly && (!window.OpsGuard || window.OpsGuard.can('ticket:edit'))) {
        activeMac.usageCount = (activeMac.usageCount || 0) + 1;
        await persistMacros();
      }
      ctx.toast(`Copied resolved ${activeMac.slash} for Case #${previewCase.caseNumber}.`);
      renderUI(ctx);
    });

    q('mcfSendToRewriterBtn')?.addEventListener('click', () => {
      if (!activeMac) return;
      ui.rawDraft = resolveText(activeMac.body, previewCase);
      ui.rewrittenText = '';
      ui.tab = 'rewriter';
      renderUI(ctx);
    });

    q('mcfPostDirectBtn')?.addEventListener('click', async () => {
      if (!activeMac || !boundCase || isReadOnly) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Post Macro to Case Feed')) return;
      const text = resolveText(activeMac.body, boundCase);
      await window.OpsTickets.addFeedEntry(boundCase.id, { type: activeMac.channel, body: text });
      activeMac.usageCount = (activeMac.usageCount || 0) + 1;
      await persistMacros();
      window.OpsGuard?.log('macro:posted', `Posted macro ${activeMac.slash} (${activeMac.channel}) onto Case #${boundCase.caseNumber}.`, 'info');
      ctx.toast(`Posted ${activeMac.slash} directly to Case #${boundCase.caseNumber}!`);
      renderUI(ctx);
    });

    // Rewriter Tab
    activeContainer.querySelectorAll('[data-rough-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = ROUGH_PRESETS[Number(btn.dataset.roughPreset)];
        if (!p) return;
        ui.rawDraft = p.text;
        ui.toneMode = p.mode;
        ui.rewrittenText = '';
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-pick-tone]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.toneMode = btn.dataset.pickTone; renderUI(ctx); });
    });

    q('mcfRawDraftArea')?.addEventListener('input', (e) => { ui.rawDraft = e.target.value; });
    q('mcfOutDraftArea')?.addEventListener('input', (e) => { ui.rewrittenText = e.target.value; });

    q('mcfScrubDraftBtn')?.addEventListener('click', () => {
      if (!window.OpsGuard) return;
      const res = window.OpsGuard.scrub(ui.rawDraft);
      ui.rawDraft = res.cleaned;
      ctx.toast(`Scrubbed ${res.totalRedactions} sensitive item(s).`);
      renderUI(ctx);
    });

    const executeRewrite = async (forceLocal) => {
      const raw = (q('mcfRawDraftArea')?.value || '').trim();
      if (!raw) { ctx.toast('Enter or paste a draft first.'); return; }
      ui.rawDraft = raw;
      const resolved = resolveText(raw, previewCase);
      const toneMeta = TONE_MODES.find((t) => t.id === ui.toneMode) || TONE_MODES[0];

      if (forceLocal || !window.OpsAI) {
        ui.rewrittenText = localToneRewrite(resolved, ui.toneMode, previewCase);
        ui.rewriteMeta = 'ZERO-KEY LOCAL • 1ms';
        ctx.toast(`Rewritten in "${toneMeta.label}" mode (Zero-Key Local).`);
        renderUI(ctx);
        return;
      }

      ui.rewriteBusy = true;
      renderUI(ctx);
      try {
        const cfg = window.OpsAI.getConfig();
        const hasLiveKey = cfg.mode !== 'local' && (cfg.activeProvider === 'ollama' || Boolean((cfg.keys?.[cfg.activeProvider] || '').trim()));
        if (!hasLiveKey) {
          ui.rewrittenText = localToneRewrite(resolved, ui.toneMode, previewCase);
          ui.rewriteMeta = 'ZERO-KEY LOCAL';
        } else {
          const res = await window.OpsAI.ask({
            task: 'tone_rewrite',
            prompt: `Rewrite the following Product Support draft for Salesforce Case #${previewCase.caseNumber} (${previewCase.accountName}, Contact: ${previewCase.contactName}, Priority: ${previewCase.priority}) in the exact style: "${toneMeta.label}" (${toneMeta.desc}). Return ONLY the ready-to-send message without extra preamble:\n\n${resolved}`
          });
          ui.rewrittenText = res.text;
          ui.rewriteMeta = `${res.engine.toUpperCase()} • ${res.latencyMs}ms`;
        }
      } finally {
        ui.rewriteBusy = false;
        renderUI(ctx);
      }
    };

    q('mcfRunRewriteBtn')?.addEventListener('click', () => executeRewrite(false));
    q('mcfRunLocalRewriteBtn')?.addEventListener('click', () => executeRewrite(true));

    q('mcfCopyOutBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(q('mcfOutDraftArea')?.value || ui.rewrittenText);
      ctx.toast('Copied polished response to clipboard.');
    });

    q('mcfSaveOutAsMacroBtn')?.addEventListener('click', () => {
      ui.editId = '';
      ui.bSlash = '/' + ui.toneMode;
      ui.bTitle = `Polished ${TONE_MODES.find((t) => t.id === ui.toneMode)?.label.replace(/^[^\w]+/, '') || 'Custom'} Template`;
      ui.bChannel = ui.toneMode === 'chatter' ? 'chatter' : 'public';
      ui.bBody = q('mcfOutDraftArea')?.value || ui.rewrittenText;
      ui.tab = 'builder';
      renderUI(ctx);
    });

    q('mcfPostOutBtn')?.addEventListener('click', async () => {
      if (!boundCase || isReadOnly) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Post Macro Response to Case')) return;
      const body = (q('mcfOutDraftArea')?.value || ui.rewrittenText || '').trim();
      if (!body) return;
      const type = ui.toneMode === 'chatter' ? 'chatter' : 'public';
      await window.OpsTickets.addFeedEntry(boundCase.id, { type, body });
      ctx.toast(`Posted polished ${type === 'public' ? 'Email-to-Case reply' : 'Chatter note'} to Case #${boundCase.caseNumber}!`);
    });

    // Builder Tab
    q('mcfResetBuilderBtn')?.addEventListener('click', () => {
      ui.editId = ''; ui.bSlash = '/'; ui.bTitle = ''; ui.bBody = ''; renderUI(ctx);
    });
    q('mcfBSlash')?.addEventListener('input', (e) => { ui.bSlash = e.target.value; });
    q('mcfBTitle')?.addEventListener('input', (e) => { ui.bTitle = e.target.value; });
    q('mcfBCat')?.addEventListener('change', (e) => { ui.bCategory = e.target.value; });
    q('mcfBChan')?.addEventListener('change', (e) => { ui.bChannel = e.target.value; });
    q('mcfBApproved')?.addEventListener('change', (e) => { ui.bApproved = e.target.checked; });
    q('mcfAiIdeaInp')?.addEventListener('input', (e) => { ui.bAiIdea = e.target.value; });

    q('mcfBBody')?.addEventListener('input', (e) => {
      ui.bBody = e.target.value;
      const prevEl = activeContainer.querySelector('.mcf-preview-box');
      if (prevEl) prevEl.textContent = resolveText(ui.bBody, previewCase);
    });

    activeContainer.querySelectorAll('[data-insert-mf]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const ta = q('mcfBBody');
        const token = chip.dataset.insertMf;
        if (!ta) return;
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? ta.value.length;
        ui.bBody = ta.value.slice(0, start) + token + ta.value.slice(end);
        ta.value = ui.bBody;
        ta.focus();
        ta.setSelectionRange(start + token.length, start + token.length);
        const prevEl = activeContainer.querySelector('.mcf-preview-box');
        if (prevEl) prevEl.textContent = resolveText(ui.bBody, previewCase);
      });
    });

    q('mcfAiDraftMacBtn')?.addEventListener('click', async () => {
      const idea = (q('mcfAiIdeaInp')?.value || '').trim();
      if (!idea) { ctx.toast('Enter a 1-line description of the macro you want to generate.'); return; }
      ui.bAiIdea = idea;
      ui.bAiBusy = true;
      renderUI(ctx);
      try {
        let generated = `Hi {!Contact.FirstName},\n\nThank you for reaching out regarding Case #{!Case.CaseNumber} for {!Account.Name}.\n\nRegarding "${idea}": we have prioritized this under {!Case.JiraKey} and will keep you updated within 30 minutes with clear next steps.\n\nBest regards,\n{!User.Name}\n{!User.Title}`;
        if (window.OpsAI) {
          const cfg = window.OpsAI.getConfig();
          const hasLive = cfg.mode !== 'local' && (cfg.activeProvider === 'ollama' || Boolean((cfg.keys?.[cfg.activeProvider] || '').trim()));
          if (hasLive) {
            const res = await window.OpsAI.ask({
              task: 'tone_rewrite',
              prompt: `Write a reusable Salesforce Service Cloud Quick Text macro for: "${idea}". Use Salesforce merge fields like {!Contact.FirstName}, {!Account.Name}, {!Case.CaseNumber}, {!Case.JiraKey}, and {!User.Name}. Return ONLY the template text.`
            });
            generated = res.text;
          }
        }
        ui.bBody = generated;
        if (!ui.bTitle) ui.bTitle = idea.slice(0, 48);
        if (!ui.bSlash || ui.bSlash === '/') ui.bSlash = '/' + idea.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 10);
        ctx.toast('Generated Quick Text macro template.');
      } finally {
        ui.bAiBusy = false;
        renderUI(ctx);
      }
    });

    q('mcfSaveMacroBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Save Quick Text Macro')) return;
      const slashRaw = (q('mcfBSlash')?.value || '').trim();
      const slash = slashRaw.startsWith('/') ? slashRaw : '/' + slashRaw;
      const title = (q('mcfBTitle')?.value || '').trim();
      const body = (q('mcfBBody')?.value || '').trim();
      if (!slashRaw || !title || !body) { ctx.toast('Slash shortcut, Title, and Template Body are required.'); return; }

      const now = new Date().toISOString();
      if (ui.editId) {
        macros = macros.map((m) => (m.id === ui.editId ? {
          ...m, slash, title, category: ui.bCategory, channel: ui.bChannel,
          approved: isLead ? ui.bApproved : m.approved, body, updatedAt: now
        } : m));
        ui.selectedMacroId = ui.editId;
      } else {
        const id = 'mac_' + Date.now().toString(36);
        macros.unshift({
          id, slash, title, category: ui.bCategory, channel: ui.bChannel,
          approved: isLead ? ui.bApproved : false, favorite: false, usageCount: 0, body, updatedAt: now
        });
        ui.selectedMacroId = id;
      }
      await persistMacros();
      window.OpsGuard?.log('macro:saved', `Saved Salesforce Quick Text macro '${title}' (${slash}).`, 'info');
      ctx.toast(`Saved macro ${slash} to Quick Text Library.`);
      ui.tab = 'library';
      renderUI(ctx);
    });

    // Export / Import Tab
    q('mcfExportSfCsvBtn')?.addEventListener('click', () => {
      const header = 'Name,Message,Category,Channel,SlashShortcut,Approved\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = macros.map((m) => [
        m.title, m.body, m.category, m.channel === 'public' ? 'Email' : 'Internal', m.slash, m.approved ? 'Yes' : 'No'
      ].map(esc).join(',')).join('\n');
      downloadFile(header + rows, `ops360-salesforce-quicktext-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${macros.length} Salesforce Quick Text macros (.csv).`);
    });

    q('mcfExportJsonBtn')?.addEventListener('click', () => {
      downloadFile(JSON.stringify({ schema: 'ops360-macros-v1', exportedAt: new Date().toISOString(), macros }, null, 2), `ops360-macros-pack-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast('Exported Team Macro Pack (.json).');
    });

    q('mcfImportJsonBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Import Quick Text Pack'))) return;
      q('mcfImportFileInp')?.click();
    });
    q('mcfImportFileInp')?.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Import Quick Text Pack'))) {
        e.target.value = '';
        return;
      }
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        const incoming = Array.isArray(parsed.macros) ? parsed.macros : (Array.isArray(parsed) ? parsed : []);
        if (!incoming.length) throw new Error('No macros array found in JSON.');
        let added = 0;
        incoming.forEach((m) => {
          if (!m.title || !m.body) return;
          if (!macros.some((x) => x.id === m.id)) {
            macros.push({ ...m, id: m.id || 'mac_' + Date.now().toString(36) + added });
            added++;
          }
        });
        await persistMacros();
        ctx.toast(`Imported ${added} new Quick Text macro(s).`);
        ui.tab = 'library';
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Import failed: ${err.message}`, 4000);
      }
    });

    q('mcfRestoreSeedBtn')?.addEventListener('click', async () => {
      if (!isLead) return;
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore Default Quick Text Macros')) return;
      if (!confirm('Restore the default 10 Salesforce & ITIL Quick Text macros?')) return;
      macros = buildSeedMacros();
      ui.selectedMacroId = macros[0].id;
      await persistMacros();
      ctx.toast('Restored default 10 macros.');
      ui.tab = 'library';
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL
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