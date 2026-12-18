/* ==========================================================================
   PART 45.03: OpsCommand 360 — Curated Free Public Video Library (Weeks 1–6)
   File: js/academy/acad-videos-itil.js
   Exposes: window.OpsAcadVideosITIL
   ========================================================================== */
(function () {
  'use strict';

  const VIDEOS_W1_W6 = [
    /* ==================== MONTH 1 • WEEK 1: KEY CONCEPTS & VALUE ==================== */
    {
      id: 'vid-w1-axelos-bigpic',
      ytId: '1ZqhiwEAtTA',
      title: 'The ITIL 4 Big Picture: Connecting Key Concepts',
      channel: 'AXELOS Global Best Practice',
      month: 1,
      week: 1,
      level: 'Beginner',
      durationSec: 420,
      category: 'ITIL v4 Core',
      aiScore: 98,
      freeSource: true,
      tags: ['itil4', 'key-concepts', 'value', 'svs', 'axelos'],
      linkedModules: ['itil-ticket-queue', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Why ITIL 4 Evolved' },
        { timeSec: 110, label: 'Value Co-Creation Architecture' },
        { timeSec: 250, label: 'Connecting Principles, Dimensions & SVS' }
      ],
      takeaways: [
        'ITIL 4 shifts focus from siloed IT process execution to end-to-end Value Co-Creation with consumers.',
        'Every practice, tool, and metric must trace back to tangible customer outcomes rather than internal outputs.',
        'The Service Value System connects Agile, DevOps, and Lean seamlessly with ITSM governance.'
      ]
    },
    {
      id: 'vid-w1-mplaza-value',
      ytId: 'jFqxM6sV7OM',
      title: 'ITIL 4: What Is Value & Value Co-Creation? (eLearning 4/25)',
      channel: 'Mplaza (Ivor Macfarlane)',
      month: 1,
      week: 1,
      level: 'Beginner',
      durationSec: 480,
      category: 'ITIL v4 Core',
      aiScore: 96,
      freeSource: true,
      tags: ['value', 'co-creation', 'outcomes', 'stakeholders', 'itil4'],
      linkedModules: ['itil-csat-pulse', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Defining Perceived Value' },
        { timeSec: 145, label: 'Provider vs. Consumer Co-Creation' },
        { timeSec: 310, label: 'Stakeholders: Sponsor, Customer & User' }
      ],
      takeaways: [
        'Value is subjective—perceived benefits, usefulness, and importance vary by stakeholder role.',
        'Distinguish Sponsor (approves budget), Customer (defines requirements/outcomes), and User (uses the service).',
        'A provider can only facilitate value; the consumer must actively engage to realize it.'
      ]
    },
    {
      id: 'vid-w1-zindiak-uw',
      ytId: 'ux57UMXcbgM',
      title: 'ITIL 4 Key Concepts: Utility and Warranty Explained',
      channel: 'Zindiak Limited',
      month: 1,
      week: 1,
      level: 'Beginner',
      durationSec: 540,
      category: 'ITIL v4 Core',
      aiScore: 97,
      freeSource: true,
      tags: ['utility', 'warranty', 'fit-for-purpose', 'fit-for-use', 'exam'],
      linkedModules: ['itil-ticket-queue', 'itil-slo-tracker'],
      chapters: [
        { timeSec: 0,   label: 'Utility: Fit for Purpose (WHAT)' },
        { timeSec: 185, label: 'Warranty: Fit for Use (HOW)' },
        { timeSec: 360, label: 'Exam Comparison & Combined Outcomes' }
      ],
      takeaways: [
        'Utility = functionality offered to meet a need (supports performance or removes constraints).',
        'Warranty = assurance of Availability, Capacity, Security, and Continuity.',
        'Exam rule: BOTH Utility and Warranty are mandatory for a service to facilitate desired outcomes.'
      ]
    },
    {
      id: 'vid-w1-tia-cram',
      ytId: 'uI0n0kmoYy0',
      title: 'ITIL 4 Foundation Full Cram Course (Complete Syllabus Overview)',
      channel: 'Technical Institute of America',
      month: 1,
      week: 1,
      level: 'Intermediate',
      durationSec: 4200,
      category: 'Certification Cram',
      aiScore: 99,
      freeSource: true,
      tags: ['full-course', 'cram', 'itil4-foundation', 'exam-prep'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,    label: 'Exam Format & Key Concepts' },
        { timeSec: 900,  label: '4 Dimensions & 7 Guiding Principles' },
        { timeSec: 2100, label: 'SVS, Value Chain & Continual Improvement' },
        { timeSec: 3100, label: 'Core ITIL 4 Management Practices' }
      ],
      takeaways: [
        'Bookmark and Keep this full cram walkthrough to revisit specific chapters across Months 1, 2, and 3.',
        'Focus heavily on the 7 practices tested in full depth (Incident, Problem, Change, Service Desk, SLM, Request, CI).',
        'PeopleCert ITIL 4 Foundation requires 26/40 (65%) in 60 minutes—target ≥ 85% in OpsCommand mocks.'
      ]
    },
    {
      id: 'vid-w1-sysaid-itsm',
      ytId: 'Zt6GNAIoUsY',
      title: 'ITSM — What Is It? Introduction to IT Service Management',
      channel: 'SysAid',
      month: 1,
      week: 1,
      level: 'Beginner',
      durationSec: 330,
      category: 'ITSM Foundations',
      aiScore: 89,
      freeSource: true,
      tags: ['itsm', 'service-management', 'beginners', 'support'],
      linkedModules: ['itil-ticket-queue', 'itil-service-catalog'],
      chapters: [
        { timeSec: 0,   label: 'What Is ITSM in Practice?' },
        { timeSec: 120, label: 'How ITIL Guides Daily Operations' },
        { timeSec: 240, label: 'Aligning Support with Business Goals' }
      ],
      takeaways: [
        'ITSM is the discipline of designing, delivering, managing, and improving how IT serves business outcomes.',
        'ITIL provides the structured best-practice vocabulary connecting ticketing, change, and knowledge management.'
      ]
    },

    /* ==================== MONTH 1 • WEEK 2: 4 DIMENSIONS & PESTLE ==================== */
    {
      id: 'vid-w2-itil-4dim',
      ytId: 'JJg4ef48UPw',
      title: 'The Four Dimensions of ITIL Service Management: A Holistic Approach',
      channel: 'ITIL Official',
      month: 1,
      week: 2,
      level: 'Beginner',
      durationSec: 460,
      category: '4 Dimensions',
      aiScore: 95,
      freeSource: true,
      tags: ['4-dimensions', 'pestle', 'holistic', 'itil4'],
      linkedModules: ['itil-cmdb-topology', 'itil-itam-finops'],
      chapters: [
        { timeSec: 0,   label: 'Why 4 Dimensions Matter Together' },
        { timeSec: 120, label: 'Organizations & People + Info & Tech' },
        { timeSec: 270, label: 'Partners & Suppliers + Value Streams' }
      ],
      takeaways: [
        'Neglecting any single dimension leads to suboptimal services, broken rollouts, or hidden compliance risk.',
        'External PESTLE factors (Political, Economic, Social, Tech, Legal, Environmental) constrain all 4 dimensions.'
      ]
    },
    {
      id: 'vid-w2-simpli-4dim',
      ytId: 'YqT7AXaYlyA',
      title: '4 Dimensions of Service Management | ITIL 4 Foundation Training',
      channel: 'Simplilearn',
      month: 1,
      week: 2,
      level: 'Beginner',
      durationSec: 1860,
      category: '4 Dimensions',
      aiScore: 94,
      freeSource: true,
      tags: ['4-dimensions', 'simplilearn', 'value-streams', 'siam'],
      linkedModules: ['itil-itam-finops', 'lead-coaching-1on1'],
      chapters: [
        { timeSec: 36,   label: 'ITIL Foundation Context' },
        { timeSec: 383,  label: 'Deep Dive: All 4 Dimensions' },
        { timeSec: 1120, label: 'Partners, Suppliers & External Factors' },
        { timeSec: 1785, label: 'Knowledge Check Quiz' }
      ],
      takeaways: [
        'Organizations & People includes culture, psychological safety, roles, and cross-training—not just hierarchy.',
        'Information & Technology governs BOTH data security/knowledge assets AND platforms like Salesforce/Datadog.',
        'Value Streams map end-to-end customer journeys across multiple teams and processes.'
      ]
    },
    {
      id: 'vid-w2-zindiak-4dim',
      ytId: 'st88whH-5zg',
      title: 'ITIL 4: Introduction to the Four Dimensions (08/41)',
      channel: 'Zindiak Limited',
      month: 1,
      week: 2,
      level: 'Beginner',
      durationSec: 490,
      category: '4 Dimensions',
      aiScore: 92,
      freeSource: true,
      tags: ['4-dimensions', 'exam-definitions', 'pestle'],
      linkedModules: ['itil-cmdb-topology'],
      chapters: [
        { timeSec: 0,   label: 'Overview of the 4 Perspectives' },
        { timeSec: 190, label: 'Sourcing & SIAM Relationships' },
        { timeSec: 340, label: 'PESTLE Constraints on Service Delivery' }
      ],
      takeaways: [
        'SIAM (Service Integration and Management) coordinates multiple external suppliers under Partners & Suppliers.',
        'Always verify Legal (HIPAA/SOC2/GDPR) and Economic PESTLE factors before approving vendor changes.'
      ]
    },
    {
      id: 'vid-w2-simpli-full',
      ytId: '-TyQ68Qdy-g',
      title: 'ITIL 4 Foundation Course | Complete Beginner Tutorial',
      channel: 'Simplilearn',
      month: 1,
      week: 2,
      level: 'Beginner',
      durationSec: 3600,
      category: 'ITIL v4 Core',
      aiScore: 91,
      freeSource: true,
      tags: ['itil4-foundation', 'tutorial', 'full-course'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,    label: 'ITSM & ITIL 4 Architecture' },
        { timeSec: 1200, label: '4 Dimensions & Organizational Design' },
        { timeSec: 2400, label: 'Practices & Exam Strategy' }
      ],
      takeaways: [
        'Connects organizational roles, technology stacks, and vendor agreements into one cohesive service model.',
        'Use the Speed Control (`1.25x` / `1.5x`) to review sections quickly during Week 2 study blocks.'
      ]
    },

    /* ==================== MONTH 1 • WEEK 3: 7 GUIDING PRINCIPLES ==================== */
    {
      id: 'vid-w3-gk-gp30',
      ytId: 'pHajYtu6N3c',
      title: 'ITIL 4 Guiding Principles in 30 Minutes',
      channel: 'Global Knowledge',
      month: 1,
      week: 3,
      level: 'Intermediate',
      durationSec: 1800,
      category: 'Guiding Principles',
      aiScore: 98,
      freeSource: true,
      tags: ['guiding-principles', 'optimize-automate', 'focus-on-value', 'exam'],
      linkedModules: ['itil-postmortem-studio', 'lead-backlog-groomer'],
      chapters: [
        { timeSec: 0,    label: 'Role of Guiding Principles in the SVS' },
        { timeSec: 360,  label: 'Focus on Value & Start Where You Are' },
        { timeSec: 840,  label: 'Progress Iteratively & Collaborate' },
        { timeSec: 1320, label: 'Think Holistically, Keep Simple, Optimize & Automate' }
      ],
      takeaways: [
        'Guiding Principles are universal and enduring recommendations applicable to any team or tech stack.',
        'Start Where You Are mandates direct observation of real work rather than trusting stale dashboards alone.',
        'Optimize and Automate: simplify and fix the workflow BEFORE applying automation.'
      ]
    },
    {
      id: 'vid-w3-tka-7gp',
      ytId: '8mgHDVgp4G8',
      title: '7 Guiding Principles & Benefits of ITIL 4 Explained',
      channel: 'The Knowledge Academy',
      month: 1,
      week: 3,
      level: 'Beginner',
      durationSec: 2928,
      category: 'Guiding Principles',
      aiScore: 94,
      freeSource: true,
      tags: ['7-principles', 'itil4', 'collaboration', 'simplicity'],
      linkedModules: ['kb-itil-drills', 'lead-handover-brief'],
      chapters: [
        { timeSec: 0,    label: 'Overview of All 7 Principles' },
        { timeSec: 900,  label: 'Feedback Loops & Visibility' },
        { timeSec: 1950, label: 'Avoiding Over-Engineering & Exam Tips' }
      ],
      takeaways: [
        'Collaborate and Promote Visibility eliminates hidden ticket queues and blame-driven escalations.',
        'Keep It Simple and Practical cuts useless approval steps and vanity metrics that create zero value.'
      ]
    },
    {
      id: 'vid-w3-itil-gp',
      ytId: 'ug9kcD-LCQU',
      title: 'Understanding ITIL Guiding Principles: Framework for Success',
      channel: 'ITIL Official',
      month: 1,
      week: 3,
      level: 'Beginner',
      durationSec: 450,
      category: 'Guiding Principles',
      aiScore: 93,
      freeSource: true,
      tags: ['guiding-principles', 'culture', 'service-excellence'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Enduring Nature of Principles' },
        { timeSec: 165, label: 'How Principles Interact Together' },
        { timeSec: 320, label: 'Applying Principles to Daily Decisions' }
      ],
      takeaways: [
        'Never apply a single Guiding Principle blindly—balance Keep It Simple with Think Holistically.',
        'Accounts for ~6 questions (15%) on the AXELOS ITIL 4 Foundation certification exam.'
      ]
    },
    {
      id: 'vid-w3-pos-7gp',
      ytId: 'frIYRlaKjAY',
      title: 'The 7 Guiding Principles of ITIL 4 (Concise Revision)',
      channel: 'PositiveLifeGoals',
      month: 1,
      week: 3,
      level: 'Beginner',
      durationSec: 610,
      category: 'Guiding Principles',
      aiScore: 88,
      freeSource: true,
      tags: ['revision', '7-principles', 'flash-review'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Principles 1–3 Quick Recap' },
        { timeSec: 290, label: 'Principles 4–7 Quick Recap' }
      ],
      takeaways: [
        'Fast 10-minute refresher ideal for reviewing right before a Week 3 or Week 12 mock exam.'
      ]
    },
    {
      id: 'vid-w3-tech-gp',
      ytId: 'RMlQJmcHE-I',
      title: 'Tutorial 26: ITIL 4 Seven Guiding Principles Walkthrough',
      channel: 'Technophilia',
      month: 1,
      week: 3,
      level: 'Beginner',
      durationSec: 540,
      category: 'Guiding Principles',
      aiScore: 87,
      freeSource: true,
      tags: ['guiding-principles', 'scenarios', 'itil4'],
      linkedModules: ['lead-backlog-groomer'],
      chapters: [
        { timeSec: 0,   label: 'Mnemonic & Structure' },
        { timeSec: 260, label: 'Practical IT Support Scenarios' }
      ],
      takeaways: [
        'Maps each Guiding Principle to concrete workflow optimization examples in IT Support.'
      ]
    },

    /* ==================== MONTH 1 • WEEK 4: SVS & VALUE CHAIN ==================== */
    {
      id: 'vid-w4-mplaza-svs',
      ytId: 'sYdSCGTOAKI',
      title: 'ITIL 4: Introduction to the Service Value System (eLearning 2/25)',
      channel: 'Mplaza (Ivor Macfarlane)',
      month: 1,
      week: 4,
      level: 'Beginner',
      durationSec: 510,
      category: 'SVS & Value Chain',
      aiScore: 98,
      freeSource: true,
      tags: ['svs', 'opportunity', 'demand', 'governance', 'axelos'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Inputs (Opportunity & Demand) → Output (Value)' },
        { timeSec: 170, label: 'The 5 Components Inside the SVS' },
        { timeSec: 345, label: 'Preventing Organizational Silos' }
      ],
      takeaways: [
        'Opportunity and Demand are INPUTS to the SVS; Value is the OUTPUT—do not confuse them with the 5 internal components.',
        'The 5 SVS Components: Guiding Principles, Governance, Service Value Chain, Practices, Continual Improvement.'
      ]
    },
    {
      id: 'vid-w4-itil-svc',
      ytId: 'qF2Ccw5tiZg',
      title: 'Exploring the ITIL Service Value Chain: From Opportunity to Value',
      channel: 'ITIL Official',
      month: 1,
      week: 4,
      level: 'Intermediate',
      durationSec: 495,
      category: 'SVS & Value Chain',
      aiScore: 96,
      freeSource: true,
      tags: ['svc', 'value-chain', 'plan', 'engage', 'deliver-support'],
      linkedModules: ['itil-ticket-queue', 'itil-change-cab'],
      chapters: [
        { timeSec: 0,   label: 'Heart of the SVS: The 6 SVC Activities' },
        { timeSec: 160, label: 'Plan, Improve & Engage' },
        { timeSec: 320, label: 'Design & Transition, Obtain/Build, Deliver & Support' }
      ],
      takeaways: [
        'The Service Value Chain is NOT a linear waterfall—value streams move flexibly across all 6 activities.',
        'Engage handles stakeholder transparency & relationships; Deliver & Support fulfills agreed services & SLAs.'
      ]
    },
    {
      id: 'vid-w4-simpli-svs',
      ytId: '68Gy7BZAobI',
      title: 'ITIL Service Value System Explained | ITIL 4 Foundation',
      channel: 'Simplilearn',
      month: 1,
      week: 4,
      level: 'Beginner',
      durationSec: 1520,
      category: 'SVS & Value Chain',
      aiScore: 93,
      freeSource: true,
      tags: ['svs', 'governance', 'edm', 'practices'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'SVS End-to-End Blueprint' },
        { timeSec: 480, label: 'Governance: Evaluate, Direct, Monitor (EDM)' },
        { timeSec: 980, label: 'How the 34 Practices Support Value Streams' }
      ],
      takeaways: [
        'Governance controls the organization through three verbs: Evaluate, Direct, and Monitor (EDM).',
        'ITIL 4 organizes 34 Practices into 14 General, 17 Service, and 3 Technical Management practices.'
      ]
    },
    {
      id: 'vid-w4-tech-svc',
      ytId: 'SpWLj2UWVPQ',
      title: 'Tutorial 29: ITIL 4 Service Value Chain Activities Breakdown',
      channel: 'Technophilia',
      month: 1,
      week: 4,
      level: 'Beginner',
      durationSec: 600,
      category: 'SVS & Value Chain',
      aiScore: 89,
      freeSource: true,
      tags: ['svc', 'value-streams', 'obtain-build', 'design-transition'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'All 6 Value Chain Activities' },
        { timeSec: 280, label: 'Obtain/Build vs. Design & Transition' }
      ],
      takeaways: [
        'Obtain/Build ensures service components are available when/where needed; Design & Transition ensures quality, cost, and time-to-market.'
      ]
    },
    {
      id: 'vid-w4-simpli-m1rev',
      ytId: 'Kc7I8MnlkTc',
      title: 'ITIL 4 Foundation Architecture & Month 1 Full Review',
      channel: 'Simplilearn',
      month: 1,
      week: 4,
      level: 'Intermediate',
      durationSec: 3213,
      category: 'Certification Cram',
      aiScore: 92,
      freeSource: true,
      tags: ['month1-review', 'itil4', 'svs', '4-dimensions', 'guiding-principles'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,    label: 'Key Concepts & 4 Dimensions Recap' },
        { timeSec: 1080, label: 'Guiding Principles & SVS Integration' },
        { timeSec: 2200, label: 'Month 1 Exam Checkpoint Tips' }
      ],
      takeaways: [
        'Ideal Month 1 Capstone review before taking the Week 4 Checkpoint Quiz in Part 44.'
      ]
    },

    /* ==================== MONTH 2 • WEEK 5: SERVICE DESK & INCIDENTS ==================== */
    {
      id: 'vid-w5-piyush-sre-inc',
      ytId: 'NUmOZ3nnS7I',
      title: 'Incident Management in SRE Explained (Google SRE Book)',
      channel: 'Tech Tutorials with Piyush',
      month: 2,
      week: 5,
      level: 'Intermediate',
      durationSec: 1260,
      category: 'Incident & SRE ICS',
      aiScore: 99,
      freeSource: true,
      tags: ['sre', 'incident-commander', 'ics', 'p0', 'mitigation', 'google-sre'],
      linkedModules: ['itil-postmortem-studio', 'kb-incident-sim'],
      chapters: [
        { timeSec: 0,   label: 'First 10 Minutes Decide Outage Duration' },
        { timeSec: 280, label: 'ICS Roles: IC, Ops Lead & Comms Lead' },
        { timeSec: 650, label: 'Stop the Bleeding Before Deep Root Cause' },
        { timeSec: 980, label: 'Mitigation Verification & Blameless PIR' }
      ],
      takeaways: [
        'Incident response is a role-clarity problem before it is a technical problem: separate IC, Tech/Ops Lead, and Comms Lead.',
        'Always mitigate/stop the bleeding first (rollback, kill-switch, traffic shift) before chasing deep root cause.',
        'Pairs directly with Part 28 MIM War Room and Part 43 Outage Simulator SIM-01.'
      ]
    },
    {
      id: 'vid-w5-tka-inc',
      ytId: '5dN8bQi-XpM',
      title: 'ITIL Incident Management Overview | ITIL 4 Foundation',
      channel: 'The Knowledge Academy',
      month: 2,
      week: 5,
      level: 'Beginner',
      durationSec: 640,
      category: 'Incident & SRE ICS',
      aiScore: 95,
      freeSource: true,
      tags: ['incident-management', 'priority', 'impact', 'urgency', 'itil4'],
      linkedModules: ['itil-ticket-queue', 'itil-sla-engine'],
      chapters: [
        { timeSec: 0,   label: 'Definition & Purpose of Incident Management' },
        { timeSec: 190, label: 'Impact × Urgency Prioritization' },
        { timeSec: 410, label: 'Swarming, Escalation & Restoration' }
      ],
      takeaways: [
        'Incident = unplanned interruption or reduction in quality of a service.',
        'Priority is driven by Business Impact × Urgency so highest-impact outages restore first.',
        'Swarming brings L1/L2/L3 together early to eliminate slow ticket bouncing.'
      ]
    },
    {
      id: 'vid-w5-passion-sd',
      ytId: 'tcIPvyCdoKo',
      title: 'ITIL 4 Foundation: Service Desk Management (Episode 28)',
      channel: 'PassionIT Group',
      month: 2,
      week: 5,
      level: 'Beginner',
      durationSec: 720,
      category: 'Service Desk',
      aiScore: 94,
      freeSource: true,
      tags: ['service-desk', 'spoc', 'empathy', 'support-ops'],
      linkedModules: ['itil-ticket-queue', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Single Point of Contact (SPOC) Purpose' },
        { timeSec: 230, label: 'Empathy, Emotional Intelligence & Triage' },
        { timeSec: 490, label: 'Omnichannel Support & Self-Service Deflection' }
      ],
      takeaways: [
        'The Service Desk captures demand for both incident resolution and service requests with empathy and clarity.',
        'Modern Service Desks blend diagnostic skills, emotional intelligence, and intelligent KEDB/RAG self-service.'
      ]
    },
    {
      id: 'vid-w5-schuessler-sd',
      ytId: 'fXrYoh2eKU8',
      title: 'ITIL 4 Service Desk & Incident Management Deep Dive',
      channel: 'Dr. Joseph Schuessler',
      month: 2,
      week: 5,
      level: 'Intermediate',
      durationSec: 1620,
      category: 'Service Desk',
      aiScore: 91,
      freeSource: true,
      tags: ['service-desk', 'incident', 'escalation', 'major-incident'],
      linkedModules: ['itil-ticket-queue', 'lead-load-balancer'],
      chapters: [
        { timeSec: 0,    label: 'Service Desk Operating Models' },
        { timeSec: 540,  label: 'Functional vs. Hierarchical Escalation' },
        { timeSec: 1120, label: 'Major Incident Workflows' }
      ],
      takeaways: [
        'Functional escalation routes to deeper technical expertise (L2 → L3); Hierarchical escalation notifies leadership/execs.',
        'Every incident must be logged and tracked against agreed SLA targets.'
      ]
    },
    {
      id: 'vid-w5-codelucky-sre',
      ytId: 'vNm4XnfVu0Y',
      title: 'SRE Incident Management: Google Reliability Approach',
      channel: 'CodeLucky',
      month: 2,
      week: 5,
      level: 'Beginner',
      durationSec: 380,
      category: 'Incident & SRE ICS',
      aiScore: 93,
      freeSource: true,
      tags: ['sre', 'lifecycle', 'mttr', 'triage', 'mitigation'],
      linkedModules: ['kb-incident-sim', 'itil-datadog-hub'],
      chapters: [
        { timeSec: 0,   label: 'SRE Reliability Foundations' },
        { timeSec: 93,  label: 'Incident Lifecycle Phases' },
        { timeSec: 154, label: 'Triage, Severity & Rapid Mitigation' },
        { timeSec: 271, label: 'Key SRE Metrics (MTTD / MTTR)' }
      ],
      takeaways: [
        'Breaks down the exact 5-phase lifecycle: Detect → Triage → Mitigate → Resolve → Postmortem.',
        'Cutting MTTD via Datadog alerts and MTTR via pre-tested rollbacks directly protects SLO error budgets.'
      ]
    },

    /* ==================== MONTH 2 • WEEK 6: PROBLEM MGMT, 5-WHYS & KEDB ==================== */
    {
      id: 'vid-w6-aci-incvsprob',
      ytId: 'BYvHOqZjne0',
      title: 'IT Incident Management vs. Problem Management — ITIL 4',
      channel: 'ACI Learning',
      month: 2,
      week: 6,
      level: 'Beginner',
      durationSec: 590,
      category: 'Problem & RCA',
      aiScore: 98,
      freeSource: true,
      tags: ['incident-vs-problem', 'known-error', 'kedb', 'exam-trap'],
      linkedModules: ['itil-problem-rca', 'itil-kedb-vault'],
      chapters: [
        { timeSec: 0,   label: 'The #1 ITIL Exam Distinction' },
        { timeSec: 185, label: 'Incident Restores Fast vs. Problem Eliminates Cause' },
        { timeSec: 390, label: 'Workarounds, Known Errors & KEDB' }
      ],
      takeaways: [
        'Incident Management = restore service fast; Problem Management = find and eliminate the underlying cause of 1+ incidents.',
        'A Known Error is a problem that has been analyzed (RCA done) with a workaround/fix path, but is NOT yet permanently resolved.'
      ]
    },
    {
      id: 'vid-w6-simpli-prob',
      ytId: 'EjyE08zCE-Q',
      title: 'Problem Management Process in ITIL 4 Foundation',
      channel: 'Simplilearn',
      month: 2,
      week: 6,
      level: 'Beginner',
      durationSec: 840,
      category: 'Problem & RCA',
      aiScore: 95,
      freeSource: true,
      tags: ['problem-management', 'problem-control', 'error-control', 'kedb'],
      linkedModules: ['itil-problem-rca', 'itil-kedb-vault'],
      chapters: [
        { timeSec: 0,   label: 'Why Recurring Incidents Happen' },
        { timeSec: 240, label: '3 Phases: Identification, Problem Control, Error Control' },
        { timeSec: 560, label: 'Proactive vs. Reactive Problem Management' }
      ],
      takeaways: [
        'Memorize the 3 ITIL 4 Problem Management phases: Problem Identification → Problem Control → Error Control.',
        'Workarounds can be documented at any stage; permanent changes are submitted via Change Enablement.'
      ]
    },
    {
      id: 'vid-w6-passion-prob',
      ytId: 'yKTSbzDpOmA',
      title: 'ITIL 4 Foundation: Problem Management, Known Errors & KEDB (Ep 26)',
      channel: 'PassionIT Group',
      month: 2,
      week: 6,
      level: 'Intermediate',
      durationSec: 780,
      category: 'Problem & RCA',
      aiScore: 96,
      freeSource: true,
      tags: ['kedb', 'workaround', 'problem-management', 'change-enablement'],
      linkedModules: ['itil-kedb-vault', 'kb-sop-studio'],
      chapters: [
        { timeSec: 0,   label: 'Logging & Prioritizing Problems' },
        { timeSec: 250, label: 'Building & Maintaining the KEDB' },
        { timeSec: 510, label: 'Reassessing Workarounds & Links to Change' }
      ],
      takeaways: [
        'Workarounds must be reassessed regularly to confirm they remain effective and safe.',
        'Every verified KEDB record in Part 25 should be harvested into a Dual-Track KB in Part 41.'
      ]
    },
    {
      id: 'vid-w6-tka-incvsprob',
      ytId: '5q7yN9W3Dtg',
      title: 'Incident Management vs. Problem Management in ITIL 4 Explained',
      channel: 'The Knowledge Academy',
      month: 2,
      week: 6,
      level: 'Beginner',
      durationSec: 520,
      category: 'Problem & RCA',
      aiScore: 91,
      freeSource: true,
      tags: ['incident-vs-problem', 'itil4', 'comparison'],
      linkedModules: ['itil-problem-rca', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Side-by-Side Comparison' },
        { timeSec: 240, label: 'How Both Practices Collaborate' }
      ],
      takeaways: [
        'Reinforces real-world handoffs between P0/P1 Incident teams and Problem RCA owners.'
      ]
    },
    {
      id: 'vid-w6-epm-5whys',
      ytId: 't7FcK8jV2yA',
      title: 'The 5 Whys Explained — Root Cause Analysis Step by Step',
      channel: 'EPM',
      month: 2,
      week: 6,
      level: 'Beginner',
      durationSec: 465,
      category: 'Problem & RCA',
      aiScore: 96,
      freeSource: true,
      tags: ['5-whys', 'rca', 'capa', 'problem-control'],
      linkedModules: ['itil-problem-rca'],
      chapters: [
        { timeSec: 0,   label: 'Symptoms vs. Systemic Root Cause' },
        { timeSec: 140, label: 'Walking Through 5 Iterative Whys' },
        { timeSec: 310, label: 'Deploying Countermeasures & CAPA' }
      ],
      takeaways: [
        'Stop asking "Who made a mistake?" and keep asking "Why did the system allow this failure?" until you hit an actionable process or CI guardrail.',
        'Directly powers your 5-Whys RCA Builder in Part 24 (`itil-problem-rca`).'
      ]
    },
    {
      id: 'vid-w6-conf42-pir',
      ytId: 'qgHWzQ2zcqQ',
      title: 'Postmortem Culture at Google | Blameless SRE Retrospectives',
      channel: 'Conf42 SRE',
      month: 2,
      week: 6,
      level: 'Advanced',
      durationSec: 1740,
      category: 'Problem & RCA',
      aiScore: 97,
      freeSource: true,
      tags: ['blameless-postmortem', 'pir', 'google-sre', 'culture'],
      linkedModules: ['itil-postmortem-studio', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,    label: 'Introduction & Blameless Philosophy' },
        { timeSec: 133,  label: 'Writing Effective Google-Style Postmortems' },
        { timeSec: 960,  label: 'Turning PIR Action Items into Real Reliability' }
      ],
      takeaways: [
        'Blameless postmortems assume engineers acted with the best information available at the time; fix systems, tools, and guardrails instead of punishing people.',
        'A PIR without tracked CAPA owners and due dates is just an expensive diary entry.'
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     EXPOSE GLOBAL API: window.OpsAcadVideosITIL
     ------------------------------------------------------------------------ */
  window.OpsAcadVideosITIL = {
    list: () => VIDEOS_W1_W6.slice(),
    getAll: () => VIDEOS_W1_W6.slice(),
    getByMonth: (m) => VIDEOS_W1_W6.filter((v) => v.month === Number(m)),
    getByWeek: (w) => VIDEOS_W1_W6.filter((v) => v.week === Number(w)),
    getById: (id) => VIDEOS_W1_W6.find((v) => v.id === id) || null,
    count: () => VIDEOS_W1_W6.length
  };
})();