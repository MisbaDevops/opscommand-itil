/* ==========================================================================
   PART 45.02: OpsCommand 360 — 3-Month x 12-Week ITIL v4 & SRE Syllabus Engine
   File: js/academy/acad-itil-syllabus.js
   Exposes: window.OpsAcadSyllabus
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. 3-MONTH MACRO MILESTONE PHASES (M1 - M3)
     ------------------------------------------------------------------------ */
  const MONTHS = [
    {
      month: 1,
      id: 'm1',
      badge: 'MONTH 1 • WEEKS 1–4',
      title: 'ITIL v4 Foundation Core & Value Architecture',
      subtitle: 'Service Concepts, 4 Dimensions, 7 Guiding Principles & Service Value System',
      accent: '#0ea5e9',
      examWeightPct: 45,
      weeks: [1, 2, 3, 4],
      overview: 'Master the conceptual backbone of AXELOS ITIL 4 Foundation (~45% of exam questions). You will distinguish Utility vs. Warranty, balance the 4 Dimensions of Service Management, apply all 7 Guiding Principles to daily support operations, and trace end-to-end value through the Service Value System (SVS) and Service Value Chain (SVC).',
      outcomes: [
        'Explain value co-creation, outcomes, costs, risks, and Utility vs. Warranty fluently.',
        'Map real support workflows across Organizations & People, Info & Tech, Partners & Suppliers, and Value Streams.',
        'Apply all 7 Guiding Principles to diagnose process bloat, escalations, and automation readiness.',
        'Trace any customer request or P0 incident through all 6 Service Value Chain activities.'
      ],
      capstoneTasks: [
        { id: 'm1_read',  label: 'Complete all Month 1 written lessons (Weeks 1–4)', targetModule: '' },
        { id: 'm1_vids',  label: 'Watch & Keep at least 6 foundational ITIL v4 videos in OpsVault', targetModule: '' },
        { id: 'm1_labs',  label: 'Finish hands-on CMDB, ITAM, MIM & Backlog labs for W1–W4', targetModule: 'itil-cmdb-topology' },
        { id: 'm1_exam',  label: 'Score ≥ 75% on Month 1 Foundation Checkpoint in Part 44 ITIL Lab', targetModule: 'kb-itil-drills' }
      ]
    },
    {
      month: 2,
      id: 'm2',
      badge: 'MONTH 2 • WEEKS 5–8',
      title: 'Core ITIL v4 Practices & Production Operations',
      subtitle: 'Incident Command, Problem RCA & KEDB, Change Enablement (CAB) & Observability SLAs',
      accent: '#8b5cf6',
      examWeightPct: 40,
      weeks: [5, 6, 7, 8],
      overview: 'Bridge ITIL v4 certification practices with real-world L2/L3 SRE operations (~40% of exam questions). Focus on high-velocity Incident Management & swarming, 5-Whys Problem Management & KEDB deflection, Change Enablement (Standard/Normal/Emergency CAB), and eliminating the Watermelon SLA Effect with Golden Signals & Error Budgets.',
      outcomes: [
        'Run structured P0/P1 Incident triage using Impact × Urgency matrices and ICS war-room roles.',
        'Separate Incident restoration from Problem RCA and promote repeatable workarounds into KEDB.',
        'Differentiate Standard, Normal, and Emergency Changes with zero-drift GitOps & CAB gates.',
        'Detect Watermelon SLAs early and enforce SLO Error Budget Feature Freezes.'
      ],
      capstoneTasks: [
        { id: 'm2_sim',   label: 'Pass Part 43 Timed Outage Simulator SIM-01 (Webhook 504 P0) at Grade A/S', targetModule: 'kb-incident-sim' },
        { id: 'm2_kb',    label: 'Author & publish 1 Leak-Free Dual-Track KB/SOP in Part 41 Studio', targetModule: 'kb-sop-studio' },
        { id: 'm2_cab',   label: 'Pre-flight a production RFC blast radius across Part 26 & Part 31', targetModule: 'itil-change-cab' },
        { id: 'm2_exam',  label: 'Score ≥ 80% on Incident, Problem, Change & SLA drills in Part 44', targetModule: 'kb-itil-drills' }
      ]
    },
    {
      month: 3,
      id: 'm3',
      badge: 'MONTH 3 • WEEKS 9–12',
      title: 'CMDB/ITAM, Security, Leadership & Exam Mastery',
      subtitle: 'Asset & Config Drift, CVE/IAM Security, Support Leadership QA & Full 40-Q Exam Readiness',
      accent: '#10b981',
      examWeightPct: 15,
      weeks: [9, 10, 11, 12],
      overview: 'Complete the remaining 15% of ITIL 4 Foundation practices (ITAM, Service Configuration, Information Security, Service Request & Supplier Management) while leveling up into Senior Support / Team Lead readiness—executive de-escalation, 6-Dimension QA, QBR storytelling, and full timed 40-question certification mock exams.',
      outcomes: [
        'Maintain CMDB CI accuracy, reclaim SaaS FinOps waste, and remediate production Config Drift.',
        'Triage CISA KEV vulnerabilities, Okta/SAML IAM incidents, and Service Catalog fulfillment cleanly.',
        'Score ≥ 88% on Executive VIP De-Escalation and 6-Dimension Ticket QA calibration.',
        'Pass full 40-question ITIL 4 Foundation timed mocks consistently at ≥ 85% (Exam pass = 65% / 26 of 40).'
      ],
      capstoneTasks: [
        { id: 'm3_sec',   label: 'Complete Part 43 SIM-02 (Okta 401) & SIM-03 (Envoy KEV P0) under SLA', targetModule: 'kb-incident-sim' },
        { id: 'm3_deesc', label: 'Score ≥ 88% across 3 Executive Personas in Part 44 De-Escalation Sandbox', targetModule: 'kb-itil-drills' },
        { id: 'm3_mock',  label: 'Achieve ≥ 85% across all ITIL v4 Exam Drills & AI Tutor Mock Quizzes', targetModule: 'kb-itil-drills' },
        { id: 'm3_port',  label: 'Export final 3-Month Certification Study Notes & Portfolio (.md)', targetModule: '' }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     2. 12-WEEK COMPLETE ITIL v4 & SRE WRITTEN CURRICULUM (W1 - W12)
     ------------------------------------------------------------------------ */
  const WEEKS = [
    /* ===================== MONTH 1 (WEEKS 1–4) ===================== */
    {
      week: 1,
      month: 1,
      id: 'w1',
      shortTitle: 'Key Concepts & Value',
      title: 'Week 1: Service Management Key Concepts, Utility vs. Warranty & Value Co-Creation',
      domain: 'ITIL v4 Foundation Core',
      examWeight: '4–5 Exam Qs (Bloom L1/L2)',
      estHours: '4–5 hrs',
      summary: 'Learn the exact AXELOS definitions of Service, Value, Co-Creation, Outcomes vs. Outputs, Costs & Risks removed/introduced, and the vital difference between Utility (fit for purpose) and Warranty (fit for use).',
      keyConcepts: [
        { term: 'Service', def: 'A means of enabling value co-creation by facilitating outcomes that customers want to achieve, without the customer having to manage specific costs and risks.', examTip: 'Memorize verbatim—AXELOS tests "facilitating outcomes" vs. "delivering outputs".' },
        { term: 'Value Co-Creation', def: 'Value is NEVER created unilaterally by a provider; it is co-created through active collaboration between provider, consumer, and stakeholders.', examTip: 'Any option claiming "IT alone delivers value to passive users" is always WRONG.' },
        { term: 'Output vs. Outcome', def: 'An Output is a tangible/intangible deliverable (e.g., a resolved ticket or deployed API). An Outcome is the business result enabled for a stakeholder (e.g., merchants receive payouts on time).', examTip: 'Customers pay for Outcomes, not Outputs.' },
        { term: 'Utility (Fit for Purpose)', def: 'The functionality offered by a product or service to meet a particular need — WHAT the service does (either supports performance or removes constraints).', examTip: 'Memory hook: Utility = Usefulness / Features.' },
        { term: 'Warranty (Fit for Use)', def: 'Assurance that a product or service will meet agreed requirements — HOW the service performs (availability, capacity, security, continuity).', examTip: 'Both Utility AND Warranty are required to facilitate desired outcomes.' },
        { term: 'Sponsor / Customer / User', def: 'Sponsor authorizes budget; Customer defines requirements and takes responsibility for outcomes; User actually uses the service day-to-day.', examTip: 'In B2B SaaS, one person can hold multiple roles, or 3 different stakeholders can split them.' }
      ],
      writtenGuide: [
        '### 1. Why ITIL v4 Replaced "Value Delivery" with "Value Co-Creation"',
        'In older ITIL v3 models, IT acted like a vending machine pushing services down to passive users. ITIL v4 recognizes that even the best SaaS platform produces zero value if the customer\'s Okta Admin misconfigures SAML or never adopts the workflow. Value is subjective, changes over time, and requires joint effort across **Service Relationships** (Service Provision + Service Consumption + Service Relationship Management).',
        '',
        '### 2. Balancing Costs & Risks',
        'Every service removes some costs and risks from the customer (e.g., no need to maintain bare-metal database servers) while introducing new ones (e.g., subscription fees, vendor API dependency, SaaS outage risk). Great Technical Support reduces the **perceived risk** for the consumer during incidents.',
        '',
        '### 3. Utility vs. Warranty in Real Support Operations',
        '- **Utility Failure:** "Your CSV export doesn\'t support UTF-8 Nordic characters" (missing functionality).',
        '- **Warranty Failure:** "Your CSV export crashes with HTTP 502 above 150k rows or leaks PII" (capacity, availability, or security failure).',
        'A service with high Utility but broken Warranty (constant 504 timeouts) fails to co-create value.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Confusing Utility with Warranty — if a question mentions availability, 99.95% uptime, security encryption, capacity, or disaster recovery, the answer is ALWAYS **Warranty**.',
        'Trap 2: Confusing Sponsor vs. Customer — the person signing the check/budget is the **Sponsor**; the person defining SLA requirements is the **Customer**.',
        'Trap 3: Treating a report or software release as an Outcome — those are **Outputs** that enable an Outcome.'
      ],
      cheatSheet: [
        'Utility = Fit for Purpose (WHAT it does: supports performance / removes constraints).',
        'Warranty = Fit for Use (HOW it performs: Availability, Capacity, Security, Continuity).',
        'Service Offering = Goods + Access to Resources + Service Actions.',
        'Value = Perceived benefits, usefulness, and importance — always CO-CREATED.'
      ],
      tasks: [
        { id: 'w1_t1', kind: 'read',  label: 'Read Week 1 Written Guide & memorize Utility vs. Warranty definitions' },
        { id: 'w1_t2', kind: 'video', label: 'Watch ≥ 2 Week 1 ITIL v4 Foundation videos & Keep your favorite' },
        { id: 'w1_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Audit Enterprise Utility vs. Warranty cases', targetModule: 'itil-ticket-queue' }
      ],
      opsLab: {
        title: 'Classify Live Salesforce Cases by Utility, Warranty & Stakeholder Role',
        moduleId: 'itil-ticket-queue',
        moduleLabel: 'Open Part 07 Queue',
        instructions: [
          'Open Part 07 (Omnichannel Multi-Queue Board) and inspect 3 active Enterprise cases (#00491822, #00491825, #00491764).',
          'For each case, identify whether the customer is experiencing a Utility gap (feature/functionality) or a Warranty gap (availability, security, capacity).',
          'Jump to Part 14 (CSAT Pulse) and note who acts as the Executive Sponsor vs. End User on Acme FinTech and Kinetix Health.'
        ]
      }
    },
    {
      week: 2,
      month: 1,
      id: 'w2',
      shortTitle: '4 Dimensions & PESTLE',
      title: 'Week 2: The 4 Dimensions of Service Management & External PESTLE Factors',
      domain: 'ITIL v4 Foundation Core',
      examWeight: '3–4 Exam Qs (Bloom L1/L2)',
      estHours: '4–5 hrs',
      summary: 'Ensure holistic service design by balancing all 4 Dimensions—Organizations & People, Information & Technology, Partners & Suppliers, and Value Streams & Processes—while accounting for external PESTLE constraints.',
      keyConcepts: [
        { term: 'Organizations & People', def: 'Roles, responsibilities, reporting structures, culture, trust, shared values, and competency/skill matrices (not just org charts).', examTip: 'Culture, psychological safety, and eliminating single-person silos belong here.' },
        { term: 'Information & Technology', def: 'The information/knowledge managed (KB, CMDB, logs) and the technologies supporting services (cloud, AI, ticketing, monitoring, automation).', examTip: 'Includes BOTH information architecture (data privacy, compliance) AND tooling.' },
        { term: 'Partners & Suppliers', def: 'Relationships with external organizations involved in design, deployment, delivery, or support (e.g., AWS, Okta, Datadog, Stripe) plus Service Integration & Management (SIAM).', examTip: 'Factors affecting sourcing: strategic focus, corporate culture, resource scarcity, cost, SME expertise.' },
        { term: 'Value Streams & Processes', def: 'How parts of the organization work in an integrated, coordinated way to convert demand into value (Value Stream = end-to-end journey; Process = set of activities turning inputs into outputs).', examTip: 'Optimizing a single siloed process while slowing the whole Value Stream hurts value.' },
        { term: 'PESTLE Factors', def: 'External constraints surrounding all 4 Dimensions: Political, Economic, Social, Technological, Legal, and Environmental.', examTip: 'GDPR/HIPAA compliance is Legal; cloud AI shifts are Technological; budget freezes are Economic.' }
      ],
      writtenGuide: [
        '### 1. Why Failing One Dimension Breaks the Entire Service',
        'Imagine deploying a brand-new AI ticket router (**Information & Technology**) without training specialists (**Organizations & People**), checking Salesforce API limits (**Partners & Suppliers**), or updating escalation handoffs (**Value Streams & Processes**). The rollout fails immediately. ITIL v4 requires viewing every change through all 4 lenses simultaneously.',
        '',
        '### 2. Value Stream vs. Process',
        '- **Process:** Repeatable set of activities transforming inputs into outputs (e.g., "Reset a password" or "Approve a Standard RFC").',
        '- **Value Stream:** A series of steps spanning multiple teams and practices to deliver an end-to-end outcome (e.g., "Restore a P0 Payment Webhook Outage from alert to PIR").',
        '',
        '### 3. External PESTLE Reality for Support Teams',
        'PESTLE factors sit outside your direct control but constrain how you operate: **Legal** (HIPAA on Kinetix Health, SOC2/PCI on Acme FinTech), **Economic** (SaaS FinOps seat pressure), **Technological** (Envoy HTTP/2 CVEs, LLM adoption).'
      ].join('\n'),
      examTraps: [
        'Trap 1: Thinking "Information & Technology" is only software/servers — it also covers **information security, knowledge bases, and data availability**.',
        'Trap 2: Forgetting **SIAM** (Service Integration and Management) — coordinating multiple external vendors/suppliers sits under **Partners & Suppliers**.',
        'Trap 3: Confusing the 4 Dimensions with the 7 Guiding Principles — memorize the exact 4 names.'
      ],
      cheatSheet: [
        'D1: Organizations & People (culture, roles, skills, leadership).',
        'D2: Information & Technology (knowledge, CMDB, AI, cloud, tooling).',
        'D3: Partners & Suppliers (vendors, contracts, SLAs, SIAM).',
        'D4: Value Streams & Processes (end-to-end workflows, eliminating waste).',
        'Surrounded by PESTLE: Political, Economic, Social, Technological, Legal, Environmental.'
      ],
      tasks: [
        { id: 'w2_t1', kind: 'read',  label: 'Read Week 2 Written Guide & map all 4 Dimensions + PESTLE' },
        { id: 'w2_t2', kind: 'video', label: 'Watch ≥ 2 Week 2 videos on 4 Dimensions & Service Architecture' },
        { id: 'w2_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Audit Suppliers & CIs in Parts 30 & 32', targetModule: 'itil-itam-finops' }
      ],
      opsLab: {
        title: '4-Dimension Audit Across OpsCommand CMDB, ITAM & Skill Matrix',
        moduleId: 'itil-itam-finops',
        moduleLabel: 'Open Part 32 ITAM',
        instructions: [
          'Open Part 32 (ITAM & SaaS FinOps) to inspect Partners & Suppliers (Salesforce, Datadog, PagerDuty, Okta) and spot idle license waste.',
          'Open Part 30 (CMDB Service Topology) to review Information & Technology dependencies across Tier-0 services.',
          'Open Part 38 (Coaching & Skill Matrix) to spot Organizations & People Bus-Factor=1 risks.'
        ]
      }
    },
    {
      week: 3,
      month: 1,
      id: 'w3',
      shortTitle: '7 Guiding Principles',
      title: 'Week 3: Mastering All 7 ITIL v4 Guiding Principles in Live Support Ops',
      domain: 'ITIL v4 Foundation Core',
      examWeight: '6 Exam Qs (Highest ROI Topic!)',
      estHours: '5 hrs',
      summary: 'The 7 Guiding Principles account for ~15% of the entire ITIL 4 Foundation exam and shape every operational decision from blameless postmortems to workflow automation.',
      keyConcepts: [
        { term: '1. Focus on Value', def: 'Everything the organization does must map directly or indirectly to value for stakeholders, starting with understanding who the consumer is and their Customer Experience (CX/UX).', examTip: 'If a metric doesn\'t reflect customer value, question why you track it.' },
        { term: '2. Start Where You Are', def: 'Do not discard everything and start from scratch; observe the current state directly (never rely solely on stale reports) and reuse what works.', examTip: 'Keyword alert: "direct observation", "assess current state before rebuilding".' },
        { term: '3. Progress Iteratively with Feedback', def: 'Resist doing everything at once; organize work into smaller, manageable sections (MVPs/timeboxes) and adjust using continuous feedback loops.', examTip: 'Connects directly to Agile sprints and canary 10%→100% deployments.' },
        { term: '4. Collaborate and Promote Visibility', def: 'Work across silos with the right stakeholders; make work, queues, and incidents visible—avoid hidden agendas and blame.', examTip: 'Directly underpins Blameless PIRs (Part 28) and open Shift Handovers (Part 37).' },
        { term: '5. Think and Work Holistically', def: 'No service, practice, or department stands alone; understand how changes ripple across all 4 Dimensions and end-to-end systems.', examTip: 'Use Part 31 Blast Radius Impact Simulator before changing shared DBs.' },
        { term: '6. Keep It Simple and Practical', def: 'Use the minimum number of steps to accomplish an objective; eliminate any process, metric, or report that produces no useful outcome.', examTip: 'Always design for common cases first, not rare edge-case bureaucracy.' },
        { term: '7. Optimize and Automate', def: 'Maximize the value of human work by simplifying/optimizing a process FIRST, then automating repetitive, predictable tasks.', examTip: 'NEVER automate a broken or messy process — Optimize FIRST, Automate SECOND!' }
      ],
      writtenGuide: [
        '### 1. Universal & Enduring Rules',
        'A **Guiding Principle** is a recommendation that guides an organization in all circumstances, regardless of changes in its goals, strategies, type of work, or management structure. They interact together—you should never apply one principle in isolation (for instance, *Keep It Simple* must be balanced with *Think Holistically* so you don\'t cut vital security controls).',
        '',
        '### 2. High-Frequency Exam Scenarios',
        '- **Automating messy triage:** Always choose **Optimize and Automate** (simplify first, then automate).',
        '- **Teams hiding queues or blaming L3:** Always choose **Collaborate and Promote Visibility**.',
        '- **Leadership wanting a giant 2-year big-bang migration:** Always choose **Progress Iteratively with Feedback**.',
        '- **Consulting existing metrics/shadowing agents before buying new tools:** Always choose **Start Where You Are**.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Picking "Automate first to save time" — AXELOS loves testing that you must **Optimize BEFORE Automating**.',
        'Trap 2: Assuming "Start Where You Are" means relying on written dashboards — ITIL explicitly says **direct observation** beats reports because data can be skewed.',
        'Trap 3: Confusing "Collaborate" with "Consensus" — collaboration does NOT mean everyone has veto power; it means involving the right people transparently.'
      ],
      cheatSheet: [
        'Mnemonic: "F-S-P-C-T-K-O" → Focus, Start, Progress, Collaborate, Think, Keep Simple, Optimize & Automate.',
        'Direct observation = Start Where You Are.',
        'Small feedback loops = Progress Iteratively with Feedback.',
        'Remove waste/steps = Keep It Simple and Practical.',
        'Simplify THEN automate = Optimize and Automate.'
      ],
      tasks: [
        { id: 'w3_t1', kind: 'read',  label: 'Memorize all 7 Guiding Principles + exact AXELOS scenario triggers' },
        { id: 'w3_t2', kind: 'video', label: 'Watch ≥ 2 Week 3 Guiding Principles deep-dive videos' },
        { id: 'w3_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Audit Blameless PIR & Backlog Waste', targetModule: 'lead-backlog-groomer' }
      ],
      opsLab: {
        title: 'Apply Guiding Principles to Blameless PIRs & L3 Ping-Pong',
        moduleId: 'lead-backlog-groomer',
        moduleLabel: 'Open Part 39 Backlog',
        instructions: [
          'Open Part 39 (Aging Backlog & L3 Ping-Pong) and inspect the 6-hop trail on Case #00491712.',
          'Identify which Guiding Principles are violated (Think Holistically, Collaborate & Promote Visibility, Keep It Simple).',
          'Lock a Single-Threaded Owner (STO) and open Part 28 (MIM PIR Studio) to review a Blameless Post-Incident Review.'
        ]
      }
    },
    {
      week: 4,
      month: 1,
      id: 'w4',
      shortTitle: 'SVS & Value Chain',
      title: 'Week 4: Service Value System (SVS), Service Value Chain (SVC) & Governance',
      domain: 'ITIL v4 Foundation Core',
      examWeight: '5–6 Exam Qs (Bloom L1/L2)',
      estHours: '5 hrs',
      summary: 'Connect the entire ITIL v4 operating model together: how Opportunity & Demand enter the Service Value System, pass through the 6 Service Value Chain activities under Governance, and emerge as Customer Value.',
      keyConcepts: [
        { term: 'Service Value System (SVS)', def: 'The overall architecture showing how all components and activities work together to facilitate value creation. Inputs: Opportunity & Demand → Output: Value.', examTip: '5 Components of SVS: Guiding Principles, Governance, Service Value Chain, Practices, Continual Improvement.' },
        { term: 'Governance (EDM)', def: 'The means by which an organization is directed and controlled through three activities: Evaluate, Direct, and Monitor (EDM).', examTip: 'Remember EDM = Evaluate, Direct, Monitor.' },
        { term: 'Service Value Chain (SVC)', def: 'The central operating model of the SVS with 6 interconnected activities: Plan, Improve, Engage, Design & Transition, Obtain/Build, Deliver & Support.', examTip: 'SVC is NOT a rigid linear waterfall—value streams combine these 6 activities in any order needed!' },
        { term: 'Engage (SVC Activity)', def: 'Provides a good understanding of stakeholder needs, transparency, continual engagement, and good relationships with all stakeholders.', examTip: 'Service Desk, customer updates, and QBRs live heavily inside Engage + Deliver & Support.' },
        { term: 'Obtain/Build vs. Design & Transition', def: 'Obtain/Build ensures service components are available when/where needed (coding, procuring SaaS); Design & Transition ensures products meet stakeholder expectations for quality, cost, and time-to-market.', examTip: 'Writing hotfix code = Obtain/Build; CAB readiness & rollout quality = Design & Transition.' },
        { term: 'Deliver & Support (SVC Activity)', def: 'Ensures services are delivered and supported according to agreed specifications and stakeholders\' expectations.', examTip: 'Incident restoration, daily ticket support, and SLA fulfillment sit directly here.' }
      ],
      writtenGuide: [
        '### 1. The 5 Components Inside the SVS',
        '1. **Guiding Principles** (cultural & decision compass)',
        '2. **Governance** (Evaluate, Direct, Monitor — sets policies & compliance)',
        '3. **Service Value Chain** (the 6 operational activities at the heart of SVS)',
        '4. **Practices** (34 organizational resource sets: General, Service, and Technical Management)',
        '5. **Continual Improvement** (recurring improvement at every level)',
        '',
        '### 2. Tracing a Real P0 Incident Through the Service Value Chain',
        '1. **Demand:** Acme FinTech webhooks fail with HTTP 504.',
        '2. **Engage:** Customer opens P0 case; Support acknowledges inside 15m.',
        '3. **Deliver & Support:** L2/SRE triages, flips kill-switch, and rolls back to restore service.',
        '4. **Obtain/Build:** Engineering writes permanent HikariCP guardrail & PgBouncer patch.',
        '5. **Design & Transition:** CAB approves CHG-3004 & tests rollout safely.',
        '6. **Improve:** Team conducts blameless PIR & updates KEDB KE-0042 → **Value Restored!**'
      ].join('\n'),
      examTraps: [
        'Trap 1: Thinking "Opportunity" and "Demand" are components INSIDE the SVS — they are **INPUTS** to the SVS (and **Value** is the Output).',
        'Trap 2: Confusing the 6 SVC activities with a strict 1→6 sequential pipeline — Value Streams bounce flexibly between activities.',
        'Trap 3: Mixing up **Plan** (shared understanding of vision/status/direction across all 4 Dimensions) vs. **Improve** (continual improvement across all activities).'
      ],
      cheatSheet: [
        'SVS Inputs: Opportunity & Demand → Output: Value.',
        '5 SVS Components: Guiding Principles, Governance (EDM), SVC, Practices, Continual Improvement.',
        '6 SVC Activities: Plan, Improve, Engage, Design & Transition, Obtain/Build, Deliver & Support.',
        '3 Practice Categories: 14 General Mgmt, 17 Service Mgmt, 3 Technical Mgmt = 34 Total Practices.'
      ],
      tasks: [
        { id: 'w4_t1', kind: 'read',  label: 'Master all 5 SVS components and 6 SVC activities without notes' },
        { id: 'w4_t2', kind: 'video', label: 'Watch Week 4 SVS & Value Chain explainer + Month 1 review video' },
        { id: 'w4_t3', kind: 'quiz',  label: 'Pass Month 1 Checkpoint (≥ 75% in Part 44 ITIL v4 Drills)', targetModule: 'kb-itil-drills' }
      ],
      opsLab: {
        title: 'Month 1 Foundation Checkpoint Quiz & Value Stream Mapping',
        moduleId: 'kb-itil-drills',
        moduleLabel: 'Open Part 44 ITIL Lab',
        instructions: [
          'Open Part 44 (ITIL v4 & De-Escalation Lab) → ITIL v4 Certification Drills tab.',
          'Filter by "Guiding Principles" and answer every question, reading each ITIL v4 rationale carefully.',
          'Return to Month 1 Capstone Checklist in Part 45 Roadmap and mark Month 1 completed once you hit ≥ 75%.'
        ]
      }
    },

    /* ===================== MONTH 2 (WEEKS 5–8) ===================== */
    {
      week: 5,
      month: 2,
      id: 'w5',
      shortTitle: 'Service Desk & Incidents',
      title: 'Week 5: Service Desk, Incident Management, Prioritization & Swarming',
      domain: 'Core Service Management Practices',
      examWeight: '5–6 Exam Qs (Exam Core)',
      estHours: '5 hrs',
      summary: 'Master the #1 daily practice of Product Support Specialists: restoring normal service operation as fast as possible using Impact × Urgency prioritization, swarming, and clean Service Desk single-point-of-contact workflows.',
      keyConcepts: [
        { term: 'Incident', def: 'An unplanned interruption to a service or reduction in the quality of a service.', examTip: 'Even a slow/degraded API (not 100% down) IS an Incident.' },
        { term: 'Incident Management Purpose', def: 'Minimize the negative impact of incidents by restoring normal service operation as quickly as possible.', examTip: 'Speed of safe restoration comes FIRST; deep root-cause elimination belongs to Problem Management.' },
        { term: 'Service Desk Purpose', def: 'Capture demand for incident resolution and service requests; act as the entry point and single point of contact (SPOC) for the service provider with all users.', examTip: 'Empathy, communication, and routing matter as much as technical skill on the Service Desk.' },
        { term: 'Swarming', def: 'A collaborative technique where multiple specialists (L1/L2/L3/SRE) work together immediately on complex incidents instead of bouncing tickets slowly across rigid tiers.', examTip: 'Directly eliminates L2↔L3 ping-pong delays (Part 39).' },
        { term: 'Priority Matrix', def: 'Priority is calculated from Business Impact × Urgency so incidents with the highest business impact are resolved first.', examTip: 'Priority is NEVER just "who yelled loudest" or strict FIFO order.' }
      ],
      writtenGuide: [
        '### 1. Golden Rules of ITIL v4 Incident Management',
        '- **Every incident must be logged and managed** to ensure it is resolved within agreed SLA timelines.',
        '- **Not every incident needs the same workflow:** Low-impact incidents can be self-resolved via KEDB/RAG; Major Incidents (P0/P1) require dedicated Incident Command (ICS: IC, Tech Lead, Comms Lead, Scribe).',
        '- **Workarounds are encouraged** during Incident Management to restore service fast—never delay mitigation waiting for a permanent code rewrite.',
        '',
        '### 2. Modern Service Desk Evolution',
        'ITIL v4 emphasizes that modern Service Desks rely heavily on **intelligent self-service (RAG / KEDB)**, **omnichannel intake** (Salesforce, Slack, Portal, PagerDuty), and **empathy + emotional intelligence** rather than rigid robotic scripts.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Thinking Incident Management\'s job is to find permanent root cause — NO! Its purpose is **restoring normal service as quickly as possible**.',
        'Trap 2: Believing incidents must ALWAYS follow L1 → L2 → L3 hierarchy — ITIL v4 explicitly highlights **Swarming** as a modern alternative.',
        'Trap 3: Confusing a Service Request (pre-agreed quota bump, password reset) with an Incident (unplanned outage/degradation).'
      ],
      cheatSheet: [
        'Incident = Unplanned interruption or quality reduction.',
        'Priority = Impact × Urgency (highest business impact first).',
        'Service Desk = Single Point of Contact (SPOC) for incidents + service requests.',
        'Swarming replaces slow tiered ticket handoffs for complex P0/P1s.'
      ],
      tasks: [
        { id: 'w5_t1', kind: 'read',  label: 'Study Week 5 Incident Management, Service Desk & Swarming guide' },
        { id: 'w5_t2', kind: 'video', label: 'Watch ≥ 2 Incident Command / Service Desk videos & take timestamped notes' },
        { id: 'w5_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Pass Timed Outage Sim SIM-01 (Webhook 504)', targetModule: 'kb-incident-sim' }
      ],
      opsLab: {
        title: 'Run Timed P0 Outage Simulation (SIM-01) Under 5-Minute SLA',
        moduleId: 'kb-incident-sim',
        moduleLabel: 'Open Part 43 Outage Sim',
        instructions: [
          'Open Part 43 (Timed P0/P1 Outage Simulator) and launch SIM-01 (Webhook Dispatcher HTTP 504 Storm).',
          'Apply ITIL v4 Incident principles: declare MIM early, mitigate via kill-switch/rollback first, keep customer comms jargon-free, and enforce the SLO freeze.',
          'Aim for Grade A or S (≥ 85%) with zero SLA breach.'
        ]
      }
    },
    {
      week: 6,
      month: 2,
      id: 'w6',
      shortTitle: 'Problem Mgmt & KEDB',
      title: 'Week 6: Problem Management, 5-Whys Root Cause Analysis & Known Error DB (KEDB)',
      domain: 'Core Service Management Practices',
      examWeight: '4–5 Exam Qs (Exam Core)',
      estHours: '5 hrs',
      summary: 'Stop fighting the same fire twice. Master the 3 phases of Problem Management (Problem Identification, Problem Control, Error Control), Known Errors, Workarounds, and high-deflection Dual-Track Knowledge.',
      keyConcepts: [
        { term: 'Problem', def: 'A cause, or potential cause, of one or more incidents.', examTip: 'A problem can exist even BEFORE an incident happens (Proactive Problem Mgmt).' },
        { term: 'Known Error', def: 'A problem that has been analyzed (initial RCA completed) but has NOT yet been permanently resolved.', examTip: 'Once root cause + workaround/fix path are documented, log it in the KEDB immediately!' },
        { term: 'Workaround', def: 'A solution that reduces or eliminates the impact of an incident or problem for which a full resolution is not yet available.', examTip: 'Workarounds can be documented at ANY stage of Problem Management.' },
        { term: '3 Phases of Problem Mgmt', def: '1. Problem Identification (trend analysis, major incident reviews), 2. Problem Control (RCA & documenting workarounds/Known Errors), 3. Error Control (managing Known Errors & permanent RFC fixes).', examTip: 'Memorize exact phase names: Identification → Control → Error Control.' }
      ],
      writtenGuide: [
        '### 1. Reactive vs. Proactive Problem Management',
        '- **Reactive:** Triggered after a P0 outage (MIM-2026-01) or repeated P1/P2 tickets (e.g., 14 customers hitting Okta SAML 401 loops).',
        '- **Proactive:** Analyzing Datadog logs, trend charts, and vendor CVE advisories to eliminate defects BEFORE customers ever notice.',
        '',
        '### 2. When Should You NOT Fix a Known Error Permanently?',
        'ITIL v4 is practical: if a permanent architectural fix costs $150,000 while a simple workaround eliminates 99% of impact on a legacy service being retired in 6 months, **Error Control** keeps the Known Error documented in KEDB and accepts the permanent workaround instead of wasting engineering budget.',
        '',
        '### 3. Connecting KEDB to Dual-Track KB & RAG AI',
        'Every Known Error in **Part 25 (`OpsKEDB`)** should feed a **Dual-Track KB (`Part 41`)**—Track A equips L2/L3 SREs with exact CLI remediation, while Track B equips customers with safe self-service deflection indexed into **Part 42 (`OpsRAG`)**.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Thinking a Known Error only exists AFTER the permanent fix ships — WRONG! A Known Error is analyzed but **NOT YET RESOLVED**.',
        'Trap 2: Believing every Problem requires a permanent code fix — ITIL v4 states cost/risk vs. benefit determines whether to keep a workaround or raise a Change.',
        'Trap 3: Confusing **Problem Control** (analyzing & documenting workarounds) with **Error Control** (assessing Known Errors & initiating permanent Changes).'
      ],
      cheatSheet: [
        'Problem = Cause or potential cause of 1+ incidents.',
        'Known Error = Analyzed problem not yet permanently resolved (stored in KEDB).',
        '3 Phases: Problem Identification → Problem Control → Error Control.',
        'Workarounds may be logged at any stage; permanent fixes go via Change Enablement.'
      ],
      tasks: [
        { id: 'w6_t1', kind: 'read',  label: 'Study 3 phases of Problem Mgmt, Known Errors & Workaround rules' },
        { id: 'w6_t2', kind: 'video', label: 'Watch ≥ 2 Week 6 videos on 5-Whys RCA & Blameless Postmortems' },
        { id: 'w6_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Harvest KEDB into Dual-Track KB (Part 41)', targetModule: 'kb-sop-studio' }
      ],
      opsLab: {
        title: 'Problem RCA → KEDB → Leak-Free Dual-Track KB Pipeline',
        moduleId: 'kb-sop-studio',
        moduleLabel: 'Open Part 41 KB Studio',
        instructions: [
          'Open Part 24 (Problem RCA) & Part 25 (KEDB Vault) to review PRB-1001 and KE-0042.',
          'Switch to Part 41 (Dual-Track KB & SOP Studio) → KEDB / PIR Harvester tab and draft a Dual-Track KB article.',
          'Verify the Public-Track Leakage Guard reads CLEAN, publish the article, and test querying it in Part 42 (In-Browser RAG AI).'
        ]
      }
    },
    {
      week: 7,
      month: 2,
      id: 'w7',
      shortTitle: 'Change Enablement & CAB',
      title: 'Week 7: Change Enablement (Standard, Normal & Emergency CAB) & Release Safety',
      domain: 'Core Service Management Practices',
      examWeight: '4–5 Exam Qs (Exam Core)',
      estHours: '5 hrs',
      summary: 'Balance speed of delivery with zero-outage stability. Master ITIL v4 Change Enablement (renamed from Change Management), Change Authorities, the 3 Change Types, Forward Schedules, and Canary/GitOps deployment safety.',
      keyConcepts: [
        { term: 'Change', def: 'The addition, modification, or removal of anything that could have a direct or indirect effect on services.', examTip: 'Covers infra, code, configs, documentation, and process changes.' },
        { term: 'Change Enablement Purpose', def: 'Maximize the number of successful service and product changes by ensuring risks are properly assessed, authorizing changes to proceed, and managing the change schedule.', examTip: 'Notice the word "Enablement" — it is about ENABLING safe speed, not bureaucratic blocking!' },
        { term: 'Standard Change', def: 'Low-risk, pre-authorized, well-understood, and fully documented change that follows an established procedure without needing fresh CAB approval each time.', examTip: 'Example: Part 26 STD-01 SSL rotation or STD-03 API burst quota bump.' },
        { term: 'Normal Change', def: 'Must be scheduled, assessed, and authorized following a standard workflow based on risk level (low-risk by peer/automated CI; high-risk by CAB/Change Authority).', examTip: 'NOT every Normal Change needs a slow weekly CAB board—match authority to risk!' },
        { term: 'Emergency Change', def: 'Must be implemented as soon as possible to resolve a major incident or critical security vulnerability (e.g., CISA KEV). Uses expedited ECAB authorization.', examTip: 'Testing & documentation may be streamlined or completed retrospectively, NEVER skipped altogether.' },
        { term: 'Change Authority', def: 'The person or group who authorizes a change. ITIL v4 decentralizes Change Authority so low-risk changes move fast via peer review or automated pipelines.', examTip: 'Avoid a single centralized CAB bottleneck for every tiny deploy.' }
      ],
      writtenGuide: [
        '### 1. Why ITIL v4 Renamed "Change Management" to "Change Enablement"',
        'Traditional centralized CABs became infamous bottlenecks that encouraged teams to bypass process (creating Config Drift). ITIL v4 reframes the practice around **risk-proportional authorization**: automate checks for low-risk changes, pre-authorize repeatable **Standard Changes**, reserve human CAB review for high-blast-radius **Normal Changes**, and maintain a fast-lane **ECAB** for P0/CVE **Emergency Changes**.',
        '',
        '### 2. Change Enablement vs. Release Management vs. Deployment Management',
        '- **Change Enablement:** Assesses risk, authorizes, and schedules the change.',
        '- **Release Management:** Makes new/changed services & features available for use (feature flags, release notes, timing).',
        '- **Deployment Management:** Physically moves tested hardware/software components to production environments (ArgoCD, CI/CD).'
      ].join('\n'),
      examTraps: [
        'Trap 1: Thinking "Standard Change" means a regular everyday change — NO! Regular non-pre-authorized changes are **Normal Changes**; **Standard** ALWAYS means **pre-authorized & low-risk**.',
        'Trap 2: Believing Emergency Changes require zero testing or zero documentation — WRONG! Testing/docs are expedited or done retrospectively, never abandoned.',
        'Trap 3: Confusing Release Management (making features available for use) with Deployment Management (moving code/components into environments).'
      ],
      cheatSheet: [
        'Standard Change = Low-risk, pre-authorized, repeatable procedure (zero CAB wait).',
        'Normal Change = Assessed & authorized proportional to risk.',
        'Emergency Change = Urgent P0/CVE fix via fast ECAB; backout plan still required.',
        'Change Schedule (FSC) prevents collisions & blackout window conflicts (Part 27).'
      ],
      tasks: [
        { id: 'w7_t1', kind: 'read',  label: 'Memorize Standard vs. Normal vs. Emergency Change & Release vs. Deployment' },
        { id: 'w7_t2', kind: 'video', label: 'Watch ≥ 2 Week 7 videos on ITIL 4 Change Enablement & Canary GitOps' },
        { id: 'w7_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Pre-flight RFC & Blackout Calendar (Parts 26/27/31)', targetModule: 'itil-change-cab' }
      ],
      opsLab: {
        title: 'Pre-Flight High-Risk Production RFC with Blast Radius & Freeze Gates',
        moduleId: 'itil-change-cab',
        moduleLabel: 'Open Part 26 CAB',
        instructions: [
          'Open Part 26 (Change Enablement & CAB) and inspect CHG-3004 (PgBouncer HA Cutover) alongside Emergency RFC CHG-3001.',
          'Open Part 27 (Forward Schedule of Change) to verify blackout windows (BLK-01 Peak Settlement) and change collision alerts.',
          'Run Part 31 (Blast Radius Impact Simulator) on `svc-postgres-primary` to validate risk scoring before approving.'
        ]
      }
    },
    {
      week: 8,
      month: 2,
      id: 'w8',
      shortTitle: 'SLAs, Observability & CI',
      title: 'Week 8: Service Level Management, Watermelon SLAs, Observability & Continual Improvement',
      domain: 'SLAs, Reliability & Improvement',
      examWeight: '5–6 Exam Qs (Exam Core)',
      estHours: '5 hrs',
      summary: 'Connect ITIL v4 Service Level Management and the 7-Step Continual Improvement Model directly to modern SRE Golden Signals, Datadog APM, and Error Budgets.',
      keyConcepts: [
        { term: 'Service Level Agreement (SLA)', def: 'A documented agreement between a service provider and a customer that identifies both services required and the expected level of service.', examTip: 'SLAs must be written in plain business language reflecting outcomes, NOT obscure raw server metrics.' },
        { term: 'Watermelon SLA Effect', def: 'When internal technical metrics show GREEN (e.g., 99.5% server uptime) while the customer\'s actual experience is RED (slow logins, bounced tickets, broken exports).', examTip: 'Classic AXELOS exam favorite! Solved by engaging customers & tracking business-outcome KPIs.' },
        { term: 'Continual Improvement Model (7 Steps)', def: '1. What is the vision? 2. Where are we now? 3. Where do we want to be? 4. How do we get there? 5. Take action 6. Did we get there? 7. How do we keep the momentum going?', examTip: 'Know the exact sequence—especially Step 2 (baseline assessment) before Step 3 (measurable targets).' },
        { term: 'Continual Improvement Register (CIR)', def: 'A prioritized database/list used to track and manage improvement ideas from capture through execution.', examTip: 'Every CAPA item from Part 28 PIRs and Part 39 Backlog feeds your CIR.' },
        { term: 'Monitoring & Event Management', def: 'Systematically observing services and service components, and recording/reporting selected changes of state identified as Events (Informational, Warning, Exception).', examTip: 'Golden Signals (Latency, Traffic, Errors, Saturation) turn raw noise into actionable Warning/Exception events.' }
      ],
      writtenGuide: [
        '### 1. Escaping the Watermelon SLA Trap',
        'A server can have 99.99% ping availability while 100% of new Okta clinical staff fail SAML login with HTTP 401. ITIL v4 Service Level Management demands **engaging customers regularly** (QBRs, CSAT Pulse) and pairing internal SLIs with customer-visible outcomes (end-to-end synthetic journeys, First Contact Resolution, and zero ping-pong).',
        '',
        '### 2. The 7-Step Continual Improvement Model in Action',
        '1. **What is the vision?** Eliminate Tier-0 webhook outages & lift CSAT ≥ 4.8.',
        '2. **Where are we now?** Current MTTR = 34m, SLO error budget = 18%, KEDB deflection = 35%.',
        '3. **Where do we want to be?** MTTR ≤ 20m, Deflection ≥ 45%, zero Bus-Factor=1 silos.',
        '4. **How do we get there?** Ship PgBouncer HA (CHG-3004), Dual-Track KBs, and RAG deflection.',
        '5. **Take action:** Execute sprints & weekly labs.',
        '6. **Did we get there?** Verify via Part 40 KPI & QBR Scorecard.',
        '7. **How do we keep the momentum going?** Share wins in QBRs, automate CI guardrails, repeat.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Picking "99.9% CPU availability" as the best SLA metric — ITIL prefers **bundle/business-outcome metrics** that prevent the Watermelon Effect.',
        'Trap 2: Skipping Step 2 ("Where are we now?") in the Continual Improvement Model — you MUST establish an objective baseline before setting targets.',
        'Trap 3: Thinking Continual Improvement belongs only to one dedicated manager — ITIL v4 states **Continual Improvement is everyone\'s responsibility**.'
      ],
      cheatSheet: [
        'Watermelon SLA = Green on outside (uptime), Red on inside (customer pain).',
        '7 CI Steps: Vision → Now → Want to Be → How → Act → Did We? → Momentum.',
        '3 Event Types: Informational, Warning, Exception.',
        '4 SRE Golden Signals: Latency, Traffic, Errors, Saturation.'
      ],
      tasks: [
        { id: 'w8_t1', kind: 'read',  label: 'Memorize the 7-Step Continual Improvement Model & Watermelon SLA trap' },
        { id: 'w8_t2', kind: 'video', label: 'Watch ≥ 2 Week 8 videos on Datadog APM, SLO Error Budgets & SLAs' },
        { id: 'w8_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Audit SLO Freeze (Part 21) & Logs (Part 17)', targetModule: 'itil-slo-tracker' }
      ],
      opsLab: {
        title: 'Month 2 Reliability & SLO Checkpoint Across Hubs 3 & 7',
        moduleId: 'itil-slo-tracker',
        moduleLabel: 'Open Part 21 SLOs',
        instructions: [
          'Open Part 21 (SLO Error Budget Tracker) and verify why `svc-webhook-dispatcher` triggered a Feature Freeze.',
          'Open Part 17 (Log Clusterer) to correlate Warning vs. Exception event patterns across `/sso/saml/callback` and webhooks.',
          'Open Part 44 (ITIL v4 Lab) and filter "SLA & Continual Improvement" to score ≥ 80% for Month 2 Capstone.'
        ]
      }
    },

    /* ===================== MONTH 3 (WEEKS 9–12) ===================== */
    {
      week: 9,
      month: 3,
      id: 'w9',
      shortTitle: 'CMDB, ITAM & Drift',
      title: 'Week 9: Service Configuration Management (CMDB), IT Asset Management (ITAM) & Drift',
      domain: 'Governance & Infrastructure Control',
      examWeight: '2–3 Exam Qs + High SRE Ops Value',
      estHours: '4–5 hrs',
      summary: 'Know every Configuration Item (CI), its upstream/downstream dependencies, its SaaS license cost, and how to prevent silent production configuration drift.',
      keyConcepts: [
        { term: 'Configuration Item (CI)', def: 'Any component that needs to be managed in order to deliver an IT service (servers, microservices, RDS clusters, TLS certs, KBs, vendor SaaS apps).', examTip: 'Do NOT track every mouse and cable if it adds zero value—match CI granularity to risk & cost.' },
        { term: 'Service Configuration Management', def: 'Ensures accurate and reliable information about the configuration of services, and the CIs that support them, is available when and where it is needed.', examTip: 'Powers Blast Radius simulation (Part 31) and fast P0 root-cause triage.' },
        { term: 'IT Asset Management (ITAM)', def: 'Plans and manages the full lifecycle of all IT assets to maximize value, control costs, manage risks, and meet regulatory/contractual compliance.', examTip: 'CMDB asks "How do components connect & impact services?"; ITAM asks "What do we own, what does it cost, and is it licensed?"' },
        { term: 'Configuration Drift', def: 'Unauthorized or manual out-of-band changes in production that diverge from golden GitOps/Terraform state, causing hidden outages or security holes.', examTip: 'Always reconcile drift back to GitOps and enforce automated drift checks (Part 33).' }
      ],
      writtenGuide: [
        '### 1. CMDB vs. ITAM — Know the Exam Distinction',
        '- **ITAM (Part 32):** Financial, contractual, and lifecycle tracking (purchase → deploy → maintain → reclaim/retire). Example: Reclaiming 18 unused Salesforce & Datadog seats saving $14,820/yr.',
        '- **CMDB / Service Configuration Management (Part 30):** Technical relationships and operational impact. Example: Knowing that `svc-postgres-primary` sits underneath `svc-webhook-dispatcher`, `svc-billing-stripe`, and `svc-sf-sync-bridge`.',
        '',
        '### 2. Avoiding the "Stale CMDB" Graveyard',
        'Manual spreadsheets rot within weeks. Modern ITIL v4 + SRE teams keep CMDBs accurate through **automated discovery**, **CI/CD metadata tags**, and **drift auditing (Part 33)**.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Confusing CMDB (service relationships & operational dependencies) with ITAM (cost, licensing, contracts, full asset lifecycle).',
        'Trap 2: Trying to track every trivial item as a CI — violates *Keep It Simple and Practical* and causes unmaintainable CMDB bloat.'
      ],
      cheatSheet: [
        'CI = Any component managed to deliver an IT service.',
        'CMDB = Relationships & blast radius; ITAM = Cost, compliance & asset lifecycle.',
        'GitOps reconciliation eliminates silent production Configuration Drift.'
      ],
      tasks: [
        { id: 'w9_t1', kind: 'read',  label: 'Study CMDB vs. ITAM distinctions and Configuration Drift governance' },
        { id: 'w9_t2', kind: 'video', label: 'Watch ≥ 2 Week 9 videos on CMDB, Cloud FinOps & Kubernetes Ops' },
        { id: 'w9_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: N-1 SPOF, SaaS Reclaim & Drift Fix', targetModule: 'itil-drift-auditor' }
      ],
      opsLab: {
        title: 'Run Full Hub 5 Audit: Topology SPOF, SaaS FinOps & Drift Remediation',
        moduleId: 'itil-drift-auditor',
        moduleLabel: 'Open Part 33 Drift Auditor',
        instructions: [
          'Open Part 31 (Blast Radius Impact Sim) and run an N-1 failure test on `svc-postgres-primary`.',
          'Open Part 32 (ITAM & SaaS FinOps) and reclaim idle licenses to verify annual savings roll up to Part 40 QBR.',
          'Open Part 33 (Config Drift Auditor) and reconcile the drifted BOM-02 Envoy `maxConcurrentStreams` flag.'
        ]
      }
    },
    {
      week: 10,
      month: 3,
      id: 'w10',
      shortTitle: 'Security, IAM & Catalog',
      title: 'Week 10: Information Security, IAM/SAML, CVE Triage & Service Request Management',
      domain: 'Security & Fulfillment Practices',
      examWeight: '3–4 Exam Qs + Enterprise Trust',
      estHours: '5 hrs',
      summary: 'Master ITIL v4 Information Security (CIA Triad), Service Request Management (Service Catalog fulfillment), and Supplier Management—applied directly to CISA KEV CVEs and Okta SAML/SCIM enterprise auth.',
      keyConcepts: [
        { term: 'Information Security (CIA Triad)', def: 'Protects the information needed by the organization to conduct business by balancing Confidentiality, Integrity, and Availability (plus Authentication & Non-Repudiation).', examTip: 'Security is a balance between Prevention, Detection, and Correction—never 100% locked-down unusable systems.' },
        { term: 'Service Request', def: 'A request from a user or authorized representative that initiates a service action agreed as a normal part of service delivery (e.g., quota increase, access request, info query).', examTip: 'Standardize and automate Service Requests via a Service Catalog (Part 12) — NEVER mix them up with Incidents.' },
        { term: 'Supplier Management', def: 'Ensures the organization\'s suppliers and their performance are managed appropriately to support seamless quality products and services.', examTip: 'Includes vendor SLAs, security attestations (VEX/SBOM), and renewal governance.' },
        { term: 'CISA KEV & CVSS', def: 'CVSS scores theoretical vulnerability severity (0–10); CISA KEV identifies CVEs actively exploited in the wild—always prioritize active KEVs with 24h Emergency SLA.', examTip: 'Pair WAF compensating controls with Emergency ECAB patching and VEX customer attestations.' }
      ],
      writtenGuide: [
        '### 1. Service Request Management Best Practices',
        'Unlike Incidents (unplanned failures), **Service Requests** are predictable, pre-agreed, and repeatable. ITIL v4 recommends:',
        '- Fulfill via a clean **Self-Service Catalog** (Part 12) with clear expectations and automated approvals.',
        '- Separate fulfillment workflows so routine requests never clog P0/P1 Incident queues.',
        '',
        '### 2. Information Security Hygiene in Support',
        'Product Support Specialists are a primary security perimeter: scrub Bearer tokens/API keys from HAR captures (Part 15), enforce Public-Track Leakage Guards (Part 41), never email plaintext passwords, and answer CISO security escalations with verified **CycloneDX VEX** attestations (Part 29).'
      ].join('\n'),
      examTraps: [
        'Trap 1: Treating a "please increase my API rate limit to 500 RPM" ticket as an Incident — that is a **Service Request**.',
        'Trap 2: Forgetting that Information Security includes **Availability** and **Integrity**, not only Confidentiality (secrecy).'
      ],
      cheatSheet: [
        'CIA Triad = Confidentiality, Integrity, Availability (+ Authentication & Non-Repudiation).',
        'Service Request = Pre-agreed normal delivery action (automate via Catalog).',
        'Active CISA KEV = Immediate WAF/drift containment + 24h Emergency ECAB patch + VEX notice.'
      ],
      tasks: [
        { id: 'w10_t1', kind: 'read',  label: 'Study Information Security (CIA), Service Requests & Supplier Mgmt' },
        { id: 'w10_t2', kind: 'video', label: 'Watch ≥ 2 Week 10 videos on Okta/SAML 2.0, CVE Triage & Zero-Trust' },
        { id: 'w10_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Pass Part 43 SIM-02 & SIM-03 Drills', targetModule: 'kb-incident-sim' }
      ],
      opsLab: {
        title: 'Security & IAM Crisis Certification (SIM-02 & SIM-03 + Part 29)',
        moduleId: 'kb-incident-sim',
        moduleLabel: 'Open Part 43 Outage Sim',
        instructions: [
          'Open Part 29 (CVE & Security Advisory Hub) to review active CISA KEV CVE-2026-31842 and its VEX attestation.',
          'Open Part 43 (Timed Outage Simulator) and pass BOTH SIM-02 (Okta SCIM 401) and SIM-03 (Envoy HTTP/2 KEV P0).',
          'Check Part 12 (Service Catalog) to verify how standard Service Requests separate from Incidents.'
        ]
      }
    },
    {
      week: 11,
      month: 3,
      id: 'w11',
      shortTitle: 'Lead Ops, QA & De-Escalation',
      title: 'Week 11: Support Leadership, 6-Dimension QA Calibration, Handovers & VIP De-Escalation',
      domain: 'Team Lead & Executive Support Mastery',
      examWeight: 'Senior Support / Lead Career Track',
      estHours: '5 hrs',
      summary: 'Synthesize Hub 6 Team Lead Operations with executive communication craft: follow-the-sun handovers, queue capacity load balancing, inter-rater QA calibration, burnout prevention, and calm VIP de-escalation.',
      keyConcepts: [
        { term: '6-Dimension Ticket QA', def: 'Balanced grading across Technical Accuracy (25%), Empathy & Clarity (20%), ITIL/CMDB Hygiene (15%), SLA Pacing (15%), Proactive Prevention (15%), and Security/PII Hygiene (10% + Auto-Fail).', examTip: 'Prevents optimizing speed at the expense of customer empathy or security.' },
        { term: 'Inter-Rater Reliability (IRR)', def: 'Measures how consistently Leads and Peers score the same ticket during QA Calibration sessions (Target ≥ 85%).', examTip: 'Calibration removes grading subjectivity and builds team trust.' },
        { term: 'Executive De-Escalation Formula', def: '1. Validate business impact & take personal ownership → 2. Confirm data safety & active mitigation → 3. Give an explicit next-update timestamp (zero jargon/blame/leaks).', examTip: 'Never say "calm down", "per my last email", or "against policy".' },
        { term: 'Bus-Factor Elimination', def: 'Ensuring at least 2 specialists hold L3+ proficiency in every Tier-0 domain through structured peer shadowing.', examTip: 'Directly aligns with ITIL v4 Organizations & People dimension.' }
      ],
      writtenGuide: [
        '### 1. Leading a High-Trust 24/7 Support Pod',
        'Technical excellence alone does not scale a support team. Great Team Leads pair **sustainable shift rosters** (Part 34) with **weighted WIP load balancing** (Part 35), **signed shift handovers** (Part 37), and **non-punitive 1-on-1 coaching** (Part 38).',
        '',
        '### 2. Speaking Executive Language in QBRs',
        'VPs and CFOs care about **Managed ARR protected**, **Renewal Health**, **SLA credits avoided**, and **KEDB/FinOps ROI**—not raw ticket counts. Always translate operational wins into business value (Focus on Value!).'
      ].join('\n'),
      examTraps: [
        'Trap 1: Treating QA audits as punitive "gotcha" policing — QA exists to calibrate shared standards and drive 1-on-1 coaching.',
        'Trap 2: Skipping explicit next-update timestamps on holding replies — silence drives VIP escalations faster than technical delays.'
      ],
      cheatSheet: [
        'De-Escalation: Validate + Own → Data Safety + Action → Explicit Next ETA.',
        'Zero defensive triggers ("calm down", "your fault", "our policy", "just L2").',
        'Pair Part 36 QA flags directly into Part 38 1-on-1 Coaching & Part 40 QBRs.'
      ],
      tasks: [
        { id: 'w11_t1', kind: 'read',  label: 'Master Executive De-Escalation formula & 6-Dimension QA Calibration' },
        { id: 'w11_t2', kind: 'video', label: 'Watch ≥ 2 Week 11 videos on Executive Comms, Support Leadership & QBRs' },
        { id: 'w11_t3', kind: 'lab',   label: 'Complete OpsCommand Lab: Score ≥ 88% on 3 Personas in Part 44 & Grade 1 QA Case', targetModule: 'kb-itil-drills' }
      ],
      opsLab: {
        title: 'Executive De-Escalation Sandbox + Part 36 QA Calibration',
        moduleId: 'kb-itil-drills',
        moduleLabel: 'Open Part 44 De-Escalation',
        instructions: [
          'Open Part 44 (ITIL v4 & De-Escalation Lab) → De-Escalation Sandbox.',
          'Practice DE-01 (Acme FinTech), DE-02 (Kinetix Health), and DE-03 (Nordic Freight)—hit ≥ 88% EXEC READY with zero leak violations.',
          'Open Part 36 (Ticket QA Grader) and complete 1 full 6-Dimension audit + Calibration worksheet.'
        ]
      }
    },
    {
      week: 12,
      month: 3,
      id: 'w12',
      shortTitle: 'Mock Exams & Exam Day',
      title: 'Week 12: Full ITIL v4 Certification Mock Exams, Exam-Day Playbook & Interview Mastery',
      domain: 'Certification Exam Readiness',
      examWeight: '40 Qs • 60 Min • 26/40 (65%) Pass',
      estHours: '6 hrs',
      summary: 'Simulate real PeopleCert / AXELOS ITIL 4 Foundation exam conditions, eliminate recurring Bloom\'s Level 2 wording traps, review your kept videos & timestamped notes, and lock in ≥ 85% mock readiness.',
      keyConcepts: [
        { term: 'Official Exam Blueprint', def: '40 multiple-choice questions, 60 minutes (75 min for non-native English speakers if requested), closed book, 1 mark each, pass mark = 26/40 (65%). No negative marking.', examTip: 'Target ≥ 85% (34/40) in practice mocks so exam-day stress still leaves a massive safety margin.' },
        { term: 'Bloom\'s Level 1 vs. Level 2', def: 'Level 1 tests exact recall/definitions (~25% of exam). Level 2 tests understanding & applying concepts to short scenarios (~75% of exam).', examTip: 'Read the LAST sentence of every question first, eliminate two clearly wrong distractors, and check for absolute words ("always", "never", "only").' },
        { term: 'Exam-Day Pacing Strategy', def: '90 seconds per question average. Answer high-confidence questions in Pass 1 (35 min), flag tricky wording for Pass 2 (15 min), and spend the final 10 minutes verifying zero unanswered items.', examTip: 'Never leave a question blank—there is zero penalty for guessing.' }
      ],
      writtenGuide: [
        '### 1. Official AXELOS ITIL 4 Foundation Weight Distribution',
        '- **Key Concepts (W1):** ~5 questions',
        '- **4 Dimensions (W2):** ~2–3 questions',
        '- **7 Guiding Principles (W3):** ~6 questions',
        '- **SVS & Service Value Chain (W4):** ~4–5 questions',
        '- **Continual Improvement (W8):** ~4 questions',
        '- **ITIL Practices (W5–W10 — Incident, Problem, Change, Service Desk, SLM, Request, ITAM, CMDB, Security):** ~17–18 questions (heavy focus on the 7 core practices in detail!)',
        '',
        '### 2. Final 72-Hour Cram Checklist',
        '1. Re-read every **Exam Trap** card across Weeks 1–10.',
        '2. Review all **Kept Videos** and **Timestamped Notes** exported from Part 45 Studio.',
        '3. Run the **AI Tutor "Test Me on Full Syllabus"** rapid-fire mock in Part 45.11.',
        '4. Get 8 hours of sleep before exam day—ITIL 4 Foundation rewards calm, careful reading of subtle wording differences.'
      ].join('\n'),
      examTraps: [
        'Trap 1: Overthinking simple recall questions—when AXELOS asks for the official definition of a Practice Purpose, pick the closest textbook wording.',
        'Trap 2: Misreading "Which statement is NOT true?" or "EXCEPT"—always double-check negative qualifiers before clicking Next.',
        'Trap 3: Changing your first instinct without concrete textual proof—only change an answer if you catch a specific keyword you missed.'
      ],
      cheatSheet: [
        '40 Qs | 60 Min | Pass = 26/40 (65%) | Target Mock Score ≥ 85% (34/40).',
        '7 Core Practices tested in full detail: Continual Improvement, Change Enablement, Incident, Problem, Service Request, Service Desk, Service Level Management.',
        'Export your 3-Month Study Guide (.md) from Part 45 as your final exam-eve cram sheet.'
      ],
      tasks: [
        { id: 'w12_t1', kind: 'read',  label: 'Review all Exam Traps & Cheat-Sheets across Months 1–3' },
        { id: 'w12_t2', kind: 'video', label: 'Watch Week 12 Full ITIL v4 Cram & Mock Interview walkthroughs' },
        { id: 'w12_t3', kind: 'quiz',  label: 'Score ≥ 85% on Full ITIL v4 Certification Drill + AI Tutor Mock', targetModule: 'kb-itil-drills' }
      ],
      opsLab: {
        title: 'Final Certification Readiness Dress Rehearsal & Portfolio Export',
        moduleId: 'kb-itil-drills',
        moduleLabel: 'Open Part 44 Full Exam',
        instructions: [
          'Open Part 44 (ITIL v4 & De-Escalation Lab) → ITIL v4 Certification Drills → All Topics and reset to take a clean full pass.',
          'Use the Part 45 AI Tutor drawer to generate 10 fresh unseen Bloom\'s Level 2 practice questions.',
          'Export your complete 3-Month Study Portfolio & Timestamped Notes (.md) from Part 45.'
        ]
      }
    }
  ];

  /* ------------------------------------------------------------------------
     3. GLOSSARY ENGINE (POWERS PART 45.09 HIGHLIGHT-TO-EXPLAIN POPOVER)
     ------------------------------------------------------------------------ */
  const EXTRA_GLOSSARY = [
    { term: 'MTTR', def: 'Mean Time to Recovery — average time from incident detection to full service restoration. Key DORA reliability metric.', examTip: 'Cut MTTR by pairing Datadog Golden Signals with runtime kill-switches & GitOps rollbacks.' },
    { term: 'SLO', def: 'Service Level Objective — an internal reliability target (e.g., 99.9% of requests < 500ms over 30 days) paired with an Error Budget.', examTip: 'When Error Budget drops below threshold (e.g., 20%), trigger a Feature Freeze.' },
    { term: 'SLI', def: 'Service Level Indicator — the raw quantitative measurement of service behavior (e.g., percentage of HTTP 2xx responses).', examTip: 'SLI = metric, SLO = internal target, SLA = external customer contract.' },
    { term: 'KEDB', def: 'Known Error Database — searchable vault of analyzed Problems, symptoms, root causes, and verified workarounds used for rapid deflection.', examTip: 'Owned by Problem Management; used daily by Service Desk & Incident Management.' },
    { term: 'CAB', def: 'Change Advisory Board — group of technical & business stakeholders advising on high-risk Normal Changes.', examTip: 'ITIL v4 decentralizes Change Authority so low-risk changes don\'t bottleneck on a weekly CAB.' },
    { term: 'ECAB', def: 'Emergency Change Advisory Board — small, fast-mobilizing authority that evaluates urgent Emergency Changes for P0 outages or active CISA KEV CVEs.', examTip: 'Expedites approval while preserving backout plans and audit trails.' },
    { term: 'PIR', def: 'Post-Incident Review — blameless retrospective conducted after Major Incidents to capture timeline, root cause, and systemic CAPA guardrails.', examTip: 'Focuses on missing guardrails and systems, never blaming individuals.' },
    { term: 'SAML', def: 'Security Assertion Markup Language 2.0 — XML-based enterprise Single Sign-On protocol exchanging identity assertions between an IdP (Okta) and Service Provider.', examTip: 'Common P1 trap: NameID format mismatch (`unspecified` vs. `emailAddress`).' },
    { term: 'SCIM', def: 'System for Cross-domain Identity Management — REST protocol automating user provisioning/deprovisioning from Okta/Entra ID into SaaS apps.', examTip: 'Look for newly SCIM-provisioned users failing SSO while legacy users keep working.' },
    { term: 'HikariCP', def: 'High-performance JDBC connection pool for Java/JVM services. Pool exhaustion (`active == maxPoolSize`) causes cascading HTTP 504 timeouts.', examTip: 'Always enforce `maxPoolSize >= concurrency * 3` or insert PgBouncer transaction pooling.' },
    { term: 'OOMKilled', def: 'Kubernetes container termination (Exit Code 137) triggered when pod memory RSS exceeds its configured memory limit.', examTip: 'Fix linear memory growth with chunked streaming cursors rather than blindly raising node RAM.' },
    { term: 'RAG', def: 'Retrieval-Augmented Generation — grounding AI responses in verified retrieved chunks (BM25 + vector similarity) with inline citations to prevent hallucinations.', examTip: 'Part 42 isolates Customer-Safe Track B chunks from Internal SRE Track A chunks.' },
    { term: 'RTO', def: 'Recovery Time Objective — maximum tolerable downtime before service must be restored after a disruption.', examTip: 'Part of ITIL Warranty (Continuity).' },
    { term: 'RPO', def: 'Recovery Point Objective — maximum acceptable amount of data loss measured in time (e.g., RPO = 0 with durable DLQ / synchronous replication).', examTip: 'Confirm RPO = 0 early in P0 executive comms to protect Customer Trust.' },
    { term: 'SIAM', def: 'Service Integration and Management — governing multiple external vendors and internal teams to present one seamless service experience.', examTip: 'Part of the Partners & Suppliers dimension (Week 2).' }
  ];

  const GLOSSARY_INDEX = (() => {
    const map = [];
    WEEKS.forEach((w) => {
      (w.keyConcepts || []).forEach((kc) => {
        map.push({ term: kc.term.replace(/^\d+\.\s*/, ''), def: kc.def, examTip: kc.examTip, month: w.month, week: w.week });
      });
    });
    EXTRA_GLOSSARY.forEach((g) => map.push({ ...g, month: 2, week: 8 }));
    return map;
  })();

  function lookupGlossary(rawSelection) {
    const clean = String(rawSelection || '').trim().toLowerCase();
    if (!clean || clean.length < 2) return null;
    // 1. Exact or strong substring match
    let hit = GLOSSARY_INDEX.find((g) => g.term.toLowerCase() === clean);
    if (hit) return hit;
    hit = GLOSSARY_INDEX.find((g) => clean.includes(g.term.toLowerCase()) || g.term.toLowerCase().includes(clean));
    if (hit) return hit;
    // 2. Token overlap match
    const words = clean.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
    if (!words.length) return null;
    let best = null;
    let bestScore = 0;
    GLOSSARY_INDEX.forEach((g) => {
      const hay = `${g.term} ${g.def}`.toLowerCase();
      let score = 0;
      words.forEach((w) => {
        if (g.term.toLowerCase().includes(w)) score += 3;
        else if (hay.includes(w)) score += 1;
      });
      if (score > bestScore) { bestScore = score; best = g; }
    });
    return bestScore >= 2 ? best : null;
  }

  /* ------------------------------------------------------------------------
     4. PROGRESS COMPUTATION (WEEK / MONTH / OVERALL)
     ------------------------------------------------------------------------ */
  function getCore() {
    return window.OpsAcadCore || null;
  }

  function computeWeekProgress(weekNum) {
    const w = WEEKS.find((x) => x.week === Number(weekNum));
    if (!w) return { done: 0, total: 0, pct: 0 };
    const st = getCore()?.getState?.();
    const saved = st?.weekProgress?.[`w${w.week}`] || {};
    const total = (w.tasks || []).length;
    const done = (w.tasks || []).filter((t) => Boolean(saved[t.id])).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function computeMonthProgress(monthNum) {
    const m = MONTHS.find((x) => x.month === Number(monthNum));
    if (!m) return { done: 0, total: 0, pct: 0, capstoneDone: 0, capstoneTotal: 0, weeksAvgPct: 0 };
    const st = getCore()?.getState?.();
    const savedM = st?.monthProgress?.[`m${m.month}`] || {};
    const capstoneTotal = (m.capstoneTasks || []).length;
    const capstoneDone = (m.capstoneTasks || []).filter((t) => Boolean(savedM[t.id])).length;

    let weekDone = 0;
    let weekTotal = 0;
    let sumWeekPct = 0;
    m.weeks.forEach((wNum) => {
      const wp = computeWeekProgress(wNum);
      weekDone += wp.done;
      weekTotal += wp.total;
      sumWeekPct += wp.pct;
    });
    const total = capstoneTotal + weekTotal;
    const done = capstoneDone + weekDone;
    return {
      done,
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      capstoneDone,
      capstoneTotal,
      weeksAvgPct: m.weeks.length ? Math.round(sumWeekPct / m.weeks.length) : 0
    };
  }

  function computeOverallProgress() {
    let done = 0;
    let total = 0;
    let completedWeeks = 0;
    MONTHS.forEach((m) => {
      const mp = computeMonthProgress(m.month);
      done += mp.done;
      total += mp.total;
    });
    WEEKS.forEach((w) => {
      if (computeWeekProgress(w.week).pct === 100) completedWeeks++;
    });
    return {
      done,
      total,
      completedWeeks,
      pct: total ? Math.round((done / total) * 100) : 0
    };
  }

  /* ------------------------------------------------------------------------
     5. REUSABLE WRITTEN LESSON HTML BUILDER & MARKDOWN EXPORTER
     ------------------------------------------------------------------------ */
  function esc(s) {
    return window.OpsAcadCore?.escapeHtml ? window.OpsAcadCore.escapeHtml(s) : String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderWeekLessonHtml(weekNum) {
    const w = WEEKS.find((x) => x.week === Number(weekNum)) || WEEKS[0];
    const m = MONTHS.find((x) => x.month === w.month) || MONTHS[0];
    const wp = computeWeekProgress(w.week);
    const core = getCore();
    const st = core?.getState?.();
    const saved = st?.weekProgress?.[`w${w.week}`] || {};
    const win = core?.getWeekWindow ? core.getWeekWindow(w.week) : { label: `Week ${w.week}` };

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px;padding:14px 16px;border-radius:14px;background:var(--bg-elevated);border:1px solid var(--border-subtle);border-left:4px solid ${m.accent};">
          <div style="flex:1;min-width:220px;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
              <span class="acd-badge acd-b-info">MONTH ${w.month} • WEEK ${w.week}</span>
              <span class="acd-badge acd-b-ai">${esc(w.examWeight)}</span>
              <span class="acd-badge acd-b-muted">📅 ${esc(win.label)}</span>
              <span class="acd-badge acd-b-muted">⏱️ ${esc(w.estHours)}</span>
            </div>
            <h3 style="margin:0 0 4px;font-size:16.5px;">${esc(w.title)}</h3>
            <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.55;">${esc(w.summary)}</div>
          </div>
          <div style="text-align:right;">
            <span class="acd-badge ${wp.pct === 100 ? 'acd-b-ok' : 'acd-b-warn'}">${wp.done}/${wp.total} Tasks (${wp.pct}%)</span>
          </div>
        </div>

        <!-- Core Exam Definitions (Highlight-to-Explain Ready) -->
        <div style="display:flex;flex-direction:column;gap:8px;">
          <strong style="font-size:13px;">📘 Core ITIL v4 Definitions &amp; Exam Triggers</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:9px;">
            ${w.keyConcepts.map((kc) => `
              <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:4px;">
                <strong style="font-size:13px;color:var(--accent-primary);">${esc(kc.term)}</strong>
                <div style="font-size:12px;line-height:1.5;color:var(--text-primary);">${esc(kc.def)}</div>
                <div style="font-size:11px;color:var(--status-ok);margin-top:2px;">💡 Exam Tip: ${esc(kc.examTip)}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Written Study Guide -->
        <div style="padding:14px 16px;border-radius:12px;background:var(--bg-input);border:1px solid var(--border-subtle);font-size:12.5px;line-height:1.65;white-space:pre-wrap;">${esc(w.writtenGuide)}</div>

        <!-- Exam Traps & Rapid Cheat-Sheet -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;">
          <div style="padding:13px 15px;border-radius:12px;background:rgba(244,63,94,0.08);border:1px solid rgba(244,63,94,0.32);">
            <strong style="font-size:12.5px;color:var(--status-crit);display:block;margin-bottom:6px;">⚠️ Common AXELOS Exam Traps</strong>
            <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.58;color:var(--text-primary);">
              ${w.examTraps.map((t) => `<li style="margin-bottom:4px;">${esc(t)}</li>`).join('')}
            </ul>
          </div>
          <div style="padding:13px 15px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.32);">
            <strong style="font-size:12.5px;color:var(--status-ok);display:block;margin-bottom:6px;">⚡ Week ${w.week} Cram Cheat-Sheet</strong>
            <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.58;color:var(--text-primary);">
              ${w.cheatSheet.map((c) => `<li style="margin-bottom:4px;">${esc(c)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <!-- Hands-On OpsCommand 360 Lab Instructions -->
        <div style="padding:14px 16px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--accent-primary);display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-size:13px;">🧪 Hands-On Lab: ${esc(w.opsLab.title)}</strong>
            ${w.opsLab.moduleId ? `<button type="button" class="acd-btn primary sm" data-acad-jump="${esc(w.opsLab.moduleId)}">${esc(w.opsLab.moduleLabel)} ↗</button>` : ''}
          </div>
          <ol style="margin:0;padding-left:20px;font-size:12.5px;line-height:1.6;color:var(--text-secondary);">
            ${w.opsLab.instructions.map((stLine) => `<li>${esc(stLine)}</li>`).join('')}
          </ol>
        </div>

        <!-- Checkable Weekly Action Items -->
        <div style="display:flex;flex-direction:column;gap:7px;">
          <strong style="font-size:13px;">✅ Week ${w.week} Completion Checklist</strong>
          ${w.tasks.map((t) => {
            const chk = Boolean(saved[t.id]);
            return `
              <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);cursor:pointer;font-size:12.5px;">
                <span style="display:flex;align-items:center;gap:9px;">
                  <input type="checkbox" data-week-task="${w.week}" data-task-id="${esc(t.id)}" ${chk ? 'checked' : ''} />
                  <span style="${chk ? 'text-decoration:line-through;opacity:0.7;' : ''}">${esc(t.label)}</span>
                </span>
                <span class="acd-badge acd-b-muted">${esc(t.kind.toUpperCase())}</span>
              </label>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  function exportRoadmapMarkdown() {
    const core = getCore();
    const st = core?.getState?.();
    const start = st?.startDate || '2026-12-14';
    const overall = computeOverallProgress();
    const lines = [
      `# OpsCommand 360 — 3-Month × 12-Week ITIL v4 Certification & SRE Study Roadmap`,
      `**Start Date:** ${start} | **Overall Progress:** ${overall.pct}% (${overall.done}/${overall.total} tasks • ${overall.completedWeeks}/12 weeks complete)`,
      `**Generated:** ${new Date().toLocaleDateString()}`,
      ''
    ];

    MONTHS.forEach((m) => {
      const mw = core?.getMonthWindow ? core.getMonthWindow(m.month, start) : { label: `Month ${m.month}` };
      const mp = computeMonthProgress(m.month);
      const savedM = st?.monthProgress?.[`m${m.month}`] || {};
      lines.push(
        `---`,
        `## Month ${m.month}: ${m.title} (${mw.label}) — ${mp.pct}% Complete`,
        `_${m.overview}_`,
        '',
        `### Month ${m.month} Capstone Gate`,
        ...m.capstoneTasks.map((ct) => `- [${savedM[ct.id] ? 'x' : ' '}] ${ct.label}`),
        ''
      );

      m.weeks.forEach((wNum) => {
        const w = WEEKS.find((x) => x.week === wNum);
        if (!w) return;
        const ww = core?.getWeekWindow ? core.getWeekWindow(w.week, start) : { label: `Week ${w.week}` };
        const savedW = st?.weekProgress?.[`w${w.week}`] || {};
        lines.push(
          `### ${w.title} (${ww.label})`,
          `- **Exam Weight:** ${w.examWeight} | **Est. Time:** ${w.estHours}`,
          `- **Summary:** ${w.summary}`,
          `- **Cheat-Sheet:** ${w.cheatSheet.join(' | ')}`,
          `- **Hands-On Lab:** ${w.opsLab.title}`,
          ...w.tasks.map((t) => `  - [${savedW[t.id] ? 'x' : ' '}] ${t.label}`),
          ''
        );
      });
    });

    return lines.join('\n');
  }

  /* ------------------------------------------------------------------------
     6. EXPOSE GLOBAL API: window.OpsAcadSyllabus
     ------------------------------------------------------------------------ */
  const OpsAcadSyllabus = {
    MONTHS,
    WEEKS,
    GLOSSARY_INDEX,
    getMonths: () => MONTHS.slice(),
    getMonth: (m) => MONTHS.find((x) => x.month === Number(m)) || null,
    getWeeks: () => WEEKS.slice(),
    getWeek: (w) => WEEKS.find((x) => x.week === Number(w)) || null,
    getWeeksForMonth: (m) => WEEKS.filter((x) => x.month === Number(m)),
    computeWeekProgress,
    computeMonthProgress,
    computeOverallProgress,
    lookupGlossary,
    renderWeekLessonHtml,
    exportRoadmapMarkdown
  };

  window.OpsAcadSyllabus = OpsAcadSyllabus;
})();