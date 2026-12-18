/* ==========================================================================
   PART 57 (v1.0): OpsCommand 360 — ITIL 4 Mobile Audio Cram & Trap Blitzer
   Pure ITIL 4 Foundation + Application Support Mobile Companion:
     1. Hands-Free Audio Cram Deck (44 Cards via Web Speech API):
        - Speaks Prompt -> 2s Active-Recall Pause -> Speaks Answer -> Auto-Loop
        - Covers 15 Practices, 11 Verbatim Terms, 7 Principles & 10 Traps
     2. 60-Second AXELOS True/False Trap Blitzer (30 High-Frequency Traps):
        - Thumb-sized TRUE/FALSE buttons, streak counter, best-score tracking
        - 1-Click "+ 🧠 Send Missed to Part 52 Leitner Box 1"
     3. Night-Before 1-Page Cram Sheet (Print/Save PDF + Offline .md Export)
   File: js/cert-itil4-pocket-cram.js
   Exposes: window.OpsITIL4PocketCram
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'cert-itil4-pocket-cram';
  const LS_STATS  = 'ops360_itil4_pocket_v1';

  /* ------------------------------------------------------------------------
     1. 44 HANDS-FREE AUDIO CRAM CARDS (4 FOCUSED DECKS)
     ------------------------------------------------------------------------ */
  const AUDIO_CARDS = [
    // Deck: terms (11)
    { id: 'ac-t01', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define IT Asset.', a: 'Any financially valuable component that can contribute to the delivery of an IT product or service.' },
    { id: 'ac-t02', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define Event.', a: 'Any change of state that has significance for the management of a service or other configuration item.' },
    { id: 'ac-t03', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define Configuration Item, or CI.', a: 'Any component that needs to be managed in order to deliver an IT service.' },
    { id: 'ac-t04', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define Change.', a: 'The addition, modification, or removal of anything that could have a direct or indirect effect on services.' },
    { id: 'ac-t05', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define Incident.', a: 'An unplanned interruption to a service or reduction in the quality of a service.' },
    { id: 'ac-t06', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define Problem.', a: 'A cause, or potential cause, of one or more incidents.' },
    { id: 'ac-t07', deck: 'terms', tag: 'LO6 Verbatim', q: 'Define Known Error.', a: 'A problem that has been analyzed but has not been resolved.' },
    { id: 'ac-t08', deck: 'terms', tag: 'LO1 Concept',  q: 'Utility versus Warranty.', a: 'Utility is fit for purpose: what the service does. Warranty is fit for use: availability, capacity, security, and continuity. Both are required.' },
    { id: 'ac-t09', deck: 'terms', tag: 'LO1 Concept',  q: 'Output versus Outcome.', a: 'Output is a tangible or intangible deliverable of an activity. Outcome is a result for a stakeholder enabled by one or more outputs.' },
    { id: 'ac-t10', deck: 'terms', tag: 'LO1 Concept',  q: 'Customer, User, and Sponsor roles.', a: 'Customer defines requirements and owns outcomes. User uses the service day to day. Sponsor authorizes the budget.' },
    { id: 'ac-t11', deck: 'terms', tag: 'LO1 Concept',  q: 'Define Service.', a: 'A means of enabling value co-creation by facilitating outcomes customers want to achieve, without managing specific costs and risks.' },

    // Deck: practices (15 — All 7 Core + 8 Recall)
    { id: 'ac-p01', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Continual Improvement.', a: 'Align practices and services with changing business needs through ongoing improvement of products, services, and practices.' },
    { id: 'ac-p02', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Change Enablement.', a: 'Maximize successful service and product changes by ensuring risks are properly assessed, authorizing changes, and managing the change schedule.' },
    { id: 'ac-p03', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Incident Management.', a: 'Minimize the negative impact of incidents by restoring normal service operation as quickly as possible.' },
    { id: 'ac-p04', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Problem Management.', a: 'Reduce the likelihood and impact of incidents by identifying actual and potential causes, and managing workarounds and known errors.' },
    { id: 'ac-p05', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Service Request Management.', a: 'Support agreed service quality by handling all pre-defined, user-initiated service requests in an effective and user-friendly manner.' },
    { id: 'ac-p06', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Service Desk.', a: 'Capture demand for incident resolution and service requests, serving as the entry point and single point of contact for all users.' },
    { id: 'ac-p07', deck: 'practices', tag: 'LO7 Core',   q: 'Purpose of Service Level Management.', a: 'Set clear business-based targets for service levels and ensure delivery is properly assessed, monitored, and managed against those targets.' },
    { id: 'ac-p08', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Information Security Management.', a: 'Protect the information needed by the organization to conduct its business: confidentiality, integrity, availability, authentication, and non-repudiation.' },
    { id: 'ac-p09', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Relationship Management.', a: 'Establish and nurture links between the organization and its stakeholders at strategic and tactical levels.' },
    { id: 'ac-p10', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Supplier Management.', a: 'Ensure suppliers and their performances are managed appropriately to support seamless provision of quality products and services.' },
    { id: 'ac-p11', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of IT Asset Management, or ITAM.', a: 'Plan and manage the full lifecycle of all IT assets to maximize value, control costs, manage risks, and meet regulatory compliance.' },
    { id: 'ac-p12', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Monitoring and Event Management.', a: 'Systematically observe services and components, and record and report selected changes of state identified as events.' },
    { id: 'ac-p13', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Release Management.', a: 'Make new and changed services and features available for use.' },
    { id: 'ac-p14', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Service Configuration Management.', a: 'Ensure accurate and reliable information about the configuration of services and the CIs supporting them is available when and where needed.' },
    { id: 'ac-p15', deck: 'practices', tag: 'LO6 Recall', q: 'Purpose of Deployment Management.', a: 'Move new or changed hardware, software, documentation, processes, or any other component to live environments.' },

    // Deck: principles (8)
    { id: 'ac-g01', deck: 'principles', tag: 'LO2 Principle 1', q: 'Focus on value.', a: 'Map everything directly or indirectly to stakeholder value, starting by knowing who the service consumer is and their CX and UX.' },
    { id: 'ac-g02', deck: 'principles', tag: 'LO2 Principle 2', q: 'Start where you are.', a: 'Observe the current state directly rather than relying solely on reports, and reuse what already works before rebuilding.' },
    { id: 'ac-g03', deck: 'principles', tag: 'LO2 Principle 3', q: 'Progress iteratively with feedback.', a: 'Break work into small timeboxed iterations like an MVP and collect feedback before, during, and after every step.' },
    { id: 'ac-g04', deck: 'principles', tag: 'LO2 Principle 4', q: 'Collaborate and promote visibility.', a: 'Break silos and make queues and priorities visible to the right stakeholders. Collaboration does NOT mean waiting for unanimous consensus.' },
    { id: 'ac-g05', deck: 'principles', tag: 'LO2 Principle 5', q: 'Think and work holistically.', a: 'No service, team, or supplier stands alone. Consider all four dimensions and end-to-end value streams together.' },
    { id: 'ac-g06', deck: 'principles', tag: 'LO2 Principle 6', q: 'Keep it simple and practical.', a: 'Use the minimum steps needed, eliminate zero-value metrics or controls, and design for the common case rather than rare exceptions.' },
    { id: 'ac-g07', deck: 'principles', tag: 'LO2 Principle 7', q: 'Optimize and automate.', a: 'Always simplify and optimize a process BEFORE automating it. Use human intervention only where it genuinely adds value.' },
    { id: 'ac-g08', deck: 'principles', tag: 'LO7 7-Step CI',   q: 'Recite the 7 steps of the Continual Improvement Model in order.', a: '1. What is the vision? 2. Where are we now? 3. Where do we want to be? 4. How do we get there? 5. Take action. 6. Did we get there? 7. How do we keep the momentum going?' },

    // Deck: traps (10)
    { id: 'ac-x01', deck: 'traps', tag: 'Trap 1',  q: 'Deployment versus Release trap.', a: 'Deployment moves technical components to live environments. Release makes features available to users, such as enabling a feature flag.' },
    { id: 'ac-x02', deck: 'traps', tag: 'Trap 2',  q: 'Emergency Change trap.', a: 'Emergency changes are EXPEDITED, never unassessed or unauthorized. Documentation may be updated retrospectively, but assessment is never skipped.' },
    { id: 'ac-x03', deck: 'traps', tag: 'Trap 3',  q: 'Standard Change trap.', a: 'Standard changes are pre-authorized and low-risk, assessed ONCE when the documented procedure is created, not before every execution.' },
    { id: 'ac-x04', deck: 'traps', tag: 'Trap 4',  q: 'Change Enablement versus Organizational Change Management.', a: 'Change Enablement manages technical and service changes. Organizational Change Management manages the people side: culture, training, and adoption.' },
    { id: 'ac-x05', deck: 'traps', tag: 'Trap 5',  q: 'Problem Control versus Error Control.', a: 'Problem Control prioritizes problems by risk, analyzes causes, and documents workarounds. Error Control manages Known Errors and assesses permanent fixes.' },
    { id: 'ac-x06', deck: 'traps', tag: 'Trap 6',  q: 'Can a workaround become permanent?', a: 'Yes. If fixing the root cause is not viable or cost-effective, a workaround may become a permanent way of dealing with a problem.' },
    { id: 'ac-x07', deck: 'traps', tag: 'Trap 7',  q: 'Watermelon SLA Effect.', a: 'Green technical uptime metrics on the outside masking an unhappy customer who is red on the inside. Prevent it with business-outcome SLAs and active listening.' },
    { id: 'ac-x08', deck: 'traps', tag: 'Trap 8',  q: 'Governance versus the 4 Dimensions.', a: 'Governance (Evaluate, Direct, Monitor) is one of the 5 SVS components, NOT one of the 4 Dimensions.' },
    { id: 'ac-x09', deck: 'traps', tag: 'Trap 9',  q: 'Major and Information Security Incidents.', a: 'Incident Management requires separate, dedicated procedures for Major Incidents and for Information Security Incidents.' },
    { id: 'ac-x10', deck: 'traps', tag: 'Trap 10', q: 'ITAM versus Service Configuration Management.', a: 'ITAM tracks financially valuable IT assets for cost, licensing, and compliance. Service Configuration Management tracks CIs and operational dependencies.' }
  ];

  /* ------------------------------------------------------------------------
     2. 30 SHARP TRUE/FALSE AXELOS TRAP BLITZER STATEMENTS
        [id, domain, statement, isTrue, rationale]
     ------------------------------------------------------------------------ */
  const TRAP_STATEMENTS = [
    ['tf-01', 'LO6 Recall',   'Deployment Management makes new features available for customers to use.', false, 'FALSE — Release Management makes features available for use; Deployment only moves components to live.'],
    ['tf-02', 'LO7 Change',   'Emergency Changes may skip risk assessment and authorization during a P0 outage.', false, 'FALSE — Emergency Changes are EXPEDITED, never unassessed or unauthorized.'],
    ['tf-03', 'LO7 Problem',  'A Known Error is a problem that has been analyzed but has NOT yet been resolved.', true,  'TRUE — Verbatim AXELOS definition of a Known Error.'],
    ['tf-04', 'LO7 Problem',  'A documented workaround can become a permanent way of dealing with a problem if a full fix is not cost-effective.', true,  'TRUE — ITIL 4 explicitly permits permanent workarounds when full fixes lack ROI.'],
    ['tf-05', 'LO1 Concepts', 'Value is delivered unilaterally by the service provider once the customer pays the invoice.', false, 'FALSE — Value is ALWAYS co-created through active collaboration between provider and consumer.'],
    ['tf-06', 'LO1 Concepts', 'Warranty assures that a service is "fit for use" (availability, capacity, security, continuity).', true,  'TRUE — Utility = fit for purpose (what it does); Warranty = fit for use (how it performs).'],
    ['tf-07', 'LO1 Concepts', 'A service completely eliminates ALL costs and ALL risks for the service consumer.', false, 'FALSE — A service removes some costs/risks while imposing new ones (fees, vendor dependency).'],
    ['tf-08', 'LO1 Concepts', 'One person can simultaneously hold the Customer, User, and Sponsor roles.', true,  'TRUE — For example, a solo consultant purchasing and using a cloud subscription.'],
    ['tf-09', 'LO2 Princ.',   'Under "Optimize and automate", you should simplify and optimize a process BEFORE automating it.', true,  'TRUE — Automating an inefficient process only produces waste faster.'],
    ['tf-10', 'LO2 Princ.',   '"Collaborate and promote visibility" requires unanimous consensus from every stakeholder before acting.', false, 'FALSE — AXELOS explicitly warns that collaboration does NOT mean waiting for unanimous consensus.'],
    ['tf-11', 'LO2 Princ.',   '"Start where you are" recommends relying purely on executive summary reports rather than direct observation.', false, 'FALSE — Direct observation is required because reports can hide real-world behavior.'],
    ['tf-12', 'LO2 Princ.',   '"Keep it simple and practical" advises designing processes for the common case rather than every rare exception.', true,  'TRUE — Avoid over-engineering rules for edge cases.'],
    ['tf-13', 'LO3 4 Dim.',   'Governance is one of the Four Dimensions of Service Management.', false, 'FALSE — Governance is one of the 5 SVS components. The 4th Dimension is Partners and Suppliers.'],
    ['tf-14', 'LO3 4 Dim.',   'Information and Technology applies to both internal ITSM tools AND the services delivered to consumers.', true,  'TRUE — It covers both service management tools and delivered products/services.'],
    ['tf-15', 'LO4 SVS',      'The inputs to the Service Value System (SVS) are Opportunity and Demand, and its output is Value.', true,  'TRUE — Opportunity & Demand → SVS → Value.'],
    ['tf-16', 'LO5 SVC',      'Every value stream must execute all 6 Service Value Chain activities in strict linear order.', false, 'FALSE — SVC is a flexible operating model; activities combine in any order needed.'],
    ['tf-17', 'LO5 SVC',      'All incoming and outgoing interactions with external stakeholders take place through the "Engage" SVC activity.', true,  'TRUE — Engage is the sole external stakeholder interface in the SVC.'],
    ['tf-18', 'LO6 Recall',   'Deployment Management is categorized as a Technical Management Practice in ITIL 4.', true,  'TRUE — Deployment is Technical; Release is a Service Management Practice.'],
    ['tf-19', 'LO6 Recall',   'IT Asset Management (ITAM) and Service Configuration Management track identical data for identical purposes.', false, 'FALSE — ITAM = financially valuable assets (cost/license); Service Config = CIs & operational dependencies.'],
    ['tf-20', 'LO6 Recall',   'An Event is any change of state that has significance for the management of a service or other CI.', true,  'TRUE — Verbatim definition of an Event (Informational, Warning, or Exception).'],
    ['tf-21', 'LO7 Change',   'Change Enablement is responsible for managing the people side of change, including staff training and culture.', false, 'FALSE — Organizational Change Management (OCM) handles the people side; Change Enablement handles technical/service changes.'],
    ['tf-22', 'LO7 Change',   'Standard Changes require fresh CAB authorization every single time they are executed.', false, 'FALSE — Standard Changes are pre-authorized once when their documented procedure is approved.'],
    ['tf-23', 'LO7 Incident', 'Incident Management must maintain separate procedures for Major Incidents and Information Security Incidents.', true,  'TRUE — Both require dedicated, distinct handling procedures.'],
    ['tf-24', 'LO7 Incident', 'Simple incidents can be resolved by users through self-help, and still count as Incident Management.', true,  'TRUE — Self-help resolves simple incidents while logging them for trend analysis.'],
    ['tf-25', 'LO7 Incident', 'Incident Management is responsible for permanently eliminating the root cause of recurring outages.', false, 'FALSE — Incident restores service ASAP; Problem Management investigates root causes.'],
    ['tf-26', 'LO7 Problem',  'Problem Management must permanently resolve every single problem logged, regardless of cost or risk.', false, 'FALSE — Problems are prioritized by risk; not every problem is worth fixing.'],
    ['tf-27', 'LO7 Request',  'User compliments, feedback, and requests for information fall under Service Request Management.', true,  'TRUE — Service requests cover standard actions, access, info, and feedback/compliments.'],
    ['tf-28', 'LO7 Desk',     'As automation handles routine tickets, empathy and communication become MORE important for Service Desk staff.', true,  'TRUE — Modern Service Desk prioritizes empathy, analysis, and communication over raw tech depth alone.'],
    ['tf-29', 'LO7 SLM',      'A "Watermelon SLA" occurs when technical metrics look green while the customer is unhappy ("red inside").', true,  'TRUE — Prevent it with business-outcome SLAs and active customer listening.'],
    ['tf-30', 'LO7 CI',       'Continual Improvement is the responsibility of everyone in the organization, not just one dedicated team.', true,  'TRUE — Everyone participates, even if a small dedicated team coordinates it.']
  ];

  /* ------------------------------------------------------------------------
     3. STATE, PERSISTENCE & AUDIO ENGINE
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  let audioTimer = null;
  let playToken = 0;
  let blitzTimer = null;

  const ui = {
    tab: 'audio', // 'audio' | 'blitzer' | 'sheet'
    // Audio Cram state
    deck: 'all',
    cardIdx: 0,
    revealAnswer: false,
    playing: false,
    rate: 1.05,
    autoLoop: true,
    // 60-Second Trap Blitzer state
    blitzActive: false,
    blitzEnded: false,
    blitzSec: 60,
    blitzQueue: [],
    blitzPos: 0,
    blitzScore: 0,
    blitzCorrect: 0,
    blitzWrong: 0,
    blitzStreak: 0,
    blitzBestStreak: 0,
    blitzMissed: [],
    blitzFlash: null // { ok: bool, msg: string }
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function loadStats() {
    try {
      return { bestScore: 0, bestStreak: 0, sessions: 0, cardsHeard: 0, ...(JSON.parse(localStorage.getItem(LS_STATS) || '{}') || {}) };
    } catch {
      return { bestScore: 0, bestStreak: 0, sessions: 0, cardsHeard: 0 };
    }
  }

  function saveStats(patch) {
    const next = { ...loadStats(), ...patch };
    try { localStorage.setItem(LS_STATS, JSON.stringify(next)); } catch {}
    return next;
  }

  function getFilteredAudioCards() {
    return ui.deck === 'all' ? AUDIO_CARDS : AUDIO_CARDS.filter((c) => c.deck === ui.deck);
  }

  function stopAudio(silentRender = false) {
    playToken++;
    if (audioTimer) { clearTimeout(audioTimer); audioTimer = null; }
    try { window.speechSynthesis?.cancel?.(); } catch {}
    ui.playing = false;
    if (!silentRender && activeContainer) renderUI();
  }

  function speakText(text, rate, token, onDone) {
    const startVisualTimer = () => {
      audioTimer = setTimeout(() => { if (token === playToken) onDone?.(); }, Math.max(1800, text.length * 42));
    };
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      startVisualTimer();
      return;
    }
    try { window.speechSynthesis.cancel(); } catch {}
    const pickPreferredVoice = () => {
      const voices = window.speechSynthesis.getVoices?.() || [];
      return voices.find((v) => /en-US/i.test(v.lang) && /natural|google|samantha|aria|david/i.test(v.name))
        || voices.find((v) => /^en/i.test(v.lang))
        || null;
    };
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      if (token === playToken) onDone?.();
    };
    const startSpeak = () => {
      if (token !== playToken || finished) return;
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'en-US';
      utt.rate = Number(rate) || 1.05;
      const pref = pickPreferredVoice();
      if (pref) utt.voice = pref;
      const startedAt = performance.now();
      utt.onend = finishOnce;
      utt.onerror = (ev) => {
        if (token !== playToken || finished) return;
        const errType = String(ev?.error || '');
        if (errType === 'interrupted' || errType === 'canceled') return;
        // If browser TTS is blocked/unavailable (fails immediately), hold card with visual recall timer instead of cascading auto-skip
        if (performance.now() - startedAt < 400) {
          finished = true;
          startVisualTimer();
        } else {
          finishOnce();
        }
      };
      try {
        window.speechSynthesis.speak(utt);
      } catch {
        finished = true;
        startVisualTimer();
      }
    };

    if ((window.speechSynthesis.getVoices?.() || []).length === 0 && typeof window.speechSynthesis.addEventListener === 'function') {
      let fired = false;
      const go = () => { if (!fired) { fired = true; startSpeak(); } };
      window.speechSynthesis.addEventListener('voiceschanged', go, { once: true });
      setTimeout(go, 150);
    } else {
      startSpeak();
    }
  }

  function playCurrentCard() {
    const cards = getFilteredAudioCards();
    if (!cards.length) return;
    if (ui.cardIdx >= cards.length) ui.cardIdx = 0;

    playToken++;
    const myToken = playToken;
    if (audioTimer) { clearTimeout(audioTimer); audioTimer = null; }

    ui.playing = true;
    ui.revealAnswer = false;
    renderUI();

    const card = cards[ui.cardIdx];
    speakText(card.q, ui.rate, myToken, () => {
      if (myToken !== playToken) return;
      // 2-second active recall pause before speaking the answer
      audioTimer = setTimeout(() => {
        if (myToken !== playToken) return;
        ui.revealAnswer = true;
        renderUI();
        speakText(card.a, ui.rate, myToken, () => {
          if (myToken !== playToken) return;
          const st = loadStats();
          saveStats({ cardsHeard: (st.cardsHeard || 0) + 1 });
          if (ui.autoLoop) {
            audioTimer = setTimeout(() => {
              if (myToken !== playToken) return;
              ui.cardIdx = (ui.cardIdx + 1) % cards.length;
              playCurrentCard();
            }, 1100);
          } else {
            ui.playing = false;
            renderUI();
          }
        });
      }, 1900);
    });
  }

  /* ------------------------------------------------------------------------
     4. 60-SECOND AXELOS TRAP BLITZER ENGINE
     ------------------------------------------------------------------------ */
  function stopBlitzTimer() {
    if (blitzTimer) { clearInterval(blitzTimer); blitzTimer = null; }
  }

  function startBlitzer() {
    stopAudio(true);
    stopBlitzTimer();
    ui.blitzActive = true;
    ui.blitzEnded = false;
    ui.blitzSec = 60;
    ui.blitzQueue = shuffle(TRAP_STATEMENTS);
    ui.blitzPos = 0;
    ui.blitzScore = 0;
    ui.blitzCorrect = 0;
    ui.blitzWrong = 0;
    ui.blitzStreak = 0;
    ui.blitzBestStreak = 0;
    ui.blitzMissed = [];
    ui.blitzFlash = null;

    blitzTimer = setInterval(() => {
      ui.blitzSec = Math.max(0, ui.blitzSec - 1);
      const clk = activeContainer?.querySelector('#ipcBlitzClk');
      if (clk) {
        clk.textContent = `⏱️ ${ui.blitzSec}s`;
        clk.style.color = ui.blitzSec <= 10 ? 'var(--status-crit)' : '';
      }
      if (ui.blitzSec <= 0) finishBlitzer();
    }, 1000);

    renderUI();
  }

  function answerBlitzer(userChoiceBool) {
    if (!ui.blitzActive) return;
    const item = ui.blitzQueue[ui.blitzPos % ui.blitzQueue.length];
    if (!item) return;

    const ok = userChoiceBool === item[3];
    if (ok) {
      ui.blitzCorrect++;
      ui.blitzStreak++;
      ui.blitzBestStreak = Math.max(ui.blitzBestStreak, ui.blitzStreak);
      ui.blitzScore += 10 + Math.min(10, ui.blitzStreak * 2);
      ui.blitzFlash = { ok: true, msg: `✅ Correct! (+${10 + Math.min(10, ui.blitzStreak * 2)} pts) ${item[4]}` };
    } else {
      ui.blitzWrong++;
      ui.blitzStreak = 0;
      ui.blitzScore = Math.max(0, ui.blitzScore - 5);
      ui.blitzMissed.push(item);
      ui.blitzFlash = { ok: false, msg: `❌ Trap Caught You! ${item[4]}` };
    }

    ui.blitzPos++;
    if (ui.blitzPos >= ui.blitzQueue.length) {
      ui.blitzQueue = shuffle(TRAP_STATEMENTS);
      ui.blitzPos = 0;
    }
    renderUI();
  }

  function finishBlitzer() {
    stopBlitzTimer();
    ui.blitzActive = false;
    ui.blitzEnded = true;
    const st = loadStats();
    saveStats({
      bestScore: Math.max(st.bestScore || 0, ui.blitzScore),
      bestStreak: Math.max(st.bestStreak || 0, ui.blitzBestStreak),
      sessions: (st.sessions || 0) + 1
    });
    renderUI();
  }

  function pushMissedToLeitner() {
    if (!window.OpsExamEngine?.queueLeitnerCard) {
      activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.');
      return;
    }
    if (!ui.blitzMissed.length) {
      activeCtx?.toast?.('🎉 Zero missed traps to queue!');
      return;
    }
    const seen = new Set();
    let count = 0;
    ui.blitzMissed.forEach((it) => {
      if (seen.has(it[0])) return;
      seen.add(it[0]);
      window.OpsExamEngine.queueLeitnerCard({
        id: `ipc-${it[0]}`,
        domain: `ITIL 4 Trap • ${it[1]}`,
        stem: `TRUE or FALSE: ${it[2]}`,
        options: [it[3] ? 'TRUE' : 'FALSE'],
        answerIndex: 0,
        rationale: it[4]
      }, 'itil4');
      count++;
    });
    activeCtx?.toast?.(`🧠 Sent ${count} missed trap${count === 1 ? '' : 's'} to Part 52 Leitner Box 1!`);
  }

  /* ------------------------------------------------------------------------
     5. NIGHT-BEFORE 1-PAGE CRAM SHEET GENERATOR (.md & PRINT PDF)
     ------------------------------------------------------------------------ */
  function buildCramSheetMarkdown() {
    return [
      '# ITIL 4 Foundation — Night-Before 1-Page Cram Sheet (Application Support Edition)',
      '',
      '## 1. Exam Blueprint (40 Marks • Pass: 65% = 26/40 • 60m or 75m ESL)',
      '- **LO1 Key Concepts:** 5 marks (12.5%) | **LO2 7 Principles:** 6 marks (15%) | **LO3 4 Dimensions:** 2 marks (5%)',
      '- **LO4 SVS:** 1 mark (2.5%) | **LO5 SVC:** 2 marks (5%) | **LO6 15 Practices Recall:** 7 marks (17.5%) | **LO7 7 Core Practices Detail:** **17 marks (42.5%)**',
      '',
      '## 2. 7 Verbatim LO6 Definitions (Memorize Word-for-Word)',
      ...AUDIO_CARDS.filter((c) => c.deck === 'terms' && c.tag === 'LO6 Verbatim').map((c) => `- **${c.q.replace('Define ', '').replace('.', '')}:** ${c.a}`),
      '',
      '## 3. Core Distinctions & Traps',
      '- **Utility vs. Warranty:** Fit for purpose (features) vs. Fit for use (availability, capacity, security, continuity). BOTH required.',
      '- **Output vs. Outcome:** Deliverable (report/patch) vs. Stakeholder result enabled by outputs.',
      '- **Deployment vs. Release:** Deployment (Technical practice) moves components to live; Release makes features available for use.',
      '- **Change Enablement vs. OCM:** Technical/service changes vs. People side (training/culture). Emergency changes are EXPEDITED, never unassessed.',
      '- **Problem vs. Error Control:** Problem Control analyzes causes & documents workarounds (may become permanent); Error Control manages Known Errors & RFCs.',
      '- **Watermelon SLA:** Green technical uptime hiding an unhappy customer (red inside). Fix with outcome SLAs & active listening.',
      '',
      '## 4. 7 Guiding Principles & 7-Step CI Model',
      '- **Principles:** Focus on value • Start where you are (direct observation) • Progress iteratively with feedback (MVP) • Collaborate & promote visibility (NOT unanimous consensus) • Think & work holistically • Keep it simple & practical • Optimize BEFORE automate.',
      '- **7-Step CI:** 1. Vision → 2. Where now (baseline)? → 3. Where want to be? → 4. How get there? → 5. Take action → 6. Did we get there? → 7. Keep momentum.',
      '',
      '## 5. All 15 Examined Practices (1-Line Purpose)',
      ...AUDIO_CARDS.filter((c) => c.deck === 'practices').map((c) => `- **${c.q.replace('Purpose of ', '').replace('.', '')}** (${c.tag}): ${c.a}`)
    ].join('\n');
  }

  function downloadCramSheet() {
    const md = buildCramSheetMarkdown();
    const fname = 'itil4-night-before-cram-sheet.md';
    if (window.OpsAcadCore?.downloadFile) { window.OpsAcadCore.downloadFile(md, fname, 'text/markdown'); return; }
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fname;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function printCramSheet() {
    const win = window.open('', '_blank', 'width=900,height=750');
    if (!win) { activeCtx?.toast?.('⚠️ Allow pop-ups or use ⬇ Export .md on mobile.'); return; }
    const practicesHtml = AUDIO_CARDS.filter((c) => c.deck === 'practices')
      .map((c) => `<li><strong>${esc(c.q.replace('Purpose of ', '').replace('.', ''))}</strong> (${esc(c.tag)}): ${esc(c.a)}</li>`).join('');
    const termsHtml = AUDIO_CARDS.filter((c) => c.deck === 'terms' && c.tag === 'LO6 Verbatim')
      .map((c) => `<li><strong>${esc(c.q.replace('Define ', '').replace('.', ''))}:</strong> ${esc(c.a)}</li>`).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>ITIL 4 Night-Before Cram Sheet</title>
      <style>body{font-family:system-ui,-apple-system,sans-serif;max-width:860px;margin:18px auto;padding:0 16px;font-size:12px;line-height:1.45;color:#111}
      h1{font-size:17px;border-bottom:2px solid #0ea5e9;padding-bottom:6px;margin:0 0 10px}
      h2{font-size:13px;background:#f1f5f9;padding:4px 8px;border-left:4px solid #0ea5e9;margin:12px 0 6px}
      ul{margin:0;padding-left:18px}li{margin-bottom:3px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      @media print{body{margin:6mm;font-size:10.5px}}</style></head><body>
      <h1>ITIL 4 Foundation — Night-Before 1-Page Cram Sheet (65% = 26/40 • 60m / 75m ESL)</h1>
      <div><strong>Blueprint:</strong> LO1 Concepts (5) • LO2 Principles (6) • LO3 4D (2) • LO4 SVS (1) • LO5 SVC (2) • LO6 Recall (7) • <strong>LO7 7 Core Detail (17 / 42.5%)</strong></div>
      <div class="grid">
        <div><h2>7 Verbatim LO6 Definitions</h2><ul>${termsHtml}</ul></div>
        <div><h2>Top Exam Traps</h2><ul>
          <li><strong>Utility vs Warranty:</strong> Purpose (features) vs Use (uptime/security/capacity/continuity).</li>
          <li><strong>Deployment vs Release:</strong> Move to live (Tech) vs Make available for use.</li>
          <li><strong>Emergency Change:</strong> Expedited assessment/auth — NEVER skipped.</li>
          <li><strong>Change Enablement vs OCM:</strong> Technical/service vs People/culture.</li>
          <li><strong>Workarounds:</strong> May become permanent if full fix is not cost-effective.</li>
          <li><strong>Watermelon SLA:</strong> Green server KPIs hiding an unhappy customer.</li>
          <li><strong>SVS vs 4D:</strong> Governance = SVS component; Partners &amp; Suppliers = 4D.</li>
        </ul></div>
      </div>
      <h2>7 Guiding Principles &amp; 7-Step CI Model</h2>
      <div><strong>Principles:</strong> Focus on value • Start where you are (direct observation) • Progress iteratively with feedback • Collaborate &amp; promote visibility (NOT unanimous consensus) • Think &amp; work holistically • Keep it simple &amp; practical • Optimize BEFORE automate.</div>
      <div style="margin-top:4px"><strong>7-Step CI:</strong> 1. Vision → 2. Where now (baseline)? → 3. Where want to be? → 4. How get there? → 5. Take action → 6. Did we get there? → 7. Keep momentum.</div>
      <h2>All 15 Examined Practices (1-Line Purposes)</h2><ul>${practicesHtml}</ul>
      <script>window.onload=function(){window.print();};</script></body></html>`);
    win.document.close();
  }

  /* ------------------------------------------------------------------------
     6. SCOPED STYLES (ipc- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('ipc-v1-styles')) return;
    const style = document.createElement('style');
    style.id = 'ipc-v1-styles';
    style.textContent = `
      .ipc-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); }
      .ipc-tab { padding: 8px 13px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 12.5px; font-weight: 750; cursor: pointer; white-space: nowrap; }
      .ipc-tab.active { background: var(--accent-gradient); color: #fff; }

      .ipc-audio-card {
        min-height: 205px; padding: 20px 18px; border-radius: 15px;
        background: var(--bg-elevated); border: 2px solid var(--border-strong);
        display: flex; flex-direction: column; justify-content: space-between; gap: 14px;
      }
      .ipc-audio-card.speaking { border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.22); }

      .ipc-tf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .ipc-tf-btn {
        min-height: 68px; border-radius: 14px; font-size: 17px; font-weight: 900;
        cursor: pointer; touch-action: manipulation; border: 2px solid transparent;
        display: flex; align-items: center; justify-content: center; gap: 8px;
      }
      .ipc-tf-true  { background: rgba(16, 185, 129, 0.18); border-color: rgba(16, 185, 129, 0.55); color: var(--status-ok, #10b981); }
      .ipc-tf-false { background: rgba(244, 63, 94, 0.16); border-color: rgba(244, 63, 94, 0.55); color: var(--status-crit, #f43f5e); }
      .ipc-tf-btn:active { transform: scale(0.98); }

      .ipc-flash { padding: 10px 12px; border-radius: 10px; font-size: 12.5px; line-height: 1.5; }
      .ipc-flash.ok  { background: rgba(16, 185, 129, 0.13); border-left: 4px solid var(--status-ok); }
      .ipc-flash.bad { background: rgba(244, 63, 94, 0.13); border-left: 4px solid var(--status-crit); }

      .ipc-cram-sec { padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); font-size: 12.5px; line-height: 1.58; }

      @media (max-width: 767px) { .ipc-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     7. MAIN RENDERER
     ------------------------------------------------------------------------ */
  function renderUI() {
    if (!activeContainer) return;
    injectStyles();
    const st = loadStats();

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🎧 Part 57: ITIL 4 Mobile Audio Cram &amp; 60-Second Trap Blitzer</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-info">44 AUDIO CARDS</span>
              <span class="crk-badge crk-b-ok">BEST BLITZ: ${st.bestScore} PTS (${st.bestStreak}🔥)</span>
              <span class="crk-badge crk-b-muted">HEARD: ${st.cardsHeard}</span>
            </div>
          </div>
          <div class="crk-card-body" style="padding:10px 14px;">
            <div class="ipc-tabs">
              <button type="button" class="ipc-tab ${ui.tab === 'audio'   ? 'active' : ''}" data-ipc-tab="audio">🎧 Hands-Free Audio Deck (44)</button>
              <button type="button" class="ipc-tab ${ui.tab === 'blitzer' ? 'active' : ''}" data-ipc-tab="blitzer">⚡ 60s AXELOS Trap Blitzer (30)</button>
              <button type="button" class="ipc-tab ${ui.tab === 'sheet'   ? 'active' : ''}" data-ipc-tab="sheet">📄 Night-Before Cram Sheet</button>
            </div>
          </div>
        </section>

        ${ui.tab === 'audio'   ? renderAudioTab() : ''}
        ${ui.tab === 'blitzer' ? renderBlitzerTab(st) : ''}
        ${ui.tab === 'sheet'   ? renderCramSheetTab() : ''}
      </div>
    `;

    wireEvents();
  }

  function renderAudioTab() {
    const cards = getFilteredAudioCards();
    if (ui.cardIdx >= cards.length) ui.cardIdx = 0;
    const card = cards[ui.cardIdx] || AUDIO_CARDS[0];
    const ttsSupported = 'speechSynthesis' in window;

    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>🎧 Commute &amp; Phone Active-Recall Audio Loop</span>
          <span class="crk-badge ${ttsSupported ? 'crk-b-ok' : 'crk-b-warn'}">${ttsSupported ? '🔊 VOICE TTS READY' : '👁️ VISUAL AUTO-LOOP'}</span>
        </div>
        <div class="crk-card-body">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${[
              { id: 'all',        label: 'All (44)' },
              { id: 'practices',  label: '15 Practices' },
              { id: 'terms',      label: '11 Verbatim Terms' },
              { id: 'principles', label: '8 Principles & CI' },
              { id: 'traps',      label: '10 Exam Traps' }
            ].map((d) => `<button type="button" class="crk-btn ${ui.deck === d.id ? 'primary' : ''}" style="padding:5px 10px;font-size:11.5px;" data-ipc-deck="${d.id}">${d.label}</button>`).join('')}
          </div>

          <div class="ipc-audio-card ${ui.playing ? 'speaking' : ''}" id="ipcCardTap">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-info">${esc(card.tag)}</span>
              <span class="crk-badge crk-b-muted">CARD ${ui.cardIdx + 1} / ${cards.length}</span>
            </div>
            <div style="font-size:16px;font-weight:800;line-height:1.5;">${esc(card.q)}</div>
            ${ui.revealAnswer
              ? `<div style="padding:12px;border-radius:10px;background:rgba(16,185,129,0.13);border:1px solid rgba(16,185,129,0.45);font-size:13.5px;line-height:1.55;">${esc(card.a)}</div>`
              : `<div style="font-size:12.5px;color:var(--text-muted);text-align:center;">${ui.playing ? '⏳ Active recall pause (2s)… answer speaking next!' : 'Tap card or press ▶ Play Audio to hear prompt → pause → answer.'}</div>`}
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              <button type="button" class="crk-btn" id="ipcPrevBtn">← Prev</button>
              ${ui.playing
                ? `<button type="button" class="crk-btn danger" id="ipcStopBtn">⏹ Stop Audio</button>`
                : `<button type="button" class="crk-btn primary" id="ipcPlayBtn">▶ Play Audio</button>`}
              <button type="button" class="crk-btn" id="ipcNextBtn">Next →</button>
              <button type="button" class="crk-btn" id="ipcSendCardBtn">+ 🧠 Leitner</button>
            </div>

            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <select id="ipcRateSel" style="padding:6px 9px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);font-size:12px;">
                ${[0.9, 1.05, 1.2, 1.35].map((r) => `<option value="${r}" ${ui.rate === r ? 'selected' : ''}>${r}× Speed</option>`).join('')}
              </select>
              <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;cursor:pointer;">
                <input type="checkbox" id="ipcLoopChk" ${ui.autoLoop ? 'checked' : ''} />
                <span>Auto-Loop</span>
              </label>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderBlitzerTab(st) {
    if (!ui.blitzActive && !ui.blitzEnded) {
      return `
        <section class="crk-card">
          <div class="crk-card-head">
            <span>⚡ 60-Second AXELOS True / False Reflex Blitzer</span>
            <span class="crk-badge crk-b-ok">HIGH SCORE: ${st.bestScore} PTS • ${st.sessions} RUNS</span>
          </div>
          <div class="crk-card-body" style="align-items:center;text-align:center;padding:24px 16px;">
            <div style="font-size:15px;font-weight:800;">Train Instant Exam-Day Reflexes Against Top 30 AXELOS Traps</div>
            <div style="font-size:13px;color:var(--text-secondary);max-width:540px;line-height:1.55;">
              You have <strong>60 seconds</strong> to spot whether each statement is strictly <strong>TRUE</strong> or <strong>FALSE</strong> per the official ITIL 4 Foundation syllabus. Every miss is saved so you can push it straight into Part 52 Leitner Box 1.
            </div>
            <button type="button" class="crk-btn primary" style="padding:12px 24px;font-size:14.5px;" id="ipcStartBlitzBtn">⚡ Start 60-Second Blitzer</button>
          </div>
        </section>
      `;
    }

    if (ui.blitzEnded) {
      const total = ui.blitzCorrect + ui.blitzWrong;
      const acc = total ? Math.round((ui.blitzCorrect / total) * 100) : 0;
      return `
        <section class="crk-card">
          <div class="crk-card-head">
            <span>🏁 60-Second Blitzer Complete!</span>
            <span class="crk-badge ${acc >= 85 ? 'crk-b-ok' : 'crk-b-warn'}">${ui.blitzScore} PTS • ${acc}% ACCURACY</span>
          </div>
          <div class="crk-card-body">
            <div class="crk-grid-4">
              <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">SCORE</div><strong style="font-size:16px;">${ui.blitzScore} pts</strong></div>
              <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">CORRECT / WRONG</div><strong style="font-size:16px;">${ui.blitzCorrect} / ${ui.blitzWrong}</strong></div>
              <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">BEST STREAK</div><strong style="font-size:16px;">${ui.blitzBestStreak} 🔥</strong></div>
              <div style="padding:10px;border-radius:10px;background:var(--bg-elevated);"><div style="font-size:11px;color:var(--text-muted);">ALL-TIME BEST</div><strong style="font-size:16px;color:var(--status-ok);">${st.bestScore} pts</strong></div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="crk-btn primary" id="ipcStartBlitzBtn">↻ Play Another 60s Round</button>
              ${ui.blitzMissed.length ? `<button type="button" class="crk-btn ok" id="ipcPushMissedBtn">+ 🧠 Send ${ui.blitzMissed.length} Missed Trap${ui.blitzMissed.length === 1 ? '' : 's'} to Leitner</button>` : ''}
            </div>

            ${ui.blitzMissed.length ? `
              <div style="display:flex;flex-direction:column;gap:7px;">
                <strong>❌ Traps That Caught You (Review Immediately):</strong>
                ${ui.blitzMissed.map((it) => `
                  <div class="ipc-flash bad">
                    <div><strong>[${esc(it[1])}]</strong> ${esc(it[2])}</div>
                    <div style="margin-top:3px;color:var(--text-primary);">${esc(it[4])}</div>
                  </div>
                `).join('')}
              </div>
            ` : `<div class="ipc-flash ok">🎉 Flawless round — zero AXELOS traps fooled you!</div>`}
          </div>
        </section>
      `;
    }

    const cur = ui.blitzQueue[ui.blitzPos % ui.blitzQueue.length];
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span id="ipcBlitzClk" style="font-family:var(--font-mono);font-size:16px;font-weight:900;">⏱️ ${ui.blitzSec}s</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="crk-badge crk-b-info">SCORE: ${ui.blitzScore}</span>
            <span class="crk-badge crk-b-ok">STREAK: ${ui.blitzStreak}🔥</span>
            <button type="button" class="crk-btn danger" style="padding:4px 9px;font-size:11px;" id="ipcEndBlitzBtn">Stop</button>
          </div>
        </div>
        <div class="crk-card-body">
          <div style="padding:18px 16px;border-radius:13px;background:var(--bg-elevated);border:1.5px solid var(--border-strong);">
            <span class="crk-badge crk-b-muted" style="margin-bottom:8px;">${esc(cur[1])}</span>
            <div style="font-size:16px;font-weight:800;line-height:1.52;">${esc(cur[2])}</div>
          </div>

          <div class="ipc-tf-grid">
            <button type="button" class="ipc-tf-btn ipc-tf-true" id="ipcTrueBtn">✅ TRUE</button>
            <button type="button" class="ipc-tf-btn ipc-tf-false" id="ipcFalseBtn">❌ FALSE</button>
          </div>

          ${ui.blitzFlash ? `<div class="ipc-flash ${ui.blitzFlash.ok ? 'ok' : 'bad'}">${esc(ui.blitzFlash.msg)}</div>` : ''}
        </div>
      </section>
    `;
  }

  function renderCramSheetTab() {
    const terms = AUDIO_CARDS.filter((c) => c.deck === 'terms' && c.tag === 'LO6 Verbatim');
    const practices = AUDIO_CARDS.filter((c) => c.deck === 'practices');
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>📄 Night-Before 1-Page ITIL 4 Cram Sheet (Application Support Edition)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="crk-btn primary" style="padding:5px 11px;font-size:11.5px;" id="ipcPrintBtn">🖨️ Print / Save PDF</button>
            <button type="button" class="crk-btn" style="padding:5px 11px;font-size:11.5px;" id="ipcExportMdBtn">⬇ Export .md</button>
          </div>
        </div>
        <div class="crk-card-body">
          <div class="ipc-cram-sec">
            <strong>📊 Official PeopleCert Blueprint (40 Marks • 65% = 26/40 • 60m Std / 75m ESL):</strong><br/>
            LO1 Concepts (<strong>5</strong>) • LO2 Guiding Principles (<strong>6</strong>) • LO3 4 Dimensions (<strong>2</strong>) • LO4 SVS (<strong>1</strong>) • LO5 SVC (<strong>2</strong>) • LO6 15 Practices Recall (<strong>7</strong>) • <strong>LO7 7 Core Practices Detail (17 marks / 42.5%)</strong>.
          </div>

          <div class="crk-grid-2">
            <div class="ipc-cram-sec">
              <strong>📌 7 Verbatim LO6 Definitions:</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                ${terms.map((t) => `<li><strong>${esc(t.q.replace('Define ', '').replace('.', ''))}:</strong> ${esc(t.a)}</li>`).join('')}
              </ul>
            </div>
            <div class="ipc-cram-sec">
              <strong>⚠️ Top Exam-Day Traps (Never Miss):</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                <li><strong>Deployment vs. Release:</strong> Move to live (Technical) vs. Make available for use.</li>
                <li><strong>Emergency Change:</strong> Expedited assessment/auth — NEVER skipped.</li>
                <li><strong>Change Enablement vs. OCM:</strong> Technical/service vs. People/culture.</li>
                <li><strong>Workaround:</strong> May become permanent if full fix is not cost-effective.</li>
                <li><strong>Utility vs. Warranty:</strong> Purpose (features) vs. Use (uptime/security/capacity/continuity).</li>
                <li><strong>Watermelon SLA:</strong> Green server KPIs hiding an unhappy customer.</li>
                <li><strong>Governance vs. 4D:</strong> Governance = SVS component; Partners &amp; Suppliers = 4D.</li>
              </ul>
            </div>
          </div>

          <div class="ipc-cram-sec">
            <strong>🎯 All 15 Examined Practices — 1-Line Purposes:</strong>
            <div class="crk-grid-2" style="margin-top:8px;">
              ${practices.map((p) => `<div>• <strong>${esc(p.q.replace('Purpose of ', '').replace('.', ''))}</strong> <span class="crk-badge crk-b-muted">${esc(p.tag)}</span>: ${esc(p.a)}</div>`).join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function wireEvents() {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-ipc-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        if (ui.tab === 'audio' && b.dataset.ipcTab !== 'audio') stopAudio(true);
        if (ui.tab === 'blitzer' && b.dataset.ipcTab !== 'blitzer') { stopBlitzTimer(); ui.blitzActive = false; }
        ui.tab = b.dataset.ipcTab;
        renderUI();
      });
    });

    // Audio Deck events
    activeContainer.querySelectorAll('[data-ipc-deck]').forEach((b) => {
      b.addEventListener('click', () => { stopAudio(true); ui.deck = b.dataset.ipcDeck; ui.cardIdx = 0; ui.revealAnswer = false; renderUI(); });
    });
    q('ipcCardTap')?.addEventListener('click', () => { if (!ui.playing) { ui.revealAnswer = !ui.revealAnswer; renderUI(); } });
    q('ipcPlayBtn')?.addEventListener('click', playCurrentCard);
    q('ipcStopBtn')?.addEventListener('click', () => stopAudio(false));
    q('ipcPrevBtn')?.addEventListener('click', () => {
      const cards = getFilteredAudioCards();
      const wasPlaying = ui.playing;
      stopAudio(true);
      ui.cardIdx = (ui.cardIdx - 1 + cards.length) % cards.length;
      ui.revealAnswer = false;
      if (wasPlaying) playCurrentCard(); else renderUI();
    });
    q('ipcNextBtn')?.addEventListener('click', () => {
      const cards = getFilteredAudioCards();
      const wasPlaying = ui.playing;
      stopAudio(true);
      ui.cardIdx = (ui.cardIdx + 1) % cards.length;
      ui.revealAnswer = false;
      if (wasPlaying) playCurrentCard(); else renderUI();
    });
    q('ipcRateSel')?.addEventListener('change', (e) => { ui.rate = Number(e.target.value) || 1.05; });
    q('ipcLoopChk')?.addEventListener('change', (e) => { ui.autoLoop = e.target.checked; });
    q('ipcSendCardBtn')?.addEventListener('click', () => {
      const card = getFilteredAudioCards()[ui.cardIdx];
      if (!card || !window.OpsExamEngine?.queueLeitnerCard) { activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.'); return; }
      window.OpsExamEngine.queueLeitnerCard({ id: card.id, domain: `ITIL 4 • ${card.tag}`, stem: card.q, options: [card.a], answerIndex: 0, rationale: '' }, 'itil4');
      activeCtx?.toast?.('🧠 Added card to Part 52 Leitner Box 1!');
    });

    // Blitzer events
    q('ipcStartBlitzBtn')?.addEventListener('click', startBlitzer);
    q('ipcEndBlitzBtn')?.addEventListener('click', finishBlitzer);
    q('ipcTrueBtn')?.addEventListener('click', () => answerBlitzer(true));
    q('ipcFalseBtn')?.addEventListener('click', () => answerBlitzer(false));
    q('ipcPushMissedBtn')?.addEventListener('click', pushMissedToLeitner);

    // Cram sheet events
    q('ipcPrintBtn')?.addEventListener('click', printCramSheet);
    q('ipcExportMdBtn')?.addEventListener('click', () => { downloadCramSheet(); activeCtx?.toast?.('⬇ Exported Night-Before Cram Sheet (.md)!'); });
  }

  /* ------------------------------------------------------------------------
     8. PUBLIC API & MODULE REGISTRATION (PART 57 UNDER HUB 9)
     ------------------------------------------------------------------------ */
  window.OpsITIL4PocketCram = {
    version: '1.0-itil4-pocket-cram',
    counts: { audioCards: AUDIO_CARDS.length, trapStatements: TRAP_STATEMENTS.length },
    getStats: loadStats,
    exportMarkdown: buildCramSheetMarkdown
  };

  const meta = {
    part: '57',
    id: MODULE_ID,
    file: 'cert-itil4-pocket-cram.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🎧',
    name: 'Mobile Audio Cram & Trap Blitzer',
    ai: false,
    roles: ['specialist', 'lead', 'exec'],
    desc: 'Hands-free Web Speech TTS cram deck (44 cards), 60s AXELOS True/False Blitzer & Night-Before PDF Cram Sheet.'
  };

  const impl = {
    mount(container, ctx) { activeContainer = container; activeCtx = ctx; renderUI(); },
    unmount() { stopAudio(true); stopBlitzTimer(); ui.blitzActive = false; activeContainer = null; activeCtx = null; }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();