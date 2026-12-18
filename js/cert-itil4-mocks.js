/* ==========================================================================
   PART 54 (v2.0): OpsCommand 360 — ITIL 4 Foundation Official-Blueprint Mocks
   v2.0 Perfection Upgrade:
     - 160 unique, zero-overlap PeopleCert-calibrated questions (4 unseen 40-Q papers)
     - Exact official 40-mark weighting on EVERY paper:
         LO1 Key Concepts (5) • LO2 Guiding Principles (6) • LO3 4 Dimensions (2)
         LO4 SVS (1) • LO5 SVC (2) • LO6 15 Practices Recall (7) • LO7 7 Core Detail (17)
     - Includes missing-word [?], negative "NOT", and 2-of-4 paired-statement stems
     - Paper 5: Adaptive Weak-Domain Blitz drawn dynamically from all 160 Qs
     - 60-Min Standard / 75-Min ESL (+25% PeopleCert allowance) timer toggle
     - Live AI Infinite Mock Forge (Part 03 OpsAI) + Readiness Gate (Part 56)
   File: js/cert-itil4-mocks.js
   Exposes: window.OpsITIL4Mocks (100% compatible with Part 52 & Part 56)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID   = 'cert-itil4-mocks';
  const LS_AI_BANKS = 'ops360_itil4_ai_mocks_v1';
  const LS_PREFS    = 'ops360_itil4_mock_prefs_v2';

  const D1 = 'LO1 Key Concepts';
  const D2 = 'LO2 Guiding Principles';
  const D3 = 'LO3 4 Dimensions';
  const D4 = 'LO4 SVS';
  const D5 = 'LO5 SVC';
  const D6 = 'LO6 15 Practices Recall';
  const D7 = 'LO7 7 Core Practices';

  /* ------------------------------------------------------------------------
     PAPER 1 (40 UNIQUE Qs: 5 / 6 / 2 / 1 / 2 / 7 / 17) — OFFICIAL BLUEPRINT
     Tuple: [id, domain, stem, [A, B, C, D], answerIndex, rationale]
     ------------------------------------------------------------------------ */
  const PAPER_1_TUPLES = [
    // LO1: 5
    ['i4-001', D1, 'Which statement BEST describes how value is created in ITIL 4?',
      ['Delivered unilaterally by the provider once an SLA is signed.',
       'Co-created through active collaboration between providers and consumers.',
       'Created solely by the sponsor authorizing the IT budget.',
       'Measured exclusively by infrastructure uptime percentages.'], 1,
      'ITIL 4 centers on value co-creation through active collaboration between service providers and consumers.'],
    ['i4-002', D1, 'What is the definition of "warranty"?',
      ['Functionality offered by a product or service to meet a particular need.',
       'A tangible or intangible deliverable of an activity.',
       'Assurance that a product or service will meet agreed requirements.',
       'A possible event that could cause harm or loss.'], 2,
      'Warranty ("fit for use") assures availability, capacity, security, and continuity; Utility ("fit for purpose") is functionality.'],
    ['i4-003', D1, 'Which role defines the requirements for a service and takes responsibility for the outcomes of service consumption?',
      ['User', 'Sponsor', 'Customer', 'Change authority'], 2,
      'Customer defines requirements & owns outcomes; User uses the service; Sponsor authorizes the budget.'],
    ['i4-004', D1, 'A backup service generates a nightly audit report, enabling a bank to pass compliance inspection. What are the report and passing the inspection respectively?',
      ['Outcome and output', 'Output and outcome', 'Utility and cost', 'Warranty and risk'], 1,
      'The report is an Output (deliverable); passing the compliance inspection is the Outcome (stakeholder result).'],
    ['i4-005', D1, 'Which THREE components may be included in a service offering?',
      ['Goods, access to resources, and service actions',
       'Hardware, software, and personnel',
       'Utility, warranty, and SLAs',
       'Incidents, problems, and changes'], 0,
      'A service offering combines Goods (ownership transfers), Access to resources (licensed use), and Service actions.'],

    // LO2: 6
    ['i4-006', D2, 'Which guiding principle recommends using direct observation rather than relying solely on reports before redesigning work?',
      ['Focus on value', 'Start where you are', 'Keep it simple and practical', 'Optimize and automate'], 1,
      '"Start where you are" advises direct observation of the current state to reuse what already works.'],
    ['i4-007', D2, 'A team breaks a 12-month ITSM migration into 3-week releases and adjusts priorities after each demo. Which principle is MOST clearly applied?',
      ['Progress iteratively with feedback', 'Think and work holistically', 'Optimize and automate', 'Start where you are'], 0,
      'Timeboxed iterations with feedback loops reduce risk and speed up course correction.'],
    ['i4-008', D2, 'What should an organization ALWAYS do BEFORE automating an existing manual process?',
      ['Purchase an enterprise AI tool first',
       'Simplify and optimize the process to remove wasteful steps',
       'Eliminate all human oversight immediately',
       'Require unanimous approval from every department'], 1,
      'Under "Optimize and automate", automating waste only produces broken outputs faster.'],
    ['i4-009', D2, 'A lead removes four redundant approval gates that add zero risk reduction. Which guiding principle is being followed?',
      ['Keep it simple and practical', 'Start where you are', 'Focus on value', 'Collaborate and promote visibility'], 0,
      '"Keep it simple and practical" eliminates steps, metrics, or controls that provide no useful outcome.'],
    ['i4-010', D2, 'Which guiding principle emphasizes that no service, practice, department, or supplier stands alone?',
      ['Collaborate and promote visibility', 'Focus on value', 'Think and work holistically', 'Progress iteratively with feedback'], 2,
      '"Think and work holistically" considers all 4 Dimensions and end-to-end value streams together.'],
    ['i4-011', D2, 'Why does "Focus on value" require understanding Customer Experience (CX) and User Experience (UX)?',
      ['Because value is defined by stakeholder perception, not internal IT assumptions.',
       'Because CX replaces all technical monitoring.',
       'Because sponsors only fund zero-risk projects.',
       'Because users write all vendor contracts.'], 0,
      'Value is subjective and perceived by consumers; knowing CX/UX anchors every activity to real value.'],

    // LO3: 2
    ['i4-012', D3, 'Which dimension of service management covers roles, responsibilities, organizational culture, and staff competencies?',
      ['Value streams and processes', 'Organizations and people', 'Partners and suppliers', 'Information and technology'], 1,
      'Organizations and people focuses on formal structures, roles, culture, staffing, and skills.'],
    ['i4-013', D3, 'Which external factor framework influences and constrains ALL four dimensions of service management?',
      ['SWOT', 'PESTLE', 'RACI', 'ITSM'], 1,
      'Political, Economic, Social, Technological, Legal, and Environmental (PESTLE) factors constrain all 4 dimensions.'],

    // LO4: 1
    ['i4-014', D4, 'What are the inputs and output of the ITIL Service Value System (SVS)?',
      ['Inputs: Incidents and Changes; Output: SLAs',
       'Inputs: Opportunity and Demand; Output: Value',
       'Inputs: Budget and Hardware; Output: Outputs',
       'Inputs: Governance and Practices; Output: Processes'], 1,
      'The SVS converts Opportunity and Demand into Value through its five core components.'],

    // LO5: 2
    ['i4-015', D5, 'Which Service Value Chain activity ensures a shared understanding of vision, current status, and improvement direction across all 4 dimensions?',
      ['Engage', 'Plan', 'Improve', 'Design and transition'], 1,
      'Plan provides shared understanding of vision, current status, and improvement direction.'],
    ['i4-016', D5, 'Which Service Value Chain activity ensures service components are available when and where needed and meet agreed specifications?',
      ['Obtain/build', 'Deliver and support', 'Design and transition', 'Engage'], 0,
      'Obtain/build acquires or builds service components to specification when and where needed.'],

    // LO6: 7
    ['i4-017', D6, 'Which practice has the purpose of making new and changed services and features available for use?',
      ['Deployment management', 'Release management', 'Change enablement', 'Service configuration management'], 1,
      'Release management makes features AVAILABLE for use; Deployment moves technical components into live environments.'],
    ['i4-018', D6, 'Which practice has the purpose of moving new or changed hardware, software, documentation, or processes to live environments?',
      ['Release management', 'Deployment management', 'IT asset management', 'Change enablement'], 1,
      'Deployment management moves components to live (or staging/test) environments.'],
    ['i4-019', D6, 'What is the definition of an "IT asset"?',
      ['Any component that needs to be managed to deliver an IT service',
       'Any financially valuable component that can contribute to the delivery of an IT product or service',
       'Any change of state that has significance for a service',
       'Any documented workaround in the KEDB'], 1,
      'IT Asset = financially valuable component (cost/license/lifecycle); CI = component managed to deliver a service.'],
    ['i4-020', D6, 'Which practice ensures accurate and reliable information about the configuration of services and the CIs supporting them is available when and where needed?',
      ['IT asset management', 'Monitoring and event management', 'Service configuration management', 'Problem management'], 2,
      'Service configuration management tracks CIs and their operational dependencies.'],
    ['i4-021', D6, 'Which practice systematically observes services and components, and records and reports selected changes of state identified as events?',
      ['Incident management', 'Information security management', 'Monitoring and event management', 'Service level management'], 2,
      'Monitoring and event management observes services and classifies state changes as events.'],
    ['i4-022', D6, 'Which practice has the purpose of protecting the information needed by the organization to conduct its business?',
      ['Service configuration management', 'Information security management', 'Supplier management', 'Relationship management'], 1,
      'Information security management protects CIA plus authentication and non-repudiation.'],
    ['i4-023', D6, 'Which practice establishes and nurtures links between the organization and its stakeholders at strategic and tactical levels?',
      ['Service desk', 'Supplier management', 'Relationship management', 'Service level management'], 2,
      'Relationship management builds and maintains strategic and tactical stakeholder relationships.'],

    // LO7: 17
    ['i4-024', D7, 'What is the primary purpose of Incident Management?',
      ['Identify permanent root causes of recurring outages',
       'Minimize negative impact of incidents by restoring normal service operation as quickly as possible',
       'Authorize all infrastructure changes before deployment',
       'Fulfill all pre-defined user access requests'], 1,
      'Incident management restores normal operation ASAP; root cause belongs to Problem management.'],
    ['i4-025', D7, 'Which technique brings specialists from multiple teams together simultaneously to resolve complex or major incidents without ticket ping-pong?',
      ['Watermelon reporting', 'Swarming', 'Emergency CAB', 'PESTLE analysis'], 1,
      'Swarming unites cross-functional specialists immediately to diagnose complex incidents faster.'],
    ['i4-026', D7, 'How should incidents be prioritized in Incident Management?',
      ['Strictly first-in, first-out (FIFO)',
       'Based on an agreed classification so highest business-impact incidents are resolved first',
       'Always in favor of the shortest ticket description',
       'Only after Problem Management completes root cause analysis'], 1,
      'Incidents are prioritized by agreed business impact and urgency to minimize business disruption.'],
    ['i4-027', D7, 'What are the THREE distinct phases of Problem Management?',
      ['Detection, Escalation, Closure',
       'Problem identification, Problem control, and Error control',
       'Plan, Engage, Deliver',
       'Triage, Mitigation, Postmortem'], 1,
      'Problem management consists of Problem Identification, Problem Control, and Error Control.'],
    ['i4-028', D7, 'What is a "known error"?',
      ['An incident that happened more than three times',
       'A problem that has been analyzed but has not been resolved',
       'A problem that has been permanently fixed and closed',
       'A pre-authorized standard change'], 1,
      'Verbatim definition: a Known Error is a problem that HAS been analyzed but NOT yet resolved.'],
    ['i4-029', D7, 'During Problem Control, how should problems be prioritized for analysis?',
      ['By the risk they pose — it is not essential to analyze every problem',
       'Every problem must be permanently resolved regardless of cost',
       'Strictly by the oldest ticket ID',
       'Only problems escalated by external suppliers'], 0,
      'Problem Control prioritizes by risk; fixing low-impact problems may not be cost-effective.'],
    ['i4-030', D7, 'Which type of change is low-risk, pre-authorized, well-understood, and follows a documented procedure?',
      ['Normal change', 'Emergency change', 'Standard change', 'Major change'], 2,
      'Standard changes are assessed once when defined, then pre-authorized for repeatable execution.'],
    ['i4-031', D7, 'Which type of change must be implemented as soon as possible, such as to resolve a major outage or critical vulnerability?',
      ['Standard change', 'Normal change', 'Emergency change', 'Automatic change'], 2,
      'Emergency changes require expedited (never skipped) assessment and authorization.'],
    ['i4-032', D7, 'Who should act as the Change Authority for a Normal Change?',
      ['Always the CEO regardless of risk',
       'A person or group matched to the risk and scope of the change',
       'No authority is required for normal changes',
       'Only the Service Desk agent'], 1,
      'ITIL 4 decentralizes change authority to match risk—from peer review to senior CAB/authorities.'],
    ['i4-033', D7, 'Which statement about Service Request Management is TRUE?',
      ['Service requests represent unplanned service interruptions.',
       'Service requests are pre-defined, user-initiated normal delivery actions that should be standardized and automated where possible.',
       'Every service request requires an Emergency Change.',
       'Service requests must never use self-service portals.'], 1,
      'Standardization, automation, and self-service are core to efficient Service Request Management.'],
    ['i4-034', D7, 'What is the MOST important skillset for modern Service Desk staff as automation resolves routine tickets?',
      ['Deep kernel programming only',
       'Empathy, incident analysis, effective communication, and emotional intelligence',
       'Vendor legal contract drafting',
       'Hardware motherboard soldering'], 1,
      'Service Desk acts as the empathetic human SPOC for users, strongly shaping UX.'],
    ['i4-035', D7, 'Which practice captures demand for incident resolution and service requests and serves as the entry point and SPOC for all users?',
      ['Incident management', 'Service desk', 'Service request management', 'Relationship management'], 1,
      'Verbatim purpose of the Service Desk practice.'],
    ['i4-036', D7, 'What does the "Watermelon SLA Effect" describe in Service Level Management?',
      ['SLAs reviewed only quarterly',
       'Green technical metrics masking an unhappy customer ("red on the inside")',
       'Combining goods and access into one offering',
       'Splitting an SLA into multiple OLAs'], 1,
      'Watermelon SLAs occur when isolated technical targets look green while business outcomes fail.'],
    ['i4-037', D7, 'Which TWO SVC activities does Service Level Management contribute to MOST strongly?',
      ['Plan and Engage', 'Obtain/build and Deliver & support', 'Improve and Obtain/build', 'Design & transition only'], 0,
      'SLM primarily drives Plan (setting service targets) and Engage (aligning customer expectations).'],
    ['i4-038', D7, 'In the 7-step Continual Improvement Model, which step immediately follows "Where are we now?"',
      ['What is the vision?', 'Where do we want to be?', 'How do we get there?', 'Did we get there?'], 1,
      'Order: 1. Vision → 2. Where are we now? → 3. Where do we want to be? → 4. How do we get there? → 5. Take action → 6. Did we get there? → 7. Keep momentum.'],
    ['i4-039', D7, 'Who is responsible for Continual Improvement in an ITIL 4 organization?',
      ['Only the dedicated Continual Improvement Manager',
       'Only executive governance',
       'Everyone in the organization',
       'Only external partners'], 2,
      'Continual improvement is everyone’s responsibility, even if a small dedicated team coordinates it.'],
    ['i4-040', D7, 'Where should improvement ideas be captured, prioritized, and re-prioritized as business needs evolve?',
      ['Known Error Database (KEDB)', 'Continual Improvement Register (CIR)', 'CMDB', 'Change Schedule'], 1,
      'The Continual Improvement Register (CIR) tracks and prioritizes improvement ideas over time.']
  ];

  /* ------------------------------------------------------------------------
     PAPER 2 (40 UNIQUE Qs: 5 / 6 / 2 / 1 / 2 / 7 / 17) — AXELOS TRAPS & LISTS
     ------------------------------------------------------------------------ */
  const PAPER_2_TUPLES = [
    // LO1: 5
    ['i4-041', D1, 'Identify the missing words: "A service is a means of enabling value co-creation by facilitating [?] that customers want to achieve, without the customer having to manage specific [?]."',
      ['outputs; SLAs and OLAs', 'outcomes; costs and risks', 'processes; hardware and software', 'warranties; incidents and problems'], 1,
      'Verbatim AXELOS definition: facilitating OUTCOMES without managing specific COSTS AND RISKS.'],
    ['i4-042', D1, 'Which statement about costs and risks in a service relationship is CORRECT?',
      ['A service removes ALL costs and ALL risks from the consumer.',
       'A service removes some costs and risks from the consumer while imposing new ones.',
       'Only the provider bears risk; consumers only pay money.',
       'Risks imposed on consumers are ignored in ITIL 4.'], 1,
      'Services rebalance costs and risks — removing some while introducing subscription fees or vendor dependencies.'],
    ['i4-043', D1, 'A Finance VP approves the annual budget for an HR SaaS app used daily by staff, while the HR Director defines its requirements. Who is the Sponsor?',
      ['The staff', 'The HR Director', 'The Finance VP', 'The SaaS vendor'], 2,
      'Sponsor authorizes the budget (Finance VP); Customer defines requirements (HR Director); Users are staff.'],
    ['i4-044', D1, 'Which TWO statements about Utility and Warranty are CORRECT?\n1. Utility determines whether a service is "fit for purpose".\n2. Warranty is strictly about what features a service offers.\n3. Both utility and warranty are needed to facilitate outcomes.\n4. Warranty alone guarantees value co-creation.',
      ['1 and 2', '1 and 3', '2 and 4', '3 and 4'], 1,
      'Statements 1 and 3 are true. Warranty is "fit for use" (availability/security/capacity/continuity), not features.'],
    ['i4-045', D1, 'A provider transfers permanent ownership of a physical laptop to a consumer. Which service offering component is this?',
      ['Access to resources', 'Service actions', 'Goods', 'Service consumption'], 2,
      'Goods involve transfer of ownership from the service provider to the consumer.'],

    // LO2: 6
    ['i4-046', D2, 'Which action is NOT recommended under "Collaborate and promote visibility"?',
      ['Involving the right stakeholders to improve buy-in',
       'Making queues and bottlenecks visible',
       'Requiring unanimous consensus from every stakeholder before acting',
       'Breaking down silos across Dev, Ops, and Support'], 2,
      'AXELOS explicitly warns that collaboration does NOT mean waiting for consensus from everyone.'],
    ['i4-047', D2, 'A manager builds a rigid 18-step ticket rule just for a rare edge case that happened once in 4 years. Which guiding principle is violated?',
      ['Keep it simple and practical', 'Start where you are', 'Optimize and automate', 'Collaborate and promote visibility'], 0,
      '"Keep it simple and practical" advises designing for the common case, not every rare exception.'],
    ['i4-048', D2, 'Which TWO actions align with "Start where you are"?\n1. Tear down all legacy processes immediately for a clean slate.\n2. Observe the existing service directly rather than trusting stale reports alone.\n3. Assess what can be reused before building something new.\n4. Automate every manual step before measuring outcomes.',
      ['1 and 4', '2 and 3', '1 and 3', '2 and 4'], 1,
      'Start where you are = direct observation (2) and reusing valuable existing elements (3).'],
    ['i4-049', D2, 'How do the 7 ITIL Guiding Principles relate to each other?',
      ['Only one principle should be chosen per initiative.',
       'They interact with and depend upon each other and should be considered together.',
       'They apply only to IT Operations, never business teams.',
       'They must be executed sequentially from Principle 1 to 7.'], 1,
      'Guiding principles are universal, enduring recommendations that interact together.'],
    ['i4-050', D2, 'Releasing a Minimum Viable Product (MVP) to gather real user feedback early BEST illustrates which principle?',
      ['Start where you are', 'Progress iteratively with feedback', 'Think and work holistically', 'Keep it simple and practical'], 1,
      'MVPs and timeboxed iterations enable rapid feedback loops and reduced risk.'],
    ['i4-051', D2, 'Which guiding principle states that human intervention should ONLY occur where it genuinely contributes value?',
      ['Focus on value', 'Optimize and automate', 'Think and work holistically', 'Start where you are'], 1,
      '"Optimize and automate" frees humans from repeatable toil after simplifying the workflow.'],

    // LO3: 2
    ['i4-052', D3, 'Which of the following is NOT one of the four dimensions of service management?',
      ['Organizations and people', 'Information and technology', 'Governance and compliance', 'Value streams and processes'], 2,
      'Governance is a component of the SVS, NOT one of the 4 Dimensions (the 4th is Partners and suppliers).'],
    ['i4-053', D3, 'In the "Information and technology" dimension, technology applies to which scope?',
      ['Only internal ITSM ticketing tools',
       'Only external customer apps',
       'Both service management workflows AND the products/services delivered to consumers',
       'Only physical data-center cables'], 2,
      'Information and technology spans both internal ITSM tools/CMDBs and delivered products/services.'],

    // LO4: 1
    ['i4-054', D4, 'Which of the following is NOT one of the five components of the Service Value System (SVS)?',
      ['Guiding principles', 'Practices', 'Partners and suppliers', 'Continual improvement'], 2,
      'Partners and suppliers is one of the 4 Dimensions, NOT one of the 5 SVS components.'],

    // LO5: 2
    ['i4-055', D5, 'Which statement about the 6 Service Value Chain (SVC) activities is CORRECT?',
      ['Every value stream must execute all 6 activities in strict linear order.',
       'All incoming and outgoing external interactions happen via "Engage", and activities combine flexibly.',
       '"Improve" applies only to "Deliver and support".',
       '"Plan" runs only once every five years.'], 1,
      'SVC is a flexible operating model — value streams traverse activities in any needed sequence, with Engage handling external interactions.'],
    ['i4-056', D5, 'Which Service Value Chain activity ensures products and services continually meet expectations for quality, costs, and time to market?',
      ['Design and transition', 'Obtain/build', 'Plan', 'Deliver and support'], 0,
      'Memorize Design & Transition’s 3 keywords: quality, costs, and time to market.'],

    // LO6: 7
    ['i4-057', D6, 'A pipeline pushes code to production servers Tuesday, and Product turns on the feature flag Thursday. Which two practices are Tuesday and Thursday respectively?',
      ['Release management, then Deployment management',
       'Deployment management, then Release management',
       'Change enablement, then Incident management',
       'ITAM, then Service configuration management'], 1,
      'Deployment moves components to live (Tuesday); Release makes features available for use (Thursday).'],
    ['i4-058', D6, 'Which statement distinguishes IT Asset Management (ITAM) from Service Configuration Management?',
      ['ITAM focuses on financial value, cost, licensing, and compliance; Service Configuration Management focuses on CIs and operational dependencies.',
       'ITAM only tracks cloud apps; Service Config only tracks laptops.',
       'Service Config manages vendor contracts; ITAM resolves incidents.',
       'Both practices have identical purposes.'], 0,
      'ITAM = financially valuable assets; Service Configuration Management = CIs and service topology.'],
    ['i4-059', D6, 'What is the definition of an "event" in Monitoring and Event Management?',
      ['Any unplanned outage affecting over 50 users',
       'Any change of state that has significance for the management of a service or other CI',
       'A scheduled maintenance window',
       'A password reset request'], 1,
      'Verbatim definition: any change of state with significance for managing a service or CI.'],
    ['i4-060', D6, 'Information Security Management balances CIA alongside which TWO additional objectives?',
      ['Utility and Warranty', 'Authentication and Non-repudiation', 'Speed and Scalability', 'Cost and Compliance'], 1,
      'InfoSec protects Confidentiality, Integrity, Availability, Authentication, and Non-repudiation.'],
    ['i4-061', D6, 'Which practice is classified as a TECHNICAL management practice in ITIL 4?',
      ['Release management', 'Deployment management', 'Change enablement', 'Service configuration management'], 1,
      'Deployment management is a Technical Management Practice; Release is a Service Management Practice.'],
    ['i4-062', D6, 'Which practice is classified as a GENERAL management practice in ITIL 4 Foundation?',
      ['Incident management', 'Service desk', 'Supplier management', 'Monitoring and event management'], 2,
      'Foundation General practices: Continual improvement, Information security, Relationship, and Supplier management.'],
    ['i4-063', D6, 'What is the definition of a "configuration item (CI)"?',
      ['Any financially valuable software license',
       'Any component that needs to be managed in order to deliver an IT service',
       'Any root cause of recurring incidents',
       'Any pre-authorized standard change'], 1,
      'Verbatim definition: any component that needs to be managed in order to deliver an IT service.'],

    // LO7: 17
    ['i4-064', D7, 'Which statement about Emergency Changes is CORRECT?',
      ['They skip all risk assessment and authorization to save time.',
       'They still require assessment and authorization, expedited and often handled by a separate emergency change authority.',
       'They are pre-authorized like standard changes.',
       'They never appear in the change schedule or logs.'], 1,
      'Emergency changes are EXPEDITED, never unassessed or unauthorized.'],
    ['i4-065', D7, 'How does Change Enablement differ from Organizational Change Management (OCM)?',
      ['Change Enablement manages technical/service changes; OCM manages the people side of change (culture, adoption, training).',
       'OCM approves firewall rules; Change Enablement hires staff.',
       'They are exact synonyms in ITIL 4.',
       'Change Enablement only applies to external suppliers.'], 0,
      'Top LO7 trap: Change Enablement = products/services; Organizational Change Management = people side.'],
    ['i4-066', D7, 'What is the main purpose of the Change Schedule?',
      ['To replace the CMDB completely',
       'To help plan changes, assist in communication, avoid conflicts, and assign resources',
       'To automatically approve all emergency changes',
       'To record end-user compliments and complaints'], 1,
      'The Change Schedule coordinates timing, comms, conflict avoidance, and post-change incident correlation.'],
    ['i4-067', D7, 'What is the definition of a "workaround" in Problem Management?',
      ['A permanent code fix deployed to production',
       'A solution that reduces or eliminates the impact of an incident or problem for which a full resolution is not yet available',
       'Closing a ticket without notifying the user',
       'A pre-approved standard service request'], 1,
      'Workarounds restore/protect service while a permanent fix is unavailable (and may become permanent if fixes aren’t cost-effective).'],
    ['i4-068', D7, 'Which statement about Error Control (the 3rd phase of Problem Management) is CORRECT?',
      ['It only logs brand-new incidents from users.',
       'It manages Known Errors, evaluates permanent solutions via Change Enablement, and regularly reassesses open Known Errors.',
       'It bypasses Change Enablement when applying permanent fixes.',
       'It prohibits documenting workarounds.'], 1,
      'Error Control manages Known Errors, initiates RFCs for permanent fixes, and reassesses unresolved Known Errors.'],
    ['i4-069', D7, 'Can a workaround ever become a PERMANENT way of dealing with a problem?',
      ['No — ITIL 4 requires every problem to receive a permanent code fix.',
       'Yes — when resolving the problem permanently is not viable or cost-effective.',
       'Only if the customer agrees to waive all SLAs.',
       'Only for Emergency Changes.'], 1,
      'AXELOS explicitly notes that a workaround may become permanent if fixing the root cause is not cost-effective.'],
    ['i4-070', D7, 'Which TWO statements about Incident Management are CORRECT?\n1. Every incident should be logged and managed to ensure timely resolution.\n2. Simple incidents may be resolved by users via self-help.\n3. Incident management is responsible for permanently eliminating root causes.\n4. All incidents must escalate sequentially L1 → L2 → L3.',
      ['1 and 2', '2 and 3', '1 and 4', '3 and 4'], 0,
      'Log/manage all incidents (1) and allow self-help for simple ones (2); swarming avoids rigid L1→L2→L3 ping-pong.'],
    ['i4-071', D7, 'Which TWO specialized incident types require SEPARATE, dedicated handling procedures under Incident Management?',
      ['Password resets and printer jams',
       'Major incidents and Information security incidents',
       'Standard changes and service requests',
       'Hardware procurement and software licensing'], 1,
      'ITIL 4 specifies separate procedures for Major Incidents and Information Security Incidents.'],
    ['i4-072', D7, 'Which TWO SVC activities does Incident Management contribute to MOST strongly?',
      ['Plan and Obtain/build', 'Engage and Deliver & support', 'Plan and Design & transition', 'Improve only'], 1,
      'Incident Management primarily supports Deliver & support (restoration) and Engage (user comms).'],
    ['i4-073', D7, 'Which of the following is ONE of the four official guidelines for Service Request Management?',
      ['Fulfill every service request manually without automation.',
       'Establish clear policies regarding what service requests will be approved (financial, security, authorization).',
       'Treat all service requests as Priority 1 incidents.',
       'Hide expected fulfillment times from end users.'], 1,
      '4 guidelines: standardize/automate, clear approval policies, realistic fulfillment expectations, continual improvement.'],
    ['i4-074', D7, 'A new employee onboarding request triggers laptop provisioning, VPN setup, and manager approval. How is this classified?',
      ['A Major Incident', 'A complex Service Request', 'A Known Error', 'An Emergency Change'], 1,
      'Even complex multi-step pre-defined user requests remain Service Requests, not incidents.'],
    ['i4-075', D7, 'Which Service Desk archetype uses geographically dispersed remote agents appearing to users as one single unified desk?',
      ['Local service desk', 'Centralized service desk', 'Virtual service desk', 'Single-tier desk'], 2,
      'Virtual service desks let distributed/remote agents collaborate as a single seamless desk.'],
    ['i4-076', D7, 'Which statement about the Service Desk is TRUE?',
      ['It has minimal impact on how users perceive the IT organization.',
       'It has a major influence on User Experience (UX) and how the entire service provider is perceived.',
       'It only accepts phone calls, never portals or chat.',
       'It must solve 100% of technical issues without escalating.'], 1,
      'As the human face and SPOC, the Service Desk heavily shapes UX and organizational perception.'],
    ['i4-077', D7, 'Which statement about Service Level Agreements (SLAs) is MOST accurate?',
      ['SLAs should be written in dense technical jargon.',
       'SLAs should relate to defined business outcomes, not just isolated operational metrics.',
       'Once signed, SLAs require zero ongoing engagement.',
       'SLAs are strictly internal agreements between IT teams.'], 1,
      'SLAs must use plain language tied to business outcomes and active customer engagement.'],
    ['i4-078', D7, 'Why is "active engagement and listening" critical in Service Level Management?',
      ['To understand evolving customer perceptions and avoid Watermelon SLAs.',
       'To replace all automated monitoring tools.',
       'To transfer incident logging to customers.',
       'To eliminate the need for a Service Desk.'], 0,
      'Listening and relationship building ensure SLA targets match what customers truly value.'],
    ['i4-079', D7, 'In the 7-step Continual Improvement Model, which step evaluates KPIs and metrics after taking action?',
      ['Step 2: Where are we now?', 'Step 5: Take action', 'Step 6: Did we get there?', 'Step 7: How do we keep the momentum going?'], 2,
      'Step 6 ("Did we get there?") checks metrics against targets after Step 5 ("Take action").'],
    ['i4-080', D7, 'During Step 2 ("Where are we now?") of the Continual Improvement Model, what key activity occurs?',
      ['Executing the change backlog',
       'Performing objective baseline assessments of the current state',
       'Marketing completed successes',
       'Drafting the corporate vision'], 1,
      'Baseline assessments establish an objective starting point to measure progress against.']
  ];

  /* ------------------------------------------------------------------------
     PAPER 3 (40 UNIQUE Qs: 5 / 6 / 2 / 1 / 2 / 7 / 17) — SCENARIO & DEPTH
     ------------------------------------------------------------------------ */
  const PAPER_3_TUPLES = [
    // LO1: 5
    ['i4-081', D1, 'Which statement BEST defines "service management"?',
      ['A set of specialized organizational capabilities for enabling value for customers in the form of services.',
       'A software tool used to log and close IT tickets.',
       'The physical hardware inside a cloud data center.',
       'A financial contract between a sponsor and a supplier.'], 0,
      'Verbatim AXELOS definition of Service Management.'],
    ['i4-082', D1, 'A streaming platform lets subscribers watch movies online under a monthly license without transferring ownership of the servers or films. Which service offering component is this?',
      ['Goods', 'Access to resources', 'Service actions', 'Cost removal'], 1,
      'Access to resources grants licensed/agreed access without transferring ownership.'],
    ['i4-083', D1, 'A field technician installs and configures a Wi-Fi router at a customer’s branch office. Which service offering component is the installation work?',
      ['Goods', 'Access to resources', 'Service actions', 'Warranty'], 2,
      'Service actions are tasks performed by the service provider to address a consumer’s needs.'],
    ['i4-084', D1, 'Identify the missing word: "A(n) [?] is a person or a group of people that has its own functions with responsibilities, authorities, and relationships to achieve its objectives."',
      ['Service desk', 'Organization', 'Value stream', 'Practice'], 1,
      'Verbatim AXELOS definition of an Organization.'],
    ['i4-085', D1, 'Which TWO activities are part of a Service Relationship?\n1. Service provision\n2. Service consumption\n3. Hardware manufacturing\n4. External PESTLE legislation',
      ['1 and 2', '1 and 3', '2 and 4', '3 and 4'], 0,
      'Service relationships comprise Service Provision, Service Consumption, and Service Relationship Management.'],

    // LO2: 6
    ['i4-086', D2, 'Why should an organization avoid blindly copying another company’s ITIL processes when starting an improvement?',
      ['Because "Start where you are" requires assessing your own unique context and reusable capabilities first.',
       'Because ITIL prohibits reusing any proven industry patterns.',
       'Because only sponsors can design processes.',
       'Because guiding principles apply only to software startups.'], 0,
      'Direct assessment of your own current state prevents discarding working practices or importing ill-fitting bureaucracy.'],
    ['i4-087', D2, 'How does "Collaborate and promote visibility" help reduce resistance to organizational change?',
      ['By hiding bottlenecks until launch day',
       'By sharing clear priorities and involving stakeholders early so people understand the "why" and build trust',
       'By forbidding feedback until projects finish',
       'By removing all management oversight'], 1,
      'Transparent visibility and stakeholder involvement eliminate guesswork, rumors, and hidden work.'],
    ['i4-088', D2, 'A support team automates password resets, cutting ticket volume by 40%, while leaving complex account-lockout diagnostics for human analysts. Which principle is exemplified?',
      ['Optimize and automate', 'Start where you are', 'Think and work holistically', 'Focus on value'], 0,
      'Automating optimized repeatable tasks reserves human judgment for complex value-adding work.'],
    ['i4-089', D2, 'When applying "Focus on value", what is the VERY FIRST step an organization must take?',
      ['Automate the ticketing queue',
       'Know who the service consumer is and what they perceive as valuable',
       'Buy a new CMDB platform',
       'Write 20 new technical OLAs'], 1,
      'You cannot focus on value without first knowing who your consumers are and what outcomes matter to them.'],
    ['i4-090', D2, 'A change to a billing database unexpectedly breaks the analytics warehouse and customer support portal because teams never coordinated. Which guiding principle was neglected?',
      ['Think and work holistically', 'Keep it simple and practical', 'Start where you are', 'Progress iteratively with feedback'], 0,
      'Holistic thinking evaluates end-to-end dependencies across all services, teams, and dimensions.'],
    ['i4-091', D2, 'Which statement about "Progress iteratively with feedback" is TRUE?',
      ['It prohibits having a long-term vision.',
       'Even small iterations must keep the overall vision in mind while collecting feedback before, during, and after each step.',
       'Feedback should only be collected after the entire project ends.',
       'Iterations should last at least 24 months.'], 1,
      'Iterative progress stays aligned to the big-picture vision while using tight feedback loops throughout.'],

    // LO3: 2
    ['i4-092', D3, 'What is the difference between a "value stream" and a "process" in the 4th dimension?',
      ['A value stream is a series of steps an organization undertakes to create and deliver products/services; a process transforms defined inputs into outputs.',
       'A value stream applies only to manufacturing; a process applies only to IT.',
       'They are identical terms.',
       'Processes belong only to PESTLE.'], 0,
      'Value streams represent end-to-end journeys from demand to value; processes are interrelated activities transforming inputs into outputs.'],
    ['i4-093', D3, 'Which factor does NOT typically influence an organization’s "Partners and suppliers" strategy?',
      ['Strategic focus and corporate culture',
       'Resource scarcity and cost concerns',
       'Subject matter expertise and external constraints',
       'The exact color scheme of the internal ticketing dashboard'], 3,
      'AXELOS lists strategic focus, corporate culture, resource scarcity, cost, SME needs, external constraints, and demand patterns.'],

    // LO4: 1
    ['i4-094', D4, 'Which THREE activities define organizational Governance inside the ITIL SVS?',
      ['Plan, Build, Run', 'Evaluate, Direct, Monitor', 'Identify, Control, Resolve', 'Engage, Improve, Deliver'], 1,
      'Governance directs and controls an organization through Evaluate, Direct, and Monitor.'],

    // LO5: 2
    ['i4-095', D5, 'Which Service Value Chain activity primarily fulfills user service requests and restores disrupted services to agreed specifications?',
      ['Plan', 'Deliver and support', 'Design and transition', 'Obtain/build'], 1,
      'Deliver and support ensures services are delivered and supported to agreed specifications and expectations.'],
    ['i4-096', D5, 'Which Service Value Chain activity ensures continual improvement of products, services, and practices across ALL value chain activities and all 4 dimensions?',
      ['Plan', 'Improve', 'Engage', 'Design and transition'], 1,
      'Verbatim purpose of the Improve SVC activity.'],

    // LO6: 7
    ['i4-097', D6, 'Which practice ensures that suppliers and their performances are managed appropriately to support seamless provision of quality products and services?',
      ['Relationship management', 'Supplier management', 'IT asset management', 'Service level management'], 1,
      'Verbatim purpose of Supplier Management.'],
    ['i4-098', D6, 'Which practice helps an organization decide whether to buy, reuse, or retire hardware and software while meeting regulatory and contractual requirements?',
      ['Service configuration management', 'IT asset management', 'Change enablement', 'Deployment management'], 1,
      'Full financial/lifecycle management (buy/reuse/retire/compliance) belongs to ITAM.'],
    ['i4-099', D6, 'What is the definition of a "change" in Change Enablement?',
      ['Only software updates causing downtime',
       'The addition, modification, or removal of anything that could have a direct or indirect effect on services',
       'Any unplanned interruption to a service',
       'A newly discovered security flaw'], 1,
      'Verbatim AXELOS definition of a Change.'],
    ['i4-100', D6, 'What is the definition of an "incident"?',
      ['The root cause of one or more outages',
       'An unplanned interruption to a service or reduction in the quality of a service',
       'A pre-defined user request for access',
       'Any significant state change logged by monitoring'], 1,
      'Verbatim AXELOS definition of an Incident.'],
    ['i4-101', D6, 'What is the definition of a "problem"?',
      ['An unplanned interruption to a service',
       'A cause, or potential cause, of one or more incidents',
       'A resolved known error',
       'A user complaint about slow portal speed'], 1,
      'Verbatim AXELOS definition of a Problem.'],
    ['i4-102', D6, 'Which THREE types of events are commonly classified in Monitoring and Event Management?',
      ['Standard, Normal, Emergency',
       'Informational, Warning, Exception',
       'Utility, Warranty, Outcome',
       'Local, Virtual, Centralized'], 1,
      'Events are typically categorized as Informational (normal), Warning (approaching threshold), or Exception (abnormal/failure).'],
    ['i4-103', D6, 'Which practice is responsible for "blue/green" or "phased" technical rollouts of software packages into production servers?',
      ['Release management', 'Deployment management', 'Problem management', 'Service desk'], 1,
      'Deployment approaches (big bang, phased, continuous delivery, pull) belong to Deployment Management.'],

    // LO7: 17
    ['i4-104', D7, 'When should a Standard Change undergo a full risk assessment?',
      ['Every single time it is executed',
       'Once when the standard procedure is initially created (and whenever the procedure is modified)',
       'Never — standard changes require zero assessment at any time',
       'Only after it causes a major incident'], 1,
      'Standard changes are assessed and pre-authorized ONCE when established as a documented procedure.'],
    ['i4-105', D7, 'During a critical P0 production outage, an Emergency Change is authorized quickly to restore service. What may be deferred until AFTER implementation if necessary?',
      ['Risk assessment and authorization',
       'Updating detailed documentation and post-change records',
       'Testing whether the service came back online',
       'Notifying anyone that a change occurred'], 1,
      'Emergency changes NEVER skip assessment/authorization, though formal documentation may be completed retrospectively.'],
    ['i4-106', D7, 'Which TWO SVC activities does Change Enablement contribute to MOST heavily alongside Design & Transition?',
      ['Obtain/build and Deliver & support', 'Plan and Engage only', 'Plan only', 'None — it sits outside the SVC'], 0,
      'Change Enablement is highest across Design & Transition, Obtain/Build, and Deliver & Support.'],
    ['i4-107', D7, 'An automated monitoring alert detects a memory leak pattern across 12 web nodes before customers notice downtime. Which Problem Management activity is this?',
      ['Reactive problem identification', 'Proactive problem identification', 'Error control', 'Service request fulfillment'], 1,
      'Detecting potential causes before incidents occur (via trend/vendor/dev analysis) is proactive Problem Identification.'],
    ['i4-108', D7, 'Which TWO SVC activities does Problem Management contribute to MOST strongly?',
      ['Improve and Deliver & support', 'Plan and Obtain/build', 'Plan only', 'Engage and Obtain/build'], 0,
      'Problem Management drives Improve (eliminating root causes) and Deliver & support (workarounds & incident reduction).'],
    ['i4-109', D7, 'Why does Problem Management often collaborate closely with software developers and third-party suppliers?',
      ['Because root causes frequently reside in application code or vendor infrastructure requiring joint analysis and patches.',
       'Because Problem Management replaces Supplier Management.',
       'Because Service Desk staff cannot talk to users.',
       'Because developers approve all SLAs.'], 0,
      'Modern cloud/SaaS root causes span internal engineering and external suppliers.'],
    ['i4-110', D7, 'A user resolves their own VPN login glitch using an interactive self-help portal article. Does ITIL 4 still consider this valid Incident Management?',
      ['No — incidents must always be fixed by a Tier-2 engineer.',
       'Yes — simple incidents can be resolved by users through self-help while still capturing data for continual improvement.',
       'Only if a CAB approves the article first.',
       'No — self-help applies only to Problem Management.'], 1,
      'ITIL 4 explicitly supports self-help for simple incidents alongside automated logging for trend analysis.'],
    ['i4-111', D7, 'Why does ITIL 4 encourage cross-functional "swarming" instead of rigid multi-tier escalation for complex incidents?',
      ['To reduce handoff delays, eliminate ticket ping-pong, and speed up restoration.',
       'To eliminate the Service Desk completely.',
       'To stop logging incidents in the ITSM tool.',
       'To bypass security controls during outages.'], 0,
      'Swarming lets multiple specialists collaborate immediately rather than bouncing tickets across silos.'],
    ['i4-112', D7, 'Which statement about Service Request Management is NOT correct?',
      ['Service requests should be fulfilled via standardized, repeatable workflows.',
       'Some service requests can be fulfilled completely automatically via self-service.',
       'Service requests include user requests for information, access, and feedback/compliments.',
       'Service requests are unplanned disruptions requiring emergency workarounds.'], 3,
      'Unplanned disruptions are Incidents, NOT Service Requests.'],
    ['i4-113', D7, 'Why should fulfillment times for Service Requests be clearly communicated to users upfront?',
      ['To set realistic expectations based on what the organization can reliably deliver.',
       'So users stop submitting service requests.',
       'To avoid documenting approval policies.',
       'To classify requests as Major Incidents.'], 0,
      'Setting clear, realistic fulfillment expectations is one of the 4 official Service Request guidelines.'],
    ['i4-114', D7, 'A global enterprise routes support tickets seamlessly across Bengaluru, London, and Austin desks so daytime staff always answer live users. Which Service Desk model is this?',
      ['Local service desk', 'Follow-the-sun service desk', 'Single-site desk', 'Automated-only desk'], 1,
      'Follow-the-sun hands off live operations across global time zones for 24/7 daytime coverage.'],
    ['i4-115', D7, 'Which TWO SVC activities does the Service Desk contribute to MOST strongly?',
      ['Engage and Deliver & support', 'Plan and Obtain/build', 'Design & transition and Plan', 'Improve and Obtain/build'], 0,
      'Service Desk is the primary user touchpoint in Engage and operational coordinator in Deliver & support.'],
    ['i4-116', D7, 'An IT team reports 99.95% server uptime on its monthly SLA dashboard, yet branch managers are furious because checkout takes 45 seconds. What is this called?',
      ['Swarming', 'Watermelon SLA effect', 'Error control', 'Value co-creation'], 1,
      'Green technical metrics hiding unhappy business stakeholders = Watermelon SLA effect.'],
    ['i4-117', D7, 'Which metric approach BEST prevents Watermelon SLAs in Service Level Management?',
      ['Tracking only raw server CPU and disk percentages',
       'Bundling operational metrics into holistic end-to-end business outcome measures validated with customers',
       'Sending longer PDF reports without talking to users',
       'Measuring only closed ticket volume'], 1,
      'SLM combines operational metrics into meaningful business-outcome indicators backed by active customer dialogue.'],
    ['i4-118', D7, 'In the 7-step Continual Improvement Model, which step focuses on embedding changes into culture and marketing successes so gains persist?',
      ['Step 4: How do we get there?', 'Step 5: Take action', 'Step 6: Did we get there?', 'Step 7: How do we keep the momentum going?'], 3,
      'Step 7 reinforces new methods and shares wins to prevent regression to old habits.'],
    ['i4-119', D7, 'In the 7-step Continual Improvement Model, what is produced during Step 4 ("How do we get there?")?',
      ['A baseline assessment',
       'An improvement plan addressing the gap between current state and measurable targets',
       'The corporate mission statement',
       'Final post-implementation KPI metrics'], 1,
      'Step 4 defines the actionable improvement plan (often broken into iterative steps).'],
    ['i4-120', D7, 'Which TWO SVC activities does Continual Improvement contribute to MOST strongly (while supporting all 6)?',
      ['Plan and Improve', 'Obtain/build and Deliver & support', 'Engage and Design & transition', 'Deliver & support only'], 0,
      'Continual Improvement is active everywhere, with its highest contribution in Plan and Improve.']
  ];

  /* ------------------------------------------------------------------------
     PAPER 4 (40 UNIQUE Qs: 5 / 6 / 2 / 1 / 2 / 7 / 17) — FINAL EXAM SIMULATION
     ------------------------------------------------------------------------ */
  const PAPER_4_TUPLES = [
    // LO1: 5
    ['i4-121', D1, 'A single freelance consultant purchases, configures, and personally uses a cloud accounting subscription. Which roles does the consultant hold?',
      ['User only', 'Customer only', 'Customer, User, and Sponsor simultaneously', 'Sponsor and Provider'], 2,
      'One individual can hold Customer, User, and Sponsor roles at the same time.'],
    ['i4-122', D1, 'A mobile banking app has every feature customers requested, but crashes every Friday evening during peak traffic. What is lacking?',
      ['Utility', 'Warranty', 'Output', 'Service actions'], 1,
      'Having the right features = Utility; failing availability/capacity under load = lack of Warranty ("fit for use").'],
    ['i4-123', D1, 'An internal portal boasts 99.999% uptime and bank-grade encryption, but lacks the export feature finance needs to close payroll. What is lacking?',
      ['Warranty', 'Utility', 'Governance', 'Risk'], 1,
      'High uptime/security = strong Warranty; missing needed functionality = lacking Utility ("fit for purpose").'],
    ['i4-124', D1, 'Which statement about "risk" in ITIL 4 is MOST accurate?',
      ['Risk is strictly the financial price of a software license.',
       'Risk is a possible event that could cause harm or loss, or make it more difficult to achieve objectives.',
       'Services eliminate 100% of consumer risk.',
       'Only technical hardware failures count as risk.'], 1,
      'Verbatim definition of Risk (also noting uncertainty of outcome, positive or negative).'],
    ['i4-125', D1, 'Identify the missing word: "An [?] is a result for a stakeholder enabled by one or more outputs."',
      ['Asset', 'Outcome', 'Event', 'Offering'], 1,
      'Verbatim AXELOS distinction: Outputs enable Outcomes for stakeholders.'],

    // LO2: 6
    ['i4-126', D2, 'Which TWO practices or techniques directly support "Collaborate and promote visibility"?\n1. Hiding incomplete work until perfection.\n2. Sharing Kanban boards and live incident status with stakeholders.\n3. Identifying and managing the right stakeholder groups.\n4. Isolating L3 engineers from all customer context.',
      ['1 and 4', '2 and 3', '1 and 3', '2 and 4'], 1,
      'Visible work/metrics (2) and engaging the right stakeholders (3) drive effective collaboration.'],
    ['i4-127', D2, 'A team collects 45 metrics weekly, yet nobody uses 38 of them to make any decision. Which guiding principle says to stop collecting those 38 metrics?',
      ['Keep it simple and practical', 'Start where you are', 'Progress iteratively with feedback', 'Think and work holistically'], 0,
      '"Keep it simple and practical": if a process, metric, or control produces no value, eliminate it.'],
    ['i4-128', D2, 'When using "Start where you are", why must reports be validated with direct observation?',
      ['Because reports can distort reality or miss undocumented workarounds actually used on the ground.',
       'Because ITIL forbids automated dashboards.',
       'Because observation replaces the need for KPIs.',
       'Because reports are only for suppliers.'], 0,
      'Direct observation reveals real-world behaviors and bottlenecks hidden inside summary reports.'],
    ['i4-129', D2, 'Which guiding principle encourages using timeboxing and small feedback loops to adapt rapidly to changing requirements?',
      ['Focus on value', 'Progress iteratively with feedback', 'Optimize and automate', 'Start where you are'], 1,
      'Iterative timeboxed delivery with continuous feedback enables agility and early error detection.'],
    ['i4-130', D2, 'Before deploying a chatbot to deflect Level-1 tickets, a lead maps and simplifies the top 10 broken knowledge articles first. Which guiding principle is demonstrated?',
      ['Optimize and automate', 'Think and work holistically', 'Start where you are', 'Focus on value'], 0,
      'Simplifying and optimizing content/workflows BEFORE automating with a chatbot is textbook "Optimize and automate".'],
    ['i4-131', D2, 'Why must organizations consider ALL 4 Dimensions when applying "Think and work holistically"?',
      ['Because optimizing one dimension (like buying new tech) while ignoring people, processes, or partners degrades end-to-end value.',
       'Because PESTLE applies only to technology.',
       'Because holistic work means eliminating automation.',
       'Because only one dimension can change per year.'], 0,
      'Holistic thinking integrates all 4 dimensions so improvements create true end-to-end value.'],

    // LO3: 2
    ['i4-132', D3, 'What happens if an organization fails to give appropriate attention to all four dimensions of service management?',
      ['Only external suppliers are impacted.',
       'Services may become undeliverable or fail to meet expectations of quality and efficiency.',
       'The SVS automatically repairs the neglected dimension.',
       'There is no impact if technology is modern.'], 1,
      'Neglecting any of the 4 Dimensions risks undeliverable or poor-quality services.'],
    ['i4-133', D3, 'A new national data-privacy statute forces an IT provider to relocate customer databases in-country. Which PESTLE factor is driving this constraint?',
      ['Social', 'Legal', 'Environmental', 'Economic'], 1,
      'Statutory privacy and data-residency laws fall under Legal (L) in PESTLE.'],

    // LO4: 1
    ['i4-134', D4, 'What primary organizational pathology is the ITIL 4 Service Value System (SVS) designed to discourage?',
      ['Cross-functional collaboration',
       'Organizational silos working in isolation without shared visibility or alignment',
       'Iterative feedback loops',
       'Standardizing repeatable requests'], 1,
      'The SVS integrates all components and practices to break down isolated organizational silos.'],

    // LO5: 2
    ['i4-135', D5, 'Which Service Value Chain activity acts as the ONLY direct interface for external stakeholder interactions and relationship transparency?',
      ['Plan', 'Engage', 'Obtain/build', 'Improve'], 1,
      'Engage handles all incoming and outgoing interactions with external parties and stakeholder needs.'],
    ['i4-136', D5, 'A team builds an internal API microservice and procures a cloud load balancer to meet architecture specs. Which SVC activity is this?',
      ['Plan', 'Engage', 'Obtain/build', 'Deliver and support'], 2,
      'Building internal components or procuring external ones to specification = Obtain/build.'],

    // LO6: 7
    ['i4-137', D6, 'Which TWO practices belong to the GENERAL Management Practices category in ITIL 4 Foundation?',
      ['Incident management and Problem management',
       'Relationship management and Information security management',
       'Deployment management and Release management',
       'Service desk and Change enablement'], 1,
      'General practices in Foundation: Continual improvement, Information security, Relationship, Supplier.'],
    ['i4-138', D6, 'Which practice balances prevention, detection, and correction controls to protect organizational information without crippling usability?',
      ['Information security management', 'Service configuration management', 'Deployment management', 'Release management'], 0,
      'InfoSec balances preventive, detective, and corrective controls against business risk and usability.'],
    ['i4-139', D6, 'A release manager coordinates schedules, communications, and feature-flag activation so customers can start using a new billing feature Monday at 09:00. Which practice is this?',
      ['Deployment management', 'Release management', 'IT asset management', 'Monitoring and event management'], 1,
      'Making new/changed features AVAILABLE for use to customers = Release Management.'],
    ['i4-140', D6, 'An organization audits software licenses across 2,000 laptops to avoid compliance fines and reclaim unused seats. Which practice is this?',
      ['Service configuration management', 'IT asset management (ITAM)', 'Change enablement', 'Supplier management'], 1,
      'Cost control, license compliance, and reclamation of financially valuable assets = ITAM.'],
    ['i4-141', D6, 'A CMDB dependency map shows which customer-facing apps will go down if Database Cluster B is patched. Which practice maintains this information?',
      ['IT asset management', 'Service configuration management', 'Relationship management', 'Service request management'], 1,
      'Service Configuration Management maintains accurate CI data and operational service relationships.'],
    ['i4-142', D6, 'Which TWO statements about Supplier Management are CORRECT?\n1. It ensures supplier performance supports seamless quality services.\n2. It eliminates the need for Relationship Management.\n3. It fosters closer collaboration with key suppliers to unlock value.\n4. It applies only after a contract expires.',
      ['1 and 3', '1 and 2', '2 and 4', '3 and 4'], 0,
      'Supplier management oversees vendor performance (1) and builds collaborative key-supplier partnerships (3).'],
    ['i4-143', D6, 'A monitoring tool logs a "Warning" threshold when disk utilization crosses 80% before any outage occurs. Which practice records and acts on this state change?',
      ['Incident management', 'Monitoring and event management', 'Release management', 'Deployment management'], 1,
      'Observing components and recording/reporting significant state changes (events) = Monitoring & Event Management.'],

    // LO7: 17
    ['i4-144', D7, 'Why does ITIL 4 advise matching Change Authority to the risk and complexity of each change rather than routing every change to one weekly CAB?',
      ['To accelerate safe, low-risk changes while focusing senior scrutiny on high-risk changes.',
       'To eliminate all risk assessments across the enterprise.',
       'To stop logging Normal Changes.',
       'Because CABs are prohibited in ITIL 4.'], 0,
      'Decentralized, risk-appropriate Change Authority balances speed/agility with governance.'],
    ['i4-145', D7, 'Identify the missing word: "Change Enablement maximizes the number of successful service and product changes by ensuring [?] have been properly assessed, authorizing changes to proceed, and managing the change schedule."',
      ['budgets', 'risks', 'SLAs', 'workarounds'], 1,
      'Verbatim purpose of Change Enablement: ensuring RISKS have been properly assessed.'],
    ['i4-146', D7, 'Which TWO statements about Normal Changes are CORRECT?\n1. They must be scheduled, assessed, and authorized following a defined process.\n2. They are pre-authorized like standard changes.\n3. Low-risk normal changes can be authorized quickly by a local peer or automated pipeline.\n4. They bypass the change schedule.',
      ['1 and 3', '1 and 2', '2 and 4', '3 and 4'], 0,
      'Normal changes follow scheduled assessment/authorization (1), scaled to risk so low-risk ones move fast (3).'],
    ['i4-147', D7, 'Which practice is PRIMARILY responsible for initiating a Request for Change (RFC) to permanently fix a Known Error?',
      ['Incident management', 'Problem management (Error control)', 'Service desk', 'Service request management'], 1,
      'Error Control evaluates permanent fixes for Known Errors and submits changes via Change Enablement.'],
    ['i4-148', D7, 'How do Incident Management and Problem Management interact?',
      ['They are mutually exclusive and never share records.',
       'Problem investigation can be triggered by recurring/major incidents, and Problem workarounds help Incident Management restore service faster.',
       'Incident Management permanently fixes Known Errors without Change Enablement.',
       'Problem Management logs every single user password reset.'], 1,
      'The two practices complement each other: Incidents reveal trends for Problems; Problem workarounds accelerate Incident restoration.'],
    ['i4-149', D7, 'A problem record has been logged, root cause analyzed, and a temporary workaround documented, while engineering schedules a fix for next quarter. What is the status of this record?',
      ['Standard change', 'Known error', 'Closed incident', 'Service request'], 1,
      'Analyzed problem + not yet permanently resolved = Known Error.'],
    ['i4-150', D7, 'An incident cannot be resolved immediately by L1, L2, or L3, and threatens critical revenue. What should Incident Management invoke?',
      ['Standard Change procedure',
       'Dedicated Major Incident procedure (and swarming/crisis coordination)',
       'Service Request fulfillment catalog',
       'Annual ITAM license audit'], 1,
      'Major incidents require dedicated escalation, comms, and swarming procedures.'],
    ['i4-151', D7, 'Why should even simple incidents solved quickly by users or chatbots still be logged?',
      ['To punish users who open tickets',
       'To support trend analysis, Problem identification, and continual improvement',
       'Because every logged incident triggers an Emergency Change',
       'To inflate Service Desk headcount'], 1,
      'Logging every incident provides the data needed for trend analysis, Problem management, and CI.'],
    ['i4-152', D7, 'A user submits a portal ticket to compliment an engineer and suggest a faster onboarding form. Which practice handles user feedback and compliments?',
      ['Incident management', 'Service request management', 'Problem management', 'Deployment management'], 1,
      'Service Request Management covers requests for service actions, information, access, and feedback/compliments/complaints.'],
    ['i4-153', D7, 'Which TWO SVC activities does Service Request Management contribute to MOST strongly?',
      ['Engage and Deliver & support', 'Plan and Obtain/build', 'Design & transition only', 'Plan and Improve only'], 0,
      'Service Request Management captures requests via Engage and fulfills them via Deliver & support.'],
    ['i4-154', D7, 'Which Service Desk model provides face-to-face physical support at a single office or campus for VIPs and hands-on hardware swaps?',
      ['Virtual service desk', 'Local service desk', 'Follow-the-sun desk', 'Automated chatbot only'], 1,
      'Local service desks are co-located physically with users for hands-on or VIP support.'],
    ['i4-155', D7, 'As self-service and AI handle routine password resets, how does the role of the Service Desk evolve in ITIL 4?',
      ['It disappears completely.',
       'It shifts toward higher-empathy communication, complex triage, and coordinating across technical teams.',
       'It becomes strictly a software development team.',
       'It stops interacting with users.'], 1,
      'Automation handles routine toil while human Service Desk agents focus on empathy, triage, and UX.'],
    ['i4-156', D7, 'Which statement is NOT a requirement for effective Service Level Agreements (SLAs)?',
      ['Written simply and clearly so all parties understand them.',
       'Tied to defined business outcomes rather than isolated technical metrics.',
       'Reviewed and adapted continually as business needs change.',
       'Packed with complex infrastructure jargon to limit customer questions.'], 3,
      'AXELOS warns against jargon-heavy SLAs; SLAs must be plain-language and outcome-focused.'],
    ['i4-157', D7, 'What is the definition of a "Service Level Agreement (SLA)"?',
      ['An internal checklist for server patching',
       'A documented agreement between a service provider and a customer that identifies both services required and the expected level of service',
       'A list of all Configuration Items in production',
       'A database of unresolved software bugs'], 1,
      'Verbatim AXELOS definition of an SLA.'],
    ['i4-158', D7, 'In the 7-step Continual Improvement Model, which step aligns the improvement initiative to business vision, mission, goals, and objectives?',
      ['Step 1: What is the vision?', 'Step 2: Where are we now?', 'Step 3: Where do we want to be?', 'Step 5: Take action'], 0,
      'Step 1 ("What is the vision?") anchors every improvement to overarching business strategy.'],
    ['i4-159', D7, 'Why should items in the Continual Improvement Register (CIR) be continually re-prioritized?',
      ['Because business priorities, customer value, and external conditions shift over time.',
       'Because CIR entries expire automatically every 24 hours.',
       'Because only one item may exist in the CIR at a time.',
       'Because the CIR replaces the Change Schedule.'], 0,
      'As business context evolves, older low-value ideas may drop while urgent high-value improvements rise.'],
    ['i4-160', D7, 'Which statement BEST describes how Continual Improvement works across an enterprise?',
      ['It is strictly a one-time annual audit run by external consultants.',
       'It is embedded into daily work across all 4 Dimensions, all 6 SVC activities, and everyone’s role.',
       'It applies exclusively to Incident Management.',
       'It stops once a service achieves its initial SLA target.'], 1,
      'Continual Improvement is ongoing, organization-wide, and spans every dimension and SVC activity.']
  ];

  function tupleToQuestion(t) {
    return { id: t[0], domain: t[1], stem: t[2], options: t[3], answerIndex: t[4], rationale: t[5] };
  }

  const PAPER_1_QS = PAPER_1_TUPLES.map(tupleToQuestion);
  const PAPER_2_QS = PAPER_2_TUPLES.map(tupleToQuestion);
  const PAPER_3_QS = PAPER_3_TUPLES.map(tupleToQuestion);
  const PAPER_4_QS = PAPER_4_TUPLES.map(tupleToQuestion);
  const ALL_160_QS = [...PAPER_1_QS, ...PAPER_2_QS, ...PAPER_3_QS, ...PAPER_4_QS];

  /* ------------------------------------------------------------------------
     2. OFFICIAL BLUEPRINT AUDIT, ADAPTIVE BLITZ & TIMER PREFERENCE (60m / 75m)
     ------------------------------------------------------------------------ */
  const OFFICIAL_QUOTAS = {
    [D1]: 5,
    [D2]: 6,
    [D3]: 2,
    [D4]: 1,
    [D5]: 2,
    [D6]: 7,
    [D7]: 17
  };

  function auditPaper(qs) {
    const counts = {};
    qs.forEach((q) => { counts[q.domain] = (counts[q.domain] || 0) + 1; });
    const exactMatch = Object.entries(OFFICIAL_QUOTAS).every(([d, n]) => counts[d] === n) && qs.length === 40;
    return { total: qs.length, exactMatch, counts };
  }

  function auditBlueprint() {
    const ids = ALL_160_QS.map((q) => q.id);
    const uniqueCount = new Set(ids).size;
    return {
      totalQuestions: ALL_160_QS.length,
      uniqueIds: uniqueCount,
      zeroDuplicates: uniqueCount === ALL_160_QS.length,
      paper1: auditPaper(PAPER_1_QS),
      paper2: auditPaper(PAPER_2_QS),
      paper3: auditPaper(PAPER_3_QS),
      paper4: auditPaper(PAPER_4_QS)
    };
  }

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(LS_PREFS) || '{}') || {};
      return { durationMin: Number(p.durationMin) === 75 ? 75 : 60 };
    } catch {
      return { durationMin: 60 };
    }
  }

  function savePrefs(patch) {
    const next = { ...loadPrefs(), ...patch };
    try { localStorage.setItem(LS_PREFS, JSON.stringify(next)); } catch {}
    return next;
  }

  function shuffleCopy(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getDomainWeaknessMap() {
    const attempts = (window.OpsExamEngine?.getAttempts?.() || []).filter((a) => a.examId === 'itil4');
    const stats = {};
    attempts.forEach((att) => {
      (att.domains || []).forEach((d) => {
        if (!stats[d.domain]) stats[d.domain] = { correct: 0, total: 0 };
        stats[d.domain].correct += Number(d.correct || 0);
        stats[d.domain].total += Number(d.total || 0);
      });
    });
    return stats;
  }

  function buildAdaptiveWeak40() {
    const stats = getDomainWeaknessMap();
    const scored = ALL_160_QS.map((q) => {
      const st = stats[q.domain];
      const pct = st && st.total ? (st.correct / st.total) * 100 : 70;
      const lo7Boost = q.domain === D7 ? 12 : 0;
      return { q, weight: (100 - pct) + lo7Boost + Math.random() * 16 };
    });
    scored.sort((a, b) => b.weight - a.weight);
    return shuffleCopy(scored.slice(0, 40).map((x) => x.q));
  }

  function loadSavedAiBanks() {
    try { return JSON.parse(localStorage.getItem(LS_AI_BANKS) || '[]') || []; } catch { return []; }
  }

  function saveAiBank(bank) {
    const list = loadSavedAiBanks();
    list.unshift(bank);
    try { localStorage.setItem(LS_AI_BANKS, JSON.stringify(list.slice(0, 8))); } catch {}
    window.OpsExamEngine?.registerBank?.(bank);
  }

  function registerAllITILBanks() {
    const eng = window.OpsExamEngine;
    if (!eng?.registerBank) return 0;
    const dur = loadPrefs().durationMin;

    eng.registerBank({
      id: 'itil4-mock-1', examId: 'itil4',
      title: 'ITIL 4 Paper 1 — Official Blueprint Unseen (40 Qs)',
      durationMin: dur, questions: PAPER_1_QS
    });
    eng.registerBank({
      id: 'itil4-mock-2', examId: 'itil4',
      title: 'ITIL 4 Paper 2 — AXELOS Traps & Paired Stems (40 Qs)',
      durationMin: dur, questions: PAPER_2_QS
    });
    eng.registerBank({
      id: 'itil4-mock-3', examId: 'itil4',
      title: 'ITIL 4 Paper 3 — Deep LO7 Scenarios & SVC Map (40 Qs)',
      durationMin: dur, questions: PAPER_3_QS
    });
    eng.registerBank({
      id: 'itil4-mock-4', examId: 'itil4',
      title: 'ITIL 4 Paper 4 — Final Exam-Day Dress Rehearsal (40 Qs)',
      durationMin: dur, questions: PAPER_4_QS
    });
    eng.registerBank({
      id: 'itil4-mock-5', examId: 'itil4',
      title: 'ITIL 4 Paper 5 — Adaptive Weak-Domain Blitz (40 Qs)',
      durationMin: dur, questions: buildAdaptiveWeak40()
    });

    const aiList = loadSavedAiBanks();
    aiList.forEach((b) => eng.registerBank(b));
    return 5 + aiList.length;
  }

  function launchMock(bankId, mode = 'timed') {
    const eng = window.OpsExamEngine;
    if (!eng?.launchBank) { activeCtx?.toast?.('⚠️ Part 52 Exam Engine not loaded.'); return false; }
    registerAllITILBanks();
    return eng.launchBank(bankId, mode);
  }

  /* ------------------------------------------------------------------------
     3. READINESS GATE & AI INFINITE MOCK FORGE
     ------------------------------------------------------------------------ */
  function getReadiness() {
    const attempts = (window.OpsExamEngine?.getAttempts?.() || [])
      .filter((a) => a.examId === 'itil4' && a.mode === 'timed' && a.total >= 20);
    let streak85 = 0;
    for (const a of attempts) {
      if (a.pct >= 85) streak85++;
      else break;
    }
    const bestPct = attempts.reduce((mx, a) => Math.max(mx, a.pct || 0), 0);
    const avgPct = attempts.length
      ? Math.round(attempts.reduce((s, a) => s + (a.pct || 0), 0) / attempts.length)
      : 0;
    return {
      timedAttempts: attempts.length,
      bestPct,
      avgPct,
      streak85,
      readyForExam: streak85 >= 3
    };
  }

  let activeContainer = null;
  let activeCtx = null;

  const ui = {
    aiDomain: 'LO7 7 Core Practices (42.5% Exam Weight)',
    aiCount: 10,
    aiBusy: false,
    aiCtrl: null,
    aiStatus: ''
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function parseAiQuestionsJson(rawText, fallbackDomain) {
    try {
      const cleaned = String(rawText || '').replace(/```json|```/gi, '').trim();
      const s = cleaned.indexOf('{');
      const e = cleaned.lastIndexOf('}');
      if (s < 0 || e <= s) return null;
      const parsed = JSON.parse(cleaned.slice(s, e + 1));
      const arr = Array.isArray(parsed?.questions) ? parsed.questions : [];
      const valid = arr
        .filter((x) => x?.stem && Array.isArray(x.options) && x.options.length === 4)
        .map((x, idx) => ({
          id: `ai-i4-${Date.now().toString(36)}-${idx}`,
          domain: String(x.domain || fallbackDomain || D7),
          stem: String(x.stem),
          options: x.options.map((o) => String(o)),
          answerIndex: Math.min(3, Math.max(0, Number(x.answerIndex || 0))),
          rationale: String(x.rationale || 'Review the official ITIL 4 Foundation syllabus definition.')
        }));
      return valid.length >= 4 ? valid : null;
    } catch {
      return null;
    }
  }

  async function generateAiMockBank() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    try { ui.aiCtrl?.abort(); } catch {}
    ui.aiCtrl = new AbortController();
    ui.aiBusy = true;
    ui.aiStatus = `⏳ Forging ${ui.aiCount} fresh PeopleCert-calibrated ITIL 4 questions (${ui.aiDomain})…`;
    renderUI();

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 6144,
      timeoutMs: 55000,
      bypassCache: true,
      signal: ui.aiCtrl.signal,
      systemPrompt: 'You are an official PeopleCert ITIL 4 Foundation exam item writer. Output ONLY strict raw JSON with zero markdown fences.',
      prompt: `Generate exactly ${ui.aiCount} unique, exam-grade ITIL 4 Foundation multiple-choice questions focused on: ${ui.aiDomain}.
Include a realistic mix of scenario stems, missing-word [?] stems, negative "NOT" stems, and 2-of-4 paired statement ("1 and 3") stems.
Return ONLY valid JSON:
{"questions":[{"domain":"${D7}","stem":"Question text","options":["Option A","Option B","Option C","Option D"],"answerIndex":0,"rationale":"Exact AXELOS syllabus rationale."}]}`
    });

    ui.aiBusy = false;
    ui.aiCtrl = null;

    if (!res.ok) {
      ui.aiStatus = `❌ ${res.cancelled ? 'Cancelled.' : (res.errorDetail || 'AI generation failed — click Retry.')}`;
      renderUI();
      return;
    }

    const qs = parseAiQuestionsJson(res.text, ui.aiDomain);
    if (!qs) {
      ui.aiStatus = '⚠️ AI output was not valid JSON — click Forge again.';
      renderUI();
      return;
    }

    const durScale = loadPrefs().durationMin === 75 ? 1.875 : 1.5;
    const bank = {
      id: 'itil4-ai-' + Date.now().toString(36),
      examId: 'itil4',
      title: `AI Custom ITIL 4 Drill — ${ui.aiDomain.split('(')[0].trim()} (${qs.length} Qs)`,
      durationMin: Math.max(10, Math.round(qs.length * durScale)),
      createdAt: new Date().toISOString(),
      questions: qs
    };
    saveAiBank(bank);
    ui.aiStatus = `✅ Created "${bank.title}" (${qs.length} Qs via ${res.engine}) & registered in Part 52!`;
    activeCtx?.toast?.(`✨ Forged ${qs.length} new ITIL 4 questions!`);
    renderUI();
  }

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  function renderUI() {
    if (!activeContainer) return;
    const rd = getReadiness();
    const prefs = loadPrefs();
    const weakMap = getDomainWeaknessMap();
    const aiBanks = loadSavedAiBanks();

    const PAPERS = [
      { id: 'itil4-mock-1', badge: 'UNSEEN #1 • Q1–40',   title: 'Paper 1: Official PeopleCert Blueprint', desc: 'Exact 5/6/2/1/2/7/17 mark split across LO1–LO7. Best baseline mock to calibrate your starting score.' },
      { id: 'itil4-mock-2', badge: 'UNSEEN #2 • Q41–80',  title: 'Paper 2: AXELOS Traps & Paired Stems',   desc: '40 completely distinct Qs testing missing-word [?], negative NOT stems, Change vs. OCM & Release vs. Deployment.' },
      { id: 'itil4-mock-3', badge: 'UNSEEN #3 • Q81–120', title: 'Paper 3: Deep LO7 & SVC Heat-Map',       desc: '40 completely distinct Qs focused on Practice-to-SVC contributions, proactive Problem ID, swarming & Service Desk models.' },
      { id: 'itil4-mock-4', badge: 'UNSEEN #4 • Q121–160',title: 'Paper 4: Final Exam-Day Dress Rehearsal', desc: '40 final unseen Qs calibrated for your last timed dry run before booking your PeopleCert voucher.' },
      { id: 'itil4-mock-5', badge: 'DYNAMIC • ADAPTIVE',  title: 'Paper 5: Adaptive Weak-Domain Blitz',    desc: 'Draws 40 targeted Qs across the entire 160-Q vault weighted heavily toward your lowest-scoring domains.' }
    ];

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🏆 Part 54 (v2.0): ITIL 4 Official-Blueprint Mock Suite</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="crk-badge crk-b-ok">160 UNIQUE Qs • EXACT 5/6/2/1/2/7/17</span>
              <span class="crk-badge ${rd.readyForExam ? 'crk-b-ok' : 'crk-b-warn'}">
                ${rd.readyForExam ? '✅ EXAM-DAY READY (3× ≥85%)' : `GATE: ${rd.streak85}/3 CONSECUTIVE ≥85%`}
              </span>
            </div>
          </div>
          <div class="crk-card-body">
            <div class="crk-grid-4">
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">OFFICIAL PASS BAR</div>
                <strong style="font-size:15px;">65% (26 / 40)</strong>
              </div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">YOUR TARGET GATE</div>
                <strong style="font-size:15px;color:var(--status-ok);">≥ 85% (34 / 40) × 3</strong>
              </div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">TIMED ATTEMPTS</div>
                <strong style="font-size:15px;">${rd.timedAttempts} (Best: ${rd.bestPct}%)</strong>
              </div>
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">EXAM TIMER MODE</div>
                <div style="display:flex;gap:5px;margin-top:4px;">
                  <button type="button" class="crk-btn ${prefs.durationMin === 60 ? 'primary' : ''}" style="padding:3px 9px;font-size:11px;" data-i4m-dur="60">60m Std</button>
                  <button type="button" class="crk-btn ${prefs.durationMin === 75 ? 'primary' : ''}" style="padding:3px 9px;font-size:11px;" data-i4m-dur="75">75m ESL (+25%)</button>
                </div>
              </div>
            </div>

            <div style="padding:9px 12px;border-radius:10px;background:rgba(14,165,233,0.09);border:1px solid rgba(14,165,233,0.32);font-size:12px;">
              <strong>Official PeopleCert Weighting Enforced on Papers 1–4:</strong>
              LO1 Key Concepts (<strong>5</strong>) • LO2 Guiding Principles (<strong>6</strong>) • LO3 4 Dimensions (<strong>2</strong>) • LO4 SVS (<strong>1</strong>) • LO5 SVC (<strong>2</strong>) • LO6 15 Practices Recall (<strong>7</strong>) • <strong>LO7 7 Core Practices Detail (17 / 42.5%)</strong>.
            </div>

            <div class="crk-grid-2">
              ${PAPERS.map((p) => `
                <div style="padding:13px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:14px;">${esc(p.title)}</strong>
                    <span class="crk-badge crk-b-info">${esc(p.badge)}</span>
                  </div>
                  <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.5;">${esc(p.desc)}</div>
                  <div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:auto;">
                    <button type="button" class="crk-btn primary" data-i4m-launch="${p.id}" data-i4m-mode="timed">⏱️ ${prefs.durationMin}-Min Timed Exam</button>
                    <button type="button" class="crk-btn" data-i4m-launch="${p.id}" data-i4m-mode="study">📚 Guided Study</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </section>

        <section class="crk-card">
          <div class="crk-card-head">
            <span>✨ Live AI Infinite ITIL 4 Mock Forge (Powered by Part 03 OpsAI)</span>
            <span class="crk-badge crk-b-ok">${aiBanks.length} SAVED AI PACK${aiBanks.length === 1 ? '' : 'S'}</span>
          </div>
          <div class="crk-card-body">
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <select id="i4mDomSel" style="padding:8px 11px;border-radius:9px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);min-width:210px;">
                ${[
                  'LO7 7 Core Practices (42.5% Exam Weight)',
                  'All Official Blueprint Domains (5/6/2/1/2/7/17)',
                  'LO1 Key Concepts & Verbatim Definitions',
                  'LO2 7 Guiding Principles Scenarios',
                  'LO3–LO5 4 Dimensions, SVS & SVC',
                  'LO6 15 Practices Recall & 7 Key Terms',
                  'Hard AXELOS Traps (Missing-Word, NOT & Paired Stems)'
                ].map((d) => `<option value="${esc(d)}" ${ui.aiDomain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
              </select>
              <select id="i4mCntSel" style="padding:8px 11px;border-radius:9px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);">
                <option value="10" ${ui.aiCount === 10 ? 'selected' : ''}>10 Questions</option>
                <option value="20" ${ui.aiCount === 20 ? 'selected' : ''}>20 Questions</option>
              </select>
              ${ui.aiBusy
                ? `<button type="button" class="crk-btn danger" id="i4mAiCancelBtn">⏹ Cancel</button>`
                : `<button type="button" class="crk-btn primary" id="i4mAiForgeBtn">⚡ Forge New AI Drill</button>`}
              <button type="button" class="crk-btn" id="i4mOpenVaultBtn" style="margin-left:auto;">📘 Mastery Vault (Part 53)</button>
            </div>

            ${ui.aiStatus ? `<div style="padding:9px 12px;border-radius:10px;background:rgba(14,165,233,0.10);border:1px solid rgba(14,165,233,0.35);font-size:12.5px;">${esc(ui.aiStatus)}</div>` : ''}

            ${aiBanks.length ? `
              <div class="crk-grid-2">
                ${aiBanks.map((b) => `
                  <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <div>
                      <strong style="font-size:12.5px;">${esc(b.title)}</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${b.questions.length} Qs • ${b.durationMin} min</div>
                    </div>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="crk-btn primary" style="padding:5px 10px;font-size:11.5px;" data-i4m-launch="${esc(b.id)}" data-i4m-mode="timed">⏱️ Timed</button>
                      <button type="button" class="crk-btn" style="padding:5px 10px;font-size:11.5px;" data-i4m-launch="${esc(b.id)}" data-i4m-mode="study">📚 Study</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </section>

        ${Object.keys(weakMap).length ? `
          <section class="crk-card">
            <div class="crk-card-head"><span>📊 Cumulative ITIL 4 Domain Accuracy (Across All Mock Attempts)</span></div>
            <div class="crk-card-body">
              <div class="crk-grid-3">
                ${Object.entries(weakMap).map(([dom, st]) => {
                  const pct = Math.round((st.correct / Math.max(1, st.total)) * 100);
                  return `
                    <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                      <div>
                        <div style="font-size:12px;font-weight:700;">${esc(dom)}</div>
                        <div style="font-size:11px;color:var(--text-muted);">${st.correct}/${st.total} correct</div>
                      </div>
                      <span class="crk-badge ${pct >= 85 ? 'crk-b-ok' : (pct >= 65 ? 'crk-b-warn' : 'crk-b-crit')}">${pct}%</span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </section>
        ` : ''}
      </div>
    `;

    activeContainer.querySelectorAll('[data-i4m-dur]').forEach((b) => {
      b.addEventListener('click', () => {
        savePrefs({ durationMin: Number(b.dataset.i4mDur) });
        registerAllITILBanks();
        activeCtx?.toast?.(`⏱️ ITIL 4 mock timer set to ${b.dataset.i4mDur} minutes.`);
        renderUI();
      });
    });
    activeContainer.querySelectorAll('[data-i4m-launch]').forEach((b) => {
      b.addEventListener('click', () => launchMock(b.dataset.i4mLaunch, b.dataset.i4mMode));
    });
    activeContainer.querySelector('#i4mDomSel')?.addEventListener('change', (e) => { ui.aiDomain = e.target.value; });
    activeContainer.querySelector('#i4mCntSel')?.addEventListener('change', (e) => { ui.aiCount = Number(e.target.value) || 10; });
    activeContainer.querySelector('#i4mAiForgeBtn')?.addEventListener('click', generateAiMockBank);
    activeContainer.querySelector('#i4mAiCancelBtn')?.addEventListener('click', () => { try { ui.aiCtrl?.abort(); } catch {} });
    activeContainer.querySelector('#i4mOpenVaultBtn')?.addEventListener('click', () => window.OpsModules?.open?.('cert-itil4-blueprint'));
  }

  /* ------------------------------------------------------------------------
     5. BOOTSTRAP & MODULE REGISTRATION (PART 54 UNDER HUB 9)
     ------------------------------------------------------------------------ */
  registerAllITILBanks();

  window.OpsITIL4Mocks = {
    version: '2.0-itil4-160q-exact',
    poolSize: ALL_160_QS.length,
    auditBlueprint,
    getReadiness,
    getTimerMinutes: () => loadPrefs().durationMin,
    launchMock,
    registerAllBanks: registerAllITILBanks
  };

  const meta = {
    part: '54',
    id: MODULE_ID,
    file: 'cert-itil4-mocks.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🏆',
    name: 'ITIL 4 Official Mock Suite (160 Qs)',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: '160 unique ITIL 4 questions across 4 exact 5/6/2/1/2/7/17 unseen papers + 60m/75m ESL timer & AI Forge.'
  };

  const impl = {
    mount(container, ctx) {
      activeContainer = container;
      activeCtx = ctx;
      registerAllITILBanks();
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