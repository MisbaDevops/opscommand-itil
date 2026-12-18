/* ==========================================================================
   PART 14: OpsCommand 360 — CSAT Pulse & Detractor Recovery Hub
   File: js/itil-csat-hub.js
   Exposes: window.OpsCSAT (CSAT/DSAT store, analytics & recovery engine)
   Registers: OpsModules.register('itil-csat-hub', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-csat-pulse';
  const VAULT_NS = 'itil_csat_hub';

  const RECOVERY_STAGES = [
    'Open DSAT',
    'Outreach Sent',
    'Exec Call Scheduled',
    'Recovered / Flipped',
    'Closed - Unrecoverable'
  ];

  const ROOT_CAUSES = [
    'Product Bug / Outage',
    'SLA / Response Delay',
    'Communication / Tone',
    'L3 Escalation Wait',
    'Billing / Entitlement',
    'Documentation / Self-Help Gap',
    'External Vendor Outage'
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED SALESFORCE CSAT / DSAT RESPONSES
     ------------------------------------------------------------------------ */
  function buildSeedSurveys() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      {
        id: 'CSAT-901',
        caseId: 'SF-00491822',
        caseNumber: '00491822',
        accountName: 'Acme FinTech Corp',
        contactName: 'Priya Nair',
        entitlement: 'Enterprise 24/7',
        owner: 'Misba',
        rating: 1,
        ces: 6,
        comment: 'Our payment webhooks were down for over 40 minutes during peak settlement. Support acknowledged quickly, but we waited too long for a concrete ETA from engineering before our renewal call.',
        rootCause: 'Product Bug / Outage',
        recoveryStatus: 'Open DSAT',
        recoveryOwner: 'Dayanidhi',
        recoveryNotes: '',
        aiDraft: '',
        submittedAt: new Date(now - 1.2 * hr).toISOString(),
        updatedAt: new Date(now - 1.2 * hr).toISOString()
      },
      {
        id: 'CSAT-902',
        caseId: 'SF-00491825',
        caseNumber: '00491825',
        accountName: 'Kinetix Health Systems',
        contactName: 'Rohan Mehta',
        entitlement: 'Premier Plus',
        owner: 'Bhavana',
        rating: 2,
        ces: 5,
        comment: 'New clinical hires still cannot log in via Okta SCIM. Bhavana captured the SAML trace accurately, but the L3 Jira ticket has not had a status update in 90 minutes.',
        rootCause: 'L3 Escalation Wait',
        recoveryStatus: 'Outreach Sent',
        recoveryOwner: 'Dayanidhi',
        recoveryNotes: 'Escalated ENG-4398 directly with IAM engineering lead; promised interim NameID workaround.',
        aiDraft: '',
        submittedAt: new Date(now - 3.5 * hr).toISOString(),
        updatedAt: new Date(now - 2.1 * hr).toISOString()
      },
      {
        id: 'CSAT-903',
        caseId: 'SF-00491811',
        caseNumber: '00491811',
        accountName: 'Vertex Logistics Ltd',
        contactName: 'Sneha Iyer',
        entitlement: 'Premier Plus',
        owner: 'Misba',
        rating: 3,
        ces: 4,
        comment: 'Duplicate Stripe invoice was frustrating, though Misba clearly explained the proration check and assured us there would be zero service disruption.',
        rootCause: 'Billing / Entitlement',
        recoveryStatus: 'Recovered / Flipped',
        recoveryOwner: 'Misba',
        recoveryNotes: 'Credit memo approved via Part 12 Catalog; customer confirmed satisfaction on follow-up email.',
        aiDraft: '',
        submittedAt: new Date(now - 18 * hr).toISOString(),
        updatedAt: new Date(now - 8 * hr).toISOString()
      },
      {
        id: 'CSAT-904',
        caseId: 'SF-00491795',
        caseNumber: '00491795',
        accountName: 'Heritage Bancorp',
        contactName: 'Vikram Deshmukh',
        entitlement: 'Enterprise 24/7',
        owner: 'Dayanidhi',
        rating: 5,
        ces: 1,
        comment: 'Outstanding troubleshooting! Dayanidhi pinpointed the legacy Java 8 TLS intermediate CA mismatch on the very first call and stayed until our handshake passed.',
        rootCause: 'Documentation / Self-Help Gap',
        recoveryStatus: 'Not Needed',
        recoveryOwner: '',
        recoveryNotes: '',
        aiDraft: '',
        submittedAt: new Date(now - 6 * hr).toISOString(),
        updatedAt: new Date(now - 6 * hr).toISOString()
      },
      {
        id: 'CSAT-905',
        caseId: 'SF-00491814',
        caseNumber: '00491814',
        accountName: 'CloudScale Retail',
        contactName: 'Daniel Brooks',
        entitlement: 'Enterprise 24/7',
        owner: 'Bhavana',
        rating: 5,
        ces: 1,
        comment: 'Fastest IP allowlist & 500 RPM sandbox bump we have ever had. Clear verification checklist and zero back-and-forth.',
        rootCause: 'Product Bug / Outage',
        recoveryStatus: 'Not Needed',
        recoveryOwner: '',
        recoveryNotes: '',
        aiDraft: '',
        submittedAt: new Date(now - 11 * hr).toISOString(),
        updatedAt: new Date(now - 11 * hr).toISOString()
      },
      {
        id: 'CSAT-906',
        caseId: '',
        caseNumber: '00491780',
        accountName: 'FinEdge Labs',
        contactName: 'Ananya Rao',
        entitlement: 'Enterprise 24/7',
        owner: 'Misba',
        rating: 5,
        ces: 2,
        comment: 'Super helpful breakdown of our 429 retry backoff headers. Misba even shared a clean cURL example our devs plugged straight into CI.',
        rootCause: 'Documentation / Self-Help Gap',
        recoveryStatus: 'Not Needed',
        recoveryOwner: '',
        recoveryNotes: '',
        aiDraft: '',
        submittedAt: new Date(now - 26 * hr).toISOString(),
        updatedAt: new Date(now - 26 * hr).toISOString()
      },
      {
        id: 'CSAT-907',
        caseId: '',
        caseNumber: '00491764',
        accountName: 'Nordic Freight Group',
        contactName: 'Lars Lindholm',
        entitlement: 'Standard',
        owner: 'Bhavana',
        rating: 4,
        ces: 2,
        comment: 'Good workaround for the UTF-8 BOM CSV export issue. Hoping the permanent Excel export fix lands in the next release.',
        rootCause: 'Product Bug / Outage',
        recoveryStatus: 'Not Needed',
        recoveryOwner: '',
        recoveryNotes: '',
        aiDraft: '',
        submittedAt: new Date(now - 38 * hr).toISOString(),
        updatedAt: new Date(now - 38 * hr).toISOString()
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let surveys = [];

  const ui = {
    tab: 'recovery', // 'recovery' | 'ledger' | 'analytics' | 'forge'
    search: '',
    ownerFilter: 'all',
    bandFilter: 'all', // 'all' | 'dsat' | 'csat'
    selectedId: 'CSAT-901',
    showNewModal: false,
    aiBusy: false,
    aiBrief: null,
    draftBusyId: null,
    forgeCaseId: localStorage.getItem('ops360_active_case_id') || '',
    forgeFormat: 'html' // 'html' | 'markdown' | 'plain'
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (cst- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('cst-styles')) return;
    const style = document.createElement('style');
    style.id = 'cst-styles';
    style.textContent = `
      .cst-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .cst-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .cst-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .cst-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .cst-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .cst-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .cst-stat {
        padding: 17px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .cst-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .cst-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .cst-stat-val { font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 5px 0 3px; }
      .cst-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .cst-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .cst-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .cst-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .cst-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .cst-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .cst-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .cst-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .cst-dsat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(430px, 1fr)); gap: 16px; }
      .cst-dsat-card {
        padding: 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md), var(--glass-rim); display: flex; flex-direction: column; gap: 13px;
        border-left: 4px solid var(--status-crit); flex-shrink: 0;
      }
      .cst-dsat-card.st-warn { border-left-color: var(--status-warn); }
      .cst-dsat-card.st-ok { border-left-color: var(--status-ok); }

      .cst-quote {
        padding: 12px 14px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 13px; line-height: 1.58;
        font-style: italic; color: var(--text-primary);
      }

      .cst-split { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
      .cst-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

      .cst-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; }
      .cst-table th {
        text-align: left; padding: 12px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .cst-table td { padding: 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .cst-table tbody tr:hover td { background: var(--bg-hover); }

      .cst-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .cst-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .cst-bar-fill { height: 100%; border-radius: 999px; transition: width 400ms var(--ease-spring); }

      .cst-input, .cst-select, .cst-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .cst-textarea { min-height: 110px; resize: vertical; line-height: 1.55; }
      .cst-input:focus, .cst-select:focus, .cst-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .cst-code-box {
        padding: 14px 16px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.32); font-family: var(--font-mono);
        font-size: 12.5px; line-height: 1.6; white-space: pre-wrap; max-height: 320px; overflow-y: auto;
      }

      .cst-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .cst-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .cst-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .cst-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .cst-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .cst-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .cst-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .cst-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .cst-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .cst-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .cst-stars { letter-spacing: 1px; font-size: 13px; }
      .cst-modal-box {
        width: 100%; max-width: 620px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 900px) {
        .cst-wrap { gap: 14px; }
        .cst-header { padding: 16px; }
        .cst-header h2 { font-size: 17px; }
        .cst-toolbar { width: 100%; }
        .cst-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .cst-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .cst-stat { padding: 13px 14px; }
        .cst-stat-val { font-size: 20px; }
        .cst-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .cst-tabs::-webkit-scrollbar { display: none; }
        .cst-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .cst-dsat-grid, .cst-split, .cst-form-grid { grid-template-columns: 1fr; }
        .cst-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE, ANALYTICS MATH & GLOBAL API: window.OpsCSAT
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('csat_surveys_v1');
        if (Array.isArray(saved) && saved.length) {
          surveys = saved;
          return;
        }
      } catch {}
    }
    surveys = buildSeedSurveys();
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('csat_surveys_v1', surveys, { pinned: true });
    }
    window.OpsBus?.emit('csat:updated', computeMetrics());
  }

  function computeMetrics() {
    const total = surveys.length;
    const satisfied = surveys.filter((s) => s.rating >= 4).length;
    const detractors = surveys.filter((s) => s.rating <= 3);
    const activeDsat = detractors.filter((s) => s.recoveryStatus === 'Open DSAT' || s.recoveryStatus === 'Outreach Sent' || s.recoveryStatus === 'Exec Call Scheduled').length;
    const recovered = detractors.filter((s) => s.recoveryStatus === 'Recovered / Flipped').length;
    const csatPct = total ? Math.round((satisfied / total) * 100) : 100;
    const avgRating = total ? (surveys.reduce((a, b) => a + b.rating, 0) / total).toFixed(2) : '5.00';
    const avgCes = total ? (surveys.reduce((a, b) => a + Number(b.ces || 2), 0) / total).toFixed(1) : '1.0';
    const recoveryPct = detractors.length ? Math.round((recovered / detractors.length) * 100) : 100;

    // Breakdown by Specialist
    const team = getTeamNames();
    const byAgent = team.map((name) => {
      const list = surveys.filter((s) => s.owner.toLowerCase() === name.toLowerCase());
      const good = list.filter((s) => s.rating >= 4).length;
      const pct = list.length ? Math.round((good / list.length) * 100) : 100;
      const avg = list.length ? (list.reduce((a, b) => a + b.rating, 0) / list.length).toFixed(1) : '—';
      const openD = list.filter((s) => s.rating <= 3 && s.recoveryStatus !== 'Recovered / Flipped' && s.recoveryStatus !== 'Closed - Unrecoverable').length;
      return { name, count: list.length, good, pct, avg, openDsat: openD };
    });

    // DSAT Root-Cause Frequency
    const driverMap = {};
    detractors.forEach((s) => {
      const k = s.rootCause || 'Unclassified';
      driverMap[k] = (driverMap[k] || 0) + 1;
    });
    const drivers = Object.entries(driverMap)
      .map(([cause, count]) => ({ cause, count, pct: Math.round((count / Math.max(1, detractors.length)) * 100) }))
      .sort((a, b) => b.count - a.count);

    return { total, satisfied, detractorsCount: detractors.length, activeDsat, recovered, csatPct, avgRating, avgCes, recoveryPct, byAgent, drivers };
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

  function renderStars(n) {
    const filled = '★'.repeat(Math.max(0, Math.min(5, n)));
    const empty = '☆'.repeat(Math.max(0, 5 - n));
    const col = n >= 4 ? 'var(--status-ok)' : n === 3 ? 'var(--status-warn)' : 'var(--status-crit)';
    return `<span class="cst-stars" style="color:${col};">${filled}${empty}</span>`;
  }

  function localRecoveryApology(s, actorName) {
    const first = (s.contactName || 'there').split(/\s+/)[0];
    return [
      `Hi ${first},`,
      ``,
      `Thank you for sharing your candid feedback on Case #${s.caseNumber}. I am personally reaching out because your experience—especially regarding ${s.rootCause.toLowerCase()}—fell short of the standard ${s.accountName} deserves from our team.`,
      ``,
      `Here is what we are doing immediately to make this right:`,
      `1. **Executive & Engineering Alignment:** I have flagged Case #${s.caseNumber} with our Support Leadership and Engineering bridge so you receive direct, proactive checkpoints rather than waiting on updates.`,
      `2. **Permanent Fix & Safeguards:** We are tracking the underlying cause (${s.rootCause}) as a high-priority follow-up and validating preventative monitoring for ${s.accountName}.`,
      `3. **Direct Line:** If you have 10 minutes today or tomorrow, I would welcome a brief call to walk through our remediation plan and ensure your team feels fully supported.`,
      ``,
      `Thank you again for your candor and partnership.`,
      ``,
      `Warm regards,`,
      `${actorName}`
    ].join('\n');
  }

  function buildSurveySnippet(caseObj, fmt) {
    const c = caseObj || { caseNumber: '00491822', accountName: 'Acme FinTech Corp', contactName: 'Priya Nair', owner: 'Misba' };
    const first = (c.contactName || 'Customer').split(/\s+/)[0];
    const baseUrl = `https://opscommand.internal/csat?case=${encodeURIComponent(c.caseNumber)}&owner=${encodeURIComponent(c.owner)}`;

    if (fmt === 'html') {
      return `<div style="font-family:Segoe UI,Arial,sans-serif;padding:14px 16px;border:1px solid #cbd5e1;border-radius:12px;max-width:480px;">
  <p style="margin:0 0 8px;font-weight:700;color:#0f172a;">Hi ${escapeHtml(first)} — How did ${escapeHtml(c.owner)} do on Case #${escapeHtml(c.caseNumber)}?</p>
  <p style="margin:0 0 12px;font-size:13px;color:#475569;">One click sends instant feedback to our Product Support Team Lead:</p>
  <a href="${baseUrl}&score=5" style="display:inline-block;padding:8px 14px;border-radius:8px;background:#059669;color:#fff;text-decoration:none;font-weight:700;margin-right:6px;">🤩 5 - Great</a>
  <a href="${baseUrl}&score=3" style="display:inline-block;padding:8px 14px;border-radius:8px;background:#d97706;color:#fff;text-decoration:none;font-weight:700;margin-right:6px;">😐 3 - Okay</a>
  <a href="${baseUrl}&score=1" style="display:inline-block;padding:8px 14px;border-radius:8px;background:#e11d48;color:#fff;text-decoration:none;font-weight:700;">😞 1 - Needs Help</a>
</div>`;
    }

    if (fmt === 'markdown') {
      return `---\n**How did ${c.owner} do on Salesforce Case #${c.caseNumber} (${c.accountName})?**\n\n- [🤩 Great (5/5)](${baseUrl}&score=5)\n- [😐 Okay (3/5)](${baseUrl}&score=3)\n- [😞 Needs Immediate Follow-Up (1/5)](${baseUrl}&score=1)`;
    }

    return `How did ${c.owner} do on Case #${c.caseNumber} for ${c.accountName}?\nClick once to rate your experience:\n- Great (5/5): ${baseUrl}&score=5\n- Okay (3/5): ${baseUrl}&score=3\n- Needs Follow-Up (1/5): ${baseUrl}&score=1`;
  }

  const OpsCSAT = {
    async ready() { await hydrate(); return surveys.slice(); },
    list: () => surveys.slice(),
    getMetrics: computeMetrics,
    getActiveDetractors: () => surveys.filter((s) => s.rating <= 3 && s.recoveryStatus !== 'Recovered / Flipped' && s.recoveryStatus !== 'Closed - Unrecoverable')
  };
  window.OpsCSAT = OpsCSAT;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureTicketsEngine()]);
    if (window.OpsTickets) await window.OpsTickets.ready();

    const m = computeMetrics();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';
    const team = getTeamNames();
    const allCases = window.OpsTickets?.list?.() || [];

    activeContainer.innerHTML = `
      <div class="cst-wrap">
        <!-- HEADER -->
        <section class="cst-header">
          <div>
            <h2>
              💬 CSAT Pulse &amp; Detractor Recovery Hub
              <span class="cst-badge ${m.activeDsat ? 'cst-b-crit' : 'cst-b-ok'}">
                ${m.activeDsat ? `🚨 ${m.activeDsat} ACTIVE DSAT RESCUE(S)` : '✓ ZERO UNRECOVERED DSAT'}
              </span>
            </h2>
            <p>Track Salesforce CSAT &amp; Customer Effort Score (CES), rescue unhappy renewal accounts with AI recovery playbooks, and coach by root-cause driver.</p>
          </div>
          <div class="cst-toolbar">
            <button type="button" class="btn-secondary" id="cstExportCsvBtn">⬇ Export CSAT .csv</button>
            <button type="button" class="btn-secondary" id="cstAiVocBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing VoC...' : '🤖 AI VoC &amp; Coaching Brief'}
            </button>
            <button type="button" class="btn-primary" id="cstLogNewBtn" ${isReadOnly ? 'disabled' : ''}>+ Log CSAT Survey</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="cst-stats">
          <div class="cst-stat">
            <div class="cst-stat-lbl">Team CSAT Score</div>
            <div class="cst-stat-val" style="color:${m.csatPct >= 85 ? 'var(--status-ok)' : m.csatPct >= 70 ? 'var(--status-warn)' : 'var(--status-crit)'};">${m.csatPct}%</div>
            <div class="cst-stat-sub">${m.satisfied}/${m.total} positive (4★–5★) • Avg ${m.avgRating}★</div>
          </div>
          <div class="cst-stat">
            <div class="cst-stat-lbl">Active DSAT Rescues</div>
            <div class="cst-stat-val" style="color:${m.activeDsat ? 'var(--status-crit)' : 'var(--status-ok)'};">${m.activeDsat}</div>
            <div class="cst-stat-sub">Detractors requiring outreach</div>
          </div>
          <div class="cst-stat">
            <div class="cst-stat-lbl">DSAT Recovery Win Rate</div>
            <div class="cst-stat-val" style="color:var(--accent-secondary);">${m.recoveryPct}%</div>
            <div class="cst-stat-sub">${m.recovered}/${m.detractorsCount} detractor(s) flipped/saved</div>
          </div>
          <div class="cst-stat">
            <div class="cst-stat-lbl">Avg Customer Effort (CES)</div>
            <div class="cst-stat-val">${m.avgCes} / 7</div>
            <div class="cst-stat-sub">Lower is smoother (Target ≤ 2.5)</div>
          </div>
        </section>

        <!-- AI VOC & COACHING BRIEF PANEL -->
        ${ui.aiBrief ? `
          <section class="cst-card">
            <div class="cst-card-head">
              <span>🤖 AI Voice-of-Customer (VoC) &amp; Team Lead Coaching Brief <span class="cst-badge cst-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="cst-mini-btn" id="cstCopyAiBriefBtn">📋 Copy</button>
                <button type="button" class="cst-mini-btn" id="cstCloseAiBriefBtn">✕ Hide</button>
              </div>
            </div>
            <div class="cst-card-body">
              <div class="cst-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="cst-tabs">
          <button type="button" class="cst-tab ${ui.tab === 'recovery' ? 'active' : ''}" data-cst-tab="recovery">🚨 Detractor Recovery (${m.detractorsCount})</button>
          <button type="button" class="cst-tab ${ui.tab === 'ledger' ? 'active' : ''}" data-cst-tab="ledger">💬 All Surveys (${m.total})</button>
          <button type="button" class="cst-tab ${ui.tab === 'analytics' ? 'active' : ''}" data-cst-tab="analytics">📊 Agent &amp; VoC Analytics</button>
          <button type="button" class="cst-tab ${ui.tab === 'forge' ? 'active' : ''}" data-cst-tab="forge">📨 Salesforce Survey Forge</button>
        </div>

        ${ui.tab === 'recovery' ? renderRecoveryTab(team, isReadOnly, isLead) : ''}
        ${ui.tab === 'ledger' ? renderLedgerTab(team, isLead) : ''}
        ${ui.tab === 'analytics' ? renderAnalyticsTab(m) : ''}
        ${ui.tab === 'forge' ? renderForgeTab(allCases) : ''}
      </div>

      ${ui.showNewModal ? renderNewSurveyModal(allCases, team) : ''}
    `;

    wireEvents(ctx, m, allCases, team, user, isLead, isReadOnly);
  }

  function renderRecoveryTab(team, isReadOnly, isLead) {
    const detractors = surveys
      .filter((s) => s.rating <= 3)
      .sort((a, b) => a.rating - b.rating);

    if (!detractors.length) {
      return `
        <div class="cst-card"><div class="cst-card-body" style="text-align:center;padding:36px;">
          <div style="font-size:30px;margin-bottom:6px;">🎉</div>
          <strong>Zero Detractor Surveys</strong>
          <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">All recorded Salesforce CSAT responses are 4★–5★ right now.</p>
        </div></div>
      `;
    }

    return `
      <div class="cst-dsat-grid">
        ${detractors.map((s) => {
          const stCls = s.recoveryStatus === 'Recovered / Flipped' ? 'st-ok' : s.recoveryStatus === 'Outreach Sent' || s.recoveryStatus === 'Exec Call Scheduled' ? 'st-warn' : '';
          const badgeCls = s.recoveryStatus === 'Recovered / Flipped' ? 'cst-b-ok' : s.recoveryStatus === 'Open DSAT' ? 'cst-b-crit' : 'cst-b-warn';
          return `
            <article class="cst-dsat-card ${stCls}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                    <strong>${escapeHtml(s.id)}</strong>
                    ${renderStars(s.rating)}
                    <span class="cst-badge ${badgeCls}">${escapeHtml(s.recoveryStatus)}</span>
                    <span class="cst-badge cst-b-muted">CES ${s.ces}/7</span>
                  </div>
                  <h3 style="margin:0;font-size:15.5px;">🏢 ${escapeHtml(s.accountName)} — Case #${escapeHtml(s.caseNumber)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
                    Contact: ${escapeHtml(s.contactName)} (${escapeHtml(s.entitlement)}) &bull; Case Owner: <strong>${escapeHtml(s.owner)}</strong>
                  </div>
                </div>
                ${s.caseId ? `<button type="button" class="cst-mini-btn" data-open-case="${escapeHtml(s.caseId)}">🔎 Open Case</button>` : ''}
              </div>

              <div class="cst-quote">"${escapeHtml(s.comment)}"</div>

              <div class="cst-form-grid">
                <div>
                  <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Recovery Stage</label>
                  <select class="cst-select" data-dsat-stage="${escapeHtml(s.id)}" ${isReadOnly ? 'disabled' : ''}>
                    ${RECOVERY_STAGES.map((st) => `<option value="${escapeHtml(st)}" ${s.recoveryStatus === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Root-Cause Driver</label>
                  <select class="cst-select" data-dsat-cause="${escapeHtml(s.id)}" ${isReadOnly ? 'disabled' : ''}>
                    ${ROOT_CAUSES.map((rc) => `<option value="${escapeHtml(rc)}" ${s.rootCause === rc ? 'selected' : ''}>${escapeHtml(rc)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div style="display:flex;gap:8px;align-items:center;">
                <input type="text" class="cst-input" data-dsat-note="${escapeHtml(s.id)}" value="${escapeHtml(s.recoveryNotes || '')}" placeholder="Recovery action note / exec call summary..." ${isReadOnly ? 'readonly' : ''} />
                <button type="button" class="cst-mini-btn" data-save-dsat="${escapeHtml(s.id)}" ${isReadOnly ? 'disabled' : ''}>💾 Save</button>
              </div>

              ${s.aiDraft ? `
                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:12px;">
                    <strong>✨ Drafted Recovery Apology</strong>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="cst-mini-btn" style="padding:4px 8px;font-size:11px;" data-copy-draft="${escapeHtml(s.id)}">📋 Copy</button>
                      ${s.caseId && !isReadOnly ? `<button type="button" class="cst-mini-btn" style="padding:4px 8px;font-size:11px;border-color:var(--accent-secondary);" data-post-draft="${escapeHtml(s.id)}">📧 Post to Case</button>` : ''}
                    </div>
                  </div>
                  <div class="cst-code-box" style="max-height:190px;">${escapeHtml(s.aiDraft)}</div>
                </div>
              ` : ''}

              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;padding-top:6px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="btn-primary" style="padding:7px 13px;font-size:12px;" data-ai-apology="${escapeHtml(s.id)}" ${ui.draftBusyId === s.id ? 'disabled' : ''}>
                  ${ui.draftBusyId === s.id ? '⏳ Drafting...' : '🤖 AI Draft Recovery Apology'}
                </button>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${!isReadOnly ? `<button type="button" class="btn-secondary" style="padding:7px 11px;font-size:12px;" data-spawn-followup="${escapeHtml(s.id)}">🎫 Spawn Follow-Up Case</button>` : ''}
                  ${isLead && s.recoveryStatus !== 'Recovered / Flipped' ? `<button type="button" class="cst-mini-btn" data-mark-recovered="${escapeHtml(s.id)}">✅ Mark Recovered</button>` : ''}
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderLedgerTab(team, isLead) {
    const q = ui.search.trim().toLowerCase();
    const list = surveys.filter((s) => {
      if (ui.ownerFilter !== 'all' && s.owner !== ui.ownerFilter) return false;
      if (ui.bandFilter === 'dsat' && s.rating > 3) return false;
      if (ui.bandFilter === 'csat' && s.rating < 4) return false;
      if (!q) return true;
      return s.accountName.toLowerCase().includes(q) || s.caseNumber.includes(q) || s.comment.toLowerCase().includes(q) || s.contactName.toLowerCase().includes(q) || s.rootCause.toLowerCase().includes(q);
    });

    return `
      <section class="cst-card">
        <div class="cst-card-head">
          <span>💬 Complete Salesforce CSAT &amp; CES Survey Ledger (${list.length})</span>
          <button type="button" class="cst-mini-btn" id="cstResetDemoBtn">↺ Reset Demo Surveys</button>
        </div>
        <div class="cst-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <input type="search" id="cstSearchInp" class="cst-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.search)}" placeholder="Search Account, Case #, Contact, or customer comment..." />
            <select id="cstOwnerSel" class="cst-select" style="width:auto;">
              <option value="all">All Team Members</option>
              ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.ownerFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
            </select>
            <select id="cstBandSel" class="cst-select" style="width:auto;">
              <option value="all" ${ui.bandFilter === 'all' ? 'selected' : ''}>All Ratings (1★–5★)</option>
              <option value="dsat" ${ui.bandFilter === 'dsat' ? 'selected' : ''}>🚨 DSAT Only (1★–3★)</option>
              <option value="csat" ${ui.bandFilter === 'csat' ? 'selected' : ''}>✅ Positive CSAT (4★–5★)</option>
            </select>
          </div>

          <div style="overflow-x:auto;">
            <table class="cst-table">
              <thead>
                <tr><th>Rating</th><th>Case &amp; Account</th><th>Customer Verbatim</th><th>Owner</th><th>Root Cause &amp; Status</th><th style="text-align:right;">Action</th></tr>
              </thead>
              <tbody>
                ${list.map((s) => `
                  <tr>
                    <td style="white-space:nowrap;">
                      ${renderStars(s.rating)}<br/>
                      <span class="cst-badge ${s.rating >= 4 ? 'cst-b-ok' : s.rating === 3 ? 'cst-b-warn' : 'cst-b-crit'}">${s.rating}/5 • CES ${s.ces}</span>
                    </td>
                    <td style="white-space:nowrap;">
                      <strong>#${escapeHtml(s.caseNumber)}</strong><br/>
                      <span style="font-size:12px;color:var(--text-secondary);">🏢 ${escapeHtml(s.accountName)}</span><br/>
                      <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(s.contactName)}</span>
                    </td>
                    <td style="max-width:340px;font-size:12.5px;line-height:1.5;color:var(--text-primary);">${escapeHtml(s.comment)}</td>
                    <td><strong>${escapeHtml(s.owner)}</strong></td>
                    <td style="white-space:nowrap;">
                      <span class="cst-badge cst-b-muted">${escapeHtml(s.rootCause)}</span><br/>
                      <span style="font-size:11px;color:var(--text-muted);display:inline-block;margin-top:4px;">${escapeHtml(s.recoveryStatus)}</span>
                    </td>
                    <td style="text-align:right;white-space:nowrap;">
                      ${s.caseId ? `<button type="button" class="cst-mini-btn" data-open-case="${escapeHtml(s.caseId)}">🔎</button>` : ''}
                      ${isLead ? `<button type="button" class="cst-mini-btn" data-del-survey="${escapeHtml(s.id)}" title="Delete survey">🗑️</button>` : ''}
                    </td>
                  </tr>
                `).join('') || `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--text-muted);">No surveys match the active filters.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderAnalyticsTab(m) {
    return `
      <div class="cst-split">
        <!-- SPECIALIST CSAT SCOREBOARD -->
        <section class="cst-card">
          <div class="cst-card-head">
            <span>👥 Specialist CSAT &amp; Recovery Pulse</span>
            <span class="cst-badge cst-b-info">Target ≥ 90%</span>
          </div>
          <div class="cst-card-body">
            ${m.byAgent.map((a) => {
              const col = a.pct >= 85 ? 'var(--status-ok)' : a.pct >= 65 ? 'var(--status-warn)' : 'var(--status-crit)';
              return `
                <div class="cst-bar-row">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong>👤 ${escapeHtml(a.name)}</strong>
                    <div style="display:flex;gap:6px;align-items:center;">
                      <span class="cst-badge cst-b-muted">${a.count} survey(s) • Avg ${a.avg}★</span>
                      ${a.openDsat ? `<span class="cst-badge cst-b-crit">${a.openDsat} Open DSAT</span>` : '<span class="cst-badge cst-b-ok">Clean</span>'}
                      <strong style="font-family:var(--font-mono);color:${col};">${a.pct}%</strong>
                    </div>
                  </div>
                  <div class="cst-bar-track"><div class="cst-bar-fill" style="width:${a.pct}%;background:${col};"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- DSAT ROOT-CAUSE DRIVERS -->
        <section class="cst-card">
          <div class="cst-card-head">
            <span>🧭 DSAT Root-Cause Drivers (VoC Breakdown)</span>
            <span class="cst-badge cst-b-warn">${m.detractorsCount} Detractor(s)</span>
          </div>
          <div class="cst-card-body">
            ${m.drivers.length ? m.drivers.map((d) => `
              <div class="cst-bar-row">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>${escapeHtml(d.cause)}</strong>
                  <span style="font-family:var(--font-mono);font-size:12px;color:var(--status-warn);">${d.count} case(s) (${d.pct}%)</span>
                </div>
                <div class="cst-bar-track"><div class="cst-bar-fill" style="width:${d.pct}%;background:var(--status-warn);"></div></div>
              </div>
            `).join('') : `<div style="text-align:center;padding:24px;color:var(--status-ok);">No negative drivers recorded!</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderForgeTab(allCases) {
    const bound = (ui.forgeCaseId && window.OpsTickets?.getById?.(ui.forgeCaseId)) || allCases[0] || null;
    const snippet = buildSurveySnippet(bound, ui.forgeFormat);

    return `
      <section class="cst-card">
        <div class="cst-card-head">
          <span>📨 Salesforce Email-to-Case 1-Click CSAT Footer Generator</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="cst-mini-btn" data-forge-fmt="html" style="${ui.forgeFormat === 'html' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">HTML Card</button>
            <button type="button" class="cst-mini-btn" data-forge-fmt="markdown" style="${ui.forgeFormat === 'markdown' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">Markdown</button>
            <button type="button" class="cst-mini-btn" data-forge-fmt="plain" style="${ui.forgeFormat === 'plain' ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">Plain Text</button>
          </div>
        </div>
        <div class="cst-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <strong style="font-size:13px;">Bind to Salesforce Case:</strong>
            <select id="cstForgeCaseSel" class="cst-select" style="width:auto;min-width:270px;">
              ${allCases.length ? allCases.map((c) => `
                <option value="${escapeHtml(c.id)}" ${bound && c.id === bound.id ? 'selected' : ''}>
                  #${escapeHtml(c.caseNumber)} — ${escapeHtml(c.accountName)} (${escapeHtml(c.owner)})
                </option>
              `).join('') : '<option value="">Demo Case #00491822 — Acme FinTech Corp</option>'}
            </select>
            <button type="button" class="btn-primary" id="cstCopySnippetBtn">📋 Copy Survey Snippet</button>
          </div>

          <div class="cst-code-box">${escapeHtml(snippet)}</div>
        </div>
      </section>
    `;
  }

  function renderNewSurveyModal(allCases, team) {
    return `
      <div class="modal-backdrop" id="cstModalBackdrop">
        <div class="cst-modal-box">
          <div class="cst-card-head">
            <span>+ Log Customer CSAT / DSAT Survey Response</span>
            <button type="button" class="icon-btn" id="cstCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Link Existing Salesforce Case (Optional)</label>
              <select id="cstNewCaseSel" class="cst-select">
                <option value="">— Manual / Unlinked Case —</option>
                ${allCases.map((c) => `<option value="${escapeHtml(c.id)}">#${escapeHtml(c.caseNumber)} — ${escapeHtml(c.accountName)} (${escapeHtml(c.owner)})</option>`).join('')}
              </select>
            </div>
            <div class="cst-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Account Name *</label>
                <input type="text" id="cstNewAcc" class="cst-input" placeholder="e.g. Acme FinTech Corp" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Customer Contact</label>
                <input type="text" id="cstNewContact" class="cst-input" placeholder="e.g. Priya Nair" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">CSAT Rating (1★–5★)</label>
                <select id="cstNewRating" class="cst-select">
                  <option value="5">★★★★★ (5 — Delighted)</option>
                  <option value="4">★★★★☆ (4 — Satisfied)</option>
                  <option value="3">★★★☆☆ (3 — Neutral / Passive)</option>
                  <option value="2" selected>★★☆☆☆ (2 — Dissatisfied / DSAT)</option>
                  <option value="1">★☆☆☆☆ (1 — Severe DSAT)</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Customer Effort Score (1 Easy – 7 Hard)</label>
                <input type="number" id="cstNewCes" class="cst-input" min="1" max="7" value="5" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Case Owner</label>
                <select id="cstNewOwner" class="cst-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Root-Cause Driver</label>
                <select id="cstNewCause" class="cst-select">
                  ${ROOT_CAUSES.map((rc) => `<option value="${escapeHtml(rc)}">${escapeHtml(rc)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Customer Verbatim Feedback *</label>
              <textarea id="cstNewComment" class="cst-textarea" placeholder="Paste customer survey comment..."></textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="cstCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="cstSaveNewBtn">Save Survey</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, m, allCases, team, user, isLead, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Tabs & Header
    activeContainer.querySelectorAll('[data-cst-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.cstTab; renderUI(ctx); });
    });

    q('cstLogNewBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Log CSAT Survey'))) return;
      ui.showNewModal = true;
      renderUI(ctx);
    });

    q('cstExportCsvBtn')?.addEventListener('click', () => {
      const header = 'Survey ID,Case Number,Account,Contact,Rating,CES,Owner,Root Cause,Recovery Status,Comment,Submitted At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = surveys.map((s) => [
        s.id, s.caseNumber, s.accountName, s.contactName, s.rating, s.ces,
        s.owner, s.rootCause, s.recoveryStatus, s.comment, s.submittedAt
      ].map(esc).join(',')).join('\n');
      downloadFile(header + rows, `ops360-csat-pulse-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${surveys.length} CSAT survey(s) to CSV.`);
    });

    q('cstAiVocBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const snapshot = surveys.map((s) => `[${s.rating}★|CES:${s.ces}|${s.owner}|${s.rootCause}|${s.recoveryStatus}] ${s.accountName}: "${s.comment}"`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a VP of Customer Support advising Team Lead Dayanidhi. Analyze this live Salesforce CSAT/DSAT dataset (Overall CSAT: ${m.csatPct}%, Avg CES: ${m.avgCes}/7). Provide: (1) Top 2 Systemic VoC Pain Points to take to Product/Engineering, (2) Immediate Renewal-Save Priorities, and (3) Constructive Coaching Highlights for Misba & Bhavana:\n\n${snapshot}`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('cstCopyAiBriefBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI VoC & Coaching Brief.');
    });
    q('cstCloseAiBriefBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Open Linked Case in Part 08
    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // Recovery War Room Events
    activeContainer.querySelectorAll('[data-save-dsat]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveDsat;
        const s = surveys.find((x) => x.id === id);
        if (!s || isReadOnly) return;
        const stEl = activeContainer.querySelector(`[data-dsat-stage="${id}"]`);
        const rcEl = activeContainer.querySelector(`[data-dsat-cause="${id}"]`);
        const ntEl = activeContainer.querySelector(`[data-dsat-note="${id}"]`);
        if (stEl) s.recoveryStatus = stEl.value;
        if (rcEl) s.rootCause = rcEl.value;
        if (ntEl) s.recoveryNotes = ntEl.value.trim();
        s.updatedAt = new Date().toISOString();
        await persist();
        window.OpsGuard?.log('csat:recovery_updated', `Updated DSAT ${s.id} (${s.accountName}) → ${s.recoveryStatus}.`, 'info');
        ctx.toast(`Saved recovery plan for ${s.id} (${s.accountName}).`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-mark-recovered]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Mark DSAT Survey Recovered'))) return;
        const s = surveys.find((x) => x.id === btn.dataset.markRecovered);
        if (!s) return;
        s.recoveryStatus = 'Recovered / Flipped';
        s.updatedAt = new Date().toISOString();
        await persist();
        window.OpsGuard?.log('csat:dsat_recovered', `Marked DSAT ${s.id} (${s.accountName}) as Recovered / Flipped.`, 'info');
        ctx.toast(`🎉 Marked ${s.accountName} (${s.id}) as Recovered!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-ai-apology]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Draft AI Apology Response'))) return;
        const s = surveys.find((x) => x.id === btn.dataset.aiApology);
        if (!s) return;
        ui.draftBusyId = s.id;
        renderUI(ctx);
        try {
          let text = localRecoveryApology(s, user.name);
          if (window.OpsAI) {
            const cfg = window.OpsAI.getConfig();
            const hasLive = cfg.mode !== 'local' && (cfg.activeProvider === 'ollama' || Boolean((cfg.keys?.[cfg.activeProvider] || '').trim()));
            if (hasLive) {
              const res = await window.OpsAI.ask({
                task: 'tone_rewrite',
                prompt: `Write an empathetic, executive-grade DSAT recovery email from ${user.name} to ${s.contactName} at ${s.accountName} (${s.entitlement}) after receiving a ${s.rating}/5 survey on Case #${s.caseNumber}. Root cause: ${s.rootCause}. Customer comment: "${s.comment}". Take full ownership, avoid excuses, and offer a brief remediation call.`
              });
              text = res.text;
            }
          }
          s.aiDraft = text;
          await persist();
          ctx.toast(`Drafted recovery apology for ${s.accountName}.`);
        } finally {
          ui.draftBusyId = null;
          renderUI(ctx);
        }
      });
    });

    activeContainer.querySelectorAll('[data-copy-draft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = surveys.find((x) => x.id === btn.dataset.copyDraft);
        if (!s?.aiDraft) return;
        navigator.clipboard?.writeText(s.aiDraft);
        ctx.toast('Copied recovery apology to clipboard.');
      });
    });

    activeContainer.querySelectorAll('[data-post-draft]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Post Recovery Note to Case'))) return;
        const s = surveys.find((x) => x.id === btn.dataset.postDraft);
        if (!s?.aiDraft || !s.caseId || !window.OpsTickets) return;
        await window.OpsTickets.addFeedEntry(s.caseId, { type: 'public', body: s.aiDraft });
        s.recoveryStatus = 'Outreach Sent';
        s.updatedAt = new Date().toISOString();
        await persist();
        window.OpsGuard?.log('csat:apology_posted', `Posted DSAT recovery email to Salesforce Case #${s.caseNumber}.`, 'info');
        ctx.toast(`Posted recovery outreach to Case #${s.caseNumber} & set stage to Outreach Sent!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-spawn-followup]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn DSAT Recovery Case'))) return;
        const s = surveys.find((x) => x.id === btn.dataset.spawnFollowup);
        if (!s || !window.OpsTickets) return;
        const created = await window.OpsTickets.create({
          itilType: 'Incident',
          subject: `[DSAT RECOVERY] ${s.accountName} (${s.rating}★ on Case #${s.caseNumber})`,
          description: `Executive DSAT follow-up spawned from Part 14 CSAT Hub (${s.id}).\nRoot Cause: ${s.rootCause}\nCustomer Comment: "${s.comment}"`,
          accountName: s.accountName,
          contactName: s.contactName,
          entitlement: s.entitlement,
          priority: s.rating === 1 ? 'P1' : 'P2',
          status: 'Working',
          queue: 'L2 Product Support',
          owner: 'Dayanidhi',
          origin: 'CSAT Recovery Hub',
          tags: ['dsat-recovery', 'renewal-risk']
        });
        s.caseId = created.id;
        s.caseNumber = created.caseNumber;
        await persist();
        ctx.toast(`Spawned Salesforce Recovery Case #${created.caseNumber} assigned to Dayanidhi!`);
        renderUI(ctx);
      });
    });

    // Ledger Tab
    q('cstSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#cstSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('cstOwnerSel')?.addEventListener('change', (e) => { ui.ownerFilter = e.target.value; renderUI(ctx); });
    q('cstBandSel')?.addEventListener('change', (e) => { ui.bandFilter = e.target.value; renderUI(ctx); });

    q('cstResetDemoBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Demo CSAT Surveys'))) return;
      if (!confirm('Restore the 7 seeded Salesforce CSAT/DSAT survey entries?')) return;
      surveys = buildSeedSurveys();
      await persist();
      ctx.toast('Restored demo CSAT dataset.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-survey]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead) return;
        surveys = surveys.filter((x) => x.id !== btn.dataset.delSurvey);
        await persist();
        ctx.toast('Removed survey entry.');
        renderUI(ctx);
      });
    });

    // Survey Snippet Forge Tab
    activeContainer.querySelectorAll('[data-forge-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.forgeFormat = btn.dataset.forgeFmt; renderUI(ctx); });
    });
    q('cstForgeCaseSel')?.addEventListener('change', (e) => { ui.forgeCaseId = e.target.value; renderUI(ctx); });
    q('cstCopySnippetBtn')?.addEventListener('click', () => {
      const bound = (ui.forgeCaseId && window.OpsTickets?.getById?.(ui.forgeCaseId)) || allCases[0] || null;
      navigator.clipboard?.writeText(buildSurveySnippet(bound, ui.forgeFormat));
      ctx.toast(`Copied ${ui.forgeFormat.toUpperCase()} Salesforce CSAT survey snippet!`);
    });

    // New Survey Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('cstCloseModalBtn')?.addEventListener('click', closeMod);
    q('cstCancelModalBtn')?.addEventListener('click', closeMod);
    q('cstModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'cstModalBackdrop') closeMod(); });

    q('cstNewCaseSel')?.addEventListener('change', (e) => {
      const found = window.OpsTickets?.getById?.(e.target.value);
      if (!found) return;
      if (q('cstNewAcc')) q('cstNewAcc').value = found.accountName;
      if (q('cstNewContact')) q('cstNewContact').value = found.contactName;
      if (q('cstNewOwner') && team.includes(found.owner)) q('cstNewOwner').value = found.owner;
    });

    q('cstSaveNewBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Log New CSAT Survey'))) return;
      const acc = (q('cstNewAcc')?.value || '').trim();
      const comment = (q('cstNewComment')?.value || '').trim();
      if (!acc || !comment) { ctx.toast('Account Name and Customer Comment are required.'); return; }
      const linkedCase = window.OpsTickets?.getById?.(q('cstNewCaseSel')?.value || '');
      const rating = Number(q('cstNewRating')?.value || 5);
      const isDsat = rating <= 3;

      const entry = {
        id: 'CSAT-' + Date.now().toString(36).toUpperCase().slice(-5) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        caseId: linkedCase?.id || '',
        caseNumber: linkedCase?.caseNumber || String(491900 + surveys.length),
        accountName: acc,
        contactName: (q('cstNewContact')?.value || '').trim() || 'Customer Contact',
        entitlement: linkedCase?.entitlement || 'Enterprise 24/7',
        owner: q('cstNewOwner')?.value || user.name,
        rating,
        ces: Math.max(1, Math.min(7, Number(q('cstNewCes')?.value || 3))),
        comment,
        rootCause: q('cstNewCause')?.value || ROOT_CAUSES[0],
        recoveryStatus: isDsat ? 'Open DSAT' : 'Not Needed',
        recoveryOwner: isDsat ? 'Dayanidhi' : '',
        recoveryNotes: '',
        aiDraft: '',
        submittedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      surveys.unshift(entry);
      await persist();
      window.OpsGuard?.log('csat:logged', `Logged ${rating}★ CSAT survey for ${acc} (Case #${entry.caseNumber}).`, isDsat ? 'warn' : 'info');
      ui.showNewModal = false;
      ui.tab = isDsat ? 'recovery' : 'ledger';
      ctx.toast(`Logged ${rating}★ survey for ${acc}.`);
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