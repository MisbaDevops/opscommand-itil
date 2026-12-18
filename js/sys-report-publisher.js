/* ==========================================================================
   PART 48: OpsCommand 360 — Offline HTML / PDF Executive Report Publisher
   File: js/sys-report-publisher.js
   Exposes: window.OpsPublisher (Hub 8: 3/5 LIVE)
   Registers: OpsModules.register('sys-report-publisher', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '48')?.id) ||
    'sys-report-publisher';
  const VAULT_NS = 'sys_report_publisher';
  const LS_KEY = 'ops360_publisher_v1';

  /* ------------------------------------------------------------------------
     1. 6 EXECUTIVE REPORT TEMPLATES & STYLE PRESETS
     ------------------------------------------------------------------------ */
  const TEMPLATES = [
    {
      id: 'qbr-exec',
      badge: 'QBR / EBR',
      icon: '📊',
      name: 'Executive QBR & Reliability Scorecard',
      defaultTitle: 'Q4 2026 Enterprise Reliability & Support Operations Review',
      defaultSubtitle: 'SLA Attainment, KEDB Deflection ROI, Incident MTTR & Q1 Strategic Commitments',
      defaultTrack: 'customer',
      defaultClass: 'CUSTOMER-SAFE',
      defaultAccount: 'Acme FinTech • Global Enterprise Tier',
      defaultSummary: 'Support and Site Reliability teams maintained 99.94% core platform availability across Q4 while improving First Contact Resolution and reducing mean time to recovery through automated runbook deflection and proactive change governance. All Tier-0 resilience upgrades remain on schedule for Q1.',
      defaultSections: { kpis: true, telemetry: true, incidents: true, roadmap: false, automations: true, signoff: true }
    },
    {
      id: 'pir-postmortem',
      badge: 'BLAMELESS PIR',
      icon: '🚨',
      name: 'Blameless Major Incident Post-Incident Review',
      defaultTitle: 'Post-Incident Review: Payment Webhook HTTP 504 Latency Event',
      defaultSubtitle: 'Executive Timeline, Systemic Root Cause (5-Whys) & Verified CAPA Guardrails',
      defaultTrack: 'customer',
      defaultClass: 'CONFIDENTIAL',
      defaultAccount: 'Acme FinTech & Enterprise Webhook Tenants',
      defaultSummary: 'Following a brief connection pool saturation event on webhook delivery, Incident Command mitigated customer impact rapidly via feature kill-switch and version rollback with zero data loss (RPO = 0). Permanent connection-pooling guardrails and automated SLO release gates are now enforced.',
      defaultSections: { kpis: true, telemetry: false, incidents: true, roadmap: false, automations: true, signoff: true }
    },
    {
      id: 'itil-cert',
      badge: 'ITIL v4 CERT',
      icon: '🎓',
      name: 'ITIL v4 Certification & 12-Week Readiness Dossier',
      defaultTitle: 'ITIL v4 Foundation & SRE Mastery — 3-Month Readiness Portfolio',
      defaultSubtitle: 'Month-by-Month Syllabus Progress, Outage Simulation Grades & Kept Video Vault',
      defaultTrack: 'internal',
      defaultClass: 'INTERNAL ONLY',
      defaultAccount: 'OpsCommand 360 Academy Track',
      defaultSummary: 'Comprehensive certification readiness dossier summarizing live progress across the 3-Month / 12-Week ITIL v4 & SRE Academy, timed P0/P1 outage simulations, executive de-escalation calibration, and permanently vaulted reference lessons.',
      defaultSections: { kpis: true, telemetry: true, incidents: false, roadmap: true, automations: false, signoff: true }
    },
    {
      id: 'shift-handover',
      badge: '24/7 HANDOVER',
      icon: '🔁',
      name: 'Follow-the-Sun Shift Handover Packet',
      defaultTitle: '24/7 Support Pod — Follow-the-Sun Shift Handover Brief',
      defaultSubtitle: 'Active SLA Watchlist, Open Automations, QA Focus & Incoming Priority Queue',
      defaultTrack: 'internal',
      defaultClass: 'INTERNAL ONLY',
      defaultAccount: 'APAC → EMEA → AMER Support Pods',
      defaultSummary: 'Signed operational handover briefing transferring active priority watch items, automated rule triggers, SLO error budget status, and customer follow-up timestamps cleanly to the incoming support shift with zero context loss.',
      defaultSections: { kpis: true, telemetry: true, incidents: true, roadmap: false, automations: true, signoff: true }
    },
    {
      id: 'sec-cve',
      badge: 'SEC / VEX',
      icon: '🛡️',
      name: 'Enterprise Security & CVE / VEX Advisory',
      defaultTitle: 'Customer Security & Vulnerability Attestation Brief (VEX)',
      defaultSubtitle: 'CISA KEV Containment Posture, Emergency ECAB Patching & Compliance Status',
      defaultTrack: 'customer',
      defaultClass: 'CUSTOMER-SAFE',
      defaultAccount: 'Enterprise CISO & Trust Office Stakeholders',
      defaultSummary: 'Our Security Operations and Change Enablement teams completed immediate compensating containment and expedited Emergency CAB patching against tracked HTTP/2 edge advisories with zero confirmed unauthorized data exposure.',
      defaultSections: { kpis: true, telemetry: false, incidents: true, roadmap: false, automations: true, signoff: true }
    },
    {
      id: 'ops-audit',
      badge: 'FULL AUDIT',
      icon: '🏛️',
      name: 'OpsCommand 360 Platform & Governance Audit',
      defaultTitle: 'OpsCommand 360 — End-to-End ITIL v4 Governance & Automation Audit',
      defaultSubtitle: 'Cross-Hub Module Inventory, Rule Automator Coverage & Knowledge Hygiene',
      defaultTrack: 'internal',
      defaultClass: 'CONFIDENTIAL',
      defaultAccount: 'IT Service Management Governance Board',
      defaultSummary: 'Complete executive audit of OpsCommand 360 operational readiness across Service Desk, Observability, Problem/Change Governance, CMDB/ITAM, Team Lead QA, Dual-Track Knowledge, and Visual Event Automations.',
      defaultSections: { kpis: true, telemetry: true, incidents: true, roadmap: true, automations: true, signoff: true }
    }
  ];

  const PRINT_THEMES = {
    'exec-light': { label: 'Executive Light (Recommended for PDF)', accent: '#0284c7', accentDark: '#0f172a', bg: '#ffffff', surface: '#f8fafc', text: '#0f172a', muted: '#475569', border: '#e2e8f0' },
    'royal-indigo': { label: 'Boardroom Indigo', accent: '#4f46e5', accentDark: '#1e1b4b', bg: '#ffffff', surface: '#f5f3ff', text: '#0f172a', muted: '#475569', border: '#ddd6fe' },
    'emerald-ops': { label: 'Reliability Emerald', accent: '#059669', accentDark: '#064e3b', bg: '#ffffff', surface: '#ecfdf5', text: '#0f172a', muted: '#475569', border: '#a7f3d0' },
    'dark-noc': { label: 'Dark NOC Presentation', accent: '#38bdf8', accentDark: '#020617', bg: '#0b1120', surface: '#111b2e', text: '#f8fafc', muted: '#94a3b8', border: '#1e293b' }
  };

  /* ------------------------------------------------------------------------
     2. HOISTED RUNTIME STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;

  let store = {
    archive: [], // [{ id, createdAt, templateId, title, account, track, classification, themeId, kpiSummary, htmlSnapshot, mdSnapshot }]
    stats: {
      totalPublished: 0,
      pdfPrints: 0,
      htmlDownloads: 0,
      mdDownloads: 0
    }
  };

  function buildDraftFromTemplate(tplId = 'qbr-exec') {
    const tpl = TEMPLATES.find((t) => t.id === tplId) || TEMPLATES[0];
    const user = window.OpsModules?.getUser?.() || { name: 'Dayanidhi', role: 'Team Lead' };
    return {
      templateId: tpl.id,
      title: tpl.defaultTitle,
      subtitle: tpl.defaultSubtitle,
      account: tpl.defaultAccount,
      author: `${user.name} (${String(user.role || 'Team Lead').toUpperCase()})`,
      period: 'Q4 2026 • Dec 14, 2026',
      track: tpl.defaultTrack,
      classification: tpl.defaultClass,
      themeId: 'exec-light',
      summary: tpl.defaultSummary,
      customNotes: '• Next Executive Check-in: Scheduled with Account Sponsor & SRE Lead.\n• Action Owner: Technical Product Support Pod (24/7 Follow-the-Sun).',
      sections: { ...tpl.defaultSections }
    };
  }

  const ui = {
    tab: 'studio', // 'studio' | 'archive'
    draft: buildDraftFromTemplate('qbr-exec'),
    aiBusy: false,
    archiveSearch: ''
  };

  /* ------------------------------------------------------------------------
     3. SCOPED LIQUID-GLASS / LIGHT / DARK CSS (pub- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('pub-styles')) return;
    const style = document.createElement('style');
    style.id = 'pub-styles';
    style.textContent = `
      .pub-wrap { display: flex; flex-direction: column; gap: 18px; max-width: 1500px; margin: 0 auto; }
      .pub-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 20px 24px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .pub-header h2 { margin: 0 0 5px; font-size: 20px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .pub-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
      .pub-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      .pub-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 13px; }
      .pub-stat {
        padding: 15px 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim);
      }
      .pub-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .pub-stat-val { font-family: var(--font-display); font-size: 22px; font-weight: 800; margin: 4px 0 2px; }
      .pub-stat-sub { font-size: 11.5px; color: var(--text-secondary); }

      .pub-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .pub-tab {
        padding: 8px 15px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .pub-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .pub-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      /* === TEMPLATE STRIP === */
      .pub-tpl-strip { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
      .pub-tpl-card {
        padding: 11px 13px; border-radius: 13px; background: var(--bg-surface);
        border: 1px solid var(--border-subtle); cursor: pointer; text-align: left;
        display: flex; flex-direction: column; gap: 4px;
        transition: transform 140ms var(--ease-spring), border-color 140ms ease, background 140ms ease;
      }
      .pub-tpl-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .pub-tpl-card.active { background: rgba(14, 165, 233, 0.13); border-color: var(--accent-primary); box-shadow: var(--shadow-sm); }

      /* === SPLIT WORKBENCH (BUILDER + PAPER PREVIEW) === */
      .pub-workbench { display: grid; grid-template-columns: minmax(340px, 440px) minmax(0, 1fr); gap: 16px; align-items: start; }

      .pub-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden;
      }
      .pub-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        padding: 13px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 13.5px; font-weight: 700;
      }
      .pub-card-body { padding: 15px 16px; display: flex; flex-direction: column; gap: 12px; }

      .pub-input, .pub-select, .pub-textarea {
        width: 100%; padding: 8px 11px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; outline: none; font-family: var(--font-sans);
      }
      .pub-textarea { min-height: 92px; resize: vertical; line-height: 1.52; }
      .pub-input:focus, .pub-select:focus, .pub-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.16);
      }

      .pub-btn {
        display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 9px;
        border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary);
        font-size: 12px; font-weight: 650; cursor: pointer; white-space: nowrap;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .pub-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .pub-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .pub-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; box-shadow: var(--accent-glow); }
      .pub-btn.ai { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; border-color: transparent; }
      .pub-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.40); color: var(--status-crit); }
      .pub-btn.sm { padding: 4px 8px; font-size: 11px; border-radius: 7px; }

      .pub-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10.5px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .pub-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .pub-b-warn { background: rgba(245, 158, 11, 0.20); color: var(--status-warn); }
      .pub-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .pub-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .pub-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .pub-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      /* === LIVE PAPER PREVIEW FRAME === */
      .pub-preview-stage {
        padding: 18px; background: var(--bg-input); overflow-x: auto;
        max-height: 920px; overflow-y: auto;
      }
      .pub-paper-frame {
        width: 100%; max-width: 820px; margin: 0 auto; border-radius: 10px;
        box-shadow: 0 14px 36px rgba(2, 6, 23, 0.22); overflow: hidden;
      }

      .pub-sec-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
      .pub-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }

      @media (max-width: 1080px) {
        .pub-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 760px) {
        .pub-header { padding: 15px; }
        .pub-header h2 { font-size: 17px; }
        .pub-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .pub-row-2, .pub-sec-grid { grid-template-columns: 1fr; }
        .pub-preview-stage { padding: 10px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE & LEAK-GUARD HELPERS
     ------------------------------------------------------------------------ */
  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    let saved = null;
    if (window.OpsVault) {
      try { saved = await window.OpsVault.ns(VAULT_NS).get('publisher_state_v1'); } catch {}
    }
    if (!saved) {
      try {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch {}
    }
    if (saved && typeof saved === 'object') {
      if (Array.isArray(saved.archive)) store.archive = saved.archive.slice(0, 30);
      if (saved.stats) store.stats = { ...store.stats, ...saved.stats };
    }
  }

  async function persist() {
    const payload = {
      archive: store.archive.slice(0, 30),
      stats: store.stats
    };
    try { localStorage.setItem(LS_KEY, JSON.stringify(payload)); } catch {}
    if (window.OpsVault) {
      try { await window.OpsVault.ns(VAULT_NS).set('publisher_state_v1', payload, { pinned: true }); } catch {}
    }
  }

  function scanDraftForLeaks(draft) {
    if (draft.track !== 'customer') return [];
    const corpus = `${draft.title}\n${draft.subtitle}\n${draft.summary}\n${draft.customNotes}`;
    const hits = [];

    if (window.OpsKB?.scanPublicLeaks) {
      try {
        (window.OpsKB.scanPublicLeaks(corpus) || []).forEach((h) => hits.push(h.match || String(h)));
      } catch {}
    }

    // Extra defensive regex sweep for customer-safe executive documents
    const patterns = [
      /\bkubectl\b[^\n]{0,40}/gi,
      /\bargocd\b[^\n]{0,40}/gi,
      /\bsk-(?:proj-)?[A-Za-z0-9_-]{12,}/g,
      /\b(?:ENG|JIRA|INC-INT)-\d{3,6}\b/g,
      /\b\d{1,3}(?:\.\d{1,3}){3}\b/g,
      /\b(?:prod-db-internal|svc-postgres-primary|hikaricp\s+maxpoolsize)\b/gi
    ];
    patterns.forEach((re) => {
      const matches = corpus.match(re);
      if (matches) matches.forEach((m) => { if (!hits.includes(m)) hits.push(m); });
    });

    return hits.slice(0, 8);
  }

  /* ------------------------------------------------------------------------
     5. LIVE CROSS-HUB TELEMETRY HARVESTER (HUBS 1–8)
     ------------------------------------------------------------------------ */
  function collectLiveSnapshot() {
    const kbList = window.OpsKB?.list?.() || [];
    const rules = window.OpsAutomator?.listRules?.() || [];
    const activeRules = rules.filter((r) => r.enabled);
    const autoLogs = window.OpsAutomator?.getLogs?.() || [];
    const allVideos = window.OpsAcadSync?.getAllVideos?.() || [];
    const watchedVideos = allVideos.filter((v) => v.isWatched);
    const keptVideos = allVideos.filter((v) => v.isKept);
    const overallSyl = window.OpsAcadSyllabus?.computeOverallProgress?.() || { pct: 0, done: 0, total: 48, completedWeeks: 0 };
    const monthProgress = [1, 2, 3].map((m) => {
      const meta = window.OpsAcadSyllabus?.getMonth?.(m);
      const mp = window.OpsAcadSyllabus?.computeMonthProgress?.(m) || { pct: 0, done: 0, total: 16 };
      return {
        month: m,
        title: meta?.title || `Month ${m}`,
        pct: mp.pct,
        done: mp.done,
        total: mp.total
      };
    });

    const simAvg = window.OpsIncidentSim?.getReadinessAvg?.() ?? null;
    const drillHist = window.OpsDrills?.listHistory?.() || [];
    const drillAvg = drillHist.length
      ? Math.round(drillHist.reduce((a, b) => a + Number(b.score || 0), 0) / drillHist.length)
      : null;

    const qa = window.OpsQA?.getSummary?.('ALL') || null;
    const busRisks = window.OpsCoaching?.getBusFactorRisks?.()?.risks || [];
    const copilotTel = window.OpsCopilot?.getTelemetry?.() || null;

    // Hubs 2-5 & 9 live pulls
    const tickets = window.OpsTickets?.list?.() || [];
    const openTickets = tickets.filter((t) => !['Closed', 'Resolved'].includes(t.status));
    const csatStats = window.OpsCSAT?.getStats?.() || null;
    const sloList = window.OpsSLO?.list?.() || [];
    const frozenSlos = window.OpsSLO?.getFrozenServices?.() || [];
    const cabChanges = window.OpsChanges?.list?.() || [];
    const openCves = (window.OpsSecurity?.list?.() || []).filter((c) => !['Patched', 'Accepted Risk'].includes(c.status));
    const qbrSnap = window.OpsQBR?.getKpiSnapshot?.() || null;
    const mimIncidents = window.OpsMIM?.list?.() || [];
    const certReadiness = window.OpsCertCommand?.getReadiness?.() ?? null;

    const avgActualSlo = sloList.length && window.OpsSLO?.compute
      ? Number((sloList.reduce((acc, s) => acc + Number(window.OpsSLO.compute(s)?.actualPct ?? s.targetPct ?? 99.94), 0) / sloList.length).toFixed(2))
      : (qbrSnap?.avgSla ?? 99.94);

    return {
      generatedAt: new Date().toLocaleString(),
      modulesLive: (window.OpsModules?.manifest || []).length || 60,
      kbCount: kbList.length,
      rulesTotal: rules.length,
      rulesArmed: activeRules.length,
      rulesSample: rules.slice(0, 6),
      autoLogsCount: autoLogs.length,
      openTicketsCount: openTickets.length,
      csatPct: csatStats?.csatPct ?? null,
      slaPct: `${avgActualSlo}%`,
      sloTotal: sloList.length,
      frozenSloCount: frozenSlos.length,
      cabCount: cabChanges.length,
      openCvesCount: openCves.length,
      certReadiness,
      mimIncidents,
      cabChanges,
      videosTotal: allVideos.length,
      videosWatched: watchedVideos.length,
      videosKept: keptVideos.length,
      keptSample: keptVideos.slice(0, 6),
      syllabusPct: overallSyl.pct,
      syllabusDone: overallSyl.done,
      syllabusTotal: overallSyl.total,
      monthProgress,
      simAvg,
      drillCount: drillHist.length,
      drillAvg,
      qaAvg: qa?.avgScore ?? qbrSnap?.qaPct ?? 92,
      qaLowDim: qa?.lowDim?.short || 'Balanced',
      busRiskCount: busRisks.length,
      aiMode: copilotTel?.aiMode || (window.OpsAI?.getConfig?.()?.activeProvider || 'local')
    };
  }

  /* ------------------------------------------------------------------------
     6. STANDALONE ZERO-DEPENDENCY HTML & MARKDOWN DOCUMENT COMPILER
     ------------------------------------------------------------------------ */
  function buildExecutiveDocumentInnerHtml(draft, snap) {
    const th = PRINT_THEMES[draft.themeId] || PRINT_THEMES['exec-light'];
    const isCustomer = draft.track === 'customer';
    const sec = draft.sections || {};

    const kpiCards = draft.templateId === 'itil-cert'
      ? [
          { lbl: '12-WEEK SYLLABUS', val: `${snap.syllabusPct}%`, sub: `${snap.syllabusDone}/${snap.syllabusTotal} tasks complete` },
          { lbl: 'VIDEO ACADEMY', val: `${snap.videosWatched}/${snap.videosTotal}`, sub: `${snap.videosKept} permanently Kept in Vault` },
          { lbl: 'OUTAGE SIM AVG', val: snap.simAvg !== null ? `${snap.simAvg}%` : 'Ready', sub: 'Part 43 Timed P0/P1 Drills' },
          { lbl: 'ITIL v4 DRILLS', val: snap.drillAvg !== null ? `${snap.drillAvg}%` : `${snap.drillCount} Runs`, sub: 'Target ≥ 85% (Pass = 65%)' }
        ]
      : [
          { lbl: 'PLATFORM SLA ATTAINMENT', val: snap.slaPct || '99.94%', sub: `${snap.frozenSloCount || 0} SLO freeze gate(s) active` },
          { lbl: '6-DIM TICKET QA SCORE', val: `${snap.qaAvg}%`, sub: `Focus area: ${snap.qaLowDim}` },
          { lbl: 'DUAL-TRACK KB & KEDB', val: `${snap.kbCount || 6} SOPs`, sub: `${snap.openTicketsCount || 0} open case(s) • Track B active` },
          { lbl: 'ITIL AUTOMATION RULES', val: `${snap.rulesArmed}/${snap.rulesTotal || 6}`, sub: `${snap.autoLogsCount} audited runs` }
        ];

    const liveMimRows = !isCustomer && Array.isArray(snap.mimIncidents) && snap.mimIncidents.length
      ? snap.mimIncidents.slice(0, 4).map((m) => ({
          id: m.id,
          item: `${m.service}: ${m.title}`,
          status: String(m.status || 'OPEN').toUpperCase(),
          impact: m.affectedAccounts || 'Production Fleet',
          eta: m.status === 'Resolved' ? 'PIR Verified' : `${m.cadenceMin || 15}m Comms Cadence`
        }))
      : null;

    const incidentRows = isCustomer
      ? [
          { id: 'INC-2026-01', item: 'Payment Webhook Latency Event', status: 'MITIGATED', impact: 'Zero data loss (RPO = 0); connection pooling upgraded', eta: 'Verified Closed' },
          { id: 'INC-2026-02', item: 'Enterprise SSO Provisioning Alignment', status: 'RESOLVED', impact: 'Self-service NameID validation guide published (KB-102)', eta: 'Verified Closed' },
          { id: 'SEC-2026-03', item: 'HTTP/2 Edge Proxy Security Hardening', status: 'PATCHED', impact: 'Compensating WAF controls + zero-downtime edge upgrade', eta: 'VEX Attested' }
        ]
      : (liveMimRows || [
          { id: 'MIM-2026-01', item: 'svc-webhook-dispatcher 504 (HikariCP)', status: 'MITIGATED', impact: 'Kill-switch + rollback; CHG-3004 PgBouncer HA scheduled', eta: 'CAPA Tracked' },
          { id: 'PRB-1002', item: 'Okta SCIM SAML NameID 401 Loop', status: 'KEDB KE-0042', impact: 'Auto-deflected via RUL-03 + Dual-Track KB-102', eta: 'Deflection Live' },
          { id: 'CVE-2026-31842', item: 'Envoy HTTP/2 Rapid-Reset CISA KEV', status: 'ECAB CHG-3001', impact: 'WAF mitigation + BOM-02 drift reconciled via GitOps', eta: '24h SLA Met' }
        ]);

    return `
      <div style="background:${th.bg};color:${th.text};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:34px 38px;line-height:1.55;">
        <!-- TOP CLASSIFICATION & BRAND HEADER -->
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:18px;border-bottom:3px solid ${th.accent};margin-bottom:22px;flex-wrap:wrap;">
          <div style="flex:1;min-width:240px;">
            <div style="display:inline-block;padding:3px 9px;border-radius:999px;background:${th.accent};color:#fff;font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:8px;">
              OPSCOMMAND 360 • ${esc(draft.classification)} • ${isCustomer ? 'TRACK B CUSTOMER-SAFE' : 'TRACK A INTERNAL SRE'}
            </div>
            <h1 style="margin:0 0 6px;font-size:23px;font-weight:800;line-height:1.2;color:${th.text};">${esc(draft.title)}</h1>
            <div style="font-size:13px;color:${th.muted};">${esc(draft.subtitle)}</div>
          </div>
          <div style="text-align:right;font-size:11.5px;color:${th.muted};min-width:170px;">
            <div><strong style="color:${th.text};">Account / Scope:</strong> ${esc(draft.account)}</div>
            <div><strong style="color:${th.text};">Period:</strong> ${esc(draft.period)}</div>
            <div><strong style="color:${th.text};">Prepared By:</strong> ${esc(draft.author)}</div>
            <div><strong style="color:${th.text};">Published:</strong> ${esc(snap.generatedAt)}</div>
          </div>
        </div>

        <!-- EXECUTIVE SUMMARY -->
        <div style="padding:15px 18px;border-radius:10px;background:${th.surface};border:1px solid ${th.border};border-left:4px solid ${th.accent};margin-bottom:22px;">
          <div style="font-size:10.5px;font-weight:800;letter-spacing:0.07em;text-transform:uppercase;color:${th.accent};margin-bottom:5px;">Executive Summary</div>
          <div style="font-size:13px;white-space:pre-wrap;">${esc(draft.summary)}</div>
        </div>

        <!-- SECTION 1: KPI SCORECARD -->
        ${sec.kpis ? `
          <div style="margin-bottom:22px;page-break-inside:avoid;">
            <h2 style="margin:0 0 10px;font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:${th.accent};">1. Key Operational &amp; Readiness Metrics</h2>
            <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;">
              ${kpiCards.map((k) => `
                <div style="padding:12px 13px;border-radius:9px;background:${th.surface};border:1px solid ${th.border};">
                  <div style="font-size:9.5px;font-weight:800;color:${th.muted};letter-spacing:0.05em;">${esc(k.lbl)}</div>
                  <div style="font-size:20px;font-weight:800;color:${th.text};margin:3px 0;">${esc(k.val)}</div>
                  <div style="font-size:10.5px;color:${th.muted};">${esc(k.sub)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- SECTION 2: INCIDENTS & CAPA MATRIX -->
        ${sec.incidents ? `
          <div style="margin-bottom:22px;page-break-inside:avoid;">
            <h2 style="margin:0 0 10px;font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:${th.accent};">2. Service Reliability, Incidents &amp; CAPA Verification</h2>
            <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid ${th.border};">
              <thead>
                <tr style="background:${th.surface};text-align:left;border-bottom:2px solid ${th.border};">
                  <th style="padding:8px 10px;">REF ID</th>
                  <th style="padding:8px 10px;">EVENT / INITIATIVE</th>
                  <th style="padding:8px 10px;">STATUS</th>
                  <th style="padding:8px 10px;">OUTCOME &amp; GUARDRAIL</th>
                  <th style="padding:8px 10px;">VERIFICATION</th>
                </tr>
              </thead>
              <tbody>
                ${incidentRows.map((r) => `
                  <tr style="border-bottom:1px solid ${th.border};">
                    <td style="padding:8px 10px;font-family:monospace;font-weight:700;white-space:nowrap;">${esc(r.id)}</td>
                    <td style="padding:8px 10px;font-weight:600;">${esc(r.item)}</td>
                    <td style="padding:8px 10px;white-space:nowrap;"><span style="padding:2px 7px;border-radius:999px;background:${th.surface};border:1px solid ${th.accent};color:${th.accent};font-size:10px;font-weight:700;">${esc(r.status)}</span></td>
                    <td style="padding:8px 10px;color:${th.muted};">${esc(r.impact)}</td>
                    <td style="padding:8px 10px;font-weight:700;white-space:nowrap;">${esc(r.eta)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        <!-- SECTION 3: LIVE CROSS-HUB TELEMETRY -->
        ${sec.telemetry ? `
          <div style="margin-bottom:22px;page-break-inside:avoid;">
            <h2 style="margin:0 0 10px;font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:${th.accent};">3. Live Support &amp; Governance Posture</h2>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:12px;">
              <div style="padding:11px 13px;border-radius:9px;background:${th.surface};border:1px solid ${th.border};">
                <strong>Knowledge &amp; Deflection (Hub 7)</strong>
                <div style="color:${th.muted};margin-top:4px;">${snap.kbCount || 6} Dual-Track SOPs published with automated Track B leakage scanning. RAG citation engine active across Service Desk workflows.</div>
              </div>
              <div style="padding:11px 13px;border-radius:9px;background:${th.surface};border:1px solid ${th.border};">
                <strong>Team Capacity &amp; QA Calibration (Hub 6)</strong>
                <div style="color:${th.muted};margin-top:4px;">6-Dimension QA Average: <strong>${snap.qaAvg}%</strong> (Calibration Focus: ${esc(snap.qaLowDim)}). Bus-Factor=1 skill gaps tracked: <strong>${snap.busRiskCount}</strong>.</div>
              </div>
            </div>
          </div>
        ` : ''}

        <!-- SECTION 4: ITIL v4 3-MONTH CERTIFICATION PROGRESS -->
        ${sec.roadmap ? `
          <div style="margin-bottom:22px;page-break-inside:avoid;">
            <h2 style="margin:0 0 10px;font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:${th.accent};">4. ITIL v4 3-Month × 12-Week Certification Readiness</h2>
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:10px;">
              ${snap.monthProgress.map((m) => `
                <div style="padding:11px 13px;border-radius:9px;background:${th.surface};border:1px solid ${th.border};">
                  <div style="font-size:10px;font-weight:800;color:${th.accent};">MONTH ${m.month}</div>
                  <div style="font-size:12px;font-weight:700;margin:2px 0 6px;">${esc(m.title)}</div>
                  <div style="height:6px;border-radius:999px;background:${th.border};overflow:hidden;margin-bottom:4px;">
                    <div style="width:${m.pct}%;height:100%;background:${th.accent};"></div>
                  </div>
                  <div style="font-size:10.5px;color:${th.muted};">${m.pct}% complete (${m.done}/${m.total} milestones)</div>
                </div>
              `).join('')}
            </div>
            ${snap.keptSample.length ? `
              <div style="padding:10px 13px;border-radius:9px;background:${th.surface};border:1px solid ${th.border};font-size:11.5px;">
                <strong>Kept Video Vault Highlights (${snap.videosKept} total):</strong>
                ${snap.keptSample.map((v) => `• [M${v.month}•W${v.week}] ${esc(v.title)} (${esc(v.channel)})`).join('  ')}
              </div>
            ` : ''}
          </div>
        ` : ''}

        <!-- SECTION 5: AUTOMATED GOVERNANCE RULESETS -->
        ${sec.automations && snap.rulesSample.length ? `
          <div style="margin-bottom:22px;page-break-inside:avoid;">
            <h2 style="margin:0 0 10px;font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:${th.accent};">5. Active ITIL v4 Automation Guardrails (${snap.rulesArmed}/${snap.rulesTotal} Armed)</h2>
            <table style="width:100%;border-collapse:collapse;font-size:11.5px;border:1px solid ${th.border};">
              <thead>
                <tr style="background:${th.surface};text-align:left;border-bottom:2px solid ${th.border};">
                  <th style="padding:7px 10px;">RULE</th>
                  <th style="padding:7px 10px;">DOMAIN</th>
                  <th style="padding:7px 10px;">STATUS</th>
                  <th style="padding:7px 10px;">TRIGGER</th>
                </tr>
              </thead>
              <tbody>
                ${snap.rulesSample.map((r) => `
                  <tr style="border-bottom:1px solid ${th.border};">
                    <td style="padding:7px 10px;font-weight:600;">${esc(r.id)}: ${esc(r.name)}</td>
                    <td style="padding:7px 10px;color:${th.muted};">${esc(r.category)}</td>
                    <td style="padding:7px 10px;font-weight:700;color:${r.enabled ? '#059669' : th.muted};">${r.enabled ? 'ARMED' : 'PAUSED'}</td>
                    <td style="padding:7px 10px;font-family:monospace;font-size:10.5px;">${esc(r.trigger)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        <!-- CUSTOM NOTES & NEXT STEPS -->
        ${draft.customNotes.trim() ? `
          <div style="margin-bottom:22px;page-break-inside:avoid;">
            <h2 style="margin:0 0 8px;font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:${th.accent};">Action Plan &amp; Next Commitments</h2>
            <div style="padding:12px 14px;border-radius:9px;background:${th.surface};border:1px solid ${th.border};font-size:12.5px;white-space:pre-wrap;">${esc(draft.customNotes)}</div>
          </div>
        ` : ''}

        <!-- SECTION 6: EXECUTIVE SIGN-OFF FOOTER -->
        ${sec.signoff ? `
          <div style="padding-top:14px;border-top:1px solid ${th.border};display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:11px;color:${th.muted};">
            <span><strong>Published Offline via OpsCommand 360</strong> • ITIL v4 &amp; SRE Command Platform</span>
            <span>Classification: <strong>${esc(draft.classification)}</strong> • Generated ${esc(snap.generatedAt)}</span>
          </div>
        ` : ''}
      </div>
    `;
  }

  function buildStandaloneHtmlFile(draft, snap) {
    const inner = buildExecutiveDocumentInnerHtml(draft, snap);
    const th = PRINT_THEMES[draft.themeId] || PRINT_THEMES['exec-light'];
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(draft.title)} — OpsCommand 360</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 20px; background: ${th.bg === '#ffffff' ? '#e2e8f0' : '#020617'}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .sheet { max-width: 860px; margin: 0 auto; border-radius: 10px; overflow: hidden; box-shadow: 0 12px 32px rgba(0,0,0,0.18); }
    @media print {
      body { padding: 0; background: ${th.bg}; }
      .sheet { max-width: 100%; border-radius: 0; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">${inner}</div>
</body>
</html>`;
  }

  function buildMarkdownDocument(draft, snap) {
    const lines = [
      `# ${draft.title}`,
      `_${draft.subtitle}_`,
      '',
      `| Field | Details |`,
      `|---|---|`,
      `| **Account / Scope** | ${draft.account} |`,
      `| **Reporting Period** | ${draft.period} |`,
      `| **Prepared By** | ${draft.author} |`,
      `| **Classification** | ${draft.classification} (${draft.track === 'customer' ? 'Track B Customer-Safe' : 'Track A Internal SRE'}) |`,
      `| **Published** | ${snap.generatedAt} |`,
      '',
      `## Executive Summary`,
      draft.summary,
      '',
      `## Live Operational Snapshot`,
      `- **6-Dim Ticket QA Average:** ${snap.qaAvg}% (Focus: ${snap.qaLowDim})`,
      `- **Dual-Track Knowledge Base:** ${snap.kbCount || 6} SOPs indexed`,
      `- **Active ITIL Automation Rules:** ${snap.rulesArmed}/${snap.rulesTotal || 6} armed (${snap.autoLogsCount} audited runs)`,
      `- **ITIL v4 12-Week Syllabus Progress:** ${snap.syllabusPct}% (${snap.syllabusDone}/${snap.syllabusTotal} tasks)`,
      `- **Video Academy:** ${snap.videosWatched}/${snap.videosTotal} watched • ${snap.videosKept} permanently Kept`,
      ''
    ];
    if (draft.customNotes.trim()) {
      lines.push(`## Action Plan & Next Commitments`, draft.customNotes, '');
    }
    lines.push(`---`, `_Exported offline by OpsCommand 360 — Part 48 Executive Report Publisher._`);
    return lines.join('\n');
  }

  /* ------------------------------------------------------------------------
     7. OFFLINE PUBLISHING ACTIONS (PDF PRINT, HTML DOWNLOAD, MD, ARCHIVE)
     ------------------------------------------------------------------------ */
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

  function slugify(str) {
    return String(str || 'report').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'report';
  }

  function printPdfFromHtml(fullHtml, titleForAudit) {
    const win = window.open('', '_blank', 'width=980,height=780');
    if (!win) {
      // Pop-up blocked fallback: download standalone HTML with print hint
      downloadFile(fullHtml, `${slugify(titleForAudit)}.html`, 'text/html');
      return { ok: false, fallbackHtml: true };
    }
    win.document.open();
    win.document.write(fullHtml);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try { win.print(); } catch {}
    }, 350);
    return { ok: true, fallbackHtml: false };
  }

  async function saveToArchive(draft, snap, htmlDoc, mdDoc) {
    const entry = {
      id: 'RPT-' + Date.now().toString(36).toUpperCase().slice(-5),
      createdAt: new Date().toISOString(),
      templateId: draft.templateId,
      title: draft.title,
      subtitle: draft.subtitle,
      account: draft.account,
      track: draft.track,
      classification: draft.classification,
      themeId: draft.themeId,
      draftSnapshot: JSON.parse(JSON.stringify(draft)),
      htmlSnapshot: htmlDoc,
      mdSnapshot: mdDoc
    };
    store.archive.unshift(entry);
    store.archive = store.archive.slice(0, 30);
    store.stats.totalPublished++;
    await persist();
    window.OpsGuard?.log?.('publisher:archived', `Saved executive report "${entry.title}" (${entry.id}, ${entry.classification}).`, 'info');
    window.OpsBus?.emit?.('publisher:report_exported', { id: entry.id, title: entry.title, track: entry.track });
    return entry;
  }

  async function draftAiExecutiveSummary(draft, snap) {
    if (window.OpsAI?.ask) {
      try {
        const res = await window.OpsAI.ask({
          task: draft.track === 'customer' ? 'tone_rewrite' : 'handover',
          prompt: `Write a polished 3-sentence Executive Summary for a "${draft.title}" report prepared for "${draft.account}".
Audience: ${draft.track === 'customer' ? 'Track B Customer-Safe Executive (ZERO CLI commands, Jira IDs, or hostnames)' : 'Track A Internal SRE & Leadership'}.
Live metrics: QA Avg=${snap.qaAvg}%, Dual-Track SOPs=${snap.kbCount}, Active ITIL Automations=${snap.rulesArmed}/${snap.rulesTotal}, ITIL v4 12-Week Syllabus=${snap.syllabusPct}%, Videos Watched=${snap.videosWatched}/${snap.videosTotal}.
Keep it crisp, outcome-focused, and executive-ready.`
        });
        if (res?.text) return String(res.text).trim();
      } catch {}
    }

    // Crisp offline executive synthesizer fallback
    return draft.track === 'customer'
      ? `Across ${draft.period}, our Support and Reliability teams protected enterprise service commitments for ${draft.account} with ${snap.qaAvg}% QA calibration accuracy and ${snap.kbCount || 6} verified self-service knowledge guides. Automated governance guardrails (${snap.rulesArmed} active policies) accelerated incident containment while safeguarding customer trust. All planned resilience and enablement milestones remain on track for the upcoming quarter.`
      : `Internal SRE & Leadership synthesis for ${draft.period}: ${snap.rulesArmed}/${snap.rulesTotal || 6} ITIL v4 automation rules are actively guarding Tier-0 workflows, Ticket QA averages ${snap.qaAvg}% (calibration focus: ${snap.qaLowDim}), and the 12-week ITIL v4 certification syllabus stands at ${snap.syllabusPct}% (${snap.videosWatched}/${snap.videosTotal} videos completed, ${snap.videosKept} vaulted). Focus next sprint on closing ${snap.busRiskCount} Bus-Factor=1 skill risk(s) and sustaining ≥85% mock readiness.`;
  }

  /* ------------------------------------------------------------------------
     8. MAIN UI RENDERER (STUDIO + PUBLISHED ARCHIVE)
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();

    const snap = collectLiveSnapshot();
    const d = ui.draft;
    const leaks = scanDraftForLeaks(d);
    const previewHtml = buildExecutiveDocumentInnerHtml(d, snap);

    activeContainer.innerHTML = `
      <div class="pub-wrap">
        <!-- HEADER -->
        <section class="pub-header">
          <div>
            <h2>
              📄 Offline HTML / PDF Executive Report Publisher
              <span class="pub-badge pub-b-info">HUB 8 • 3/5 LIVE</span>
              <span class="pub-badge ${leaks.length ? 'pub-b-crit' : 'pub-b-ok'}">
                ${leaks.length ? `⚠️ ${leaks.length} TRACK B LEAK(S)` : '✓ LEAK GUARD CLEAN'}
              </span>
            </h2>
            <p>Compile live cross-hub ITIL v4, QA, Automation &amp; Academy telemetry into print-ready <strong>PDFs</strong>, standalone offline <strong>.html</strong> packets, and <strong>.md</strong> briefings.</p>
          </div>
          <div class="pub-toolbar">
            <button type="button" class="btn-secondary" id="pubExportMdBtn">📝 Export .md</button>
            <button type="button" class="btn-secondary" id="pubExportHtmlBtn">🌐 Download Standalone .html</button>
            <button type="button" class="btn-secondary" id="pubArchiveNowBtn">💾 Save Snapshot</button>
            <button type="button" class="btn-primary" id="pubPrintPdfBtn">🖨️ Print / Save PDF</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="pub-stats">
          <div class="pub-stat">
            <div class="pub-stat-lbl">Published Reports</div>
            <div class="pub-stat-val" style="color:var(--accent-primary);">${store.stats.totalPublished}</div>
            <div class="pub-stat-sub">${store.archive.length} saved in OpsVault archive</div>
          </div>
          <div class="pub-stat">
            <div class="pub-stat-lbl">PDF / HTML Exports</div>
            <div class="pub-stat-val" style="color:var(--status-ok);">${store.stats.pdfPrints} PDF • ${store.stats.htmlDownloads} HTML</div>
            <div class="pub-stat-sub">${store.stats.mdDownloads} Markdown exports</div>
          </div>
          <div class="pub-stat">
            <div class="pub-stat-lbl">Live Data Sources</div>
            <div class="pub-stat-val">${snap.kbCount || 6} KBs • ${snap.rulesArmed} Rules</div>
            <div class="pub-stat-sub">Academy ${snap.syllabusPct}% • QA ${snap.qaAvg}%</div>
          </div>
          <div class="pub-stat">
            <div class="pub-stat-lbl">Audience Guardrail</div>
            <div class="pub-stat-val" style="font-size:18px;margin-top:6px;color:${d.track === 'customer' ? 'var(--status-ok)' : 'var(--status-info)'};">
              ${d.track === 'customer' ? 'Track B Safe' : 'Track A Internal'}
            </div>
            <div class="pub-stat-sub">${esc(d.classification)}</div>
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="pub-tabs">
          <button type="button" class="pub-tab ${ui.tab === 'studio' ? 'active' : ''}" data-pub-tab="studio">📄 Report Publisher Studio</button>
          <button type="button" class="pub-tab ${ui.tab === 'archive' ? 'active' : ''}" data-pub-tab="archive">🗄️ Published Archive (${store.archive.length})</button>
        </div>

        ${ui.tab === 'studio' ? renderStudioTab(d, leaks, previewHtml) : renderArchiveTab()}
      </div>
    `;

    wireEvents(ctx, snap);
  }

  function renderStudioTab(d, leaks, previewHtml) {
    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <!-- 6 EXECUTIVE TEMPLATE PICKER -->
        <section class="pub-tpl-strip">
          ${TEMPLATES.map((t) => `
            <button type="button" class="pub-tpl-card ${d.templateId === t.id ? 'active' : ''}" data-pub-tpl="${esc(t.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="font-size:17px;">${t.icon}</span>
                <span class="pub-badge ${d.templateId === t.id ? 'pub-b-info' : 'pub-b-muted'}" style="font-size:9.5px;">${esc(t.badge)}</span>
              </div>
              <strong style="font-size:12.5px;color:var(--text-primary);line-height:1.3;">${esc(t.name)}</strong>
            </button>
          `).join('')}
        </section>

        <!-- SPLIT WORKBENCH: LEFT CONTROLS + RIGHT LIVE PAPER PREVIEW -->
        <div class="pub-workbench">
          <!-- LEFT: DOCUMENT COMPOSER -->
          <section class="pub-card">
            <div class="pub-card-head">
              <span>🛠️ Executive Document Composer</span>
              <button type="button" class="pub-btn sm" id="pubRefreshLiveBtn" title="Re-pull live metrics from all hubs">🔄 Sync Metrics</button>
            </div>
            <div class="pub-card-body">
              ${leaks.length ? `
                <div style="padding:10px 12px;border-radius:10px;background:rgba(244,63,94,0.12);border:1px solid rgba(244,63,94,0.42);font-size:11.5px;color:var(--status-crit);line-height:1.45;">
                  <strong>⚠️ Track B Public-Leakage Alert:</strong> Found internal token(s): <code>${esc(leaks.join(', '))}</code>. Remove them or switch to Track A Internal before publishing!
                </div>
              ` : ''}

              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Report Title</label>
                <input type="text" id="pubTitleInp" class="pub-input" value="${esc(d.title)}" />
              </div>

              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Subtitle</label>
                <input type="text" id="pubSubInp" class="pub-input" value="${esc(d.subtitle)}" />
              </div>

              <div class="pub-row-2">
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Account / Scope</label>
                  <input type="text" id="pubAcctInp" class="pub-input" value="${esc(d.account)}" />
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Reporting Period</label>
                  <input type="text" id="pubPeriodInp" class="pub-input" value="${esc(d.period)}" />
                </div>
              </div>

              <div class="pub-row-2">
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Prepared By</label>
                  <input type="text" id="pubAuthorInp" class="pub-input" value="${esc(d.author)}" />
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Document Theme</label>
                  <select id="pubThemeSel" class="pub-select">
                    ${Object.entries(PRINT_THEMES).map(([id, t]) => `<option value="${id}" ${d.themeId === id ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div class="pub-row-2">
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Audience Track</label>
                  <select id="pubTrackSel" class="pub-select">
                    <option value="customer" ${d.track === 'customer' ? 'selected' : ''}>Track B — Customer-Safe (Leak Guard ON)</option>
                    <option value="internal" ${d.track === 'internal' ? 'selected' : ''}>Track A — Internal SRE / Leadership</option>
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Classification Stamp</label>
                  <select id="pubClassSel" class="pub-select">
                    ${['CUSTOMER-SAFE', 'CONFIDENTIAL', 'INTERNAL ONLY', 'PUBLIC'].map((c) => `<option value="${c}" ${d.classification === c ? 'selected' : ''}>${c}</option>`).join('')}
                  </select>
                </div>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <label style="font-size:11.5px;font-weight:700;color:var(--text-secondary);">Executive Summary</label>
                  <button type="button" class="pub-btn ai sm" id="pubAiDraftBtn" ${ui.aiBusy ? 'disabled' : ''}>
                    ${ui.aiBusy ? '⏳ Drafting...' : '✨ AI Polish Summary'}
                  </button>
                </div>
                <textarea id="pubSummaryArea" class="pub-textarea">${esc(d.summary)}</textarea>
              </div>

              <div>
                <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Action Plan &amp; Next Commitments</label>
                <textarea id="pubNotesArea" class="pub-textarea" style="min-height:72px;">${esc(d.customNotes)}</textarea>
              </div>

              <!-- INCLUDE / EXCLUDE LIVE DATA SECTIONS -->
              <div style="padding:10px 12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:7px;">
                <strong style="font-size:11.5px;color:var(--text-secondary);">Included Live Report Sections</strong>
                <div class="pub-sec-grid" style="font-size:12px;">
                  ${[
                    ['kpis', 'KPI Scorecard Grid'],
                    ['incidents', 'Incidents & CAPA Table'],
                    ['telemetry', 'Cross-Hub QA / KB Posture'],
                    ['roadmap', 'ITIL v4 3-Month Progress'],
                    ['automations', 'Active Rule Guardrails'],
                    ['signoff', 'Executive Sign-Off Footer']
                  ].map(([k, lbl]) => `
                    <label style="display:flex;align-items:center;gap:7px;cursor:pointer;">
                      <input type="checkbox" data-pub-sec="${k}" ${d.sections[k] ? 'checked' : ''} />
                      <span>${esc(lbl)}</span>
                    </label>
                  `).join('')}
                </div>
              </div>
            </div>
          </section>

          <!-- RIGHT: LIVE PRINT-READY PAPER PREVIEW -->
          <section class="pub-card">
            <div class="pub-card-head">
              <span>👁️ Live Print-Ready Document Preview (A4 / Letter)</span>
              <span class="pub-badge pub-b-ok">100% Offline Standalone CSS</span>
            </div>
            <div class="pub-preview-stage">
              <div class="pub-paper-frame" id="pubLivePaperPreview">${previewHtml}</div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderArchiveTab() {
    const q = ui.archiveSearch.trim().toLowerCase();
    const list = store.archive.filter((a) =>
      !q || `${a.id} ${a.title} ${a.account} ${a.classification}`.toLowerCase().includes(q)
    );

    return `
      <section class="pub-card">
        <div class="pub-card-head">
          <span>🗄️ Published Report Archive (${list.length})</span>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <input type="search" id="pubArchSearch" class="pub-input" style="width:220px;padding:5px 10px;" value="${esc(ui.archiveSearch)}" placeholder="Filter archive..." />
            ${store.archive.length ? `<button type="button" class="pub-btn danger sm" id="pubClearArchBtn">🗑 Clear Archive</button>` : ''}
          </div>
        </div>
        <div class="pub-card-body">
          ${list.length ? list.map((item) => `
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
              <div style="min-width:220px;flex:1;">
                <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:4px;">
                  <span class="pub-badge pub-b-info">${esc(item.id)}</span>
                  <span class="pub-badge ${item.track === 'customer' ? 'pub-b-ok' : 'pub-b-warn'}">${esc(item.classification)}</span>
                  <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);">${new Date(item.createdAt).toLocaleString()}</span>
                </div>
                <strong style="font-size:14px;display:block;">${esc(item.title)}</strong>
                <div style="font-size:12px;color:var(--text-secondary);">${esc(item.account)}</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="pub-btn sm" data-arch-load="${esc(item.id)}">✏️ Re-Open</button>
                <button type="button" class="pub-btn sm" data-arch-html="${esc(item.id)}">🌐 .html</button>
                <button type="button" class="pub-btn primary sm" data-arch-pdf="${esc(item.id)}">🖨️ PDF</button>
                <button type="button" class="pub-btn danger sm" data-arch-del="${esc(item.id)}">🗑</button>
              </div>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:34px;color:var(--text-muted);font-size:13px;">
              No archived reports yet. Click <strong>💾 Save Snapshot</strong>, <strong>🌐 Download .html</strong>, or <strong>🖨️ Print / Save PDF</strong> in the Studio to archive a snapshot here.
            </div>
          `}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     9. EVENT WIRING (WITH LIVE ZERO-REFLOW PREVIEW SYNC)
     ------------------------------------------------------------------------ */
  function syncPreviewInPlace(snap) {
    const paper = activeContainer?.querySelector('#pubLivePaperPreview');
    if (paper) paper.innerHTML = buildExecutiveDocumentInnerHtml(ui.draft, snap);
  }

  function wireEvents(ctx, snap) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-pub-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.pubTab; renderUI(ctx); });
    });

    // Top publish actions
    const runExport = async (kind) => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('lead:export_qbr', `Publish Executive Report (${kind.toUpperCase()})`)) return;
      const leaks = scanDraftForLeaks(ui.draft);
      if (leaks.length && ui.draft.track === 'customer') {
        ctx.toast(`⚠️ Blocked Track B export: scrub internal pattern(s) (${leaks[0]}) or switch to Track A Internal.`);
        return;
      }
      const liveSnap = collectLiveSnapshot();
      const htmlDoc = buildStandaloneHtmlFile(ui.draft, liveSnap);
      const mdDoc = buildMarkdownDocument(ui.draft, liveSnap);
      const baseName = `${slugify(ui.draft.title)}-${new Date().toISOString().slice(0, 10)}`;

      if (kind === 'pdf') {
        store.stats.pdfPrints++;
        await saveToArchive(ui.draft, liveSnap, htmlDoc, mdDoc);
        const res = printPdfFromHtml(htmlDoc, ui.draft.title);
        ctx.toast(res.ok ? '🖨️ Opened print-ready PDF dialog & archived snapshot!' : '📄 Pop-up blocked — downloaded standalone .html instead (open & press Ctrl+P to save PDF).');
      } else if (kind === 'html') {
        store.stats.htmlDownloads++;
        await saveToArchive(ui.draft, liveSnap, htmlDoc, mdDoc);
        downloadFile(htmlDoc, `${baseName}.html`, 'text/html');
        ctx.toast(`🌐 Downloaded standalone offline packet "${baseName}.html"!`);
      } else if (kind === 'md') {
        store.stats.mdDownloads++;
        await saveToArchive(ui.draft, liveSnap, htmlDoc, mdDoc);
        downloadFile(mdDoc, `${baseName}.md`, 'text/markdown');
        ctx.toast(`📝 Downloaded Markdown briefing "${baseName}.md"!`);
      } else {
        const saved = await saveToArchive(ui.draft, liveSnap, htmlDoc, mdDoc);
        ctx.toast(`💾 Archived snapshot ${saved.id} to OpsVault!`);
      }
      renderUI(ctx);
    };

    q('pubPrintPdfBtn')?.addEventListener('click', () => runExport('pdf'));
    q('pubExportHtmlBtn')?.addEventListener('click', () => runExport('html'));
    q('pubExportMdBtn')?.addEventListener('click', () => runExport('md'));
    q('pubArchiveNowBtn')?.addEventListener('click', () => runExport('archive'));

    // Template switcher
    activeContainer.querySelectorAll('[data-pub-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.draft = buildDraftFromTemplate(btn.dataset.pubTpl);
        ctx.toast(`Loaded template: ${TEMPLATES.find((t) => t.id === btn.dataset.pubTpl)?.name || 'Report'}`);
        renderUI(ctx);
      });
    });

    q('pubRefreshLiveBtn')?.addEventListener('click', () => {
      ctx.toast('🔄 Synced latest metrics from Hubs 1–8!');
      renderUI(ctx);
    });

    // Live text inputs -> instant preview update without losing cursor focus
    const bindLiveInput = (id, key) => {
      q(id)?.addEventListener('input', (e) => {
        ui.draft[key] = e.target.value;
        syncPreviewInPlace(snap);
      });
    };
    bindLiveInput('pubTitleInp', 'title');
    bindLiveInput('pubSubInp', 'subtitle');
    bindLiveInput('pubAcctInp', 'account');
    bindLiveInput('pubPeriodInp', 'period');
    bindLiveInput('pubAuthorInp', 'author');
    bindLiveInput('pubSummaryArea', 'summary');
    bindLiveInput('pubNotesArea', 'customNotes');

    q('pubThemeSel')?.addEventListener('change', (e) => { ui.draft.themeId = e.target.value; renderUI(ctx); });
    q('pubTrackSel')?.addEventListener('change', (e) => {
      ui.draft.track = e.target.value;
      ui.draft.classification = e.target.value === 'customer' ? 'CUSTOMER-SAFE' : 'INTERNAL ONLY';
      renderUI(ctx);
    });
    q('pubClassSel')?.addEventListener('change', (e) => { ui.draft.classification = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-pub-sec]').forEach((chk) => {
      chk.addEventListener('change', () => {
        ui.draft.sections[chk.dataset.pubSec] = chk.checked;
        syncPreviewInPlace(snap);
      });
    });

    q('pubAiDraftBtn')?.addEventListener('click', async () => {
      ui.aiBusy = true;
      renderUI(ctx);
      ui.draft.summary = await draftAiExecutiveSummary(ui.draft, collectLiveSnapshot());
      ui.aiBusy = false;
      ctx.toast('✨ Drafted polished executive summary from live OpsCommand metrics!');
      renderUI(ctx);
    });

    // Archive controls
    q('pubArchSearch')?.addEventListener('input', (e) => {
      ui.archiveSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#pubArchSearch');
        if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
      });
    });

    q('pubClearArchBtn')?.addEventListener('click', async () => {
      store.archive = [];
      await persist();
      ctx.toast('Cleared published report archive.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-arch-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = store.archive.find((a) => a.id === btn.dataset.archLoad);
        if (!hit?.draftSnapshot) return;
        ui.draft = JSON.parse(JSON.stringify(hit.draftSnapshot));
        ui.tab = 'studio';
        ctx.toast(`Loaded archived draft ${hit.id} into Studio.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-arch-html]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = store.archive.find((a) => a.id === btn.dataset.archHtml);
        if (hit?.htmlSnapshot) downloadFile(hit.htmlSnapshot, `${slugify(hit.title)}.html`, 'text/html');
      });
    });

    activeContainer.querySelectorAll('[data-arch-pdf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = store.archive.find((a) => a.id === btn.dataset.archPdf);
        if (hit?.htmlSnapshot) printPdfFromHtml(hit.htmlSnapshot, hit.title);
      });
    });

    activeContainer.querySelectorAll('[data-arch-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        store.archive = store.archive.filter((a) => a.id !== btn.dataset.archDel);
        await persist();
        ctx.toast('Deleted archived report.');
        renderUI(ctx);
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. GLOBAL API EXPOSURE & MODULE REGISTRATION
     ------------------------------------------------------------------------ */
  const OpsPublisher = {
    TEMPLATES,
    collectLiveSnapshot,
    buildStandaloneHtml: (tplId = 'qbr-exec') => buildStandaloneHtmlFile(buildDraftFromTemplate(tplId), collectLiveSnapshot()),
    buildMarkdown: (tplId = 'qbr-exec') => buildMarkdownDocument(buildDraftFromTemplate(tplId), collectLiveSnapshot()),
    listArchive: () => store.archive.slice(),
    scanLeaks: scanDraftForLeaks
  };
  window.OpsPublisher = OpsPublisher;

  hydrate();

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