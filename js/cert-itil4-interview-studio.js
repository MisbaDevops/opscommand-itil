/* ==========================================================================
   PART 59 (v1.0): OpsCommand 360 — ITIL 4 & App Support Interview Studio
   Pure ITIL 4 Foundation + Application Support Career & Comms Companion:
     1. 24-Question Interview Bank (5 App Support + ITIL 4 Categories)
        - Hiring manager signals, sample answers, practice tracking & Leitner push
     2. STAR Story Builder & Saved Portfolio + Live OpsAI Mock Interview Grader
        - Grades ITIL 4 accuracy, technical triage depth & crisp natural phrasing
     3. 6 Customer-Safe P1 & Executive Comms Templates + Live Variable Preview
        - 1-Click Copy + OpsAI Executive Tone Polisher (zero internal jargon leaks)
   File: js/cert-itil4-interview-studio.js
   Exposes: window.OpsITIL4InterviewStudio
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'cert-itil4-interview-studio';
  const LS_STATE  = 'ops360_itil4_interview_v1';

  /* ------------------------------------------------------------------------
     1. 24 APPLICATION SUPPORT + ITIL 4 INTERVIEW QUESTIONS
     ------------------------------------------------------------------------ */
  const QUESTIONS = [
    // Incident & Major Outages (5)
    {
      id: 'iq-01', cat: 'Incident & Outages', lo: 'LO7 Incident',
      q: 'Walk me through how you handle a sudden P1 production outage affecting checkout or login.',
      listen: 'Prioritizing restoration over root cause, logging, Major Incident procedure, swarming, and timed stakeholder updates.',
      sample: 'I immediately assess business impact and urgency, invoke our Major Incident procedure, and start a cross-functional swarm with SRE and Dev instead of slow tiered handoffs. My first goal is restoring normal service via a KEDB workaround or rollback while sending clear 30-minute stakeholder updates, leaving deep RCA to Problem Management afterward.'
    },
    {
      id: 'iq-02', cat: 'Incident & Outages', lo: 'LO7 Incident',
      q: 'Why does ITIL 4 recommend "swarming" instead of strict L1 → L2 → L3 escalation for complex incidents?',
      listen: 'Eliminating ticket ping-pong, faster MTTR, shared context, and knowledge transfer back to L1/L2.',
      sample: 'Strict tiered handoffs create queue delays and force customers to repeat themselves. Swarming pulls App Support, DBA, and Engineering into one live channel so we isolate root symptoms in minutes, cut MTTR, and upskill front-line engineers at the same time.'
    },
    {
      id: 'iq-03', cat: 'Incident & Outages', lo: 'LO7 Incident',
      q: 'Your queue has 15 older low-impact tickets and 1 brand-new outage impacting 200 users. How do you prioritize?',
      listen: 'Rejecting strict FIFO in favor of agreed Business Impact + Urgency classification.',
      sample: 'In ITIL 4, incidents are prioritized by agreed business impact and urgency rather than strict FIFO. I immediately triage the 200-user outage first, link duplicate tickets to a master record, and communicate realistic ETAs to lower-priority requesters.'
    },
    {
      id: 'iq-04', cat: 'Incident & Outages', lo: 'LO7 Incident',
      q: 'How do you handle a suspected Information Security incident differently from a standard application bug?',
      listen: 'Knowing ITIL 4 mandates separate dedicated procedures for Information Security Incidents and Major Incidents.',
      sample: 'Information Security incidents follow a separate dedicated procedure from regular bugs. I avoid altering logs or notifying broad channels prematurely, immediately isolate affected access if authorized, preserve audit evidence, and escalate directly to InfoSec.'
    },
    {
      id: 'iq-05', cat: 'Incident & Outages', lo: 'LO6 Monitoring',
      q: 'How do you turn noisy application monitoring alerts into actionable incident triage?',
      listen: 'Event types (Informational, Warning, Exception) + "Optimize and automate" before wiring auto-ticketing.',
      sample: 'I classify events cleanly into Informational, Warning, and Exception states and suppress flapping noise first—following "Optimize and automate." Only genuine Exception events or sustained Warning thresholds page on-call or auto-open incidents.'
    },

    // Problem, KEDB & RCA (5)
    {
      id: 'iq-06', cat: 'Problem & RCA', lo: 'LO7 Problem',
      q: 'Explain the practical difference between an Incident, a Problem, and a Known Error in Application Support.',
      listen: 'Exact AXELOS boundaries: disruption vs. underlying cause vs. analyzed-but-unresolved record.',
      sample: 'An Incident is the unplanned disruption—like users seeing HTTP 503s. A Problem is the underlying cause—like a database connection leak. Once we confirm that leak in v4.2 and document a restart workaround while waiting on a code patch, it becomes a Known Error in the KEDB.'
    },
    {
      id: 'iq-07', cat: 'Problem & RCA', lo: 'LO7 Problem',
      q: 'Tell me about a time you used a workaround to restore production quickly. When is a permanent workaround acceptable?',
      listen: 'Restoring service fast AND knowing ITIL 4 allows permanent workarounds when full fixes lack ROI.',
      sample: 'During a retry storm, we increased pool caps and flushed stale sessions to restore checkout in four minutes instead of waiting hours for a patch. Under ITIL 4, if fixing a rare legacy defect costs far more than its business risk, a documented workaround can legitimately become permanent while Error Control periodically reassesses it.'
    },
    {
      id: 'iq-08', cat: 'Problem & RCA', lo: 'LO7 Problem',
      q: 'How do you practice proactive Problem Management instead of only reacting to outages?',
      listen: 'Proactive trend analysis, vendor advisories, pre-incident warning logs, and developer reviews.',
      sample: 'Rather than waiting for P1 calls, I run weekly ticket-trend clustering, review Warning-level heap and latency logs, and track vendor release notes so we log problems and ship preventative fixes before customers feel downtime.'
    },
    {
      id: 'iq-09', cat: 'Problem & RCA', lo: 'LO7 Problem',
      q: 'Walk through the three phases of Problem Management on a recurring payment timeout issue.',
      listen: 'Problem Identification → Problem Control → Error Control (with RFC via Change Enablement).',
      sample: 'First, Problem Identification clusters recurring timeout tickets into one problem record. Second, Problem Control prioritizes it by business risk, isolates the root cause, and publishes a KEDB workaround. Third, Error Control tracks the Known Error, submits an RFC through Change Enablement for the permanent fix, and reassesses open risks.'
    },
    {
      id: 'iq-10', cat: 'Problem & RCA', lo: 'LO7 Problem',
      q: 'If Engineering logs 30 minor backend bugs, should Problem Management force permanent fixes for all 30?',
      listen: 'Risk-based prioritization—not every problem is worth resolving.',
      sample: 'No. ITIL 4 Problem Control prioritizes strictly by risk and business impact. Forcing permanent fixes on low-impact edge cases steals capacity from high-risk stability work, so low-value items stay documented or deferred.'
    },

    // Change, Release & CI/CD (5)
    {
      id: 'iq-11', cat: 'Change & CI/CD', lo: 'LO6 Release/Deploy',
      q: 'In a modern CI/CD pipeline with feature flags, what is the difference between Deployment and Release Management?',
      listen: 'Moving binaries to prod (Deployment) vs. making features available to users (Release).',
      sample: 'Deployment Management is the technical practice that moves tested code containers onto production servers—even behind a dark flag. Release Management controls when those features become available to end users, along with comms and readiness.'
    },
    {
      id: 'iq-12', cat: 'Change & CI/CD', lo: 'LO7 Change',
      q: 'How do Standard, Normal, and Emergency Changes differ in an Application Support environment?',
      listen: 'Pre-authorized low-risk vs. scheduled risk-matched authority vs. expedited (never skipped!) assessment.',
      sample: 'Standard Changes are low-risk, repeatable tasks pre-authorized once—like an approved cert renewal. Normal Changes are scheduled and authorized by a risk-matched Change Authority. Emergency Changes address urgent outages or CVEs with expedited—never skipped—assessment and authorization.'
    },
    {
      id: 'iq-13', cat: 'Change & CI/CD', lo: 'LO7 Change',
      q: 'Why does ITIL 4 warn against sending every minor application change to one weekly CAB meeting?',
      listen: 'Decentralized, risk-appropriate Change Authority balancing velocity with governance.',
      sample: 'Routing low-risk config tweaks to a weekly CAB creates massive bottlenecks and encourages shadow changes. ITIL 4 decentralizes Change Authority—using automated pipeline checks or peer review for low-risk normal changes while reserving senior oversight for high-blast-radius changes.'
    },
    {
      id: 'iq-14', cat: 'Change & CI/CD', lo: 'LO7 Change vs OCM',
      q: 'We are migrating 500 users to a new support portal. What is Change Enablement’s role versus Organizational Change Management?',
      listen: 'Technical/service change governance vs. people/adoption/training/culture.',
      sample: 'Change Enablement assesses technical risk, schedules the cutover, and authorizes the portal deployment. Organizational Change Management handles the people side—training, stakeholder buy-in, and easing user resistance so adoption actually sticks.'
    },
    {
      id: 'iq-15', cat: 'Change & CI/CD', lo: 'LO6 CMDB vs ITAM',
      q: 'During a production patch, how do Service Configuration Management (CMDB) and ITAM help differently?',
      listen: 'Operational CI dependency/blast-radius mapping vs. financial/licensing compliance.',
      sample: 'Service Configuration Management shows which customer APIs depend on the database CI we are patching so we assess blast radius accurately. ITAM focuses on financial value—tracking software licenses, renewal costs, and vendor compliance.'
    },

    // SLA, Service Desk & Value (5)
    {
      id: 'iq-16', cat: 'SLA & Value', lo: 'LO7 SLM',
      q: 'What is the "Watermelon SLA Effect," and how have you prevented it in Application Support?',
      listen: 'Green technical uptime hiding an unhappy customer; fix via outcome SLAs and active listening.',
      sample: 'A Watermelon SLA happens when server uptime is 99.95% green on a dashboard while customers are furious about slow checkout or long ticket handoffs. I prevent it by pairing technical metrics with real user-journey KPIs and holding regular listening sessions with stakeholders.'
    },
    {
      id: 'iq-17', cat: 'SLA & Value', lo: 'LO1 Value',
      q: 'Give an Application Support example of Utility vs. Warranty, and Output vs. Outcome.',
      listen: 'Fit for purpose vs. fit for use; deliverable vs. business result.',
      sample: 'For an invoicing app, generating tax-compliant PDFs is Utility, while 99.9% availability and TLS security during month-end peaks is Warranty. A monthly incident report I build is an Output; management using it to cut repeat outages by 35% is the Outcome.'
    },
    {
      id: 'iq-18', cat: 'SLA & Value', lo: 'LO7 Service Request',
      q: 'How would you optimize a Service Desk drowning in repetitive access and data-export requests?',
      listen: 'Standardize & automate requests, self-service portal, clear approval policies, and realistic ETAs.',
      sample: 'I apply the four Service Request Management guidelines: standardize the top repetitive requests into self-service catalog forms, define clear automated manager approval rules, publish realistic fulfillment SLAs upfront, and review request logs monthly for further automation.'
    },
    {
      id: 'iq-19', cat: 'SLA & Value', lo: 'LO7 Service Desk',
      q: 'As AI chatbots absorb routine password resets, what makes a standout Application Support / Service Desk specialist?',
      listen: 'Empathy, active listening, clear communication, business context, and sharp triage skills.',
      sample: 'When automation handles simple tickets, the remaining issues are high-stress and ambiguous. The biggest differentiators are empathy, calm communication, understanding business impact, and coordinating smoothly across engineering teams.'
    },
    {
      id: 'iq-20', cat: 'SLA & Value', lo: 'LO7 7-Step CI',
      q: 'How would you use the ITIL 4 7-Step Continual Improvement Model to cut P1 MTTR by 40%?',
      listen: 'Walking concisely through Vision → Baseline → Target → Plan → Action → Verify KPIs → Keep Momentum.',
      sample: 'I start by aligning with leadership’s reliability vision, baseline our current MTTR and top root causes, set a measurable 40% reduction target, plan iterative KEDB and swarming improvements, execute them, verify post-change KPIs, and share wins across shifts to lock in the new habits.'
    },

    // Behavioral & Stakeholder Comms (4)
    {
      id: 'iq-21', cat: 'Comms & Principles', lo: 'LO2 Principles',
      q: 'Tell me about a time you simplified a broken support workflow instead of throwing tools at it.',
      listen: 'Applying "Start where you are", "Keep it simple and practical", and "Optimize and automate".',
      sample: 'Before automating ticket triage, I shadowed live shifts directly ("Start where you are"), removed five redundant Jira fields nobody read ("Keep it simple and practical"), and only then automated routing—cutting misrouted tickets in half.'
    },
    {
      id: 'iq-22', cat: 'Comms & Principles', lo: 'LO2 Principles',
      q: 'How do you handle an angry executive demanding an immediate ETA when root cause is still unknown?',
      listen: 'Empathy, transparent visibility, avoiding fake promises, owning next update cadence.',
      sample: 'I acknowledge the business impact immediately without defensiveness, share what we have confirmed and ruled out so far, explain the active mitigation path, and commit to a firm 20-minute update window rather than guessing a false fix time.'
    },
    {
      id: 'iq-23', cat: 'Comms & Principles', lo: 'LO2 Principles',
      q: 'Describe a conflict between Support and Development over a recurring buggy release. How did you resolve it?',
      listen: 'Collaborate & promote visibility, Think & work holistically, data-driven shared outcomes instead of blame.',
      sample: 'Instead of escalating blame, I pulled two weeks of incident trends and customer-impact data onto one shared triage board ("Collaborate and promote visibility"). Seeing the shared business cost aligned Dev and Support on a joint KEDB workaround and two sprint-hardening stories.'
    },
    {
      id: 'iq-24', cat: 'Comms & Principles', lo: 'LO1 & LO3',
      q: 'Why does value co-creation matter when supporting enterprise SaaS customers?',
      listen: 'Value requires active partnership—clear customer responsibilities, feedback loops, and mutual alignment.',
      sample: 'A support team cannot create value in isolation. Even with a great product, customers need onboarding clarity, timely error context, and feedback loops. Treating customers as co-creators turns support from a ticket factory into a trusted reliability partner.'
    }
  ];

  /* ------------------------------------------------------------------------
     2. 6 CUSTOMER-SAFE P1 & EXECUTIVE COMMS TEMPLATES (TRACK B — ZERO JARGON)
     ------------------------------------------------------------------------ */
  const COMMS_TEMPLATES = [
    {
      id: 'cm-p1-ack',
      title: '1. P1 Initial Acknowledgment (First 10 Min)',
      tag: 'Engage • Customer-Safe',
      body: `Subject: [P1 Active] Service Disruption Investigating — {{service}}\n\nHi Team,\n\nWe are actively investigating an issue affecting {{service}}, where {{impact}}. Our Incident Response team and senior engineers have been engaged on a priority bridge.\n\nCurrent Action: {{action}}\nNext Update: We will share our next confirmed status update by {{eta}} (or sooner if service is restored).\n\nThank you for your patience while we work to restore normal service as quickly as possible.\n\nBest regards,\nApplication Support Operations`
    },
    {
      id: 'cm-p1-wa',
      title: '2. P1 Bridge Update (Workaround Applied)',
      tag: 'Incident + Problem • Update',
      body: `Subject: [P1 Update — Mitigated] {{service}} Restored via Workaround\n\nHi Team,\n\nService availability for {{service}} has been restored following an operational mitigation. Earlier, {{impact}}.\n\nWhat We Did: {{action}}\nCurrent Status: Transactions are processing normally and we are closely monitoring stability. Our Problem Management and Engineering teams are preparing a permanent fix to prevent recurrence.\nNext Update: Final stability confirmation by {{eta}}.\n\nPlease let us know immediately if your teams observe any residual issues.\n\nBest regards,\nApplication Support Operations`
    },
    {
      id: 'cm-p1-res',
      title: '3. P1 Final Resolution & Monitoring Confirmation',
      tag: 'Deliver & Support • Closure',
      body: `Subject: [RESOLVED] {{service}} Operating Normally\n\nHi Team,\n\nWe confirm that the disruption affecting {{service}} (previously causing {{impact}}) has been fully resolved and verified across all health checks.\n\nResolution Summary: {{action}}\nFollow-Up: A formal Post-Incident Review (PIR) summary with preventative actions will be shared by {{eta}}.\n\nWe sincerely apologize for the disruption to your operations and appreciate your partnership during recovery.\n\nBest regards,\nApplication Support Operations`
    },
    {
      id: 'cm-sla-wm',
      title: '4. Watermelon SLA Executive Reset Note',
      tag: 'SLM • Active Engagement',
      body: `Subject: Aligning {{service}} Service Levels Around Your Business Outcomes\n\nHi Team,\n\nWhile our infrastructure uptime reports for {{service}} met technical targets this month, your feedback clearly shows that {{impact}} impacted day-to-day user experience.\n\nNext Step: {{action}}\nI would like to schedule a 20-minute review by {{eta}} to align our SLA reporting directly around end-to-end business workflows rather than isolated server metrics.\n\nLooking forward to your input,\nApplication Support Operations`
    },
    {
      id: 'cm-emg-chg',
      title: '5. Emergency Change Stakeholder Notice',
      tag: 'Change Enablement • Expedited',
      body: `Subject: [Approved Emergency Change] Stability Patch for {{service}}\n\nHi Team,\n\nFollowing expedited risk assessment and Emergency Change Authority approval, we are deploying a targeted stability update to {{service}} to prevent recurrence of {{impact}}.\n\nPlanned Action: {{action}}\nCompletion & Verification Window: {{eta}} (with a tested rollback plan on standby).\n\nWe will notify you immediately once verification completes.\n\nBest regards,\nApplication Support Operations`
    },
    {
      id: 'cm-pir-sum',
      title: '6. Customer-Facing Post-Incident Review (PIR) Summary',
      tag: 'Continual Improvement • Executive',
      body: `Subject: Post-Incident Review Summary — {{service}}\n\nHi Team,\n\nThank you for your patience during the recent {{service}} incident.\n\n• Customer Impact: {{impact}}\n• Root Cause & Restoration: {{action}}\n• Preventative Actions & Timeline: Tracked in our Continual Improvement Register with target completion by {{eta}}.\n\nPlease reply with any questions or if you would like a live walkthrough with our engineering leads.\n\nBest regards,\nApplication Support Operations`
    }
  ];

  /* ------------------------------------------------------------------------
     3. STATE & PERSISTENCE
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;

  const ui = {
    tab: 'bank', // 'bank' | 'star' | 'comms'
    catFilter: 'All',
    search: '',
    // STAR Builder state
    activeQId: 'iq-01',
    customQ: '',
    starS: '',
    starT: '',
    starA: '',
    starR: '',
    gradeBusy: false,
    gradeCtrl: null,
    gradeOutput: '',
    gradeMeta: '',
    // Comms Lab state
    activeTmplId: 'cm-p1-ack',
    vars: {
      service: 'Enterprise Checkout API',
      impact: 'intermittent HTTP 503 errors during order submission for ~25% of users',
      action: 'applied a verified connection-pool mitigation and shifted traffic to healthy nodes',
      eta: '11:30 AM IST'
    },
    polishBusy: false,
    polishCtrl: null,
    polishOutput: '',
    polishMeta: ''
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_STATE) || '{}') || {};
      return { practiced: raw.practiced || {}, stories: raw.stories || {} };
    } catch {
      return { practiced: {}, stories: {} };
    }
  }

  function saveStore(next) {
    try { localStorage.setItem(LS_STATE, JSON.stringify(next)); } catch {}
    return next;
  }

  function togglePracticed(qId) {
    const st = loadStore();
    if (st.practiced[qId]) delete st.practiced[qId];
    else st.practiced[qId] = true;
    saveStore(st);
  }

  function loadStarDraftFor(qId) {
    const st = loadStore();
    const saved = st.stories[qId] || {};
    ui.activeQId = qId;
    ui.starS = saved.s || '';
    ui.starT = saved.t || '';
    ui.starA = saved.a || '';
    ui.starR = saved.r || '';
    ui.gradeOutput = saved.lastGrade || '';
    ui.gradeMeta = saved.lastMeta || '';
  }

  function saveCurrentStarStory() {
    const st = loadStore();
    const qObj = QUESTIONS.find((x) => x.id === ui.activeQId);
    const key = ui.activeQId === 'custom' ? ('custom-' + Date.now().toString(36)) : ui.activeQId;
    st.stories[key] = {
      q: ui.activeQId === 'custom' ? (ui.customQ.trim() || 'Custom Interview Prompt') : (qObj?.q || ''),
      s: ui.starS.trim(),
      t: ui.starT.trim(),
      a: ui.starA.trim(),
      r: ui.starR.trim(),
      lastGrade: ui.gradeOutput,
      lastMeta: ui.gradeMeta,
      updatedAt: new Date().toISOString()
    };
    if (ui.activeQId !== 'custom') st.practiced[ui.activeQId] = true;
    saveStore(st);
    activeCtx?.toast?.('💾 STAR story saved to your Interview Portfolio!');
  }

  function getProgress() {
    const st = loadStore();
    const practicedCount = QUESTIONS.filter((q) => Boolean(st.practiced[q.id])).length;
    const storiesCount = Object.keys(st.stories || {}).length;
    return {
      practiced: practicedCount,
      total: QUESTIONS.length,
      pct: Math.round((practicedCount / QUESTIONS.length) * 100),
      storiesSaved: storiesCount
    };
  }

  function renderTemplateText(tmpl) {
    return (tmpl?.body || '')
      .replace(/\{\{service\}\}/g, ui.vars.service || '[Service]')
      .replace(/\{\{impact\}\}/g, ui.vars.impact || '[Impact]')
      .replace(/\{\{action\}\}/g, ui.vars.action || '[Action]')
      .replace(/\{\{eta\}\}/g, ui.vars.eta || '[ETA]');
  }

  function exportStarPortfolioMd() {
    const st = loadStore();
    const entries = Object.entries(st.stories || {});
    const lines = [
      '# OpsCommand 360 — ITIL 4 & Application Support STAR Interview Portfolio',
      `**Generated:** ${new Date().toLocaleString()} | **Practiced Questions:** ${Object.keys(st.practiced).length}/${QUESTIONS.length} | **Saved STAR Stories:** ${entries.length}`,
      ''
    ];
    if (!entries.length) {
      lines.push('_No STAR stories saved yet. Draft stories in Part 59 → STAR Builder._');
    } else {
      entries.forEach(([, item], i) => {
        lines.push(`## ${i + 1}. ${item.q}`);
        lines.push(`- **Situation:** ${item.s || '—'}`);
        lines.push(`- **Task:** ${item.t || '—'}`);
        lines.push(`- **Action (ITIL 4):** ${item.a || '—'}`);
        lines.push(`- **Result:** ${item.r || '—'}`);
        lines.push('');
      });
    }
    const text = lines.join('\n');
    const fname = 'itil4-appsupport-star-portfolio.md';
    if (window.OpsAcadCore?.downloadFile) { window.OpsAcadCore.downloadFile(text, fname, 'text/markdown'); return; }
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fname;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  /* ------------------------------------------------------------------------
     4. LIVE OPSAI MOCK INTERVIEWER & EXECUTIVE COMMS POLISHER
     ------------------------------------------------------------------------ */
  async function runAiMockGrader() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    const qObj = QUESTIONS.find((x) => x.id === ui.activeQId);
    const promptQ = ui.activeQId === 'custom' ? ui.customQ.trim() : (qObj?.q || '');
    const draft = `Situation: ${ui.starS}\nTask: ${ui.starT}\nAction: ${ui.starA}\nResult: ${ui.starR}`.trim();
    if (!ui.starS.trim() && !ui.starA.trim()) {
      activeCtx?.toast?.('✍️ Fill in at least Situation and Action before grading.');
      return;
    }

    try { ui.gradeCtrl?.abort(); } catch {}
    ui.gradeCtrl = new AbortController();
    ui.gradeBusy = true;
    ui.gradeOutput = 'Evaluating your STAR answer on ITIL 4 precision, App Support depth & natural executive phrasing…';
    ui.gradeMeta = 'GRADING…';
    renderUI();

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 2400,
      timeoutMs: 40000,
      bypassCache: true,
      signal: ui.gradeCtrl.signal,
      prompt: `INTERVIEW QUESTION: "${promptQ}"
CANDIDATE STAR DRAFT:
${draft}

Act as a Hiring Manager for a Senior Application Support / Technical Product Specialist role AND an Accredited ITIL 4 Instructor. Respond with clean ## headings:
## 📊 Scorecard (Out of 10)
Markdown table scoring: ITIL 4 Terminology Accuracy | Application Support Depth | STAR Structure & Metrics | Natural Conversational Fluency (concise American English).
## ✨ Polished Spoken-Ready Version (60–90 Seconds)
Rewrite the candidate's story into natural, confident, conversational workplace English preserving their real facts.
## 🔍 2 Tough Follow-Up Interview Probes (with winning 1-sentence pointers)`
    });

    ui.gradeBusy = false;
    ui.gradeCtrl = null;
    ui.gradeOutput = res.text || 'Unable to grade STAR answer.';
    ui.gradeMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    if (res.ok && ui.activeQId !== 'custom') saveCurrentStarStory();
    renderUI();
  }

  async function runAiCommsPolisher() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    const tmpl = COMMS_TEMPLATES.find((t) => t.id === ui.activeTmplId) || COMMS_TEMPLATES[0];
    const draft = renderTemplateText(tmpl);

    try { ui.polishCtrl?.abort(); } catch {}
    ui.polishCtrl = new AbortController();
    ui.polishBusy = true;
    ui.polishOutput = 'Polishing into calm, empathetic, customer-safe executive English…';
    ui.polishMeta = 'POLISHING…';
    renderUI();

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 1600,
      timeoutMs: 35000,
      bypassCache: true,
      signal: ui.polishCtrl.signal,
      prompt: `Polish this Application Support customer/executive communication into natural, calm, concise American business English.
STRICT RULES: Zero internal CLI commands, zero internal Jira IDs, zero blame, crystal-clear customer impact and next-update commitment.

DRAFT:
${draft}

Output with ## headings:
## ✉️ Executive-Ready Version (Email / Status Page)
## 💬 Short Slack / Teams Broadcast (3 Lines Max)
## ✅ Comms Hygiene Check (3 quick bullets)`
    });

    ui.polishBusy = false;
    ui.polishCtrl = null;
    ui.polishOutput = res.text || 'Unable to polish communication.';
    ui.polishMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    renderUI();
  }

  /* ------------------------------------------------------------------------
     5. SCOPED STYLES (iis- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('iis-v1-styles')) return;
    const style = document.createElement('style');
    style.id = 'iis-v1-styles';
    style.textContent = `
      .iis-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); }
      .iis-tab { padding: 8px 13px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 12.5px; font-weight: 750; cursor: pointer; white-space: nowrap; }
      .iis-tab.active { background: var(--accent-gradient); color: #fff; }

      .iis-qcard { padding: 13px 14px; border-radius: 12px; background: var(--bg-elevated); border: 1.5px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px; }
      .iis-qcard.practiced { border-color: rgba(16, 185, 129, 0.55); background: rgba(16, 185, 129, 0.06); }
      .iis-signal { padding: 7px 10px; border-radius: 8px; background: rgba(14, 165, 233, 0.10); border-left: 3px solid var(--accent-primary); font-size: 12px; line-height: 1.48; }

      .iis-inp, .iis-sel, .iis-ta {
        width: 100%; box-sizing: border-box; padding: 9px 11px; border-radius: 9px;
        border: 1px solid var(--border-strong); background: var(--bg-input);
        color: var(--text-primary); font-family: var(--font-sans); font-size: 13px;
      }
      .iis-ta { min-height: 76px; resize: vertical; line-height: 1.5; }
      .iis-preview {
        padding: 13px 15px; border-radius: 11px; background: var(--bg-surface);
        border: 1.5px solid var(--border-strong); white-space: pre-wrap;
        font-size: 13px; line-height: 1.6; font-family: var(--font-sans);
      }

      @media (max-width: 767px) { .iis-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     6. RENDERERS
     ------------------------------------------------------------------------ */
  function renderUI() {
    if (!activeContainer) return;
    injectStyles();
    const prog = getProgress();
    const store = loadStore();

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">💼 Part 59: App Support &amp; ITIL 4 Interview Studio + Executive Comms Lab</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-info">PRACTICED: ${prog.practiced}/${prog.total} (${prog.pct}%)</span>
              <span class="crk-badge crk-b-ok">⭐ ${prog.storiesSaved} STAR STOR${prog.storiesSaved === 1 ? 'Y' : 'IES'}</span>
            </div>
          </div>
          <div class="crk-card-body" style="padding:10px 14px;">
            <div class="iis-tabs">
              <button type="button" class="iis-tab ${ui.tab === 'bank'  ? 'active' : ''}" data-iis-tab="bank">🎤 24 Interview Qs</button>
              <button type="button" class="iis-tab ${ui.tab === 'star'  ? 'active' : ''}" data-iis-tab="star">⭐ STAR Builder &amp; AI Grader</button>
              <button type="button" class="iis-tab ${ui.tab === 'comms' ? 'active' : ''}" data-iis-tab="comms">📣 P1 Executive Comms Lab (6)</button>
            </div>
          </div>
        </section>

        ${ui.tab === 'bank'  ? renderBankHtml(store) : ''}
        ${ui.tab === 'star'  ? renderStarHtml(store) : ''}
        ${ui.tab === 'comms' ? renderCommsHtml() : ''}
      </div>
    `;

    if (ui.tab === 'star' && ui.gradeOutput) {
      const el = activeContainer.querySelector('#iisGradeOut');
      if (el) {
        if (!ui.gradeBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(el, ui.gradeOutput);
        else { el.style.whiteSpace = 'pre-wrap'; el.textContent = ui.gradeOutput; }
      }
    }
    if (ui.tab === 'comms' && ui.polishOutput) {
      const el = activeContainer.querySelector('#iisPolishOut');
      if (el) {
        if (!ui.polishBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(el, ui.polishOutput);
        else { el.style.whiteSpace = 'pre-wrap'; el.textContent = ui.polishOutput; }
      }
    }

    wireEvents();
  }

  function renderBankHtml(store) {
    const cats = ['All', 'Incident & Outages', 'Problem & RCA', 'Change & CI/CD', 'SLA & Value', 'Comms & Principles'];
    const qLow = ui.search.trim().toLowerCase();
    const list = QUESTIONS.filter((item) => {
      if (ui.catFilter !== 'All' && item.cat !== ui.catFilter) return false;
      if (!qLow) return true;
      return `${item.q} ${item.listen} ${item.sample} ${item.lo}`.toLowerCase().includes(qLow);
    });

    return `
      <section class="crk-card">
        <div class="crk-card-body">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <input type="search" id="iisSearchInp" class="iis-inp" style="flex:1;min-width:200px;" value="${esc(ui.search)}" placeholder="Search interview prompts (swarming, watermelon SLA, KEDB, CI/CD, P1 ETA)..." />
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${cats.map((c) => `<button type="button" class="crk-btn ${ui.catFilter === c ? 'primary' : ''}" style="padding:5px 9px;font-size:11px;" data-iis-cat="${esc(c)}">${esc(c)}</button>`).join('')}
            </div>
          </div>

          <div class="crk-grid-2">
            ${list.map((item) => {
              const done = Boolean(store.practiced[item.id]);
              const hasStar = Boolean(store.stories[item.id]);
              return `
                <div class="iis-qcard ${done ? 'practiced' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;flex-wrap:wrap;">
                    <div style="display:flex;gap:5px;flex-wrap:wrap;">
                      <span class="crk-badge crk-b-info">${esc(item.cat)}</span>
                      <span class="crk-badge crk-b-muted">${esc(item.lo)}</span>
                      ${hasStar ? `<span class="crk-badge crk-b-ok">⭐ STAR SAVED</span>` : ''}
                    </div>
                    <div style="display:flex;gap:4px;">
                      <button type="button" class="crk-btn" style="padding:3px 7px;font-size:11px;" data-iis-leitner="${item.id}" title="Send to Part 52 Leitner">+ 🧠</button>
                      <button type="button" class="crk-btn ${done ? 'ok' : ''}" style="padding:3px 7px;font-size:11px;" data-iis-done="${item.id}">${done ? '✓ Practiced' : 'Mark Done'}</button>
                    </div>
                  </div>
                  <strong style="font-size:13.5px;line-height:1.45;">${esc(item.q)}</strong>
                  <div class="iis-signal"><strong>Hiring Manager Signal:</strong> ${esc(item.listen)}</div>
                  <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.55;"><strong>Sample 60s Answer:</strong> ${esc(item.sample)}</div>
                  <div style="margin-top:auto;padding-top:4px;">
                    <button type="button" class="crk-btn primary" style="padding:5px 10px;font-size:11.5px;" data-iis-star="${item.id}">✍️ Draft My STAR Story &amp; Grade →</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderStarHtml(store) {
    const savedKeys = Object.keys(store.stories || {});
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>⭐ STAR Story Builder &amp; Live AI Mock Interview Grader</span>
          <button type="button" class="crk-btn" style="padding:5px 10px;font-size:11.5px;" id="iisExportStarBtn">⬇ Export STAR Portfolio (.md)</button>
        </div>
        <div class="crk-card-body">
          <div style="display:flex;flex-direction:column;gap:8px;">
            <label style="font-size:12px;font-weight:750;color:var(--text-secondary);">Select Interview Question (or pick Custom):</label>
            <select id="iisQSel" class="iis-sel">
              ${QUESTIONS.map((q) => `<option value="${q.id}" ${ui.activeQId === q.id ? 'selected' : ''}>[${q.cat}] ${esc(q.q)}</option>`).join('')}
              <option value="custom" ${ui.activeQId === 'custom' ? 'selected' : ''}>+ Custom Interview Question…</option>
            </select>
            ${ui.activeQId === 'custom' ? `<input type="text" id="iisCustomQInp" class="iis-inp" value="${esc(ui.customQ)}" placeholder="Enter your custom Application Support / ITIL 4 interview question..." />` : ''}
          </div>

          <div class="crk-grid-2">
            <div>
              <label style="display:block;font-size:12px;font-weight:750;margin-bottom:4px;">S — Situation (Context, System &amp; Business Impact)</label>
              <textarea id="iisStarS" class="iis-ta" placeholder="e.g., During peak Friday payroll, our Checkout API spiked to 35% HTTP 503 errors affecting 60 enterprise stores...">${esc(ui.starS)}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:750;margin-bottom:4px;">T — Task (Your Specific Ownership &amp; Goal)</label>
              <textarea id="iisStarT" class="iis-ta" placeholder="e.g., As the L2 Application Support lead on shift, I owned rapid restoration and 30-minute executive updates...">${esc(ui.starT)}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:750;margin-bottom:4px;">A — Action (Exact ITIL 4 Practices &amp; Technical Steps)</label>
              <textarea id="iisStarA" class="iis-ta" placeholder="e.g., Invoked Major Incident swarming, checked CMDB dependencies, applied KEDB pool workaround, then partnered on an Emergency Change...">${esc(ui.starA)}</textarea>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:750;margin-bottom:4px;">R — Result (Quantified MTTR, CSAT or Preventative Outcome)</label>
              <textarea id="iisStarR" class="iis-ta" placeholder="e.g., Restored checkout in 14 minutes (down from 75m baseline), kept CSAT at 94%, and logged 3 CI actions in our CIR...">${esc(ui.starR)}</textarea>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="crk-btn ok" id="iisSaveStarBtn">💾 Save STAR Story</button>
            ${ui.gradeBusy
              ? `<button type="button" class="crk-btn danger" id="iisGradeCancelBtn">⏹ Cancel Grader</button>`
              : `<button type="button" class="crk-btn primary" id="iisGradeBtn">✨ Grade &amp; Polish Spoken Answer (AI)</button>`}
            ${ui.gradeMeta ? `<span class="crk-badge crk-b-info" style="margin-left:auto;">${esc(ui.gradeMeta)}</span>` : ''}
          </div>

          ${ui.gradeOutput ? `<div id="iisGradeOut" style="padding:14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--accent-primary);"></div>` : ''}

          ${savedKeys.length ? `
            <div style="padding-top:6px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
              <strong style="font-size:12.5px;">📚 Saved STAR Stories (${savedKeys.length}):</strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${savedKeys.map((k) => `<button type="button" class="crk-btn" style="padding:4px 9px;font-size:11px;" data-iis-loadstar="${esc(k)}">⭐ ${esc((store.stories[k]?.q || k).slice(0, 48))}…</button>`).join('')}
              </div>
            </div>
          ` : ''}
        </div>
      </section>
    `;
  }

  function renderCommsHtml() {
    const tmpl = COMMS_TEMPLATES.find((t) => t.id === ui.activeTmplId) || COMMS_TEMPLATES[0];
    const rendered = renderTemplateText(tmpl);

    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>📣 Customer-Safe P1 &amp; Executive Comms Lab (Zero Internal Jargon)</span>
          <span class="crk-badge crk-b-ok">${esc(tmpl.tag)}</span>
        </div>
        <div class="crk-card-body">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${COMMS_TEMPLATES.map((t) => `<button type="button" class="crk-btn ${ui.activeTmplId === t.id ? 'primary' : ''}" style="padding:5px 10px;font-size:11.5px;" data-iis-tmpl="${t.id}">${esc(t.title)}</button>`).join('')}
          </div>

          <div class="crk-grid-2">
            <div><label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:3px;">Service / Application Name</label><input type="text" class="iis-inp" data-iis-var="service" value="${esc(ui.vars.service)}" /></div>
            <div><label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:3px;">Next Update / Target ETA</label><input type="text" class="iis-inp" data-iis-var="eta" value="${esc(ui.vars.eta)}" /></div>
            <div><label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:3px;">Customer-Facing Business Impact</label><input type="text" class="iis-inp" data-iis-var="impact" value="${esc(ui.vars.impact)}" /></div>
            <div><label style="display:block;font-size:11.5px;font-weight:700;margin-bottom:3px;">Active Mitigation / Resolution Action</label><input type="text" class="iis-inp" data-iis-var="action" value="${esc(ui.vars.action)}" /></div>
          </div>

          <div class="iis-preview" id="iisCommsPreview">${esc(rendered)}</div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="crk-btn primary" id="iisCopyCommsBtn">📋 Copy Ready-to-Send Update</button>
            ${ui.polishBusy
              ? `<button type="button" class="crk-btn danger" id="iisPolishCancelBtn">⏹ Cancel Polish</button>`
              : `<button type="button" class="crk-btn ok" id="iisPolishBtn">✨ AI Executive Tone Polisher</button>`}
            ${ui.polishMeta ? `<span class="crk-badge crk-b-info" style="margin-left:auto;">${esc(ui.polishMeta)}</span>` : ''}
          </div>

          ${ui.polishOutput ? `<div id="iisPolishOut" style="padding:14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--accent-primary);"></div>` : ''}
        </div>
      </section>
    `;
  }

  function wireEvents() {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-iis-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.tab = b.dataset.iisTab; renderUI(); });
    });

    // Tab 1: Bank
    q('iisSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI();
      const el = activeContainer?.querySelector('#iisSearchInp');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
    });
    activeContainer.querySelectorAll('[data-iis-cat]').forEach((b) => b.addEventListener('click', () => { ui.catFilter = b.dataset.iisCat; renderUI(); }));
    activeContainer.querySelectorAll('[data-iis-done]').forEach((b) => b.addEventListener('click', () => { togglePracticed(b.dataset.iisDone); renderUI(); }));
    activeContainer.querySelectorAll('[data-iis-leitner]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = QUESTIONS.find((x) => x.id === b.dataset.iisLeitner);
        if (!item || !window.OpsExamEngine?.queueLeitnerCard) { activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.'); return; }
        window.OpsExamEngine.queueLeitnerCard({ id: item.id, domain: `Interview • ${item.cat}`, stem: item.q, options: [item.sample], answerIndex: 0, rationale: `Hiring Signal: ${item.listen}` }, 'itil4');
        activeCtx?.toast?.('🧠 Added interview Q&A to Part 52 Leitner Box 1!');
      });
    });
    activeContainer.querySelectorAll('[data-iis-star]').forEach((b) => {
      b.addEventListener('click', () => { loadStarDraftFor(b.dataset.iisStar); ui.tab = 'star'; renderUI(); });
    });

    // Tab 2: STAR Builder
    q('iisQSel')?.addEventListener('change', (e) => {
      if (e.target.value === 'custom') { ui.activeQId = 'custom'; ui.starS = ui.starT = ui.starA = ui.starR = ''; ui.gradeOutput = ''; }
      else loadStarDraftFor(e.target.value);
      renderUI();
    });
    q('iisCustomQInp')?.addEventListener('input', (e) => { ui.customQ = e.target.value; });
    q('iisStarS')?.addEventListener('input', (e) => { ui.starS = e.target.value; });
    q('iisStarT')?.addEventListener('input', (e) => { ui.starT = e.target.value; });
    q('iisStarA')?.addEventListener('input', (e) => { ui.starA = e.target.value; });
    q('iisStarR')?.addEventListener('input', (e) => { ui.starR = e.target.value; });
    q('iisSaveStarBtn')?.addEventListener('click', () => { saveCurrentStarStory(); renderUI(); });
    q('iisGradeBtn')?.addEventListener('click', runAiMockGrader);
    q('iisGradeCancelBtn')?.addEventListener('click', () => { try { ui.gradeCtrl?.abort(); } catch {} });
    q('iisExportStarBtn')?.addEventListener('click', () => { exportStarPortfolioMd(); activeCtx?.toast?.('⬇ Exported STAR Portfolio (.md)!'); });
    activeContainer.querySelectorAll('[data-iis-loadstar]').forEach((b) => {
      b.addEventListener('click', () => {
        const key = b.dataset.iisLoadstar;
        if (QUESTIONS.some((x) => x.id === key)) loadStarDraftFor(key);
        else {
          const item = loadStore().stories[key];
          if (item) { ui.activeQId = 'custom'; ui.customQ = item.q; ui.starS = item.s; ui.starT = item.t; ui.starA = item.a; ui.starR = item.r; ui.gradeOutput = item.lastGrade || ''; }
        }
        renderUI();
      });
    });

    // Tab 3: Comms Lab
    activeContainer.querySelectorAll('[data-iis-tmpl]').forEach((b) => {
      b.addEventListener('click', () => { ui.activeTmplId = b.dataset.iisTmpl; ui.polishOutput = ''; renderUI(); });
    });
    activeContainer.querySelectorAll('[data-iis-var]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        ui.vars[inp.dataset.iisVar] = e.target.value;
        const tmpl = COMMS_TEMPLATES.find((t) => t.id === ui.activeTmplId) || COMMS_TEMPLATES[0];
        const pre = activeContainer?.querySelector('#iisCommsPreview');
        if (pre) pre.textContent = renderTemplateText(tmpl);
      });
    });
    q('iisCopyCommsBtn')?.addEventListener('click', () => {
      const tmpl = COMMS_TEMPLATES.find((t) => t.id === ui.activeTmplId) || COMMS_TEMPLATES[0];
      navigator.clipboard?.writeText(renderTemplateText(tmpl));
      activeCtx?.toast?.('📋 Copied customer-safe executive update!');
    });
    q('iisPolishBtn')?.addEventListener('click', runAiCommsPolisher);
    q('iisPolishCancelBtn')?.addEventListener('click', () => { try { ui.polishCtrl?.abort(); } catch {} });
  }

  /* ------------------------------------------------------------------------
     7. PUBLIC API & MODULE REGISTRATION (PART 59 UNDER HUB 9)
     ------------------------------------------------------------------------ */
  window.OpsITIL4InterviewStudio = {
    version: '1.0-itil4-interview',
    counts: { questions: QUESTIONS.length, commsTemplates: COMMS_TEMPLATES.length },
    getProgress
  };

  const meta = {
    part: '59',
    id: MODULE_ID,
    file: 'cert-itil4-interview-studio.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '💼',
    name: 'App Support Interview & Comms Lab',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: '24 ITIL 4 + App Support interview Qs, STAR Story Builder, AI Mock Grader & 6 P1 Executive Comms templates.'
  };

  const impl = {
    mount(container, ctx) { activeContainer = container; activeCtx = ctx; renderUI(); },
    unmount() { try { ui.gradeCtrl?.abort(); } catch {} try { ui.polishCtrl?.abort(); } catch {} activeContainer = null; activeCtx = null; }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();