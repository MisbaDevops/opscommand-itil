/* ==========================================================================
   PART 27: OpsCommand 360 — Forward Schedule of Change (FSC) & Freeze Calendar
   File: js/itil-change-calendar.js
   Exposes: window.OpsFSC (Calendar Engine, Conflict Detector, Blackouts & ICS)
   Registers: OpsModules.register('itil-change-calendar', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '27')?.id) ||
    'itil-change-calendar';
  const VAULT_NS = 'itil_change_calendar';

  // Coupled service pairs that should never overlap within a 2-hour buffer
  const COUPLED_SERVICES = [
    ['svc-webhook-dispatcher', 'svc-postgres-primary'],
    ['svc-sf-sync-bridge', 'svc-postgres-primary'],
    ['svc-billing-stripe', 'svc-postgres-primary'],
    ['svc-api-edge', 'svc-sso-gateway']
  ];

  /* ------------------------------------------------------------------------
     1. SEEDED ENTERPRISE BLACKOUT / CHANGE FREEZE WINDOWS
     ------------------------------------------------------------------------ */
  function buildSeedBlackouts() {
    return [
      {
        id: 'BLK-01',
        name: 'Peak Settlement & Billing Window (Hard Freeze)',
        severity: 'HARD', // 'HARD' | 'SOFT'
        scope: 'svc-webhook-dispatcher, svc-billing-stripe, svc-postgres-primary',
        start: '2026-12-10T15:00:00+05:30',
        end: '2026-12-10T19:00:00+05:30',
        owner: 'Dayanidhi',
        reason: 'Peak APAC/EU payment webhook settlement & Acme FinTech renewal monitoring window.',
        enabled: true
      },
      {
        id: 'BLK-02',
        name: 'Q4 Enterprise Renewal Executive Demo Window',
        severity: 'SOFT',
        scope: 'ALL',
        start: '2026-12-11T10:00:00+05:30',
        end: '2026-12-11T18:00:00+05:30',
        owner: 'Dayanidhi',
        reason: 'Zero customer-facing UI or SSO disruptions during Kinetix Health & Heritage Bancorp QBRs.',
        enabled: true
      },
      {
        id: 'BLK-03',
        name: 'Global Compliance & Audit Snapshot Cutover',
        severity: 'HARD',
        scope: 'svc-postgres-primary, svc-sf-sync-bridge',
        start: '2026-12-14T00:00:00+05:30',
        end: '2026-12-14T06:00:00+05:30',
        owner: 'SecOps',
        reason: 'Quarterly SOC2 immutable database & audit-ledger archival window.',
        enabled: true
      },
      {
        id: 'BLK-04',
        name: 'Year-End Holiday Production Code Freeze',
        severity: 'HARD',
        scope: 'ALL',
        start: '2026-12-24T00:00:00+05:30',
        end: '2027-01-02T23:59:00+05:30',
        owner: 'CAB Chair',
        reason: 'Emergency ECAB P0 security/outage hotfixes only during reduced holiday staffing.',
        enabled: true
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let blackouts = buildSeedBlackouts();
  let windowOverrides = {}; // { [chgId]: { windowStart, windowEnd } }

  const ui = {
    tab: 'calendar', // 'calendar' | 'conflicts' | 'blackouts' | 'gantt'
    weekStartIso: '2026-12-09', // Anchored so Dec 9–15, 2026 shows all active Hub 4 RFCs
    selectedChgId: '',
    serviceFilter: 'all',
    typeFilter: 'all',
    ganttDate: '2026-12-10',
    showNewBlkModal: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (fsc- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('fsc-styles')) return;
    const style = document.createElement('style');
    style.id = 'fsc-styles';
    style.textContent = `
      .fsc-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .fsc-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .fsc-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .fsc-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .fsc-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .fsc-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .fsc-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .fsc-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .fsc-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .fsc-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .fsc-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .fsc-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .fsc-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .fsc-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .fsc-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .fsc-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .fsc-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .fsc-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      /* 7-Day Forward Schedule Grid */
      .fsc-week-grid {
        display: grid; grid-template-columns: repeat(7, minmax(150px, 1fr)); gap: 10px;
        overflow-x: auto; padding-bottom: 4px;
      }
      .fsc-day-col {
        min-height: 280px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column;
        overflow: hidden;
      }
      .fsc-day-col.is-today {
        border-color: var(--accent-primary);
        box-shadow: 0 0 0 1px rgba(14, 165, 233, 0.25);
      }
      .fsc-day-head {
        padding: 10px 11px; border-bottom: 1px solid var(--border-subtle);
        display: flex; justify-content: space-between; align-items: center; gap: 4px;
        background: var(--bg-input);
      }
      .fsc-day-body { padding: 8px; display: flex; flex-direction: column; gap: 7px; flex: 1; }

      .fsc-blk-strip {
        padding: 6px 8px; border-radius: 8px; font-size: 10.5px; font-weight: 700; line-height: 1.35;
        background: rgba(244, 63, 94, 0.14); border: 1px dashed rgba(244, 63, 94, 0.55);
        color: var(--status-crit);
      }
      .fsc-blk-strip.soft {
        background: rgba(245, 158, 11, 0.14); border-color: rgba(245, 158, 11, 0.55);
        color: var(--status-warn);
      }

      .fsc-event-pill {
        padding: 8px 9px; border-radius: 10px; background: var(--bg-surface);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        cursor: pointer; display: flex; flex-direction: column; gap: 4px; text-align: left;
        transition: transform 160ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .fsc-event-pill:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .fsc-event-pill.selected { background: rgba(14, 165, 233, 0.15); border-color: var(--accent-primary); }
      .fsc-event-pill.t-Emergency { border-left-color: var(--status-crit); }
      .fsc-event-pill.t-Standard { border-left-color: var(--status-ok); }
      .fsc-event-pill.has-conflict { box-shadow: 0 0 0 1.5px rgba(244, 63, 94, 0.55); }

      /* Gantt 24-Hour Timeline */
      .fsc-gantt-wrap { display: flex; flex-direction: column; gap: 8px; overflow-x: auto; }
      .fsc-gantt-row {
        display: grid; grid-template-columns: 230px minmax(520px, 1fr); gap: 12px; align-items: center;
        padding: 9px 12px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .fsc-gantt-track {
        position: relative; height: 28px; border-radius: 8px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); overflow: hidden;
      }
      .fsc-gantt-bar {
        position: absolute; top: 3px; bottom: 3px; border-radius: 6px; min-width: 14px;
        display: flex; align-items: center; padding: 0 7px; font-family: var(--font-mono);
        font-size: 10.5px; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden;
      }
      .fsc-gantt-blk {
        position: absolute; top: 0; bottom: 0;
        background: repeating-linear-gradient(45deg, rgba(244,63,94,0.16), rgba(244,63,94,0.16) 6px, rgba(244,63,94,0.05) 6px, rgba(244,63,94,0.05) 12px);
        border-left: 1px dashed rgba(244, 63, 94, 0.65); border-right: 1px dashed rgba(244, 63, 94, 0.65);
      }

      .fsc-conflict-card {
        padding: 15px 18px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-crit);
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
      }
      .fsc-conflict-card.sev-WARN { border-left-color: var(--status-warn); }

      .fsc-blk-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 14px; }
      .fsc-blk-card {
        padding: 16px 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        border-left: 4px solid var(--status-crit); box-shadow: var(--shadow-sm), var(--glass-rim);
        display: flex; flex-direction: column; gap: 9px; flex-shrink: 0;
      }
      .fsc-blk-card.soft { border-left-color: var(--status-warn); }
      .fsc-blk-card.disabled { opacity: 0.62; border-left-color: var(--text-muted); }

      .fsc-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .fsc-input, .fsc-select, .fsc-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .fsc-input:focus, .fsc-select:focus, .fsc-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .fsc-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; max-height: 300px; overflow-y: auto;
      }

      .fsc-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .fsc-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .fsc-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .fsc-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .fsc-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .fsc-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .fsc-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .fsc-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .fsc-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .fsc-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .fsc-modal-box {
        width: 100%; max-width: 600px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 900px) {
        .fsc-wrap { gap: 14px; }
        .fsc-header { padding: 16px; }
        .fsc-header h2 { font-size: 17px; }
        .fsc-toolbar { width: 100%; }
        .fsc-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .fsc-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .fsc-stat { padding: 13px 14px; }
        .fsc-stat-val { font-size: 20px; }
        .fsc-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .fsc-tabs::-webkit-scrollbar { display: none; }
        .fsc-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .fsc-blk-grid, .fsc-form-grid { grid-template-columns: 1fr; }
        .fsc-gantt-row { grid-template-columns: 1fr; gap: 6px; }
        .fsc-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. DATA BRIDGE (PART 26), COLLISION RADAR, DATE MATH & ICS EXPORTER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function ensureChangesEngine() {
    if (window.OpsChanges) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'js/itil-change-cab.js';
      s.async = true;
      s.onload = () => resolve(Boolean(window.OpsChanges));
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  function toYmd(d) {
    const dt = new Date(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function toLocalInputVal(iso) {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return '2026-12-12T02:00';
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    const hh = String(dt.getHours()).padStart(2, '0');
    const mm = String(dt.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}T${hh}:${mm}`;
  }

  function addDaysYmd(ymd, delta) {
    const [y, m, d] = ymd.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + delta);
    return toYmd(dt);
  }

  function formatShortTime(iso) {
    try {
      return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  function getLiveChanges() {
    const raw = window.OpsChanges?.list?.() || [];
    return raw.map((c) => {
      const ov = windowOverrides[c.id];
      return ov ? { ...c, windowStart: ov.windowStart, windowEnd: ov.windowEnd } : c;
    });
  }

  function intervalsOverlap(s1, e1, s2, e2, bufferMs = 0) {
    const a1 = new Date(s1).getTime() - bufferMs;
    const b1 = new Date(e1).getTime() + bufferMs;
    const a2 = new Date(s2).getTime();
    const b2 = new Date(e2).getTime();
    if ([a1, b1, a2, b2].some(Number.isNaN)) return false;
    return a1 < b2 && a2 < b1;
  }

  function servicesCoupled(s1, s2) {
    if (!s1 || !s2) return false;
    if (s1 === s2) return true;
    return COUPLED_SERVICES.some(([a, b]) => (a === s1 && b === s2) || (a === s2 && b === s1));
  }

  function blackoutMatchesService(blk, service) {
    if (!blk.enabled) return false;
    const sc = String(blk.scope || 'ALL').toUpperCase();
    if (sc === 'ALL' || sc.includes('*')) return true;
    return blk.scope.toLowerCase().includes(String(service || '').toLowerCase());
  }

  function detectConflicts(changeList) {
    const conflicts = [];
    const active = changeList.filter((c) => !['Rejected', 'Completed', 'Rolled Back'].includes(c.status));
    const frozenServices = window.OpsSLO?.getFrozenServices?.() || ['svc-webhook-dispatcher'];

    // 1. Blackout Overlaps
    active.forEach((c) => {
      blackouts.forEach((b) => {
        if (!blackoutMatchesService(b, c.service)) return;
        if (intervalsOverlap(c.windowStart, c.windowEnd, b.start, b.end, 0)) {
          const isExempt = c.type === 'Emergency' && b.severity === 'SOFT';
          if (isExempt) return;
          conflicts.push({
            id: `CNF-BLK-${c.id}-${b.id}`,
            kind: 'BLACKOUT_OVERLAP',
            severity: b.severity === 'HARD' ? 'CRITICAL' : 'WARN',
            chgId: c.id,
            title: `${c.id} overlaps ${b.severity} Freeze: ${b.name}`,
            detail: `${c.service} (${formatShortTime(c.windowStart)}–${formatShortTime(c.windowEnd)}) collides with freeze window (${b.reason})`,
            suggestion: 'Move to off-peak 02:00 AM maintenance slot'
          });
        }
      });

      // 2. Part 21 SLO Freeze Violation
      if (frozenServices.includes(c.service) && !c.isHotfix && c.type !== 'Emergency') {
        conflicts.push({
          id: `CNF-SLO-${c.id}`,
          kind: 'SLO_FREEZE',
          severity: 'CRITICAL',
          chgId: c.id,
          title: `${c.id} violates Part 21 SLO Feature Freeze on ${c.service}`,
          detail: 'Non-hotfix change scheduled while error budget is below 20% Feature Freeze threshold.',
          suggestion: 'Defer change until error budget recovers or mark Emergency Hotfix'
        });
      }
    });

    // 3. Coupled Service / Same-CI Window Collisions (within 2h buffer)
    const twoHr = 2 * 3600 * 1000;
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        if (!servicesCoupled(a.service, b.service)) continue;
        if (intervalsOverlap(a.windowStart, a.windowEnd, b.windowStart, b.windowEnd, twoHr)) {
          conflicts.push({
            id: `CNF-DEP-${a.id}-${b.id}`,
            kind: 'SERVICE_COLLISION',
            severity: a.service === b.service ? 'CRITICAL' : 'WARN',
            chgId: b.id,
            peerChgId: a.id,
            title: `Coupled Service Collision: ${a.id} (${a.service}) ↔ ${b.id} (${b.service})`,
            detail: `Both changes run within a 2-hour blast-radius buffer (${toYmd(a.windowStart)} ${formatShortTime(a.windowStart)} vs ${formatShortTime(b.windowStart)}).`,
            suggestion: 'Stagger second change by ≥ 4 hours or move to next off-peak slot'
          });
        }
      }
    }

    return conflicts;
  }

  function findNextCleanSlot(chg, allChanges) {
    // Search forward from the later of today or the RFC's planned day in 1-day steps for an off-peak 02:00 AM IST slot
    const durationMs = Math.max(30 * 60000, new Date(chg.windowEnd).getTime() - new Date(chg.windowStart).getTime() || 3600000);
    const chgMs = new Date(chg.windowStart || '').getTime();
    const baseYmd = toYmd(new Date(Math.max(Date.now(), Number.isFinite(chgMs) ? chgMs : Date.now(), new Date('2026-12-10T00:00:00+05:30').getTime())));
    for (let offset = 1; offset <= 30; offset++) {
      const candidateYmd = addDaysYmd(baseYmd, offset);
      const candidateStart = new Date(`${candidateYmd}T02:00:00+05:30`);
      if (Number.isNaN(candidateStart.getTime())) continue;
      const candidateEnd = new Date(candidateStart.getTime() + durationMs);
      const hitsBlackout = blackouts.some((b) => blackoutMatchesService(b, chg.service) && intervalsOverlap(candidateStart, candidateEnd, b.start, b.end, 0));
      const hitsPeer = allChanges.some((other) => other.id !== chg.id && !['Rejected', 'Completed', 'Rolled Back'].includes(other.status) && servicesCoupled(other.service, chg.service) && intervalsOverlap(candidateStart, candidateEnd, other.windowStart, other.windowEnd, 2 * 3600000));
      if (!hitsBlackout && !hitsPeer) {
        return { windowStart: candidateStart.toISOString(), windowEnd: candidateEnd.toISOString() };
      }
    }
    const fallbackStart = new Date(`${addDaysYmd(baseYmd, 31)}T02:00:00+05:30`);
    return { windowStart: fallbackStart.toISOString(), windowEnd: new Date(fallbackStart.getTime() + durationMs).toISOString() };
  }

  function buildIcsFile(changeList) {
    const fmtIcs = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//OpsCommand 360//ITIL Forward Schedule of Change//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];
    changeList.filter((c) => c.status !== 'Rejected').forEach((c) => {
      lines.push(
        'BEGIN:VEVENT',
        `UID:${c.id}@opscommand360.local`,
        `DTSTAMP:${fmtIcs(new Date().toISOString())}`,
        `DTSTART:${fmtIcs(c.windowStart)}`,
        `DTEND:${fmtIcs(c.windowEnd)}`,
        `SUMMARY:[${c.id} ${c.type}] ${c.title.replace(/[\r\n]+/g, ' ')}`,
        `DESCRIPTION:Service: ${c.service} | Status: ${c.status} | Owner: ${c.owner} | Backout: ${(c.backoutPlan || '').replace(/[\r\n]+/g, ' ')}`,
        `LOCATION:${c.env || 'prod'}`,
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const savedB = await window.OpsVault.ns(VAULT_NS).get('blackouts_v1');
        const savedOv = await window.OpsVault.ns(VAULT_NS).get('window_overrides_v1');
        if (Array.isArray(savedB) && savedB.length) blackouts = savedB;
        if (savedOv && typeof savedOv === 'object') windowOverrides = savedOv;
      } catch {}
    }
  }

  async function persist() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    await ns.set('blackouts_v1', blackouts, { pinned: true });
    await ns.set('window_overrides_v1', windowOverrides, { pinned: true });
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

  const OpsFSC = {
    async ready() { await Promise.all([hydrate(), ensureChangesEngine()]); return { changes: getLiveChanges(), blackouts }; },
    listBlackouts: () => blackouts.slice(),
    getConflicts: () => detectConflicts(getLiveChanges()),
    exportIcs: () => buildIcsFile(getLiveChanges())
  };
  window.OpsFSC = OpsFSC;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([hydrate(), ensureChangesEngine()]);
    if (window.OpsChanges?.ready) await window.OpsChanges.ready();
    if (!activeContainer) return;

    const allChanges = getLiveChanges();
    const conflicts = detectConflicts(allChanges);
    const conflictByChg = new Set(conflicts.map((c) => c.chgId));

    const services = Array.from(new Set(allChanges.map((c) => c.service))).sort();
    const filteredChanges = allChanges.filter((c) => {
      if (ui.serviceFilter !== 'all' && c.service !== ui.serviceFilter) return false;
      if (ui.typeFilter !== 'all' && c.type !== ui.typeFilter) return false;
      return true;
    });

    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const ymd = addDaysYmd(ui.weekStartIso, i);
      const dt = new Date(ymd + 'T00:00:00');
      return {
        ymd,
        dow: dt.toLocaleDateString(undefined, { weekday: 'short' }),
        label: dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        isToday: ymd === '2026-12-10'
      };
    });

    const selectedChg = allChanges.find((c) => c.id === ui.selectedChgId) || null;
    const critConflicts = conflicts.filter((c) => c.severity === 'CRITICAL').length;
    const activeBlackouts = blackouts.filter((b) => b.enabled).length;
    const weekChangeCount = filteredChanges.filter((c) => weekDays.some((d) => d.ymd === toYmd(c.windowStart))).length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="fsc-wrap">
        <!-- HEADER -->
        <section class="fsc-header">
          <div>
            <h2>
              📅 Forward Schedule of Change (FSC) &amp; Freeze Calendar
              <span class="fsc-badge fsc-b-info">HUB 4 • 4/6 LIVE</span>
              <span class="fsc-badge ${critConflicts ? 'fsc-b-crit' : conflicts.length ? 'fsc-b-warn' : 'fsc-b-ok'}">
                ${conflicts.length ? `⚠️ ${conflicts.length} COLLISION(S) DETECTED` : '✓ ZERO SCHEDULE CONFLICTS'}
              </span>
            </h2>
            <p>Visualize approved &amp; pending Part 26 RFC windows, enforce enterprise blackout freezes, auto-resolve service collisions, and export iCal (.ics).</p>
          </div>
          <div class="fsc-toolbar">
            <button type="button" class="btn-secondary" id="fscExportIcsBtn">📆 Export .ics (Calendar)</button>
            <button type="button" class="btn-secondary" id="fscExportCsvBtn">⬇ Export .csv</button>
            <button type="button" class="btn-secondary" id="fscAiBriefBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Auditing Schedule...' : '🤖 AI Schedule Risk Brief'}
            </button>
            <button type="button" class="btn-primary" id="fscNewBlkBtn" ${isReadOnly ? 'disabled' : ''}>+ Add Freeze Window</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="fsc-stats">
          <div class="fsc-stat">
            <div class="fsc-stat-lbl">Changes This Week</div>
            <div class="fsc-stat-val" style="color:var(--accent-primary);">${weekChangeCount}</div>
            <div class="fsc-stat-sub">${allChanges.length} total RFCs synced from Part 26</div>
          </div>
          <div class="fsc-stat">
            <div class="fsc-stat-lbl">Schedule Collisions</div>
            <div class="fsc-stat-val" style="color:${critConflicts ? 'var(--status-crit)' : conflicts.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${conflicts.length}</div>
            <div class="fsc-stat-sub">${critConflicts} critical freeze/SLO blockers</div>
          </div>
          <div class="fsc-stat">
            <div class="fsc-stat-lbl">Active Freeze Windows</div>
            <div class="fsc-stat-val" style="color:var(--status-warn);">${activeBlackouts}</div>
            <div class="fsc-stat-sub">${blackouts.filter((b) => b.enabled && b.severity === 'HARD').length} Hard • ${blackouts.filter((b) => b.enabled && b.severity === 'SOFT').length} Soft freezes</div>
          </div>
          <div class="fsc-stat">
            <div class="fsc-stat-lbl">Emergency / High-Risk</div>
            <div class="fsc-stat-val">${allChanges.filter((c) => c.type === 'Emergency' || (c.risk?.score || 0) >= 70).length}</div>
            <div class="fsc-stat-sub">Monitored for blast-radius overlap</div>
          </div>
        </section>

        <!-- AI SCHEDULE BRIEF -->
        ${ui.aiBrief ? `
          <section class="fsc-card">
            <div class="fsc-card-head">
              <span>🤖 AI Forward Schedule &amp; Collision Advisory <span class="fsc-badge fsc-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="fsc-mini-btn" id="fscCopyAiBtn">📋 Copy</button>
                <button type="button" class="fsc-mini-btn" id="fscCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="fsc-card-body">
              <div class="fsc-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="fsc-tabs">
          <button type="button" class="fsc-tab ${ui.tab === 'calendar' ? 'active' : ''}" data-fsc-tab="calendar">📅 7-Day Schedule Grid</button>
          <button type="button" class="fsc-tab ${ui.tab === 'conflicts' ? 'active' : ''}" data-fsc-tab="conflicts">🚨 Collision Radar (${conflicts.length})</button>
          <button type="button" class="fsc-tab ${ui.tab === 'gantt' ? 'active' : ''}" data-fsc-tab="gantt">⏱️ 24h Window Gantt</button>
          <button type="button" class="fsc-tab ${ui.tab === 'blackouts' ? 'active' : ''}" data-fsc-tab="blackouts">❄️ Freeze &amp; Blackouts (${activeBlackouts})</button>
        </div>

        ${ui.tab === 'calendar' ? renderCalendarTab(weekDays, filteredChanges, selectedChg, conflictByChg, services, isReadOnly) : ''}
        ${ui.tab === 'conflicts' ? renderConflictsTab(conflicts, allChanges, isReadOnly) : ''}
        ${ui.tab === 'gantt' ? renderGanttTab(allChanges, weekDays) : ''}
        ${ui.tab === 'blackouts' ? renderBlackoutsTab(isReadOnly) : ''}
      </div>

      ${ui.showNewBlkModal ? renderNewBlackoutModal() : ''}
    `;

    wireEvents(ctx, allChanges, conflicts, selectedChg, user, isReadOnly);
  }

  function renderCalendarTab(weekDays, filteredChanges, selectedChg, conflictByChg, services, isReadOnly) {
    return `
      <section class="fsc-card">
        <div class="fsc-card-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="fsc-mini-btn" id="fscPrevWeekBtn">◀ Prev Week</button>
            <button type="button" class="fsc-mini-btn" id="fscTodayWeekBtn">● Current Week (Dec 9–15)</button>
            <button type="button" class="fsc-mini-btn" id="fscNextWeekBtn">Next Week ▶</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select id="fscSvcFilterSel" class="fsc-select" style="width:auto;padding:5px 10px;font-size:12px;">
              <option value="all">All Services</option>
              ${services.map((s) => `<option value="${escapeHtml(s)}" ${ui.serviceFilter === s ? 'selected' : ''}>${escapeHtml(s)}</option>`).join('')}
            </select>
            <select id="fscTypeFilterSel" class="fsc-select" style="width:auto;padding:5px 10px;font-size:12px;">
              <option value="all" ${ui.typeFilter === 'all' ? 'selected' : ''}>All Types</option>
              <option value="Emergency" ${ui.typeFilter === 'Emergency' ? 'selected' : ''}>Emergency</option>
              <option value="Normal" ${ui.typeFilter === 'Normal' ? 'selected' : ''}>Normal</option>
              <option value="Standard" ${ui.typeFilter === 'Standard' ? 'selected' : ''}>Standard</option>
            </select>
            <button type="button" class="fsc-mini-btn" id="fscOpenCabBtn">⚖️ Open Part 26 CAB</button>
          </div>
        </div>
        <div class="fsc-card-body">
          <!-- 7-Day Column Calendar -->
          <div class="fsc-week-grid">
            ${weekDays.map((day) => {
              const dayStart = `${day.ymd}T00:00:00+05:30`;
              const dayEnd = `${day.ymd}T23:59:59+05:30`;
              const dayBlks = blackouts.filter((b) => b.enabled && intervalsOverlap(b.start, b.end, dayStart, dayEnd, 0));
              const dayChgs = filteredChanges
                .filter((c) => toYmd(c.windowStart) === day.ymd)
                .sort((a, b) => new Date(a.windowStart) - new Date(b.windowStart));

              return `
                <div class="fsc-day-col ${day.isToday ? 'is-today' : ''}">
                  <div class="fsc-day-head">
                    <div>
                      <strong style="font-size:12.5px;">${escapeHtml(day.dow)}</strong>
                      <span style="font-size:11.5px;color:var(--text-muted);margin-left:4px;">${escapeHtml(day.label)}</span>
                    </div>
                    ${day.isToday ? '<span class="fsc-badge fsc-b-info" style="font-size:9.5px;padding:1px 6px;">TODAY</span>' : `<span style="font-size:11px;color:var(--text-muted);">${dayChgs.length}</span>`}
                  </div>
                  <div class="fsc-day-body">
                    ${dayBlks.map((b) => `
                      <div class="fsc-blk-strip ${b.severity === 'SOFT' ? 'soft' : ''}" title="${escapeHtml(b.reason)}">
                        ❄️ ${escapeHtml(b.severity)}: ${escapeHtml(b.name.slice(0, 32))}
                      </div>
                    `).join('')}

                    ${dayChgs.map((c) => {
                      const hasConf = conflictByChg.has(c.id);
                      const isSel = selectedChg && selectedChg.id === c.id;
                      return `
                        <button type="button" class="fsc-event-pill t-${escapeHtml(c.type)} ${hasConf ? 'has-conflict' : ''} ${isSel ? 'selected' : ''}" data-pick-fsc="${escapeHtml(c.id)}">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;width:100%;font-family:var(--font-mono);font-size:10px;">
                            <strong>${escapeHtml(c.id)}</strong>
                            <span style="color:var(--text-muted);">${formatShortTime(c.windowStart)}</span>
                          </div>
                          <div style="font-size:11.5px;font-weight:700;color:var(--text-primary);line-height:1.3;">${escapeHtml(c.title.slice(0, 44))}${c.title.length > 44 ? '…' : ''}</div>
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;font-size:10px;color:var(--text-muted);">
                            <code>${escapeHtml(c.service.replace('svc-', ''))}</code>
                            ${hasConf ? '<span style="color:var(--status-crit);font-weight:800;">⚠️</span>' : `<span>${escapeHtml(c.status)}</span>`}
                          </div>
                        </button>
                      `;
                    }).join('') || (!dayBlks.length ? `<div style="font-size:11px;color:var(--text-muted);text-align:center;padding:24px 6px;">Clear window</div>` : '')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- SELECTED RFC QUICK RESCHEDULE & INSPECTOR BAR -->
          ${selectedChg ? `
            <div style="padding:15px 18px;border-radius:14px;background:var(--bg-elevated);border:1px solid var(--accent-primary);display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <strong>${escapeHtml(selectedChg.id)}</strong>
                    <span class="fsc-badge ${selectedChg.type === 'Emergency' ? 'fsc-b-crit' : selectedChg.type === 'Standard' ? 'fsc-b-ok' : 'fsc-b-info'}">${escapeHtml(selectedChg.type)}</span>
                    <span class="fsc-badge fsc-b-muted">${escapeHtml(selectedChg.status)}</span>
                    <span class="fsc-badge fsc-b-muted">${escapeHtml(selectedChg.service)}</span>
                    ${conflictByChg.has(selectedChg.id) ? '<span class="fsc-badge fsc-b-crit">⚠️ HAS SCHEDULE CONFLICT</span>' : '<span class="fsc-badge fsc-b-ok">✓ CLEAN WINDOW</span>'}
                  </div>
                  <strong style="font-size:14.5px;">${escapeHtml(selectedChg.title)}</strong>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">Owner: ${escapeHtml(selectedChg.owner)} &bull; Env: <code>${escapeHtml(selectedChg.env)}</code></div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${selectedChg.linkedCaseId ? `<button type="button" class="fsc-mini-btn" data-open-case="${escapeHtml(selectedChg.linkedCaseId)}">🔎 Case #${escapeHtml(selectedChg.linkedCaseNumber)}</button>` : ''}
                  <button type="button" class="fsc-mini-btn" id="fscJumpCabSelBtn">⚖️ Edit in Part 26</button>
                  <button type="button" class="fsc-mini-btn" id="fscCloseInspectorBtn">✕</button>
                </div>
              </div>

              ${!isReadOnly ? `
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;padding-top:8px;border-top:1px solid var(--border-subtle);">
                  <div style="flex:1;min-width:190px;">
                    <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Window Start</label>
                    <input type="datetime-local" id="fscReschStart" class="fsc-input" value="${toLocalInputVal(selectedChg.windowStart)}" />
                  </div>
                  <div style="flex:1;min-width:190px;">
                    <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:4px;">Window End</label>
                    <input type="datetime-local" id="fscReschEnd" class="fsc-input" value="${toLocalInputVal(selectedChg.windowEnd)}" />
                  </div>
                  <button type="button" class="btn-secondary" style="padding:8px 13px;font-size:12px;" data-auto-slot="${escapeHtml(selectedChg.id)}">⚡ Auto-Pick Clean Slot</button>
                  <button type="button" class="btn-primary" style="padding:8px 14px;font-size:12px;" id="fscSaveReschBtn">💾 Save Window</button>
                </div>
              ` : ''}
            </div>
          ` : `
            <div style="font-size:12px;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
              <span>Click any change card above to inspect or reschedule its deployment window.</span>
              <span>Legend: <strong style="color:var(--status-crit);">▌ Emergency</strong> &nbsp; <strong style="color:var(--status-info);">▌ Normal</strong> &nbsp; <strong style="color:var(--status-ok);">▌ Standard</strong> &nbsp; <strong style="color:var(--status-crit);">⚠️ Conflict</strong></span>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderConflictsTab(conflicts, allChanges, isReadOnly) {
    return `
      <section class="fsc-card">
        <div class="fsc-card-head">
          <span>🚨 Automated Collision, Freeze &amp; SLO Conflict Radar (${conflicts.length})</span>
          <span class="fsc-badge fsc-b-info">2-Hour Blast-Radius Buffer</span>
        </div>
        <div class="fsc-card-body">
          ${conflicts.length ? conflicts.map((cf) => `
            <div class="fsc-conflict-card sev-${escapeHtml(cf.severity)}">
              <div style="flex:1;min-width:250px;">
                <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
                  <span class="fsc-badge ${cf.severity === 'CRITICAL' ? 'fsc-b-crit' : 'fsc-b-warn'}">${escapeHtml(cf.severity)}</span>
                  <span class="fsc-badge fsc-b-muted">${escapeHtml(cf.kind.replace(/_/g, ' '))}</span>
                  <strong>${escapeHtml(cf.title)}</strong>
                </div>
                <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(cf.detail)}</div>
                <div style="font-size:11.5px;color:var(--accent-primary);margin-top:4px;">💡 Recommended Fix: ${escapeHtml(cf.suggestion)}</div>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" class="fsc-mini-btn" data-jump-cal="${escapeHtml(cf.chgId)}">📅 Locate on Grid</button>
                ${!isReadOnly && cf.kind !== 'SLO_FREEZE' ? `
                  <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-auto-slot="${escapeHtml(cf.chgId)}">⚡ Auto-Move to Clean Slot</button>
                ` : ''}
              </div>
            </div>
          `).join('') : `
            <div style="text-align:center;padding:34px;">
              <div style="font-size:28px;margin-bottom:6px;">✅</div>
              <strong>Zero Schedule Collisions Detected</strong>
              <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">All active RFC maintenance windows are clear of freeze periods and coupled-service overlaps.</p>
            </div>
          `}
        </div>
      </section>
    `;
  }

  function renderGanttTab(allChanges, weekDays) {
    const dayStart = new Date(`${ui.ganttDate}T00:00:00+05:30`).getTime();
    const dayMs = 24 * 3600 * 1000;
    const dayEnd = dayStart + dayMs;

    const dayBlks = blackouts.filter((b) => b.enabled && intervalsOverlap(b.start, b.end, dayStart, dayEnd, 0));
    const dayChgs = allChanges.filter((c) => intervalsOverlap(c.windowStart, c.windowEnd, dayStart, dayEnd, 0));

    const pctPos = (iso) => {
      const t = new Date(iso).getTime();
      return Math.max(0, Math.min(100, ((t - dayStart) / dayMs) * 100));
    };

    return `
      <section class="fsc-card">
        <div class="fsc-card-head">
          <span>⏱️ 24-Hour Maintenance Window Gantt</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${weekDays.map((d) => `
              <button type="button" class="fsc-mini-btn" style="padding:4px 9px;font-size:11.5px;${ui.ganttDate === d.ymd ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-gantt-day="${d.ymd}">
                ${d.dow} ${d.label}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="fsc-card-body">
          <div class="fsc-gantt-wrap">
            <!-- Hourly Ruler -->
            <div class="fsc-gantt-row" style="background:transparent;border:none;padding:0 12px;">
              <span style="font-size:11px;font-weight:700;color:var(--text-muted);">RFC / SERVICE CI</span>
              <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);">
                <span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span><span>16:00</span><span>20:00</span><span>24:00</span>
              </div>
            </div>

            ${dayChgs.length ? dayChgs.map((c) => {
              const left = pctPos(c.windowStart);
              const right = Math.max(left + 3, pctPos(c.windowEnd));
              const col = c.type === 'Emergency' ? '#f43f5e' : c.type === 'Standard' ? '#10b981' : '#0ea5e9';
              return `
                <div class="fsc-gantt-row">
                  <div style="min-width:0;">
                    <strong style="font-size:12.5px;">${escapeHtml(c.id)}</strong>
                    <span class="fsc-badge fsc-b-muted" style="font-size:9.5px;padding:1px 6px;margin-left:4px;">${escapeHtml(c.type)}</span>
                    <div style="font-size:11px;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(c.service)} • ${formatShortTime(c.windowStart)}–${formatShortTime(c.windowEnd)}</div>
                  </div>
                  <div class="fsc-gantt-track">
                    ${dayBlks.map((b) => {
                      const bl = pctPos(b.start);
                      const br = Math.max(bl + 2, pctPos(b.end));
                      return `<div class="fsc-gantt-blk" style="left:${bl.toFixed(1)}%;width:${(br - bl).toFixed(1)}%;" title="Freeze: ${escapeHtml(b.name)}"></div>`;
                    }).join('')}
                    <div class="fsc-gantt-bar" style="left:${left.toFixed(1)}%;width:${(right - left).toFixed(1)}%;background:${col};" title="${escapeHtml(c.title)}">
                      ${escapeHtml(c.id)}
                    </div>
                  </div>
                </div>
              `;
            }).join('') : `<div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">No RFCs scheduled on ${escapeHtml(ui.ganttDate)}. Pick another day above.</div>`}
          </div>
          <div style="font-size:11.5px;color:var(--text-muted);">
            Hatched red bands indicate active Freeze / Blackout periods on ${escapeHtml(ui.ganttDate)} (${dayBlks.length} active).
          </div>
        </div>
      </section>
    `;
  }

  function renderBlackoutsTab(isReadOnly) {
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <span style="font-size:13px;color:var(--text-secondary);">Hard freezes flag all overlapping changes; Soft freezes warn Normal changes while allowing Emergency ECAB hotfixes.</span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="fsc-mini-btn" id="fscResetBlkBtn">↺ Reset Demo Freezes</button>
          ${!isReadOnly ? `<button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" id="fscNewBlkBtn2">+ Add Freeze Window</button>` : ''}
        </div>
      </div>

      <div class="fsc-blk-grid">
        ${blackouts.map((b) => `
          <article class="fsc-blk-card ${b.severity === 'SOFT' ? 'soft' : ''} ${!b.enabled ? 'disabled' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
              <div style="display:flex;gap:6px;align-items:center;">
                <strong>${escapeHtml(b.id)}</strong>
                <span class="fsc-badge ${b.severity === 'HARD' ? 'fsc-b-crit' : 'fsc-b-warn'}">${escapeHtml(b.severity)} FREEZE</span>
                <span class="fsc-badge ${b.enabled ? 'fsc-b-ok' : 'fsc-b-muted'}">${b.enabled ? 'ACTIVE' : 'PAUSED'}</span>
              </div>
              <span style="font-size:11px;color:var(--text-muted);">Owner: ${escapeHtml(b.owner)}</span>
            </div>
            <h3 style="margin:0;font-size:15px;">❄️ ${escapeHtml(b.name)}</h3>
            <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--accent-primary);">
              ${new Date(b.start).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              →
              ${new Date(b.end).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(b.reason)}</div>
            <div style="font-size:11.5px;color:var(--text-muted);">Scope: <code>${escapeHtml(b.scope)}</code></div>
            ${!isReadOnly ? `
              <div style="display:flex;justify-content:flex-end;gap:6px;padding-top:6px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="fsc-mini-btn" data-toggle-blk="${escapeHtml(b.id)}">${b.enabled ? '⏸ Pause' : '▶ Enable'}</button>
                <button type="button" class="fsc-mini-btn" data-del-blk="${escapeHtml(b.id)}">🗑️</button>
              </div>
            ` : ''}
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderNewBlackoutModal() {
    return `
      <div class="modal-backdrop" id="fscModalBackdrop">
        <div class="fsc-modal-box">
          <div class="fsc-card-head">
            <span>❄️ Add Enterprise Blackout / Change Freeze Window</span>
            <button type="button" class="icon-btn" id="fscCloseModalBtn">✕</button>
          </div>
          <div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Freeze Window Name *</label>
              <input type="text" id="fscBlkName" class="fsc-input" placeholder="e.g. Monthly Payroll & Invoice Cutover Freeze" />
            </div>
            <div class="fsc-form-grid">
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Freeze Severity</label>
                <select id="fscBlkSev" class="fsc-select">
                  <option value="HARD" selected>HARD (Block All Non-ECAB Changes)</option>
                  <option value="SOFT">SOFT (Warn Normal Changes)</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Service Scope (ALL or comma list)</label>
                <input type="text" id="fscBlkScope" class="fsc-input" value="ALL" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Start Date &amp; Time</label>
                <input type="datetime-local" id="fscBlkStart" class="fsc-input" value="2026-12-12T10:00" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">End Date &amp; Time</label>
                <input type="datetime-local" id="fscBlkEnd" class="fsc-input" value="2026-12-12T18:00" />
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Business Justification *</label>
              <input type="text" id="fscBlkReason" class="fsc-input" placeholder="e.g. Zero-disruption period for Enterprise renewal audit..." />
            </div>
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="fscCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="fscSaveBlkBtn">Publish Freeze Window</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  async function applyReschedule(chgId, startIso, endIso, ctx, user) {
    const liveRef = window.OpsChanges?.getById?.(chgId);
    const prevOv = windowOverrides[chgId];
    windowOverrides[chgId] = {
      windowStart: startIso,
      windowEnd: endIso,
      origWindowStart: prevOv?.origWindowStart || liveRef?.windowStart || '',
      origWindowEnd: prevOv?.origWindowEnd || liveRef?.windowEnd || ''
    };
    // Also update live Part 26 object in memory if present
    if (liveRef) {
      liveRef.windowStart = startIso;
      liveRef.windowEnd = endIso;
      liveRef.isPeakWindow = new Date(startIso).getHours() >= 9 && new Date(startIso).getHours() <= 19;
      liveRef.updatedAt = new Date().toISOString();
    }
    await persist();
    window.OpsGuard?.log('fsc:rescheduled', `${user.name} rescheduled ${chgId} to ${toYmd(startIso)} ${formatShortTime(startIso)}.`, 'info');
    ctx.toast(`📅 Rescheduled ${chgId} → ${toYmd(startIso)} ${formatShortTime(startIso)}!`);
  }

  function wireEvents(ctx, allChanges, conflicts, selectedChg, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-fsc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.fscTab; renderUI(ctx); });
    });

    // Header Actions
    const openBlkModal = () => { if (!isReadOnly) { ui.showNewBlkModal = true; renderUI(ctx); } };
    q('fscNewBlkBtn')?.addEventListener('click', openBlkModal);
    q('fscNewBlkBtn2')?.addEventListener('click', openBlkModal);

    q('fscExportIcsBtn')?.addEventListener('click', () => {
      downloadFile(buildIcsFile(allChanges), `ops360-forward-schedule-${new Date().toISOString().slice(0, 10)}.ics`, 'text/calendar');
      ctx.toast('Exported Forward Schedule of Change (.ics) for Google Calendar / Outlook.');
    });

    q('fscExportCsvBtn')?.addEventListener('click', () => {
      const head = 'RFC ID,Title,Type,Status,Service,Owner,Window Start,Window End\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = allChanges.map((c) => [c.id, c.title, c.type, c.status, c.service, c.owner, c.windowStart, c.windowEnd].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-fsc-schedule-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${allChanges.length} scheduled change windows to CSV.`);
    });

    q('fscAiBriefBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const chgLines = allChanges.map((c) => `${c.id} [${c.type}/${c.status}] ${c.service} @ ${toYmd(c.windowStart)} ${formatShortTime(c.windowStart)} — ${c.title}`).join('\n');
        const cnfLines = conflicts.map((cf) => `[${cf.severity}] ${cf.title}`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as an ITIL v4 Release & Change Manager briefing Team Lead Dayanidhi on the Forward Schedule of Change:\n\nSCHEDULED CHANGES:\n${chgLines}\n\nDETECTED COLLISIONS / FREEZE VIOLATIONS:\n${cnfLines || 'None'}\n\nProvide: (1) Highest-Risk Maintenance Window this week, (2) Exact Rescheduling Order to eliminate blast-radius overlap, and (3) Shift Coverage Note for Dayanidhi, Misba, and Bhavana.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('fscCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Schedule Risk Brief.');
    });
    q('fscCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Calendar Navigation & Filters
    q('fscPrevWeekBtn')?.addEventListener('click', () => { ui.weekStartIso = addDaysYmd(ui.weekStartIso, -7); renderUI(ctx); });
    q('fscNextWeekBtn')?.addEventListener('click', () => { ui.weekStartIso = addDaysYmd(ui.weekStartIso, 7); renderUI(ctx); });
    q('fscTodayWeekBtn')?.addEventListener('click', () => { ui.weekStartIso = '2026-12-09'; renderUI(ctx); });
    q('fscSvcFilterSel')?.addEventListener('change', (e) => { ui.serviceFilter = e.target.value; renderUI(ctx); });
    q('fscTypeFilterSel')?.addEventListener('change', (e) => { ui.typeFilter = e.target.value; renderUI(ctx); });

    const openCab = () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '26')?.id || 'itil-change-cab';
      window.OpsModules?.open(id);
    };
    q('fscOpenCabBtn')?.addEventListener('click', openCab);
    q('fscJumpCabSelBtn')?.addEventListener('click', openCab);

    activeContainer.querySelectorAll('[data-pick-fsc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.selectedChgId = ui.selectedChgId === btn.dataset.pickFsc ? '' : btn.dataset.pickFsc;
        renderUI(ctx);
      });
    });

    q('fscCloseInspectorBtn')?.addEventListener('click', () => { ui.selectedChgId = ''; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    q('fscSaveReschBtn')?.addEventListener('click', async () => {
      if (!selectedChg || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Reschedule Change Window'))) return;
      const sRaw = q('fscReschStart')?.value;
      const eRaw = q('fscReschEnd')?.value;
      const sDt = new Date(sRaw);
      const eDt = new Date(eRaw);
      if (Number.isNaN(sDt.getTime()) || Number.isNaN(eDt.getTime()) || eDt <= sDt) {
        ctx.toast('End time must be after start time.');
        return;
      }
      await applyReschedule(selectedChg.id, sDt.toISOString(), eDt.toISOString(), ctx, user);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-auto-slot]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Auto-Assign Clean Change Slot'))) return;
        const chg = allChanges.find((c) => c.id === btn.dataset.autoSlot);
        if (!chg) return;
        const slot = findNextCleanSlot(chg, allChanges);
        await applyReschedule(chg.id, slot.windowStart, slot.windowEnd, ctx, user);
        ui.selectedChgId = chg.id;
        ui.tab = 'calendar';
        renderUI(ctx);
      });
    });

    // Conflicts Tab Locate
    activeContainer.querySelectorAll('[data-jump-cal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chg = allChanges.find((c) => c.id === btn.dataset.jumpCal);
        if (chg) {
          ui.selectedChgId = chg.id;
          ui.weekStartIso = '2026-12-09';
          ui.tab = 'calendar';
          renderUI(ctx);
        }
      });
    });

    // Gantt Day Switcher
    activeContainer.querySelectorAll('[data-gantt-day]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.ganttDate = btn.dataset.ganttDay; renderUI(ctx); });
    });

    // Blackouts Tab
    q('fscResetBlkBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Default Freeze Windows'))) return;
      Object.entries(windowOverrides).forEach(([id, ov]) => {
        const liveRef = window.OpsChanges?.getById?.(id);
        if (liveRef && ov?.origWindowStart && ov?.origWindowEnd) {
          liveRef.windowStart = ov.origWindowStart;
          liveRef.windowEnd = ov.origWindowEnd;
        }
      });
      blackouts = buildSeedBlackouts();
      windowOverrides = {};
      await persist();
      window.OpsBus?.emit('change:updated');
      ctx.toast('Restored default freeze windows & schedules.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-blk]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        const b = blackouts.find((x) => x.id === btn.dataset.toggleBlk);
        if (!b) return;
        b.enabled = !b.enabled;
        await persist();
        window.OpsGuard?.log('fsc:blackout_toggled', `${user.name} ${b.enabled ? 'enabled' : 'paused'} freeze window ${b.id} (${b.name}).`, 'info');
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-blk]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        blackouts = blackouts.filter((x) => x.id !== btn.dataset.delBlk);
        await persist();
        ctx.toast('Deleted blackout freeze window.');
        renderUI(ctx);
      });
    });

    // New Blackout Modal
    const closeMod = () => { ui.showNewBlkModal = false; renderUI(ctx); };
    q('fscCloseModalBtn')?.addEventListener('click', closeMod);
    q('fscCancelModalBtn')?.addEventListener('click', closeMod);
    q('fscModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'fscModalBackdrop') closeMod(); });

    q('fscSaveBlkBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Create Freeze Blackout Window'))) return;
      const name = (q('fscBlkName')?.value || '').trim();
      const reason = (q('fscBlkReason')?.value || '').trim();
      const sDt = new Date(q('fscBlkStart')?.value || '');
      const eDt = new Date(q('fscBlkEnd')?.value || '');
      if (!name || !reason || Number.isNaN(sDt.getTime()) || Number.isNaN(eDt.getTime()) || eDt <= sDt) {
        ctx.toast('Provide a name, justification, and valid start/end timestamps.');
        return;
      }
      const created = {
        id: 'BLK-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        name,
        severity: q('fscBlkSev')?.value || 'HARD',
        scope: (q('fscBlkScope')?.value || 'ALL').trim() || 'ALL',
        start: sDt.toISOString(),
        end: eDt.toISOString(),
        owner: user.name,
        reason,
        enabled: true
      };
      blackouts.unshift(created);
      await persist();
      window.OpsGuard?.log('fsc:blackout_created', `Published ${created.severity} freeze window ${created.id}: ${created.name}.`, 'warn');
      ui.showNewBlkModal = false;
      ctx.toast(`❄️ Published ${created.severity} freeze window "${created.name}"!`);
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 27 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        window.OpsBus.on('change:updated', () => {
          if (activeContainer && activeCtx) renderUI(activeCtx);
        });
      }
      renderUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();