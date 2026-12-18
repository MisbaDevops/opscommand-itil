/* ==========================================================================
   PART 60 (v1.0): OpsCommand 360 — PeopleCert Stem-Type & Strike-Through Trainer
   Final Hub 9 Module (60/60) — Pure ITIL 4 Foundation + Application Support:
     1. 24 Calibrated Stem-Type Questions (Missing-Word [?], Negative NOT,
        Paired-Statement "1 & 3", and App Support Scenario "BEST/MOST")
     2. Authentic PeopleCert Tap-to-Strike-Out (mobile button + desktop right-click)
     3. Live 90s (60m Std) / 112s (75m ESL) Per-Question Pacing Rhythm Bar
     4. Persistent Stem-Type Accuracy & Speed Diagnostics + Leitner Box 1 Push
     5. Interactive PeopleCert Online Proctored Exam-Day Playbook & Checklist
   File: js/cert-itil4-exam-tactics.js
   Exposes: window.OpsITIL4ExamTactics
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'cert-itil4-exam-tactics';
  const LS_STATS  = 'ops360_itil4_tactics_v1';

  const STEM_TYPES = {
    missing:  { id: 'missing',  label: 'Missing-Word [?]',     badge: 'crk-b-info', tip: 'Read the full sentence with your chosen word plugged into [?]. PeopleCert pulls these directly from verbatim glossary definitions.' },
    negative: { id: 'negative', label: 'Negative "NOT"',       badge: 'crk-b-crit', tip: 'STOP & invert your brain: 3 options are TRUE, 1 is FALSE. Strike out every TRUE statement first so the lone FALSE outlier stands out.' },
    paired:   { id: 'paired',   label: 'Paired List (1 & 3)',  badge: 'crk-b-warn', tip: 'Evaluate statements 1–4 independently as T/F FIRST. Once you spot ONE definite False statement, strike out the 2 answer choices containing it immediately.' },
    scenario: { id: 'scenario', label: 'Scenario "BEST/MOST"', badge: 'crk-b-ok',   tip: 'Look for the single keyword anchoring the scenario (e.g., "before automating", "people side", "make available", "analyzed but unresolved").' }
  };

  /* ------------------------------------------------------------------------
     1. 24 UNIQUE STEM-TYPE DRILL QUESTIONS (6 PER PEOPLECERT FORMAT)
        [id, stemType, lo, stem, options[], answerIndex, tacticHint, rationale]
     ------------------------------------------------------------------------ */
  const DRILL_QUESTIONS = [
    // MISSING-WORD [?] (6)
    ['et-m1', 'missing', 'LO1 Concepts',
      'Identify the missing word: "A service offering may include goods, [?] to resources, and service actions."',
      ['ownership', 'access', 'warranty', 'escalation'], 1,
      'Ownership transfers ONLY for goods; the second offering component grants licensed/agreed use.',
      'Service offerings consist of Goods, Access to resources, and Service actions.'],
    ['et-m2', 'missing', 'LO7 CI',
      'Identify the missing words: "The purpose of the [?] practice is to align the organization’s practices and services with changing business needs."',
      ['service level management', 'continual improvement', 'change enablement', 'relationship management'], 1,
      'Anchor on "align practices and services with changing business needs".',
      'Verbatim purpose of Continual Improvement.'],
    ['et-m3', 'missing', 'LO1 Concepts',
      'Identify the missing word: "A(n) [?] is a tangible or intangible deliverable of an activity."',
      ['outcome', 'output', 'event', 'asset'], 1,
      'Deliverable of an activity ≠ stakeholder result.',
      'An Output is a tangible or intangible deliverable; an Outcome is the stakeholder result enabled by outputs.'],
    ['et-m4', 'missing', 'LO7 SLM',
      'Identify the missing words: "The purpose of [?] is to set clear business-based targets for service levels."',
      ['service level management', 'monitoring and event management', 'service desk', 'supplier management'], 0,
      'Keywords: "business-based targets for service levels".',
      'Verbatim purpose of Service Level Management (SLM).'],
    ['et-m5', 'missing', 'LO7 Problem',
      'Identify the missing word: "A(n) [?] is a solution that reduces or eliminates the impact of an incident or problem for which a full resolution is not yet available."',
      ['known error', 'workaround', 'standard change', 'service request'], 1,
      'Focus on "reduces or eliminates impact ... full resolution not yet available".',
      'Verbatim AXELOS definition of a Workaround.'],
    ['et-m6', 'missing', 'LO3 4 Dim.',
      'Identify the missing words: "The [?] dimension is concerned with how the various parts of the organization work in an integrated and coordinated way."',
      ['organizations and people', 'partners and suppliers', 'value streams and processes', 'information and technology'], 2,
      'Keywords: "integrated and coordinated way" = workflows and value streams.',
      'Value streams and processes defines activities, workflows, controls, and procedures working together.'],

    // NEGATIVE "NOT" (6)
    ['et-n1', 'negative', 'LO4 SVS',
      'Which of the following is NOT one of the five components of the ITIL Service Value System (SVS)?',
      ['Guiding principles', 'Governance', 'The four dimensions of service management', 'Continual improvement'], 2,
      'Strike out the 3 real SVS components first: Guiding principles, Governance, SVC, Practices, CI.',
      'The Four Dimensions wrap around and support the SVS; they are NOT one of the 5 internal SVS components.'],
    ['et-n2', 'negative', 'LO5 SVC',
      'Which of the following is NOT one of the six Service Value Chain (SVC) activities?',
      ['Engage', 'Obtain/build', 'Evaluate', 'Design and transition'], 2,
      'Strike out Plan, Improve, Engage, Design & transition, Obtain/build, Deliver & support.',
      'Evaluate (along with Direct and Monitor) belongs to Governance, NOT the 6 SVC activities.'],
    ['et-n3', 'negative', 'LO7 Problem',
      'Which of the following is NOT one of the three distinct phases of Problem Management?',
      ['Problem identification', 'Problem control', 'Error control', 'Incident restoration'], 3,
      'Recall the 3 exact phases: Identification → Control → Error Control.',
      'Incident restoration belongs to Incident Management, not the 3 phases of Problem Management.'],
    ['et-n4', 'negative', 'LO7 Change',
      'Which statement is NOT true about Standard Changes?',
      ['They are low-risk and well-understood.',
       'They are pre-authorized and follow a documented procedure.',
       'They require fresh CAB authorization every single time they are executed.',
       'They undergo risk assessment when the standard procedure is first defined.'], 2,
      'Strike out the 3 accurate traits of Standard Changes; the remaining contradiction is your answer.',
      'Standard Changes are pre-authorized once when established — they do NOT need fresh CAB approval each time.'],
    ['et-n5', 'negative', 'LO6 Recall',
      'Which practice is NOT categorized as a General Management Practice in the ITIL 4 Foundation syllabus?',
      ['Continual improvement', 'Information security management', 'Relationship management', 'Release management'], 3,
      'Memorize the 4 Foundation General practices: CI, InfoSec, Relationship, Supplier.',
      'Release Management is a Service Management Practice (Deployment is Technical; the other 3 are General).'],
    ['et-n6', 'negative', 'LO2 Principles',
      'Which action does NOT align with the guiding principle "Start where you are"?',
      ['Observe the current workflow directly instead of trusting reports alone.',
       'Assess which existing practices can be reused.',
       'Discard all legacy workflows immediately so improvement begins from a clean slate.',
       'Measure current performance objectively before redesigning.'], 2,
      'Strike out direct observation, reuse, and objective measurement.',
      '"Start where you are" explicitly warns against tearing everything down and starting from scratch needlessly.'],

    // PAIRED-STATEMENT "1 & 3" (6)
    ['et-p1', 'paired', 'LO7 Request',
      'Which TWO statements about Service Request Management are CORRECT?\n1. Service requests are pre-defined, user-initiated actions agreed as a normal part of delivery.\n2. Service requests represent unplanned service interruptions.\n3. Fulfillment should be standardized and automated to the greatest degree possible.\n4. Service requests must never require financial or manager approval.',
      ['1 and 2', '1 and 3', '2 and 4', '3 and 4'], 1,
      'Statement 2 describes an Incident (FALSE) → immediately strike out A and C! Then check 1 vs. 4.',
      '1 and 3 are true. Statement 2 is an Incident; Statement 4 is false because clear approval policies are an official guideline.'],
    ['et-p2', 'paired', 'LO5 SVC',
      'Which TWO statements about the Service Value Chain (SVC) are CORRECT?\n1. It is the central operating model of the Service Value System.\n2. Every value stream must execute all 6 activities in strict linear sequence.\n3. All incoming and outgoing external interactions happen via "Engage".\n4. "Improve" applies exclusively to "Deliver and support".',
      ['1 and 2', '1 and 3', '2 and 4', '3 and 4'], 1,
      'Statement 2 says "strict linear sequence" (FALSE) → strike out A and C immediately!',
      '1 and 3 are true. SVC activities combine flexibly in any needed order, and Improve applies across all 6 activities.'],
    ['et-p3', 'paired', 'LO7 Problem',
      'Which TWO statements about Problem Management are CORRECT?\n1. Every logged problem must be permanently resolved regardless of cost.\n2. A workaround can become a permanent way of dealing with a problem if a full fix is not viable.\n3. Proactive identification detects potential causes before incidents occur.\n4. A Known Error is a problem that has already been permanently resolved.',
      ['1 and 4', '2 and 3', '1 and 3', '2 and 4'], 1,
      'Statement 4 says Known Error is resolved (FALSE!) → strike out A and D right away!',
      '2 and 3 are true. Problems are prioritized by risk (not all fixed), and Known Errors are analyzed but NOT yet resolved.'],
    ['et-p4', 'paired', 'LO7 SVC Map',
      'Which TWO practices have their HIGHEST contribution in the "Engage" Service Value Chain activity?\n1. Deployment management\n2. Service desk\n3. Service level management\n4. IT asset management',
      ['1 and 2', '2 and 3', '1 and 4', '3 and 4'], 1,
      'Which two practices talk directly with users and business customers every day?',
      'Service Desk (user SPOC) and Service Level Management (customer dialogue & targets) both peak in Engage.'],
    ['et-p5', 'paired', 'LO7 Change',
      'Which TWO statements about Change Enablement are CORRECT?\n1. Emergency changes still require expedited risk assessment and authorization.\n2. Change authority should be matched to the risk and complexity of each change.\n3. Change Enablement manages organizational culture and staff adoption training.\n4. Standard changes never require risk assessment even when first created.',
      ['1 and 2', '2 and 3', '1 and 4', '3 and 4'], 0,
      'Statement 3 describes OCM, not Change Enablement (FALSE) → strike out B and D!',
      '1 and 2 are true. OCM handles the people side (3), and Standard changes ARE assessed once when designed (4).'],
    ['et-p6', 'paired', 'LO1 Concepts',
      'Which TWO statements about Utility and Warranty are CORRECT?\n1. Utility determines whether a service is "fit for purpose".\n2. Warranty covers availability, capacity, security, and continuity.\n3. Utility alone is sufficient to facilitate desired customer outcomes.\n4. Warranty defines the functional features a service provides.',
      ['1 and 2', '1 and 3', '2 and 4', '3 and 4'], 0,
      'Statement 3 says "Utility alone" (FALSE) → strike out B and D immediately!',
      '1 and 2 are true. Both Utility and Warranty are required, and features belong to Utility, not Warranty.'],

    // SCENARIO "BEST/MOST" (6)
    ['et-s1', 'scenario', 'LO2 Principles',
      'An Application Support team wants to automate password resets with a chatbot, but their current approval flow has 6 redundant manual steps. What should they do FIRST?',
      ['Deploy the chatbot immediately to reduce queue volume.',
       'Simplify and optimize the reset workflow before automating it.',
       'Replace the Service Desk with external suppliers.',
       'Require unanimous approval from all departments before changing the workflow.'], 1,
      'Trigger words: "automate" + "redundant steps" + "FIRST".',
      'Under "Optimize and automate", always simplify and optimize a workflow BEFORE automating it.'],
    ['et-s2', 'scenario', 'LO7 Incident',
      'During a high-severity checkout outage, L1, L2, and DBA queues bounce the ticket back and forth for 40 minutes while revenue drops. Which Incident Management technique BEST fixes this?',
      ['Watermelon reporting', 'Swarming', 'IT Asset Auditing', 'Standard Change pre-authorization'], 1,
      'Trigger words: "bounce back and forth" across teams during a complex outage.',
      'Swarming brings cross-functional specialists together simultaneously to diagnose complex incidents without handoff delays.'],
    ['et-s3', 'scenario', 'LO7 SLM',
      'Monthly infrastructure dashboards show 99.98% green uptime, yet customer satisfaction plunges because checkout times out intermittently. Which practice BEST resolves this disconnect?',
      ['Deployment management', 'Service level management', 'IT asset management', 'Service configuration management'], 1,
      'Trigger words: "99.98% green uptime" + "customer satisfaction plunges" = Watermelon SLA.',
      'Service Level Management aligns plain-language SLAs to end-to-end business outcomes through active customer engagement.'],
    ['et-s4', 'scenario', 'LO6 Recall',
      'A CI/CD pipeline deploys new billing binaries to production servers Monday night, and Product enables the feature flag for customers Wednesday morning. Which practice owns Wednesday’s activation?',
      ['Deployment management', 'Release management', 'Monitoring and event management', 'Problem management'], 1,
      'Monday = move to prod (Deployment). Wednesday = make available to customers (Release).',
      'Release Management makes new and changed services and features available for use.'],
    ['et-s5', 'scenario', 'LO7 Change/OCM',
      'After launching a new ITSM portal, 30 support agents ignore it and continue tracking issues in spreadsheets. Which capability BEST addresses the people and adoption side of this change?',
      ['Change enablement', 'Organizational change management (OCM)', 'Deployment management', 'Error control'], 1,
      'Trigger words: "people and adoption side" + user resistance.',
      'Change Enablement manages technical/service changes; Organizational Change Management manages the people side (training, culture, adoption).'],
    ['et-s6', 'scenario', 'LO7 CI Model',
      'An Application Support squad finishes executing a 6-week MTTR improvement plan. Which step of the Continual Improvement Model should they perform IMMEDIATELY next?',
      ['Step 2: Where are we now?', 'Step 4: How do we get there?', 'Step 6: Did we get there?', 'Step 7: How do we keep the momentum going?'], 2,
      'Executing the plan = Step 5 ("Take action"). What immediately follows Step 5?',
      'Step 6 ("Did we get there?") evaluates metrics and KPIs against targets before Step 7 embeds momentum.']
  ];

  const EXAM_CHECKLIST = [
    { id: 'ck-01', phase: 'Before Booking', text: 'Verify your PeopleCert voucher explicitly specifies "ITIL 4 Foundation" (active through Dec 31, 2027) rather than ITIL Version 5.' },
    { id: 'ck-02', phase: 'Before Booking', text: 'If English is not your native or primary working language, request the official PeopleCert +25% extra time accommodation (75 min instead of 60 min) BEFORE scheduling.' },
    { id: 'ck-03', phase: 'Readiness Gate', text: 'Clear Part 56 Readiness Gate: 3 consecutive ≥85% timed 40-Q mocks (Part 54), 6/6 App Support Labs (Part 55), and 1 pass through the official PeopleCert sample paper.' },
    { id: 'ck-04', phase: '24 Hours Prior', text: 'Install & run the PeopleCert ExamShield system test (webcam, mic, stable broadband, single monitor, cleared desk, valid government photo ID matching voucher name).' },
    { id: 'ck-05', phase: 'During Exam',    text: 'Use the Two-Pass Tactic: Pass 1 (25 min) locks in crisp Bloom L1 recall & straightforward scenarios; Flag tricky Paired-List / Negative stems for Pass 2.' },
    { id: 'ck-06', phase: 'During Exam',    text: 'Use Strike-Through on every Negative ("NOT") and Paired ("1 & 3") question — eliminate definite distractors visually before picking.' },
    { id: 'ck-07', phase: 'Final 5 Min',    text: 'Verify ZERO unanswered questions before clicking Submit — PeopleCert has zero negative marking, so an educated guess after striking 2 options is 50/50.' }
  ];

  /* ------------------------------------------------------------------------
     2. STATE, PERSISTENCE & PACING TIMER
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  let paceInterval = null;

  const ui = {
    tab: 'trainer', // 'trainer' | 'analytics' | 'playbook'
    stemFilter: 'all', // 'all' | 'missing' | 'negative' | 'paired' | 'scenario'
    eslPace: false, // false = 90s/Q (60m), true = 112s/Q (75m)
    queue: DRILL_QUESTIONS,
    qIdx: 0,
    qStartTs: Date.now(),
    elapsedSec: 0,
    struck: {},      // optIdx -> true
    picked: null,
    submitted: false,
    showHint: false,
    sessionMissed: []
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadStore() {
    const def = {
      byType: {
        missing:  { ok: 0, total: 0, totalSec: 0 },
        negative: { ok: 0, total: 0, totalSec: 0 },
        paired:   { ok: 0, total: 0, totalSec: 0 },
        scenario: { ok: 0, total: 0, totalSec: 0 }
      },
      checklist: {}
    };
    try {
      const raw = JSON.parse(localStorage.getItem(LS_STATS) || '{}') || {};
      return {
        byType: { ...def.byType, ...(raw.byType || {}) },
        checklist: { ...(raw.checklist || {}) }
      };
    } catch {
      return def;
    }
  }

  function saveStore(next) {
    try { localStorage.setItem(LS_STATS, JSON.stringify(next)); } catch {}
    return next;
  }

  function getTargetPaceSec() {
    return ui.eslPace ? 112 : 90;
  }

  function stopPaceTimer() {
    if (paceInterval) { clearInterval(paceInterval); paceInterval = null; }
  }

  function startPaceTimer() {
    stopPaceTimer();
    ui.qStartTs = Date.now();
    ui.elapsedSec = 0;
    paceInterval = setInterval(() => {
      if (!activeContainer || ui.tab !== 'trainer' || ui.submitted) return;
      ui.elapsedSec = Math.floor((Date.now() - ui.qStartTs) / 1000);
      const target = getTargetPaceSec();
      const lbl = activeContainer.querySelector('#ietPaceLbl');
      const bar = activeContainer.querySelector('#ietPaceFill');
      if (lbl) {
        lbl.textContent = `⏱️ ${ui.elapsedSec}s / ${target}s target`;
        lbl.style.color = ui.elapsedSec > target ? 'var(--status-crit)' : (ui.elapsedSec > target * 0.75 ? 'var(--status-warn)' : 'var(--status-ok)');
      }
      if (bar) {
        const pct = Math.min(100, Math.round((ui.elapsedSec / target) * 100));
        bar.style.width = `${pct}%`;
        bar.style.background = ui.elapsedSec > target ? 'var(--status-crit)' : (ui.elapsedSec > target * 0.75 ? 'var(--status-warn)' : 'var(--status-ok)');
      }
    }, 500);
  }

  function applyStemFilter(filterId) {
    ui.stemFilter = filterId;
    ui.queue = filterId === 'all' ? DRILL_QUESTIONS : DRILL_QUESTIONS.filter((q) => q[1] === filterId);
    ui.qIdx = 0;
    ui.struck = {};
    ui.picked = null;
    ui.submitted = false;
    ui.showHint = false;
    startPaceTimer();
    renderUI();
  }

  function submitCurrentQuestion() {
    if (ui.picked === null || ui.submitted) return;
    const q = ui.queue[ui.qIdx];
    if (!q) return;
    ui.submitted = true;
    const secSpent = Math.max(1, Math.min(300, Math.round((Date.now() - ui.qStartTs) / 1000)));
    const ok = ui.picked === q[5];

    const st = loadStore();
    const bucket = st.byType[q[1]] || { ok: 0, total: 0, totalSec: 0 };
    bucket.total += 1;
    bucket.totalSec += secSpent;
    if (ok) bucket.ok += 1;
    st.byType[q[1]] = bucket;
    saveStore(st);

    if (!ok && !ui.sessionMissed.some((x) => x[0] === q[0])) {
      ui.sessionMissed.push(q);
    }
    renderUI();
  }

  function nextQuestion() {
    ui.qIdx = (ui.qIdx + 1) % ui.queue.length;
    ui.struck = {};
    ui.picked = null;
    ui.submitted = false;
    ui.showHint = false;
    startPaceTimer();
    renderUI();
  }

  function pushMissedToLeitner() {
    if (!window.OpsExamEngine?.queueLeitnerCard) {
      activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.');
      return;
    }
    if (!ui.sessionMissed.length) {
      activeCtx?.toast?.('🎉 No missed questions in this session!');
      return;
    }
    ui.sessionMissed.forEach((q) => {
      window.OpsExamEngine.queueLeitnerCard({
        id: `iet-${q[0]}`,
        domain: `Tactics • ${STEM_TYPES[q[1]]?.label || q[1]}`,
        stem: q[3],
        options: q[4],
        answerIndex: q[5],
        rationale: `${q[7]} (Tactic: ${q[6]})`
      }, 'itil4');
    });
    activeCtx?.toast?.(`🧠 Sent ${ui.sessionMissed.length} missed stem${ui.sessionMissed.length === 1 ? '' : 's'} to Part 52 Leitner Box 1!`);
  }

  /* ------------------------------------------------------------------------
     3. SCOPED STYLES (iet- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('iet-v1-styles')) return;
    const style = document.createElement('style');
    style.id = 'iet-v1-styles';
    style.textContent = `
      .iet-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); }
      .iet-tab { padding: 8px 13px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 12.5px; font-weight: 750; cursor: pointer; white-space: nowrap; }
      .iet-tab.active { background: var(--accent-gradient); color: #fff; }

      .iet-pace-track { height: 6px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .iet-pace-fill { height: 100%; border-radius: 999px; background: var(--status-ok); transition: width 350ms linear; }

      .iet-opt-row { display: flex; align-items: stretch; gap: 7px; }
      .iet-opt-btn {
        flex: 1; display: flex; align-items: flex-start; gap: 10px; text-align: left;
        padding: 11px 13px; border-radius: 11px; border: 1.5px solid var(--border-subtle);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 13px;
        line-height: 1.5; cursor: pointer; touch-action: manipulation;
      }
      .iet-opt-btn:hover:not(:disabled) { border-color: var(--accent-primary); }
      .iet-opt-btn.picked  { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.14); font-weight: 750; }
      .iet-opt-btn.struck  { opacity: 0.46; text-decoration: line-through; background: var(--bg-surface); }
      .iet-opt-btn.correct { border-color: var(--status-ok); background: rgba(16, 185, 129, 0.16); color: var(--status-ok); font-weight: 750; text-decoration: none; opacity: 1; }
      .iet-opt-btn.wrong   { border-color: var(--status-crit); background: rgba(244, 63, 94, 0.14); color: var(--status-crit); text-decoration: none; opacity: 1; }

      .iet-strike-btn {
        min-width: 72px; padding: 0 10px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-surface); color: var(--text-secondary); font-size: 11.5px; font-weight: 750;
        cursor: pointer; touch-action: manipulation; white-space: nowrap;
      }
      .iet-strike-btn.on { background: rgba(244, 63, 94, 0.16); border-color: rgba(244, 63, 94, 0.5); color: var(--status-crit); }

      .iet-warn-banner {
        padding: 9px 12px; border-radius: 10px; background: rgba(244, 63, 94, 0.10);
        border-left: 4px solid var(--status-crit); font-size: 12px; font-weight: 700;
      }
      .iet-chk-row {
        display: flex; align-items: flex-start; gap: 10px; padding: 10px 12px; border-radius: 10px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle); cursor: pointer; font-size: 13px; line-height: 1.5;
      }
      .iet-chk-row.done { opacity: 0.68; border-color: rgba(16, 185, 129, 0.45); }

      @media (max-width: 767px) { .iet-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; } }
      @media (max-width: 639px) { .iet-opt-btn, .iet-strike-btn { min-height: 48px; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     4. MAIN RENDERER
     ------------------------------------------------------------------------ */
  function renderUI() {
    if (!activeContainer) return;
    injectStyles();
    const store = loadStore();
    const totalAttempts = Object.values(store.byType).reduce((s, b) => s + (b.total || 0), 0);
    const totalOk = Object.values(store.byType).reduce((s, b) => s + (b.ok || 0), 0);
    const overallAcc = totalAttempts ? Math.round((totalOk / totalAttempts) * 100) : 0;
    const chkDone = EXAM_CHECKLIST.filter((c) => Boolean(store.checklist[c.id])).length;

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🎯 Part 60: PeopleCert Stem-Type &amp; Strike-Through Trainer</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-info">4 STEM FORMATS • 24 DRILLS</span>
              <span class="crk-badge ${overallAcc >= 85 ? 'crk-b-ok' : 'crk-b-warn'}">ACCURACY: ${totalAttempts ? `${overallAcc}% (${totalOk}/${totalAttempts})` : 'READY'}</span>
              <span class="crk-badge crk-b-ok">CHECKLIST: ${chkDone}/${EXAM_CHECKLIST.length}</span>
            </div>
          </div>
          <div class="crk-card-body" style="padding:10px 14px;">
            <div class="iet-tabs">
              <button type="button" class="iet-tab ${ui.tab === 'trainer'   ? 'active' : ''}" data-iet-tab="trainer">✕ Strike-Through Trainer (24)</button>
              <button type="button" class="iet-tab ${ui.tab === 'analytics' ? 'active' : ''}" data-iet-tab="analytics">📊 Stem Accuracy &amp; Pacing</button>
              <button type="button" class="iet-tab ${ui.tab === 'playbook'  ? 'active' : ''}" data-iet-tab="playbook">✅ Proctored Exam-Day Playbook (${chkDone}/${EXAM_CHECKLIST.length})</button>
            </div>
          </div>
        </section>

        ${ui.tab === 'trainer'   ? renderTrainerTab() : ''}
        ${ui.tab === 'analytics' ? renderAnalyticsTab(store) : ''}
        ${ui.tab === 'playbook'  ? renderPlaybookTab(store) : ''}
      </div>
    `;

    wireEvents();
  }

  function renderTrainerTab() {
    const q = ui.queue[ui.qIdx] || DRILL_QUESTIONS[0];
    const stMeta = STEM_TYPES[q[1]] || STEM_TYPES.scenario;
    const target = getTargetPaceSec();
    const ok = ui.submitted && ui.picked === q[5];

    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            ${[
              { id: 'all', label: 'All (24)' },
              { id: 'missing', label: 'Missing [?]' },
              { id: 'negative', label: 'Negative NOT' },
              { id: 'paired', label: 'Paired 1 & 3' },
              { id: 'scenario', label: 'Scenario BEST' }
            ].map((f) => `<button type="button" class="crk-btn ${ui.stemFilter === f.id ? 'primary' : ''}" style="padding:4px 9px;font-size:11.5px;" data-iet-flt="${f.id}">${f.label}</button>`).join('')}
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="crk-btn ${!ui.eslPace ? 'primary' : ''}" style="padding:3px 8px;font-size:11px;" data-iet-pace="60">90s (60m)</button>
            <button type="button" class="crk-btn ${ui.eslPace ? 'primary' : ''}" style="padding:3px 8px;font-size:11px;" data-iet-pace="75">112s (75m ESL)</button>
          </div>
        </div>

        <div class="crk-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <strong>Drill ${ui.qIdx + 1} / ${ui.queue.length}</strong>
              <span class="crk-badge ${stMeta.badge}">${esc(stMeta.label)}</span>
              <span class="crk-badge crk-b-muted">${esc(q[2])}</span>
            </div>
            <span id="ietPaceLbl" style="font-family:var(--font-mono);font-size:12px;font-weight:800;">⏱️ ${ui.elapsedSec}s / ${target}s target</span>
          </div>

          <div class="iet-pace-track"><div class="iet-pace-fill" id="ietPaceFill" style="width:${Math.min(100, Math.round((ui.elapsedSec / target) * 100))}%;"></div></div>

          ${q[1] === 'negative' ? `<div class="iet-warn-banner">⚠️ NEGATIVE "NOT" STEM DETECTED — Tap "✕ Strike" on the 3 TRUE options first!</div>` : ''}
          ${q[1] === 'paired' ? `<div style="padding:8px 11px;border-radius:9px;background:rgba(245,158,11,0.11);border-left:4px solid var(--status-warn);font-size:12px;">💡 <strong>Paired-List Tactic:</strong> Spot ONE definite FALSE statement first, then strike out both choices containing it.</div>` : ''}

          <div style="font-size:14.5px;font-weight:750;line-height:1.58;white-space:pre-line;">${esc(q[3])}</div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${q[4].map((opt, oi) => {
              const isStruck = Boolean(ui.struck[oi]);
              const isPicked = ui.picked === oi;
              const isRight = oi === q[5];
              let cls = 'iet-opt-btn';
              if (ui.submitted) {
                if (isRight) cls += ' correct';
                else if (isPicked) cls += ' wrong';
              } else {
                if (isPicked) cls += ' picked';
                if (isStruck) cls += ' struck';
              }
              return `
                <div class="iet-opt-row">
                  <button type="button" class="${cls}" data-iet-pick="${oi}" ${ui.submitted ? 'disabled' : ''} title="Click to select (or right-click to strike out)">
                    <span style="font-family:var(--font-mono);font-weight:900;">${String.fromCharCode(65 + oi)}.</span>
                    <span>${esc(opt)}</span>
                  </button>
                  <button type="button" class="iet-strike-btn ${isStruck ? 'on' : ''}" data-iet-strike="${oi}" ${ui.submitted ? 'disabled' : ''}>
                    ${isStruck ? '↺ Undo' : '✕ Strike'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          ${ui.showHint && !ui.submitted ? `
            <div style="padding:9px 12px;border-radius:9px;background:rgba(14,165,233,0.10);border:1px solid rgba(14,165,233,0.35);font-size:12.5px;">
              <strong>🧭 Tactic Hint:</strong> ${esc(q[6])}
            </div>
          ` : ''}

          ${ui.submitted ? `
            <div style="padding:12px 14px;border-radius:11px;background:${ok ? 'rgba(16,185,129,0.13)' : 'rgba(244,63,94,0.12)'};border-left:4px solid ${ok ? 'var(--status-ok)' : 'var(--status-crit)'};font-size:12.5px;line-height:1.55;">
              <div><strong>${ok ? '✅ Correct!' : '❌ Missed!'}</strong> ${esc(q[7])}</div>
              <div style="margin-top:4px;color:var(--text-secondary);"><strong>Elimination Tactic:</strong> ${esc(q[6])}</div>
            </div>
          ` : ''}

          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              ${!ui.submitted
                ? `<button type="button" class="crk-btn primary" id="ietSubmitBtn" ${ui.picked === null ? 'disabled' : ''}>✓ Lock In Answer</button>
                   <button type="button" class="crk-btn" id="ietHintBtn">💡 Tactic Hint</button>`
                : `<button type="button" class="crk-btn primary" id="ietNextBtn">Next Drill →</button>`}
            </div>
            ${ui.sessionMissed.length ? `<button type="button" class="crk-btn ok" id="ietPushMissedBtn">+ 🧠 Send ${ui.sessionMissed.length} Missed to Leitner</button>` : `<span style="font-size:11.5px;color:var(--text-muted);">Desktop tip: Right-click any option to strike it out.</span>`}
          </div>
        </div>
      </section>
    `;
  }

  function renderAnalyticsTab(store) {
    const target = getTargetPaceSec();
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>📊 Accuracy &amp; Pacing Breakdown by PeopleCert Stem Format</span>
          <button type="button" class="crk-btn danger" style="padding:4px 9px;font-size:11px;" id="ietResetStatsBtn">↻ Reset Stats</button>
        </div>
        <div class="crk-card-body">
          <div class="crk-grid-2">
            ${Object.values(STEM_TYPES).map((meta) => {
              const b = store.byType[meta.id] || { ok: 0, total: 0, totalSec: 0 };
              const acc = b.total ? Math.round((b.ok / b.total) * 100) : null;
              const avgSec = b.total ? Math.round(b.totalSec / b.total) : null;
              return `
                <div style="padding:13px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong style="font-size:14px;">${esc(meta.label)}</strong>
                    <span class="crk-badge ${acc === null ? 'crk-b-muted' : (acc >= 85 ? 'crk-b-ok' : (acc >= 65 ? 'crk-b-warn' : 'crk-b-crit'))}">
                      ${acc === null ? 'UNTESTED' : `${acc}% (${b.ok}/${b.total})`}
                    </span>
                  </div>
                  <div style="font-size:12px;color:var(--text-secondary);">
                    Average Pace: <strong>${avgSec === null ? '—' : `${avgSec}s / Q`}</strong>
                    ${avgSec !== null ? `<span class="crk-badge ${avgSec <= target ? 'crk-b-ok' : 'crk-b-warn'}" style="margin-left:6px;">${avgSec <= target ? 'ON PACE' : 'SLOW'}</span>` : ''}
                  </div>
                  <div style="font-size:12px;line-height:1.5;color:var(--text-muted);">${esc(meta.tip)}</div>
                  <div><button type="button" class="crk-btn" style="padding:5px 10px;font-size:11.5px;" data-iet-drilltype="${meta.id}">Drill ${esc(meta.label)} Only →</button></div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderPlaybookTab(store) {
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>✅ PeopleCert ITIL 4 Foundation Online Proctored Exam-Day Playbook</span>
          <span class="crk-badge crk-b-ok">40 MCQs • 65% PASS (26/40) • ZERO NEGATIVE MARKING</span>
        </div>
        <div class="crk-card-body">
          <div class="crk-grid-3">
            <div style="padding:11px;border-radius:10px;background:var(--bg-elevated);font-size:12px;line-height:1.5;">
              <strong>⏱️ Two-Pass Time Budget (60m)</strong><br/>
              Pass 1 (0–25m): Answer all clear Qs fast; Flag hard <code>NOT</code> / <code>1 &amp; 3</code> stems.<br/>
              Pass 2 (25–52m): Strike-through flagged Qs calmly.<br/>
              Pass 3 (52–60m): Confirm zero blanks.
            </div>
            <div style="padding:11px;border-radius:10px;background:var(--bg-elevated);font-size:12px;line-height:1.5;">
              <strong>🎯 Weighting Cheat Reminder</strong><br/>
              <strong>LO7 (17 marks / 42.5%)</strong> + <strong>LO6 (7 marks / 17.5%)</strong> = <strong>60% of the entire exam</strong>. Master the 7 core practices &amp; 15 purposes cold.
            </div>
            <div style="padding:11px;border-radius:10px;background:var(--bg-elevated);font-size:12px;line-height:1.5;">
              <strong>🧠 4-Word Elimination Rule</strong><br/>
              Watch for absolute trap words in AXELOS distractors: <em>"only"</em>, <em>"never"</em>, <em>"unanimous"</em>, <em>"always CAB"</em>, or <em>"skips assessment"</em> — usually FALSE!
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${EXAM_CHECKLIST.map((item) => {
              const checked = Boolean(store.checklist[item.id]);
              return `
                <label class="iet-chk-row ${checked ? 'done' : ''}">
                  <input type="checkbox" data-iet-chk="${item.id}" ${checked ? 'checked' : ''} style="width:18px;height:18px;margin-top:2px;accent-color:var(--status-ok);" />
                  <span><span class="crk-badge crk-b-info" style="margin-right:6px;">${esc(item.phase)}</span>${esc(item.text)}</span>
                </label>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function wireEvents() {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-iet-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.tab = b.dataset.ietTab;
        if (ui.tab === 'trainer' && !ui.submitted) startPaceTimer();
        else stopPaceTimer();
        renderUI();
      });
    });

    activeContainer.querySelectorAll('[data-iet-flt]').forEach((b) => b.addEventListener('click', () => applyStemFilter(b.dataset.ietFlt)));
    activeContainer.querySelectorAll('[data-iet-pace]').forEach((b) => b.addEventListener('click', () => { ui.eslPace = b.dataset.ietPace === '75'; renderUI(); }));

    activeContainer.querySelectorAll('[data-iet-pick]').forEach((b) => {
      const oi = Number(b.dataset.ietPick);
      b.addEventListener('click', () => {
        if (ui.submitted) return;
        delete ui.struck[oi];
        ui.picked = oi;
        renderUI();
      });
      b.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (ui.submitted) return;
        ui.struck[oi] = !ui.struck[oi];
        if (ui.struck[oi] && ui.picked === oi) ui.picked = null;
        renderUI();
      });
    });

    activeContainer.querySelectorAll('[data-iet-strike]').forEach((b) => {
      b.addEventListener('click', () => {
        if (ui.submitted) return;
        const oi = Number(b.dataset.ietStrike);
        ui.struck[oi] = !ui.struck[oi];
        if (ui.struck[oi] && ui.picked === oi) ui.picked = null;
        renderUI();
      });
    });

    q('ietSubmitBtn')?.addEventListener('click', submitCurrentQuestion);
    q('ietNextBtn')?.addEventListener('click', nextQuestion);
    q('ietHintBtn')?.addEventListener('click', () => { ui.showHint = !ui.showHint; renderUI(); });
    q('ietPushMissedBtn')?.addEventListener('click', pushMissedToLeitner);

    activeContainer.querySelectorAll('[data-iet-drilltype]').forEach((b) => {
      b.addEventListener('click', () => { ui.tab = 'trainer'; applyStemFilter(b.dataset.ietDrilltype); });
    });
    q('ietResetStatsBtn')?.addEventListener('click', () => {
      const cur = loadStore();
      cur.byType = {
        missing:  { ok: 0, total: 0, totalSec: 0 },
        negative: { ok: 0, total: 0, totalSec: 0 },
        paired:   { ok: 0, total: 0, totalSec: 0 },
        scenario: { ok: 0, total: 0, totalSec: 0 }
      };
      saveStore(cur);
      renderUI();
    });

    activeContainer.querySelectorAll('[data-iet-chk]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const cur = loadStore();
        if (chk.checked) cur.checklist[chk.dataset.ietChk] = true;
        else delete cur.checklist[chk.dataset.ietChk];
        saveStore(cur);
        renderUI();
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. AUTO-SYNC HUB 9 SUITE LIST (PARTS 57–60) & MODULE REGISTRATION
     ------------------------------------------------------------------------ */
  function syncRoadmapList() {
    const list = window.OpsCertKit?.ROADMAP_PARTS;
    if (!Array.isArray(list)) return;
    const extras = [
      { part: '57', id: 'cert-itil4-pocket-cram',      name: 'Mobile Audio Cram & Trap Blitzer' },
      { part: '58', id: 'cert-itil4-capstone-sim',     name: 'P1 Outage Branching Capstone' },
      { part: '59', id: 'cert-itil4-interview-studio', name: 'App Support Interview & Comms Lab' },
      { part: '60', id: 'cert-itil4-exam-tactics',     name: 'PeopleCert Stem & Strike-Through Lab' }
    ];
    extras.forEach((ex) => {
      if (!list.some((x) => x.id === ex.id)) list.push(ex);
    });
  }
  syncRoadmapList();

  window.OpsITIL4ExamTactics = {
    version: '1.0-itil4-exam-tactics',
    counts: { totalDrills: DRILL_QUESTIONS.length, checklistItems: EXAM_CHECKLIST.length },
    getStats: loadStore
  };

  const meta = {
    part: '60',
    id: MODULE_ID,
    file: 'cert-itil4-exam-tactics.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🎯',
    name: 'PeopleCert Stem & Strike-Through Lab',
    ai: false,
    roles: ['specialist', 'lead', 'exec'],
    desc: '24 Missing-Word, Negative NOT, Paired-List & Scenario drills with Tap-to-Strike-Out, 90s/112s pacing & exam-day playbook.'
  };

  const impl = {
    mount(container, ctx) { activeContainer = container; activeCtx = ctx; startPaceTimer(); renderUI(); },
    unmount() { stopPaceTimer(); activeContainer = null; activeCtx = null; }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();