/* ==========================================================================
   PART 09: OpsCommand 360 — AI Auto-Classifier & Duplicate Outage Clusterer
   File: js/itil-ai-triage.js
   Exposes: window.OpsTriage (Classification, Churn & Clustering Engine)
   Registers: OpsModules.register('itil-ai-triage', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-ai-triage';
  const VAULT_NS = 'itil_ai_triage';

  // Hoisted runtime & UI state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let unsubTickets = null;
  let rulesHydrated = false;

  const DEFAULT_RULES = {
    similarityThreshold: 0.24,
    churnEscalationThreshold: 70,
    vipKeywords: ['renewal', 'cancel', 'churn', 'ceo', 'legal', 'executive', 'outage', 'prod down', 'fintech'],
    skillMap: {
      Dayanidhi: ['Major Incident', 'API & Integrations', 'Database & Infrastructure', 'Security & CVE'],
      Misba: ['API & Integrations', 'Billing & Entitlements', 'Core Product'],
      Bhavana: ['Identity & SSO', 'Core Product', 'L3 Engineering Bridge']
    }
  };

  let rules = JSON.parse(JSON.stringify(DEFAULT_RULES));

  const SAMPLE_INTAKE = `From: devops@finbridge-pay.com
Account: FinBridge Payments (Enterprise 24/7)
Subject: URGENT - Production checkout webhooks returning 504 Gateway Timeout
Body: Since 21:15 IST all POST /v2/webhooks callbacks are timing out after 30s with HTTP 504. Our CFO is asking why settlements are delayed and we have our annual renewal review next Monday. Trace header: dd-trace-9f8a7c412.`;

  const ui = {
    tab: 'classifier', // 'classifier' | 'clusters' | 'intake' | 'rules'
    search: '',
    onlyMismatches: false,
    onlyHighChurn: false,
    busyId: null,
    aiBatchBusy: false,
    aiPanelTitle: '',
    aiPanelText: '',
    aiPanelMeta: '',
    intakeText: SAMPLE_INTAKE,
    intakeAccount: 'FinBridge Payments',
    intakeContact: 'DevOps On-Call',
    intakeEntitlement: 'Enterprise 24/7',
    intakeAiResult: null,
    intakeBusy: false
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (ait- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ait-styles')) return;
    const style = document.createElement('style');
    style.id = 'ait-styles';
    style.textContent = `
      .ait-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .ait-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .ait-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .ait-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .ait-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .ait-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; }
      .ait-stat {
        padding: 17px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim);
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .ait-stat:hover { transform: translateY(-3px); border-color: rgba(124, 92, 255, 0.38); }
      .ait-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .ait-stat-val { font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 5px 0 3px; }
      .ait-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .ait-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .ait-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .ait-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .ait-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .ait-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim); overflow: hidden;
      }
      .ait-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .ait-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .ait-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; }
      .ait-table th {
        text-align: left; padding: 12px 13px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        position: sticky; top: 0; z-index: 2; white-space: nowrap;
      }
      .ait-table td { padding: 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .ait-table tbody tr:hover td { background: var(--bg-hover); }

      .ait-meter {
        width: 96px; height: 7px; border-radius: 999px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); overflow: hidden; margin-top: 5px;
      }
      .ait-meter-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      /* Cluster Cards */
      .ait-cluster-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(430px, 1fr)); gap: 16px; }
      .ait-cluster-card {
        padding: 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md), var(--glass-rim); display: flex; flex-direction: column; gap: 13px;
        border-left: 4px solid var(--accent-primary);
      }
      .ait-cluster-card.sev-crit { border-left-color: var(--status-crit); }
      .ait-cluster-card.sev-warn { border-left-color: var(--status-warn); }

      .ait-member-row {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        padding: 10px 12px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px;
      }

      /* Intake Sandbox Split */
      .ait-grid-2 { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 18px; align-items: start; }
      .ait-input, .ait-select, .ait-textarea {
        width: 100%; padding: 10px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13.5px; outline: none; font-family: var(--font-sans);
      }
      .ait-textarea { min-height: 170px; resize: vertical; font-family: var(--font-mono); font-size: 12.5px; line-height: 1.6; }
      .ait-input:focus, .ait-select:focus, .ait-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 4px rgba(124, 92, 255, 0.16);
      }

      .ait-kv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .ait-kv {
        padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .ait-kv small { display: block; font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 4px; }

      .ait-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .ait-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .ait-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .ait-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .ait-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .ait-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .ait-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .ait-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .ait-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .ait-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .ait-ai-box {
        padding: 16px 18px; border-radius: 13px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.34); font-family: var(--font-mono);
        font-size: 12.5px; line-height: 1.65; white-space: pre-wrap; max-height: 360px; overflow-y: auto;
      }

      .ait-skill-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px; }
      .ait-skill-card {
        padding: 16px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
      }

      /* Built-In Mobile Native Responsiveness */
      @media (max-width: 900px) {
        .ait-wrap { gap: 14px; }
        .ait-header { padding: 16px; }
        .ait-header h2 { font-size: 17px; }
        .ait-toolbar { width: 100%; }
        .ait-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .ait-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .ait-stat { padding: 13px 14px; }
        .ait-stat-val { font-size: 20px; }
        .ait-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .ait-tabs::-webkit-scrollbar { display: none; }
        .ait-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .ait-cluster-grid, .ait-grid-2, .ait-kv-grid { grid-template-columns: 1fr; }
        .ait-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. DETERMINISTIC CLASSIFIER, CHURN SCORER & SEMANTIC CLUSTER ENGINE
     ------------------------------------------------------------------------ */
  const STOP_WORDS = new Set([
    'the', 'and', 'for', 'with', 'from', 'that', 'this', 'have', 'been', 'are', 'was', 'were',
    'our', 'your', 'into', 'after', 'since', 'all', 'not', 'but', 'can', 'will', 'case', 'issue',
    'customer', 'reports', 'reporting', 'error', 'failing', 'failed', 'please', 'help', 'when'
  ]);

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  }

  function extractSignatures(text) {
    const sigs = new Set();
    const raw = String(text || '');
    const httpCodes = raw.match(/\b(400|401|403|404|408|429|500|502|503|504)\b/g) || [];
    httpCodes.forEach((c) => sigs.add(`HTTP_${c}`));
    const traces = raw.match(/dd-trace-[a-z0-9-]+/gi) || [];
    traces.forEach((t) => sigs.add(t.toLowerCase()));
    const keywords = ['webhook', 'saml', 'okta', 'sso', 'stripe', 'invoice', 'deadlock', 'timeout', 'tls', 'certificate', 'rate-limit', 'csv', 'utf-8'];
    const lower = raw.toLowerCase();
    keywords.forEach((k) => { if (lower.includes(k)) sigs.add(`SIG_${k}`); });
    return sigs;
  }

  function jaccard(setA, setB) {
    if (!setA.size || !setB.size) return 0;
    let inter = 0;
    setA.forEach((x) => { if (setB.has(x)) inter++; });
    return inter / (setA.size + setB.size - inter);
  }

  function getWipCounts(allCases) {
    const counts = { Dayanidhi: 0, Misba: 0, Bhavana: 0 };
    allCases.forEach((c) => {
      if (c.status === 'Resolved' || c.status === 'Closed') return;
      if (counts[c.owner] !== undefined) counts[c.owner]++;
    });
    return counts;
  }

  function classifyPayload(payload, allCases = []) {
    const combined = `${payload.subject || ''} ${payload.description || ''} ${(payload.tags || []).join(' ')} ${payload.cmdbCi || ''}`;
    const lower = combined.toLowerCase();
    const sigs = extractSignatures(combined);

    // 1. Category & Target Queue
    let category = 'Core Product';
    let recommendedQueue = 'L2 Product Support';
    if (/(webhook|504|502|503|api|rate limit|429|cors|tls|certificate|endpoint)/i.test(lower)) {
      category = 'API & Integrations';
      recommendedQueue = 'API & Integrations';
    } else if (/(sso|saml|okta|scim|oauth|401|403|login|redirect loop|token)/i.test(lower)) {
      category = 'Identity & SSO';
      recommendedQueue = 'L3 Engineering Bridge';
    } else if (/(invoice|billing|stripe|refund|prorat|seat upgrade|charge)/i.test(lower)) {
      category = 'Billing & Entitlements';
      recommendedQueue = 'Billing & Entitlements';
    } else if (/(postgres|mysql|redis|deadlock|connection pool|oom|cpu|latency)/i.test(lower)) {
      category = 'Database & Infrastructure';
      recommendedQueue = 'Major Incident War Room';
    } else if (/(cve-|vulnerab|security|breach|xss|sqli)/i.test(lower)) {
      category = 'Security & CVE';
      recommendedQueue = 'Major Incident War Room';
    }

    // 2. Priority Prediction
    const isP0 = /(master p0|outage|prod down|all .* failing|storm|data loss|504.*multiple|multi-tenant|sev-?0)/i.test(lower);
    const isP1 = /(504|502|503|500|timeout|sso|401|urgent|blocked|payment|settlement|production)/i.test(lower);
    const isP3 = /(how to|question|csv|utf-8|cosmetic|typo|feature request|documentation)/i.test(lower);

    let recommendedPriority = 'P2';
    let itilType = 'Incident';
    if (isP0) {
      recommendedPriority = 'P0';
      itilType = 'Major Incident';
      recommendedQueue = 'Major Incident War Room';
    } else if (isP1) {
      recommendedPriority = 'P1';
    } else if (/(allowlist|whitelist|enable|provision|requesting|renewal request)/i.test(lower)) {
      recommendedPriority = 'P2';
      itilType = 'Service Request';
    } else if (isP3) {
      recommendedPriority = 'P3';
    }

    // 3. Churn & Escalation Risk Score (0-100)
    let churnScore = 18;
    if (recommendedPriority === 'P0') churnScore += 42;
    else if (recommendedPriority === 'P1') churnScore += 28;
    else if (recommendedPriority === 'P2') churnScore += 12;

    if (/enterprise/i.test(payload.entitlement || '')) churnScore += 16;
    else if (/premier/i.test(payload.entitlement || '')) churnScore += 8;

    const vipHits = (rules.vipKeywords || []).filter((kw) => kw && lower.includes(kw.toLowerCase()));
    churnScore += Math.min(28, vipHits.length * 10);

    if (payload.slaDueAt && window.OpsTickets) {
      const sla = window.OpsTickets.getSlaMeta(payload);
      if (sla.breached) churnScore += 18;
      else if (sla.atRisk) churnScore += 10;
    }
    churnScore = Math.min(99, Math.max(5, Math.round(churnScore)));

    const sentiment = churnScore >= 75 ? 'Critical Risk' : churnScore >= 50 ? 'Strained' : churnScore >= 30 ? 'Neutral' : 'Positive';

    // 4. Skill + Live WIP Load-Balanced Owner Recommendation
    const wip = getWipCounts(allCases);
    const candidates = Object.keys(rules.skillMap || DEFAULT_RULES.skillMap);
    let bestOwner = 'Dayanidhi';
    let bestScore = -999;

    candidates.forEach((person) => {
      const skills = rules.skillMap[person] || [];
      let score = 0;
      if (recommendedPriority === 'P0' && person === 'Dayanidhi') score += 45; // Team Lead leads P0 War Room
      if (skills.includes(category)) score += 26;
      if (skills.includes(recommendedQueue)) score += 18;
      // Penalize overloaded specialists to protect against burnout
      score -= (wip[person] || 0) * 9;
      if (score > bestScore) {
        bestScore = score;
        bestOwner = person;
      }
    });

    const reasons = [];
    if (sigs.size) reasons.push(`Signals: ${[...sigs].slice(0, 4).join(', ')}`);
    if (vipHits.length) reasons.push(`Escalation cues: ${vipHits.slice(0, 3).join(', ')}`);
    reasons.push(`Skill match + WIP (${wip[bestOwner] || 0} open) → ${bestOwner}`);

    return {
      recommendedPriority,
      itilType,
      category,
      recommendedQueue,
      recommendedOwner: bestOwner,
      churnScore,
      sentiment,
      signatures: [...sigs],
      vipHits,
      reasons,
      priorityMismatch: Boolean(payload.priority && payload.priority !== recommendedPriority),
      queueMismatch: Boolean(payload.queue && payload.queue !== recommendedQueue)
    };
  }

  function buildClusters(allCases) {
    const open = allCases.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed');
    const tokenMap = new Map();
    const sigMap = new Map();
    open.forEach((c) => {
      const text = `${c.subject} ${c.description} ${(c.tags || []).join(' ')}`;
      tokenMap.set(c.id, new Set(tokenize(text)));
      sigMap.set(c.id, extractSignatures(`${text} ${c.datadogTraceId || ''}`));
    });

    // Union-Find clustering
    const parent = {};
    const reasonsMap = {};
    open.forEach((c) => { parent[c.id] = c.id; });
    const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    const union = (a, b, reason) => {
      const ra = find(a), rb = find(b);
      if (ra !== rb) parent[rb] = ra;
      const key = `${a}|${b}`;
      reasonsMap[key] = reason;
    };

    for (let i = 0; i < open.length; i++) {
      for (let j = i + 1; j < open.length; j++) {
        const a = open[i], b = open[j];
        let score = jaccard(tokenMap.get(a.id), tokenMap.get(b.id));
        const sharedReasons = [];

        if (a.datadogTraceId && b.datadogTraceId && a.datadogTraceId === b.datadogTraceId) {
          score += 0.65;
          sharedReasons.push(`Shared Datadog Trace (${a.datadogTraceId})`);
        }
        if (a.cmdbCi && b.cmdbCi && a.cmdbCi === b.cmdbCi) {
          score += 0.35;
          sharedReasons.push(`Shared CMDB CI (${a.cmdbCi})`);
        }
        if ((a.parentCaseId && a.parentCaseId === b.id) || (b.parentCaseId && b.parentCaseId === a.id) || (a.parentCaseId && a.parentCaseId === b.parentCaseId)) {
          score += 0.5;
          sharedReasons.push('Existing Parent-Child Link');
        }
        const sharedSigs = [...sigMap.get(a.id)].filter((s) => sigMap.get(b.id).has(s));
        if (sharedSigs.length >= 2) {
          score += 0.25;
          sharedReasons.push(`Matching Signals (${sharedSigs.slice(0, 3).join(', ')})`);
        }

        if (score >= Number(rules.similarityThreshold || 0.24)) {
          union(a.id, b.id, { score: Math.min(0.99, score), sharedReasons });
        }
      }
    }

    const groups = {};
    open.forEach((c) => {
      const root = find(c.id);
      if (!groups[root]) groups[root] = [];
      groups[root].push(c);
    });

    const liveIncidents = window.OpsFeeds?.getActiveIncidents?.() || [];

    return Object.values(groups)
      .filter((members) => members.length >= 2)
      .map((members, idx) => {
        const master = members.find((m) => m.itilType === 'Major Incident' || m.priority === 'P0') || null;
        const allSigs = new Set();
        members.forEach((m) => extractSignatures(`${m.subject} ${m.description} ${m.datadogTraceId || ''}`).forEach((s) => allSigs.add(s)));
        const sharedCi = members.find((m) => m.cmdbCi)?.cmdbCi || 'Multiple Services';
        const sharedTrace = members.find((m) => m.datadogTraceId)?.datadogTraceId || '';
        const accounts = [...new Set(members.map((m) => m.accountName))];
        const allLinked = master ? members.every((m) => m.id === master.id || m.parentCaseId === master.id) : false;

        // Check Part 04 Live Vendor Outage correlation
        const clusterText = members.map((m) => `${m.subject} ${m.description}`).join(' ').toLowerCase();
        const correlatedVendor = liveIncidents.find((inc) =>
          clusterText.includes(inc.vendor.toLowerCase().split(' ')[0]) ||
          (inc.title && clusterText.includes('webhook') && inc.title.toLowerCase().includes('api'))
        ) || null;

        const maxPrio = ['P0', 'P1', 'P2', 'P3', 'P4'].find((p) => members.some((m) => m.priority === p)) || 'P2';

        return {
          id: `CLU-${idx + 1}`,
          title: master ? master.subject : `${sharedCi} — Correlated ${[...allSigs].slice(0, 2).join(' / ') || 'Incident'} Cluster`,
          severity: maxPrio === 'P0' ? 'crit' : 'warn',
          maxPrio,
          members,
          master,
          allLinked,
          sharedCi,
          sharedTrace,
          accounts,
          signatures: [...allSigs].slice(0, 5),
          correlatedVendor,
          confidence: sharedTrace ? 96 : Math.min(92, 68 + members.length * 7)
        };
      })
      .sort((a, b) => b.members.length - a.members.length);
  }

  function findDuplicateCandidatesForText(rawText, allCases) {
    const inTokens = new Set(tokenize(rawText));
    const inSigs = extractSignatures(rawText);
    return allCases
      .filter((c) => c.status !== 'Resolved' && c.status !== 'Closed')
      .map((c) => {
        const cTokens = new Set(tokenize(`${c.subject} ${c.description}`));
        const cSigs = extractSignatures(`${c.subject} ${c.description} ${c.datadogTraceId || ''}`);
        let score = jaccard(inTokens, cTokens);
        const sharedSigs = [...inSigs].filter((s) => cSigs.has(s));
        if (c.datadogTraceId && rawText.toLowerCase().includes(c.datadogTraceId.toLowerCase())) score += 0.65;
        if (sharedSigs.length) score += Math.min(0.4, sharedSigs.length * 0.18);
        return { caseObj: c, score: Math.min(0.99, score), sharedSigs };
      })
      .filter((x) => x.score >= 0.22)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
  }

  /* ------------------------------------------------------------------------
     3. VAULT PERSISTENCE & GLOBAL API: window.OpsTriage
     ------------------------------------------------------------------------ */
  async function hydrateRules() {
    if (rulesHydrated) return;
    rulesHydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('triage_rules_v1');
        if (saved) rules = { ...DEFAULT_RULES, ...saved, skillMap: { ...DEFAULT_RULES.skillMap, ...(saved.skillMap || {}) } };
      } catch {}
    }
  }

  async function persistRules() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('triage_rules_v1', rules, { pinned: true });
    }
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

  const OpsTriage = {
    classify: (payload) => classifyPayload(payload, window.OpsTickets?.list() || []),
    cluster: () => buildClusters(window.OpsTickets?.list() || []),
    findDuplicates: (text) => findDuplicateCandidatesForText(text, window.OpsTickets?.list() || []),
    getRules: () => JSON.parse(JSON.stringify(rules))
  };
  window.OpsTriage = OpsTriage;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function prioBadgeClass(p) {
    if (p === 'P0') return 'ait-b-crit';
    if (p === 'P1') return 'ait-b-warn';
    if (p === 'P2') return 'ait-b-info';
    return 'ait-b-muted';
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    const ready = await ensureTicketsEngine();
    if (!ready || !window.OpsTickets) {
      activeContainer.innerHTML = `<div class="slot-card"><h2>✨ AI Triage requires Part 07</h2><p>Ensure <code>js/itil-ticket-queue.js</code> is present in your <code>js/</code> folder.</p></div>`;
      return;
    }

    await Promise.all([window.OpsTickets.ready(), hydrateRules()]);
    const allCases = window.OpsTickets.list();
    const openCases = allCases.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed');
    const analyzed = openCases.map((c) => ({ caseObj: c, ai: classifyPayload(c, allCases) }));
    const clusters = buildClusters(allCases);

    const mismatchCount = analyzed.filter((x) => x.ai.priorityMismatch || x.ai.queueMismatch).length;
    const highChurnCount = analyzed.filter((x) => x.ai.churnScore >= rules.churnEscalationThreshold).length;
    const unassignedCount = openCases.filter((c) => c.owner === 'Unassigned').length;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';

    activeContainer.innerHTML = `
      <div class="ait-wrap">
        <!-- HEADER -->
        <section class="ait-header">
          <div>
            <h2>
              ✨ AI Auto-Classifier &amp; Duplicate Outage Clusterer
              <span class="ait-badge ait-b-ai">ZERO-KEY + BYOK HYBRID</span>
            </h2>
            <p>Real-time ITIL priority auditing, enterprise churn risk scoring, skill-balanced routing (Dayanidhi • Misba • Bhavana), and Major Incident clustering.</p>
          </div>
          <div class="ait-toolbar">
            <button type="button" class="btn-secondary" id="aitRouteUnassignedBtn" ${!unassignedCount ? 'disabled' : ''}>
              ⚡ Auto-Route Unassigned (${unassignedCount})
            </button>
            <button type="button" class="btn-primary" id="aitDeepBatchBtn" ${ui.aiBatchBusy ? 'disabled' : ''}>
              ${ui.aiBatchBusy ? '⏳ Analyzing Queue...' : '🤖 Deep AI Executive Audit'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="ait-stats">
          <div class="ait-stat">
            <div class="ait-stat-lbl">Open Cases Scored</div>
            <div class="ait-stat-val">${analyzed.length}</div>
            <div class="ait-stat-sub">Live Salesforce &amp; ITIL queue</div>
          </div>
          <div class="ait-stat">
            <div class="ait-stat-lbl">Outage / Duplicate Clusters</div>
            <div class="ait-stat-val" style="color:${clusters.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${clusters.length}</div>
            <div class="ait-stat-sub">${clusters.reduce((s, cl) => s + cl.members.length, 0)} correlated case(s)</div>
          </div>
          <div class="ait-stat">
            <div class="ait-stat-lbl">High Churn / Escalation</div>
            <div class="ait-stat-val" style="color:${highChurnCount ? 'var(--status-crit)' : 'var(--status-ok)'};">${highChurnCount}</div>
            <div class="ait-stat-sub">Score ≥ ${rules.churnEscalationThreshold}/100</div>
          </div>
          <div class="ait-stat">
            <div class="ait-stat-lbl">Priority / Queue Drift</div>
            <div class="ait-stat-val" style="color:${mismatchCount ? 'var(--accent-secondary)' : 'var(--status-ok)'};">${mismatchCount}</div>
            <div class="ait-stat-sub">Suggested re-classifications</div>
          </div>
        </section>

        <!-- SHARED AI OUTPUT DRAWER -->
        ${ui.aiPanelText ? `
          <section class="ait-card">
            <div class="ait-card-head">
              <span>🤖 ${escapeHtml(ui.aiPanelTitle)} ${ui.aiPanelMeta ? `<span class="ait-badge ait-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiPanelMeta)}</span>` : ''}</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="ait-mini-btn" id="aitCopyPanelBtn">📋 Copy</button>
                <button type="button" class="ait-mini-btn" id="aitClosePanelBtn">✕ Hide</button>
              </div>
            </div>
            <div class="ait-card-body">
              <div class="ait-ai-box">${escapeHtml(ui.aiPanelText)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="ait-tabs">
          <button type="button" class="ait-tab ${ui.tab === 'classifier' ? 'active' : ''}" data-ait-tab="classifier">🎯 Live Queue Classifier (${analyzed.length})</button>
          <button type="button" class="ait-tab ${ui.tab === 'clusters' ? 'active' : ''}" data-ait-tab="clusters">🔗 Duplicate &amp; Outage Clusters (${clusters.length})</button>
          <button type="button" class="ait-tab ${ui.tab === 'intake' ? 'active' : ''}" data-ait-tab="intake">📥 Raw Intake Triage Sandbox</button>
          <button type="button" class="ait-tab ${ui.tab === 'rules' ? 'active' : ''}" data-ait-tab="rules">⚙️ Skill Routing &amp; Scoring Rules</button>
        </div>

        ${ui.tab === 'classifier' ? renderClassifierTab(analyzed) : ''}
        ${ui.tab === 'clusters' ? renderClustersTab(clusters) : ''}
        ${ui.tab === 'intake' ? renderIntakeTab(allCases) : ''}
        ${ui.tab === 'rules' ? renderRulesTab(isLead, allCases) : ''}
      </div>
    `;

    wireEvents(ctx, analyzed, clusters, allCases, isLead);
  }

  function renderClassifierTab(analyzed) {
    const q = ui.search.trim().toLowerCase();
    const list = analyzed.filter(({ caseObj: c, ai }) => {
      if (ui.onlyMismatches && !(ai.priorityMismatch || ai.queueMismatch)) return false;
      if (ui.onlyHighChurn && ai.churnScore < rules.churnEscalationThreshold) return false;
      if (!q) return true;
      return c.caseNumber.includes(q) || c.subject.toLowerCase().includes(q) || c.accountName.toLowerCase().includes(q) || ai.category.toLowerCase().includes(q);
    });

    return `
      <section class="ait-card">
        <div class="ait-card-head">
          <span>🎯 Real-Time Case Classification &amp; Skill Routing Matrix</span>
          <span style="font-size:12px;color:var(--text-muted);">1-click Apply updates Salesforce Case directly in Part 07 &amp; 08</span>
        </div>
        <div class="ait-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
            <input type="search" id="aitSearchInput" class="ait-input" style="flex:1;min-width:210px;" value="${escapeHtml(ui.search)}" placeholder="Filter by Case #, Account, Category, or symptom..." />
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="aitMismatchChk" ${ui.onlyMismatches ? 'checked' : ''} />
              <span>Priority / Queue Mismatches Only</span>
            </label>
            <label class="checkbox-inline" style="font-size:12.5px;">
              <input type="checkbox" id="aitChurnChk" ${ui.onlyHighChurn ? 'checked' : ''} />
              <span>High Churn Risk (≥${rules.churnEscalationThreshold})</span>
            </label>
          </div>

          <div style="overflow-x:auto;">
            <table class="ait-table">
              <thead>
                <tr>
                  <th>Salesforce Case</th>
                  <th>Current → AI Priority</th>
                  <th>Category &amp; Target Queue</th>
                  <th>Churn / Escalation Risk</th>
                  <th>Owner → Skill Match</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${list.map(({ caseObj: c, ai }) => {
                  const riskColor = ai.churnScore >= 75 ? 'var(--status-crit)' : ai.churnScore >= 50 ? 'var(--status-warn)' : 'var(--status-ok)';
                  const needsAction = ai.priorityMismatch || ai.queueMismatch || c.owner === 'Unassigned';
                  return `
                    <tr>
                      <td style="max-width:290px;">
                        <div style="font-weight:700;">#${escapeHtml(c.caseNumber)} • ${escapeHtml(c.accountName)}</div>
                        <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${escapeHtml(c.subject)}</div>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">${escapeHtml(ai.reasons[0] || '')}</div>
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="ait-badge ${prioBadgeClass(c.priority)}">${c.priority}</span>
                        ${ai.priorityMismatch ? ` → <span class="ait-badge ${prioBadgeClass(ai.recommendedPriority)}">${ai.recommendedPriority}</span>` : ' <span style="font-size:11px;color:var(--status-ok);">✓ Match</span>'}
                      </td>
                      <td>
                        <strong>${escapeHtml(ai.category)}</strong><br/>
                        <span style="font-size:11.5px;color:${ai.queueMismatch ? 'var(--status-warn)' : 'var(--text-muted)'};">
                          ${ai.queueMismatch ? `Move → ${escapeHtml(ai.recommendedQueue)}` : escapeHtml(c.queue)}
                        </span>
                      </td>
                      <td>
                        <div style="display:flex;align-items:center;gap:6px;">
                          <strong style="font-family:var(--font-mono);color:${riskColor};">${ai.churnScore}/100</strong>
                          <span class="ait-badge ${ai.churnScore >= 75 ? 'ait-b-crit' : ai.churnScore >= 50 ? 'ait-b-warn' : 'ait-b-ok'}">${escapeHtml(ai.sentiment)}</span>
                        </div>
                        <div class="ait-meter"><div class="ait-meter-fill" style="width:${ai.churnScore}%;background:${riskColor};"></div></div>
                      </td>
                      <td style="white-space:nowrap;">
                        <span style="color:${c.owner === 'Unassigned' ? 'var(--status-warn)' : 'var(--text-primary)'};font-weight:600;">${escapeHtml(c.owner)}</span>
                        ${c.owner === 'Unassigned' ? ` → <span class="ait-badge ait-b-ai">${escapeHtml(ai.recommendedOwner)}</span>` : `<div style="font-size:11px;color:var(--text-muted);">Best fit: ${escapeHtml(ai.recommendedOwner)}</div>`}
                      </td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button type="button" class="ait-mini-btn" data-apply-case="${escapeHtml(c.id)}" ${!needsAction ? 'title="Re-sync AI metadata"' : ''}>✨ Apply</button>
                        <button type="button" class="ait-mini-btn" data-deep-case="${escapeHtml(c.id)}" ${ui.busyId === c.id ? 'disabled' : ''}>${ui.busyId === c.id ? '⏳' : '🤖 Deep'}</button>
                        <button type="button" class="ait-mini-btn" data-inspect-case="${escapeHtml(c.id)}">🔎</button>
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="6" style="text-align:center;padding:28px;color:var(--text-muted);">No open cases match the active filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderClustersTab(clusters) {
    if (!clusters.length) {
      return `
        <div class="ait-card"><div class="ait-card-body" style="text-align:center;padding:34px;">
          <div style="font-size:28px;margin-bottom:6px;">✅</div>
          <strong>No Duplicate or Outage Clusters Detected</strong>
          <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">All active open cases appear isolated. Lower the similarity threshold in the Rules tab or test duplicate matching in the Intake Sandbox.</p>
        </div></div>
      `;
    }
    return `
      <div class="ait-cluster-grid">
        ${clusters.map((cl) => `
          <article class="ait-cluster-card sev-${cl.severity}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                  <span class="ait-badge ${prioBadgeClass(cl.maxPrio)}">${cl.maxPrio} CLUSTER</span>
                  <span class="ait-badge ait-b-ai">${cl.confidence}% Match Confidence</span>
                  <span class="ait-badge ${cl.allLinked ? 'ait-b-ok' : 'ait-b-warn'}">${cl.allLinked ? '✓ ALL LINKED' : 'UNLINKED CASES'}</span>
                </div>
                <h3 style="margin:0;font-size:15.5px;line-height:1.35;">${escapeHtml(cl.title)}</h3>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <span class="ait-badge ait-b-muted">🗺️ CI: ${escapeHtml(cl.sharedCi)}</span>
              ${cl.sharedTrace ? `<span class="ait-badge ait-b-info">🐶 Trace: ${escapeHtml(cl.sharedTrace)}</span>` : ''}
              <span class="ait-badge ait-b-muted">🏢 ${cl.accounts.length} Account(s)</span>
              ${cl.signatures.map((s) => `<span class="ait-badge ait-b-muted">${escapeHtml(s)}</span>`).join('')}
            </div>

            ${cl.correlatedVendor ? `
              <div style="padding:10px 12px;border-radius:10px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.34);font-size:12px;color:var(--status-warn);">
                📡 <strong>Live Part 04 Correlation:</strong> Matches active external incident at <strong>${escapeHtml(cl.correlatedVendor.vendor)}</strong> — ${escapeHtml(cl.correlatedVendor.title)}
              </div>
            ` : ''}

            <div style="display:flex;flex-direction:column;gap:7px;">
              ${cl.members.map((m) => `
                <div class="ait-member-row">
                  <div style="min-width:0;flex:1;">
                    <strong>#${escapeHtml(m.caseNumber)}</strong>
                    ${cl.master && cl.master.id === m.id ? '<span class="ait-badge ait-b-crit" style="margin-left:4px;">MASTER</span>' : ''}
                    ${m.parentCaseId ? `<span style="font-size:11px;color:var(--status-ok);margin-left:4px;">↳ Linked</span>` : ''}
                    <div style="font-size:12px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(m.accountName)} — ${escapeHtml(m.subject)}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span class="ait-badge ${prioBadgeClass(m.priority)}">${m.priority}</span>
                    <span style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(m.owner)}</span>
                  </div>
                </div>
              `).join('')}
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;">
              <button type="button" class="btn-primary" style="flex:1;padding:8px 12px;font-size:12.5px;" data-link-cluster="${escapeHtml(cl.id)}">
                ${cl.master ? '🔗 Link All to Master #' + escapeHtml(cl.master.caseNumber) : '🚨 Promote to New Master P0'}
              </button>
              <button type="button" class="btn-secondary" style="padding:8px 12px;font-size:12.5px;" data-ai-cluster="${escapeHtml(cl.id)}">
                🤖 AI RCA &amp; Broadcast
              </button>
            </div>
          </article>
        `).join('')}
      </div>
    `;
  }

  function renderIntakeTab(allCases) {
    const preview = classifyPayload({
      subject: ui.intakeText.slice(0, 140),
      description: ui.intakeText,
      entitlement: ui.intakeEntitlement
    }, allCases);
    const dupes = findDuplicateCandidatesForText(ui.intakeText, allCases);
    const piiCount = window.OpsGuard ? window.OpsGuard.scrub(ui.intakeText).totalRedactions : 0;

    return `
      <div class="ait-grid-2">
        <section class="ait-card">
          <div class="ait-card-head">
            <span>📥 Paste Incoming Email, Slack Thread or Datadog Webhook</span>
            <span class="ait-badge ${piiCount ? 'ait-b-warn' : 'ait-b-ok'}">🛡️ ${piiCount} PII Token(s) Detected</span>
          </div>
          <div class="ait-card-body">
            <div class="ait-kv-grid">
              <div>
                <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Salesforce Account</label>
                <input type="text" id="aitInAcc" class="ait-input" value="${escapeHtml(ui.intakeAccount)}" />
              </div>
              <div>
                <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Entitlement Tier</label>
                <select id="aitInEnt" class="ait-select">
                  <option value="Enterprise 24/7" ${ui.intakeEntitlement === 'Enterprise 24/7' ? 'selected' : ''}>Enterprise 24/7</option>
                  <option value="Premier Plus" ${ui.intakeEntitlement === 'Premier Plus' ? 'selected' : ''}>Premier Plus</option>
                  <option value="Standard" ${ui.intakeEntitlement === 'Standard' ? 'selected' : ''}>Standard</option>
                </select>
              </div>
            </div>

            <div>
              <label style="display:block;font-size:11.5px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Raw Incoming Message / Alert Payload</label>
              <textarea id="aitInText" class="ait-textarea" placeholder="Paste raw customer email, error logs, or Datadog webhook payload...">${escapeHtml(ui.intakeText)}</textarea>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;">
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn-secondary" id="aitInRunAiBtn" ${ui.intakeBusy ? 'disabled' : ''}>${ui.intakeBusy ? '⏳ Analyzing...' : '🤖 Deep AI Analysis'}</button>
                <button type="button" class="ait-mini-btn" id="aitInClearBtn">Clear</button>
              </div>
              <button type="button" class="btn-primary" id="aitInSpawnCaseBtn">🎫 Create Classified Case in Queue</button>
            </div>
          </div>
        </section>

        <section class="ait-card">
          <div class="ait-card-head">
            <span>⚡ Live Instant Triage Verdict</span>
            <span class="ait-badge ${prioBadgeClass(preview.recommendedPriority)}">${preview.recommendedPriority} • ${escapeHtml(preview.itilType)}</span>
          </div>
          <div class="ait-card-body">
            <div class="ait-kv-grid">
              <div class="ait-kv"><small>Predicted Category</small><strong>${escapeHtml(preview.category)}</strong></div>
              <div class="ait-kv"><small>Target Queue</small><strong>${escapeHtml(preview.recommendedQueue)}</strong></div>
              <div class="ait-kv"><small>Recommended Owner</small><strong style="color:var(--accent-secondary);">👤 ${escapeHtml(preview.recommendedOwner)}</strong></div>
              <div class="ait-kv"><small>Churn / Escalation Risk</small><strong style="color:${preview.churnScore >= 70 ? 'var(--status-crit)' : 'var(--status-ok)'};">${preview.churnScore} / 100 (${escapeHtml(preview.sentiment)})</strong></div>
            </div>

            ${dupes.length ? `
              <div style="padding:13px 14px;border-radius:12px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.36);">
                <div style="font-weight:700;font-size:13px;color:var(--status-warn);margin-bottom:7px;">🔗 Possible Duplicate / Related Open Cases (${dupes.length})</div>
                ${dupes.map((d) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;padding:6px 0;border-top:1px solid rgba(245,158,11,0.2);">
                    <span><strong>#${escapeHtml(d.caseObj.caseNumber)}</strong> — ${escapeHtml(d.caseObj.subject.slice(0, 52))}</span>
                    <span class="ait-badge ait-b-warn">${Math.round(d.score * 100)}%</span>
                  </div>
                `).join('')}
              </div>
            ` : `<div style="font-size:12.5px;color:var(--status-ok);">✓ No duplicate open cases detected — safe to log as a fresh standalone Case.</div>`}

            ${ui.intakeAiResult ? `<div class="ait-ai-box">${escapeHtml(ui.intakeAiResult)}</div>` : ''}
          </div>
        </section>
      </div>
    `;
  }

  function renderRulesTab(isLead, allCases) {
    const wip = getWipCounts(allCases);
    const categories = ['Major Incident', 'API & Integrations', 'Identity & SSO', 'Billing & Entitlements', 'Database & Infrastructure', 'Security & CVE', 'Core Product', 'L3 Engineering Bridge'];

    return `
      <section class="ait-card">
        <div class="ait-card-head">
          <span>⚙️ Skill-Based Routing &amp; Clustering Policy</span>
          ${!isLead ? '<span class="ait-badge ait-b-warn">TEAM LEAD ONLY TO EDIT</span>' : '<button type="button" class="ait-mini-btn" id="aitResetRulesBtn">↺ Restore Defaults</button>'}
        </div>
        <div class="ait-card-body">
          <div class="ait-kv-grid">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:5px;">
                Duplicate Cluster Sensitivity Threshold (${Math.round(rules.similarityThreshold * 100)}%)
              </label>
              <input type="range" id="aitSimSlider" min="0.15" max="0.65" step="0.03" value="${rules.similarityThreshold}" style="width:100%;" ${!isLead ? 'disabled' : ''} />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:5px;">
                High Churn Warning Threshold (${rules.churnEscalationThreshold}/100)
              </label>
              <input type="range" id="aitChurnSlider" min="40" max="90" step="5" value="${rules.churnEscalationThreshold}" style="width:100%;" ${!isLead ? 'disabled' : ''} />
            </div>
          </div>

          <div>
            <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:5px;">VIP / Escalation Risk Keywords (comma-separated)</label>
            <input type="text" id="aitVipInput" class="ait-input" value="${escapeHtml((rules.vipKeywords || []).join(', '))}" ${!isLead ? 'readonly' : ''} />
          </div>

          <div>
            <strong style="font-size:13px;display:block;margin-bottom:10px;">Team Skill Routing Affinity (Auto-Balanced Against Live WIP)</strong>
            <div class="ait-skill-grid">
              ${Object.entries(rules.skillMap).map(([member, skills]) => `
                <div class="ait-skill-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong>👤 ${escapeHtml(member)}</strong>
                    <span class="ait-badge ait-b-info">Live WIP: ${wip[member] || 0}</span>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px;">
                    ${categories.map((cat) => {
                      const has = skills.includes(cat);
                      return `
                        <button type="button" class="ait-mini-btn" data-skill-member="${escapeHtml(member)}" data-skill-cat="${escapeHtml(cat)}"
                          style="${has ? 'border-color:var(--accent-primary);background:rgba(124,92,255,0.18);color:var(--text-primary);' : 'opacity:.55;'}" ${!isLead ? 'disabled' : ''}>
                          ${has ? '✓ ' : '+ '}${escapeHtml(cat)}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          ${isLead ? `<div style="display:flex;justify-content:flex-end;"><button type="button" class="btn-primary" id="aitSaveRulesBtn">💾 Save Routing &amp; Scoring Rules</button></div>` : ''}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, analyzed, clusters, allCases, isLead) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Tabs
    activeContainer.querySelectorAll('[data-ait-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.tab = btn.dataset.aitTab;
        renderUI(ctx);
      });
    });

    // Header Actions
    q('aitRouteUnassignedBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Auto-Route Unassigned Cases')) return;
      let routed = 0;
      for (const { caseObj: c, ai } of analyzed) {
        if (c.owner !== 'Unassigned') continue;
        await window.OpsTickets.update(c.id, {
          owner: ai.recommendedOwner,
          queue: ai.recommendedQueue,
          priority: ai.recommendedPriority,
          sentiment: ai.sentiment,
          status: c.status === 'New' ? 'Working' : c.status
        });
        routed++;
      }
      window.OpsGuard?.log('triage:auto_routed', `AI Auto-Routed ${routed} unassigned Salesforce case(s) using skill + WIP balancing.`, 'info');
      ctx.toast(`Auto-routed ${routed} unassigned case(s) to optimal specialists.`);
      renderUI(ctx);
    });

    q('aitDeepBatchBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBatchBusy = true;
      renderUI(ctx);
      try {
        const summary = analyzed.map(({ caseObj: c, ai }) =>
          `#${c.caseNumber} (${c.accountName}) Current:[${c.priority}|${c.owner}|${c.queue}] AI:[${ai.recommendedPriority}|${ai.recommendedOwner}|Churn:${ai.churnScore}] — ${c.subject}`
        ).join('\n');
        const res = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Perform an executive AI Triage Audit for Dayanidhi (Team Lead) across these live Salesforce cases and ${clusters.length} detected outage cluster(s). Highlight top 3 churn risks, priority corrections, and Major Incident consolidation moves:\n\n${summary}`
        });
        ui.aiPanelTitle = 'Deep AI Queue Classification & Risk Audit';
        ui.aiPanelText = res.text;
        ui.aiPanelMeta = `${res.engine.toUpperCase()} • ${res.latencyMs}ms`;
      } finally {
        ui.aiBatchBusy = false;
        renderUI(ctx);
      }
    });

    q('aitCopyPanelBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiPanelText || '');
      ctx.toast('Copied AI analysis to clipboard.');
    });
    q('aitClosePanelBtn')?.addEventListener('click', () => { ui.aiPanelText = ''; renderUI(ctx); });

    // Classifier Tab
    q('aitSearchInput')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#aitSearchInput');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('aitMismatchChk')?.addEventListener('change', (e) => { ui.onlyMismatches = e.target.checked; renderUI(ctx); });
    q('aitChurnChk')?.addEventListener('change', (e) => { ui.onlyHighChurn = e.target.checked; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-apply-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Apply AI Triage Classification')) return;
        const found = analyzed.find((x) => x.caseObj.id === btn.dataset.applyCase);
        if (!found) return;
        const { caseObj: c, ai } = found;
        const patch = {
          priority: ai.recommendedPriority,
          queue: ai.recommendedQueue,
          sentiment: ai.sentiment
        };
        if (c.owner === 'Unassigned') patch.owner = ai.recommendedOwner;
        await window.OpsTickets.update(c.id, patch);
        await window.OpsTickets.addFeedEntry(c.id, {
          type: 'chatter',
          body: `✨ Applied AI Triage: Priority=${ai.recommendedPriority}, Queue=${ai.recommendedQueue}, Churn Risk=${ai.churnScore}/100${patch.owner ? `, Routed to ${patch.owner}` : ''}.`
        });
        ctx.toast(`Updated Case #${c.caseNumber} with AI classification.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-deep-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
        const c = window.OpsTickets.getById(btn.dataset.deepCase);
        if (!c) return;
        ui.busyId = c.id;
        renderUI(ctx);
        try {
          const res = await window.OpsAI.triageTicket(`Salesforce Case #${c.caseNumber} (${c.accountName} | ${c.entitlement})\nSubject: ${c.subject}\nDescription: ${c.description}\nDatadog Trace: ${c.datadogTraceId || 'none'}`);
          await window.OpsTickets.update(c.id, { aiTriage: res.text });
          ui.aiPanelTitle = `Deep AI Triage — Case #${c.caseNumber}`;
          ui.aiPanelText = res.text;
          ui.aiPanelMeta = `${res.engine.toUpperCase()} • ${res.latencyMs}ms`;
        } finally {
          ui.busyId = null;
          renderUI(ctx);
        }
      });
    });

    activeContainer.querySelectorAll('[data-inspect-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.inspectCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.inspectCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    // Clusters Tab
    activeContainer.querySelectorAll('[data-link-cluster]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Consolidate Duplicate Incident Cluster')) return;
        const cl = clusters.find((x) => x.id === btn.dataset.linkCluster);
        if (!cl) return;
        let master = cl.master;
        if (!master) {
          master = await window.OpsTickets.create({
            itilType: 'Major Incident',
            subject: `[MASTER P0] ${cl.title}`,
            description: `Consolidated from ${cl.members.length} correlated Salesforce cases (${cl.members.map((m) => '#' + m.caseNumber).join(', ')}). Affected CI: ${cl.sharedCi}.`,
            accountName: `Multi-Tenant (${cl.accounts.length} Accounts)`,
            contactName: 'Major Incident Bridge',
            priority: 'P0',
            status: 'Working',
            queue: 'Major Incident War Room',
            owner: 'Dayanidhi',
            cmdbCi: cl.sharedCi !== 'Multiple Services' ? cl.sharedCi : '',
            datadogTraceId: cl.sharedTrace,
            tags: ['master-incident', 'ai-clustered']
          });
        }
        const childIds = cl.members.filter((m) => m.id !== master.id).map((m) => m.id);
        await window.OpsTickets.bulkUpdate(childIds, { parentCaseId: master.id }, `Linked ${childIds.length} cluster child cases to Master #${master.caseNumber}`);
        ctx.toast(`Linked ${childIds.length} case(s) under Master Incident #${master.caseNumber}.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-ai-cluster]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
        const cl = clusters.find((x) => x.id === btn.dataset.aiCluster);
        if (!cl) return;
        ui.aiBatchBusy = true;
        renderUI(ctx);
        try {
          const res = await window.OpsAI.ask({
            task: 'log_analysis',
            prompt: `Analyze this correlated Major Incident cluster of ${cl.members.length} Salesforce cases affecting ${cl.accounts.join(', ')} on CMDB CI "${cl.sharedCi}" (Trace: ${cl.sharedTrace || 'none'}):\n${cl.members.map((m) => `- #${m.caseNumber} [${m.priority}]: ${m.subject} | ${m.description}`).join('\n')}\n\nProvide: (1) Unified Root-Cause Hypothesis, (2) Datadog Investigation Steps, and (3) Proactive Broadcast Update for all affected Salesforce customers.`
          });
          ui.aiPanelTitle = `AI Cluster RCA & Customer Broadcast (${cl.members.length} Cases)`;
          ui.aiPanelText = res.text;
          ui.aiPanelMeta = `${res.engine.toUpperCase()} • ${res.latencyMs}ms`;
        } finally {
          ui.aiBatchBusy = false;
          renderUI(ctx);
        }
      });
    });

    // Intake Sandbox Tab
    q('aitInAcc')?.addEventListener('input', (e) => { ui.intakeAccount = e.target.value; });
    q('aitInEnt')?.addEventListener('change', (e) => { ui.intakeEntitlement = e.target.value; renderUI(ctx); });
    q('aitInText')?.addEventListener('input', (e) => {
      ui.intakeText = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#aitInText');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('aitInClearBtn')?.addEventListener('click', () => { ui.intakeText = ''; ui.intakeAiResult = null; renderUI(ctx); });

    q('aitInRunAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.intakeBusy = true;
      renderUI(ctx);
      try {
        const res = await window.OpsAI.triageTicket(`Account: ${ui.intakeAccount} (${ui.intakeEntitlement})\n\n${ui.intakeText}`);
        ui.intakeAiResult = res.text;
      } finally {
        ui.intakeBusy = false;
        renderUI(ctx);
      }
    });

    q('aitInSpawnCaseBtn')?.addEventListener('click', async () => {
      if (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Create Case from Intake Sandbox')) return;
      if (!ui.intakeText.trim()) { ctx.toast('Paste an email or alert first.'); return; }
      const cls = classifyPayload({ subject: ui.intakeText.slice(0, 140), description: ui.intakeText, entitlement: ui.intakeEntitlement }, allCases);
      const subjMatch = ui.intakeText.match(/Subject:\s*(.+)/i);
      const traceMatch = ui.intakeText.match(/dd-trace-[a-z0-9-]+/i);
      const dupes = findDuplicateCandidatesForText(ui.intakeText, allCases);
      const parentMatch = dupes.find((d) => d.caseObj.priority === 'P0' || d.caseObj.itilType === 'Major Incident');

      const created = await window.OpsTickets.create({
        subject: subjMatch ? subjMatch[1].trim() : ui.intakeText.split('\n')[0].slice(0, 95),
        description: ui.intakeText,
        accountName: ui.intakeAccount || 'Enterprise Account',
        contactName: ui.intakeContact,
        entitlement: ui.intakeEntitlement,
        priority: cls.recommendedPriority,
        itilType: cls.itilType,
        queue: cls.recommendedQueue,
        owner: cls.recommendedOwner,
        sentiment: cls.sentiment,
        datadogTraceId: traceMatch ? traceMatch[0] : '',
        parentCaseId: parentMatch ? parentMatch.caseObj.id : '',
        aiTriage: ui.intakeAiResult || '',
        origin: 'AI Intake Classifier',
        tags: ['ai-classified', cls.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')]
      });
      ctx.toast(`Created Case #${created.caseNumber} [${created.priority}] routed to ${created.owner}!`);
      ui.tab = 'classifier';
      renderUI(ctx);
    });

    // Rules Tab
    q('aitSimSlider')?.addEventListener('input', (e) => {
      if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Adjust AI Similarity Threshold'))) {
        e.target.value = String(rules.similarityThreshold);
        return;
      }
      rules.similarityThreshold = Number(e.target.value);
      renderUI(ctx);
    });
    q('aitChurnSlider')?.addEventListener('input', (e) => {
      if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Adjust AI Churn Threshold'))) {
        e.target.value = String(rules.churnEscalationThreshold);
        return;
      }
      rules.churnEscalationThreshold = Number(e.target.value);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-skill-member]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isLead) return;
        const m = btn.dataset.skillMember;
        const cat = btn.dataset.skillCat;
        const arr = rules.skillMap[m] || [];
        rules.skillMap[m] = arr.includes(cat) ? arr.filter((x) => x !== cat) : [...arr, cat];
        renderUI(ctx);
      });
    });

    q('aitSaveRulesBtn')?.addEventListener('click', async () => {
      if (!isLead) return;
      rules.vipKeywords = (q('aitVipInput')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      await persistRules();
      window.OpsGuard?.log('triage:rules_updated', `Updated AI Triage skill routing & clustering rules (sim=${rules.similarityThreshold}).`, 'info');
      ctx.toast('Saved AI Triage routing & scoring rules to Vault.');
      renderUI(ctx);
    });

    q('aitResetRulesBtn')?.addEventListener('click', async () => {
      if (!isLead || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore AI Triage Rules'))) return;
      rules = JSON.parse(JSON.stringify(DEFAULT_RULES));
      await persistRules();
      ctx.toast('Restored default AI Triage routing rules.');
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
      unsubTickets = ctx.bus.on('tickets:updated', () => {
        if (activeContainer && !ui.aiBatchBusy && !ui.busyId) renderUI(ctx);
      });
    },
    unmount() {
      if (unsubTickets) { unsubTickets(); unsubTickets = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();