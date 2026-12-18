/* ==========================================================================
   PART 55 (v1.0): OpsCommand 360 — ITIL 4 Application Support Scenario Labs
   Bridges ITIL 4 Foundation (LO1–LO7) with real daily Application Support work:
     Lab 1: Production Ticket Triage Classifier (Incident/Problem/KE/Req/Change)
     Lab 2: CI/CD & Prod Ops Practice Mapper (Release vs Deploy, CMDB vs ITAM)
     Lab 3: Guiding Principles Workplace Dilemmas (6 Real App Support Traps)
     Lab 4: Live Outage & Feature Trace Across the 6 SVC Activities
     Lab 5: 7-Step Continual Improvement Sequencer (MTTR Reduction Project)
     Lab 6: SaaS Application Support Value, Roles, Change & SLA Audit
   Touch-safe (Phone/Tablet Tap + Desktop Drag), Leitner (P52) & OpsAI (P03).
   File: js/cert-itil4-appsupport-labs.js
   Exposes: window.OpsITIL4AppLabs
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'cert-itil4-appsupport-labs';
  const LS_STATE  = 'ops360_itil4_appsup_labs_v1';

  const LABS = [
    { id: 'as1', short: '1. Ticket Triage',  title: 'Lab 1: Application Support Ticket Triage Classifier', domain: 'LO7 Core Practices' },
    { id: 'as2', short: '2. CI/CD & Ops',    title: 'Lab 2: CI/CD Release, Deploy, CMDB & ITAM Mapper',   domain: 'LO6 Recall Distinctions' },
    { id: 'as3', short: '3. 7 Principles',   title: 'Lab 3: Guiding Principles App Support Dilemmas',      domain: 'LO2 Guiding Principles' },
    { id: 'as4', short: '4. SVC Trace',      title: 'Lab 4: Trace a P1 Outage & Release Across the 6 SVC', domain: 'LO5 SVC & Practice Map' },
    { id: 'as5', short: '5. 7-Step MTTR CI', title: 'Lab 5: 7-Step Continual Improvement Sequencer',       domain: 'LO7 Continual Improvement' },
    { id: 'as6', short: '6. SaaS SLA Audit', title: 'Lab 6: SaaS App Support Value, Roles & SLA Audit',    domain: 'LO1 & LO7 Capstone' }
  ];

  /* ------------------------------------------------------------------------
     1. STATE, PERSISTENCE & PROGRESS API
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;

  const ui = {
    activeLab: 'as1',
    // Lab 6 Interactive Audit state
    audit: {
      q1: '',
      q2: '',
      q3: '',
      q4: '',
      q5: '',
      q6: ''
    },
    auditGraded: false,
    // AI Coach state
    aiBusy: false,
    aiCtrl: null,
    aiHint: '',
    aiMeta: ''
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadProgressMap() {
    try { return JSON.parse(localStorage.getItem(LS_STATE) || '{}') || {}; } catch { return {}; }
  }

  function recordLabResult(labId, score, total) {
    const map = loadProgressMap();
    const pct = Math.round((score / Math.max(1, total)) * 100);
    const prev = map[labId] || {};
    map[labId] = {
      passed: Boolean(prev.passed || score === total),
      bestPct: Math.max(prev.bestPct || 0, pct),
      lastScore: `${score}/${total}`,
      updatedAt: new Date().toISOString()
    };
    try { localStorage.setItem(LS_STATE, JSON.stringify(map)); } catch {}
    window.OpsBus?.emit?.('cert:itil_lab_updated', { labId, score, total, pct });
    return map[labId];
  }

  function getProgress() {
    const map = loadProgressMap();
    const passed = LABS.filter((l) => Boolean(map[l.id]?.passed)).length;
    return { passed, total: LABS.length, pct: Math.round((passed / LABS.length) * 100), labs: map };
  }

  function queueLabCardToLeitner(lab) {
    if (!window.OpsExamEngine?.queueLeitnerCard) {
      activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.');
      return;
    }
    const crams = {
      as1: 'Incident = unplanned disruption | Major Incident = dedicated crisis procedure/swarming | Problem = underlying cause | Known Error = analyzed, unresolved problem | Service Request = pre-defined access/info | Emergency Change = expedited assessment/auth.',
      as2: 'Deployment = push binaries to prod | Release = flip feature flag for users | Change Enablement = assess risk/authorize | Monitoring & Event = detect state changes | Service Config (CMDB) = CI dependencies | ITAM = financial/license lifecycle.',
      as3: 'Focus on value (CX/UX) | Start where you are (direct observation) | Progress iteratively (MVP/feedback) | Collaborate (visibility, NOT unanimous consensus) | Holistic (4 Dimensions) | Simple & practical (common case) | Optimize BEFORE automate.',
      as4: 'Plan (vision/direction) | Engage (external channel/updates) | Design & Transition (quality/cost/time to market) | Obtain/Build (code/procure) | Deliver & Support (restore/fulfill) | Improve (root causes & CI across all activities).',
      as5: '1. Vision -> 2. Where are we now (baseline)? -> 3. Where do we want to be (targets)? -> 4. How do we get there (plan)? -> 5. Take action -> 6. Did we get there (KPIs)? -> 7. Keep momentum going.',
      as6: 'Utility = features (fit for purpose) | Warranty = uptime/security/speed (fit for use) | Output = deliverable | Outcome = business result | Change Enablement = tech/service; OCM = people | Workarounds can become permanent if fix is not cost-effective.'
    };
    window.OpsExamEngine.queueLeitnerCard({
      id: `i4as-${lab.id}`,
      domain: `ITIL 4 App Support • ${lab.domain}`,
      stem: `App Support ITIL 4 Cram: Core distinctions in ${lab.title}`,
      options: [crams[lab.id] || lab.title],
      answerIndex: 0,
      rationale: ''
    }, 'itil4');
    activeCtx?.toast?.('🧠 Added App Support cram card to Part 52 Leitner Box 1!');
  }

  async function runAiAppSupportCoach() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    const lab = LABS.find((l) => l.id === ui.activeLab) || LABS[0];
    try { ui.aiCtrl?.abort(); } catch {}
    ui.aiCtrl = new AbortController();
    ui.aiBusy = true;
    ui.aiHint = `Generating Application Support ITIL 4 coaching & interview tie-in for ${lab.title}…`;
    ui.aiMeta = 'COACHING…';
    renderUI();

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 1800,
      timeoutMs: 35000,
      bypassCache: true,
      signal: ui.aiCtrl.signal,
      prompt: `You are a Principal Application Support Manager and accredited ITIL 4 Foundation Instructor. For "${lab.title}" (${lab.domain}), write:
## 🎯 Real Application Support Production Example
## ⚠️ Top 3 AXELOS Exam Traps on This Topic
## 💼 1 Senior Application Support Interview Question + Concise STAR Answer`
    });

    ui.aiBusy = false;
    ui.aiCtrl = null;
    ui.aiHint = res.text || 'Unable to fetch AI coach note.';
    ui.aiMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    renderUI();
  }

  /* ------------------------------------------------------------------------
     2. SCOPED STYLES (i4as- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('i4as-v1-styles')) return;
    const style = document.createElement('style');
    style.id = 'i4as-v1-styles';
    style.textContent = `
      .i4as-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); }
      .i4as-tab { padding: 7px 11px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 12px; font-weight: 750; cursor: pointer; white-space: nowrap; }
      .i4as-tab.active { background: var(--accent-gradient); color: #fff; }
      .i4as-tab.passed { border-color: rgba(16, 185, 129, 0.45); }

      .i4as-field { display: flex; flex-direction: column; gap: 5px; padding: 12px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .i4as-field label { font-size: 12.5px; font-weight: 750; line-height: 1.45; }
      .i4as-sel {
        width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 9px;
        border: 1px solid var(--border-strong); background: var(--bg-input);
        color: var(--text-primary); font-size: 13px;
      }
      .i4as-res { padding: 8px 10px; border-radius: 9px; font-size: 12px; line-height: 1.48; }
      .i4as-res.ok  { background: rgba(16, 185, 129, 0.12); border-left: 3px solid var(--status-ok); }
      .i4as-res.bad { background: rgba(244, 63, 94, 0.12); border-left: 3px solid var(--status-crit); }

      @media (max-width: 767px) { .i4as-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. MAIN RENDERER
     ------------------------------------------------------------------------ */
  function renderUI() {
    if (!activeContainer) return;
    injectStyles();

    const prog = getProgress();
    const curLab = LABS.find((l) => l.id === ui.activeLab) || LABS[0];

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🛠️ Part 55: ITIL 4 Application Support Interactive Scenario Labs</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="crk-badge ${prog.passed === prog.total ? 'crk-b-ok' : 'crk-b-info'}">LABS PASSED: ${prog.passed} / ${prog.total} (${prog.pct}%)</span>
              <button type="button" class="crk-btn" style="padding:5px 10px;font-size:11.5px;" id="i4asVaultBtn">📘 ITIL 4 Vault</button>
              <button type="button" class="crk-btn primary" style="padding:5px 10px;font-size:11.5px;" id="i4asMocksBtn">🏆 160-Q Mocks</button>
            </div>
          </div>
          <div class="crk-card-body">
            <div class="i4as-tabs">
              ${LABS.map((l) => {
                const done = Boolean(prog.labs[l.id]?.passed);
                return `<button type="button" class="i4as-tab ${ui.activeLab === l.id ? 'active' : ''} ${done ? 'passed' : ''}" data-i4as-lab="${l.id}">${done ? '✓ ' : ''}${esc(l.short)}</button>`;
              }).join('')}
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <div>
                <strong style="font-size:14.5px;">${esc(curLab.title)}</strong>
                <span class="crk-badge crk-b-muted" style="margin-left:6px;">${esc(curLab.domain)}</span>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="crk-btn" style="padding:5px 10px;font-size:11.5px;" id="i4asLeitnerBtn">+ 🧠 Save Cram Card</button>
                ${ui.aiBusy
                  ? `<button type="button" class="crk-btn danger" style="padding:5px 10px;font-size:11.5px;" id="i4asAiCancelBtn">⏹ Cancel Coach</button>`
                  : `<button type="button" class="crk-btn ok" style="padding:5px 10px;font-size:11.5px;" id="i4asAiBtn">✨ AI App Support Coach</button>`}
              </div>
            </div>

            ${ui.aiHint ? `
              <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--accent-primary);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                  <strong>✨ AI Application Support &amp; ITIL 4 Coach</strong>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="crk-badge crk-b-info">${esc(ui.aiMeta)}</span>
                    <button type="button" class="crk-btn" style="padding:2px 7px;font-size:11px;" id="i4asAiCloseBtn">✕</button>
                  </div>
                </div>
                <div id="i4asAiOut"></div>
              </div>
            ` : ''}
          </div>
        </section>

        <section class="crk-card">
          <div class="crk-card-body" id="i4asStage"></div>
        </section>
      </div>
    `;

    if (ui.aiHint) {
      const aiEl = activeContainer.querySelector('#i4asAiOut');
      if (aiEl) {
        if (!ui.aiBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(aiEl, ui.aiHint);
        else { aiEl.style.whiteSpace = 'pre-wrap'; aiEl.textContent = ui.aiHint; }
      }
    }

    activeContainer.querySelectorAll('[data-i4as-lab]').forEach((b) => {
      b.addEventListener('click', () => { ui.activeLab = b.dataset.i4asLab; ui.aiHint = ''; renderUI(); });
    });
    activeContainer.querySelector('#i4asVaultBtn')?.addEventListener('click', () => window.OpsModules?.open?.('cert-itil4-blueprint'));
    activeContainer.querySelector('#i4asMocksBtn')?.addEventListener('click', () => window.OpsModules?.open?.('cert-itil4-mocks'));
    activeContainer.querySelector('#i4asLeitnerBtn')?.addEventListener('click', () => queueLabCardToLeitner(curLab));
    activeContainer.querySelector('#i4asAiBtn')?.addEventListener('click', runAiAppSupportCoach);
    activeContainer.querySelector('#i4asAiCancelBtn')?.addEventListener('click', () => { try { ui.aiCtrl?.abort(); } catch {} });
    activeContainer.querySelector('#i4asAiCloseBtn')?.addEventListener('click', () => { ui.aiHint = ''; renderUI(); });

    const stage = activeContainer.querySelector('#i4asStage');
    if (ui.activeLab === 'as1') mountLab1Triage(stage);
    else if (ui.activeLab === 'as2') mountLab2Cicd(stage);
    else if (ui.activeLab === 'as3') mountLab3Principles(stage);
    else if (ui.activeLab === 'as4') mountLab4SvcTrace(stage);
    else if (ui.activeLab === 'as5') mountLab5CiSequence(stage);
    else if (ui.activeLab === 'as6') mountLab6SaasAudit(stage);
  }

  /* ------------------------------------------------------------------------
     4. LAB 1: APPLICATION SUPPORT TICKET TRIAGE CLASSIFIER
     ------------------------------------------------------------------------ */
  function mountLab1Triage(stage) {
    window.OpsCertKit?.mountSlotLab?.(stage, {
      tokens: [
        { id: 'inc',  label: 'Incident' },
        { id: 'maj',  label: 'Major Incident (Swarm)' },
        { id: 'prob', label: 'Problem' },
        { id: 'ke',   label: 'Known Error (KEDB)' },
        { id: 'req',  label: 'Service Request' },
        { id: 'emg',  label: 'Emergency Change' }
      ],
      slots: [
        { id: 't1', prompt: 'Single user gets HTTP 500 exporting one PDF invoice; restarting their browser session restores normal work.', expectedTokenId: 'inc', rationale: 'Unplanned disruption/quality reduction restored quickly via workaround = Incident.' },
        { id: 't2', prompt: 'Production checkout API fails for 100% of customers during peak sale; cross-team crisis bridge & swarming invoked.', expectedTokenId: 'maj', rationale: 'High-impact business outage requires dedicated Major Incident procedures & swarming.' },
        { id: 't3', prompt: 'Ticket trend analysis shows 18 separate timeouts all linked to an unanalyzed connection-pool leak in OrderService.', expectedTokenId: 'prob', rationale: 'Cause (or potential cause) of one or more incidents awaiting root-cause analysis = Problem.' },
        { id: 't4', prompt: 'Root cause of the OrderService leak is confirmed in v4.2, a nightly pod-restart workaround is documented, and permanent fix ships next sprint.', expectedTokenId: 'ke', rationale: 'A Problem that HAS been analyzed but NOT yet permanently resolved = Known Error.' },
        { id: 't5', prompt: 'New QA engineer submits the standard catalog form for read-only staging database access with manager sign-off.', expectedTokenId: 'req', rationale: 'Pre-defined, user-initiated normal service delivery action = Service Request.' },
        { id: 't6', prompt: 'Zero-day auth bypass CVE hits production; expedited risk assessment & emergency change authority approve an immediate hotfix.', expectedTokenId: 'emg', rationale: 'Urgent security/outage fix requiring expedited (never skipped) assessment & authorization = Emergency Change.' }
      ],
      onGraded: (res) => {
        recordLabResult('as1', res.score, res.total);
        activeCtx?.toast?.(res.passed ? '✅ Lab 1 Passed (6/6)!' : `Lab 1: ${res.score}/${res.total} — review ITIL 4 ticket distinctions.`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. LAB 2: CI/CD & PRODUCTION OPS PRACTICE MAPPER
     ------------------------------------------------------------------------ */
  function mountLab2Cicd(stage) {
    window.OpsCertKit?.mountSlotLab?.(stage, {
      tokens: [
        { id: 'dep',  label: 'Deployment Management' },
        { id: 'rel',  label: 'Release Management' },
        { id: 'chg',  label: 'Change Enablement' },
        { id: 'mon',  label: 'Monitoring & Event Mgmt' },
        { id: 'cfg',  label: 'Service Config Mgmt (CMDB)' },
        { id: 'itam', label: 'IT Asset Management (ITAM)' }
      ],
      slots: [
        { id: 'c1', prompt: 'Jenkins pipeline copies compiled v5.4 microservice containers into production Kubernetes nodes overnight (hidden behind a flag).', expectedTokenId: 'dep', rationale: 'Moving technical components into live environments = Deployment Management (Technical practice).' },
        { id: 'c2', prompt: 'Product & App Support enable the v5.4 feature flag at 09:00 Monday so enterprise customers can begin using the new dashboard.', expectedTokenId: 'rel', rationale: 'Making new/changed services and features AVAILABLE for use = Release Management.' },
        { id: 'c3', prompt: 'Engineering lead assesses blast-radius risk, coordinates the change schedule, and authorizes a database schema migration.', expectedTokenId: 'chg', rationale: 'Assessing risk, authorizing changes, and managing the change schedule = Change Enablement.' },
        { id: 'c4', prompt: 'Datadog detects JVM heap memory crossing 85% and emits a "Warning" state-change alert before any outage occurs.', expectedTokenId: 'mon', rationale: 'Observing components and recording/reporting significant state changes (events) = Monitoring & Event Management.' },
        { id: 'c5', prompt: 'App Support queries upstream/downstream dependency links to see which customer APIs depend on Redis Cluster 02.', expectedTokenId: 'cfg', rationale: 'Accurate CI data and operational service relationships = Service Configuration Management.' },
        { id: 'c6', prompt: 'Support Ops audits commercial APM seat licenses to control renewal costs, reclaim unused seats, and maintain vendor compliance.', expectedTokenId: 'itam', rationale: 'Lifecycle, cost, risk, and license compliance of financially valuable assets = ITAM.' }
      ],
      onGraded: (res) => {
        recordLabResult('as2', res.score, res.total);
        activeCtx?.toast?.(res.passed ? '✅ Lab 2 Passed (6/6)!' : `Lab 2: ${res.score}/${res.total} — nail Release vs. Deployment & CMDB vs. ITAM!`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. LAB 3: GUIDING PRINCIPLES APPLICATION SUPPORT DILEMMAS
     ------------------------------------------------------------------------ */
  function mountLab3Principles(stage) {
    window.OpsCertKit?.mountSlotLab?.(stage, {
      tokens: [
        { id: 'gp1', label: 'Focus on value' },
        { id: 'gp2', label: 'Start where you are' },
        { id: 'gp3', label: 'Progress iteratively with feedback' },
        { id: 'gp4', label: 'Collaborate & promote visibility' },
        { id: 'gp6', label: 'Keep it simple and practical' },
        { id: 'gp7', label: 'Optimize and automate' }
      ],
      slots: [
        { id: 'p1', prompt: 'App Support dashboards show 99.95% server uptime, yet enterprise users still abandon checkout because login takes 18 seconds.', expectedTokenId: 'gp1', rationale: 'Focus on value: anchor metrics to real Customer/User Experience (CX/UX), not vanity server KPIs.' },
        { id: 'p2', prompt: 'A new support manager wants to delete all existing runbooks without first shadowing live L1/L2 shift handovers.', expectedTokenId: 'gp2', rationale: 'Start where you are: observe the live current state directly and reuse what already works.' },
        { id: 'p3', prompt: 'Instead of a 12-month big-bang self-service portal rewrite, the team ships top-5 FAQ deflection in 2 weeks and tunes based on CSAT.', expectedTokenId: 'gp3', rationale: 'Progress iteratively with feedback: small MVP increments with continuous feedback loops.' },
        { id: 'p4', prompt: 'L2 Support and Dev Engineering share a live triage board so ticket queues and bug blockers are transparent to both teams.', expectedTokenId: 'gp4', rationale: 'Collaborate and promote visibility: break down silos and make work/bottlenecks visible.' },
        { id: 'p5', prompt: 'A lead deletes 5 redundant ticket fields nobody reads and designs escalation rules for the 95% common case instead of rare exceptions.', expectedTokenId: 'gp6', rationale: 'Keep it simple and practical: eliminate zero-value steps/metrics and design for the common case.' },
        { id: 'p6', prompt: 'Before writing an auto-remediation Lambda script, SRE cleans up the noisy duplicate alert rules so automation does not amplify bad alerts.', expectedTokenId: 'gp7', rationale: 'Optimize and automate: ALWAYS simplify and optimize the workflow BEFORE automating it.' }
      ],
      onGraded: (res) => {
        recordLabResult('as3', res.score, res.total);
        activeCtx?.toast?.(res.passed ? '✅ Lab 3 Passed (6/6)!' : `Lab 3: ${res.score}/${res.total} — review Guiding Principle traps.`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     7. LAB 4: TRACE AN APP SUPPORT OUTAGE & FEATURE ACROSS THE 6 SVC
     ------------------------------------------------------------------------ */
  function mountLab4SvcTrace(stage) {
    window.OpsCertKit?.mountSlotLab?.(stage, {
      tokens: [
        { id: 'plan', label: 'Plan' },
        { id: 'eng',  label: 'Engage' },
        { id: 'dt',   label: 'Design & Transition' },
        { id: 'ob',   label: 'Obtain / Build' },
        { id: 'ds',   label: 'Deliver & Support' },
        { id: 'imp',  label: 'Improve' }
      ],
      slots: [
        { id: 'v1', prompt: 'Leadership sets the quarterly reliability vision, SLO targets, and support roadmap across all four dimensions.', expectedTokenId: 'plan', rationale: 'Plan creates shared understanding of vision, current status, and improvement direction.' },
        { id: 'v2', prompt: 'Service Desk logs a customer P1 report, posts transparent status updates, and aligns customer expectations on ETAs.', expectedTokenId: 'eng', rationale: 'Engage is the sole external interface for stakeholder needs, transparency, and relationships.' },
        { id: 'v3', prompt: 'Architects and Release leads verify a new billing microservice meets quality, cost, and time-to-market specs before launch.', expectedTokenId: 'dt', rationale: 'Design & Transition ensures products/services meet quality, cost, and time-to-market expectations.' },
        { id: 'v4', prompt: 'Developers code the connection-pool hotfix and procure an extra managed read-replica database instance.', expectedTokenId: 'ob', rationale: 'Obtain/Build ensures service components are built or procured to spec when needed.' },
        { id: 'v5', prompt: 'L2 Application Support applies the documented KEDB workaround to restore checkout and fulfills daily access requests.', expectedTokenId: 'ds', rationale: 'Deliver & Support restores disrupted services and fulfills agreed service delivery day-to-day.' },
        { id: 'v6', prompt: 'Post-incident review identifies recurring alert fatigue and logs 3 prioritized tasks in the Continual Improvement Register.', expectedTokenId: 'imp', rationale: 'Improve drives continual improvement of products, services, and practices across every SVC activity.' }
      ],
      onGraded: (res) => {
        recordLabResult('as4', res.score, res.total);
        activeCtx?.toast?.(res.passed ? '✅ Lab 4 Passed (6/6)!' : `Lab 4: ${res.score}/${res.total} — review the 6 SVC activity purposes.`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     8. LAB 5: 7-STEP CONTINUAL IMPROVEMENT SEQUENCER (MTTR PROJECT)
     ------------------------------------------------------------------------ */
  function mountLab5CiSequence(stage) {
    window.OpsCertKit?.mountSlotLab?.(stage, {
      tokens: [
        { id: 'ci4', label: 'How do we get there? (Plan KEDB + Swarming rollout)' },
        { id: 'ci7', label: 'How do we keep the momentum going? (Share wins & embed)' },
        { id: 'ci2', label: 'Where are we now? (Baseline current 90-min P1 MTTR)' },
        { id: 'ci5', label: 'Take action (Roll out runbooks & automated log triage)' },
        { id: 'ci1', label: 'What is the vision? (Align to 99.95% customer reliability goal)' },
        { id: 'ci6', label: 'Did we get there? (Verify P1 MTTR dropped to 28 min)' },
        { id: 'ci3', label: 'Where do we want to be? (Set measurable 30-min MTTR target)' }
      ],
      slots: [
        { id: 's1', prompt: 'Step 1 — Strategic Alignment', expectedTokenId: 'ci1', rationale: 'Always start with business vision, mission, goals, and objectives.' },
        { id: 's2', prompt: 'Step 2 — Objective Current-State Measurement', expectedTokenId: 'ci2', rationale: 'Perform baseline assessments so progress is measurable.' },
        { id: 's3', prompt: 'Step 3 — Measurable Target State', expectedTokenId: 'ci3', rationale: 'Define concrete, measurable targets (e.g., 30-min MTTR).' },
        { id: 's4', prompt: 'Step 4 — Improvement Plan', expectedTokenId: 'ci4', rationale: 'Design the actionable iterative plan to close the gap.' },
        { id: 's5', prompt: 'Step 5 — Execution', expectedTokenId: 'ci5', rationale: 'Execute the planned improvement actions.' },
        { id: 's6', prompt: 'Step 6 — KPI Verification', expectedTokenId: 'ci6', rationale: 'Check actual metrics and KPIs against Step 3 targets.' },
        { id: 's7', prompt: 'Step 7 — Sustain & Embed', expectedTokenId: 'ci7', rationale: 'Market successes and reinforce new habits so teams do not slip back.' }
      ],
      onGraded: (res) => {
        recordLabResult('as5', res.score, res.total);
        activeCtx?.toast?.(res.passed ? '✅ Lab 5 Passed (7/7 exact CI order)!' : `Lab 5: ${res.score}/${res.total} — review exact 7-step CI order.`);
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. LAB 6: SAAS APPLICATION SUPPORT VALUE, ROLES & SLA AUDIT
     ------------------------------------------------------------------------ */
  function evaluateAudit(a) {
    return [
      { id: 'q1', label: '1. SaaS app has every feature finance asked for, but crashes every Friday payroll run. What is lacking?', ok: a.q1 === 'warranty', fix: 'Warranty ("fit for use": availability, capacity, continuity, security) is failing; Utility (features) is present.' },
      { id: 'q2', label: '2. App Support emails a monthly PDF incident summary; the VP uses it to cut repeat outages by 40%. What are they?', ok: a.q2 === 'out_outcome', fix: 'The PDF report is an Output (deliverable); cutting outages by 40% is the Outcome (business result).' },
      { id: 'q3', label: '3. CFO approves the annual SaaS support budget, Ops Director sets SLA requirements, and 400 clerks use it daily. Who is the Customer?', ok: a.q3 === 'ops_dir', fix: 'Customer defines requirements & owns outcomes (Ops Director); CFO = Sponsor; 400 clerks = Users.' },
      { id: 'q4', label: '4. Support launches a new self-service portal. Who manages staff training, communication & adoption resistance?', ok: a.q4 === 'ocm', fix: 'Organizational Change Management (OCM) handles the PEOPLE side; Change Enablement handles technical/service changes.' },
      { id: 'q5', label: '5. A legacy billing bug occurs twice a year; fixing it costs $180k while a 2-minute workaround avoids impact. Best ITIL 4 stance?', ok: a.q5 === 'perm_wa', fix: 'Under Problem Management, a workaround may become a PERMANENT way of handling a problem when a fix is not cost-effective.' },
      { id: 'q6', label: '6. Server uptime SLA is 99.98% green, yet CSAT dropped to 54% due to slow ticket handoffs. What is this called?', ok: a.q6 === 'watermelon', fix: 'Watermelon SLA Effect — green technical metrics on the outside hiding an unhappy customer (red inside).' }
    ];
  }

  function mountLab6SaasAudit(stage) {
    const a = ui.audit;
    const checks = evaluateAudit(a);
    const sc = checks.filter((c) => c.ok).length;

    const QUESTIONS = [
      {
        k: 'q1',
        prompt: '1. Your supported SaaS app has every feature finance asked for, but crashes every Friday payroll peak. What is lacking?',
        opts: [
          ['', '-- Select Answer --'],
          ['utility', 'Utility ("fit for purpose")'],
          ['warranty', 'Warranty ("fit for use" — availability/capacity)'],
          ['output', 'Output deliverable']
        ]
      },
      {
        k: 'q2',
        prompt: '2. App Support delivers a monthly incident trend deck, enabling the VP to cut repeat P1 outages by 40%. What are the deck and the 40% drop?',
        opts: [
          ['', '-- Select Answer --'],
          ['out_outcome', 'Output (deck) and Outcome (40% outage reduction)'],
          ['outcome_out', 'Outcome (deck) and Output (40% outage reduction)'],
          ['risk_cost', 'Imposed risk and Removed cost']
        ]
      },
      {
        k: 'q3',
        prompt: '3. The CFO authorizes the annual budget, the Ops Director defines SLA requirements, and 400 analysts use the app daily. Who is the Customer?',
        opts: [
          ['', '-- Select Answer --'],
          ['cfo', 'The CFO (authorizes budget)'],
          ['ops_dir', 'The Ops Director (defines requirements & owns outcomes)'],
          ['analysts', 'The 400 analysts (day-to-day users)']
        ]
      },
      {
        k: 'q4',
        prompt: '4. Your company transitions from email tickets to a new ITSM portal. Which practice focuses on user adoption, training & cultural resistance?',
        opts: [
          ['', '-- Select Answer --'],
          ['chg', 'Change Enablement (technical/service changes)'],
          ['ocm', 'Organizational Change Management (people side of change)'],
          ['dep', 'Deployment Management']
        ]
      },
      {
        k: 'q5',
        prompt: '5. A rare legacy bug occurs twice a year. Rewriting the module costs $180k, whereas a documented 2-minute workaround avoids all impact. What does ITIL 4 allow?',
        opts: [
          ['', '-- Select Answer --'],
          ['must_fix', 'Every problem MUST be permanently fixed in code regardless of ROI'],
          ['perm_wa', 'The workaround may become a permanent way of dealing with the problem'],
          ['delete_ke', 'Delete the Known Error record immediately']
        ]
      },
      {
        k: 'q6',
        prompt: '6. Monthly server uptime hits 99.98% (Green), yet customer CSAT falls to 54% because L1→L3 handoffs take 4 days. What ITIL 4 phenomenon is this?',
        opts: [
          ['', '-- Select Answer --'],
          ['swarm', 'Swarming Effect'],
          ['watermelon', 'Watermelon SLA Effect (green outside, red inside)'],
          ['pestle', 'PESTLE Compliance Drift']
        ]
      }
    ];

    stage.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:11px;">
        <div class="crk-grid-2">
          ${QUESTIONS.map((q) => `
            <div class="i4as-field">
              <label>${esc(q.prompt)}</label>
              <select class="i4as-sel" data-aud="${q.k}">
                ${q.opts.map(([val, lbl]) => `<option value="${esc(val)}" ${a[q.k] === val ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
              </select>
            </div>
          `).join('')}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <div style="display:flex;gap:8px;">
            <button type="button" class="crk-btn primary" id="i4asAudGradeBtn">✓ Grade SaaS Support Audit</button>
            <button type="button" class="crk-btn" id="i4asAudResetBtn">↻ Reset</button>
          </div>
          ${ui.auditGraded ? `<span class="crk-badge ${sc === checks.length ? 'crk-b-ok' : 'crk-b-warn'}">AUDIT SCORE: ${sc} / ${checks.length}</span>` : ''}
        </div>

        ${ui.auditGraded ? `
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${checks.map((c) => `<div class="i4as-res ${c.ok ? 'ok' : 'bad'}"><strong>${c.ok ? '✅' : '❌'} ${esc(c.label)}</strong>${c.ok ? '' : ` — ${esc(c.fix)}`}</div>`).join('')}
          </div>
        ` : ''}
      </div>
    `;

    stage.querySelectorAll('[data-aud]').forEach((sel) => sel.addEventListener('change', () => {
      ui.auditGraded = false;
      ui.audit[sel.dataset.aud] = sel.value;
    }));
    stage.querySelector('#i4asAudGradeBtn')?.addEventListener('click', () => {
      ui.auditGraded = true;
      const res = evaluateAudit(ui.audit);
      const passed = res.filter((x) => x.ok).length;
      recordLabResult('as6', passed, res.length);
      activeCtx?.toast?.(passed === res.length ? '✅ Lab 6 Passed (6/6)!' : `Lab 6: ${passed}/${res.length} — review red items below.`);
      renderUI();
    });
    stage.querySelector('#i4asAudResetBtn')?.addEventListener('click', () => {
      ui.audit = { q1: '', q2: '', q3: '', q4: '', q5: '', q6: '' };
      ui.auditGraded = false;
      mountLab6SaasAudit(stage);
    });
  }

  /* ------------------------------------------------------------------------
     10. PUBLIC API & MODULE REGISTRATION (PART 55 UNDER HUB 9)
     ------------------------------------------------------------------------ */
  window.OpsITIL4AppLabs = {
    version: '1.0-itil4-appsupport',
    totalLabs: LABS.length,
    labIds: LABS.map((l) => l.id),
    getProgress
  };

  const meta = {
    part: '55',
    id: MODULE_ID,
    file: 'cert-itil4-appsupport-labs.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🛠️',
    name: 'ITIL 4 App Support Scenario Labs',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: '6 hands-on Application Support ITIL 4 labs: Ticket Triage, CI/CD Release/Deploy, Principles, SVC Trace, 7-Step CI & SLA Audit.'
  };

  const impl = {
    mount(container, ctx) {
      activeContainer = container;
      activeCtx = ctx;
      renderUI();
    },
    unmount() {
      try { ui.aiCtrl?.abort(); } catch {}
      activeContainer = null;
      activeCtx = null;
    }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();