/* ==========================================================================
   PART 53 (v2.0): OpsCommand 360 — ITIL 4 Foundation 100% Mastery Vault
   v2.0 Perfection Upgrade (LO1–LO7):
     - Responsive Inline SVG Diagrams: SVS, 4 Dimensions + PESTLE & 6 SVC Activities
     - Official Practice <-> SVC Contribution Heat-Map + 7 Deep LO7 Sub-Rule Cards
       (Change Enablement vs OCM, Major/InfoSec Incidents, Problem vs Error Control,
        4 Service Request Guidelines, 4 Service Desk Archetypes, Watermelon SLA)
     - Interactive Speed Matcher (15 Practice Purposes + 7 Verbatim Key Terms)
       locking in Bloom Level 1 recall (7/40 marks = 17.5% of the real exam)
     - 10 AXELOS Wording Traps + ITIL v5 Bridge Delta + Leitner (P52) + AI Drill
   File: js/cert-itil4-blueprint.js
   Exposes: window.OpsITIL4Blueprint (100% compatible with Part 60 Command)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID  = 'cert-itil4-blueprint';
  const LS_MASTERY = 'ops360_itil4_mastery_v1';
  const LS_MATCH   = 'ops360_itil4_matcher_v2';

  /* ------------------------------------------------------------------------
     1. 100% PEOPLECERT ITIL 4 FOUNDATION SYLLABUS DATA (LO1–LO7)
     ------------------------------------------------------------------------ */
  const KEY_CONCEPTS = [
    {
      id: 'kc-value',
      term: 'Value & Co-Creation',
      def: 'The perceived benefits, usefulness, and importance of something. Value is ALWAYS co-created through active collaboration between service providers and service consumers — never delivered unilaterally.',
      trap: 'Reject any option saying the provider "delivers value alone" or that value is strictly financial.'
    },
    {
      id: 'kc-utility-warranty',
      term: 'Utility vs. Warranty',
      def: 'Utility ("fit for purpose") = functionality offered by a product or service to meet a particular need (what the service DOES). Warranty ("fit for use") = assurance that a product or service meets agreed requirements (HOW it performs: availability, capacity, security, continuity).',
      trap: 'BOTH utility and warranty are required to facilitate desired outcomes. 99.99% uptime on the wrong features = warranty without utility.'
    },
    {
      id: 'kc-output-outcome',
      term: 'Output vs. Outcome',
      def: 'Output = a tangible or intangible deliverable of an activity (e.g., an automated monthly SLA report). Outcome = a result for a stakeholder enabled by one or more outputs (e.g., executive insight that reduces P1 outages by 30%).',
      trap: 'Outputs are what you produce; outcomes are what the stakeholder achieves because of those outputs.'
    },
    {
      id: 'kc-roles',
      term: 'Customer, User & Sponsor',
      def: 'Customer = defines requirements for a service and takes responsibility for outcomes. User = uses the service day-to-day. Sponsor = authorizes the budget for service consumption.',
      trap: 'One person or group can hold all three roles simultaneously (e.g., a freelancer buying a cloud tool).'
    },
    {
      id: 'kc-offerings',
      term: 'Service Offering (3 Components)',
      def: 'A formal description of one or more services designed for a target consumer group. Includes: (1) Goods (ownership transfers), (2) Access to resources (licensed/granted under agreed terms), and (3) Service actions (performed by provider).',
      trap: 'Ownership transfers ONLY with Goods; Access to resources grants temporary use under agreed terms.'
    },
    {
      id: 'kc-cost-risk',
      term: 'Costs & Risks (Removed vs. Imposed)',
      def: 'A service facilitates outcomes by removing some costs and risks from the consumer while inevitably imposing new ones (e.g., subscription fees, vendor dependency, security exposure).',
      trap: 'Services do NOT eliminate all consumer costs/risks — they shift and rebalance them.'
    },
    {
      id: 'kc-org-service',
      term: 'Organization & Service',
      def: 'Organization = a person or group with its own functions, responsibilities, authorities, and relationships to achieve objectives. Service = a means of enabling value co-creation by facilitating outcomes customers want to achieve, without the customer having to manage specific costs and risks.',
      trap: 'Memorize the exact missing-word pair: "facilitating OUTCOMES ... without managing specific COSTS AND RISKS."'
    },
    {
      id: 'kc-relationships',
      term: 'Service Relationship Management',
      def: 'Joint activities performed by a service provider and a service consumer to ensure continual value co-creation based on agreed and available service offerings (Service Provision + Service Consumption + SRM).',
      trap: 'Service consumption includes managing consumer resources needed to use the service.'
    }
  ];

  const GUIDING_PRINCIPLES = [
    {
      id: 'gp-1', num: '01', name: 'Focus on value',
      rule: 'Everything the organization does must map directly or indirectly to value for stakeholders, starting with understanding who the service consumer is and their Customer/User Experience (CX/UX).',
      trap: 'Never optimize an internal KPI ("watermelon SLA") if it harms actual consumer value.'
    },
    {
      id: 'gp-2', num: '02', name: 'Start where you are',
      rule: 'Do not start from scratch without first observing what is already available to be leveraged. Measure through direct observation — never rely solely on stale reports.',
      trap: 'Exam favorite: Observe the current state directly before tearing down and rebuilding.'
    },
    {
      id: 'gp-3', num: '03', name: 'Progress iteratively with feedback',
      rule: 'Resist doing everything at once. Organize work into smaller, manageable timeboxed sections (MVP) and use feedback loops before, during, and after each iteration.',
      trap: 'Enables faster failure detection and course correction vs. monolithic "big-bang" rollouts.'
    },
    {
      id: 'gp-4', num: '04', name: 'Collaborate and promote visibility',
      rule: 'Work together across boundaries (not in silos) and make work, priorities, and bottlenecks visible to the right stakeholders using shared information.',
      trap: 'Collaboration does NOT mean waiting for unanimous consensus from everyone.'
    },
    {
      id: 'gp-5', num: '05', name: 'Think and work holistically',
      rule: 'No service, practice, process, department, or supplier stands alone. Consider all 4 Dimensions and end-to-end value streams when making any change.',
      trap: 'Automation and cross-team visibility support holistic thinking.'
    },
    {
      id: 'gp-6', num: '06', name: 'Keep it simple and practical',
      rule: 'Use the minimum number of steps to accomplish an objective. Eliminate any process, metric, or control that produces no useful outcome. Design for the common case, not rare exceptions.',
      trap: 'Outcome-based thinking: avoid over-engineered rules built for edge cases.'
    },
    {
      id: 'gp-7', num: '07', name: 'Optimize and automate',
      rule: 'Maximize the value of human and technical work. ALWAYS simplify and optimize a process BEFORE automating it; use human intervention only where it adds real value.',
      trap: 'Top exam trap: Automating an unoptimized process only makes broken work happen faster.'
    }
  ];

  const FOUR_DIMENSIONS = [
    { id: 'dim-1', name: '1. Organizations and People', focus: 'Roles, responsibilities, formal org structures, culture, staffing, competencies, and shared values.', trap: 'Avoid rigid silos; leadership must champion culture and shared objectives.' },
    { id: 'dim-2', name: '2. Information and Technology', focus: 'Information/knowledge managed, workflows, databases, communication systems, cloud, AI, and automation tools.', trap: 'Applies to BOTH ITSM tools (ticketing/CMDB) AND the actual services delivered.' },
    { id: 'dim-3', name: '3. Partners and Suppliers', focus: 'Relationships with external organizations involved in design, development, deployment, delivery, support, and CI (contracts, SIAM).', trap: 'Influenced by strategic focus, corporate culture, resource scarcity, cost, and external constraints.' },
    { id: 'dim-4', name: '4. Value Streams and Processes', focus: 'How all parts of the organization work in an integrated, coordinated way to enable value creation through products and services.', trap: 'Value stream = series of steps to create & deliver products/services; Process = interrelated activities turning inputs into outputs.' }
  ];

  const PESTLE_FACTORS = [
    { code: 'P', name: 'Political', desc: 'Government policy, trade rules, tax/fiscal stability.' },
    { code: 'E', name: 'Economic', desc: 'Inflation, interest rates, customer budgets, labor market.' },
    { code: 'S', name: 'Social', desc: 'Demographics, work culture, remote/hybrid adoption, accessibility.' },
    { code: 'T', name: 'Technological', desc: 'Cloud shifts, AI disruption, automation, legacy obsolescence.' },
    { code: 'L', name: 'Legal', desc: 'GDPR/DPDP privacy law, PCI-DSS, HIPAA, SLA contract rules.' },
    { code: 'E', name: 'Environmental', desc: 'Data-center energy rules, sustainability, climate resilience.' }
  ];

  const SVC_ACTIVITIES = [
    { id: 'svc-plan',    name: 'Plan',                desc: 'Shared understanding of vision, current status, and improvement direction across all 4 dimensions and products/services.' },
    { id: 'svc-improve', name: 'Improve',             desc: 'Continual improvement of products, services, and practices across all value chain activities and the 4 dimensions.' },
    { id: 'svc-engage',  name: 'Engage',              desc: 'Good understanding of stakeholder needs, transparency, continual engagement, and strong relationships with all stakeholders.' },
    { id: 'svc-dt',      name: 'Design & Transition', desc: 'Ensure products and services continually meet stakeholder expectations for quality, costs, and time to market.' },
    { id: 'svc-ob',      name: 'Obtain / Build',      desc: 'Ensure service components are available when and where needed, and meet agreed specifications.' },
    { id: 'svc-ds',      name: 'Deliver & Support',   desc: 'Ensure services are delivered and supported according to agreed specifications and stakeholders’ expectations.' }
  ];

  const CI_STEPS = [
    '1. What is the vision? (Business vision, mission, goals, objectives)',
    '2. Where are we now? (Perform baseline assessments)',
    '3. Where do we want to be? (Define measurable targets)',
    '4. How do we get there? (Define the improvement plan)',
    '5. Take action (Execute improvement actions)',
    '6. Did we get there? (Evaluate metrics and KPIs)',
    '7. How do we keep the momentum going? (Embed & market successes)'
  ];

  const CORE_PRACTICES = [
    {
      id: 'pr-ci', name: 'Continual Improvement', cat: 'General Mgmt • LO7 DEEP',
      purpose: 'Align the organization’s practices and services with changing business needs through ongoing improvement of products, services, practices, or any element involved in managing them.',
      keyTerms: 'CI Register (CIR — prioritized database of ideas), 7-Step CI Model. Continual improvement is EVERYONE’S responsibility; a small dedicated team may coordinate it.',
      labId: 'lead-kpi-scorecard', labLabel: 'Part 40: KPI & QBR'
    },
    {
      id: 'pr-change', name: 'Change Enablement', cat: 'Service Mgmt • LO7 DEEP',
      purpose: 'Maximize the number of successful service and product changes by ensuring risks have been properly assessed, authorizing changes to proceed, and managing the change schedule.',
      keyTerms: 'Change = addition, modification, or removal of anything with direct/indirect effect on services. 3 Types: Standard (pre-authorized, low-risk, documented procedure), Normal (scheduled, assessed & authorized by Change Authority), Emergency (expedited assessment/authorization — never skipped!).',
      labId: 'itil-change-cab', labLabel: 'Part 26: Change & CAB'
    },
    {
      id: 'pr-incident', name: 'Incident Management', cat: 'Service Mgmt • LO7 DEEP',
      purpose: 'Minimize the negative impact of incidents by restoring normal service operation as quickly as possible.',
      keyTerms: 'Incident = unplanned interruption to a service or reduction in quality of a service. Prioritize by agreed business impact + urgency. Separate procedures for Major & InfoSec incidents. Uses swarming & user self-help.',
      labId: 'itil-ticket-queue', labLabel: 'Part 07: Ticket Queue'
    },
    {
      id: 'pr-problem', name: 'Problem Management', cat: 'Service Mgmt • LO7 DEEP',
      purpose: 'Reduce the likelihood and impact of incidents by identifying actual and potential causes of incidents, and managing workarounds and known errors.',
      keyTerms: 'Problem = cause, or potential cause, of one or more incidents. Known Error = problem that has been analyzed but NOT yet resolved. Workaround = reduces/eliminates impact when full fix is unavailable. 3 Phases: Problem Identification → Problem Control → Error Control.',
      labId: 'itil-problem-rca', labLabel: 'Part 24/25: RCA & KEDB'
    },
    {
      id: 'pr-req', name: 'Service Request Management', cat: 'Service Mgmt • LO7 DEEP',
      purpose: 'Support the agreed quality of a service by handling all pre-defined, user-initiated service requests in an effective and user-friendly manner.',
      keyTerms: 'Service Request = request from a user/authorized rep initiating a service action agreed as a normal part of service delivery. Follows 4 key guidelines: standardization/automation, clear approval policies, fulfillment expectations, and improvement opportunities.',
      labId: 'itil-service-catalog', labLabel: 'Part 12: Service Catalog'
    },
    {
      id: 'pr-desk', name: 'Service Desk', cat: 'Service Mgmt • LO7 DEEP',
      purpose: 'Capture demand for incident resolution and service requests. It should also be the entry point and single point of contact (SPOC) for the service provider with all of its users.',
      keyTerms: 'Empathy, incident analysis, communication & emotional intelligence matter more than deep tech wizardry. 4 archetypes: Local, Centralized, Virtual, Follow-the-Sun.',
      labId: 'itil-ticket-studio', labLabel: 'Part 08: Ticket Studio'
    },
    {
      id: 'pr-slm', name: 'Service Level Management', cat: 'Service Mgmt • LO7 DEEP',
      purpose: 'Set clear business-based targets for service levels, and ensure that delivery of services is properly assessed, monitored, and managed against these targets.',
      keyTerms: 'SLA = documented agreement between provider and customer identifying services required and expected level of service. Beware the "Watermelon SLA Effect" (green technical metrics, red unhappy customer). Requires active engagement & listening.',
      labId: 'itil-sla-engine', labLabel: 'Part 10: SLA Engine'
    }
  ];

  const RECALL_PRACTICES = [
    {
      id: 'pr-infosec', name: 'Information Security Management', cat: 'General Mgmt • LO6 RECALL',
      purpose: 'Protect the information needed by the organization to conduct its business.',
      trap: 'Covers CIA (Confidentiality, Integrity, Availability) + Authentication & Non-Repudiation; balances prevention, detection, and correction.',
      labId: 'itil-cve-security', labLabel: 'Part 29: CVE & Security'
    },
    {
      id: 'pr-rel', name: 'Relationship Management', cat: 'General Mgmt • LO6 RECALL',
      purpose: 'Establish and nurture the links between the organization and its stakeholders at strategic and tactical levels.',
      trap: 'Includes identifying, analyzing, monitoring, and continually improving stakeholder relationships.',
      labId: 'itil-csat-pulse', labLabel: 'Part 14: CSAT Pulse'
    },
    {
      id: 'pr-sup', name: 'Supplier Management', cat: 'General Mgmt • LO6 RECALL',
      purpose: 'Ensure that the organization’s suppliers and their performances are managed appropriately to support the seamless provision of quality products and services.',
      trap: 'Encourages closer, collaborative relationships with key suppliers to uncover new value and reduce failure risk.',
      labId: 'obs-deploy-radar', labLabel: 'Part 23: Deploy Radar'
    },
    {
      id: 'pr-itam', name: 'IT Asset Management (ITAM)', cat: 'Service Mgmt • LO6 RECALL',
      purpose: 'Plan and manage the full lifecycle of all IT assets, to help the organization maximize value, control costs, manage risks, support decision-making about purchase, re-use, retirement, and disposal, and meet regulatory and contractual requirements.',
      trap: 'IT Asset = any financially valuable component that can contribute to the delivery of an IT product or service.',
      labId: 'itil-itam-lifecycle', labLabel: 'Part 32: ITAM Tracker'
    },
    {
      id: 'pr-mon', name: 'Monitoring and Event Management', cat: 'Service Mgmt • LO6 RECALL',
      purpose: 'Systematically observe services and service components, and record and report selected changes of state identified as events.',
      trap: 'Event = any change of state that has significance for the management of a service or other CI (Informational, Warning, Exception).',
      labId: 'obs-datadog-dash', labLabel: 'Part 16: Golden Signals'
    },
    {
      id: 'pr-release', name: 'Release Management', cat: 'Service Mgmt • LO6 RECALL',
      purpose: 'Make new and changed services and features available for use.',
      trap: 'CRITICAL TRAP: Release = making features AVAILABLE for use; Deployment = moving technical components into live environments.',
      labId: 'itil-change-calendar', labLabel: 'Part 27: Change Schedule'
    },
    {
      id: 'pr-cfg', name: 'Service Configuration Management', cat: 'Service Mgmt • LO6 RECALL',
      purpose: 'Ensure that accurate and reliable information about the configuration of services, and the CIs that support them, is available when and where it is needed.',
      trap: 'CI = any component that needs to be managed in order to deliver an IT service (operational dependency lens).',
      labId: 'itil-cmdb-explorer', labLabel: 'Part 30: CMDB Explorer'
    },
    {
      id: 'pr-deploy', name: 'Deployment Management', cat: 'Technical Mgmt • LO6 RECALL',
      purpose: 'Move new or changed hardware, software, documentation, processes, or any other component to live environments.',
      trap: 'Technical Management Practice! Moves components to live/staging/test; Release makes them available to users.',
      labId: 'sys-pwa-deployer', labLabel: 'Part 50: Deploy Kit'
    }
  ];

  /* ------------------------------------------------------------------------
     2. NEW IN v2.0: PRACTICE <-> SVC HEAT-MAP & DEEP LO7 SUB-RULES (17/40 MARKS)
     ------------------------------------------------------------------------ */
  const SVC_HEATMAP = [
    { practice: 'Continual Improvement',       plan: 3, improve: 3, engage: 2, dt: 2, ob: 2, ds: 2, note: 'High across Plan & Improve; active in every SVC activity.' },
    { practice: 'Change Enablement',           plan: 1, improve: 2, engage: 2, dt: 3, ob: 3, ds: 3, note: 'Highest in Design & Transition, Obtain/Build & Deliver/Support.' },
    { practice: 'Incident Management',         plan: 0, improve: 2, engage: 3, dt: 1, ob: 1, ds: 3, note: 'Core engine of Deliver & Support + Engage (user updates).' },
    { practice: 'Problem Management',          plan: 0, improve: 3, engage: 2, dt: 2, ob: 1, ds: 3, note: 'Highest in Improve (root causes) & Deliver/Support (workarounds).' },
    { practice: 'Service Request Management',  plan: 0, improve: 2, engage: 3, dt: 1, ob: 2, ds: 3, note: 'Captures demand in Engage; fulfills in Deliver & Support.' },
    { practice: 'Service Desk',                plan: 0, improve: 2, engage: 3, dt: 1, ob: 1, ds: 3, note: 'Primary human entry point in Engage & Deliver/Support.' },
    { practice: 'Service Level Management',    plan: 3, improve: 2, engage: 3, dt: 2, ob: 1, ds: 2, note: 'Sets targets in Plan; aligns expectations in Engage.' }
  ];

  const LO7_DEEP_RULES = [
    {
      id: 'lo7-ocm',
      title: 'Change Enablement vs. Organizational Change Mgmt (OCM)',
      body: 'Change Enablement manages technical/service changes (risk assessment, authorization, change schedule). Organizational Change Management manages the PEOPLE side of change (culture, training, stakeholder adoption).',
      trap: 'Decentralize Change Authority to match risk — CAB is NOT a mandatory bottleneck for every minor change, and Standard Changes are pre-authorized once.'
    },
    {
      id: 'lo7-inc',
      title: 'Incident Management Deep Exam Rules',
      body: '• Separate, dedicated procedures are required for Major Incidents AND Information Security Incidents.\n• Complex incidents benefit from SWARMING (cross-functional specialists collaborating simultaneously) rather than slow L1→L2→L3 ping-pong.\n• Simple incidents can be resolved by users via self-help; every incident must still be logged and managed.',
      trap: 'Incident prioritization uses agreed classification (Business Impact + Urgency) — highest business-impact incidents are resolved first, NOT strict FIFO.'
    },
    {
      id: 'lo7-prob',
      title: 'Problem Control vs. Error Control Nuances',
      body: '• Problem Identification: logs problems via reactive (trend analysis of incidents) OR proactive (vendor alerts, dev analysis) detection.\n• Problem Control: prioritizes problems by RISK (not every problem is worth solving!) and documents workarounds.\n• Error Control: manages Known Errors, evaluates permanent fixes via Change Enablement, and regularly reassesses open Known Errors.',
      trap: 'A workaround may become a PERMANENT way of dealing with a problem if a full fix is not cost-effective or feasible.'
    },
    {
      id: 'lo7-req',
      title: 'Service Request Management: 4 Official Guidelines',
      body: '1) Standardize & automate requests to the greatest degree possible.\n2) Establish clear policies on which requests require financial, security, or management authorization.\n3) Set clear user expectations for fulfillment times based on realistic capability.\n4) Look for continual improvement opportunities to speed fulfillment and remove friction.',
      trap: 'Some complex service requests (e.g., new laptop + VPN + access) require multiple steps and approvals, but they are STILL pre-defined normal delivery — never incidents.'
    },
    {
      id: 'lo7-desk',
      title: 'Service Desk: 4 Archetypes & Human Skills',
      body: '• Local (physical walk-up / hands-on desk)\n• Centralized (single hub serving multiple sites)\n• Virtual (geographically dispersed remote agents acting as one unified desk)\n• Follow-the-Sun (24/7 handoffs across global time zones)\nModern desks prioritize empathy, incident analysis, and communication over raw technical depth.',
      trap: 'The Service Desk has a MAJOR influence on User Experience (UX) and how the entire IT provider is perceived by the business.'
    },
    {
      id: 'lo7-slm',
      title: 'Service Level Management & Active Engagement',
      body: 'SLM requires active engagement, constructive relationship building, and listening to customers (not just sending PDF reports). Use simple plain-language SLAs tied to business outcomes rather than isolated single-system uptime numbers ("Watermelon SLA").',
      trap: 'Operational metrics (like CPU% or single server uptime) alone do NOT reflect actual customer experience — bundle metrics around end-to-end outcomes.'
    }
  ];

  const EXAM_TRAPS = [
    { id: 'tr-1',  pair: 'Deployment vs. Release', wrong: 'Thinking Deployment makes a feature visible to customers.', right: 'Deployment moves components to live; Release makes services/features available for use.' },
    { id: 'tr-2',  pair: 'Incident vs. Problem', wrong: 'Thinking Incident Management finds permanent root cause.', right: 'Incident restores normal service ASAP; Problem finds root cause, manages workarounds & Known Errors.' },
    { id: 'tr-3',  pair: 'Known Error vs. Problem', wrong: 'Thinking a Known Error is a resolved problem.', right: 'A Known Error is a problem that HAS been analyzed but has NOT yet been resolved.' },
    { id: 'tr-4',  pair: 'Standard vs. Emergency Change', wrong: 'Thinking Emergency Changes skip assessment/authorization.', right: 'Standard = pre-authorized & low-risk; Emergency = expedited assessment/authorization (never skipped!).' },
    { id: 'tr-5',  pair: 'IT Asset (ITAM) vs. CI (CMDB)', wrong: 'Treating ITAM and Service Configuration Management as identical.', right: 'IT Asset = financially valuable component (cost/license/compliance); CI = component managed to deliver a service.' },
    { id: 'tr-6',  pair: 'Utility vs. Warranty', wrong: 'Confusing security/availability with Utility.', right: 'Utility = what it does (fit for purpose); Warranty = how it performs (availability, capacity, security, continuity).' },
    { id: 'tr-7',  pair: 'Output vs. Outcome', wrong: 'Treating a report or server build as an Outcome.', right: 'A report/server is an Output (deliverable); the business result enabled by it is the Outcome.' },
    { id: 'tr-8',  pair: 'Watermelon SLA Effect', wrong: 'Assuming 99.9% green server metrics mean high customer satisfaction.', right: 'SLAs must measure business-based outcomes via active customer engagement.' },
    { id: 'tr-9',  pair: 'Change Enablement vs. OCM', wrong: 'Thinking Change Enablement manages organizational culture & staff training.', right: 'Change Enablement = technical/service changes; Organizational Change Mgmt = people side of change.' },
    { id: 'tr-10', pair: 'Problem Control vs. Error Control', wrong: 'Thinking Problem Control fixes Known Errors permanently.', right: 'Problem Control analyzes causes & documents workarounds; Error Control manages Known Errors & assesses permanent fixes.' }
  ];

  // 7 Verbatim LO6 Key Terms for Speed Matcher Mode B
  const VERBATIM_7_TERMS = [
    { id: 'vt-asset',  term: 'IT Asset',           def: 'Any financially valuable component that can contribute to the delivery of an IT product or service.' },
    { id: 'vt-event',  term: 'Event',              def: 'Any change of state that has significance for the management of a service or other configuration item (CI).' },
    { id: 'vt-ci',     term: 'Configuration Item', def: 'Any component that needs to be managed in order to deliver an IT service.' },
    { id: 'vt-change', term: 'Change',             def: 'The addition, modification, or removal of anything that could have a direct or indirect effect on services.' },
    { id: 'vt-inc',    term: 'Incident',           def: 'An unplanned interruption to a service or reduction in the quality of a service.' },
    { id: 'vt-prob',   term: 'Problem',            def: 'A cause, or potential cause, of one or more incidents.' },
    { id: 'vt-ke',     term: 'Known Error',        def: 'A problem that has been analyzed but has not been resolved.' }
  ];

  /* ------------------------------------------------------------------------
     3. STATE, MASTERY PERSISTENCE & SPEED MATCHER ENGINE
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;

  const ui = {
    tab: 'concepts', // 'concepts' | 'principles' | 'svs' | 'lo7map' | 'core7' | 'recall8' | 'matcher' | 'traps'
    search: '',
    // Speed matcher state
    matchMode: 'practices', // 'practices' | 'terms'
    matchRound: null,
    selectedLeft: null,
    aiBusy: false,
    aiCtrl: null,
    aiOutput: '',
    aiMeta: ''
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

  function loadMastery() {
    try { return JSON.parse(localStorage.getItem(LS_MASTERY) || '{}') || {}; } catch { return {}; }
  }

  function toggleMastery(itemId) {
    const m = loadMastery();
    if (m[itemId]) delete m[itemId];
    else m[itemId] = true;
    try { localStorage.setItem(LS_MASTERY, JSON.stringify(m)); } catch {}
    return m;
  }

  function loadMatchStats() {
    try { return JSON.parse(localStorage.getItem(LS_MATCH) || '{"roundsWon":0,"bestSec":null}') || { roundsWon: 0, bestSec: null }; }
    catch { return { roundsWon: 0, bestSec: null }; }
  }

  function saveMatchWin(sec) {
    const st = loadMatchStats();
    st.roundsWon = (st.roundsWon || 0) + 1;
    st.bestSec = st.bestSec === null ? sec : Math.min(st.bestSec, sec);
    try { localStorage.setItem(LS_MATCH, JSON.stringify(st)); } catch {}
    return st;
  }

  function buildMatchRound(mode) {
    const pool = mode === 'terms'
      ? VERBATIM_7_TERMS.map((t) => ({ id: t.id, label: t.term, desc: t.def }))
      : [...CORE_PRACTICES, ...RECALL_PRACTICES].map((p) => ({ id: p.id, label: p.name, desc: p.purpose }));
    const chosen = shuffle(pool).slice(0, mode === 'terms' ? 7 : 5);
    return {
      mode,
      left: shuffle(chosen),
      right: shuffle(chosen),
      matched: {},
      wrongFlash: '',
      mistakes: 0,
      startedAt: Date.now(),
      completedSec: null
    };
  }

  function ensureMatchRound() {
    if (!ui.matchRound || ui.matchRound.mode !== ui.matchMode) {
      ui.matchRound = buildMatchRound(ui.matchMode);
      ui.selectedLeft = null;
    }
    return ui.matchRound;
  }

  function getAllTrackableIds() {
    return [
      ...KEY_CONCEPTS.map((x) => x.id),
      ...GUIDING_PRINCIPLES.map((x) => x.id),
      ...FOUR_DIMENSIONS.map((x) => x.id),
      ...SVC_ACTIVITIES.map((x) => x.id),
      ...LO7_DEEP_RULES.map((x) => x.id),
      ...CORE_PRACTICES.map((x) => x.id),
      ...RECALL_PRACTICES.map((x) => x.id),
      ...EXAM_TRAPS.map((x) => x.id)
    ];
  }

  function getProgress() {
    const all = getAllTrackableIds();
    const m = loadMastery();
    const done = all.filter((id) => Boolean(m[id])).length;
    return { done, total: all.length, pct: Math.round((done / Math.max(1, all.length)) * 100) };
  }

  function sendToLeitner(id, domain, front, back) {
    if (!window.OpsExamEngine?.queueLeitnerCard) {
      activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded yet.');
      return;
    }
    window.OpsExamEngine.queueLeitnerCard({
      id: `i4b-${id}`,
      domain: `ITIL 4 • ${domain}`,
      stem: front,
      options: [back],
      answerIndex: 0,
      rationale: ''
    }, 'itil4');
    activeCtx?.toast?.('🧠 Added to Part 52 Leitner Box 1 Flashcards!');
  }

  async function runAIDrillForTab() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    try { ui.aiCtrl?.abort(); } catch {}
    ui.aiCtrl = new AbortController();
    ui.aiBusy = true;
    ui.aiOutput = 'Generating 2 official PeopleCert-style ITIL 4 Foundation trap questions…';
    ui.aiMeta = 'GENERATING…';
    renderUI();

    const topicMap = {
      concepts: 'LO1 Key Concepts (Utility vs Warranty, Output vs Outcome, Customer/User/Sponsor, Service Offerings)',
      principles: 'LO2 7 Guiding Principles (applying principles to real enterprise IT dilemmas)',
      svs: 'LO3–LO5 4 Dimensions, PESTLE, Service Value System, 6 SVC Activities & 7-Step CI Model',
      lo7map: 'LO7 7 Core Practices in Detail & Practice-to-SVC contributions (Change Enablement vs OCM, Problem vs Error Control, Service Desk archetypes, 4 Service Request guidelines)',
      core7: 'LO7 7 Core Practices (Incident, Problem, Change Enablement, Service Desk, SLM, Service Request, CI)',
      recall8: 'LO6 8 Recall-Only Practices (Release vs Deployment, ITAM vs CMDB, InfoSec, Relationship, Supplier, Monitoring & Event)',
      matcher: 'LO6 Verbatim definitions of IT Asset, Event, CI, Change, Incident, Problem & Known Error',
      traps: 'Hardest AXELOS exam traps (missing-word stems, negative NOT stems, and 2-of-4 paired statements)'
    };

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 2048,
      timeoutMs: 35000,
      bypassCache: true,
      signal: ui.aiCtrl.signal,
      prompt: `Write 2 official PeopleCert ITIL 4 Foundation exam-grade multiple-choice trap questions on: ${topicMap[ui.tab] || topicMap.concepts}.
Format cleanly with ## headings:
## 🎯 Question 1 (Scenario or Missing-Word Stem)
Options A–D + **Correct Answer & AXELOS Rationale**
## 🎯 Question 2 (Paired Statement "1 and 3" or Negative "NOT" Stem)
Options A–D + **Correct Answer & AXELOS Rationale**`
    });

    ui.aiBusy = false;
    ui.aiCtrl = null;
    ui.aiOutput = res.text || 'Unable to generate drill.';
    ui.aiMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    renderUI();
  }

  /* ------------------------------------------------------------------------
     4. RESPONSIVE INLINE SVG DIAGRAMS (DARK/LIGHT + MOBILE FRIENDLY)
     ------------------------------------------------------------------------ */
  function renderVisualDiagramsHtml() {
    return `
      <div class="crk-grid-2">
        <!-- SVG 1: SERVICE VALUE SYSTEM (SVS) -->
        <section class="crk-card">
          <div class="crk-card-head">
            <span>🔷 Visual Blueprint: Service Value System (SVS)</span>
            <span class="crk-badge crk-b-info">LO4 (1 Mark)</span>
          </div>
          <div class="crk-card-body">
            <svg viewBox="0 0 560 220" class="i4b-svg" role="img" aria-label="ITIL 4 Service Value System Diagram">
              <defs>
                <marker id="i4arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0ea5e9"></path>
                </marker>
              </defs>
              <!-- Input -->
              <rect x="8" y="65" width="96" height="90" rx="12" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.8"></rect>
              <text x="56" y="103" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">Opportunity</text>
              <text x="56" y="121" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">&amp; Demand</text>
              <line x1="104" y1="110" x2="132" y2="110" stroke="#0ea5e9" stroke-width="2.2" marker-end="url(#i4arr)"></line>

              <!-- SVS Core Frame -->
              <rect x="136" y="12" width="290" height="196" rx="16" fill="rgba(99,102,241,0.08)" stroke="#6366f1" stroke-width="1.8"></rect>
              <rect x="150" y="22" width="262" height="28" rx="8" fill="rgba(14,165,233,0.16)" stroke="#0ea5e9" stroke-width="1"></rect>
              <text x="281" y="40" text-anchor="middle" font-size="11.5" font-weight="800" fill="currentColor">Guiding Principles (7)</text>

              <rect x="150" y="56" width="262" height="26" rx="8" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="1"></rect>
              <text x="281" y="73" text-anchor="middle" font-size="11.5" font-weight="800" fill="currentColor">Governance (Evaluate • Direct • Monitor)</text>

              <rect x="150" y="88" width="262" height="44" rx="10" fill="rgba(16,185,129,0.20)" stroke="#10b981" stroke-width="2"></rect>
              <text x="281" y="108" text-anchor="middle" font-size="13" font-weight="900" fill="currentColor">Service Value Chain (6 Activities)</text>
              <text x="281" y="123" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.8">Central Operating Model of the SVS</text>

              <rect x="150" y="138" width="262" height="26" rx="8" fill="rgba(14,165,233,0.16)" stroke="#0ea5e9" stroke-width="1"></rect>
              <text x="281" y="155" text-anchor="middle" font-size="11.5" font-weight="800" fill="currentColor">Practices (34 Total • 15 in Foundation)</text>

              <rect x="150" y="170" width="262" height="28" rx="8" fill="rgba(99,102,241,0.18)" stroke="#6366f1" stroke-width="1"></rect>
              <text x="281" y="188" text-anchor="middle" font-size="11.5" font-weight="800" fill="currentColor">Continual Improvement (7-Step Model)</text>

              <!-- Output -->
              <line x1="426" y1="110" x2="454" y2="110" stroke="#10b981" stroke-width="2.2" marker-end="url(#i4arr)"></line>
              <rect x="458" y="65" width="94" height="90" rx="12" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="2"></rect>
              <text x="505" y="106" text-anchor="middle" font-size="14" font-weight="900" fill="currentColor">VALUE</text>
              <text x="505" y="124" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.8">Co-Created</text>
            </svg>
          </div>
        </section>

        <!-- SVG 2: 4 DIMENSIONS + PESTLE RING -->
        <section class="crk-card">
          <div class="crk-card-head">
            <span>🧭 Visual Blueprint: 4 Dimensions &amp; PESTLE</span>
            <span class="crk-badge crk-b-info">LO3 (2 Marks)</span>
          </div>
          <div class="crk-card-body">
            <svg viewBox="0 0 560 220" class="i4b-svg" role="img" aria-label="ITIL 4 Four Dimensions and PESTLE Diagram">
              <rect x="8" y="8" width="544" height="204" rx="18" fill="rgba(245,158,11,0.07)" stroke="#f59e0b" stroke-width="1.6" stroke-dasharray="6 4"></rect>
              <text x="280" y="25" text-anchor="middle" font-size="10.5" font-weight="800" fill="#f59e0b">EXTERNAL PESTLE FACTORS: Political • Economic • Social • Technological • Legal • Environmental</text>

              <rect x="24" y="38" width="195" height="68" rx="11" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.5"></rect>
              <text x="121" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">1. Organizations &amp; People</text>
              <text x="121" y="84" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.78">Culture • Roles • Skills</text>

              <rect x="341" y="38" width="195" height="68" rx="11" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.5"></rect>
              <text x="438" y="66" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">2. Information &amp; Tech</text>
              <text x="438" y="84" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.78">ITSM Tools + Delivered Tech</text>

              <rect x="24" y="130" width="195" height="68" rx="11" fill="rgba(99,102,241,0.14)" stroke="#6366f1" stroke-width="1.5"></rect>
              <text x="121" y="158" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">3. Partners &amp; Suppliers</text>
              <text x="121" y="176" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.78">Contracts • SIAM • Vendors</text>

              <rect x="341" y="130" width="195" height="68" rx="11" fill="rgba(99,102,241,0.14)" stroke="#6366f1" stroke-width="1.5"></rect>
              <text x="438" y="158" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">4. Value Streams &amp; Proc.</text>
              <text x="438" y="176" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.78">Workflows • Integration</text>

              <circle cx="280" cy="118" r="48" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="2"></circle>
              <text x="280" y="113" text-anchor="middle" font-size="11.5" font-weight="900" fill="currentColor">Products &amp;</text>
              <text x="280" y="128" text-anchor="middle" font-size="11.5" font-weight="900" fill="currentColor">Services</text>
            </svg>
          </div>
        </section>
      </div>

      <!-- SVG 3: SERVICE VALUE CHAIN (6 ACTIVITIES) -->
      <section class="crk-card">
        <div class="crk-card-head">
          <span>⚙️ Visual Blueprint: 6 Service Value Chain (SVC) Activities</span>
          <span class="crk-badge crk-b-ok">LO5 (2 Marks) • Flexible Non-Linear Operating Model</span>
        </div>
        <div class="crk-card-body">
          <svg viewBox="0 0 760 190" class="i4b-svg" role="img" aria-label="ITIL 4 Service Value Chain 6 Activities">
            <rect x="10" y="60" width="84" height="70" rx="10" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.6"></rect>
            <text x="52" y="99" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">Demand</text>

            <rect x="114" y="12" width="440" height="32" rx="9" fill="rgba(99,102,241,0.18)" stroke="#6366f1" stroke-width="1.5"></rect>
            <text x="334" y="33" text-anchor="middle" font-size="12.5" font-weight="800" fill="currentColor">PLAN — Vision, Current Status &amp; Improvement Direction</text>

            <rect x="114" y="54" width="98" height="82" rx="10" fill="rgba(14,165,233,0.18)" stroke="#0ea5e9" stroke-width="1.8"></rect>
            <text x="163" y="92" text-anchor="middle" font-size="13" font-weight="900" fill="currentColor">ENGAGE</text>
            <text x="163" y="109" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.8">External Channel</text>

            <rect x="224" y="54" width="106" height="82" rx="10" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="1.6"></rect>
            <text x="277" y="88" text-anchor="middle" font-size="11.5" font-weight="800" fill="currentColor">DESIGN &amp;</text>
            <text x="277" y="103" text-anchor="middle" font-size="11.5" font-weight="800" fill="currentColor">TRANSITION</text>
            <text x="277" y="119" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.8">Quality/Cost/Time</text>

            <rect x="342" y="54" width="96" height="82" rx="10" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="1.6"></rect>
            <text x="390" y="91" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">OBTAIN /</text>
            <text x="390" y="106" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">BUILD</text>

            <rect x="450" y="54" width="104" height="82" rx="10" fill="rgba(16,185,129,0.18)" stroke="#10b981" stroke-width="1.8"></rect>
            <text x="502" y="91" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">DELIVER &amp;</text>
            <text x="502" y="106" text-anchor="middle" font-size="12" font-weight="800" fill="currentColor">SUPPORT</text>

            <rect x="114" y="146" width="440" height="32" rx="9" fill="rgba(99,102,241,0.18)" stroke="#6366f1" stroke-width="1.5"></rect>
            <text x="334" y="167" text-anchor="middle" font-size="12.5" font-weight="800" fill="currentColor">IMPROVE — Continual Improvement Across All Activities &amp; 4 Dimensions</text>

            <rect x="572" y="60" width="84" height="70" rx="10" fill="rgba(14,165,233,0.14)" stroke="#0ea5e9" stroke-width="1.5"></rect>
            <text x="614" y="92" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">Products &amp;</text>
            <text x="614" y="107" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">Services</text>

            <rect x="668" y="60" width="82" height="70" rx="10" fill="rgba(16,185,129,0.22)" stroke="#10b981" stroke-width="2"></rect>
            <text x="709" y="100" text-anchor="middle" font-size="13.5" font-weight="900" fill="currentColor">VALUE</text>
          </svg>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     5. SCOPED STYLES (i4b- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('i4b-v2-styles')) return;
    document.getElementById('i4b-v1-styles')?.remove();
    const style = document.createElement('style');
    style.id = 'i4b-v2-styles';
    style.textContent = `
      .i4b-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); }
      .i4b-tab { padding: 7px 12px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 12px; font-weight: 750; cursor: pointer; white-space: nowrap; }
      .i4b-tab.active { background: var(--accent-gradient); color: #fff; }

      .i4b-item { padding: 13px 14px; border-radius: 12px; background: var(--bg-elevated); border: 1.5px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px; }
      .i4b-item.mastered { border-color: rgba(16, 185, 129, 0.55); background: rgba(16, 185, 129, 0.06); }
      .i4b-trap { padding: 8px 10px; border-radius: 8px; background: rgba(245, 158, 11, 0.10); border-left: 3px solid var(--status-warn, #f59e0b); font-size: 12px; line-height: 1.5; }
      .i4b-prog-bar { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .i4b-prog-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 220ms ease; }
      .i4b-svg { width: 100%; height: auto; display: block; color: var(--text-primary); }

      /* Heat-map dots */
      .i4b-hm-3 { color: var(--status-ok, #10b981); font-weight: 900; }
      .i4b-hm-2 { color: var(--accent-primary, #0ea5e9); font-weight: 800; }
      .i4b-hm-1 { color: var(--text-muted); }

      /* Interactive Speed Matcher */
      .i4b-match-grid { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.35fr); gap: 12px; }
      .i4b-mcard {
        width: 100%; text-align: left; padding: 11px 12px; border-radius: 10px;
        border: 1.5px solid var(--border-strong); background: var(--bg-elevated);
        color: var(--text-primary); font-size: 12.5px; line-height: 1.48; cursor: pointer;
        touch-action: manipulation; transition: border-color 140ms ease, background 140ms ease;
      }
      .i4b-mcard:hover:not(:disabled) { border-color: var(--accent-primary); }
      .i4b-mcard.selected { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.16); box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.3); font-weight: 800; }
      .i4b-mcard.matched { border-color: var(--status-ok); background: rgba(16, 185, 129, 0.14); color: var(--status-ok); opacity: 0.72; }
      .i4b-mcard.wrong { border-color: var(--status-crit); background: rgba(244, 63, 94, 0.14); }

      @media (max-width: 767px) {
        .i4b-tabs { flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .i4b-match-grid { grid-template-columns: 1fr; }
        .i4b-mcard { min-height: 46px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     6. RENDERERS
     ------------------------------------------------------------------------ */
  function matchesSearch(str) {
    const q = ui.search.trim().toLowerCase();
    return !q || String(str || '').toLowerCase().includes(q);
  }

  function renderUI() {
    if (!activeContainer) return;
    injectStyles();

    const mastery = loadMastery();
    const prog = getProgress();
    const mStats = loadMatchStats();

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">📘 Part 53 (v2.0): ITIL 4 Foundation 100% Mastery Vault</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="crk-badge crk-b-ok">LO1–LO7 + SVGs</span>
              <span class="crk-badge crk-b-info">MASTERY: ${prog.done}/${prog.total} (${prog.pct}%)</span>
              <button type="button" class="crk-btn primary" style="padding:5px 11px;font-size:11.5px;" id="i4bOpenMockBtn">🏆 Launch ITIL 4 Mocks →</button>
            </div>
          </div>
          <div class="crk-card-body">
            <div class="i4b-prog-bar"><div class="i4b-prog-fill" style="width:${prog.pct}%;"></div></div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <input type="search" id="i4bSearchInp" value="${esc(ui.search)}" placeholder="Search all 15 practices, LO7 rules, glossary terms, principles & AXELOS traps..." style="flex:1;min-width:200px;padding:8px 11px;border-radius:9px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);" />
              ${ui.aiBusy
                ? `<button type="button" class="crk-btn danger" id="i4bAiCancelBtn">⏹ Cancel AI Drill</button>`
                : `<button type="button" class="crk-btn ok" id="i4bAiDrillBtn">✨ AI AXELOS Trap Drill</button>`}
            </div>

            <div class="i4b-tabs">
              <button type="button" class="i4b-tab ${ui.tab === 'concepts'   ? 'active' : ''}" data-i4b-tab="concepts">📚 Key Concepts</button>
              <button type="button" class="i4b-tab ${ui.tab === 'principles' ? 'active' : ''}" data-i4b-tab="principles">🧭 7 Principles</button>
              <button type="button" class="i4b-tab ${ui.tab === 'svs'        ? 'active' : ''}" data-i4b-tab="svs">🔷 Visual SVGs + SVS/4D</button>
              <button type="button" class="i4b-tab ${ui.tab === 'lo7map'     ? 'active' : ''}" data-i4b-tab="lo7map">🗺️ LO7 Deep (42.5%) &amp; SVC Map</button>
              <button type="button" class="i4b-tab ${ui.tab === 'core7'      ? 'active' : ''}" data-i4b-tab="core7">🔥 7 Core Practices</button>
              <button type="button" class="i4b-tab ${ui.tab === 'recall8'    ? 'active' : ''}" data-i4b-tab="recall8">🎯 8 Recall Practices</button>
              <button type="button" class="i4b-tab ${ui.tab === 'matcher'    ? 'active' : ''}" data-i4b-tab="matcher">⚡ Speed Matcher (${mStats.roundsWon}W)</button>
              <button type="button" class="i4b-tab ${ui.tab === 'traps'      ? 'active' : ''}" data-i4b-tab="traps">⚠️ 10 Traps &amp; v5 Delta</button>
            </div>

            ${ui.aiOutput ? `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--accent-primary);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <strong>✨ Live AI AXELOS Practice Drill</strong>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="crk-badge crk-b-info">${esc(ui.aiMeta)}</span>
                    <button type="button" class="crk-btn" style="padding:2px 8px;font-size:11px;" id="i4bAiCloseBtn">✕</button>
                  </div>
                </div>
                <div id="i4bAiOut"></div>
              </div>
            ` : ''}
          </div>
        </section>

        ${ui.tab === 'concepts'   ? renderConceptsHtml(mastery) : ''}
        ${ui.tab === 'principles' ? renderPrinciplesHtml(mastery) : ''}
        ${ui.tab === 'svs'        ? renderSvsHtml(mastery) : ''}
        ${ui.tab === 'lo7map'     ? renderLo7MapHtml(mastery) : ''}
        ${ui.tab === 'core7'      ? renderPracticesHtml(CORE_PRACTICES, '7 Core ITIL 4 Practices (LO7 — 17/40 Exam Marks)', mastery) : ''}
        ${ui.tab === 'recall8'    ? renderPracticesHtml(RECALL_PRACTICES, '8 Recall-Only ITIL 4 Practices (LO6 — Purpose & Key Terms)', mastery) : ''}
        ${ui.tab === 'matcher'    ? renderMatcherHtml(mStats) : ''}
        ${ui.tab === 'traps'      ? renderTrapsHtml(mastery) : ''}
      </div>
    `;

    if (ui.aiOutput) {
      const outEl = activeContainer.querySelector('#i4bAiOut');
      if (outEl) {
        if (!ui.aiBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(outEl, ui.aiOutput);
        else { outEl.style.whiteSpace = 'pre-wrap'; outEl.textContent = ui.aiOutput; }
      }
    }

    wireEvents();
  }

  function renderConceptsHtml(mastery) {
    const items = KEY_CONCEPTS.filter((c) => matchesSearch(`${c.term} ${c.def} ${c.trap}`));
    return `
      <div class="crk-grid-2">
        ${items.map((c) => `
          <div class="i4b-item ${mastery[c.id] ? 'mastered' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong style="font-size:14px;">${esc(c.term)}</strong>
              <div style="display:flex;gap:5px;">
                <button type="button" class="crk-btn" style="padding:3px 8px;font-size:11px;" data-i4b-leitner="${esc(c.id)}" data-ldom="LO1 Key Concepts" data-lfront="Define ITIL 4 concept: ${esc(c.term)}" data-lback="${esc(`${c.def}\n\n${c.trap}`)}">+ 🧠</button>
                <button type="button" class="crk-btn ${mastery[c.id] ? 'ok' : ''}" style="padding:3px 8px;font-size:11px;" data-i4b-done="${esc(c.id)}">${mastery[c.id] ? '✓ Mastered' : 'Done'}</button>
              </div>
            </div>
            <div style="font-size:12.5px;line-height:1.55;">${esc(c.def)}</div>
            <div class="i4b-trap">⚠️ <strong>Exam Trap:</strong> ${esc(c.trap)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderPrinciplesHtml(mastery) {
    const items = GUIDING_PRINCIPLES.filter((p) => matchesSearch(`${p.name} ${p.rule} ${p.trap}`));
    return `
      <div class="crk-grid-2">
        ${items.map((p) => `
          <div class="i4b-item ${mastery[p.id] ? 'mastered' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong style="font-size:14px;"><span class="crk-badge crk-b-info" style="margin-right:5px;">#${p.num}</span>${esc(p.name)}</strong>
              <div style="display:flex;gap:5px;">
                <button type="button" class="crk-btn" style="padding:3px 8px;font-size:11px;" data-i4b-leitner="${esc(p.id)}" data-ldom="LO2 Guiding Principles" data-lfront="How do you apply ITIL 4 Guiding Principle: ${esc(p.name)}?" data-lback="${esc(`${p.rule}\n\n${p.trap}`)}">+ 🧠</button>
                <button type="button" class="crk-btn ${mastery[p.id] ? 'ok' : ''}" style="padding:3px 8px;font-size:11px;" data-i4b-done="${esc(p.id)}">${mastery[p.id] ? '✓ Mastered' : 'Done'}</button>
              </div>
            </div>
            <div style="font-size:12.5px;line-height:1.55;">${esc(p.rule)}</div>
            <div class="i4b-trap">⚠️ <strong>Exam Trap:</strong> ${esc(p.trap)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderSvsHtml(mastery) {
    return `
      ${renderVisualDiagramsHtml()}

      <section class="crk-card">
        <div class="crk-card-head"><span>🧭 The 4 Dimensions + External PESTLE Details</span></div>
        <div class="crk-card-body">
          <div class="crk-grid-2">
            ${FOUR_DIMENSIONS.filter((d) => matchesSearch(`${d.name} ${d.focus} ${d.trap}`)).map((d) => `
              <div class="i4b-item ${mastery[d.id] ? 'mastered' : ''}">
                <div style="display:flex;justify-content:space-between;gap:8px;">
                  <strong>${esc(d.name)}</strong>
                  <button type="button" class="crk-btn ${mastery[d.id] ? 'ok' : ''}" style="padding:3px 8px;font-size:11px;" data-i4b-done="${esc(d.id)}">${mastery[d.id] ? '✓' : 'Done'}</button>
                </div>
                <div style="font-size:12.5px;">${esc(d.focus)}</div>
                <div class="i4b-trap">${esc(d.trap)}</div>
              </div>
            `).join('')}
          </div>
          <div class="crk-grid-3">
            ${PESTLE_FACTORS.map((f) => `
              <div style="padding:9px 11px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12px;">
                <strong><span class="crk-badge crk-b-warn" style="margin-right:5px;">${f.code}</span>${esc(f.name)}</strong>
                <div style="color:var(--text-secondary);margin-top:3px;">${esc(f.desc)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <section class="crk-card">
        <div class="crk-card-head"><span>🔄 6 SVC Activities &amp; 7-Step Continual Improvement Model</span></div>
        <div class="crk-card-body">
          <div class="crk-grid-3">
            ${SVC_ACTIVITIES.map((a) => `
              <div class="i4b-item ${mastery[a.id] ? 'mastered' : ''}">
                <div style="display:flex;justify-content:space-between;gap:6px;">
                  <strong>${esc(a.name)}</strong>
                  <button type="button" class="crk-btn ${mastery[a.id] ? 'ok' : ''}" style="padding:2px 7px;font-size:10.5px;" data-i4b-done="${esc(a.id)}">${mastery[a.id] ? '✓' : 'Done'}</button>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);">${esc(a.desc)}</div>
              </div>
            `).join('')}
          </div>
          <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
            <strong style="font-size:12.5px;">🔄 7-Step Continual Improvement Model (Exact Order):</strong>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px;margin-top:8px;font-size:12px;">
              ${CI_STEPS.map((st) => `<div style="padding:6px 9px;border-radius:8px;background:var(--bg-surface);">${esc(st)}</div>`).join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderLo7MapHtml(mastery) {
    const dot = (n) => n === 3 ? '<span class="i4b-hm-3" title="Primary / High">●●● High</span>'
      : n === 2 ? '<span class="i4b-hm-2" title="Supporting / Med">●● Med</span>'
      : n === 1 ? '<span class="i4b-hm-1" title="Minor / Low">● Low</span>'
      : '<span class="i4b-hm-1">—</span>';

    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>🗺️ Official Practice ↔ Service Value Chain Contribution Heat-Map</span>
          <span class="crk-badge crk-b-ok">LO7 = 17 OF 40 MARKS (42.5%)</span>
        </div>
        <div class="crk-card-body">
          <div style="font-size:12px;color:var(--text-secondary);">Memorize the green <strong>●●● High</strong> cells — PeopleCert frequently asks which SVC activities a core practice contributes to MOST.</div>
          <div class="cert-scroll-x">
            <table style="width:100%;border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="text-align:left;border-bottom:2px solid var(--border-strong);">
                  <th style="padding:7px;">Core Practice</th>
                  <th style="padding:7px;">Plan</th>
                  <th style="padding:7px;">Improve</th>
                  <th style="padding:7px;">Engage</th>
                  <th style="padding:7px;">Design &amp; Trans.</th>
                  <th style="padding:7px;">Obtain/Build</th>
                  <th style="padding:7px;">Deliver &amp; Supp.</th>
                </tr>
              </thead>
              <tbody>
                ${SVC_HEATMAP.map((r) => `
                  <tr style="border-bottom:1px solid var(--border-subtle);">
                    <td style="padding:7px;"><strong>${esc(r.practice)}</strong><div style="font-size:11px;color:var(--text-muted);">${esc(r.note)}</div></td>
                    <td style="padding:7px;white-space:nowrap;">${dot(r.plan)}</td>
                    <td style="padding:7px;white-space:nowrap;">${dot(r.improve)}</td>
                    <td style="padding:7px;white-space:nowrap;">${dot(r.engage)}</td>
                    <td style="padding:7px;white-space:nowrap;">${dot(r.dt)}</td>
                    <td style="padding:7px;white-space:nowrap;">${dot(r.ob)}</td>
                    <td style="padding:7px;white-space:nowrap;">${dot(r.ds)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <div class="crk-grid-2">
        ${LO7_DEEP_RULES.filter((c) => matchesSearch(`${c.title} ${c.body} ${c.trap}`)).map((c) => `
          <div class="i4b-item ${mastery[c.id] ? 'mastered' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong style="font-size:14px;">${esc(c.title)}</strong>
              <div style="display:flex;gap:5px;">
                <button type="button" class="crk-btn" style="padding:3px 8px;font-size:11px;" data-i4b-leitner="${esc(c.id)}" data-ldom="LO7 Deep Practices" data-lfront="ITIL 4 LO7: Explain ${esc(c.title)}" data-lback="${esc(`${c.body}\n\nTrap: ${c.trap}`)}">+ 🧠</button>
                <button type="button" class="crk-btn ${mastery[c.id] ? 'ok' : ''}" style="padding:3px 8px;font-size:11px;" data-i4b-done="${esc(c.id)}">${mastery[c.id] ? '✓ Mastered' : 'Done'}</button>
              </div>
            </div>
            <div style="font-size:12.5px;line-height:1.58;white-space:pre-line;">${esc(c.body)}</div>
            <div class="i4b-trap">⚠️ <strong>LO7 Trap:</strong> ${esc(c.trap)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderPracticesHtml(list, heading, mastery) {
    const filtered = list.filter((p) => matchesSearch(`${p.name} ${p.purpose} ${p.keyTerms || ''} ${p.trap || ''}`));
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>${esc(heading)}</span>
          <span class="crk-badge crk-b-info">${filtered.length} / ${list.length} shown</span>
        </div>
        <div class="crk-card-body">
          <div class="crk-grid-2">
            ${filtered.map((p) => `
              <div class="i4b-item ${mastery[p.id] ? 'mastered' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                  <div>
                    <strong style="font-size:14px;">${esc(p.name)}</strong>
                    <div><span class="crk-badge crk-b-muted" style="margin-top:3px;">${esc(p.cat)}</span></div>
                  </div>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <button type="button" class="crk-btn" style="padding:3px 8px;font-size:11px;" data-i4b-leitner="${esc(p.id)}" data-ldom="ITIL Practices" data-lfront="What is the exact purpose & exam distinction of ${esc(p.name)}?" data-lback="${esc(`Purpose: ${p.purpose}\n\n${p.keyTerms || p.trap || ''}`)}">+ 🧠</button>
                    <button type="button" class="crk-btn ${mastery[p.id] ? 'ok' : ''}" style="padding:3px 8px;font-size:11px;" data-i4b-done="${esc(p.id)}">${mastery[p.id] ? '✓ Mastered' : 'Done'}</button>
                  </div>
                </div>
                <div style="font-size:12.5px;line-height:1.55;"><strong>Purpose:</strong> ${esc(p.purpose)}</div>
                ${p.keyTerms ? `<div style="font-size:12px;color:var(--text-secondary);line-height:1.5;"><strong>Exam Key Terms:</strong> ${esc(p.keyTerms)}</div>` : ''}
                ${p.trap ? `<div class="i4b-trap">⚠️ <strong>Recall Distinction:</strong> ${esc(p.trap)}</div>` : ''}
                ${p.labId ? `<div style="margin-top:auto;padding-top:4px;"><button type="button" class="crk-btn" style="padding:4px 10px;font-size:11.5px;" data-i4b-lab="${esc(p.labId)}">🚀 Practice Live in ${esc(p.labLabel)} →</button></div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderMatcherHtml(mStats) {
    const rd = ensureMatchRound();
    const matchedCount = Object.keys(rd.matched).length;
    const total = rd.left.length;
    const finished = matchedCount === total;

    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>⚡ LO6 Rapid Speed Matcher — Lock In 7/40 Exam Marks (17.5%)</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="crk-badge crk-b-ok">ROUNDS WON: ${mStats.roundsWon}${mStats.bestSec !== null ? ` • BEST: ${mStats.bestSec}s` : ''}</span>
            <button type="button" class="crk-btn ${ui.matchMode === 'practices' ? 'primary' : ''}" style="padding:4px 10px;font-size:11.5px;" data-mmode="practices">15 Practices (5/round)</button>
            <button type="button" class="crk-btn ${ui.matchMode === 'terms' ? 'primary' : ''}" style="padding:4px 10px;font-size:11.5px;" data-mmode="terms">7 Verbatim Terms</button>
          </div>
        </div>
        <div class="crk-card-body">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px;">
            <span style="color:var(--text-secondary);">Tap a <strong>${ui.matchMode === 'terms' ? 'Key Term' : 'Practice'}</strong> on the left, then tap its exact <strong>AXELOS definition / purpose</strong> on the right.</span>
            <span class="crk-badge ${finished ? 'crk-b-ok' : 'crk-b-info'}">MATCHED: ${matchedCount}/${total} • MISTAKES: ${rd.mistakes}</span>
          </div>

          ${finished ? `
            <div style="padding:13px;border-radius:11px;background:rgba(16,185,129,0.14);border:1.5px solid var(--status-ok);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <strong>🎉 Round Cleared in ${rd.completedSec}s with ${rd.mistakes} mistake${rd.mistakes === 1 ? '' : 's'}!</strong>
              <button type="button" class="crk-btn primary" id="i4bNextMatchBtn">↻ Deal Fresh Round →</button>
            </div>
          ` : ''}

          <div class="i4b-match-grid">
            <div style="display:flex;flex-direction:column;gap:8px;">
              ${rd.left.map((item) => {
                const isDone = Boolean(rd.matched[item.id]);
                const isSel = ui.selectedLeft === item.id;
                return `<button type="button" class="i4b-mcard ${isDone ? 'matched' : ''} ${isSel ? 'selected' : ''}" data-mleft="${esc(item.id)}" ${isDone ? 'disabled' : ''}>${isDone ? '✓ ' : ''}${esc(item.label)}</button>`;
              }).join('')}
            </div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              ${rd.right.map((item) => {
                const isDone = Boolean(rd.matched[item.id]);
                const isWrong = rd.wrongFlash === item.id;
                return `<button type="button" class="i4b-mcard ${isDone ? 'matched' : ''} ${isWrong ? 'wrong' : ''}" data-mright="${esc(item.id)}" ${isDone ? 'disabled' : ''}>${esc(item.desc)}</button>`;
              }).join('')}
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="crk-btn" id="i4bResetMatchBtn">↻ Shuffle New Round</button>
          </div>
        </div>
      </section>
    `;
  }

  function renderTrapsHtml(mastery) {
    const items = EXAM_TRAPS.filter((t) => matchesSearch(`${t.pair} ${t.wrong} ${t.right}`));
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>⚠️ Top 10 AXELOS ITIL 4 Foundation Exam Wording Traps</span>
          <span class="crk-badge crk-b-crit">HIGH FREQUENCY</span>
        </div>
        <div class="crk-card-body">
          <div class="cert-scroll-x">
            <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
              <thead>
                <tr style="text-align:left;border-bottom:2px solid var(--border-strong);">
                  <th style="padding:8px;">Concept Pair</th>
                  <th style="padding:8px;">❌ Common Exam Trap</th>
                  <th style="padding:8px;">✅ Exact Winning Rule</th>
                  <th style="padding:8px;">Action</th>
                </tr>
              </thead>
              <tbody>
                ${items.map((t) => `
                  <tr style="border-bottom:1px solid var(--border-subtle);${mastery[t.id] ? 'background:rgba(16,185,129,0.07);' : ''}">
                    <td style="padding:8px;"><strong>${esc(t.pair)}</strong></td>
                    <td style="padding:8px;color:var(--status-crit);">${esc(t.wrong)}</td>
                    <td style="padding:8px;color:var(--status-ok);">${esc(t.right)}</td>
                    <td style="padding:8px;white-space:nowrap;">
                      <button type="button" class="crk-btn" style="padding:3px 7px;font-size:11px;" data-i4b-leitner="${esc(t.id)}" data-ldom="Exam Traps" data-lfront="ITIL 4 Trap: Distinguish ${esc(t.pair)}" data-lback="${esc(`${t.right}\n(Avoid: ${t.wrong})`)}">+ 🧠</button>
                      <button type="button" class="crk-btn ${mastery[t.id] ? 'ok' : ''}" style="padding:3px 7px;font-size:11px;" data-i4b-done="${esc(t.id)}">${mastery[t.id] ? '✓' : 'Done'}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="crk-card">
        <div class="crk-card-head">
          <span>🆕 2026 Exam Strategy: ITIL 4 Foundation vs. ITIL Version 5 Bridge</span>
          <span class="crk-badge crk-b-info">ACTIVE THROUGH DEC 31, 2027</span>
        </div>
        <div class="crk-card-body" style="font-size:12.5px;line-height:1.6;">
          <div>• <strong>Official PeopleCert Weighting (40 Marks • 65% = 26/40 • 60m or 75m ESL):</strong> LO1 Key Concepts (5) • LO2 Guiding Principles (6) • LO3 4 Dimensions (2) • LO4 SVS (1) • LO5 SVC (2) • LO6 15 Practices Recall (7) • <strong>LO7 7 Core Practices in Detail (17 marks / 42.5%)</strong>.</div>
          <div>• <strong>ITIL 4 vs. Version 5:</strong> ITIL 4 Foundation remains active through <strong>Dec 31, 2027</strong> and qualifies as a prerequisite for higher modules. Confirm on your PeopleCert voucher that you booked ITIL 4 Foundation, and review the official sample paper included with your voucher once you score ≥85% consistently here.</div>
        </div>
      </section>
    `;
  }

  function wireEvents() {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-i4b-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.i4bTab; renderUI(); }));
    q('i4bSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI();
      const inp = activeContainer?.querySelector('#i4bSearchInp');
      if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
    });
    q('i4bOpenMockBtn')?.addEventListener('click', () => window.OpsModules?.open?.('cert-itil4-mocks'));
    q('i4bAiDrillBtn')?.addEventListener('click', runAIDrillForTab);
    q('i4bAiCancelBtn')?.addEventListener('click', () => { try { ui.aiCtrl?.abort(); } catch {} });
    q('i4bAiCloseBtn')?.addEventListener('click', () => { ui.aiOutput = ''; renderUI(); });

    activeContainer.querySelectorAll('[data-i4b-done]').forEach((b) => b.addEventListener('click', () => { toggleMastery(b.dataset.i4bDone); renderUI(); }));
    activeContainer.querySelectorAll('[data-i4b-leitner]').forEach((b) => b.addEventListener('click', () => sendToLeitner(b.dataset.i4bLeitner, b.dataset.ldom, b.dataset.lfront, b.dataset.lback)));
    activeContainer.querySelectorAll('[data-i4b-lab]').forEach((b) => b.addEventListener('click', () => window.OpsModules?.open?.(b.dataset.i4bLab)));

    // Speed Matcher events
    activeContainer.querySelectorAll('[data-mmode]').forEach((b) => b.addEventListener('click', () => {
      ui.matchMode = b.dataset.mmode;
      ui.matchRound = buildMatchRound(ui.matchMode);
      ui.selectedLeft = null;
      renderUI();
    }));
    const resetRound = () => { ui.matchRound = buildMatchRound(ui.matchMode); ui.selectedLeft = null; renderUI(); };
    q('i4bResetMatchBtn')?.addEventListener('click', resetRound);
    q('i4bNextMatchBtn')?.addEventListener('click', resetRound);

    activeContainer.querySelectorAll('[data-mleft]').forEach((b) => b.addEventListener('click', () => {
      ui.selectedLeft = ui.selectedLeft === b.dataset.mleft ? null : b.dataset.mleft;
      if (ui.matchRound) ui.matchRound.wrongFlash = '';
      renderUI();
    }));
    activeContainer.querySelectorAll('[data-mright]').forEach((b) => b.addEventListener('click', () => {
      const rd = ui.matchRound;
      if (!rd || !ui.selectedLeft) return;
      const rightId = b.dataset.mright;
      if (ui.selectedLeft === rightId) {
        rd.matched[rightId] = true;
        rd.wrongFlash = '';
        ui.selectedLeft = null;
        if (Object.keys(rd.matched).length === rd.left.length) {
          rd.completedSec = Math.max(1, Math.round((Date.now() - rd.startedAt) / 1000));
          saveMatchWin(rd.completedSec);
          activeCtx?.toast?.(`⚡ Matched all ${rd.left.length} in ${rd.completedSec}s!`);
        }
      } else {
        rd.mistakes++;
        rd.wrongFlash = rightId;
      }
      renderUI();
    }));
  }

  /* ------------------------------------------------------------------------
     7. PUBLIC API & MODULE REGISTRATION (PART 53 UNDER HUB 9)
     ------------------------------------------------------------------------ */
  window.OpsITIL4Blueprint = {
    version: '2.0-itil4-mastery',
    getProgress,
    getMatcherStats: loadMatchStats,
    counts: {
      concepts: KEY_CONCEPTS.length,
      principles: GUIDING_PRINCIPLES.length,
      dimensions: FOUR_DIMENSIONS.length,
      svcActivities: SVC_ACTIVITIES.length,
      lo7DeepRules: LO7_DEEP_RULES.length,
      corePractices: CORE_PRACTICES.length,
      recallPractices: RECALL_PRACTICES.length,
      traps: EXAM_TRAPS.length,
      verbatimTerms: VERBATIM_7_TERMS.length
    }
  };

  const meta = {
    part: '53',
    id: MODULE_ID,
    file: 'cert-itil4-blueprint.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '📘',
    name: 'ITIL 4 Foundation 100% Mastery Vault',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: 'SVS/4D/SVC visual SVG diagrams, LO7 Practice-SVC heat-map, 15-Practice Speed Matcher & 10 AXELOS traps.'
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