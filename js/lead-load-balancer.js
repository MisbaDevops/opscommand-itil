/* ==========================================================================
   PART 35: OpsCommand 360 — Queue Capacity & Load Balancer (Hub 6: 2/7)
   File: js/lead-load-balancer.js
   Exposes: window.OpsBalancer (Weighted Load, Skill Routing & Surge Simulator)
   Registers: OpsModules.register('lead-load-balancer', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '35')?.id) ||
    'lead-load-balancer';
  const VAULT_NS = 'lead_load_balancer';

  const DEFAULT_POLICY = {
    weights: { P0: 5, P1: 3, P2: 2, P3: 1 },
    wipCaps: { Dayanidhi: 14, Misba: 16, Bhavana: 16 },
    maxOpenCases: { Dayanidhi: 5, Misba: 6, Bhavana: 6 },
    pinP0ToLead: false,
    respectRosterShift: true,
    skillRules: [
      { id: 'SK-01', keyword: 'webhook|hikari|postgres|rds|cab|mim|p0', owner: 'Dayanidhi', label: 'Database, MIM & Webhook Core' },
      { id: 'SK-02', keyword: 'apm|datadog|envoy|429|k8s|oom|csv|stripe|billing|api', owner: 'Misba', label: 'APM, Envoy API, K8s & Billing' },
      { id: 'SK-03', keyword: 'okta|saml|sso|401|scim|cve|security|cert|tls|kedb', owner: 'Bhavana', label: 'SSO/SAML, Security & Knowledge' }
    ]
  };

  // Fallback synthetic queue ONLY if Part 07 OpsTickets hasn't loaded any cases
  function buildFallbackCases() {
    return [
      { id: 'SF-00491822', caseNumber: '00491822', accountName: 'Acme FinTech Corp', priority: 'P0', status: 'Escalated to L3', owner: 'Dayanidhi', queue: 'L3 Engineering Bridge', subject: 'Webhook HTTP 504 storm on v4.12.3 (HikariCP pool)', cmdbCi: 'svc-webhook-dispatcher', slaRisk: true },
      { id: 'SF-00491825', caseNumber: '00491825', accountName: 'Kinetix Health Systems', priority: 'P1', status: 'Working', owner: 'Dayanidhi', queue: 'L2 Product Support', subject: 'Okta SCIM new hires hitting SAML 401 redirect loop', cmdbCi: 'svc-sso-gateway', slaRisk: true },
      { id: 'SF-00491814', caseNumber: '00491814', accountName: 'CloudScale Retail', priority: 'P2', status: 'Working', owner: 'Dayanidhi', queue: 'API Integrations', subject: 'HTTP 429 rate-limit burst on /v2/orders/batch-sync', cmdbCi: 'svc-api-edge', slaRisk: false },
      { id: 'SF-00491811', caseNumber: '00491811', accountName: 'Vertex Logistics Ltd', priority: 'P2', status: 'Working', owner: 'Misba', queue: 'Billing & Licensing', subject: 'Duplicate Stripe proration invoice on concurrent retry', cmdbCi: 'svc-billing-stripe', slaRisk: false },
      { id: 'SF-00491795', caseNumber: '00491795', accountName: 'Heritage Bancorp', priority: 'P1', status: 'New', owner: 'Unassigned', queue: 'L2 Product Support', subject: 'Legacy Java 8 TLS PKIX certificate path failure', cmdbCi: 'svc-api-edge', slaRisk: true },
      { id: 'SF-00491764', caseNumber: '00491764', accountName: 'Nordic Freight Group', priority: 'P1', status: 'Working', owner: 'Dayanidhi', queue: 'L3 Engineering Bridge', subject: 'Large UTF-8 CSV export returning 502 OOMKilled', cmdbCi: 'svc-sf-sync-bridge', slaRisk: false }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let policy = JSON.parse(JSON.stringify(DEFAULT_POLICY));
  let ownerOverrides = {}; // Fallback persistence if OpsTickets.update isn't exposed
  let transferHistory = [];

  const ui = {
    tab: 'board', // 'board' | 'rebalance' | 'policy' | 'simulator'
    queueFilter: 'all',
    priorityFilter: 'all',
    search: '',
    // Surge Simulator state
    simArrivalPerHr: 12,
    simAhtMin: 24,
    simActiveAgents: 3,
    simDeflectionPct: 20,
    // New Skill Rule inputs
    newRuleKw: '',
    newRuleOwner: 'Misba',
    newRuleLbl: '',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (ldb- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ldb-styles')) return;
    const style = document.createElement('style');
    style.id = 'ldb-styles';
    style.textContent = `
      .ldb-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .ldb-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .ldb-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .ldb-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .ldb-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .ldb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .ldb-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .ldb-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .ldb-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .ldb-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .ldb-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .ldb-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .ldb-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .ldb-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .ldb-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .ldb-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .ldb-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .ldb-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      /* Specialist Capacity Cards */
      .ldb-agent-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 15px; }
      .ldb-agent-card {
        padding: 18px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); border-top: 4px solid var(--status-ok);
        display: flex; flex-direction: column; gap: 12px; flex-shrink: 0;
      }
      .ldb-agent-card.st-OVER { border-top-color: var(--status-crit); }
      .ldb-agent-card.st-HIGH { border-top-color: var(--status-warn); }
      .ldb-agent-card.st-OFF { border-top-color: var(--text-muted); opacity: 0.78; }

      .ldb-bar-track { height: 9px; border-radius: 999px; background: var(--bg-input); border: 1px solid var(--border-subtle); overflow: hidden; }
      .ldb-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .ldb-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .ldb-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .ldb-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .ldb-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .ldb-table tbody tr:hover td { background: var(--bg-hover); }

      .ldb-rec-card {
        padding: 14px 16px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--accent-primary);
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px;
      }

      .ldb-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .ldb-form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 11px; }
      .ldb-kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(155px, 1fr)); gap: 10px; }
      .ldb-kv-box {
        padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .ldb-kv-box small { display: block; font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 3px; }
      .ldb-kv-box strong { font-family: var(--font-display); font-size: 19px; font-weight: 800; }

      .ldb-input, .ldb-select {
        width: 100%; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .ldb-input:focus, .ldb-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .ldb-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .ldb-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .ldb-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .ldb-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .ldb-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .ldb-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .ldb-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .ldb-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .ldb-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .ldb-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .ldb-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 900px) {
        .ldb-wrap { gap: 14px; }
        .ldb-header { padding: 16px; }
        .ldb-header h2 { font-size: 17px; }
        .ldb-toolbar { width: 100%; }
        .ldb-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .ldb-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .ldb-stat { padding: 13px 14px; }
        .ldb-stat-val { font-size: 19px; }
        .ldb-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .ldb-tabs::-webkit-scrollbar { display: none; }
        .ldb-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .ldb-agent-grid, .ldb-split { grid-template-columns: 1fr; }
        .ldb-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LIVE TICKET + ROSTER CAPACITY & AUTO-REBALANCE ENGINE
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

  function getOpenCases() {
    const raw = window.OpsTickets?.list?.();
    const hasLiveQueue = Array.isArray(raw) && raw.length > 0;
    const list = (hasLiveQueue ? raw : buildFallbackCases())
      .filter((c) => !['Resolved', 'Closed'].includes(c.status));
    return list.map((c) => {
      if (hasLiveQueue) return c;
      const ov = ownerOverrides[c.id];
      return ov ? { ...c, owner: ov } : c;
    });
  }

  function getCasePoints(c) {
    const p = String(c.priority || 'P2').toUpperCase();
    return Number(policy.weights[p] ?? 2);
  }

  function matchSkillOwner(c) {
    const hay = `${c.subject || ''} ${c.description || ''} ${c.cmdbCi || ''} ${c.queue || ''} ${(c.tags || []).join(' ')}`.toLowerCase();
    for (const rule of policy.skillRules || []) {
      try {
        if (new RegExp(rule.keyword, 'i').test(hay)) return { owner: rule.owner, label: rule.label };
      } catch {}
    }
    return null;
  }

  function computeTeamLoad(openCases) {
    const team = getTeamNames();
    const rosterCaps = window.OpsRoster?.getTeamCapacity?.() || [];

    const agents = team.map((name) => {
      const rStat = rosterCaps.find((x) => x.name.toLowerCase() === name.toLowerCase());
      const onDuty = policy.respectRosterShift ? (rStat ? rStat.onDutyToday : true) : true;
      const shiftFactor = policy.respectRosterShift && rStat ? Math.max(0.25, (rStat.capacityPct || 100) / 100) : 1;
      const baseCap = Number(policy.wipCaps[name] ?? 15);
      const effectiveCap = onDuty ? Math.max(4, Math.round(baseCap * shiftFactor)) : 0;
      const maxCases = Number(policy.maxOpenCases[name] ?? 6);

      const mine = openCases.filter((c) => (c.owner || '').toLowerCase() === name.toLowerCase());
      const points = mine.reduce((acc, c) => acc + getCasePoints(c), 0);
      const p0Count = mine.filter((c) => c.priority === 'P0').length;
      const p1Count = mine.filter((c) => c.priority === 'P1').length;
      const utilPct = effectiveCap > 0 ? Math.round((points / effectiveCap) * 100) : (points > 0 ? 150 : 0);

      let state = 'BALANCED';
      if (!onDuty) state = points > 0 ? 'OVER' : 'OFF';
      else if (utilPct > 100 || mine.length > maxCases) state = 'OVER';
      else if (utilPct >= 80) state = 'HIGH';

      return {
        name,
        onDuty,
        shiftLabel: rStat ? (rStat.todayCode || 'ON_DUTY') : 'ACTIVE',
        fatigue: rStat?.fatigue ?? 42,
        cases: mine,
        caseCount: mine.length,
        points,
        p0Count,
        p1Count,
        baseCap,
        effectiveCap,
        maxCases,
        utilPct,
        state,
        headroomPts: Math.max(0, effectiveCap - points)
      };
    });

    const unassigned = openCases.filter((c) => !c.owner || c.owner === 'Unassigned' || !team.some((t) => t.toLowerCase() === c.owner.toLowerCase()));
    const totalPts = openCases.reduce((a, c) => a + getCasePoints(c), 0);
    const totalCap = Math.max(1, agents.reduce((a, ag) => a + ag.effectiveCap, 0));
    const fleetUtilPct = Math.round((totalPts / totalCap) * 100);

    // Balance Fairness Index (100 = perfectly equal utilization across on-duty specialists)
    const onDutyUtils = agents.filter((a) => a.onDuty).map((a) => a.utilPct);
    const meanU = onDutyUtils.length ? onDutyUtils.reduce((a, b) => a + b, 0) / onDutyUtils.length : 0;
    const variance = onDutyUtils.length ? onDutyUtils.reduce((a, u) => a + Math.abs(u - meanU), 0) / onDutyUtils.length : 0;
    const balanceScore = Math.max(15, Math.min(100, Math.round(100 - variance * 1.15)));

    return { agents, unassigned, totalPts, totalCap, fleetUtilPct, balanceScore };
  }

  function buildRebalancePlan(openCases, load) {
    const proposals = [];
    // Clone working point totals so consecutive recommendations stay realistic
    const simPts = Object.fromEntries(load.agents.map((a) => [a.name, a.points]));
    const simCaps = Object.fromEntries(load.agents.map((a) => [a.name, a.effectiveCap]));
    const onDutyAgents = load.agents.filter((a) => a.onDuty);

    const pickBestReceiver = (ticket, excludeOwner) => {
      const skill = matchSkillOwner(ticket);
      const candidates = (onDutyAgents.length ? onDutyAgents : load.agents)
        .filter((a) => a.name !== excludeOwner)
        .map((a) => {
          const curUtil = simCaps[a.name] > 0 ? simPts[a.name] / simCaps[a.name] : 2;
          const skillBonus = skill && skill.owner === a.name ? -0.28 : 0;
          return { name: a.name, score: curUtil + skillBonus, skillMatch: Boolean(skill && skill.owner === a.name), skillLabel: skill?.label || '' };
        })
        .sort((a, b) => a.score - b.score);
      return candidates[0] || null;
    };

    // 1. Assign all Unassigned cases first
    load.unassigned.forEach((c) => {
      const target = pickBestReceiver(c, '');
      if (!target) return;
      const pts = getCasePoints(c);
      simPts[target.name] = (simPts[target.name] || 0) + pts;
      proposals.push({
        caseObj: c,
        from: 'Unassigned',
        to: target.name,
        points: pts,
        reason: target.skillMatch ? `Unassigned intake → Skill match (${target.skillLabel})` : 'Unassigned intake → Lowest queue utilization'
      });
    });

    // 2. Relieve Off-Duty or Overloaded specialists (or strong skew > 25% spread)
    const sortedDonors = load.agents
      .slice()
      .sort((a, b) => (b.onDuty ? 0 : 1) - (a.onDuty ? 0 : 1) || (simPts[b.name] / Math.max(1, simCaps[b.name])) - (simPts[a.name] / Math.max(1, simCaps[a.name])));

    sortedDonors.forEach((donor) => {
      const donorCases = donor.cases
        .slice()
        .filter((c) => !(policy.pinP0ToLead && c.priority === 'P0' && donor.name === 'Dayanidhi'))
        .sort((a, b) => getCasePoints(a) - getCasePoints(b)); // Move smaller or skill-mismatched cases first

      for (const c of donorCases) {
        const donorUtil = simCaps[donor.name] > 0 ? simPts[donor.name] / simCaps[donor.name] : 2;
        const receiver = pickBestReceiver(c, donor.name);
        if (!receiver) break;
        const recUtil = simCaps[receiver.name] > 0 ? simPts[receiver.name] / simCaps[receiver.name] : 2;

        const isOffDutyTrap = !donor.onDuty;
        const isOverloaded = donorUtil > 0.92 && recUtil < donorUtil - 0.15;
        const isHeavySkew = donorUtil - recUtil >= 0.30;
        const isSkillMismatch = receiver.skillMatch && donorUtil > recUtil + 0.10;

        if (isOffDutyTrap || isOverloaded || isHeavySkew || isSkillMismatch) {
          const pts = getCasePoints(c);
          simPts[donor.name] = Math.max(0, simPts[donor.name] - pts);
          simPts[receiver.name] += pts;
          proposals.push({
            caseObj: c,
            from: donor.name,
            to: receiver.name,
            points: pts,
            reason: isOffDutyTrap
              ? `${donor.name} is off-duty (${donor.shiftLabel}) → Hand off to on-duty ${receiver.name}`
              : receiver.skillMatch
              ? `Relieve load + Skill fit (${receiver.skillLabel})`
              : `Balance load spread (${Math.round(donorUtil * 100)}% → ${Math.round(recUtil * 100)}%)`
          });
        }
      }
    });

    return proposals;
  }

  function computeSurgeForecast(arrivalPerHr, ahtMin, activeAgents, deflectionPct) {
    const effArrival = Math.max(0.5, arrivalPerHr * (1 - Math.min(80, deflectionPct) / 100));
    const capPerAgentHr = 60 / Math.max(5, ahtMin);
    const totalCapHr = Math.max(0.5, activeAgents * capPerAgentHr);
    const rho = effArrival / totalCapHr; // Traffic intensity
    const utilPct = Math.round(rho * 100);
    const recommendedAgents = Math.max(1, Math.ceil(effArrival / (capPerAgentHr * 0.80)));
    const agentDelta = recommendedAgents - activeAgents;

    // Approximate M/M/c wait time (min)
    let estWaitMin = 2;
    if (rho >= 1) estWaitMin = Math.round(45 + (rho - 1) * 90);
    else if (rho > 0.65) estWaitMin = Math.round((rho / (1 - rho)) * (ahtMin / Math.max(1, activeAgents)) * 0.75);
    else estWaitMin = Math.max(2, Math.round(rho * 6));

    const verdict = rho >= 1
      ? 'QUEUE RUNAWAY (BREACH RISK)'
      : rho >= 0.82
      ? 'SATURATED (ADD STAFF OR DEFLECT)'
      : 'HEALTHY HEADROOM';

    return { effArrival: Number(effArrival.toFixed(1)), totalCapHr: Number(totalCapHr.toFixed(1)), utilPct, recommendedAgents, agentDelta, estWaitMin, verdict };
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE, REASSIGNMENT EXECUTOR & GLOBAL API: window.OpsBalancer
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('balancer_state_v1');
        if (saved) {
          if (saved.policy) policy = { ...JSON.parse(JSON.stringify(DEFAULT_POLICY)), ...saved.policy };
          if (saved.ownerOverrides) ownerOverrides = saved.ownerOverrides;
          if (Array.isArray(saved.transferHistory)) transferHistory = saved.transferHistory;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('balancer_state_v1', { policy, ownerOverrides, transferHistory: transferHistory.slice(0, 40) }, { pinned: true });
    }
    window.OpsBus?.emit('balancer:updated', { transfers: transferHistory.length });
  }

  async function reassignCase(caseObj, newOwner, reason, user) {
    const prevOwner = caseObj.owner || 'Unassigned';
    if (prevOwner === newOwner) return false;

    // Attempt native Part 07 update first
    let updatedNative = false;
    if (window.OpsTickets) {
      try {
        if (typeof window.OpsTickets.update === 'function') {
          await window.OpsTickets.update(caseObj.id, { owner: newOwner });
          updatedNative = true;
        } else if (typeof window.OpsTickets.getById === 'function') {
          const ref = window.OpsTickets.getById(caseObj.id);
          if (ref) { ref.owner = newOwner; updatedNative = true; }
        }
        if (typeof window.OpsTickets.addFeedEntry === 'function') {
          await window.OpsTickets.addFeedEntry(caseObj.id, {
            type: 'chatter',
            body: `⚖️ Queue Load Balancer (Part 35): Reassigned owner from ${prevOwner} → ${newOwner} by ${user.name}. Reason: ${reason}`
          }).catch(() => {});
        }
      } catch {}
    }

    if (updatedNative) {
      delete ownerOverrides[caseObj.id];
    } else {
      ownerOverrides[caseObj.id] = newOwner;
    }
    transferHistory.unshift({
      id: 'TRN-' + Date.now().toString(36).toUpperCase(),
      at: new Date().toISOString(),
      caseNumber: caseObj.caseNumber || caseObj.id,
      priority: caseObj.priority,
      from: prevOwner,
      to: newOwner,
      reason,
      by: user.name
    });

    await persist();
    window.OpsGuard?.log('balancer:reassigned', `${user.name} rebalanced Case #${caseObj.caseNumber || caseObj.id} (${prevOwner} -> ${newOwner}): ${reason}`, 'info');
    if (updatedNative) window.OpsBus?.emit('ticket:updated', { id: caseObj.id, owner: newOwner });
    return true;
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

  const OpsBalancer = {
    async ready() {
      await Promise.all([
        hydrate(),
        ensureScript('js/itil-ticket-queue.js', 'OpsTickets'),
        ensureScript('js/lead-shift-roster.js', 'OpsRoster')
      ]);
      if (window.OpsTickets?.ready) await window.OpsTickets.ready();
      if (window.OpsRoster?.ready) await window.OpsRoster.ready();
      const open = getOpenCases();
      return computeTeamLoad(open);
    },
    getTeamLoad: () => computeTeamLoad(getOpenCases()),
    getRecommendations: () => {
      const open = getOpenCases();
      return buildRebalancePlan(open, computeTeamLoad(open));
    },
    simulateSurge: computeSurgeForecast
  };
  window.OpsBalancer = OpsBalancer;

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
    const openCases = getOpenCases();
    const load = computeTeamLoad(openCases);
    const proposals = buildRebalancePlan(openCases, load);
    const overloadedCount = load.agents.filter((a) => a.state === 'OVER').length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('ticket:bulk_actions'));

    activeContainer.innerHTML = `
      <div class="ldb-wrap">
        <!-- HEADER -->
        <section class="ldb-header">
          <div>
            <h2>
              ⚖️ Queue Capacity &amp; Load Balancer
              <span class="ldb-badge ldb-b-info">HUB 6 • 2/7 LIVE</span>
              <span class="ldb-badge ${overloadedCount ? 'ldb-b-crit' : proposals.length ? 'ldb-b-warn' : 'ldb-b-ok'}">
                ${overloadedCount ? `🚨 ${overloadedCount} OVERLOADED` : proposals.length ? `⚡ ${proposals.length} REBALANCE MOVE(S)` : '✓ QUEUE BALANCED'}
              </span>
            </h2>
            <p>Balance live Part 07 Salesforce cases against Part 34 on-duty shift capacity using weighted priority points, skill-routing rules, and surge forecasting.</p>
          </div>
          <div class="ldb-toolbar">
            <button type="button" class="btn-secondary" id="ldbExportCsvBtn">⬇ Capacity .csv</button>
            <button type="button" class="btn-secondary" id="ldbAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing Queue...' : '🤖 AI Load Strategy'}
            </button>
            <button type="button" class="btn-primary" id="ldbAutoApplyTopBtn" ${isReadOnly || !proposals.length ? 'disabled' : ''}>
              🚀 Auto-Rebalance (${proposals.length})
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="ldb-stats">
          <div class="ldb-stat">
            <div class="ldb-stat-lbl">Fleet Capacity Utilization</div>
            <div class="ldb-stat-val" style="color:${load.fleetUtilPct > 90 ? 'var(--status-crit)' : load.fleetUtilPct > 75 ? 'var(--status-warn)' : 'var(--status-ok)'};">${load.fleetUtilPct}%</div>
            <div class="ldb-stat-sub">${load.totalPts} weighted pts / ${load.totalCap} cap</div>
          </div>
          <div class="ldb-stat">
            <div class="ldb-stat-lbl">Queue Balance Score</div>
            <div class="ldb-stat-val" style="color:${load.balanceScore >= 80 ? 'var(--status-ok)' : 'var(--status-warn)'};">${load.balanceScore} / 100</div>
            <div class="ldb-stat-sub">${overloadedCount} overloaded • ${load.agents.filter((a) => a.onDuty).length}/${load.agents.length} on duty</div>
          </div>
          <div class="ldb-stat">
            <div class="ldb-stat-lbl">Unassigned Intake Queue</div>
            <div class="ldb-stat-val" style="color:${load.unassigned.length ? 'var(--status-crit)' : 'var(--status-ok)'};">${load.unassigned.length}</div>
            <div class="ldb-stat-sub">${openCases.length} total open cases tracked</div>
          </div>
          <div class="ldb-stat">
            <div class="ldb-stat-lbl">Rebalance Actions Ready</div>
            <div class="ldb-stat-val" style="color:var(--accent-primary);">${proposals.length}</div>
            <div class="ldb-stat-sub">${transferHistory.length} transfer(s) executed today</div>
          </div>
        </section>

        <!-- AI LOAD STRATEGY BRIEF -->
        ${ui.aiBrief ? `
          <section class="ldb-card">
            <div class="ldb-card-head">
              <span>🤖 AI Queue Capacity &amp; Rebalance Brief <span class="ldb-badge ldb-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="ldb-mini-btn" id="ldbCopyAiBtn">📋 Copy</button>
                <button type="button" class="ldb-mini-btn" id="ldbCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="ldb-card-body">
              <div class="ldb-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="ldb-tabs">
          <button type="button" class="ldb-tab ${ui.tab === 'board' ? 'active' : ''}" data-ldb-tab="board">📊 Capacity Board &amp; Cases (${openCases.length})</button>
          <button type="button" class="ldb-tab ${ui.tab === 'rebalance' ? 'active' : ''}" data-ldb-tab="rebalance">⚡ Auto-Rebalance Plan (${proposals.length})</button>
          <button type="button" class="ldb-tab ${ui.tab === 'policy' ? 'active' : ''}" data-ldb-tab="policy">🎛️ WIP Caps &amp; Skill Routing</button>
          <button type="button" class="ldb-tab ${ui.tab === 'simulator' ? 'active' : ''}" data-ldb-tab="simulator">📈 Surge &amp; Staffing Sim</button>
        </div>

        ${ui.tab === 'board' ? renderBoardTab(openCases, load, team, isReadOnly) : ''}
        ${ui.tab === 'rebalance' ? renderRebalanceTab(proposals, isReadOnly) : ''}
        ${ui.tab === 'policy' ? renderPolicyTab(team, isReadOnly) : ''}
        ${ui.tab === 'simulator' ? renderSimulatorTab() : ''}
      </div>
    `;

    wireEvents(ctx, openCases, load, proposals, team, user, isReadOnly);
  }

  function renderBoardTab(openCases, load, team, isReadOnly) {
    const queues = Array.from(new Set(openCases.map((c) => c.queue || 'General'))).sort();
    const q = ui.search.trim().toLowerCase();
    const visibleCases = openCases.filter((c) => {
      if (ui.queueFilter !== 'all' && (c.queue || 'General') !== ui.queueFilter) return false;
      if (ui.priorityFilter !== 'all' && c.priority !== ui.priorityFilter) return false;
      if (!q) return true;
      return `${c.caseNumber || c.id} ${c.subject} ${c.accountName} ${c.owner} ${c.cmdbCi}`.toLowerCase().includes(q);
    });

    return `
      <!-- SPECIALIST CAPACITY CARDS -->
      <div class="ldb-agent-grid">
        ${load.agents.map((ag) => {
          const bCls = ag.state === 'OVER' ? 'ldb-b-crit' : ag.state === 'HIGH' ? 'ldb-b-warn' : ag.state === 'OFF' ? 'ldb-b-muted' : 'ldb-b-ok';
          const barCol = ag.utilPct > 100 ? 'var(--status-crit)' : ag.utilPct >= 80 ? 'var(--status-warn)' : 'var(--status-ok)';
          return `
            <article class="ldb-agent-card st-${ag.state}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <strong style="font-size:16px;">👤 ${escapeHtml(ag.name)}</strong>
                  <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
                    Shift: <code>${escapeHtml(ag.shiftLabel)}</code> &bull; Fatigue: <strong>${ag.fatigue}/100</strong>
                  </div>
                </div>
                <span class="ldb-badge ${bCls}">${ag.state === 'OVER' ? 'OVERLOADED' : ag.state === 'OFF' ? 'OFF DUTY' : ag.state}</span>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;font-family:var(--font-mono);">
                  <span>Load: <strong>${ag.points} / ${ag.effectiveCap} pts</strong> (${ag.caseCount}/${ag.maxCases} cases)</span>
                  <strong style="color:${barCol};">${ag.utilPct}%</strong>
                </div>
                <div class="ldb-bar-track"><div class="ldb-bar-fill" style="width:${Math.min(100, ag.utilPct)}%;background:${barCol};"></div></div>
              </div>

              <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11px;">
                <span class="ldb-badge ${ag.p0Count ? 'ldb-b-crit' : 'ldb-b-muted'}">P0: ${ag.p0Count}</span>
                <span class="ldb-badge ${ag.p1Count ? 'ldb-b-warn' : 'ldb-b-muted'}">P1: ${ag.p1Count}</span>
                <span class="ldb-badge ldb-b-info">Headroom: +${ag.headroomPts} pts</span>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <!-- LIVE CASE ASSIGNMENT TABLE -->
      <section class="ldb-card">
        <div class="ldb-card-head">
          <span>🎫 Live Open Case Distribution (${visibleCases.length})</span>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <input type="search" id="ldbSearchInp" class="ldb-input" style="width:auto;min-width:190px;padding:6px 10px;font-size:12px;" value="${escapeHtml(ui.search)}" placeholder="Search case, account, CI..." />
            <select id="ldbQueueSel" class="ldb-select" style="width:auto;padding:6px 10px;font-size:12px;">
              <option value="all">All Queues</option>
              ${queues.map((qn) => `<option value="${escapeHtml(qn)}" ${ui.queueFilter === qn ? 'selected' : ''}>${escapeHtml(qn)}</option>`).join('')}
            </select>
            <select id="ldbPrioSel" class="ldb-select" style="width:auto;padding:6px 10px;font-size:12px;">
              <option value="all" ${ui.priorityFilter === 'all' ? 'selected' : ''}>All Prios</option>
              ${['P0', 'P1', 'P2', 'P3'].map((p) => `<option value="${p}" ${ui.priorityFilter === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
            <button type="button" class="ldb-mini-btn" id="ldbJumpRosterBtn">🗓️ Part 34 Roster</button>
          </div>
        </div>
        <div class="ldb-card-body">
          <div class="ldb-table-wrap">
            <table class="ldb-table">
              <thead>
                <tr><th>Case &amp; Priority</th><th>Account &amp; Subject</th><th>Weight</th><th>Skill Fit</th><th>Assigned Owner</th><th style="text-align:right;">Open</th></tr>
              </thead>
              <tbody>
                ${visibleCases.map((c) => {
                  const pts = getCasePoints(c);
                  const fit = matchSkillOwner(c);
                  const pCls = c.priority === 'P0' ? 'ldb-b-crit' : c.priority === 'P1' ? 'ldb-b-warn' : 'ldb-b-info';
                  const curOwner = c.owner || 'Unassigned';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">
                        <strong style="font-family:var(--font-mono);">#${escapeHtml(c.caseNumber || c.id)}</strong>
                        <span class="ldb-badge ${pCls}" style="font-size:10px;padding:1px 6px;margin-left:4px;">${escapeHtml(c.priority)}</span>
                      </td>
                      <td>
                        <strong>${escapeHtml(c.accountName || 'Enterprise Account')}</strong> — ${escapeHtml((c.subject || '').slice(0, 56))}
                        <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(c.queue || 'Support')} • <code>${escapeHtml(c.cmdbCi || 'svc-core')}</code></div>
                      </td>
                      <td style="font-family:var(--font-mono);font-weight:800;">${pts} pts</td>
                      <td style="white-space:nowrap;">
                        ${fit ? `<span class="ldb-badge ${fit.owner === curOwner ? 'ldb-b-ok' : 'ldb-b-ai'}" title="${escapeHtml(fit.label)}">🎯 ${escapeHtml(fit.owner)}</span>` : '<span style="font-size:11px;color:var(--text-muted);">Any</span>'}
                      </td>
                      <td style="min-width:140px;">
                        <select class="ldb-select" style="padding:5px 9px;font-size:12px;" data-reassign-case="${escapeHtml(c.id)}" ${isReadOnly ? 'disabled' : ''}>
                          <option value="Unassigned" ${curOwner === 'Unassigned' ? 'selected' : ''}>Unassigned</option>
                          ${team.map((t) => `<option value="${escapeHtml(t)}" ${curOwner.toLowerCase() === t.toLowerCase() ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                        </select>
                      </td>
                      <td style="text-align:right;">
                        <button type="button" class="ldb-mini-btn" style="padding:4px 8px;font-size:11px;" data-open-studio="${escapeHtml(c.id)}">🔎</button>
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">No open cases match filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderRebalanceTab(proposals, isReadOnly) {
    return `
      <div class="ldb-split">
        <section class="ldb-card">
          <div class="ldb-card-head">
            <span>⚡ Smart Rebalance Recommendations (${proposals.length})</span>
            ${!isReadOnly && proposals.length ? `<button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="ldbApplyAllRecBtn">🚀 Execute All (${proposals.length})</button>` : ''}
          </div>
          <div class="ldb-card-body">
            ${proposals.length ? proposals.map((p, idx) => `
              <div class="ldb-rec-card">
                <div style="flex:1;min-width:220px;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px;">
                    <strong style="font-family:var(--font-mono);">#${escapeHtml(p.caseObj.caseNumber || p.caseObj.id)}</strong>
                    <span class="ldb-badge ${p.caseObj.priority === 'P0' ? 'ldb-b-crit' : p.caseObj.priority === 'P1' ? 'ldb-b-warn' : 'ldb-b-info'}">${escapeHtml(p.caseObj.priority)} (${p.points} pts)</span>
                    <span class="ldb-badge ldb-b-ai">${escapeHtml(p.from)} → ${escapeHtml(p.to)}</span>
                  </div>
                  <div style="font-size:13px;font-weight:700;">${escapeHtml(p.caseObj.subject)}</div>
                  <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">💡 ${escapeHtml(p.reason)}</div>
                </div>
                <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" data-apply-rec="${idx}" ${isReadOnly ? 'disabled' : ''}>⚡ Transfer</button>
              </div>
            `).join('') : `
              <div style="text-align:center;padding:30px;">
                <div style="font-size:28px;margin-bottom:6px;">✅</div>
                <strong>Queue Is Optimally Balanced</strong>
                <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">No overloaded specialists, off-duty traps, or unassigned intake tickets detected.</p>
              </div>
            `}
          </div>
        </section>

        <section class="ldb-card">
          <div class="ldb-card-head">
            <span>📜 Rebalance Audit Log (${transferHistory.length})</span>
            <button type="button" class="ldb-mini-btn" id="ldbClearLogBtn">↺ Clear</button>
          </div>
          <div class="ldb-card-body">
            ${transferHistory.length ? transferHistory.slice(0, 12).map((tr) => `
              <div style="padding:10px 12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12px;">
                <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                  <span><strong>#${escapeHtml(tr.caseNumber)}</strong> (${escapeHtml(tr.priority)}): <code>${escapeHtml(tr.from)}</code> → <strong><code>${escapeHtml(tr.to)}</code></strong></span>
                  <span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);">${new Date(tr.at).toLocaleTimeString()}</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(tr.reason)} • by ${escapeHtml(tr.by)}</div>
              </div>
            `).join('') : `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">No reassignments executed yet in this session.</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderPolicyTab(team, isReadOnly) {
    return `
      <div class="ldb-split">
        <!-- WIP CAPS & PRIORITY WEIGHTS -->
        <section class="ldb-card">
          <div class="ldb-card-head">
            <span>🎛️ WIP Capacity Caps &amp; Priority Point Weights</span>
            <button type="button" class="ldb-mini-btn" id="ldbResetPolBtn" ${isReadOnly ? 'disabled' : ''}>↺ Defaults</button>
          </div>
          <div class="ldb-card-body">
            <div>
              <strong style="font-size:12px;display:block;margin-bottom:7px;">Priority Effort Weights (Points per Open Case)</strong>
              <div class="ldb-form-grid">
                ${['P0', 'P1', 'P2', 'P3'].map((p) => `
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:3px;">${p} Weight</label>
                    <input type="number" min="1" max="15" class="ldb-input" data-wt-p="${p}" value="${policy.weights[p] ?? 2}" ${isReadOnly ? 'readonly' : ''} />
                  </div>
                `).join('')}
              </div>
            </div>

            <div>
              <strong style="font-size:12px;display:block;margin-bottom:7px;">Specialist WIP Point Ceilings (100% Shift Capacity)</strong>
              <div class="ldb-form-grid">
                ${team.map((t) => `
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;color:var(--text-muted);margin-bottom:3px;">${escapeHtml(t)} Max Pts</label>
                    <input type="number" min="4" max="40" class="ldb-input" data-cap-mem="${escapeHtml(t)}" value="${policy.wipCaps[t] ?? 15}" ${isReadOnly ? 'readonly' : ''} />
                  </div>
                `).join('')}
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="ldbRespRosterChk" ${policy.respectRosterShift ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                <span>🗓️ Sync Live On-Duty Shift Capacity from Part 34 Roster</span>
              </label>
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="ldbPinP0Chk" ${policy.pinP0ToLead ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                <span>📌 Keep P0 Major Incidents pinned to Team Lead during Auto-Rebalance</span>
              </label>
            </div>

            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="ldbSavePolBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Capacity Policy</button>
            </div>
          </div>
        </section>

        <!-- SKILL ROUTING RULES -->
        <section class="ldb-card">
          <div class="ldb-card-head">
            <span>🎯 Skill-Affinity Routing Rules (${(policy.skillRules || []).length})</span>
            <span class="ldb-badge ldb-b-info">Regex Keyword Match</span>
          </div>
          <div class="ldb-card-body">
            ${!isReadOnly ? `
              <div style="display:flex;flex-direction:column;gap:8px;padding:11px 13px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input type="text" id="ldbNewRuleKw" class="ldb-input" style="flex:2;min-width:170px;font-family:var(--font-mono);" value="${escapeHtml(ui.newRuleKw)}" placeholder="regex: e.g. redis|rate-limit|quota" />
                  <select id="ldbNewRuleOwner" class="ldb-select" style="flex:1;min-width:120px;">
                    ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.newRuleOwner === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                  </select>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input type="text" id="ldbNewRuleLbl" class="ldb-input" style="flex:1;" value="${escapeHtml(ui.newRuleLbl)}" placeholder="Rule description (e.g. Redis Quota Specialist)" />
                  <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" id="ldbAddRuleBtn">+ Add Rule</button>
                </div>
              </div>
            ` : ''}

            <div style="display:flex;flex-direction:column;gap:8px;">
              ${(policy.skillRules || []).map((r) => `
                <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                  <div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:3px;">
                      <strong>${escapeHtml(r.label)}</strong>
                      <span class="ldb-badge ldb-b-ok">→ ${escapeHtml(r.owner)}</span>
                    </div>
                    <code style="font-size:11px;color:var(--text-muted);">/${escapeHtml(r.keyword)}/i</code>
                  </div>
                  ${!isReadOnly ? `<button type="button" class="ldb-mini-btn" style="padding:4px 8px;font-size:11px;" data-del-rule="${escapeHtml(r.id)}">🗑️</button>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderSimulatorTab() {
    const sim = computeSurgeForecast(ui.simArrivalPerHr, ui.simAhtMin, ui.simActiveAgents, ui.simDeflectionPct);
    const vCls = sim.utilPct >= 100 ? 'ldb-b-crit' : sim.utilPct >= 82 ? 'ldb-b-warn' : 'ldb-b-ok';

    return `
      <section class="ldb-card">
        <div class="ldb-card-head">
          <span>📈 Ticket Surge &amp; Erlang-Style Staffing Simulator</span>
          <span class="ldb-badge ${vCls}">${escapeHtml(sim.verdict)}</span>
        </div>
        <div class="ldb-card-body">
          <div class="ldb-split">
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Incoming Ticket Arrival Rate</span><strong style="font-family:var(--font-mono);">${ui.simArrivalPerHr} tickets / hr</strong>
                </div>
                <input type="range" id="ldbSimArr" min="2" max="40" step="1" value="${ui.simArrivalPerHr}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Average Handle Time (AHT)</span><strong style="font-family:var(--font-mono);">${ui.simAhtMin} min / ticket</strong>
                </div>
                <input type="range" id="ldbSimAht" min="8" max="60" step="2" value="${ui.simAhtMin}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Active Staffed Specialists</span><strong style="font-family:var(--font-mono);">${ui.simActiveAgents} specialist(s)</strong>
                </div>
                <input type="range" id="ldbSimAg" min="1" max="10" step="1" value="${ui.simActiveAgents}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                  <span>Part 25 KEDB / AI Self-Service Deflection</span><strong style="font-family:var(--font-mono);">${ui.simDeflectionPct}%</strong>
                </div>
                <input type="range" id="ldbSimDef" min="0" max="60" step="5" value="${ui.simDeflectionPct}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:12px;">
              <div class="ldb-kv-grid">
                <div class="ldb-kv-box"><small>Net Arrival / Capacity</small><strong>${sim.effArrival} / ${sim.totalCapHr}/hr</strong></div>
                <div class="ldb-kv-box"><small>Queue Utilization</small><strong style="color:${sim.utilPct >= 100 ? 'var(--status-crit)' : sim.utilPct >= 82 ? 'var(--status-warn)' : 'var(--status-ok)'};">${sim.utilPct}%</strong></div>
                <div class="ldb-kv-box"><small>Projected FRT Wait</small><strong style="color:${sim.estWaitMin > 15 ? 'var(--status-crit)' : 'var(--status-ok)'};">~${sim.estWaitMin} min</strong></div>
                <div class="ldb-kv-box"><small>Recommended Headcount</small><strong style="color:var(--accent-primary);">${sim.recommendedAgents} agent(s)</strong></div>
              </div>
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.55;">
                <strong>Staffing Verdict:</strong> At <strong>${sim.effArrival} net tickets/hr</strong> (${ui.simDeflectionPct}% KEDB deflection) and <strong>${ui.simAhtMin}m AHT</strong>,
                ${sim.agentDelta > 0
                  ? `<strong style="color:var(--status-crit);">your pod is short by ${sim.agentDelta} specialist(s)</strong> to hold utilization at ≤ 80%. Pull Backup On-Call or publish a Statuspage deflection macro.`
                  : `<strong style="color:var(--status-ok);">your ${ui.simActiveAgents} staffed specialist(s) have healthy headroom</strong> to meet 15-minute Enterprise P1 FRT targets.`}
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
  function wireEvents(ctx, openCases, load, proposals, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-ldb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.ldbTab; renderUI(ctx); });
    });

    // Header Actions
    q('ldbExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Specialist,On Duty,Shift,Open Cases,Weighted Points,Effective Cap,Utilization %,State,Fatigue\n';
      const rows = load.agents.map((a) => [a.name, a.onDuty ? 'YES' : 'NO', a.shiftLabel, a.caseCount, a.points, a.effectiveCap, a.utilPct, a.state, a.fatigue].join(',')).join('\n');
      downloadFile(head + rows, `ops360-queue-capacity-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast('Exported Specialist Queue Capacity Report (.csv).');
    });

    const applyAllProposals = async () => {
      if (isReadOnly || !proposals.length || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Auto-Rebalance Team Queue'))) return;
      let moved = 0;
      for (const p of proposals) {
        const ok = await reassignCase(p.caseObj, p.to, p.reason, user);
        if (ok) moved++;
      }
      ctx.toast(`🚀 Auto-rebalanced ${moved} case(s) across the team & updated Part 07 Queue!`);
      renderUI(ctx);
    };

    q('ldbAutoApplyTopBtn')?.addEventListener('click', applyAllProposals);
    q('ldbApplyAllRecBtn')?.addEventListener('click', applyAllProposals);

    q('ldbAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const agLines = load.agents.map((a) => `${a.name}: ${a.points}/${a.effectiveCap} pts (${a.utilPct}% | ${a.caseCount} cases | shift=${a.shiftLabel} | fatigue=${a.fatigue}/100)`).join('\n');
        const propLines = proposals.map((p) => `#${p.caseObj.caseNumber || p.caseObj.id} (${p.caseObj.priority}): ${p.from} -> ${p.to} (${p.reason})`).join('\n') || 'None needed';
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as a Support Operations Capacity Lead advising Dayanidhi.\n\nLIVE WORKLOAD:\n${agLines}\nUnassigned: ${load.unassigned.length} | Balance Score: ${load.balanceScore}/100\n\nPROPOSED MOVES:\n${propLines}\n\nProvide: (1) Immediate Queue Stabilization Order, (2) Burnout Protection Advice for highest-load specialist, and (3) Deflection/Macro Opportunity to cut queue points.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('ldbCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Queue Strategy Brief.');
    });
    q('ldbCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Board Tab Filters & Manual Reassign
    q('ldbSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#ldbSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('ldbQueueSel')?.addEventListener('change', (e) => { ui.queueFilter = e.target.value; renderUI(ctx); });
    q('ldbPrioSel')?.addEventListener('change', (e) => { ui.priorityFilter = e.target.value; renderUI(ctx); });
    q('ldbJumpRosterBtn')?.addEventListener('click', () => window.OpsModules?.open('lead-shift-roster'));

    activeContainer.querySelectorAll('[data-reassign-case]').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Reassign Queue Case Owner'))) {
          renderUI(ctx);
          return;
        }
        const cid = sel.dataset.reassignCase;
        const target = openCases.find((c) => c.id === cid);
        if (!target) return;
        await reassignCase(target, e.target.value, 'Manual Team Lead rebalance', user);
        ctx.toast(`Reassigned #${target.caseNumber || target.id} → ${e.target.value}.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-studio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openStudio);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openStudio });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // Rebalance Tab Single Transfer & Clear Log
    activeContainer.querySelectorAll('[data-apply-rec]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Execute Rebalance Transfer'))) return;
        const p = proposals[Number(btn.dataset.applyRec)];
        if (!p) return;
        await reassignCase(p.caseObj, p.to, p.reason, user);
        ctx.toast(`⚡ Transferred #${p.caseObj.caseNumber || p.caseObj.id} → ${p.to}!`);
        renderUI(ctx);
      });
    });

    q('ldbClearLogBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Clear Rebalance Transfer Log'))) return;
      transferHistory = [];
      await persist();
      ctx.toast('Cleared rebalance transfer log.');
      renderUI(ctx);
    });

    // Policy Tab
    q('ldbResetPolBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore Default Load Balancer Policy'))) return;
      policy = JSON.parse(JSON.stringify(DEFAULT_POLICY));
      await persist();
      ctx.toast('Restored default WIP caps and skill routing rules.');
      renderUI(ctx);
    });

    q('ldbSavePolBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Save Queue Capacity Policy'))) return;
      activeContainer.querySelectorAll('[data-wt-p]').forEach((inp) => {
        policy.weights[inp.dataset.wtP] = Math.max(1, Number(inp.value || 1));
      });
      activeContainer.querySelectorAll('[data-cap-mem]').forEach((inp) => {
        policy.wipCaps[inp.dataset.capMem] = Math.max(4, Number(inp.value || 15));
      });
      policy.respectRosterShift = Boolean(q('ldbRespRosterChk')?.checked);
      policy.pinP0ToLead = Boolean(q('ldbPinP0Chk')?.checked);
      await persist();
      window.OpsGuard?.log('balancer:policy_saved', `${user.name} updated queue WIP caps & priority weights.`, 'info');
      ctx.toast('💾 Saved Capacity Policy to OpsVault!');
      renderUI(ctx);
    });

    q('ldbNewRuleKw')?.addEventListener('input', (e) => { ui.newRuleKw = e.target.value; });
    q('ldbNewRuleOwner')?.addEventListener('change', (e) => { ui.newRuleOwner = e.target.value; });
    q('ldbNewRuleLbl')?.addEventListener('input', (e) => { ui.newRuleLbl = e.target.value; });

    q('ldbAddRuleBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Add Skill Routing Rule'))) return;
      const kw = (q('ldbNewRuleKw')?.value || '').trim();
      const lbl = (q('ldbNewRuleLbl')?.value || '').trim();
      if (!kw || !lbl) { ctx.toast('Enter both a regex keyword and rule description.'); return; }
      try { new RegExp(kw, 'i'); } catch (err) { ctx.toast(`Invalid regex: ${err.message}`); return; }
      policy.skillRules.unshift({
        id: 'SK-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
        keyword: kw,
        owner: q('ldbNewRuleOwner')?.value || team[0],
        label: lbl
      });
      ui.newRuleKw = '';
      ui.newRuleLbl = '';
      await persist();
      ctx.toast(`Added skill-routing rule "${lbl}".`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-rule]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Remove Skill Routing Rule'))) return;
        policy.skillRules = (policy.skillRules || []).filter((r) => r.id !== btn.dataset.delRule);
        await persist();
        ctx.toast('Removed skill-routing rule.');
        renderUI(ctx);
      });
    });

    // Surge Simulator Sliders (preserve slider focus across render)
    const wireSimSlider = (id, key) => {
      q(id)?.addEventListener('change', (e) => {
        ui[key] = Number(e.target.value);
        renderUI(ctx).then(() => q(id)?.focus());
      });
    };
    wireSimSlider('ldbSimArr', 'simArrivalPerHr');
    wireSimSlider('ldbSimAht', 'simAhtMin');
    wireSimSlider('ldbSimAg', 'simActiveAgents');
    wireSimSlider('ldbSimDef', 'simDeflectionPct');
  }

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 35 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        window.OpsBus.on('roster:updated', () => { if (activeContainer && activeCtx) renderUI(activeCtx); });
        window.OpsBus.on('ticket:updated', () => { if (activeContainer && activeCtx) renderUI(activeCtx); });
      }
      renderUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();