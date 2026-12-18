/* ==========================================================================
   PART 40: OpsCommand 360 — Support Ops KPI & QBR Studio (Hub 6 Finale: 7/7)
   File: js/lead-kpi-scorecard.js
   Exposes: window.OpsQBR (Cross-Hub KPI Engine, Account Health & 6-Slide QBR)
   Registers: OpsModules.register('lead-kpi-scorecard', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '40')?.id) ||
    'lead-kpi-scorecard';
  const VAULT_NS = 'lead_kpi_scorecard';

  const TREND_MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const TREND_DATASETS = {
    sla_csat: {
      label: 'SLA Attainment (%) vs. CSAT (%)',
      seriesA: { name: 'SLA Attainment %', color: '#10b981', unit: '%', data: [96.2, 97.1, 97.8, 98.4, 98.9, 98.6] },
      seriesB: { name: 'CSAT Index %',     color: '#0ea5e9', unit: '%', data: [89.0, 91.2, 92.4, 93.8, 95.1, 94.6] }
    },
    mttr_deflect: {
      label: 'Mean MTTR (min) vs. KEDB Deflection (%)',
      seriesA: { name: 'P1/P2 MTTR (min)',    color: '#f59e0b', unit: 'm', data: [68, 61, 54, 47, 39, 34] },
      seriesB: { name: 'KEDB Deflection %',   color: '#8b5cf6', unit: '%', data: [14, 18, 22, 27, 31, 35] }
    },
    qa_hygiene: {
      label: 'Team QA Score (%) vs. Backlog Hygiene',
      seriesA: { name: '6-Dim QA Avg %',   color: '#06b6d4', unit: '%', data: [84, 86, 88, 90, 91, 92] },
      seriesB: { name: 'Backlog Hygiene',  color: '#ec4899', unit: '',  data: [62, 68, 74, 79, 83, 86] }
    }
  };

  /* ------------------------------------------------------------------------
     1. SEEDED TARGETS, ENTERPRISE ACCOUNT HEALTH & QBR DECK NARRATIVE
     ------------------------------------------------------------------------ */
  function buildDefaultTargets() {
    return {
      slaPct: 98.0,
      csatScore: 4.6,
      qaPct: 88,
      mttrMin: 45,
      deflectionPct: 28,
      fcrPct: 78
    };
  }

  function buildSeedAccounts() {
    return [
      {
        id: 'ACC-01',
        name: 'Acme FinTech Corp',
        tier: 'Enterprise 24/7',
        arrUsd: 420000,
        renewalDate: '2027-02-28',
        health: 74,
        slaPct: 97.4,
        csat: 4.5,
        openP0P1: 1,
        sponsor: 'Priya Nair (VP Payments)',
        owner: 'Dayanidhi',
        riskNote: 'Impacted by MIM-2026-01 HikariCP webhook 504 storm; zero payload loss preserved trust, requires PgBouncer CAPA-102 proof in QBR.',
        valueDelivered: '14m root-cause isolation via APM flamegraph, 15m war-room comms cadence, and zero dropped settlement webhooks.',
        qbrAsk: 'Present CHG-3004 HA PgBouncer reliability upgrade & dedicated webhook synthetic PoP.'
      },
      {
        id: 'ACC-02',
        name: 'Kinetix Health Systems',
        tier: 'Enterprise 24/7',
        arrUsd: 365000,
        renewalDate: '2027-03-31',
        health: 81,
        slaPct: 98.6,
        csat: 4.7,
        openP0P1: 1,
        sponsor: 'Dr. Elena Rostova (CIO)',
        owner: 'Bhavana',
        riskNote: 'New clinical hires hit Okta SCIM SAML 401 loop (#00491825); mitigated via kill-switch while permanent soft-fallback v3.9.2 ships.',
        valueDelivered: 'Zero disruption to active clinicians, instant flag rollback, and HIPAA-compliant SAML NameID onboarding guide.',
        qbrAsk: 'Highlight v3.9.2 IdP resilience + automated multi-IdP synthetic probes.'
      },
      {
        id: 'ACC-03',
        name: 'Nordic Freight Group',
        tier: 'Enterprise 24/7',
        arrUsd: 290000,
        renewalDate: '2027-01-31',
        health: 78,
        slaPct: 98.1,
        csat: 4.4,
        openP0P1: 1,
        sponsor: 'Henrik Lindqvist (Head of Ops)',
        owner: 'Misba',
        riskNote: 'Large UTF-8 CSV exports (>150k rows) hit Exit 137 OOMKilled (#00491764); renewal is 49 days out.',
        valueDelivered: 'Delivered KEDB KE-0044 chunked workaround same day and fast-tracked CHG-3003 streaming cursor upgrade.',
        qbrAsk: 'Demo 250k-row streaming CSV export live during January renewal executive review.'
      },
      {
        id: 'ACC-04',
        name: 'CloudScale Retail',
        tier: 'Premier Plus',
        arrUsd: 245000,
        renewalDate: '2027-05-15',
        health: 92,
        slaPct: 99.4,
        csat: 4.9,
        openP0P1: 0,
        sponsor: 'Marcus Vance (Dir. Platform)',
        owner: 'Misba',
        riskNote: 'Low risk — seasonal peak load triggered 429 bursts, resolved proactively via CAT-02 500 RPM burst quota.',
        valueDelivered: 'Zero peak-sale downtime, proactive Redis quota expansion, and exponential backoff SDK tuning.',
        qbrAsk: 'Position Enterprise 24/7 tier upsell (+$65k ARR) ahead of Q2 seasonal expansion.'
      },
      {
        id: 'ACC-05',
        name: 'Heritage Bancorp',
        tier: 'Enterprise 24/7',
        arrUsd: 310000,
        renewalDate: '2027-04-30',
        health: 86,
        slaPct: 99.1,
        csat: 4.6,
        openP0P1: 1,
        sponsor: 'Rohan Kulkarni (CISO)',
        owner: 'Bhavana',
        riskNote: 'Legacy Java 8 integration clients needed updated intermediate CA PEM bundle; awaiting customer InfoSec final sign-off.',
        valueDelivered: 'Retired TLS 1.2 CBC ciphers (CVE-2026-15402) and supplied keytool migration runbook.',
        qbrAsk: 'Share CycloneDX VEX security attestation from Part 29 & align on Java 17 migration date.'
      },
      {
        id: 'ACC-06',
        name: 'Vertex Logistics Ltd',
        tier: 'Premier Plus',
        arrUsd: 185000,
        renewalDate: '2027-06-30',
        health: 94,
        slaPct: 99.7,
        csat: 4.9,
        openP0P1: 0,
        sponsor: 'Claire Dubois (Finance Ops)',
        owner: 'Misba',
        riskNote: 'Healthy — duplicate Stripe proration invoice resolved with Credit Memo CAT-04 and permanent v4.6.1 idempotency fix.',
        valueDelivered: 'Rapid billing reconciliation and database UNIQUE constraint preventing recurrence.',
        qbrAsk: 'Invite Vertex Logistics as Q1 customer reference for Billing Reliability case study.'
      }
    ];
  }

  function buildSeedDeckMeta() {
    return {
      quarter: 'Q4 2026',
      presenter: 'Dayanidhi — Product Support Team Lead',
      execSummary: 'Support Operations delivered 98.6% Enterprise SLA attainment and 4.67 CSAT across $1.82M in managed ARR during Q4 2026—while cutting P1/P2 MTTR by 38% via Datadog APM correlation, 1-click kill-switches, and KEDB deflection.',
      roadmapQ1: [
        'Complete PgBouncer HA deployment (CHG-3004) & CI HikariCP pool guardrails to eliminate Tier-0 saturation events.',
        'Lift KEDB self-service deflection from 35% → 45% via Hub 7 In-Browser RAG Copilot & Dual-Track SOPs.',
        'Eliminate all Bus-Factor=1 skill silos across Okta SAML, Datadog APM, and K8s OOM diagnostics.',
        'Reclaim $14,800+ in idle SaaS licenses ahead of Q1 Salesforce & PagerDuty contract renewals.'
      ]
    };
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let targets = buildDefaultTargets();
  let accounts = buildSeedAccounts();
  let deckMeta = buildSeedDeckMeta();

  const ui = {
    tab: 'scorecard', // 'scorecard' | 'accounts' | 'deck' | 'roi'
    period: 'Q4 2026', // 'Q4 2026' | 'Q3 2026' | 'YTD 2026'
    trendKey: 'sla_csat',
    selectedAccId: 'ACC-01',
    slideIdx: 0,
    // ROI Modeler state
    roiHourlyCost: 65,
    roiTargetDeflectPct: 42,
    roiMonthlyTickets: 240,
    roiNewHireAnnualUsd: 82000,
    roiAddHeadcount: 1,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (qbr- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('qbr-styles')) return;
    const style = document.createElement('style');
    style.id = 'qbr-styles';
    style.textContent = `
      .qbr-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .qbr-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .qbr-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .qbr-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .qbr-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .qbr-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .qbr-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .qbr-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .qbr-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .qbr-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .qbr-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .qbr-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .qbr-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .qbr-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .qbr-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .qbr-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .qbr-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .qbr-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .qbr-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .qbr-workbench { display: grid; grid-template-columns: 350px minmax(0, 1fr); gap: 18px; align-items: start; }
      .qbr-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; }
      .qbr-kpi-tile {
        padding: 14px 16px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 6px;
      }

      /* SVG Trend Chart */
      .qbr-svg-wrap {
        padding: 12px; border-radius: 14px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); overflow-x: auto;
      }
      .qbr-svg { width: 100%; min-width: 560px; height: 215px; display: block; overflow: visible; }

      /* Account Cards */
      .qbr-acc-item {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        cursor: pointer; display: flex; flex-direction: column; gap: 5px;
        transition: transform 160ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .qbr-acc-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .qbr-acc-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .qbr-acc-item.h-warn { border-left-color: var(--status-warn); }
      .qbr-acc-item.h-crit { border-left-color: var(--status-crit); }

      /* Interactive QBR Slide Stage */
      .qbr-slide-stage {
        min-height: 360px; padding: 28px 32px; border-radius: 18px;
        background: linear-gradient(145deg, var(--bg-elevated), var(--bg-input));
        border: 1px solid var(--border-strong); box-shadow: var(--shadow-md), var(--glass-rim);
        display: flex; flex-direction: column; justify-content: space-between; gap: 18px;
      }
      .qbr-slide-pills { display: flex; flex-wrap: wrap; gap: 6px; }
      .qbr-slide-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; }
      .qbr-slide-box {
        padding: 14px 16px; border-radius: 13px; background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }

      .qbr-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .qbr-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .qbr-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
      .qbr-input, .qbr-select, .qbr-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .qbr-textarea { min-height: 78px; resize: vertical; line-height: 1.55; }
      .qbr-input:focus, .qbr-select:focus, .qbr-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .qbr-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .qbr-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .qbr-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .qbr-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .qbr-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .qbr-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .qbr-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .qbr-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .qbr-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .qbr-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .qbr-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1020px) {
        .qbr-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .qbr-wrap { gap: 14px; }
        .qbr-header { padding: 16px; }
        .qbr-header h2 { font-size: 17px; }
        .qbr-toolbar { width: 100%; }
        .qbr-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .qbr-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .qbr-stat { padding: 13px 14px; }
        .qbr-stat-val { font-size: 19px; }
        .qbr-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .qbr-tabs::-webkit-scrollbar { display: none; }
        .qbr-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .qbr-split { grid-template-columns: 1fr; }
        .qbr-slide-stage { padding: 18px; min-height: 290px; }
        .qbr-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. CROSS-HUB LIVE KPI ENGINE, SVG CHART & QBR DECK BUILDER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function gatherKpiSnapshot() {
    const periodDelta = ui.period === 'Q3 2026' ? -0.9 : ui.period === 'YTD 2026' ? -0.3 : 0;

    // Live cross-hub pulls with reliable baselines
    const qaSum = window.OpsQA?.getSummary?.('ALL');
    const qaPct = qaSum && qaSum.count ? qaSum.avgPct : 92;

    const kedbList = window.OpsKEDB?.list?.() || [];
    const totalDeflections = kedbList.reduce((a, e) => a + Number(e.deflections || 0), 0) || 63;
    const deflectionPct = Math.min(60, Math.max(15, Math.round((totalDeflections / 180) * 100 + periodDelta * 4)));
    const deflectedHours = Number(((totalDeflections * 35) / 60).toFixed(1));

    const dora = window.OpsDeploys?.getDora?.();
    const mttrMin = Math.max(12, Math.round((dora?.mttrMin ?? 34) - periodDelta * 9));

    const backlogM = window.OpsBacklog?.getMetrics?.();
    const backlogHygiene = backlogM ? backlogM.healthScore : 84;
    const pingPongCnt = backlogM ? backlogM.pingPongList.length : 3;

    const itamSum = window.OpsITAM?.getSummary?.();
    const reclaimableSaasUsd = itamSum ? itamSum.reclaimableUsd : 14820;
    const realizedSaasUsd = itamSum ? itamSum.realizedSavingsUsd : 4950;

    const busFactor = window.OpsCoaching?.getBusFactorRisks?.();
    const skillReadinessPct = busFactor ? busFactor.readinessPct : Math.round((qaPct + 80) / 2);
    const busRisks = busFactor ? busFactor.risks.length : 2;

    const openKev = window.OpsSecurity?.getOpenKev?.()?.length ?? 2;
    const frozenSlos = window.OpsSLO?.getFrozenServices?.()?.length ?? 1;

    const totalArr = accounts.reduce((a, b) => a + Number(b.arrUsd || 0), 0);
    const avgHealth = Math.round(accounts.reduce((a, b) => a + Number(b.health || 0), 0) / Math.max(1, accounts.length));
    const avgSla = Number(((accounts.reduce((a, b) => a + Number(b.slaPct || 98), 0) / Math.max(1, accounts.length)) + periodDelta * 0.5).toFixed(1));
    const avgCsat = Number(((accounts.reduce((a, b) => a + Number(b.csat || 4.6), 0) / Math.max(1, accounts.length)) + periodDelta * 0.12).toFixed(2));
    const fcrPct = Math.max(60, Math.min(98, Math.round(avgSla * 0.82 + periodDelta * 2)));
    const atRiskArr = accounts.filter((a) => a.health < 80).reduce((s, a) => s + Number(a.arrUsd || 0), 0);

    return {
      period: ui.period,
      avgSla,
      avgCsat,
      qaPct,
      mttrMin,
      deflectionPct,
      totalDeflections,
      deflectedHours,
      fcrPct,
      backlogHygiene,
      pingPongCnt,
      reclaimableSaasUsd,
      realizedSaasUsd,
      skillReadinessPct,
      busRisks,
      openKev,
      frozenSlos,
      totalArr,
      avgHealth,
      atRiskArr
    };
  }

  function buildTrendSvg(dataset) {
    const w = 620;
    const h = 198;
    const padL = 36;
    const padR = 24;
    const padT = 20;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const allVals = [...dataset.seriesA.data, ...dataset.seriesB.data];
    const minV = Math.floor(Math.min(...allVals) * 0.85);
    const maxV = Math.ceil(Math.max(...allVals) * 1.08);
    const span = Math.max(1, maxV - minV);

    const toCoords = (arr) => arr.map((v, i) => {
      const x = padL + (i / Math.max(1, arr.length - 1)) * plotW;
      const y = padT + plotH - ((v - minV) / span) * plotH;
      return [Number(x.toFixed(1)), Number(y.toFixed(1)), v];
    });

    const ptsA = toCoords(dataset.seriesA.data);
    const ptsB = toCoords(dataset.seriesB.data);
    const pathD = (pts) => pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');

    const gridLines = [0, 0.33, 0.66, 1].map((r) => {
      const y = (padT + plotH * (1 - r)).toFixed(1);
      const lbl = Math.round(minV + span * r);
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="currentColor" stroke-opacity="0.10" stroke-dasharray="3 4" />
        <text x="${padL - 7}" y="${Number(y) + 3}" text-anchor="end" fill="currentColor" opacity="0.55" font-size="10" font-family="monospace">${lbl}</text>
      `;
    }).join('');

    const xLabels = TREND_MONTHS.map((m, i) => {
      const x = padL + (i / (TREND_MONTHS.length - 1)) * plotW;
      return `<text x="${x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="currentColor" opacity="0.65" font-size="10.5" font-family="monospace" font-weight="700">${m}</text>`;
    }).join('');

    const dots = (pts, color, unit) => pts.map(([x, y, v]) => `
      <circle cx="${x}" cy="${y}" r="4.2" fill="${color}" stroke="#0f172a" stroke-width="1.5" />
      <text x="${x}" y="${y - 8}" text-anchor="middle" fill="${color}" font-size="9.5" font-family="monospace" font-weight="700">${v}${unit}</text>
    `).join('');

    return `
      <svg class="qbr-svg" viewBox="0 0 ${w} ${h}" aria-label="${escapeHtml(dataset.label)}">
        ${gridLines}
        ${xLabels}
        <path d="${pathD(ptsA)}" fill="none" stroke="${dataset.seriesA.color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
        <path d="${pathD(ptsB)}" fill="none" stroke="${dataset.seriesB.color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="6 3" />
        ${dots(ptsA, dataset.seriesA.color, dataset.seriesA.unit)}
        ${dots(ptsB, dataset.seriesB.color, dataset.seriesB.unit)}
      </svg>
    `;
  }

  function buildQbrSlides(k) {
    const annualDeflectVal = Math.round(k.deflectedHours * ui.roiHourlyCost * 4);
    const totalFinValue = annualDeflectVal + k.reclaimableSaasUsd + k.realizedSaasUsd + 24000;

    return [
      {
        num: 1,
        title: `${deckMeta.quarter} Support Operations Executive Summary`,
        subtitle: `Presented by ${deckMeta.presenter} • OpsCommand 360 Governance`,
        body: `
          <div style="font-size:14px;line-height:1.65;color:var(--text-primary);padding:14px 16px;border-radius:12px;background:var(--bg-surface);border-left:4px solid var(--accent-primary);">
            ${escapeHtml(deckMeta.execSummary)}
          </div>
          <div class="qbr-slide-grid">
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">ENTERPRISE SLA</small><div style="font-size:28px;font-weight:900;color:var(--status-ok);margin-top:4px;">${k.avgSla}%</div><div style="font-size:11.5px;color:var(--text-secondary);">Target ≥ ${targets.slaPct}%</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">CUSTOMER CSAT</small><div style="font-size:28px;font-weight:900;color:var(--accent-primary);margin-top:4px;">${k.avgCsat} / 5.0</div><div style="font-size:11.5px;color:var(--text-secondary);">Target ≥ ${targets.csatScore}</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">MANAGED ARR</small><div style="font-size:28px;font-weight:900;margin-top:4px;">$${(k.totalArr / 1000000).toFixed(2)}M</div><div style="font-size:11.5px;color:var(--text-secondary);">${accounts.length} strategic accounts</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">6-DIM QA SCORE</small><div style="font-size:28px;font-weight:900;color:var(--status-ok);margin-top:4px;">${k.qaPct}%</div><div style="font-size:11.5px;color:var(--text-secondary);">Target ≥ ${targets.qaPct}%</div></div>
          </div>
        `
      },
      {
        num: 2,
        title: 'Reliability, SLO Governance & Incident Recovery',
        subtitle: 'Integrated Hub 3 Datadog Observability & Hub 4 MIM / CAB Posture',
        body: `
          <div class="qbr-slide-grid">
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">MEAN RECOVERY (MTTR)</small><div style="font-size:28px;font-weight:900;color:var(--status-ok);margin-top:4px;">${k.mttrMin} min</div><div style="font-size:11.5px;color:var(--text-secondary);">${(() => { const d = Math.round(((targets.mttrMin - k.mttrMin) / Math.max(1, targets.mttrMin)) * 100); return d >= 0 ? `${d}% under ${targets.mttrMin}m goal (DORA ${k.mttrMin <= 60 ? 'Elite' : 'Target'})` : `${Math.abs(d)}% over cap`; })()}</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">SLO FREEZE GATES</small><div style="font-size:28px;font-weight:900;color:${k.frozenSlos ? 'var(--status-warn)' : 'var(--status-ok)'};margin-top:4px;">${k.frozenSlos} active</div><div style="font-size:11.5px;color:var(--text-secondary);">Blocked risky feature deploys</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">ACTIVE CISA KEV</small><div style="font-size:28px;font-weight:900;color:${k.openKev ? 'var(--status-crit)' : 'var(--status-ok)'};margin-top:4px;">${k.openKev} mitigated</div><div style="font-size:11.5px;color:var(--text-secondary);">WAF &amp; Patch RFCs queued</div></div>
          </div>
          <ul style="margin:0;padding-left:20px;font-size:13.5px;line-height:1.7;color:var(--text-secondary);">
            <li><strong>MIM-2026-01 (HikariCP 504 Storm):</strong> Contained via runtime kill-switch + Emergency RFC CHG-3001 with <strong>zero dropped customer payloads</strong>.</li>
            <li><strong>Okta SCIM 401 &amp; CSV OOM:</strong> Rapidly neutralized via KEDB KE-0043/KE-0044 and scheduled permanent fixes (CHG-3002 &amp; CHG-3003).</li>
          </ul>
        `
      },
      {
        num: 3,
        title: 'Enterprise Account Health & Renewal Risk Watch',
        subtitle: `Portfolio Health Average: ${k.avgHealth}/100 • At-Risk ARR (<80 Health): $${k.atRiskArr.toLocaleString()}`,
        body: `
          <div class="qbr-slide-grid">
            ${accounts.slice(0, 4).map((a) => `
              <div class="qbr-slide-box" style="border-left:4px solid ${a.health >= 85 ? 'var(--status-ok)' : a.health >= 78 ? 'var(--status-warn)' : 'var(--status-crit)'};">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                  <strong style="font-size:13.5px;">${escapeHtml(a.name)}</strong>
                  <span class="qbr-badge ${a.health >= 85 ? 'qbr-b-ok' : 'qbr-b-warn'}">${a.health}/100</span>
                </div>
                <div style="font-size:11.5px;font-family:var(--font-mono);color:var(--text-muted);margin-bottom:4px;">$${a.arrUsd.toLocaleString()} ARR • Renews ${escapeHtml(a.renewalDate)}</div>
                <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(a.qbrAsk)}</div>
              </div>
            `).join('')}
          </div>
        `
      },
      {
        num: 4,
        title: 'Knowledge Deflection, ITAM FinOps & Support ROI',
        subtitle: `Est. Annualized Value Delivered: $${totalFinValue.toLocaleString()}`,
        body: `
          <div class="qbr-slide-grid">
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">KEDB DEFLECTIONS</small><div style="font-size:28px;font-weight:900;color:var(--accent-primary);margin-top:4px;">${k.totalDeflections} (${k.deflectionPct}%)</div><div style="font-size:11.5px;color:var(--text-secondary);">${k.deflectedHours} engineering hrs saved</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">SAAS WASTE IDENTIFIED</small><div style="font-size:28px;font-weight:900;color:var(--status-ok);margin-top:4px;">$${(k.reclaimableSaasUsd + k.realizedSaasUsd).toLocaleString()}</div><div style="font-size:11.5px;color:var(--text-secondary);">Part 32 ITAM seat reclamation</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">SLA CREDITS AVOIDED</small><div style="font-size:28px;font-weight:900;color:var(--status-ok);margin-top:4px;">$${Math.round(accounts.reduce((s, a) => s + (Number(a.slaPct || 0) >= 98 ? Number(a.arrUsd || 0) * 0.015 : 0), 0)).toLocaleString()}</div><div style="font-size:11.5px;color:var(--text-secondary);">Protected across ${accounts.filter((a) => Number(a.slaPct || 0) >= 98).length} SLA-compliant accounts</div></div>
          </div>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
            Linking Part 24 Problem Management directly into Part 25 KEDB turned recurring incidents into instant customer-safe deflections, while Part 32 ITAM surfaced immediate pre-renewal SaaS savings.
          </div>
        `
      },
      {
        num: 5,
        title: 'Team Quality, Backlog Hygiene & Skill Cross-Training',
        subtitle: 'Dayanidhi, Misba & Bhavana — Bengaluru Support Operations Pod',
        body: `
          <div class="qbr-slide-grid">
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">6-DIM QA AVERAGE</small><div style="font-size:28px;font-weight:900;color:var(--status-ok);margin-top:4px;">${k.qaPct}%</div><div style="font-size:11.5px;color:var(--text-secondary);">Calibration IRR ≥ 90%</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">BACKLOG HYGIENE</small><div style="font-size:28px;font-weight:900;color:var(--accent-primary);margin-top:4px;">${k.backlogHygiene}/100</div><div style="font-size:11.5px;color:var(--text-secondary);">${k.pingPongCnt} ping-pong cases targeted</div></div>
            <div class="qbr-slide-box"><small style="color:var(--text-muted);font-weight:700;">SKILL READINESS</small><div style="font-size:28px;font-weight:900;color:var(--status-warn);margin-top:4px;">${k.skillReadinessPct}%</div><div style="font-size:11.5px;color:var(--text-secondary);">${k.busRisks} Bus-Factor=1 silos closing</div></div>
          </div>
          <div style="font-size:13px;color:var(--text-secondary);line-height:1.6;">
            Active peer shadowing pairs (Misba ↔ Bhavana across Datadog APM/K8s and Okta SAML/CVE) plus balanced Follow-the-Sun on-call rotation protect team sustainability.
          </div>
        `
      },
      {
        num: 6,
        title: 'Q1 2027 Strategic Roadmap & Leadership Asks',
        subtitle: 'Scaling Proactive Reliability, RAG Deflection & Zero-Silo Coverage',
        body: `
          <div style="display:flex;flex-direction:column;gap:9px;">
            ${(deckMeta.roadmapQ1 || []).map((item, i) => `
              <div style="padding:11px 14px;border-radius:11px;background:var(--bg-surface);border:1px solid var(--border-subtle);display:flex;gap:10px;align-items:center;font-size:13.5px;">
                <span class="qbr-badge qbr-b-ai">Q1 #${i + 1}</span>
                <span>${escapeHtml(item)}</span>
              </div>
            `).join('')}
          </div>
        `
      }
    ];
  }

  function buildQbrMarkdown(k) {
    return [
      `# Support Operations Quarterly Business Review (${deckMeta.quarter})`,
      `**Presenter:** ${deckMeta.presenter} | **Generated:** ${new Date().toLocaleDateString()}`,
      ``,
      `## 1. Executive Summary`,
      deckMeta.execSummary,
      ``,
      `## 2. North-Star KPI Scorecard`,
      `| Metric | Actual (${k.period}) | Target | Status |`,
      `|---|---|---|---|`,
      `| Enterprise SLA Attainment | **${k.avgSla}%** | ≥ ${targets.slaPct}% | ${k.avgSla >= targets.slaPct ? 'ON TARGET' : 'WATCH'} |`,
      `| Customer CSAT | **${k.avgCsat} / 5.0** | ≥ ${targets.csatScore} | ${k.avgCsat >= targets.csatScore ? 'ON TARGET' : 'WATCH'} |`,
      `| 6-Dimension QA Average | **${k.qaPct}%** | ≥ ${targets.qaPct}% | ${k.qaPct >= targets.qaPct ? 'ON TARGET' : 'WATCH'} |`,
      `| Mean Time to Recovery (MTTR) | **${k.mttrMin} min** | ≤ ${targets.mttrMin} min | ${k.mttrMin <= targets.mttrMin ? 'ELITE' : 'WATCH'} |`,
      `| KEDB Ticket Deflection | **${k.deflectionPct}%** (${k.totalDeflections} tickets) | ≥ ${targets.deflectionPct}% | ${k.deflectionPct >= targets.deflectionPct ? 'ON TARGET' : 'GROW'} |`,
      `| Backlog Hygiene Score | **${k.backlogHygiene}/100** | ≥ 80/100 | ${k.backlogHygiene >= 80 ? 'HEALTHY' : 'GROOMING'} |`,
      ``,
      `## 3. Enterprise Account Health ($${(k.totalArr / 1000000).toFixed(2)}M Managed ARR)`,
      ...accounts.map((a) => `- **${a.name}** ($${a.arrUsd.toLocaleString()} ARR | Health **${a.health}/100** | Renews ${a.renewalDate}): ${a.riskNote} _QBR Ask: ${a.qbrAsk}_`),
      ``,
      `## 4. Q1 2027 Strategic Priorities`,
      ...(deckMeta.roadmapQ1 || []).map((r, i) => `${i + 1}. ${r}`)
    ].join('\n');
  }

  function openPrintableDeck(k) {
    const win = window.open('', '_blank', 'width=1024,height=760');
    if (!win) return false;
    const slides = buildQbrSlides(k);
    win.document.write(`<!DOCTYPE html><html><head><title>OpsCommand 360 — ${escapeHtml(deckMeta.quarter)} QBR Deck</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 0; padding: 24px; background: #f8fafc; }
        .slide { background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 28px 34px; margin-bottom: 24px; page-break-after: always; }
        h1 { margin: 0 0 6px; font-size: 22px; color: #0284c7; }
        .sub { color: #475569; font-size: 13px; margin-bottom: 18px; }
        .qbr-slide-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin: 14px 0; }
        .qbr-slide-box { border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; background: #f8fafc; }
        .qbr-badge { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 11px; font-weight: 700; background: #e0f2fe; color: #0369a1; }
      </style></head><body>
      ${slides.map((s) => `<section class="slide"><h1>${s.num}. ${escapeHtml(s.title)}</h1><div class="sub">${escapeHtml(s.subtitle)}</div>${s.body}</section>`).join('')}
      <script>window.print();</script></body></html>`);
    win.document.close();
    return true;
  }

  /* ------------------------------------------------------------------------
     4. VAULT PERSISTENCE & GLOBAL API: window.OpsQBR
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('qbr_state_v1');
        if (saved) {
          if (saved.targets) targets = { ...buildDefaultTargets(), ...saved.targets };
          if (Array.isArray(saved.accounts) && saved.accounts.length) accounts = saved.accounts;
          if (saved.deckMeta) deckMeta = { ...buildSeedDeckMeta(), ...saved.deckMeta };
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('qbr_state_v1', { targets, accounts, deckMeta }, { pinned: true });
    }
    window.OpsBus?.emit('qbr:updated', { quarter: deckMeta.quarter, avgHealth: gatherKpiSnapshot().avgHealth });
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

  const OpsQBR = {
    async ready() { await hydrate(); return { targets, accounts, kpis: gatherKpiSnapshot() }; },
    getKpiSnapshot: gatherKpiSnapshot,
    listAccounts: () => accounts.slice(),
    buildQbrMarkdown: () => buildQbrMarkdown(gatherKpiSnapshot())
  };
  window.OpsQBR = OpsQBR;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([
      hydrate(),
      window.OpsQA?.ready?.(),
      window.OpsKEDB?.ready?.(),
      window.OpsDeploys?.ready?.(),
      window.OpsBacklog?.ready?.(),
      window.OpsITAM?.ready?.(),
      window.OpsCoaching?.ready?.(),
      window.OpsSecurity?.ready?.(),
      window.OpsSLO?.ready?.(),
      window.OpsTickets?.ready?.()
    ].filter(Boolean));
    if (!activeContainer) return;

    const k = gatherKpiSnapshot();
    let activeAcc = accounts.find((a) => a.id === ui.selectedAccId) || accounts[0];
    if (activeAcc) ui.selectedAccId = activeAcc.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('ticket:bulk_actions'));

    activeContainer.innerHTML = `
      <div class="qbr-wrap">
        <!-- HEADER -->
        <section class="qbr-header">
          <div>
            <h2>
              🏆 Support Ops KPI &amp; Executive QBR Studio
              <span class="qbr-badge qbr-b-ok">HUB 6 • 7/7 COMPLETE</span>
              <span class="qbr-badge qbr-b-info">$${(k.totalArr / 1000000).toFixed(2)}M MANAGED ARR</span>
            </h2>
            <p>Synthesize live Hubs 2–6 telemetry into board-ready KPI scorecards, enterprise renewal QBR decks, and support ROI business cases.</p>
          </div>
          <div class="qbr-toolbar">
            <select id="qbrPeriodSel" class="qbr-select" style="width:auto;padding:7px 11px;font-size:12.5px;">
              ${['Q4 2026', 'Q3 2026', 'YTD 2026'].map((p) => `<option value="${p}" ${ui.period === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
            <button type="button" class="btn-secondary" id="qbrExportCsvBtn">⬇ KPI .csv</button>
            <button type="button" class="btn-secondary" id="qbrExportMdBtn">⬇ QBR Deck .md</button>
            <button type="button" class="btn-primary" id="qbrAiExecBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Drafting QBR...' : '🤖 AI VP/Board QBR Brief'}
            </button>
          </div>
        </section>

        <!-- TOP KPI STRIP -->
        <section class="qbr-stats">
          <div class="qbr-stat">
            <div class="qbr-stat-lbl">Enterprise SLA Attainment</div>
            <div class="qbr-stat-val" style="color:${k.avgSla >= targets.slaPct ? 'var(--status-ok)' : 'var(--status-warn)'};">${k.avgSla}%</div>
            <div class="qbr-stat-sub">Target ≥ ${targets.slaPct}% • ${k.fcrPct}% FCR</div>
          </div>
          <div class="qbr-stat">
            <div class="qbr-stat-lbl">Customer CSAT &amp; Health</div>
            <div class="qbr-stat-val" style="color:${k.avgCsat >= targets.csatScore ? 'var(--status-ok)' : 'var(--status-warn)'};">${k.avgCsat} / 5.0</div>
            <div class="qbr-stat-sub">Portfolio Health: <strong>${k.avgHealth}/100</strong></div>
          </div>
          <div class="qbr-stat">
            <div class="qbr-stat-lbl">QA Quality &amp; MTTR</div>
            <div class="qbr-stat-val" style="color:var(--accent-primary);">${k.qaPct}% • ${k.mttrMin}m</div>
            <div class="qbr-stat-sub">Target QA ≥ ${targets.qaPct}% • MTTR ≤ ${targets.mttrMin}m</div>
          </div>
          <div class="qbr-stat">
            <div class="qbr-stat-lbl">KEDB Deflection &amp; FinOps</div>
            <div class="qbr-stat-val" style="color:var(--status-ok);">${k.deflectionPct}% • $${Math.round((k.reclaimableSaasUsd + k.realizedSaasUsd) / 1000)}k</div>
            <div class="qbr-stat-sub">${k.totalDeflections} tickets deflected (${k.deflectedHours}h)</div>
          </div>
        </section>

        <!-- AI EXECUTIVE QBR OUTPUT -->
        ${ui.aiBrief ? `
          <section class="qbr-card">
            <div class="qbr-card-head">
              <span>🤖 AI Executive QBR Narrative &amp; Board Talking Points <span class="qbr-badge qbr-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="qbr-mini-btn" id="qbrCopyAiBtn">📋 Copy</button>
                <button type="button" class="qbr-mini-btn" id="qbrApplyAiSummaryBtn" ${isReadOnly ? 'disabled' : ''}>↙ Use in Slide 1</button>
                <button type="button" class="qbr-mini-btn" id="qbrCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="qbr-card-body">
              <div class="qbr-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="qbr-tabs">
          <button type="button" class="qbr-tab ${ui.tab === 'scorecard' ? 'active' : ''}" data-qbr-tab="scorecard">📊 North-Star KPIs &amp; Trends</button>
          <button type="button" class="qbr-tab ${ui.tab === 'accounts' ? 'active' : ''}" data-qbr-tab="accounts">🏢 Enterprise Account QBRs (${accounts.length})</button>
          <button type="button" class="qbr-tab ${ui.tab === 'deck' ? 'active' : ''}" data-qbr-tab="deck">🎞️ 6-Slide QBR Deck</button>
          <button type="button" class="qbr-tab ${ui.tab === 'roi' ? 'active' : ''}" data-qbr-tab="roi">💰 Support ROI &amp; Q1 Case</button>
        </div>

        ${ui.tab === 'scorecard' ? renderScorecardTab(k, isReadOnly) : ''}
        ${ui.tab === 'accounts' ? renderAccountsTab(activeAcc, isReadOnly) : ''}
        ${ui.tab === 'deck' ? renderDeckTab(k, isReadOnly) : ''}
        ${ui.tab === 'roi' ? renderRoiTab(k) : ''}
      </div>
    `;

    wireEvents(ctx, k, activeAcc, user, isReadOnly);
  }

  function renderScorecardTab(k, isReadOnly) {
    const ds = TREND_DATASETS[ui.trendKey] || TREND_DATASETS.sla_csat;
    const northStars = [
      { label: 'Enterprise SLA Attainment', actual: `${k.avgSla}%`, target: `≥ ${targets.slaPct}%`, ok: k.avgSla >= targets.slaPct, pct: k.avgSla, source: 'Hub 2 SLAs' },
      { label: 'Customer Satisfaction (CSAT)', actual: `${k.avgCsat} / 5.0`, target: `≥ ${targets.csatScore}`, ok: k.avgCsat >= targets.csatScore, pct: Math.round((k.avgCsat / 5) * 100), source: 'Part 14 CSAT' },
      { label: '6-Dimension QA Average', actual: `${k.qaPct}%`, target: `≥ ${targets.qaPct}%`, ok: k.qaPct >= targets.qaPct, pct: k.qaPct, source: 'Part 36 QA' },
      { label: 'Mean Time to Recovery (MTTR)', actual: `${k.mttrMin} min`, target: `≤ ${targets.mttrMin} min`, ok: k.mttrMin <= targets.mttrMin, pct: Math.min(100, Math.round((targets.mttrMin / Math.max(10, k.mttrMin)) * 85)), source: 'Part 23/28' },
      { label: 'KEDB Self-Service Deflection', actual: `${k.deflectionPct}%`, target: `≥ ${targets.deflectionPct}%`, ok: k.deflectionPct >= targets.deflectionPct, pct: Math.min(100, k.deflectionPct * 2), source: 'Part 25 KEDB' },
      { label: 'Backlog & Ping-Pong Hygiene', actual: `${k.backlogHygiene}/100`, target: '≥ 80/100', ok: k.backlogHygiene >= 80, pct: k.backlogHygiene, source: 'Part 39 Groomer' }
    ];

    return `
      <!-- 6-MONTH DUAL-SERIES SVG TREND -->
      <section class="qbr-card">
        <div class="qbr-card-head">
          <span>📈 6-Month Support Operations Trajectory (${escapeHtml(ds.label)})</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${Object.entries(TREND_DATASETS).map(([key, item]) => `
              <button type="button" class="qbr-mini-btn" style="padding:5px 10px;font-size:11.5px;${ui.trendKey === key ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-trend-k="${key}">
                ${key === 'sla_csat' ? 'SLA & CSAT' : key === 'mttr_deflect' ? 'MTTR & Deflect' : 'QA & Hygiene'}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="qbr-card-body">
          <div class="qbr-svg-wrap">
            ${buildTrendSvg(ds)}
          </div>
          <div style="display:flex;gap:16px;flex-wrap:wrap;font-family:var(--font-mono);font-size:11.5px;">
            <span style="color:${ds.seriesA.color};font-weight:700;">━━ ${escapeHtml(ds.seriesA.name)}</span>
            <span style="color:${ds.seriesB.color};font-weight:700;">┄┄ ${escapeHtml(ds.seriesB.name)}</span>
          </div>
        </div>
      </section>

      <!-- NORTH-STAR GOAL ATTAINMENT GRID -->
      <div class="qbr-kpi-grid">
        ${northStars.map((n) => `
          <div class="qbr-kpi-tile">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">${escapeHtml(n.source)}</span>
              <span class="qbr-badge ${n.ok ? 'qbr-b-ok' : 'qbr-b-warn'}" style="font-size:10px;padding:1px 6px;">${n.ok ? '✓ ON TARGET' : '⚠️ WATCH'}</span>
            </div>
            <strong style="font-size:13px;">${escapeHtml(n.label)}</strong>
            <div style="display:flex;justify-content:space-between;align-items:baseline;font-family:var(--font-mono);">
              <strong style="font-size:21px;color:${n.ok ? 'var(--status-ok)' : 'var(--status-warn)'};">${n.actual}</strong>
              <span style="font-size:11px;color:var(--text-muted);">Goal: ${n.target}</span>
            </div>
            <div class="qbr-bar-track"><div class="qbr-bar-fill" style="width:${Math.min(100, n.pct)}%;background:${n.ok ? 'var(--status-ok)' : 'var(--status-warn)'};"></div></div>
          </div>
        `).join('')}
      </div>

      <!-- EDITABLE EXECUTIVE TARGET THRESHOLDS -->
      <section class="qbr-card">
        <div class="qbr-card-head">
          <span>🎯 Executive KPI Target Thresholds (${escapeHtml(ui.period)})</span>
          <button type="button" class="qbr-mini-btn" id="qbrResetAllBtn" ${isReadOnly ? 'disabled' : ''}>↺ Reset Defaults</button>
        </div>
        <div class="qbr-card-body">
          <div class="qbr-form-grid">
            <div><label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">SLA Target (%)</label><input type="number" step="0.1" id="qbrTgtSla" class="qbr-input" value="${targets.slaPct}" ${isReadOnly ? 'readonly' : ''} /></div>
            <div><label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">CSAT Target (/5)</label><input type="number" step="0.1" id="qbrTgtCsat" class="qbr-input" value="${targets.csatScore}" ${isReadOnly ? 'readonly' : ''} /></div>
            <div><label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">QA Target (%)</label><input type="number" id="qbrTgtQa" class="qbr-input" value="${targets.qaPct}" ${isReadOnly ? 'readonly' : ''} /></div>
            <div><label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">MTTR Cap (min)</label><input type="number" id="qbrTgtMttr" class="qbr-input" value="${targets.mttrMin}" ${isReadOnly ? 'readonly' : ''} /></div>
            <div><label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Deflection (%)</label><input type="number" id="qbrTgtDef" class="qbr-input" value="${targets.deflectionPct}" ${isReadOnly ? 'readonly' : ''} /></div>
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <button type="button" class="btn-primary" id="qbrSaveTargetsBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save KPI Targets</button>
          </div>
        </div>
      </section>
    `;
  }

  function renderAccountsTab(activeAcc, isReadOnly) {
    return `
      <div class="qbr-workbench">
        <!-- LEFT: ENTERPRISE ACCOUNT PORTFOLIO -->
        <aside class="qbr-card">
          <div class="qbr-card-head">
            <span>🏢 Enterprise Accounts (${accounts.length})</span>
            <span class="qbr-badge qbr-b-info">Sorted by Health</span>
          </div>
          <div class="qbr-card-body" style="gap:9px;">
            ${accounts.slice().sort((a, b) => a.health - b.health).map((a) => {
              const hCls = a.health < 78 ? 'h-crit' : a.health < 85 ? 'h-warn' : '';
              const bCls = a.health >= 85 ? 'qbr-b-ok' : a.health >= 78 ? 'qbr-b-warn' : 'qbr-b-crit';
              return `
                <div class="qbr-acc-item ${hCls} ${activeAcc && a.id === activeAcc.id ? 'active' : ''}" data-pick-acc="${escapeHtml(a.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                    <strong style="font-size:13.5px;">${escapeHtml(a.name)}</strong>
                    <span class="qbr-badge ${bCls}" style="font-size:10px;padding:2px 7px;">${a.health}/100</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--text-secondary);display:flex;justify-content:space-between;font-family:var(--font-mono);">
                    <span>$${a.arrUsd.toLocaleString()} ARR</span>
                    <span>Renews ${escapeHtml(a.renewalDate)}</span>
                  </div>
                  <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;">
                    <span>SLA ${a.slaPct}% • CSAT ${a.csat}</span>
                    <span>👤 ${escapeHtml(a.owner)}</span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </aside>

        <!-- RIGHT: ACCOUNT QBR STUDIO -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeAcc ? `
            <section class="qbr-card">
              <div class="qbr-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeAcc.name)}</span>
                  <span class="qbr-badge qbr-b-info">${escapeHtml(activeAcc.tier)}</span>
                  <span class="qbr-badge ${activeAcc.health >= 85 ? 'qbr-b-ok' : activeAcc.health >= 78 ? 'qbr-b-warn' : 'qbr-b-crit'}">Health ${activeAcc.health}/100</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="qbr-mini-btn" id="qbrExportAccMdBtn">⬇ Account QBR .md</button>
                  <button type="button" class="qbr-mini-btn" id="qbrSpawnAccCaseBtn" ${isReadOnly ? 'disabled' : ''}>🎫 Exec Follow-Up Case</button>
                </div>
              </div>
              <div class="qbr-card-body">
                <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12.5px;color:var(--text-secondary);padding:10px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <span>💰 ARR: <strong style="color:var(--text-primary);">$${activeAcc.arrUsd.toLocaleString()}</strong></span>
                  <span>• 🤝 Sponsor: <strong>${escapeHtml(activeAcc.sponsor)}</strong></span>
                  <span>• 📅 Renewal: <code>${escapeHtml(activeAcc.renewalDate)}</code></span>
                  <span>• 📊 SLA: <strong>${activeAcc.slaPct}%</strong> • CSAT: <strong>${activeAcc.csat}</strong></span>
                </div>

                <div>
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                    <strong>Adjust Account Health Index</strong>
                    <strong style="font-family:var(--font-mono);">${activeAcc.health} / 100</strong>
                  </div>
                  <input type="range" id="qbrAccHealthSlider" min="40" max="100" step="1" value="${activeAcc.health}" style="width:100%;accent-color:var(--accent-primary);" ${isReadOnly ? 'disabled' : ''} />
                </div>

                <div class="qbr-split">
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--status-warn);margin-bottom:4px;">⚠️ Active Renewal / Incident Risks</label>
                    <textarea id="qbrAccRiskArea" class="qbr-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeAcc.riskNote)}</textarea>
                  </div>
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:700;color:var(--status-ok);margin-bottom:4px;">🌟 Verified Value Delivered</label>
                    <textarea id="qbrAccValArea" class="qbr-textarea" ${isReadOnly ? 'readonly' : ''}>${escapeHtml(activeAcc.valueDelivered)}</textarea>
                  </div>
                </div>

                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--accent-primary);margin-bottom:4px;">🎯 QBR Executive Recommendation / Upsell Ask</label>
                  <input type="text" id="qbrAccAskInp" class="qbr-input" value="${escapeHtml(activeAcc.qbrAsk)}" ${isReadOnly ? 'readonly' : ''} />
                </div>

                <div style="display:flex;justify-content:flex-end;">
                  <button type="button" class="btn-primary" id="qbrSaveAccBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Account QBR Brief</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderDeckTab(k, isReadOnly) {
    const slides = buildQbrSlides(k);
    const idx = Math.max(0, Math.min(slides.length - 1, ui.slideIdx));
    const slide = slides[idx];

    return `
      <section class="qbr-card">
        <div class="qbr-card-head">
          <span>🎞️ Interactive 6-Slide Executive QBR Deck (Slide ${slide.num} of ${slides.length})</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="qbr-mini-btn" id="qbrPrevSlideBtn" ${idx === 0 ? 'disabled' : ''}>◀ Prev</button>
            <button type="button" class="qbr-mini-btn" id="qbrNextSlideBtn" ${idx === slides.length - 1 ? 'disabled' : ''}>Next ▶</button>
            <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="qbrPrintDeckBtn">🖨️ Print / Save PDF</button>
          </div>
        </div>
        <div class="qbr-card-body">
          <!-- Slide Selector Pills -->
          <div class="qbr-slide-pills">
            ${slides.map((s, i) => `
              <button type="button" class="qbr-mini-btn" style="padding:5px 10px;font-size:11.5px;${i === idx ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);font-weight:800;' : ''}" data-slide-i="${i}">
                ${s.num}. ${escapeHtml(s.title.slice(0, 22))}${s.title.length > 22 ? '…' : ''}
              </button>
            `).join('')}
          </div>

          <!-- Active Slide Stage -->
          <div class="qbr-slide-stage">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="qbr-badge qbr-b-ai">SLIDE ${slide.num} / ${slides.length} • ${escapeHtml(deckMeta.quarter)}</span>
                <span style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">OpsCommand 360 Executive QBR</span>
              </div>
              <h3 style="margin:0 0 4px;font-size:22px;font-weight:900;">${escapeHtml(slide.title)}</h3>
              <div style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">${escapeHtml(slide.subtitle)}</div>
              ${slide.body}
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);border-top:1px solid var(--border-subtle);padding-top:10px;">
              <span>Confidential — Enterprise Support Operations</span>
              <span>${escapeHtml(deckMeta.presenter)}</span>
            </div>
          </div>

          <!-- Editable Slide 1 Narrative -->
          ${!isReadOnly ? `
            <div style="display:flex;flex-direction:column;gap:8px;padding-top:6px;">
              <label style="font-size:12px;font-weight:700;color:var(--text-secondary);">✏️ Edit Slide 1 Executive Summary Narrative</label>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-start;">
                <textarea id="qbrDeckExecArea" class="qbr-textarea" style="flex:1;min-height:66px;">${escapeHtml(deckMeta.execSummary)}</textarea>
                <button type="button" class="btn-secondary" style="padding:8px 14px;" id="qbrSaveDeckBtn">💾 Update Deck</button>
              </div>
            </div>
          ` : ''}
        </div>
      </section>
    `;
  }

  function renderRoiTab(k) {
    const deflectedMonthly = Math.round(ui.roiMonthlyTickets * (ui.roiTargetDeflectPct / 100));
    const annualDeflectHours = Math.round((deflectedMonthly * 35 / 60) * 12);
    const annualDeflectSavings = annualDeflectHours * ui.roiHourlyCost;
    const saasSavings = k.reclaimableSaasUsd + k.realizedSaasUsd;
    const slaCreditProtected = 24000;
    const totalAnnualBenefit = annualDeflectSavings + saasSavings + slaCreditProtected;
    const hireInvestment = ui.roiAddHeadcount * ui.roiNewHireAnnualUsd;
    const netValue = totalAnnualBenefit - hireInvestment;
    const roiMultiple = hireInvestment > 0 ? (totalAnnualBenefit / hireInvestment).toFixed(2) : '∞';

    return `
      <section class="qbr-card">
        <div class="qbr-card-head">
          <span>💰 Support Operations ROI &amp; Q1 2027 Headcount Business Case</span>
          <span class="qbr-badge ${netValue >= 0 ? 'qbr-b-ok' : 'qbr-b-warn'}">ROI ${roiMultiple}x</span>
        </div>
        <div class="qbr-card-body">
          <div class="qbr-split">
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Monthly Ticket Volume</span><strong style="font-family:var(--font-mono);">${ui.roiMonthlyTickets} cases / mo</strong>
                </div>
                <input type="range" id="qbrRoiVol" min="80" max="600" step="20" value="${ui.roiMonthlyTickets}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Target KEDB + RAG Deflection Rate</span><strong style="font-family:var(--font-mono);">${ui.roiTargetDeflectPct}%</strong>
                </div>
                <input type="range" id="qbrRoiDef" min="10" max="65" step="1" value="${ui.roiTargetDeflectPct}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Loaded Engineering / Support Hourly Rate</span><strong style="font-family:var(--font-mono);">$${ui.roiHourlyCost} / hr</strong>
                </div>
                <input type="range" id="qbrRoiHr" min="35" max="140" step="5" value="${ui.roiHourlyCost}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Proposed Q1 2027 Specialist Headcount Ask</span><strong style="font-family:var(--font-mono);">+${ui.roiAddHeadcount} FTE ($${hireInvestment.toLocaleString()}/yr)</strong>
                </div>
                <input type="range" id="qbrRoiFte" min="0" max="3" step="1" value="${ui.roiAddHeadcount}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:11px;">
              <div class="qbr-kpi-grid" style="grid-template-columns:1fr 1fr;">
                <div class="qbr-kpi-tile"><small style="color:var(--text-muted);font-weight:700;">DEFLECTION SAVINGS</small><strong style="font-size:21px;color:var(--status-ok);">$${annualDeflectSavings.toLocaleString()}/yr</strong><span style="font-size:11px;color:var(--text-muted);">${annualDeflectHours} hrs/yr saved</span></div>
                <div class="qbr-kpi-tile"><small style="color:var(--text-muted);font-weight:700;">ITAM SAAS SAVINGS</small><strong style="font-size:21px;color:var(--accent-primary);">$${saasSavings.toLocaleString()}/yr</strong><span style="font-size:11px;color:var(--text-muted);">Live from Part 32</span></div>
                <div class="qbr-kpi-tile"><small style="color:var(--text-muted);font-weight:700;">TOTAL ANNUAL VALUE</small><strong style="font-size:21px;">$${totalAnnualBenefit.toLocaleString()}</strong><span style="font-size:11px;color:var(--text-muted);">Incl. $24k SLA credit guard</span></div>
                <div class="qbr-kpi-tile"><small style="color:var(--text-muted);font-weight:700;">NET VALUE AFTER ASK</small><strong style="font-size:21px;color:${netValue >= 0 ? 'var(--status-ok)' : 'var(--status-warn)'};">${netValue >= 0 ? '+' : '-'}$${Math.abs(netValue).toLocaleString()}</strong><span style="font-size:11px;color:var(--text-muted);">Coverage Ratio: ${roiMultiple}x</span></div>
              </div>
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.55;">
                <strong>CFO Talking Point:</strong> Reaching <strong>${ui.roiTargetDeflectPct}% KEDB/RAG deflection</strong> plus Part 32 SaaS reclamation generates <strong>$${totalAnnualBenefit.toLocaleString()}/yr</strong> in hard efficiency &amp; license savings—${netValue >= 0 ? `fully self-funding <strong>+${ui.roiAddHeadcount} FTE</strong> while protecting $${(k.totalArr / 1000000).toFixed(2)}M in Enterprise ARR.` : `offsetting <strong>${Math.round((totalAnnualBenefit / Math.max(1, hireInvestment)) * 100)}%</strong> of the +${ui.roiAddHeadcount} FTE investment while safeguarding $${(k.totalArr / 1000000).toFixed(2)}M in ARR.`}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, k, activeAcc, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs & Period selector
    activeContainer.querySelectorAll('[data-qbr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.qbrTab; renderUI(ctx); });
    });
    q('qbrPeriodSel')?.addEventListener('change', (e) => {
      ui.period = e.target.value;
      deckMeta.quarter = e.target.value;
      renderUI(ctx);
    });

    // Header Exports & AI
    q('qbrExportMdBtn')?.addEventListener('click', () => {
      downloadFile(buildQbrMarkdown(k), `ops360-qbr-deck-${ui.period.replace(/\s+/g, '-').toLowerCase()}.md`, 'text/markdown');
      ctx.toast(`Exported ${ui.period} Executive QBR Deck (.md).`);
    });

    q('qbrExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Account,Tier,ARR USD,Renewal Date,Health,SLA %,CSAT,Open P0/P1,Owner,Sponsor,QBR Ask\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = accounts.map((a) => [a.name, a.tier, a.arrUsd, a.renewalDate, a.health, a.slaPct, a.csat, a.openP0P1, a.owner, a.sponsor, a.qbrAsk].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-qbr-accounts-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast('Exported Enterprise Account Health & KPI Scorecard (.csv).');
    });

    q('qbrAiExecBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const accLines = accounts.map((a) => `${a.name} ($${a.arrUsd.toLocaleString()} ARR, Health ${a.health}/100, Renews ${a.renewalDate}): ${a.riskNote}`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a VP of Customer Support & Technical Operations crafting a board-ready ${ui.period} QBR narrative for Team Lead Dayanidhi.\n\nLIVE KPIS: SLA=${k.avgSla}% (Target ${targets.slaPct}%), CSAT=${k.avgCsat}/5, QA=${k.qaPct}%, MTTR=${k.mttrMin}m, Deflection=${k.deflectionPct}% (${k.totalDeflections} tickets), Backlog Hygiene=${k.backlogHygiene}/100, SaaS Savings=$${(k.reclaimableSaasUsd + k.realizedSaasUsd).toLocaleString()}/yr.\n\nPORTFOLIO ($${(k.totalArr / 1000000).toFixed(2)}M ARR):\n${accLines}\n\nProvide: (1) Crisp 4-sentence Executive Narrative for Slide 1, (2) Top 2 Renewal Save Plays for Q1 2027, and (3) Concise CFO Justification for Headcount & Hub 7 AI RAG Investment.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('qbrCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Executive QBR Brief.');
    });
    q('qbrApplyAiSummaryBtn')?.addEventListener('click', async () => {
      if (!ui.aiBrief?.text || isReadOnly) return;
      deckMeta.execSummary = ui.aiBrief.text.slice(0, 620);
      await persist();
      ui.tab = 'deck';
      ui.slideIdx = 0;
      ctx.toast('Inserted AI Executive Narrative into QBR Slide 1!');
      renderUI(ctx);
    });
    q('qbrCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Scorecard Tab Controls
    activeContainer.querySelectorAll('[data-trend-k]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.trendKey = btn.dataset.trendK; renderUI(ctx); });
    });

    q('qbrSaveTargetsBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Save Executive KPI Targets'))) return;
      targets = {
        slaPct: Number(q('qbrTgtSla')?.value || 98),
        csatScore: Number(q('qbrTgtCsat')?.value || 4.6),
        qaPct: Number(q('qbrTgtQa')?.value || 88),
        mttrMin: Number(q('qbrTgtMttr')?.value || 45),
        deflectionPct: Number(q('qbrTgtDef')?.value || 28),
        fcrPct: targets.fcrPct
      };
      await persist();
      window.OpsGuard?.log('qbr:targets_updated', `${user.name} updated executive KPI targets (SLA ${targets.slaPct}%, CSAT ${targets.csatScore}, QA ${targets.qaPct}%).`, 'info');
      ctx.toast('💾 Saved Executive KPI Targets to OpsVault!');
      renderUI(ctx);
    });

    q('qbrResetAllBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore Default KPI & QBR State'))) return;
      targets = buildDefaultTargets();
      accounts = buildSeedAccounts();
      deckMeta = buildSeedDeckMeta();
      await persist();
      ctx.toast('Restored default KPI targets, account health & QBR slides.');
      renderUI(ctx);
    });

    // Accounts Tab Controls
    activeContainer.querySelectorAll('[data-pick-acc]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedAccId = el.dataset.pickAcc; renderUI(ctx); });
    });

    q('qbrAccHealthSlider')?.addEventListener('change', (e) => {
      if (!activeAcc || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Adjust Account Health Score'))) {
        renderUI(ctx);
        return;
      }
      activeAcc.health = Number(e.target.value);
      renderUI(ctx).then(() => q('qbrAccHealthSlider')?.focus());
    });

    q('qbrSaveAccBtn')?.addEventListener('click', async () => {
      if (!activeAcc || isReadOnly) return;
      activeAcc.riskNote = (q('qbrAccRiskArea')?.value || '').trim();
      activeAcc.valueDelivered = (q('qbrAccValArea')?.value || '').trim();
      activeAcc.qbrAsk = (q('qbrAccAskInp')?.value || '').trim();
      await persist();
      window.OpsGuard?.log('qbr:account_updated', `${user.name} updated QBR brief for ${activeAcc.name} (Health ${activeAcc.health}/100).`, 'info');
      ctx.toast(`💾 Saved QBR Brief for ${activeAcc.name}!`);
      renderUI(ctx);
    });

    q('qbrExportAccMdBtn')?.addEventListener('click', () => {
      if (!activeAcc) return;
      const md = [
        `# Enterprise Account QBR Brief — ${activeAcc.name}`,
        `**Tier:** ${activeAcc.tier} | **ARR:** $${activeAcc.arrUsd.toLocaleString()} | **Renewal:** ${activeAcc.renewalDate} | **Health:** ${activeAcc.health}/100`,
        `**Executive Sponsor:** ${activeAcc.sponsor} | **Support Owner:** ${activeAcc.owner}`,
        `**Q4 Performance:** SLA ${activeAcc.slaPct}% | CSAT ${activeAcc.csat}/5.0 | Open P0/P1: ${activeAcc.openP0P1}`,
        ``,
        `## Value Delivered`,
        activeAcc.valueDelivered,
        ``,
        `## Active Risks & Mitigation`,
        activeAcc.riskNote,
        ``,
        `## QBR Executive Ask`,
        activeAcc.qbrAsk
      ].join('\n');
      downloadFile(md, `qbr-${activeAcc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`, 'text/markdown');
      ctx.toast(`Exported Account QBR Brief for ${activeAcc.name}.`);
    });

    q('qbrSpawnAccCaseBtn')?.addEventListener('click', async () => {
      if (!activeAcc || isReadOnly) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const created = await window.OpsTickets.create({
        itilType: 'Service Request',
        subject: `[QBR EXEC FOLLOW-UP] ${activeAcc.name} — ${activeAcc.qbrAsk.slice(0, 64)}`,
        description: `Executive QBR action item spawned from Part 40 KPI & QBR Studio.\nSponsor: ${activeAcc.sponsor}\nARR: $${activeAcc.arrUsd.toLocaleString()} | Renewal: ${activeAcc.renewalDate} | Health: ${activeAcc.health}/100\nRisk: ${activeAcc.riskNote}\nAsk: ${activeAcc.qbrAsk}`,
        accountName: activeAcc.name,
        contactName: activeAcc.sponsor,
        priority: activeAcc.health < 80 ? 'P1' : 'P2',
        status: 'Working',
        queue: 'L2 Product Support',
        owner: activeAcc.owner,
        cmdbCi: 'svc-api-edge',
        origin: 'QBR Executive Studio',
        tags: ['qbr', 'renewal-prep', activeAcc.tier.toLowerCase().replace(/\s+/g, '-')]
      });
      ctx.toast(`🎫 Spawned Executive QBR Case #${created.caseNumber} for ${activeAcc.name}!`);
    });

    // Deck Tab Controls
    q('qbrPrevSlideBtn')?.addEventListener('click', () => { ui.slideIdx = Math.max(0, ui.slideIdx - 1); renderUI(ctx); });
    q('qbrNextSlideBtn')?.addEventListener('click', () => { ui.slideIdx = Math.min(5, ui.slideIdx + 1); renderUI(ctx); });
    activeContainer.querySelectorAll('[data-slide-i]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.slideIdx = Number(btn.dataset.slideI || 0); renderUI(ctx); });
    });

    q('qbrSaveDeckBtn')?.addEventListener('click', async () => {
      if (isReadOnly) return;
      deckMeta.execSummary = (q('qbrDeckExecArea')?.value || '').trim() || deckMeta.execSummary;
      await persist();
      ctx.toast('💾 Updated Slide 1 Executive Summary narrative.');
      renderUI(ctx);
    });

    q('qbrPrintDeckBtn')?.addEventListener('click', () => {
      const ok = openPrintableDeck(k);
      if (!ok) ctx.toast('Pop-up blocked — allow pop-ups to print or use Export QBR Deck .md.');
    });

    // ROI Sliders (preserve slider focus across render)
    const wireRoiSlider = (id, key) => {
      q(id)?.addEventListener('change', (e) => {
        ui[key] = Number(e.target.value);
        renderUI(ctx).then(() => q(id)?.focus());
      });
    };
    wireRoiSlider('qbrRoiVol', 'roiMonthlyTickets');
    wireRoiSlider('qbrRoiDef', 'roiTargetDeflectPct');
    wireRoiSlider('qbrRoiHr', 'roiHourlyCost');
    wireRoiSlider('qbrRoiFte', 'roiAddHeadcount');
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 40 MANIFEST ID)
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