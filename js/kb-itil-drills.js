/* ==========================================================================
   PART 44: OpsCommand 360 — ITIL v4 & De-Escalation Lab (Hub 7: 4/5)
   File: js/kb-itil-drills.js
   Exposes: window.OpsDrills (De-Escalation Grader, ITIL v4 Quiz & Detox Lab)
   Registers: OpsModules.register('kb-itil-drills', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '44')?.id) ||
    'kb-itil-drills';
  const VAULT_NS = 'kb_itil_drills';

  /* ------------------------------------------------------------------------
     1. DE-ESCALATION PERSONAS, ITIL v4 QUESTION BANK & PHRASE DETOX DECK
     ------------------------------------------------------------------------ */
  const DEESCALATION_SCENARIOS = [
    {
      id: 'DE-01',
      account: 'Acme FinTech Corp ($420k ARR)',
      persona: 'Priya Nair — VP of Payments',
      channel: 'P0 Case #00491822 + Exec Slack',
      heat: 'CRITICAL',
      incoming: '"This is the second time this quarter settlement webhooks have timed out with HTTP 504! Our merchant payouts are delayed, our CFO is asking questions, and I want an immediate answer on whether we lost payment events and how much SLA credit you owe us!"',
      context: 'Internal Truth: Rollback to v4.12.2 / kill-switch is underway (`CHG-3001`), latency is dropping, and 100% of failed events are safely buffered in the retry queue (zero data loss). Do NOT expose internal flags, ArgoCD commands, or Jira keys.',
      roughDraft: 'Hi Priya, please calm down. We already told you this is a HikariPool-1 bug in ENG-4419 and we are running argocd rollback right now. As per our policy, SLA credits are handled by billing after the month ends, not support. Please wait until we finish.',
      modelReply: 'Hi Priya,\n\nI completely understand how critical merchant payout timeliness is for your team and CFO, and I apologize for the disruption caused by these webhook timeouts.\n\nFirst, to reassure you directly: zero payment events have been lost. Every affected webhook is safely persisted in our durable retry queue and is replaying automatically with deduplication.\n\nOur Incident Command and SRE teams have isolated the cause and are applying a mitigation right now—delivery latency is already recovering. I am personally staying on this case and will send you a confirmed status update within 15 minutes (by 10:45 PM IST). Once stability is verified, I will also coordinate directly with your Account Manager on our SLA review and post-incident report.\n\nWarm regards,\nDayanidhi'
    },
    {
      id: 'DE-02',
      account: 'Kinetix Health Systems ($365k ARR)',
      persona: 'Dr. Elena Rostova — Chief Information Officer',
      channel: 'P1 Case #00491825',
      heat: 'CRITICAL',
      incoming: '"Forty-two newly hired ER clinicians cannot log into OpsCommand on their first shift because of an Okta 401 redirect loop! Your support team asked for browser screenshots 20 minutes ago — this is unacceptable in a hospital environment!"',
      context: 'Internal Truth: `v3.9.1` enforced strict `EmailAddress` SAML NameID format, rejecting Okta SCIM `unspecified` assertions. Compatibility mode can be enabled immediately on their tenant, or their Okta Admin can set Name ID Format to EmailAddress.',
      roughDraft: 'Actually, your Okta admin configured the SAML NameID wrong as unspecified instead of EmailAddress. Our system is working as designed after v3.9.1 (ENG-4398). You need to fix your Okta settings and clear cache.',
      modelReply: 'Hi Dr. Rostova,\n\nI sincerely apologize for the delay and the friction this is causing for your ER clinical onboarding shift. Getting your 42 clinicians logged in immediately is my top priority right now.\n\nWe have identified the exact cause: newly provisioned Okta logins are hitting a SAML NameID format mismatch (`Unspecified` vs. `EmailAddress`). To unblock your team immediately without waiting on an Okta configuration change, we can enable compatibility mode on your tenant right now—or your Okta Admin can switch Name ID Format to **EmailAddress** under Applications → OpsCommand → Sign On.\n\nI have already initiated compatibility restoration for Kinetix Health and will confirm live login success with your IT lead within 10 minutes. Thank you for flagging this directly.\n\nBest regards,\nBhavana'
    },
    {
      id: 'DE-03',
      account: 'Nordic Freight Group ($290k ARR — Renewal in 49d)',
      persona: 'Henrik Lindqvist — Head of Operations',
      channel: 'P1 Case #00491764',
      heat: 'HIGH',
      incoming: '"Every time our finance team exports our 185,000-row annual UTF-8 report, your platform throws a 502 Bad Gateway! Our external audit starts tomorrow morning and frankly, if reporting breaks like this, we are reconsidering our January renewal."',
      context: 'Internal Truth: Large exports >150k rows hit memory limits; permanent streaming fix ships tonight at 22:00 IST. Immediate verified workaround: split into 30-day date ranges (<80k rows/file) preserving full UTF-8 Excel formatting—or offer to generate the split files for them.',
      roughDraft: 'Sorry about that, the sf-sync-export pod is getting OOMKilled (Exit 137) on rds-pg-primary because you exported too many rows at once. Just download smaller files until our dev team pushes CHG-3003 tonight.',
      modelReply: 'Hi Henrik,\n\nThank you for letting us know how tight your external audit deadline is tomorrow—I completely understand your frustration and want to make sure your finance team has the exact UTF-8 files they need today.\n\nWe have identified why exports above 150,000 rows are timing out, and a permanent streaming export upgrade is scheduled to deploy tonight. To unblock your audit immediately, splitting the report into 30-day date windows (under 80,000 rows per file) completes cleanly with full Nordic UTF-8 Excel formatting.\n\nEven better: if you confirm the exact date range, I am happy to generate and securely deliver the split audit files to you within the next 30 minutes, and I will follow up tomorrow morning once the permanent streaming upgrade is verified on your account.\n\nBest regards,\nMisba'
    },
    {
      id: 'DE-04',
      account: 'Heritage Bancorp ($310k ARR)',
      persona: 'Rohan Kulkarni — Chief Information Security Officer',
      channel: 'Security Escalation + Case #00491795',
      heat: 'HIGH',
      incoming: '"Our threat intel desk just saw CISA KEV CVE-2026-31842 for Envoy HTTP/2. Tell me straight: were Heritage Bancorp APIs compromised, and why haven\'t we received a written patch attestation yet?"',
      context: 'Internal Truth: Active AWS WAF rate controls + HTTP/2 stream limits blocked all exploitation vectors; zero customer data exposure occurred. Zero-downtime Envoy 1.31.4 patch ships inside our 24h Critical SLA and a CycloneDX VEX attestation is ready.',
      roughDraft: 'No worries Rohan, we aren\'t hacked. Our BOM-02 Envoy node drifted to maxConcurrentStreams=1000 earlier but we put AWS WAF in front of it. We\'ll patch Envoy 1.31.4 soon so you don\'t need to worry.',
      modelReply: 'Hi Rohan,\n\nThank you for reaching out directly—I appreciate the urgency for Heritage Bancorp\'s security governance review.\n\nTo answer your core question clearly: **there has been zero compromise and zero customer data exposure** on Heritage Bancorp\'s tenant. Our edge security layer enforces active WAF and HTTP/2 stream-rate protections that fully mitigate the CVE-2026-31842 vector.\n\nIn parallel, our engineering team is deploying the patched Envoy 1.31.4 release well within our 24-hour Critical Security SLA. I am attaching our formal Security Trust Bulletin today and will send your signed CycloneDX VEX patch attestation by 11:00 AM IST tomorrow once the final region verification completes.\n\nSincerely,\nDayanidhi'
    },
    {
      id: 'DE-05',
      account: 'CloudScale Retail ($245k ARR)',
      persona: 'Marcus Vance — Director of Platform',
      channel: 'P2 Case #00491814',
      heat: 'MEDIUM',
      incoming: '"Your API is rejecting our holiday inventory sync with HTTP 429 errors right in the middle of our Q4 flash sale! Why are you throttling a paying Premier Plus customer without warning?"',
      context: 'Internal Truth: Traffic surged to 488 RPM vs their 120 RPM default ceiling. Temporary 500 RPM burst quota upgrade is approved via Service Catalog (`CAT-02`) and takes effect within 15 minutes; recommend exponential backoff honoring `Retry-After`.',
      roughDraft: 'Per our API docs, your tier is capped at 120 RPM on redis-rl-bom-01 so HTTP 429 is expected behavior when you send 488 RPM. You should have told us before your flash sale.',
      modelReply: 'Hi Marcus,\n\nI understand how critical uninterrupted inventory sync is during your Q4 flash sale, and I want to get your traffic flowing smoothly right away.\n\nYour batch sync burst reached ~488 requests/minute, which triggered our standard 120 RPM protective ceiling. To support your live sale immediately, I have already initiated a **temporary 500 RPM burst quota increase** for CloudScale Retail—this will take effect within 15 minutes and I will confirm directly once 429 responses drop to zero.\n\nAfter your sale stabilizes, I would also be glad to share a quick 5-line `Retry-After` exponential backoff snippet with your engineering team and review permanent burst headroom ahead of your next peak event.\n\nBest regards,\nMisba'
    }
  ];

  const ITIL_QUESTIONS = [
    {
      id: 'ITIL-01',
      topic: 'Incident & Problem',
      question: 'After rolling back svc-webhook-dispatcher v4.12.3 to restore service, what is the primary ITIL v4 distinction between the closed Incident and the open Problem record?',
      options: [
        'Incident Management restores normal service operation as quickly as possible; Problem Management investigates the underlying root cause and prevents recurrence.',
        'Incidents are always handled by L1 while Problems are only handled by external vendors.',
        'Problems must be fully resolved before an Incident is allowed to be mitigated.',
        'There is no distinction—Problem is simply a P0 Incident that lasts over 4 hours.'
      ],
      correct: 0,
      rationale: 'ITIL v4 separates rapid service restoration (Incident Management — Part 07/28) from root-cause elimination, workarounds, and CAPA guardrails (Problem Management — Part 24).'
    },
    {
      id: 'ITIL-02',
      topic: 'Incident & Problem',
      question: 'When does a Problem record officially become a "Known Error" stored in the KEDB (Part 25)?',
      options: [
        'Only after the permanent code fix has been deployed to 100% of production regions.',
        'Once initial root-cause analysis is complete and a documented workaround or permanent-fix path exists—even if the permanent fix is not yet deployed.',
        'Immediately when the very first customer ticket arrives.',
        'Only after three separate Major Incidents occur on the same service.'
      ],
      correct: 1,
      rationale: 'A Known Error is a problem that has been analyzed (root cause identified) and has a documented workaround or fix status, allowing L1/L2 teams to deflect repeat tickets rapidly.'
    },
    {
      id: 'ITIL-03',
      topic: 'Change & CAB',
      question: 'Which ITIL v4 Change type is pre-authorized, low-risk, well-understood, and follows a repeatable procedure without waiting for a weekly CAB meeting?',
      options: [
        'Normal Change',
        'Emergency Change (ECAB)',
        'Standard Change',
        'Unplanned Drift Change'
      ],
      correct: 2,
      rationale: 'Standard Changes (like Part 26 STD-01 SSL rotation or STD-03 API quota bumps) are pre-authorized once and instantiated on demand with zero CAB delay.'
    },
    {
      id: 'ITIL-04',
      topic: 'Change & CAB',
      question: 'A Growth PM wants to deploy a non-critical feature release to `svc-webhook-dispatcher` while its 30-day SLO error budget sits at 18% (Feature Freeze). What should CAB decide?',
      options: [
        'Approve it during peak afternoon traffic since unit tests passed.',
        'Defer or reject the non-critical feature release until error budget recovers, allowing only reliability/security hotfixes.',
        'Reclassify the feature as an Emergency Change so it skips testing.',
        'Turn off Datadog alerting during the rollout so SLOs stay green.'
      ],
      correct: 1,
      rationale: 'SRE Error Budget policies (Part 21) and ITIL Change Enablement (Part 26) protect customer reliability by freezing non-essential feature releases when error budgets drop below threshold.'
    },
    {
      id: 'ITIL-05',
      topic: 'Guiding Principles',
      question: 'Which ITIL v4 Guiding Principle warns against blaming individuals during a Post-Incident Review and instead promotes open visibility into systemic gaps?',
      options: [
        'Collaborate and Promote Visibility',
        'Keep It Simple and Practical',
        'Optimize and Automate',
        'Focus on Value'
      ],
      correct: 0,
      rationale: '"Collaborate and Promote Visibility" underpins blameless PIRs (Part 28), shared shift handovers (Part 37), and transparent customer status updates.'
    },
    {
      id: 'ITIL-06',
      topic: 'SLA & Continual Improvement',
      question: 'Your dashboard shows 99.1% SLA attainment (Green), yet two Enterprise accounts threaten churn due to 6-hop L2↔L3 ping-pong delays. What ITIL v4 concept describes this trap?',
      options: [
        'Shift-Left Deflection',
        'The Watermelon SLA Effect (Green on the outside, Red on the inside)',
        'Service Value Chain Saturation',
        'Zero-Touch Automation'
      ],
      correct: 1,
      rationale: 'The "Watermelon SLA Effect" occurs when internal vanity metrics look green while real customer experience (ping-pong, reopens, frustration) is red—solved by pairing SLAs with Part 36 QA and Part 39 Backlog Grooming.'
    },
    {
      id: 'ITIL-07',
      topic: 'Guiding Principles',
      question: 'Before automating a messy L2 ticket triage workflow in Part 47, which ITIL v4 Guiding Principle should you apply FIRST?',
      options: [
        'Automate everything immediately and clean up exceptions later.',
        'Optimize and Automate — simplify and streamline the process before applying automation.',
        'Start from scratch and discard all existing KEDB records.',
        'Route every ticket directly to L3 Engineering.'
      ],
      correct: 1,
      rationale: 'Automating a broken or noisy process just makes mistakes happen faster. Always optimize the workflow before automating it.'
    },
    {
      id: 'ITIL-08',
      topic: 'Change & CAB',
      question: 'During a P0 outage, an Emergency Change (ECAB) is required to restore production. Which statement is TRUE under ITIL v4?',
      options: [
        'Emergency Changes require zero documentation and no backout plan.',
        'Emergency Changes are assessed and authorized rapidly by a smaller ECAB authority, and full testing/documentation may be streamlined or completed retrospectively—never skipped completely.',
        'Emergency Changes must wait 72 hours for full executive sign-off.',
        'Emergency Changes cannot be linked to a Major Incident.'
      ],
      correct: 1,
      rationale: 'ECAB accelerates authorization speed without abandoning risk awareness, backout readiness, or post-implementation audit logging.'
    },
    {
      id: 'ITIL-09',
      topic: 'Incident & Problem',
      question: 'A P1 healthcare customer has been waiting 18 minutes while an L2 specialist reproduces a bug locally on a test laptop. What is the right SLA Pacing habit?',
      options: [
        'Stay silent until the exact root cause is 100% proven, even if it takes 2 hours.',
        'Send a concise holding update before deep repro confirming active ownership, what is being tested, and an explicit next-update ETA.',
        'Close the ticket as "Cannot Reproduce" after 10 minutes.',
        'Transfer the ticket to another queue to reset the response clock.'
      ],
      correct: 1,
      rationale: 'Proactive holding updates with explicit next-check ETAs protect Customer Trust and directly eliminate SLA Pacing QA deductions (Part 36).'
    },
    {
      id: 'ITIL-10',
      topic: 'SLA & Continual Improvement',
      question: 'In ITIL v4, what are the 4 Dimensions of Service Management that must be balanced when rolling out a new support tool or process?',
      options: [
        'Hardware, Software, Network, and Cloud',
        'Organizations & People; Information & Technology; Partners & Suppliers; Value Streams & Processes',
        'P0, P1, P2, and P3',
        'Detect, Respond, Mitigate, and Close'
      ],
      correct: 1,
      rationale: 'Balancing all four dimensions prevents technology-only rollouts from failing due to missing training (People), vendor contracts (Partners), or broken handoffs (Processes).'
    },
    {
      id: 'ITIL-11',
      topic: 'Guiding Principles',
      question: 'Why does OpsCommand 360 separate Internal SRE SOPs (Track A) from Customer Help Center KBs (Track B) in Part 41?',
      options: [
        'To prevent leaking internal CLI commands, infra hostnames, Jira IDs, and security controls while keeping both audiences synchronized from one source.',
        'Because customers prefer reading raw Kubernetes YAML manifests.',
        'To double the number of articles for vanity metrics.',
        'Because internal engineers should not read customer documentation.'
      ],
      correct: 0,
      rationale: 'Dual-Track Knowledge protects security hygiene (Part 05/36) while enabling fast internal remediation and empathetic customer self-service deflection.'
    },
    {
      id: 'ITIL-12',
      topic: 'SLA & Continual Improvement',
      question: 'A customer replies to a P3 ticket after 2 weeks of silence, and the team wants to reduce chronic backlog aging cleanly. Which approach follows ITIL v4 best practice?',
      options: [
        'Silently auto-close Waiting-on-Customer tickets after 24 hours with no notice.',
        'Use a transparent, empathetic 3-Strike follow-up cadence (check-in → 48h notice → polite close with 1-reply reopen assurance).',
        'Leave inactive tickets open forever so customers never see a closure email.',
        'Delete old tickets from Salesforce before the QBR.'
      ],
      correct: 1,
      rationale: 'A transparent 3-Strike cadence (Part 39) keeps backlogs clean and accurate while respecting the customer with effortless reopening.'
    }
  ];

  const DETOX_CARDS = [
    { id: 'DTX-01', category: 'Empathy',      toxic: '"Please calm down, we are working on it."',                      reframe: '"I completely understand how urgent this is for your team—I am personally staying on this until it is resolved."', why: 'Telling a stressed executive to "calm down" escalates frustration immediately; validating impact lowers tension.' },
    { id: 'DTX-02', category: 'Blame-Free',   toxic: '"Actually, you configured your Okta SAML settings wrong."',       reframe: '"We spotted a SAML NameID format mismatch (`Unspecified` vs. `EmailAddress`)—here is the 2-minute setting update to fix it."', why: 'Eliminating "actually" and "you did it wrong" keeps focus on solving the problem together.' },
    { id: 'DTX-03', category: 'Ownership',    toxic: '"I am just L2 Support; Engineering hasn\'t replied to my Jira."', reframe: '"I am partnering directly with our Engineering Lead on this fix and will bring you our next confirmed update by 4:30 PM IST."', why: 'Customers experience one unified company—never expose internal silos or pass the buck.' },
    { id: 'DTX-04', category: 'Policy',       toxic: '"That\'s against our policy—we can\'t give SLA credits here."',   reframe: '"Right now my focus is restoring 100% stability; once verified, I will connect directly with your Account Manager on the SLA review."', why: 'Lead with what you CAN do rather than hiding behind rigid "policy" walls.' },
    { id: 'DTX-05', category: 'Transparency', toxic: '"It\'s a known bug and we have no ETA."',                         reframe: '"Our team has confirmed this as a known issue; while engineering finalizes the permanent release, this verified workaround unblocks you today."', why: 'Pair known defects with an immediate workaround and a clear follow-up checkpoint.' },
    { id: 'DTX-06', category: 'Security',     toxic: '"We ran `argocd rollback` on BOM-02 after `ENG-4419` broke."',    reframe: '"We rolled back a recent configuration update to restore full service throughput, and zero customer data was impacted."', why: 'Never leak internal CLI commands, PoP/host names, or internal Jira IDs in customer channels.' },
    { id: 'DTX-07', category: 'Pacing',       toxic: '"Per my last email, please read the documentation link."',        reframe: '"To make this faster, I pulled the two exact configuration steps below—let me know if you\'d like to walk through them on a quick call."', why: '"Per my last email" reads as passive-aggressive; extract the exact steps directly.' },
    { id: 'DTX-08', category: 'Clarity',      toxic: '"The pod got OOMKilled Exit 137 because your query is too big."', reframe: '"Exports above 150k rows currently hit a memory ceiling—splitting into 30-day windows completes cleanly until our streaming upgrade lands tonight."', why: 'Translate container jargon into clear customer impact and a concrete path forward.' }
  ];

  // Defensive / toxic phrases flagged by the deterministic De-Escalation Grader & Detoxer
  const RED_FLAG_PHRASES = [
    { re: /\bcalm down\b|\brelax\b/i,               note: 'Telling a customer to "calm down" escalates tension.' },
    { re: /\bper my last\b|\bas i already said\b/i, note: 'Sounds passive-aggressive; restate the helpful step directly.' },
    { re: /\bnot our fault\b|\byou configured\b|\byour fault\b|\bactually,\b/i, note: 'Defensive/blame phrasing—focus on shared resolution instead.' },
    { re: /\bour policy\b|\bagainst policy\b|\bnothing we can do\b/i, note: 'Avoid hiding behind "policy"; lead with what you CAN do.' },
    { re: /\bno eta\b|\bjust l2\b|\bengineering hasn't replied\b/i, note: 'Exposes internal silos or leaves the customer without a next check-in.' }
  ];

  /* ------------------------------------------------------------------------
     2. SEEDED PROGRESS & HOISTED STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  function buildSeedHistory() {
    const now = Date.now();
    const hr = 3600 * 1000;
    return [
      { id: 'LAB-301', kind: 'De-Escalation', trainee: 'Bhavana',   ref: 'DE-02 (Kinetix Health)', score: 96, verdict: 'EXEC READY', at: new Date(now - 4 * hr).toISOString() },
      { id: 'LAB-302', kind: 'ITIL v4 Exam',  trainee: 'Misba',     ref: '12-Question Full Drill', score: 92, verdict: 'CERTIFIED',  at: new Date(now - 9 * hr).toISOString() },
      { id: 'LAB-303', kind: 'De-Escalation', trainee: 'Dayanidhi', ref: 'DE-01 (Acme FinTech)',   score: 98, verdict: 'EXEC READY', at: new Date(now - 14 * hr).toISOString() },
      { id: 'LAB-304', kind: 'De-Escalation', trainee: 'Misba',     ref: 'DE-03 (Nordic Freight)', score: 90, verdict: 'EXEC READY', at: new Date(now - 22 * hr).toISOString() }
    ];
  }

  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let labHistory = buildSeedHistory();

  const ui = {
    tab: 'deescalate', // 'deescalate' | 'quiz' | 'detox' | 'mastery'
    traineeName: '',
    // De-escalation sandbox state
    selectedDeId: 'DE-01',
    replyDraft: '',
    lastEval: null,
    showModelReply: false,
    // ITIL v4 Quiz state
    quizTopic: 'all',
    quizAnswers: {}, // { [qId]: optIdx }
    // Detox Flashcards state
    flippedCards: {}, // { [id]: true }
    detoxInput: 'Hi Priya, please calm down. Per my last email, this is ENG-4419 and as per our policy I have no ETA until engineering replies.',
    // AI Output
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     3. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (drl- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('drl-styles')) return;
    const style = document.createElement('style');
    style.id = 'drl-styles';
    style.textContent = `
      .drl-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .drl-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .drl-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .drl-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .drl-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .drl-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .drl-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .drl-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .drl-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .drl-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .drl-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .drl-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .drl-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .drl-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .drl-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .drl-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .drl-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .drl-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .drl-workbench { display: grid; grid-template-columns: 335px minmax(0, 1fr); gap: 18px; align-items: start; }
      .drl-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .drl-deck-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 13px; }

      .drl-persona-item {
        padding: 12px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-warn);
        cursor: pointer; display: flex; flex-direction: column; gap: 5px;
        transition: transform 160ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .drl-persona-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .drl-persona-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .drl-persona-item.h-CRITICAL { border-left-color: var(--status-crit); }

      .drl-angry-quote {
        padding: 14px 16px; border-radius: 13px; background: rgba(244, 63, 94, 0.10);
        border: 1px solid rgba(244, 63, 94, 0.36); font-size: 13.5px; line-height: 1.6;
      }
      .drl-context-note {
        padding: 11px 14px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 12.5px; color: var(--text-secondary); line-height: 1.55;
      }

      /* 5-Signal Rubric Cards */
      .drl-rubric-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 9px; }
      .drl-rubric-box {
        padding: 10px 12px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 4px;
      }

      /* ITIL Quiz Question Cards */
      .drl-q-card {
        padding: 16px 18px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
      }
      .drl-q-opt {
        width: 100%; padding: 10px 13px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); text-align: left;
        font-size: 13px; line-height: 1.45; cursor: pointer; display: flex; gap: 9px; align-items: flex-start;
        transition: border-color 140ms ease, background 140ms ease;
      }
      .drl-q-opt:hover:not(:disabled) { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.10); }
      .drl-q-opt.is-correct { background: rgba(16, 185, 129, 0.18); border-color: var(--status-ok); }
      .drl-q-opt.is-wrong { background: rgba(244, 63, 94, 0.16); border-color: var(--status-crit); }

      /* Phrase Detox Flashcard */
      .drl-flashcard {
        padding: 15px 17px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-crit);
        cursor: pointer; display: flex; flex-direction: column; gap: 8px;
        transition: transform 160ms var(--ease-spring), border-color 150ms ease;
      }
      .drl-flashcard:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .drl-flashcard.flipped { border-left-color: var(--status-ok); background: rgba(16, 185, 129, 0.08); }

      .drl-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .drl-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .drl-input, .drl-select, .drl-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .drl-textarea { min-height: 155px; resize: vertical; line-height: 1.58; }
      .drl-input:focus, .drl-select:focus, .drl-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .drl-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; max-height: 310px; overflow-y: auto;
      }

      .drl-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .drl-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .drl-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .drl-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .drl-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .drl-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .drl-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .drl-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .drl-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .drl-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1020px) {
        .drl-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .drl-wrap { gap: 14px; }
        .drl-header { padding: 16px; }
        .drl-header h2 { font-size: 17px; }
        .drl-toolbar { width: 100%; }
        .drl-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .drl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .drl-stat { padding: 13px 14px; }
        .drl-stat-val { font-size: 19px; }
        .drl-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .drl-tabs::-webkit-scrollbar { display: none; }
        .drl-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .drl-split, .drl-deck-grid { grid-template-columns: 1fr; }
        .drl-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     4. DETERMINISTIC 5-SIGNAL DE-ESCALATION GRADER & PHRASE DETOXER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function scanRedFlags(text) {
    const raw = String(text || '');
    const flags = [];
    RED_FLAG_PHRASES.forEach((r) => {
      const m = raw.match(r.re);
      if (m) flags.push({ term: m[0], note: r.note });
    });
    return flags;
  }

  function evaluateDeEscalationReply(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;

    // 1. Empathy & Ownership (25 pts)
    const hasEmpathy = /\b(understand|apologize|sorry|appreciate|priority|frustrat|critical|personally|reassure)\b/i.test(raw);
    const hasGreeting = /\b(hi|hello|dear)\b/i.test(raw);
    const empathyPts = (hasEmpathy ? 20 : 6) + (hasGreeting ? 5 : 0);

    // 2. Zero Defensive / Toxic Triggers (20 pts)
    const redFlags = scanRedFlags(raw);
    const tonePts = Math.max(0, 20 - redFlags.length * 10);

    // 3. Actionable Next Step & Explicit ETA (25 pts)
    const hasEta = /\b(\d+\s*(min|minute|minutes|hour|hours|hr|am|pm|ist|cet|est)|tonight|tomorrow|within\s+\d+)\b/i.test(raw);
    const hasAction = /\b(mitigat|restor|enabl|updat|confirm|schedul|workaround|split|attach|initiat|follow up|coordinate)\b/i.test(raw);
    const actionPts = (hasAction ? 13 : 4) + (hasEta ? 12 : 0);

    // 4. Clarity & Executive Conciseness (15 pts)
    const words = raw.split(/\s+/).filter(Boolean).length;
    const paras = raw.split(/\n{2,}/).filter((p) => p.trim()).length;
    let clarityPts = words >= 35 && words <= 220 ? 11 : words >= 20 ? 7 : 3;
    if (paras >= 2) clarityPts += 4;

    // 5. Public-Track Leak Guard (15 pts — reuses Part 41 OpsKB or built-in patterns)
    const leaks = window.OpsKB?.scanPublicLeaks?.(raw) || [];
    const fallbackLeak = /\b(kubectl|argocd|ENG-\d+|OPS-\d+|HikariPool|rds-pg-|redis-rl-|BOM-02)\b/i.test(raw);
    const leakCount = leaks.length + (leaks.length === 0 && fallbackLeak ? 1 : 0);
    const securityPts = leakCount === 0 ? 15 : 0;

    const total = Math.max(0, Math.min(100, empathyPts + tonePts + actionPts + clarityPts + securityPts));
    const verdict = leakCount > 0
      ? 'LEAK VIOLATION'
      : total >= 88
      ? 'EXEC READY'
      : total >= 72
      ? 'SOLID (POLISH)'
      : 'NEEDS REWRITE';

    const tips = [];
    if (!hasEmpathy) tips.push('Open by explicitly validating the customer\'s business impact and owning the resolution.');
    if (redFlags.length) redFlags.forEach((f) => tips.push(`Remove "${f.term}" — ${f.note}`));
    if (!hasEta) tips.push('Add an explicit next-update timestamp or window (e.g., "within 15 minutes" or "by 11:00 AM IST").');
    if (leakCount > 0) tips.push('Remove internal infra hostnames, CLI commands, pool names, or Jira keys (ENG-*) before sending externally.');
    if (paras < 2) tips.push('Break your response into 2–3 short scannable paragraphs for executive readers.');

    return {
      total,
      verdict,
      words,
      redFlags,
      leaks,
      leakCount,
      tips,
      signals: [
        { label: 'Empathy & Ownership', pts: empathyPts, max: 25 },
        { label: 'Blame-Free Tone',     pts: tonePts,    max: 20 },
        { label: 'Action & Explicit ETA', pts: actionPts, max: 25 },
        { label: 'Executive Clarity',   pts: clarityPts, max: 15 },
        { label: 'Public Leak Guard',   pts: securityPts, max: 15 }
      ]
    };
  }

  /* ------------------------------------------------------------------------
     5. PERSISTENCE, EXPORTS & GLOBAL API: window.OpsDrills
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('drills_state_v1');
        if (saved && Array.isArray(saved.labHistory) && saved.labHistory.length) {
          labHistory = saved.labHistory;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('drills_state_v1', { labHistory: labHistory.slice(0, 80) }, { pinned: true });
    }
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

  function buildPlaybookMarkdown() {
    return [
      `# OpsCommand 360 — Executive De-Escalation & Phrase Detox Playbook`,
      `**Generated:** ${new Date().toLocaleDateString()}`,
      ``,
      `## 1. Phrase Detox Quick-Reference`,
      `| Avoid Saying (Escalates) | Say Instead (De-Escalates) |`,
      `|---|---|`,
      ...DETOX_CARDS.map((c) => `| ${c.toxic} | ${c.reframe} |`),
      ``,
      `## 2. Gold-Standard Enterprise Escalation Models`,
      ...DEESCALATION_SCENARIOS.map((s) => `### ${s.id} — ${s.account} (${s.persona})\n> ${s.modelReply.replace(/\n/g, '\n> ')}`)
    ].join('\n\n');
  }

  const OpsDrills = {
    async ready() { await hydrate(); return { history: labHistory.slice() }; },
    evaluateReply: evaluateDeEscalationReply,
    listHistory: () => labHistory.slice(),
    listQuestions: () => ITIL_QUESTIONS.slice()
  };
  window.OpsDrills = OpsDrills;

  /* ------------------------------------------------------------------------
     6. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    if (!ui.traineeName) ui.traineeName = user.name || team[0];
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    const deRuns = labHistory.filter((r) => r.kind === 'De-Escalation');
    const examRuns = labHistory.filter((r) => r.kind === 'ITIL v4 Exam');
    const avgDe = deRuns.length ? Math.round(deRuns.reduce((a, r) => a + r.score, 0) / deRuns.length) : 0;
    const avgExam = examRuns.length ? Math.round(examRuns.reduce((a, r) => a + r.score, 0) / examRuns.length) : 0;

    const activeDe = DEESCALATION_SCENARIOS.find((s) => s.id === ui.selectedDeId) || DEESCALATION_SCENARIOS[0];
    const answeredQ = Object.keys(ui.quizAnswers).length;
    const correctQ = ITIL_QUESTIONS.filter((q) => ui.quizAnswers[q.id] === q.correct).length;

    activeContainer.innerHTML = `
      <div class="drl-wrap">
        <!-- HEADER -->
        <section class="drl-header">
          <div>
            <h2>
              🎭 ITIL v4 &amp; Executive De-Escalation Lab
              <span class="drl-badge drl-b-info">HUB 7 • 4/5 LIVE</span>
              <span class="drl-badge ${avgDe >= 85 ? 'drl-b-ok' : 'drl-b-warn'}">
                EXEC TONE ${avgDe}% • ITIL ${avgExam}%
              </span>
            </h2>
            <p>Sharpen high-stakes VIP de-escalation writing against a live 5-signal rubric, pass ITIL v4 certification drills, and detox defensive support habits.</p>
          </div>
          <div class="drl-toolbar">
            <select id="drlTraineeSel" class="drl-select" style="width:auto;padding:7px 11px;font-size:12.5px;">
              ${team.map((t) => `<option value="${escapeHtml(t)}" ${ui.traineeName === t ? 'selected' : ''}>Trainee: ${escapeHtml(t)}</option>`).join('')}
            </select>
            <button type="button" class="btn-secondary" id="drlExportPlaybookBtn">⬇ Playbook .md</button>
            <button type="button" class="btn-secondary" id="drlExportCsvBtn">⬇ Scores .csv</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="drl-stats">
          <div class="drl-stat">
            <div class="drl-stat-lbl">De-Escalation Mastery</div>
            <div class="drl-stat-val" style="color:${avgDe >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${avgDe}%</div>
            <div class="drl-stat-sub">${deRuns.length} graded executive response(s)</div>
          </div>
          <div class="drl-stat">
            <div class="drl-stat-lbl">ITIL v4 Exam Accuracy</div>
            <div class="drl-stat-val" style="color:var(--accent-primary);">${avgExam}%</div>
            <div class="drl-stat-sub">${ITIL_QUESTIONS.length} scenario-grounded questions</div>
          </div>
          <div class="drl-stat">
            <div class="drl-stat-lbl">Active Quiz Progress</div>
            <div class="drl-stat-val" style="color:var(--status-ok);">${correctQ} / ${answeredQ}</div>
            <div class="drl-stat-sub">${answeredQ} of ${ITIL_QUESTIONS.length} answered this run</div>
          </div>
          <div class="drl-stat">
            <div class="drl-stat-lbl">Phrase Detox Library</div>
            <div class="drl-stat-val">${DETOX_CARDS.length} cards</div>
            <div class="drl-stat-sub">+ live real-time trigger detector</div>
          </div>
        </section>

        <!-- AI EXECUTIVE COACH PANEL -->
        ${ui.aiBrief ? `
          <section class="drl-card">
            <div class="drl-card-head">
              <span>🤖 AI Executive Communication &amp; Tone Coach <span class="drl-badge drl-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="drl-mini-btn" id="drlCopyAiBtn">📋 Copy</button>
                <button type="button" class="drl-mini-btn" id="drlCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="drl-card-body">
              <div class="drl-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="drl-tabs">
          <button type="button" class="drl-tab ${ui.tab === 'deescalate' ? 'active' : ''}" data-drl-tab="deescalate">🎭 De-Escalation Sandbox (${DEESCALATION_SCENARIOS.length})</button>
          <button type="button" class="drl-tab ${ui.tab === 'quiz' ? 'active' : ''}" data-drl-tab="quiz">🎓 ITIL v4 Certification Drills (${ITIL_QUESTIONS.length})</button>
          <button type="button" class="drl-tab ${ui.tab === 'detox' ? 'active' : ''}" data-drl-tab="detox">⚡ Phrase Detox Flashcards</button>
          <button type="button" class="drl-tab ${ui.tab === 'mastery' ? 'active' : ''}" data-drl-tab="mastery">🏆 Pod Mastery (${labHistory.length})</button>
        </div>

        ${ui.tab === 'deescalate' ? renderDeEscalateTab(activeDe) : ''}
        ${ui.tab === 'quiz' ? renderQuizTab() : ''}
        ${ui.tab === 'detox' ? renderDetoxTab() : ''}
        ${ui.tab === 'mastery' ? renderMasteryTab(team) : ''}
      </div>
    `;

    wireEvents(ctx, activeDe, team, user, isReadOnly);
  }

  function renderDeEscalateTab(activeDe) {
    const ev = ui.lastEval;
    return `
      <div class="drl-workbench">
        <!-- LEFT: ESCALATED VIP PERSONAS -->
        <aside class="drl-card">
          <div class="drl-card-head">
            <span>🔥 Escalated Accounts (${DEESCALATION_SCENARIOS.length})</span>
            <span class="drl-badge drl-b-crit">Live Sandbox</span>
          </div>
          <div class="drl-card-body" style="gap:9px;">
            ${DEESCALATION_SCENARIOS.map((sc) => `
              <div class="drl-persona-item h-${sc.heat} ${sc.id === activeDe.id ? 'active' : ''}" data-pick-de="${sc.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong style="font-family:var(--font-mono);font-size:11.5px;">${sc.id}</strong>
                  <span class="drl-badge ${sc.heat === 'CRITICAL' ? 'drl-b-crit' : sc.heat === 'HIGH' ? 'drl-b-warn' : 'drl-b-info'}" style="font-size:9.5px;padding:1px 6px;">${sc.heat}</span>
                </div>
                <strong style="font-size:13px;">${escapeHtml(sc.account)}</strong>
                <div style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(sc.persona)}</div>
              </div>
            `).join('')}
          </div>
        </aside>

        <!-- RIGHT: REPLY COMPOSER & 5-SIGNAL RUBRIC -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          <section class="drl-card">
            <div class="drl-card-head">
              <span>🎭 ${escapeHtml(activeDe.account)} — ${escapeHtml(activeDe.persona)}</span>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="drl-mini-btn" id="drlLoadRoughBtn">🧪 Load Bad Draft to Fix</button>
                <button type="button" class="drl-mini-btn" id="drlToggleModelBtn">${ui.showModelReply ? '▲ Hide Model' : '🌟 View Model Reply'}</button>
              </div>
            </div>
            <div class="drl-card-body">
              <div class="drl-angry-quote">
                <strong style="display:block;font-size:11px;text-transform:uppercase;color:var(--status-crit);margin-bottom:4px;">🚨 Incoming Escalation (${escapeHtml(activeDe.channel)})</strong>
                ${escapeHtml(activeDe.incoming)}
              </div>

              <div class="drl-context-note">
                <strong>🔎 Internal Verified Facts (Do NOT leak raw internal tooling/Jira IDs):</strong> ${escapeHtml(activeDe.context)}
              </div>

              <div>
                <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:5px;">✍️ Draft Your Executive Customer Response</label>
                <textarea id="drlReplyArea" class="drl-textarea" placeholder="Write a calm, empathetic, blame-free response with a concrete action and explicit next-update ETA...">${escapeHtml(ui.replyDraft)}</textarea>
              </div>

              <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;">
                <button type="button" class="btn-secondary" id="drlAiCritiqueBtn" ${ui.aiBusy ? 'disabled' : ''}>
                  ${ui.aiBusy ? '⏳ Critiquing Tone...' : '🤖 AI Executive Tone Critique'}
                </button>
                <button type="button" class="btn-primary" id="drlGradeReplyBtn">⚡ Grade Response (5-Signal Rubric)</button>
              </div>

              <!-- GRADED RESULT PANEL -->
              ${ev ? `
                <div style="padding:15px 17px;border-radius:14px;background:var(--bg-elevated);border:1px solid ${ev.leakCount ? 'var(--status-crit)' : ev.total >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                      <strong style="font-size:20px;font-family:var(--font-display);color:${ev.leakCount ? 'var(--status-crit)' : ev.total >= 85 ? 'var(--status-ok)' : 'var(--status-warn)'};">${ev.total} / 100</strong>
                      <span class="drl-badge ${ev.leakCount ? 'drl-b-crit' : ev.total >= 85 ? 'drl-b-ok' : 'drl-b-warn'}">${escapeHtml(ev.verdict)}</span>
                      <span class="drl-badge drl-b-muted">${ev.words} words</span>
                    </div>
                    <span style="font-size:11.5px;color:var(--text-muted);">Logged to ${escapeHtml(ui.traineeName)}'s Mastery Ledger</span>
                  </div>

                  <div class="drl-rubric-grid">
                    ${ev.signals.map((sg) => {
                      const pct = Math.round((sg.pts / sg.max) * 100);
                      const col = pct >= 85 ? 'var(--status-ok)' : pct >= 55 ? 'var(--status-warn)' : 'var(--status-crit)';
                      return `
                        <div class="drl-rubric-box">
                          <div style="display:flex;justify-content:space-between;font-size:11.5px;">
                            <strong>${escapeHtml(sg.label)}</strong>
                            <span style="font-family:var(--font-mono);color:${col};font-weight:800;">${sg.pts}/${sg.max}</span>
                          </div>
                          <div class="drl-bar-track"><div class="drl-bar-fill" style="width:${pct}%;background:${col};"></div></div>
                        </div>
                      `;
                    }).join('')}
                  </div>

                  ${ev.tips.length ? `
                    <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.55;">
                      <strong style="color:var(--status-warn);">🎯 Coaching Suggestions:</strong>
                      ${ev.tips.map((t) => `<div style="margin-top:3px;">• ${escapeHtml(t)}</div>`).join('')}
                    </div>
                  ` : `<div style="font-size:12.5px;color:var(--status-ok);font-weight:700;">✅ Flawless executive de-escalation — empathetic, accountable, clear ETA, and zero internal leaks!</div>`}
                </div>
              ` : ''}

              ${ui.showModelReply ? `
                <div style="padding:14px 16px;border-radius:13px;background:rgba(16,185,129,0.09);border:1px solid rgba(16,185,129,0.38);">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <strong style="font-size:12.5px;color:var(--status-ok);">🌟 Gold-Standard Model Executive Reply</strong>
                    <button type="button" class="drl-mini-btn" style="padding:4px 8px;font-size:11px;" id="drlCopyModelBtn">📋 Copy Model</button>
                  </div>
                  <div style="font-size:12.5px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(activeDe.modelReply)}</div>
                </div>
              ` : ''}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderQuizTab() {
    const topics = ['all', 'Guiding Principles', 'Incident & Problem', 'Change & CAB', 'SLA & Continual Improvement'];
    const visibleQs = ITIL_QUESTIONS.filter((q) => ui.quizTopic === 'all' || q.topic === ui.quizTopic);
    const answeredVis = visibleQs.filter((q) => ui.quizAnswers[q.id] !== undefined).length;
    const correctVis = visibleQs.filter((q) => ui.quizAnswers[q.id] === q.correct).length;
    const pct = answeredVis ? Math.round((correctVis / answeredVis) * 100) : 0;

    return `
      <section class="drl-card">
        <div class="drl-card-head">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span>🎓 ITIL v4 Certification Practice Drills</span>
            ${topics.map((tp) => `
              <button type="button" class="drl-mini-btn" style="padding:4px 9px;font-size:11.5px;${ui.quizTopic === tp ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-q-topic="${escapeHtml(tp)}">
                ${tp === 'all' ? 'All Topics' : tp}
              </button>
            `).join('')}
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <span class="drl-badge ${pct >= 80 ? 'drl-b-ok' : 'drl-b-info'}">Score: ${correctVis}/${answeredVis} (${pct}%)</span>
            <button type="button" class="drl-mini-btn" id="drlResetQuizBtn">↺ Reset</button>
            <button type="button" class="btn-primary" style="padding:6px 12px;font-size:12px;" id="drlSaveExamBtn" ${answeredVis < Math.min(4, visibleQs.length) || answeredVis === 0 ? 'disabled' : ''}>💾 Record Exam Score</button>
          </div>
        </div>
        <div class="drl-card-body">
          ${visibleQs.map((qItem, idx) => {
            const picked = ui.quizAnswers[qItem.id];
            const isAnswered = picked !== undefined;
            const letters = ['A', 'B', 'C', 'D'];
            return `
              <div class="drl-q-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="drl-badge drl-b-muted">${escapeHtml(qItem.id)} • ${escapeHtml(qItem.topic)}</span>
                  ${isAnswered ? `<span class="drl-badge ${picked === qItem.correct ? 'drl-b-ok' : 'drl-b-crit'}">${picked === qItem.correct ? '✓ CORRECT' : '✕ REVIEW RATIONALE'}</span>` : ''}
                </div>
                <strong style="font-size:14px;line-height:1.45;">${idx + 1}. ${escapeHtml(qItem.question)}</strong>
                <div style="display:flex;flex-direction:column;gap:7px;">
                  ${qItem.options.map((opt, oIdx) => {
                    let cls = '';
                    if (isAnswered) {
                      if (oIdx === qItem.correct) cls = 'is-correct';
                      else if (oIdx === picked) cls = 'is-wrong';
                    }
                    return `
                      <button type="button" class="drl-q-opt ${cls}" data-ans-q="${qItem.id}" data-ans-i="${oIdx}" ${isAnswered ? 'disabled' : ''}>
                        <strong style="font-family:var(--font-mono);color:var(--accent-primary);">${letters[oIdx]}.</strong>
                        <span>${escapeHtml(opt)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
                ${isAnswered ? `
                  <div style="padding:10px 12px;border-radius:10px;background:var(--bg-input);border-left:3px solid var(--accent-primary);font-size:12px;color:var(--text-secondary);line-height:1.5;">
                    <strong>📘 ITIL v4 Rationale:</strong> ${escapeHtml(qItem.rationale)}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function renderDetoxTab() {
    const flags = scanRedFlags(ui.detoxInput);
    const leaks = window.OpsKB?.scanPublicLeaks?.(ui.detoxInput) || [];

    return `
      <!-- LIVE CUSTOM PHRASE DETOXER -->
      <section class="drl-card">
        <div class="drl-card-head">
          <span>⚡ Live Defensive-Phrase &amp; Leak Detoxer</span>
          <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" id="drlAiDetoxBtn" ${ui.aiBusy ? 'disabled' : ''}>
            ${ui.aiBusy ? '⏳ Polishing...' : '🤖 AI Rewrite into Executive Tone'}
          </button>
        </div>
        <div class="drl-card-body">
          <textarea id="drlDetoxInp" class="drl-textarea" style="min-height:90px;" placeholder="Paste any rough customer reply to scan for defensive triggers and internal data leaks...">${escapeHtml(ui.detoxInput)}</textarea>
          ${flags.length || leaks.length ? `
            <div style="padding:11px 14px;border-radius:11px;background:rgba(244,63,94,0.11);border:1px solid rgba(244,63,94,0.38);font-size:12.5px;display:flex;flex-direction:column;gap:4px;">
              <strong style="color:var(--status-crit);">🚨 Detected ${flags.length + leaks.length} Tone / Leak Risk(s):</strong>
              ${flags.map((f) => `<div>• <code>"${escapeHtml(f.term)}"</code> — ${escapeHtml(f.note)}</div>`).join('')}
              ${leaks.map((l) => `<div>• <strong>Public Leak (${escapeHtml(l.label)}):</strong> <code>${escapeHtml(l.match)}</code></div>`).join('')}
            </div>
          ` : `
            <div style="padding:10px 14px;border-radius:11px;background:rgba(16,185,129,0.10);border:1px solid rgba(16,185,129,0.34);color:var(--status-ok);font-size:12.5px;font-weight:700;">
              ✓ Tone &amp; Leak Check Clean — zero defensive phrasing or internal leakage detected.
            </div>
          `}
        </div>
      </section>

      <!-- INTERACTIVE FLIP FLASHCARDS -->
      <section class="drl-card">
        <div class="drl-card-head">
          <span>🃏 Interactive Reframing Flashcards (Click any card to flip)</span>
          <button type="button" class="drl-mini-btn" id="drlFlipAllBtn">🔄 Flip All Cards</button>
        </div>
        <div class="drl-card-body">
          <div class="drl-deck-grid">
            ${DETOX_CARDS.map((c) => {
              const flipped = Boolean(ui.flippedCards[c.id]);
              return `
                <article class="drl-flashcard ${flipped ? 'flipped' : ''}" data-flip-card="${c.id}">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span class="drl-badge ${flipped ? 'drl-b-ok' : 'drl-b-crit'}">${flipped ? '✅ EXECUTIVE REFRAME' : '❌ AVOID SAYING'}</span>
                    <span class="drl-badge drl-b-muted">${escapeHtml(c.category)}</span>
                  </div>
                  <strong style="font-size:13.5px;line-height:1.45;">${escapeHtml(flipped ? c.reframe : c.toxic)}</strong>
                  <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.45;">
                    ${flipped ? `💡 Why it works: ${escapeHtml(c.why)}` : 'Click card to reveal calm executive reframe →'}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderMasteryTab(team) {
    const summary = team.map((name) => {
      const mine = labHistory.filter((h) => h.trainee.toLowerCase() === name.toLowerCase());
      const deMine = mine.filter((h) => h.kind === 'De-Escalation');
      const exMine = mine.filter((h) => h.kind === 'ITIL v4 Exam');
      const deAvg = deMine.length ? Math.round(deMine.reduce((a, b) => a + b.score, 0) / deMine.length) : 0;
      const exAvg = exMine.length ? Math.round(exMine.reduce((a, b) => a + b.score, 0) / exMine.length) : 0;
      const overall = exMine.length ? Math.round((deAvg + exAvg) / 2) : deAvg;
      return { name, count: mine.length, deAvg, exAvg, overall };
    }).sort((a, b) => b.overall - a.overall);

    return `
      <div class="drl-split">
        <section class="drl-card">
          <div class="drl-card-head">
            <span>🏆 Specialist Certification &amp; Tone Mastery</span>
            <button type="button" class="drl-mini-btn" id="drlResetHistBtn">↺ Reset Demo</button>
          </div>
          <div class="drl-card-body">
            ${summary.map((m) => `
              <div style="padding:13px 15px;border-radius:13px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:7px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:14.5px;">👤 ${escapeHtml(m.name)}</strong>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    ${m.deAvg >= 88 ? '<span class="drl-badge drl-b-ok">🛡️ CALM UNDER FIRE</span>' : ''}
                    ${m.exAvg >= 85 ? '<span class="drl-badge drl-b-ai">🏅 ITIL v4 READY</span>' : ''}
                  </div>
                </div>
                <div class="drl-bar-track"><div class="drl-bar-fill" style="width:${m.overall}%;background:var(--accent-gradient);"></div></div>
                <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-secondary);">
                  De-Escalation: <strong>${m.deAvg}%</strong> &bull; ITIL Exam: <strong>${m.exAvg || '—'}%</strong> &bull; Completed Labs: <strong>${m.count}</strong>
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="drl-card">
          <div class="drl-card-head">
            <span>📜 Recent Lab &amp; Exam History (${labHistory.length})</span>
            <span class="drl-badge drl-b-info">Persisted in OpsVault</span>
          </div>
          <div class="drl-card-body" style="max-height:390px;overflow-y:auto;">
            ${labHistory.slice(0, 14).map((h) => `
              <div style="padding:10px 12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;">
                <div>
                  <strong>${escapeHtml(h.trainee)}</strong> — ${escapeHtml(h.ref)}<br/>
                  <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(h.kind)} • ${new Date(h.at).toLocaleString()}</span>
                </div>
                <span class="drl-badge ${h.score >= 85 ? 'drl-b-ok' : h.score >= 70 ? 'drl-b-warn' : 'drl-b-crit'}">${h.score}% • ${escapeHtml(h.verdict)}</span>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     7. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeDe, team, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs & Trainee Picker
    activeContainer.querySelectorAll('[data-drl-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.drlTab; renderUI(ctx); });
    });
    q('drlTraineeSel')?.addEventListener('change', (e) => { ui.traineeName = e.target.value; renderUI(ctx); });

    // Exports
    q('drlExportPlaybookBtn')?.addEventListener('click', () => {
      downloadFile(buildPlaybookMarkdown(), `ops360-deescalation-playbook-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast('Exported Executive De-Escalation & Phrase Detox Playbook (.md).');
    });

    q('drlExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Lab ID,Kind,Trainee,Scenario/Ref,Score %,Verdict,Completed At\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = labHistory.map((h) => [h.id, h.kind, h.trainee, h.ref, h.score, h.verdict, h.at].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-itil-deescalation-scores-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${labHistory.length} training record(s) to CSV.`);
    });

    // De-Escalation Sandbox Controls
    activeContainer.querySelectorAll('[data-pick-de]').forEach((el) => {
      el.addEventListener('click', () => {
        ui.selectedDeId = el.dataset.pickDe;
        ui.replyDraft = '';
        ui.lastEval = null;
        ui.showModelReply = false;
        renderUI(ctx);
      });
    });

    q('drlLoadRoughBtn')?.addEventListener('click', () => {
      ui.replyDraft = activeDe.roughDraft;
      ui.lastEval = null;
      ctx.toast('🧪 Loaded rough/defensive draft — grade it first or rewrite it into executive tone!');
      renderUI(ctx);
    });

    q('drlToggleModelBtn')?.addEventListener('click', () => { ui.showModelReply = !ui.showModelReply; renderUI(ctx); });
    q('drlCopyModelBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(activeDe.modelReply);
      ctx.toast('📋 Copied model executive response.');
    });

    q('drlReplyArea')?.addEventListener('input', (e) => { ui.replyDraft = e.target.value; });

    q('drlGradeReplyBtn')?.addEventListener('click', async () => {
      const txt = (q('drlReplyArea')?.value || ui.replyDraft || '').trim();
      if (txt.length < 15) { ctx.toast('Write a full customer reply (at least 15 characters) to grade.'); return; }
      ui.replyDraft = txt;
      const ev = evaluateDeEscalationReply(txt);
      ui.lastEval = ev;
      labHistory.unshift({
        id: 'LAB-' + (301 + labHistory.length),
        kind: 'De-Escalation',
        trainee: ui.traineeName || user.name,
        ref: `${activeDe.id} (${activeDe.account.split('(')[0].trim()})`,
        score: ev.total,
        verdict: ev.verdict,
        at: new Date().toISOString()
      });
      await persist();
      window.OpsGuard?.log('drills:deescalation_graded', `${ui.traineeName} graded ${activeDe.id} -> ${ev.total}% (${ev.verdict}).`, ev.leakCount ? 'warn' : 'info');
      ctx.toast(`⚡ Graded ${ev.total}/100 (${ev.verdict})!`);
      renderUI(ctx);
    });

    q('drlAiCritiqueBtn')?.addEventListener('click', async () => {
      const txt = (q('drlReplyArea')?.value || ui.replyDraft || '').trim();
      if (!txt) { ctx.toast('Enter a draft reply or click "Load Bad Draft to Fix" first.'); return; }
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.replyDraft = txt;
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        ui.aiBrief = await window.OpsAI.ask({
          task: 'tone_rewrite',
          prompt: `Act as a VP of Enterprise Support Communications coaching ${ui.traineeName} on a VIP de-escalation reply.\n\nCUSTOMER ESCALATION (${activeDe.persona}, ${activeDe.account}):\n${activeDe.incoming}\n\nTRAINEE DRAFT:\n${txt}\n\nProvide: (1) Tone & Empathy Score (/10) with 2 crisp bullet critiques, (2) Any internal leakage or defensive triggers spotted, and (3) A polished, send-ready American English rewrite under 140 words.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('drlCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Executive Tone Critique.');
    });
    q('drlCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // ITIL v4 Quiz Controls
    activeContainer.querySelectorAll('[data-q-topic]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.quizTopic = btn.dataset.qTopic; renderUI(ctx); });
    });

    activeContainer.querySelectorAll('[data-ans-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.quizAnswers[btn.dataset.ansQ] = Number(btn.dataset.ansI);
        renderUI(ctx);
      });
    });

    q('drlResetQuizBtn')?.addEventListener('click', () => {
      ui.quizAnswers = {};
      ctx.toast('Reset ITIL v4 practice exam.');
      renderUI(ctx);
    });

    q('drlSaveExamBtn')?.addEventListener('click', async () => {
      const visibleQs = ITIL_QUESTIONS.filter((q) => ui.quizTopic === 'all' || q.topic === ui.quizTopic);
      const answeredVisIds = visibleQs.filter((q) => ui.quizAnswers[q.id] !== undefined).map((q) => q.id);
      if (answeredVisIds.length === 0 || answeredVisIds.length < Math.min(4, visibleQs.length)) return;
      const correct = visibleQs.filter((item) => ui.quizAnswers[item.id] === item.correct).length;
      const pct = Math.round((correct / answeredVisIds.length) * 100);
      const verdict = pct >= 80 ? 'CERTIFIED' : pct >= 65 ? 'PASS' : 'REVIEW';
      labHistory.unshift({
        id: 'LAB-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
        kind: 'ITIL v4 Exam',
        trainee: ui.traineeName || user.name,
        ref: `${answeredVisIds.length}-Question ITIL v4 Drill${ui.quizTopic !== 'all' ? ` (${ui.quizTopic})` : ''}`,
        score: pct,
        verdict,
        at: new Date().toISOString()
      });
      await persist();
      window.OpsGuard?.log('drills:itil_exam_logged', `${ui.traineeName} completed ${answeredVisIds.length}-Q ITIL v4 drill -> ${pct}% (${verdict}).`, 'info');
      ctx.toast(`🎓 Recorded ITIL v4 Exam Score: ${pct}% (${verdict})!`);
      renderUI(ctx);
    });

    // Phrase Detox Controls
    q('drlDetoxInp')?.addEventListener('input', (e) => {
      ui.detoxInput = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#drlDetoxInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    q('drlAiDetoxBtn')?.addEventListener('click', async () => {
      const txt = (q('drlDetoxInp')?.value || ui.detoxInput || '').trim();
      if (!txt) return;
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        ui.aiBrief = await window.OpsAI.ask({
          task: 'tone_rewrite',
          prompt: `Rewrite this rough support message into calm, empathetic, blame-free Enterprise American English with zero internal Jira keys, CLI commands, or defensive language:\n\n"${txt}"`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    activeContainer.querySelectorAll('[data-flip-card]').forEach((card) => {
      card.addEventListener('click', () => {
        const id = card.dataset.flipCard;
        ui.flippedCards[id] = !ui.flippedCards[id];
        renderUI(ctx);
      });
    });

    q('drlFlipAllBtn')?.addEventListener('click', () => {
      const allFlipped = DETOX_CARDS.every((c) => ui.flippedCards[c.id]);
      DETOX_CARDS.forEach((c) => { ui.flippedCards[c.id] = !allFlipped; });
      renderUI(ctx);
    });

    // Mastery Reset
    q('drlResetHistBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Restore Lab Mastery Ledger'))) return;
      labHistory = buildSeedHistory();
      await persist();
      ctx.toast('Restored default lab mastery ledger.');
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     8. REGISTER WITH MASTER SHELL (EXACT PART 44 MANIFEST ID)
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