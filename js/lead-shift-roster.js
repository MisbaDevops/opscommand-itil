/* ==========================================================================
   PART 34: OpsCommand 360 — Shift Roster & On-Call Planner (Hub 6: 1/7)
   File: js/lead-shift-roster.js
   Exposes: window.OpsRoster (Weekly Roster, On-Call Deck, Swaps & Fatigue)
   Registers: OpsModules.register('lead-shift-roster', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '34')?.id) ||
    'lead-shift-roster';
  const VAULT_NS = 'lead_shift_roster';

  const SHIFT_TYPES = {
    MORNING:  { code: 'MORNING',  label: 'IST Morning',    hours: '07:00–16:00 IST', weightHrs: 9,  fatiguePts: 10, badge: 'rst-b-info', onDuty: true,  capPct: 100 },
    EU_MID:   { code: 'EU_MID',   label: 'EU Overlap',     hours: '13:00–22:00 IST', weightHrs: 9,  fatiguePts: 13, badge: 'rst-b-ai',   onDuty: true,  capPct: 100 },
    US_NIGHT: { code: 'US_NIGHT', label: 'US Night',       hours: '21:00–06:00 IST', weightHrs: 9,  fatiguePts: 22, badge: 'rst-b-warn', onDuty: true,  capPct: 85  },
    ONCALL:   { code: 'ONCALL',   label: 'Primary On-Call',hours: '24h P0/P1 Pager', weightHrs: 10, fatiguePts: 26, badge: 'rst-b-crit', onDuty: true,  capPct: 75  },
    BACKUP:   { code: 'BACKUP',   label: 'Backup On-Call', hours: 'Secondary 10m',   weightHrs: 6,  fatiguePts: 14, badge: 'rst-b-warn', onDuty: true,  capPct: 90  },
    COMPOFF:  { code: 'COMPOFF',  label: 'Comp-Off',       hours: 'Recovery Day',    weightHrs: 0,  fatiguePts: -8, badge: 'rst-b-ok',   onDuty: false, capPct: 0   },
    PTO:      { code: 'PTO',      label: 'PTO / Leave',    hours: 'Out of Office',   weightHrs: 0,  fatiguePts: -10,badge: 'rst-b-muted',onDuty: false, capPct: 0   }
  };

  const SHIFT_ORDER = ['MORNING', 'EU_MID', 'US_NIGHT', 'ONCALL', 'BACKUP', 'COMPOFF', 'PTO'];

  const MEMBER_PROFILES = {
    Dayanidhi: { title: 'Team Lead & MIM IC',          tz: 'Asia/Kolkata (IST)', phone: '+91-98450-11201', slack: '@dayanidhi', skills: ['MIM IC', 'Salesforce L3', 'CAB Chair', 'Postgres'] },
    Misba:     { title: 'Technical Product Specialist', tz: 'Asia/Kolkata (IST)', phone: '+91-98450-11202', slack: '@misba',     skills: ['Datadog APM', 'Envoy/API', 'K8s/EC2', 'Stripe/SQL'] },
    Bhavana:   { title: 'Product Support Specialist',   tz: 'Asia/Kolkata (IST)', phone: '+91-98450-11203', slack: '@bhavana',   skills: ['Okta SAML/SSO', 'Security/CVE', 'Comms Lead', 'KEDB'] }
  };

  /* ------------------------------------------------------------------------
     1. SEEDED WEEKLY ROSTER (DEC 13–19, 2026), ESCALATION & SWAP QUEUE
     ------------------------------------------------------------------------ */
  function buildSeedRoster() {
    // Anchored to Sun Dec 13, 2026 – Sat Dec 19, 2026
    return {
      '2026-12-13': { Dayanidhi: 'ONCALL',  Misba: 'BACKUP',   Bhavana: 'COMPOFF' },
      '2026-12-14': { Dayanidhi: 'MORNING', Misba: 'EU_MID',   Bhavana: 'ONCALL'  },
      '2026-12-15': { Dayanidhi: 'MORNING', Misba: 'ONCALL',   Bhavana: 'EU_MID'  },
      '2026-12-16': { Dayanidhi: 'EU_MID',  Misba: 'MORNING',  Bhavana: 'US_NIGHT'},
      '2026-12-17': { Dayanidhi: 'MORNING', Misba: 'US_NIGHT', Bhavana: 'EU_MID'  },
      '2026-12-18': { Dayanidhi: 'EU_MID',  Misba: 'MORNING',  Bhavana: 'ONCALL'  },
      '2026-12-19': { Dayanidhi: 'BACKUP',  Misba: 'ONCALL',   Bhavana: 'PTO'     }
    };
  }

  function buildSeedEscalation() {
    return [
      { tier: 1, label: 'Primary On-Call Pager',      assignee: 'Dayanidhi', ackSlaMin: 5,  channel: 'PagerDuty + SMS + Slack #ops-alerts' },
      { tier: 2, label: 'Secondary Backup Specialist', assignee: 'Misba',     ackSlaMin: 10, channel: 'PagerDuty + Phone Call + Slack' },
      { tier: 3, label: 'Duty Manager / MIM IC',       assignee: 'Dayanidhi', ackSlaMin: 15, channel: 'Direct Bridge + Exec Escalation' },
      { tier: 4, label: 'L3 Platform Engineering VP',  assignee: 'arjun.k (Eng On-Call)', ackSlaMin: 30, channel: 'L3 War Room Bridge' }
    ];
  }

  function buildSeedSwaps() {
    return [
      {
        id: 'SWP-101',
        kind: 'Shift Swap',
        requester: 'Misba',
        peer: 'Bhavana',
        date: '2026-12-17',
        fromShift: 'US_NIGHT',
        toShift: 'EU_MID',
        reason: 'Covering CHG-3004 post-cutover follow-up on Monday; requesting EU Overlap swap on Thu Dec 17.',
        status: 'Pending Lead',
        createdAt: '2026-12-13T11:30:00+05:30'
      },
      {
        id: 'SWP-102',
        kind: 'PTO Request',
        requester: 'Bhavana',
        peer: 'Dayanidhi',
        date: '2026-12-19',
        fromShift: 'ONCALL',
        toShift: 'PTO',
        reason: 'Scheduled family travel Saturday Dec 19; Misba confirmed Primary On-Call coverage.',
        status: 'Approved',
        createdAt: '2026-12-12T16:15:00+05:30'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let roster = buildSeedRoster();
  let escalation = buildSeedEscalation();
  let swaps = buildSeedSwaps();
  let activeOverride = null; // { primary, secondary, untilLabel, note }

  const ui = {
    tab: 'grid', // 'grid' | 'oncall' | 'swaps' | 'fairness'
    weekStartIso: '2026-12-13',
    selectedCell: null, // { date, member }
    showSwapModal: false,
    showOverrideRow: false,
    ovPrimary: 'Misba',
    ovSecondary: 'Bhavana',
    ovNote: 'Temporary 4h handover during CAB/MIM bridge',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (rst- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('rst-styles')) return;
    const style = document.createElement('style');
    style.id = 'rst-styles';
    style.textContent = `
      .rst-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .rst-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .rst-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .rst-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .rst-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .rst-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .rst-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .rst-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .rst-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .rst-stat-val { font-family: var(--font-display); font-size: 23px; font-weight: 800; margin: 5px 0 3px; }
      .rst-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .rst-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .rst-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .rst-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .rst-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .rst-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .rst-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .rst-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      /* 7-Day Roster Table */
      .rst-grid-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 14px; }
      .rst-table { width: 100%; border-collapse: separate; border-spacing: 0; min-width: 820px; font-size: 12.5px; }
      .rst-table th {
        padding: 11px 10px; text-align: center; background: var(--bg-elevated);
        border-bottom: 1px solid var(--border-strong); border-right: 1px solid var(--border-subtle);
        vertical-align: top;
      }
      .rst-table th:first-child { text-align: left; padding-left: 14px; width: 205px; }
      .rst-table th.is-today { background: rgba(14, 165, 233, 0.14); border-bottom-color: var(--accent-primary); }
      .rst-table td {
        padding: 9px 8px; border-bottom: 1px solid var(--border-subtle);
        border-right: 1px solid var(--border-subtle); vertical-align: middle;
      }
      .rst-table td:first-child { padding: 12px 14px; background: var(--bg-elevated); }

      .rst-shift-btn {
        width: 100%; padding: 9px 8px; border-radius: 10px; border: 1px solid var(--border-subtle);
        background: var(--bg-input); color: var(--text-primary); cursor: pointer;
        display: flex; flex-direction: column; align-items: center; gap: 3px; text-align: center;
        transition: transform 150ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .rst-shift-btn:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .rst-shift-btn.selected { box-shadow: 0 0 0 2px var(--accent-primary); border-color: var(--accent-primary); }
      .rst-shift-btn.sh-ONCALL { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.42); }
      .rst-shift-btn.sh-US_NIGHT { background: rgba(245, 158, 11, 0.13); border-color: rgba(245, 158, 11, 0.38); }
      .rst-shift-btn.sh-EU_MID { background: rgba(124, 92, 255, 0.13); border-color: rgba(124, 92, 255, 0.35); }
      .rst-shift-btn.sh-MORNING { background: rgba(56, 189, 248, 0.13); border-color: rgba(56, 189, 248, 0.35); }
      .rst-shift-btn.sh-BACKUP { background: rgba(245, 158, 11, 0.08); }
      .rst-shift-btn.sh-COMPOFF { background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.35); }
      .rst-shift-btn.sh-PTO { opacity: 0.65; }

      .rst-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .rst-oncall-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
      .rst-oncall-card {
        padding: 16px 18px; border-radius: 15px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--accent-primary);
        display: flex; flex-direction: column; gap: 7px;
      }
      .rst-oncall-card.primary { border-left-color: var(--status-crit); }
      .rst-oncall-card.secondary { border-left-color: var(--status-warn); }
      .rst-oncall-card.manager { border-left-color: var(--status-ok); }

      .rst-esc-step {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
        padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }

      .rst-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .rst-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .rst-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .rst-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .rst-input, .rst-select, .rst-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .rst-textarea { min-height: 76px; resize: vertical; }
      .rst-input:focus, .rst-select:focus, .rst-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .rst-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .rst-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .rst-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .rst-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .rst-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .rst-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .rst-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .rst-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .rst-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .rst-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .rst-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .rst-modal-box {
        width: 100%; max-width: 580px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 900px) {
        .rst-wrap { gap: 14px; }
        .rst-header { padding: 16px; }
        .rst-header h2 { font-size: 17px; }
        .rst-toolbar { width: 100%; }
        .rst-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .rst-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .rst-stat { padding: 13px 14px; }
        .rst-stat-val { font-size: 19px; }
        .rst-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .rst-tabs::-webkit-scrollbar { display: none; }
        .rst-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .rst-split, .rst-form-grid { grid-template-columns: 1fr; }
        .rst-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. DATE MATH, COVERAGE ANALYZER, BURNOUT ENGINE & ICS EXPORTER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function toYmd(d) {
    const dt = new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysYmd(ymd, delta) {
    const [y, m, d] = ymd.split('-').map(Number);
    return toYmd(new Date(y, (m || 1) - 1, (d || 1) + delta));
  }

  function getTodayYmd() {
    return toYmd(new Date());
  }

  function getCurrentWeekStartYmd() {
    const now = new Date();
    const sun = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    return toYmd(sun);
  }

  function getShiftFor(ymd, member) {
    const dayMap = roster[ymd];
    if (dayMap && dayMap[member]) return dayMap[member];
    // Deterministic fallback rotation for weeks outside Dec 13–19
    const idx = Math.abs(Math.floor((new Date(ymd).getTime() - new Date('2026-12-13').getTime()) / 86400000));
    const names = getTeamNames();
    const mIdx = Math.max(0, names.indexOf(member));
    const cycle = ['MORNING', 'EU_MID', 'ONCALL', 'MORNING', 'US_NIGHT', 'BACKUP', 'COMPOFF'];
    return cycle[(idx + mIdx * 2) % cycle.length];
  }

  function getOnCallSnapshot(ymd = getTodayYmd()) {
    const team = getTeamNames();
    if (activeOverride) {
      return {
        primary: activeOverride.primary,
        secondary: activeOverride.secondary,
        manager: team[0] || 'Dayanidhi',
        overridden: true,
        note: activeOverride.note
      };
    }
    const primary = team.find((m) => getShiftFor(ymd, m) === 'ONCALL') || escalation[0]?.assignee || team[0];
    const secondary = team.find((m) => m !== primary && (getShiftFor(ymd, m) === 'BACKUP' || getShiftFor(ymd, m) === 'US_NIGHT')) || team.find((m) => m !== primary) || team[0];
    return { primary, secondary, manager: team[0] || 'Dayanidhi', overridden: false, note: '' };
  }

  function analyzeWeek(weekDays) {
    const team = getTeamNames();
    const openCases = (window.OpsTickets?.list?.() || []).filter((c) => c.status !== 'Resolved' && c.status !== 'Closed');
    const scheduledChgs = window.OpsChanges?.list?.() || [];

    const dayGaps = [];
    const dayMaintMap = {};

    weekDays.forEach((d) => {
      const codes = team.map((m) => getShiftFor(d.ymd, m));
      const activeCount = codes.filter((c) => SHIFT_TYPES[c]?.onDuty).length;
      const hasOnCall = codes.includes('ONCALL') || codes.includes('US_NIGHT');
      if (activeCount < 2) {
        dayGaps.push({ ymd: d.ymd, label: `${d.dow} ${d.label}`, reason: `Only ${activeCount} specialist(s) on duty` });
      } else if (!hasOnCall) {
        dayGaps.push({ ymd: d.ymd, label: `${d.dow} ${d.label}`, reason: 'No Primary On-Call / Night pager assigned' });
      }

      dayMaintMap[d.ymd] = scheduledChgs.filter((c) => c.status !== 'Rejected' && toYmd(c.windowStart) === d.ymd);
    });

    const memberStats = team.map((name) => {
      let hours = 0;
      let onCallDays = 0;
      let nightDays = 0;
      let offDays = 0;
      let fatigue = 18; // baseline load
      weekDays.forEach((d) => {
        const code = getShiftFor(d.ymd, name);
        const st = SHIFT_TYPES[code] || SHIFT_TYPES.MORNING;
        hours += st.weightHrs;
        fatigue += st.fatiguePts;
        if (code === 'ONCALL') onCallDays++;
        if (code === 'US_NIGHT') nightDays++;
        if (!st.onDuty) offDays++;
      });
      const assignedCases = openCases.filter((c) => (c.owner || '').toLowerCase() === name.toLowerCase()).length;
      fatigue = Math.max(10, Math.min(100, fatigue + assignedCases * 5));
      const risk = fatigue >= 75 ? 'HIGH FATIGUE' : fatigue >= 55 ? 'ELEVATED' : 'HEALTHY';
      const todayCode = getShiftFor(getTodayYmd(), name);
      const todayMeta = SHIFT_TYPES[todayCode] || SHIFT_TYPES.MORNING;
      return {
        name,
        profile: MEMBER_PROFILES[name] || { title: 'Support Specialist', tz: 'IST', phone: '—', slack: `@${name.toLowerCase()}`, skills: ['ITIL v4'] },
        hours,
        onCallDays,
        nightDays,
        offDays,
        assignedCases,
        fatigue,
        risk,
        todayCode,
        capacityPct: todayMeta.capPct,
        onDutyToday: todayMeta.onDuty
      };
    });

    const coveragePct = Math.round(((7 - dayGaps.length) / 7) * 100);
    return { dayGaps, dayMaintMap, memberStats, coveragePct };
  }

  function buildOnCallIcs(weekDays) {
    const team = getTeamNames();
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//OpsCommand 360//Shift Roster & On-Call//EN',
      'CALSCALE:GREGORIAN'
    ];
    weekDays.forEach((d) => {
      const ymdCompact = d.ymd.replace(/-/g, '');
      const nextCompact = addDaysYmd(d.ymd, 1).replace(/-/g, '');
      team.forEach((m) => {
        const code = getShiftFor(d.ymd, m);
        const st = SHIFT_TYPES[code];
        if (!st || !st.onDuty) return;
        lines.push(
          'BEGIN:VEVENT',
          `UID:ops360-shift-${ymdCompact}-${m}@opscommand.local`,
          `DTSTART;VALUE=DATE:${ymdCompact}`,
          `DTEND;VALUE=DATE:${nextCompact}`,
          `SUMMARY:[${st.label}] ${m} — OpsCommand 360`,
          `DESCRIPTION:Shift: ${st.label} (${st.hours})`,
          'END:VEVENT'
        );
      });
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE & GLOBAL API: window.OpsRoster (FOR PARTS 35 & 37)
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('roster_state_v1');
        if (saved && saved.roster) {
          roster = saved.roster;
          escalation = Array.isArray(saved.escalation) ? saved.escalation : escalation;
          swaps = Array.isArray(saved.swaps) ? saved.swaps : swaps;
          activeOverride = saved.activeOverride || null;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('roster_state_v1', { roster, escalation, swaps, activeOverride }, { pinned: true });
    }
    window.OpsBus?.emit('roster:updated', {
      onCall: getOnCallSnapshot(),
      pendingSwaps: swaps.filter((s) => s.status === 'Pending Lead').length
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

  const OpsRoster = {
    async ready() { await hydrate(); return { roster, escalation, swaps, onCall: getOnCallSnapshot() }; },
    getOnCallNow: () => getOnCallSnapshot(),
    getShiftFor,
    listRoster: () => JSON.parse(JSON.stringify(roster)),
    listSwaps: () => swaps.slice(),
    getTeamCapacity: () => {
      const days = Array.from({ length: 7 }, (_, i) => {
        const ymd = addDaysYmd('2026-12-13', i);
        const dt = new Date(ymd + 'T00:00:00');
        return { ymd, dow: dt.toLocaleDateString(undefined, { weekday: 'short' }), label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) };
      });
      return analyzeWeek(days).memberStats;
    }
  };
  window.OpsRoster = OpsRoster;

  /* ------------------------------------------------------------------------
     5. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const ymd = addDaysYmd(ui.weekStartIso, i);
      const dt = new Date(ymd + 'T00:00:00');
      return {
        ymd,
        dow: dt.toLocaleDateString(undefined, { weekday: 'short' }),
        label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        isToday: ymd === getTodayYmd()
      };
    });

    const wk = analyzeWeek(weekDays);
    const onCallNow = getOnCallSnapshot();
    const pendingSwaps = swaps.filter((s) => s.status === 'Pending Lead').length;
    const highFatigue = wk.memberStats.filter((m) => m.risk === 'HIGH FATIGUE').length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const execReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';
    const canEditRoster = window.OpsGuard ? window.OpsGuard.can('lead:roster_edit') : isLead;
    const isReadOnly = !canEditRoster;

    activeContainer.innerHTML = `
      <div class="rst-wrap">
        <!-- HEADER -->
        <section class="rst-header">
          <div>
            <h2>
              🗓️ Shift Roster &amp; On-Call Planner
              <span class="rst-badge rst-b-info">HUB 6 • 1/7 LIVE</span>
              <span class="rst-badge ${wk.dayGaps.length ? 'rst-b-warn' : 'rst-b-ok'}">
                ${wk.dayGaps.length ? `⚠️ ${wk.dayGaps.length} COVERAGE GAP(S)` : '✓ 24/7 COVERAGE FULL'}
              </span>
            </h2>
            <p>Plan follow-the-sun support shifts, live P0/P1 on-call escalation chains, swap/PTO approvals, and burnout-balanced fairness for Dayanidhi, Misba &amp; Bhavana.</p>
          </div>
          <div class="rst-toolbar">
            <button type="button" class="btn-secondary" id="rstExportIcsBtn">📆 Export .ics</button>
            <button type="button" class="btn-secondary" id="rstExportCsvBtn">⬇ Export .csv</button>
            <button type="button" class="btn-secondary" id="rstAiOptBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Auditing Fairness...' : '🤖 AI Fairness &amp; Coverage'}
            </button>
            <button type="button" class="btn-primary" id="rstNewSwapBtn" ${execReadOnly ? 'disabled' : ''}>+ Request Swap / PTO</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="rst-stats">
          <div class="rst-stat">
            <div class="rst-stat-lbl">Primary On-Call Right Now</div>
            <div class="rst-stat-val" style="color:var(--status-crit);">📟 ${escapeHtml(onCallNow.primary)}</div>
            <div class="rst-stat-sub">Backup: <strong>${escapeHtml(onCallNow.secondary)}</strong> ${onCallNow.overridden ? '(Override ON)' : '• 5m P0 ACK'}</div>
          </div>
          <div class="rst-stat">
            <div class="rst-stat-lbl">Weekly 24/7 Coverage</div>
            <div class="rst-stat-val" style="color:${wk.coveragePct === 100 ? 'var(--status-ok)' : 'var(--status-warn)'};">${wk.coveragePct}%</div>
            <div class="rst-stat-sub">${wk.dayGaps.length ? `${wk.dayGaps.length} day(s) need on-call cover` : 'All 7 days staffed + paged'}</div>
          </div>
          <div class="rst-stat">
            <div class="rst-stat-lbl">Pending Swap / PTO Queue</div>
            <div class="rst-stat-val" style="color:${pendingSwaps ? 'var(--status-warn)' : 'var(--status-ok)'};">${pendingSwaps}</div>
            <div class="rst-stat-sub">${swaps.length} total requests logged</div>
          </div>
          <div class="rst-stat">
            <div class="rst-stat-lbl">Team Fatigue Watch</div>
            <div class="rst-stat-val" style="color:${highFatigue ? 'var(--status-crit)' : 'var(--status-ok)'};">${highFatigue ? `${highFatigue} High Risk` : 'Balanced'}</div>
            <div class="rst-stat-sub">Combines night shifts, pager &amp; P0 queue</div>
          </div>
        </section>

        <!-- AI FAIRNESS BRIEF -->
        ${ui.aiBrief ? `
          <section class="rst-card">
            <div class="rst-card-head">
              <span>🤖 AI Shift Fairness &amp; Burnout Advisory <span class="rst-badge rst-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="rst-mini-btn" id="rstCopyAiBtn">📋 Copy</button>
                <button type="button" class="rst-mini-btn" id="rstCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="rst-card-body">
              <div class="rst-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="rst-tabs">
          <button type="button" class="rst-tab ${ui.tab === 'grid' ? 'active' : ''}" data-rst-tab="grid">📅 7-Day Shift Matrix</button>
          <button type="button" class="rst-tab ${ui.tab === 'oncall' ? 'active' : ''}" data-rst-tab="oncall">🚨 Live On-Call &amp; Escalation</button>
          <button type="button" class="rst-tab ${ui.tab === 'swaps' ? 'active' : ''}" data-rst-tab="swaps">🔄 Swaps &amp; PTO (${pendingSwaps} Pending)</button>
          <button type="button" class="rst-tab ${ui.tab === 'fairness' ? 'active' : ''}" data-rst-tab="fairness">⚖️ Fairness &amp; Burnout</button>
        </div>

        ${ui.tab === 'grid' ? renderGridTab(weekDays, team, wk, isReadOnly) : ''}
        ${ui.tab === 'oncall' ? renderOnCallTab(onCallNow, team, isReadOnly) : ''}
        ${ui.tab === 'swaps' ? renderSwapsTab(isLead, execReadOnly) : ''}
        ${ui.tab === 'fairness' ? renderFairnessTab(wk) : ''}
      </div>

      ${ui.showSwapModal ? renderSwapModal(team, weekDays) : ''}
    `;

    wireEvents(ctx, weekDays, team, wk, onCallNow, user, isLead, isReadOnly, execReadOnly);
  }

  function renderGridTab(weekDays, team, wk, isReadOnly) {
    const sel = ui.selectedCell;
    const selCode = sel ? getShiftFor(sel.date, sel.member) : '';
    return `
      <section class="rst-card">
        <div class="rst-card-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="rst-mini-btn" id="rstPrevWkBtn">◀ Prev Week</button>
            <button type="button" class="rst-mini-btn" id="rstCurrWkBtn">● Current Week (Dec 13–19)</button>
            <button type="button" class="rst-mini-btn" id="rstNextWkBtn">Next Week ▶</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="rst-mini-btn" id="rstAutoBalanceBtn" ${isReadOnly ? 'disabled' : ''}>⚡ Auto-Fill Balanced Rotation</button>
            <button type="button" class="rst-mini-btn" id="rstResetBtn">↺ Reset</button>
          </div>
        </div>
        <div class="rst-card-body">
          ${wk.dayGaps.length ? `
            <div style="padding:10px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.40);font-size:12.5px;">
              <strong>⚠️ Coverage Gap Radar:</strong>
              ${wk.dayGaps.map((g) => `<span style="margin-left:8px;"><strong>${escapeHtml(g.label)}</strong> (${escapeHtml(g.reason)})</span>`).join(' • ')}
            </div>
          ` : ''}

          <div class="rst-grid-wrap">
            <table class="rst-table">
              <thead>
                <tr>
                  <th>Support Specialist</th>
                  ${weekDays.map((d) => {
                    const maint = wk.dayMaintMap[d.ymd] || [];
                    return `
                      <th class="${d.isToday ? 'is-today' : ''}">
                        <div style="font-weight:800;font-size:12.5px;">${escapeHtml(d.dow)} ${escapeHtml(d.label)}</div>
                        ${d.isToday ? '<span class="rst-badge rst-b-info" style="font-size:9.5px;padding:1px 6px;margin-top:3px;">TODAY</span>' : ''}
                        ${maint.length ? `<div style="margin-top:3px;"><span class="rst-badge rst-b-warn" style="font-size:9.5px;padding:1px 6px;" title="${escapeHtml(maint.map((m) => m.id + ': ' + m.title).join(' | '))}">🔧 ${maint.length} RFC</span></div>` : ''}
                      </th>
                    `;
                  }).join('')}
                </tr>
              </thead>
              <tbody>
                ${team.map((member) => {
                  const prof = MEMBER_PROFILES[member] || { title: 'Support Specialist', slack: `@${member.toLowerCase()}` };
                  const ms = wk.memberStats.find((x) => x.name === member);
                  return `
                    <tr>
                      <td>
                        <strong style="font-size:13.5px;">${escapeHtml(member)}</strong>
                        <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(prof.title)}</div>
                        <div style="font-size:10.5px;font-family:var(--font-mono);color:var(--accent-primary);margin-top:3px;">
                          ${ms?.hours || 0}h/wk • ${ms?.assignedCases || 0} open case(s)
                        </div>
                      </td>
                      ${weekDays.map((d) => {
                        const code = getShiftFor(d.ymd, member);
                        const meta = SHIFT_TYPES[code] || SHIFT_TYPES.MORNING;
                        const isSel = sel && sel.date === d.ymd && sel.member === member;
                        return `
                          <td>
                            <button type="button" class="rst-shift-btn sh-${code} ${isSel ? 'selected' : ''}" data-cell-date="${d.ymd}" data-cell-mem="${escapeHtml(member)}">
                              <strong style="font-size:11.5px;">${escapeHtml(meta.label)}</strong>
                              <span style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono);">${escapeHtml(meta.hours.split(' ')[0])}</span>
                            </button>
                          </td>
                        `;
                      }).join('')}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>

          <!-- INLINE CELL EDITOR BAR -->
          ${sel && !isReadOnly ? `
            <div style="padding:13px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--accent-primary);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <strong style="font-size:13px;">✏️ Reassign Shift: ${escapeHtml(sel.member)} on <code>${escapeHtml(sel.date)}</code></strong>
                <div style="font-size:11.5px;color:var(--text-muted);">Current: ${escapeHtml(SHIFT_TYPES[selCode]?.label || selCode)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${SHIFT_ORDER.map((code) => `
                  <button type="button" class="rst-mini-btn" style="padding:5px 10px;font-size:11.5px;${selCode === code ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.22);font-weight:800;' : ''}" data-set-shift="${code}">
                    ${escapeHtml(SHIFT_TYPES[code].label)}
                  </button>
                `).join('')}
                <button type="button" class="rst-mini-btn" id="rstCloseCellBtn">✕</button>
              </div>
            </div>
          ` : `
            <div style="font-size:12px;color:var(--text-muted);">
              Click any shift cell above to reassign shift hours, primary on-call pager, comp-off, or PTO. Changes sync live to Part 35 Load Balancer &amp; Part 37 Handover Brief.
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderOnCallTab(onCallNow, team, isReadOnly) {
    return `
      <!-- WHO IS ON CALL RIGHT NOW HERO DECK -->
      <div class="rst-oncall-grid">
        <div class="rst-oncall-card primary">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="rst-badge rst-b-crit">TIER 1 • PRIMARY PAGER</span>
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">5m ACK SLA</span>
          </div>
          <h3 style="margin:4px 0 0;font-size:19px;">📟 ${escapeHtml(onCallNow.primary)}</h3>
          <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(MEMBER_PROFILES[onCallNow.primary]?.phone || '+91-98450-11200')} • <code>${escapeHtml(MEMBER_PROFILES[onCallNow.primary]?.slack || '')}</code></div>
          ${onCallNow.overridden ? `<div style="font-size:11.5px;color:var(--status-warn);">⚡ Override Active: ${escapeHtml(onCallNow.note)}</div>` : ''}
        </div>

        <div class="rst-oncall-card secondary">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="rst-badge rst-b-warn">TIER 2 • SECONDARY BACKUP</span>
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">10m Failover</span>
          </div>
          <h3 style="margin:4px 0 0;font-size:19px;">🛡️ ${escapeHtml(onCallNow.secondary)}</h3>
          <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(MEMBER_PROFILES[onCallNow.secondary]?.phone || '+91-98450-11200')} • <code>${escapeHtml(MEMBER_PROFILES[onCallNow.secondary]?.slack || '')}</code></div>
        </div>

        <div class="rst-oncall-card manager">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="rst-badge rst-b-ok">TIER 3 • DUTY MANAGER / MIM IC</span>
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">15m Escalation</span>
          </div>
          <h3 style="margin:4px 0 0;font-size:19px;">🎖️ ${escapeHtml(onCallNow.manager)}</h3>
          <div style="font-size:12px;color:var(--text-secondary);">Links directly to Part 28 MIM War Room &amp; CAB Chair</div>
        </div>
      </div>

      <!-- ESCALATION POLICY & OVERRIDE CONTROLS -->
      <section class="rst-card">
        <div class="rst-card-head">
          <span>📞 Multi-Tier P0/P1 Escalation Policy</span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="rst-mini-btn" id="rstTestPageBtn">📟 Simulate P0 Page Drill</button>
            <button type="button" class="rst-mini-btn" id="rstJumpMimBtn">🚨 Open Part 28 MIM</button>
            ${!isReadOnly ? `
              <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="rstToggleOvBtn">
                ${activeOverride ? '✕ Clear Override' : '⚡ Quick On-Call Override'}
              </button>
            ` : ''}
          </div>
        </div>
        <div class="rst-card-body">
          ${ui.showOverrideRow && !isReadOnly ? `
            <div style="padding:13px 15px;border-radius:12px;background:rgba(245,158,11,0.10);border:1px solid rgba(245,158,11,0.38);display:flex;flex-wrap:wrap;gap:9px;align-items:flex-end;">
              <div style="flex:1;min-width:150px;">
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Temp Primary On-Call</label>
                <select id="rstOvPrimSel" class="rst-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.ovPrimary === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div style="flex:1;min-width:150px;">
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Temp Backup</label>
                <select id="rstOvSecSel" class="rst-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.ovSecondary === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div style="flex:2;min-width:200px;">
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Override Reason</label>
                <input type="text" id="rstOvNoteInp" class="rst-input" value="${escapeHtml(ui.ovNote)}" />
              </div>
              <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="rstApplyOvBtn">⚡ Activate Override</button>
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:9px;">
            ${escalation.map((step) => `
              <div class="rst-esc-step">
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <span class="rst-badge ${step.tier === 1 ? 'rst-b-crit' : step.tier === 2 ? 'rst-b-warn' : 'rst-b-info'}">TIER ${step.tier}</span>
                  <div>
                    <strong style="font-size:13.5px;">${escapeHtml(step.label)}</strong>
                    <div style="font-size:11.5px;color:var(--text-muted);">Channel: ${escapeHtml(step.channel)}</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                  <span style="font-family:var(--font-mono);font-size:12px;color:var(--accent-primary);font-weight:700;">+${step.ackSlaMin}m timeout</span>
                  ${step.tier <= 3 && !isReadOnly ? `
                    <select class="rst-select" style="width:auto;padding:5px 10px;font-size:12px;" data-esc-tier="${step.tier}">
                      ${team.map((t) => `<option value="${escapeHtml(t)}" ${step.assignee === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                  ` : `<span class="rst-badge rst-b-muted">${escapeHtml(step.assignee)}</span>`}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderSwapsTab(isLead, isReadOnly) {
    return `
      <section class="rst-card">
        <div class="rst-card-head">
          <span>🔄 Shift Swap &amp; PTO Approval Queue (${swaps.length})</span>
          ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="rstNewSwapBtn2">+ New Request</button>` : ''}
        </div>
        <div class="rst-card-body">
          ${swaps.length ? swaps.map((sw) => {
            const stCls = sw.status === 'Approved' ? 'rst-b-ok' : sw.status === 'Declined' ? 'rst-b-crit' : 'rst-b-warn';
            return `
              <div style="padding:14px 16px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                <div style="flex:1;min-width:240px;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                    <strong style="font-family:var(--font-mono);">${escapeHtml(sw.id)}</strong>
                    <span class="rst-badge rst-b-info">${escapeHtml(sw.kind)}</span>
                    <span class="rst-badge ${stCls}">${escapeHtml(sw.status)}</span>
                    <code style="font-size:11.5px;">${escapeHtml(sw.date)}</code>
                  </div>
                  <div style="font-size:13.5px;font-weight:700;">
                    ${escapeHtml(sw.requester)}: ${escapeHtml(SHIFT_TYPES[sw.fromShift]?.label || sw.fromShift)} → ${escapeHtml(SHIFT_TYPES[sw.toShift]?.label || sw.toShift)}
                    ${sw.kind === 'Shift Swap' ? `<span style="color:var(--text-muted);font-weight:500;"> (with ${escapeHtml(sw.peer)})</span>` : ''}
                  </div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">${escapeHtml(sw.reason)}</div>
                </div>
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  ${isLead && sw.status === 'Pending Lead' && !isReadOnly ? `
                    <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-approve-swp="${escapeHtml(sw.id)}">✅ Approve &amp; Apply</button>
                    <button type="button" class="rst-mini-btn" data-decline-swp="${escapeHtml(sw.id)}">✕ Decline</button>
                  ` : `<span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(sw.status)}</span>`}
                </div>
              </div>
            `;
          }).join('') : `<div style="text-align:center;padding:24px;color:var(--text-muted);">No shift swaps or PTO requests logged.</div>`}
        </div>
      </section>
    `;
  }

  function renderFairnessTab(wk) {
    return `
      <div class="rst-split">
        <section class="rst-card">
          <div class="rst-card-head">
            <span>⚖️ On-Call Fairness &amp; Burnout Risk Index</span>
            <span class="rst-badge rst-b-info">Hours + Pager + Open Queue</span>
          </div>
          <div class="rst-card-body">
            ${wk.memberStats.map((m) => {
              const col = m.fatigue >= 75 ? 'var(--status-crit)' : m.fatigue >= 55 ? 'var(--status-warn)' : 'var(--status-ok)';
              return `
                <div class="rst-bar-row">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <div>
                      <strong style="font-size:14px;">${escapeHtml(m.name)}</strong>
                      <span style="font-size:11.5px;color:var(--text-muted);margin-left:6px;">${escapeHtml(m.profile.title)}</span>
                    </div>
                    <span class="rst-badge ${m.fatigue >= 75 ? 'rst-b-crit' : m.fatigue >= 55 ? 'rst-b-warn' : 'rst-b-ok'}">${escapeHtml(m.risk)} (${m.fatigue}/100)</span>
                  </div>
                  <div class="rst-bar-track"><div class="rst-bar-fill" style="width:${m.fatigue}%;background:${col};"></div></div>
                  <div style="display:flex;flex-wrap:wrap;gap:12px;font-family:var(--font-mono);font-size:11.5px;color:var(--text-secondary);">
                    <span>Scheduled: <strong>${m.hours}h</strong></span>
                    <span>On-Call: <strong>${m.onCallDays}d</strong></span>
                    <span>Night: <strong>${m.nightDays}d</strong></span>
                    <span>Off/Comp: <strong>${m.offDays}d</strong></span>
                    <span>Open Cases: <strong>${m.assignedCases}</strong></span>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="rst-card">
          <div class="rst-card-head">
            <span>🎯 Specialist Coverage Skills &amp; Shift Legend</span>
            <span class="rst-badge rst-b-ok">Cross-Trained Pod</span>
          </div>
          <div class="rst-card-body">
            ${wk.memberStats.map((m) => `
              <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong>${escapeHtml(m.name)}</strong>
                  <span class="rst-badge ${m.onDutyToday ? 'rst-b-ok' : 'rst-b-muted'}">${m.onDutyToday ? `Today: ${escapeHtml(SHIFT_TYPES[m.todayCode]?.label)}` : 'Off Duty Today'}</span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:5px;">
                  ${(m.profile.skills || []).map((sk) => `<span class="rst-badge rst-b-info" style="font-size:10px;padding:2px 7px;">${escapeHtml(sk)}</span>`).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderSwapModal(team, weekDays) {
    return `
      <div class="modal-backdrop" id="rstModalBackdrop">
        <div class="rst-modal-box">
          <div class="rst-card-head">
            <span>🔄 Submit Shift Swap or PTO Request</span>
            <button type="button" class="icon-btn" id="rstCloseModalBtn">✕</button>
          </div>
          <div style="padding:18px 22px;display:flex;flex-direction:column;gap:12px;">
            <div class="rst-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Request Type</label>
                <select id="rstSwKind" class="rst-select">
                  <option value="Shift Swap">Shift Swap (Trade with Peer)</option>
                  <option value="PTO Request">PTO / Leave Request</option>
                  <option value="Comp-Off">Comp-Off Recovery Day</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Target Date</label>
                <select id="rstSwDate" class="rst-select">
                  ${weekDays.map((d) => `<option value="${d.ymd}">${d.dow} ${d.label} (${d.ymd})</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Specialist</label>
                <select id="rstSwReq" class="rst-select">
                  ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Swap With / Backup</label>
                <select id="rstSwPeer" class="rst-select">
                  ${team.map((t, i) => `<option value="${escapeHtml(t)}" ${i === 1 ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Requested Shift / Status</label>
              <select id="rstSwTo" class="rst-select">
                ${SHIFT_ORDER.map((c) => `<option value="${c}">${escapeHtml(SHIFT_TYPES[c].label)} (${escapeHtml(SHIFT_TYPES[c].hours)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Reason / Handover Note *</label>
              <textarea id="rstSwReason" class="rst-textarea" placeholder="Explain coverage handover or fatigue recovery need..."></textarea>
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="rstCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="rstSaveSwapBtn">Submit Request</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, weekDays, team, wk, onCallNow, user, isLead, isReadOnly, execReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-rst-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.rstTab; renderUI(ctx); });
    });

    // Header Actions
    const openSwap = () => {
      if (execReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Open Swap / PTO Request'))) return;
      ui.showSwapModal = true;
      renderUI(ctx);
    };
    q('rstNewSwapBtn')?.addEventListener('click', openSwap);
    q('rstNewSwapBtn2')?.addEventListener('click', openSwap);

    q('rstExportIcsBtn')?.addEventListener('click', () => {
      downloadFile(buildOnCallIcs(weekDays), `ops360-oncall-roster-${ui.weekStartIso}.ics`, 'text/calendar');
      ctx.toast('Exported weekly Shift & On-Call Calendar (.ics).');
    });

    q('rstExportCsvBtn')?.addEventListener('click', () => {
      const head = ['Specialist', ...weekDays.map((d) => `${d.dow} ${d.ymd}`), 'Weekly Hours', 'Fatigue Score'].join(',') + '\n';
      const rows = wk.memberStats.map((m) => [
        m.name,
        ...weekDays.map((d) => SHIFT_TYPES[getShiftFor(d.ymd, m.name)]?.label || ''),
        m.hours,
        m.fatigue
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
      downloadFile(head + rows, `ops360-shift-roster-${ui.weekStartIso}.csv`, 'text/csv');
      ctx.toast('Exported 7-day Shift Roster to CSV.');
    });

    q('rstAiOptBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const lines = wk.memberStats.map((m) => `${m.name}: ${m.hours}h, ${m.onCallDays} on-call, ${m.nightDays} night, ${m.assignedCases} open cases, fatigue=${m.fatigue}/100 (${m.risk})`).join('\n');
        const gaps = wk.dayGaps.map((g) => `${g.label}: ${g.reason}`).join('; ') || 'Zero gaps';
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Support Operations Workforce Manager advising Team Lead Dayanidhi.\n\nTEAM ROSTER LOAD (${ui.weekStartIso} week):\n${lines}\n\nCOVERAGE GAPS: ${gaps}\nCURRENT PRIMARY ON-CALL: ${onCallNow.primary} (Backup: ${onCallNow.secondary})\n\nProvide: (1) Fairness & Fatigue Verdict across Dayanidhi, Misba, and Bhavana, (2) 1–2 Concrete Shift Swaps to close any gaps or reduce fatigue, and (3) Comp-Off Recommendation after P0/P1 pager duty.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('rstCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Shift Fairness Brief.');
    });
    q('rstCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Week Navigation
    q('rstPrevWkBtn')?.addEventListener('click', () => { ui.weekStartIso = addDaysYmd(ui.weekStartIso, -7); ui.selectedCell = null; renderUI(ctx); });
    q('rstNextWkBtn')?.addEventListener('click', () => { ui.weekStartIso = addDaysYmd(ui.weekStartIso, 7); ui.selectedCell = null; renderUI(ctx); });
    q('rstCurrWkBtn')?.addEventListener('click', () => { ui.weekStartIso = getCurrentWeekStartYmd(); ui.selectedCell = null; renderUI(ctx); });

    q('rstResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Restore Default Shift Roster'))) return;
      roster = buildSeedRoster();
      escalation = buildSeedEscalation();
      swaps = buildSeedSwaps();
      activeOverride = null;
      ui.selectedCell = null;
      await persist();
      ctx.toast('Restored default weekly shift roster.');
      renderUI(ctx);
    });

    q('rstAutoBalanceBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Auto-Fill Balanced Rotation'))) return;
      const pattern = [
        ['ONCALL',  'MORNING', 'EU_MID'],
        ['MORNING', 'EU_MID',  'ONCALL'],
        ['EU_MID',  'ONCALL',  'MORNING'],
        ['MORNING', 'BACKUP',  'US_NIGHT'],
        ['BACKUP',  'US_NIGHT','MORNING'],
        ['EU_MID',  'MORNING', 'ONCALL'],
        ['COMPOFF', 'ONCALL',  'BACKUP']
      ];
      weekDays.forEach((d, idx) => {
        roster[d.ymd] = roster[d.ymd] || {};
        team.forEach((m, mIdx) => {
          roster[d.ymd][m] = pattern[idx % pattern.length][mIdx % 3];
        });
      });
      await persist();
      window.OpsGuard?.log('roster:auto_balanced', `${user.name} generated balanced 24/7 rotation for week ${ui.weekStartIso}.`, 'info');
      ctx.toast('⚡ Applied balanced 24/7 follow-the-sun rotation with zero coverage gaps!');
      renderUI(ctx);
    });

    // Grid Cell Click & Reassignment
    activeContainer.querySelectorAll('[data-cell-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.selectedCell = { date: btn.dataset.cellDate, member: btn.dataset.cellMem };
        renderUI(ctx);
      });
    });

    q('rstCloseCellBtn')?.addEventListener('click', () => { ui.selectedCell = null; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-set-shift]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!ui.selectedCell || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Reassign Roster Shift'))) return;
        const { date, member } = ui.selectedCell;
        const code = btn.dataset.setShift;
        roster[date] = roster[date] || {};
        roster[date][member] = code;
        await persist();
        window.OpsGuard?.log('roster:shift_updated', `${user.name} assigned ${member} -> ${SHIFT_TYPES[code]?.label} on ${date}.`, 'info');
        ctx.toast(`Updated ${member} on ${date} → ${SHIFT_TYPES[code]?.label}.`);
        renderUI(ctx);
      });
    });

    // On-Call & Escalation Tab
    q('rstJumpMimBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-postmortem-studio'));

    q('rstTestPageBtn')?.addEventListener('click', () => {
      window.OpsGuard?.log('roster:test_page', `Simulated P0 pager chain: Tier 1 ${onCallNow.primary} (5m) -> Tier 2 ${onCallNow.secondary} (10m).`, 'info');
      ctx.toast(`📟 Test Page sent to Primary (${onCallNow.primary}) & Backup (${onCallNow.secondary}) — ACK latency simulated at 42s!`, 3800);
    });

    q('rstToggleOvBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Toggle On-Call Override'))) return;
      if (activeOverride) {
        activeOverride = null;
        await persist();
        window.OpsGuard?.log('roster:override_cleared', `${user.name} cleared temporary on-call override.`, 'info');
        ctx.toast('Cleared temporary on-call override — returned to scheduled roster.');
        renderUI(ctx);
      } else {
        ui.showOverrideRow = !ui.showOverrideRow;
        renderUI(ctx);
      }
    });

    q('rstApplyOvBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Activate On-Call Override'))) return;
      const prim = q('rstOvPrimSel')?.value || team[0];
      const sec = q('rstOvSecSel')?.value || team[1] || team[0];
      const note = (q('rstOvNoteInp')?.value || 'Manual shift override').trim();
      activeOverride = { primary: prim, secondary: sec, note, at: new Date().toISOString() };
      ui.showOverrideRow = false;
      await persist();
      window.OpsGuard?.log('roster:override_activated', `${user.name} set temporary On-Call Override: Primary=${prim}, Backup=${sec}.`, 'warn');
      ctx.toast(`⚡ On-Call Override active: Primary = ${prim}, Backup = ${sec}!`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-esc-tier]').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Edit On-Call Escalation Tier'))) {
          renderUI(ctx);
          return;
        }
        const tNum = Number(sel.dataset.escTier);
        const step = escalation.find((x) => x.tier === tNum);
        if (!step) return;
        step.assignee = e.target.value;
        await persist();
        window.OpsGuard?.log('roster:escalation_updated', `Updated Escalation Tier ${tNum} assignee -> ${step.assignee}.`, 'info');
        ctx.toast(`Updated Tier ${tNum} escalation target → ${step.assignee}.`);
      });
    });

    // Swaps & PTO Tab Approvals
    activeContainer.querySelectorAll('[data-approve-swp]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Approve Swap / PTO Request'))) return;
        const sw = swaps.find((x) => x.id === btn.dataset.approveSwp);
        if (!sw) return;
        sw.status = 'Approved';
        roster[sw.date] = roster[sw.date] || {};
        if (sw.kind === 'Shift Swap' && sw.peer && sw.peer !== sw.requester) {
          const peerCurrent = getShiftFor(sw.date, sw.peer);
          const reqCurrent = getShiftFor(sw.date, sw.requester);
          roster[sw.date][sw.requester] = peerCurrent;
          roster[sw.date][sw.peer] = reqCurrent;
        } else {
          roster[sw.date][sw.requester] = sw.toShift;
        }
        await persist();
        window.OpsGuard?.log('roster:swap_approved', `${user.name} approved ${sw.id} (${sw.requester} on ${sw.date}) and applied to roster.`, 'info');
        ctx.toast(`✅ Approved ${sw.id} — live 7-day shift matrix updated!`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-decline-swp]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('lead:roster_edit', 'Decline Swap / PTO Request'))) return;
        const sw = swaps.find((x) => x.id === btn.dataset.declineSwp);
        if (!sw) return;
        sw.status = 'Declined';
        await persist();
        window.OpsGuard?.log('roster:swap_declined', `${user.name} declined ${sw.id} (${sw.requester}).`, 'warn');
        ctx.toast(`Declined request ${sw.id}.`);
        renderUI(ctx);
      });
    });

    // New Swap / PTO Modal
    const closeMod = () => { ui.showSwapModal = false; renderUI(ctx); };
    q('rstCloseModalBtn')?.addEventListener('click', closeMod);
    q('rstCancelModalBtn')?.addEventListener('click', closeMod);
    q('rstModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'rstModalBackdrop') closeMod(); });

    q('rstSaveSwapBtn')?.addEventListener('click', async () => {
      if (execReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Submit Swap / PTO Request'))) return;
      const reason = (q('rstSwReason')?.value || '').trim();
      if (!reason) { ctx.toast('Enter a brief reason or handover note.'); return; }
      const date = q('rstSwDate')?.value || weekDays[0].ymd;
      const req = q('rstSwReq')?.value || user.name;
      const created = {
        id: 'SWP-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
        kind: q('rstSwKind')?.value || 'Shift Swap',
        requester: req,
        peer: q('rstSwPeer')?.value || team[0],
        date,
        fromShift: getShiftFor(date, req),
        toShift: q('rstSwTo')?.value || 'PTO',
        reason,
        status: 'Pending Lead',
        createdAt: new Date().toISOString()
      };
      swaps.unshift(created);
      await persist();
      window.OpsGuard?.log('roster:swap_submitted', `${req} submitted ${created.kind} ${created.id} for ${date}.`, 'info');
      ui.showSwapModal = false;
      ui.tab = 'swaps';
      ctx.toast(`Submitted ${created.kind} ${created.id} for Team Lead review!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 34 MANIFEST ID)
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