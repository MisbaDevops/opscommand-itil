/* ==========================================================================
   PART 45.04: OpsCommand 360 — Curated Free Public Video Library (Weeks 7–12)
   File: js/academy/acad-videos-sre.js
   Exposes: window.OpsAcadVideosSRE
   ========================================================================== */
(function () {
  'use strict';

  const VIDEOS_W7_W12 = [
    /* ==================== MONTH 2 • WEEK 7: CHANGE ENABLEMENT & GITOPS ==================== */
    {
      id: 'vid-w7-passion-chg',
      ytId: 'XefaHjmAy4s',
      title: 'ITIL 4 Foundation Course — Episode 24: Change Enablement',
      channel: 'PassionIT Group',
      month: 2,
      week: 7,
      level: 'Beginner',
      durationSec: 760,
      category: 'Change & CAB',
      aiScore: 98,
      freeSource: true,
      tags: ['change-enablement', 'cab', 'standard-change', 'normal-change', 'emergency-change'],
      linkedModules: ['itil-change-cab', 'itil-fsc-calendar'],
      chapters: [
        { timeSec: 0,   label: 'Purpose of Change Enablement' },
        { timeSec: 190, label: 'Standard vs. Normal vs. Emergency Changes' },
        { timeSec: 460, label: 'Change Authority & Change Schedule' }
      ],
      takeaways: [
        'Standard Changes are low-risk, well-understood, and pre-authorized—no CAB delay required.',
        'Normal Changes are assessed and authorized proportional to risk; Emergency Changes use fast ECAB approval.',
        'Maintaining a shared Forward Schedule of Change (Part 27) prevents maintenance collisions and blackout conflicts.'
      ]
    },
    {
      id: 'vid-w7-schuessler-chg',
      ytId: 'gZSL3WW-_xg',
      title: 'ITIL 4 Change Enablement & Release Management Deep Dive',
      channel: 'Dr. Joseph Schuessler',
      month: 2,
      week: 7,
      level: 'Intermediate',
      durationSec: 1440,
      category: 'Change & CAB',
      aiScore: 93,
      freeSource: true,
      tags: ['change-enablement', 'release-management', 'risk-assessment', 'cab'],
      linkedModules: ['itil-change-cab', 'itil-impact-sim'],
      chapters: [
        { timeSec: 0,   label: 'Balancing Velocity vs. Production Risk' },
        { timeSec: 480, label: 'Decentralized Change Authorities' },
        { timeSec: 960, label: 'Coordinating Releases with Operations' }
      ],
      takeaways: [
        'ITIL v4 decentralizes Change Authority so automated CI checks authorize low-risk deploys without CAB bottlenecks.',
        'Always verify blast radius in Part 31 before approving high-risk database or gateway Normal Changes.'
      ]
    },
    {
      id: 'vid-w7-passion-dep',
      ytId: 'SfdOvoPbE-w',
      title: 'ITIL 4 Foundation — Episode 22: Deployment & Release Management',
      channel: 'PassionIT Group',
      month: 2,
      week: 7,
      level: 'Beginner',
      durationSec: 680,
      category: 'Change & CAB',
      aiScore: 95,
      freeSource: true,
      tags: ['deployment', 'release-management', 'feature-flags', 'itil4'],
      linkedModules: ['itil-deploy-radar', 'itil-change-cab'],
      chapters: [
        { timeSec: 0,   label: 'Deployment vs. Release Distinction' },
        { timeSec: 230, label: 'Dark Launches & Feature Flags' },
        { timeSec: 450, label: 'Post-Implementation Verification' }
      ],
      takeaways: [
        'Deployment Management moves components into live environments; Release Management makes features available for use.',
        'Feature flags / runtime kill-switches (Part 23) decouple code deployment from customer release exposure.'
      ]
    },
    {
      id: 'vid-w7-valaxy-canary',
      ytId: 'KJeH1R3CcnI',
      title: 'Canary vs. Blue-Green Deployments & Argo Rollouts | GitOps',
      channel: 'Valaxy Technologies',
      month: 2,
      week: 7,
      level: 'Intermediate',
      durationSec: 920,
      category: 'GitOps & Releases',
      aiScore: 94,
      freeSource: true,
      tags: ['canary', 'blue-green', 'argo-rollouts', 'gitops', 'progressive-delivery'],
      linkedModules: ['itil-deploy-radar', 'itil-synthetics'],
      chapters: [
        { timeSec: 0,   label: 'Progressive Delivery & Blast Radius Control' },
        { timeSec: 310, label: 'Canary (10% → 100%) vs. Blue-Green Cutover' },
        { timeSec: 640, label: 'Automated Metric Analysis & Abort Gates' }
      ],
      takeaways: [
        'Canary rollouts expose only a small traffic slice first and auto-abort if Datadog 5xx or p99 thresholds spike.',
        'Aligns directly with ITIL v4 Guiding Principle: Progress Iteratively with Feedback.'
      ]
    },
    {
      id: 'vid-w7-javahome-argocd',
      ytId: 'nH6Os8xqeiI',
      title: 'ArgoCD Rollback Made Easy: Revert Your Kubernetes App in Seconds',
      channel: 'Java Home Cloud',
      month: 2,
      week: 7,
      level: 'Intermediate',
      durationSec: 780,
      category: 'GitOps & Releases',
      aiScore: 92,
      freeSource: true,
      tags: ['argocd', 'rollback', 'kubernetes', 'eks', 'rto'],
      linkedModules: ['itil-deploy-radar', 'kb-sop-studio'],
      chapters: [
        { timeSec: 0,   label: 'GitOps Revision History in ArgoCD' },
        { timeSec: 260, label: 'Executing Clean Version Rollback' },
        { timeSec: 540, label: 'Verifying Healthy Pod Sync State' }
      ],
      takeaways: [
        'Pre-verified GitOps rollbacks cut P0 MTTR from 45+ minutes down to under 3 minutes.',
        'Reinforces KB-101 Step 4 (`argocd app rollback`) and Emergency Change backout testing.'
      ]
    },

    /* ==================== MONTH 2 • WEEK 8: SLAs, CI & OBSERVABILITY ==================== */
    {
      id: 'vid-w8-passion-slm',
      ytId: '0FvgxIEmNVs',
      title: 'ITIL 4 Foundation Course — Episode 29: Service Level Management',
      channel: 'PassionIT Group',
      month: 2,
      week: 8,
      level: 'Beginner',
      durationSec: 790,
      category: 'SLAs & Continual Improvement',
      aiScore: 98,
      freeSource: true,
      tags: ['slm', 'sla', 'watermelon-sla', 'business-outcomes', 'itil4'],
      linkedModules: ['itil-sla-engine', 'lead-kpi-scorecard'],
      chapters: [
        { timeSec: 0,   label: 'Purpose of Service Level Management' },
        { timeSec: 240, label: 'Avoiding the Watermelon SLA Effect' },
        { timeSec: 510, label: 'Plain-Language Business Outcome Metrics' }
      ],
      takeaways: [
        'Avoid the Watermelon SLA Effect (green uptime metrics outside, red customer frustration inside).',
        'SLAs must be written in plain business language and reviewed regularly with customer stakeholders.'
      ]
    },
    {
      id: 'vid-w8-passion-ci',
      ytId: 'ENbxQ63P5a8',
      title: 'ITIL 4 Foundation Course — Episode 23: Continual Improvement',
      channel: 'PassionIT Group',
      month: 2,
      week: 8,
      level: 'Beginner',
      durationSec: 840,
      category: 'SLAs & Continual Improvement',
      aiScore: 97,
      freeSource: true,
      tags: ['continual-improvement', '7-step-model', 'cir', 'baseline', 'smart'],
      linkedModules: ['lead-kpi-scorecard', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'The 7-Step Continual Improvement Model' },
        { timeSec: 310, label: 'Establishing Baselines & SMART Targets' },
        { timeSec: 600, label: 'Continual Improvement Register (CIR) & Momentum' }
      ],
      takeaways: [
        'Memorize all 7 CI steps: Vision → Where are we now? → Where do we want to be? → How? → Act → Did we get there? → Keep momentum.',
        'Continual Improvement is everyone\'s responsibility across all levels of the organization.'
      ]
    },
    {
      id: 'vid-w8-pos-ci',
      ytId: 'VKQhT5L7aVw',
      title: 'ITIL 4 Practice Deep Dive: Building a Culture of Continual Improvement',
      channel: 'PositiveLifeGoals',
      month: 2,
      week: 8,
      level: 'Beginner',
      durationSec: 520,
      category: 'SLAs & Continual Improvement',
      aiScore: 90,
      freeSource: true,
      tags: ['continual-improvement', 'culture', 'general-management-practice'],
      linkedModules: ['lead-coaching-1on1', 'lead-kpi-scorecard'],
      chapters: [
        { timeSec: 0,   label: 'Embedding CI Into Daily Support Rituals' },
        { timeSec: 250, label: 'Prioritizing Improvement Ideas in the CIR' }
      ],
      takeaways: [
        'Continual Improvement is a General Management Practice that aligns services with changing business needs.',
        'Tie PIR CAPA items and backlog grooming trends directly into measurable quarterly improvements.'
      ]
    },
    {
      id: 'vid-w8-piyush-slo',
      ytId: 'Akri1BlGp10',
      title: 'SLO vs. SLI vs. SLA vs. Error Budget | Google SRE in Plain English',
      channel: 'Tech Tutorials with Piyush',
      month: 2,
      week: 8,
      level: 'Intermediate',
      durationSec: 1140,
      category: 'Observability & SRE',
      aiScore: 99,
      freeSource: true,
      tags: ['slo', 'sli', 'sla', 'error-budget', 'feature-freeze', 'sre'],
      linkedModules: ['itil-slo-tracker', 'itil-datadog-hub'],
      chapters: [
        { timeSec: 0,   label: 'SLI (Metric) vs. SLO (Target) vs. SLA (Contract)' },
        { timeSec: 420, label: 'Calculating 30-Day Error Budgets' },
        { timeSec: 790, label: 'Using Error Budgets to Gate Risky Releases' }
      ],
      takeaways: [
        'SLI = raw quantitative measurement; SLO = internal reliability goal; SLA = external business agreement with consequences.',
        'When an Error Budget depletes below threshold (Part 21), freeze non-critical feature releases and prioritize reliability.'
      ]
    },
    {
      id: 'vid-w8-datadog-full',
      ytId: 'xkQDUKEQisE',
      title: 'Datadog Tutorial for Beginners: Dashboards, APM & Smart Alerts',
      channel: 'Cloud & SRE Academy',
      month: 2,
      week: 8,
      level: 'Intermediate',
      durationSec: 2460,
      category: 'Observability & SRE',
      aiScore: 95,
      freeSource: true,
      tags: ['datadog', 'apm', 'logs', 'monitors', 'golden-signals', 'observability'],
      linkedModules: ['itil-datadog-hub', 'itil-log-clusterer', 'itil-apm-profiler'],
      chapters: [
        { timeSec: 0,    label: 'The 3 Pillars: Metrics, Logs & Distributed Traces' },
        { timeSec: 780,  label: 'Building Golden Signals Dashboards' },
        { timeSec: 1620, label: 'Tuning Actionable Monitors Without Alert Fatigue' }
      ],
      takeaways: [
        'Correlating Metrics (Part 16), Logs (Part 17), and APM Flamegraphs (Part 18) shrinks root-cause triage to minutes.',
        'Alert on customer-facing symptoms (5xx burn rate, p99 latency) rather than noisy host CPU blips.'
      ]
    },

    /* ==================== MONTH 3 • WEEK 9: CMDB, ITAM, K8S & DRIFT ==================== */
    {
      id: 'vid-w9-cmdb-mon',
      ytId: 'dCLIVHS0uOc',
      title: 'Master ITIL 4 Monitoring, Event & Service Configuration Management (CMDB)',
      channel: 'Dr. Joseph Schuessler',
      month: 3,
      week: 9,
      level: 'Intermediate',
      durationSec: 1580,
      category: 'CMDB & Asset Intel',
      aiScore: 96,
      freeSource: true,
      tags: ['cmdb', 'configuration-item', 'monitoring', 'event-management', 'dependencies'],
      linkedModules: ['itil-cmdb-topology', 'itil-impact-sim'],
      chapters: [
        { timeSec: 0,   label: 'Informational, Warning & Exception Events' },
        { timeSec: 540, label: 'What Qualifies as a Configuration Item (CI)?' },
        { timeSec: 1080, label: 'Mapping Upstream & Downstream Dependencies' }
      ],
      takeaways: [
        'A CI is any component that needs to be managed in order to deliver an IT service.',
        'Accurate CMDB dependency graphs power instant N-1 SPOF analysis and blast-radius simulation (Part 31).'
      ]
    },
    {
      id: 'vid-w9-volteo-cmdb',
      ytId: 'XUJ7_LKSBP4',
      title: 'Configuration Management Process & CMDB Relationship Modeling',
      channel: 'Volteo Digital',
      month: 3,
      week: 9,
      level: 'Beginner',
      durationSec: 690,
      category: 'CMDB & Asset Intel',
      aiScore: 91,
      freeSource: true,
      tags: ['cmdb', 'ci', 'servicenow', 'discovery', 'governance'],
      linkedModules: ['itil-cmdb-topology', 'itil-drift-auditor'],
      chapters: [
        { timeSec: 0,   label: 'Why Stale Spreadsheets Fail Operations' },
        { timeSec: 250, label: 'Automated Discovery & Reconciliation' },
        { timeSec: 490, label: 'Using CMDB During P0 Outage Triage' }
      ],
      takeaways: [
        'Keep CMDB granularity practical (Keep It Simple) and automate CI updates through CI/CD & drift checks (Part 33).'
      ]
    },
    {
      id: 'vid-w9-pos-itam',
      ytId: 'zHyzXmT7X24',
      title: 'ITIL 4 Practice: IT Asset Management (ITAM) Lifecycle & FinOps',
      channel: 'PositiveLifeGoals',
      month: 3,
      week: 9,
      level: 'Beginner',
      durationSec: 640,
      category: 'CMDB & Asset Intel',
      aiScore: 94,
      freeSource: true,
      tags: ['itam', 'saas-finops', 'licensing', 'compliance', 'asset-lifecycle'],
      linkedModules: ['itil-itam-finops', 'lead-kpi-scorecard'],
      chapters: [
        { timeSec: 0,   label: 'ITAM vs. CMDB Core Distinction' },
        { timeSec: 220, label: 'Full Lifecycle: Acquire → Deploy → Reclaim → Retire' },
        { timeSec: 440, label: 'Eliminating Shadow IT & SaaS License Waste' }
      ],
      takeaways: [
        'ITAM tracks financial value, contracts, licensing compliance, and lifecycle; CMDB tracks technical service relationships.',
        'Reclaiming idle SaaS seats ahead of renewal (Part 32) delivers hard ROI directly into your QBR deck (Part 40).'
      ]
    },
    {
      id: 'vid-w9-1world-itam',
      ytId: '7FizIg562BA',
      title: 'ITIL 4 Practitioner: IT Asset Management Capability & Compliance',
      channel: '1 World Training',
      month: 3,
      week: 9,
      level: 'Intermediate',
      durationSec: 720,
      category: 'CMDB & Asset Intel',
      aiScore: 90,
      freeSource: true,
      tags: ['itam', 'peoplecert', 'audit', 'software-assets'],
      linkedModules: ['itil-itam-finops'],
      chapters: [
        { timeSec: 0,   label: 'ITAM Practice Success Factors' },
        { timeSec: 340, label: 'Software & Cloud Asset Audit Readiness' }
      ],
      takeaways: [
        'Strong ITAM prevents surprise vendor true-up audit penalties and links directly to Supplier Management.'
      ]
    },
    {
      id: 'vid-w9-k8s-oom',
      ytId: 'ap5i4ZPuuT4',
      title: 'Kubernetes OOMKilled Explained: Exit Code 137 & Memory Limits Demo',
      channel: 'ExploreTechInsights360',
      month: 3,
      week: 9,
      level: 'Intermediate',
      durationSec: 890,
      category: 'Kubernetes & Infra',
      aiScore: 96,
      freeSource: true,
      tags: ['kubernetes', 'oomkilled', 'exit-137', 'kubectl', 'memory-limits', 'drift'],
      linkedModules: ['itil-k8s-watch', 'itil-drift-auditor', 'kb-incident-sim'],
      chapters: [
        { timeSec: 0,   label: 'Why Containers Terminate with Exit Code 137' },
        { timeSec: 280, label: 'Memory Requests vs. Limits (Mi / Gi)' },
        { timeSec: 590, label: 'Diagnosing via kubectl describe & --previous Logs' }
      ],
      takeaways: [
        'Exit Code 137 confirms kernel OOMKiller terminated the pod after exceeding its container memory limit.',
        'Directly mirrors Case #00491764 (Nordic Freight CSV 502 OOM), KB-103, and Part 43 Simulator SIM-04.'
      ]
    },

    /* ==================== MONTH 3 • WEEK 10: INFOSEC, SAML/OKTA, CVE & CATALOG ==================== */
    {
      id: 'vid-w10-passion-req',
      ytId: 'fpVSG_2tRpk',
      title: 'ITIL 4 Foundation Course — Episode 27: Service Request Management',
      channel: 'PassionIT Group',
      month: 3,
      week: 10,
      level: 'Beginner',
      durationSec: 710,
      category: 'Service Catalog & Security',
      aiScore: 97,
      freeSource: true,
      tags: ['service-request', 'service-catalog', 'automation', 'fulfillment', 'itil4'],
      linkedModules: ['itil-service-catalog', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Service Request vs. Incident vs. Normal Change' },
        { timeSec: 240, label: 'Standardizing & Automating Fulfillment Workflows' },
        { timeSec: 490, label: 'Setting Clear Fulfillment Expectations' }
      ],
      takeaways: [
        'Service Requests are pre-agreed normal service actions (quota bumps, access requests)—never mix them into Incident queues.',
        'Standardize fulfillment via a self-service catalog (Part 12) to maximize deflection and speed.'
      ]
    },
    {
      id: 'vid-w10-passion-sec',
      ytId: 'NwRdOKmkpMo',
      title: 'ITIL 4 Foundation — Episode 19: Information Security & Relationship Mgmt',
      channel: 'PassionIT Group',
      month: 3,
      week: 10,
      level: 'Beginner',
      durationSec: 740,
      category: 'Service Catalog & Security',
      aiScore: 95,
      freeSource: true,
      tags: ['information-security', 'cia-triad', 'relationship-management', 'itil4'],
      linkedModules: ['itil-cve-security', 'itil-security-guard'],
      chapters: [
        { timeSec: 0,   label: 'Information Security Purpose & CIA Triad' },
        { timeSec: 260, label: 'Prevention, Detection & Correction Balance' },
        { timeSec: 500, label: 'Relationship Management with Enterprise Sponsors' }
      ],
      takeaways: [
        'Information Security protects Confidentiality, Integrity, and Availability (plus Authentication & Non-Repudiation).',
        'Security must enable safe business operations rather than creating unusable lockdown friction.'
      ]
    },
    {
      id: 'vid-w10-bytemonk-sso',
      ytId: '5KChrGWFcpk',
      title: 'Single Sign-On (SSO) Explained in 10 Minutes: SAML, OIDC & SCIM',
      channel: 'ByteMonk',
      month: 3,
      week: 10,
      level: 'Intermediate',
      durationSec: 630,
      category: 'IAM & Security',
      aiScore: 98,
      freeSource: true,
      tags: ['sso', 'saml', 'oidc', 'scim', 'okta', 'iam'],
      linkedModules: ['kb-sop-studio', 'kb-incident-sim'],
      chapters: [
        { timeSec: 0,   label: 'How Enterprise SSO & Identity Providers Work' },
        { timeSec: 195, label: 'SAML 2.0 XML Assertions & NameID Flow' },
        { timeSec: 410, label: 'SCIM Automated User Provisioning & OIDC' }
      ],
      takeaways: [
        'SAML handles authentication assertions from Okta/Entra ID; SCIM automates user/group lifecycle provisioning.',
        'Directly prepares you for Case #00491825, KB-102, and Part 43 Simulator SIM-02 (Okta SCIM 401 Loop).'
      ]
    },
    {
      id: 'vid-w10-tech-auth',
      ytId: '0Pe16HT7vtc',
      title: 'What Is Auth? SSO, SAML, SCIM, AuthN & AuthZ Explained',
      channel: 'Technically',
      month: 3,
      week: 10,
      level: 'Beginner',
      durationSec: 590,
      category: 'IAM & Security',
      aiScore: 93,
      freeSource: true,
      tags: ['authn', 'authz', 'saml', 'scim', 'enterprise-auth'],
      linkedModules: ['itil-security-guard', 'kb-sop-studio'],
      chapters: [
        { timeSec: 0,   label: 'Enterprise Auth Landscape' },
        { timeSec: 66,  label: 'SSO, SAML & SCIM Working Together' },
        { timeSec: 253, label: 'AuthN (Who You Are) vs. AuthZ (What You Can Do)' }
      ],
      takeaways: [
        'Separating AuthN (401 Unauthorized) from AuthZ (403 Forbidden) accelerates enterprise SSO troubleshooting.'
      ]
    },
    {
      id: 'vid-w10-epss-kev',
      ytId: '2sWB-1q6ntU',
      title: 'Risk-Based Vulnerability Triage: CVSS v4, EPSS, SBOM & CISA KEV',
      channel: 'Adventures in Security',
      month: 3,
      week: 10,
      level: 'Advanced',
      durationSec: 1120,
      category: 'IAM & Security',
      aiScore: 97,
      freeSource: true,
      tags: ['cve', 'cvss', 'cisa-kev', 'epss', 'sbom', 'patch-sla'],
      linkedModules: ['itil-cve-security', 'kb-incident-sim'],
      chapters: [
        { timeSec: 0,   label: 'Why Chasing Every Raw CVSS Score Fails' },
        { timeSec: 340, label: 'Combining CISA KEV + EPSS + Asset Criticality' },
        { timeSec: 740, label: 'SBOM Triage to Auditable Emergency Patch SLAs' }
      ],
      takeaways: [
        'Prioritize CISA KEV (confirmed active exploitation) and high-EPSS vulnerabilities on internet-facing Tier-0 assets first.',
        'Directly maps to Part 29 Security Hub (CVE-2026-31842) and Part 43 Simulator SIM-03.'
      ]
    },

    /* ==================== MONTH 3 • WEEK 11: LEADERSHIP, DE-ESCALATION & QBR ==================== */
    {
      id: 'vid-w11-myra-57',
      ytId: '1e7OH-veEUY',
      title: '57 Phrases to De-Escalate Any Angry Customer Calmly',
      channel: 'Myra Golden',
      month: 3,
      week: 11,
      level: 'Beginner',
      durationSec: 1840,
      category: 'De-Escalation & Comms',
      aiScore: 98,
      freeSource: true,
      tags: ['de-escalation', 'empathy', 'angry-customer', 'phrases', 'support-comms'],
      linkedModules: ['kb-itil-drills', 'lead-qa-grader'],
      chapters: [
        { timeSec: 0,    label: 'Why Stressed Customers Stop Listening' },
        { timeSec: 600,  label: 'High-Trust Ownership & Empathy Openers' },
        { timeSec: 1365, label: 'Managing Expectations & Policy Denials Gently' }
      ],
      takeaways: [
        'Never tell an upset stakeholder to "calm down" or hide behind "it\'s our policy"—lead with empathy and what you CAN do.',
        'Pair directly with Part 44 De-Escalation Sandbox & Phrase Detox Flashcards.'
      ]
    },
    {
      id: 'vid-w11-myra-strat',
      ytId: 'xzOLBSH2-Rc',
      title: 'Transforming Difficult Customer Encounters: De-Escalation Strategy',
      channel: 'Myra Golden',
      month: 3,
      week: 11,
      level: 'Beginner',
      durationSec: 340,
      category: 'De-Escalation & Comms',
      aiScore: 93,
      freeSource: true,
      tags: ['de-escalation', 'psychology', 'empathy', 'support'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 6,   label: 'Psychology of De-Escalation' },
        { timeSec: 105, label: 'Redirecting Tension Toward Shared Action' },
        { timeSec: 210, label: 'Key Takeaways for Live Escalations' }
      ],
      takeaways: [
        'Quick 5-minute refresher on redirecting heated executive tension into collaborative problem solving.'
      ]
    },
    {
      id: 'vid-w11-suplogic-lead',
      ytId: 'CMJIqkCBJxI',
      title: 'Mastering Frontline Support Leadership, Coaching & Calibration',
      channel: 'SupportLogic',
      month: 3,
      week: 11,
      level: 'Intermediate',
      durationSec: 940,
      category: 'Support Leadership',
      aiScore: 95,
      freeSource: true,
      tags: ['support-leadership', 'coaching', '1on1', 'qa', 'team-lead'],
      linkedModules: ['lead-coaching-1on1', 'lead-qa-grader', 'lead-handover-brief'],
      chapters: [
        { timeSec: 0,   label: 'Role of a Modern Technical Support Team Lead' },
        { timeSec: 310, label: 'Non-Punitive Coaching & QA Feedback' },
        { timeSec: 640, label: 'Protecting Team Sustainability & Burnout Radar' }
      ],
      takeaways: [
        'Great Team Leads turn QA audits into supportive 1-on-1 coaching habits rather than punitive scorekeeping.',
        'Connects directly to Hub 6 (Parts 34–39: Roster, Load Balancer, QA Grader, Coaching & Backlog Groomer).'
      ]
    },
    {
      id: 'vid-w11-csm-qbr',
      ytId: '3vn-5j2phrE',
      title: 'How to Develop an Executive Quarterly Business Review (QBR)',
      channel: 'CSM Practice',
      month: 3,
      week: 11,
      level: 'Intermediate',
      durationSec: 880,
      category: 'Support Leadership',
      aiScore: 96,
      freeSource: true,
      tags: ['qbr', 'ebr', 'executive-storytelling', 'arr', 'renewals'],
      linkedModules: ['lead-kpi-scorecard'],
      chapters: [
        { timeSec: 0,   label: 'QBR vs. Status Update: Focus on Business Value' },
        { timeSec: 300, label: 'Structuring Executive Slides (Outcomes & ROI)' },
        { timeSec: 610, label: 'Driving Renewal Confidence & Next-Quarter Asks' }
      ],
      takeaways: [
        'Never turn a QBR into a raw ticket-count dump—frame SLA attainment, KEDB deflection, and FinOps ROI around business outcomes.',
        'Directly powers your 6-Slide QBR Deck Builder in Part 40 (`lead-kpi-scorecard`).'
      ]
    },
    {
      id: 'vid-w11-qbr-comms',
      ytId: 'Daa8a5EYe4Q',
      title: 'Business Reviews, QBRs & Executive Communication Workshop',
      channel: 'Digital SkillUp',
      month: 3,
      week: 11,
      level: 'Intermediate',
      durationSec: 1560,
      category: 'Support Leadership',
      aiScore: 91,
      freeSource: true,
      tags: ['qbr', 'executive-communication', 'stakeholders', 'presentations'],
      linkedModules: ['lead-kpi-scorecard', 'lead-handover-brief'],
      chapters: [
        { timeSec: 0,    label: 'Preparing Executive-Ready Narratives' },
        { timeSec: 520,  label: 'Handling Hard Questions on Past Outages' },
        { timeSec: 1040, label: 'Aligning Q1 Roadmap & Risk Mitigations' }
      ],
      takeaways: [
        'Lead executive reviews with bottom-line impact first, address past incidents transparently with CAPA proof, and close on clear asks.'
      ]
    },

    /* ==================== MONTH 3 • WEEK 12: MOCK EXAMS & INTERVIEW MASTERY ==================== */
    {
      id: 'vid-w12-tia-mock',
      ytId: 'SuSC7qHbaqE',
      title: 'Full-Length ITIL 4 Foundation Mock Exam Walkthrough (40 Questions)',
      channel: 'Technical Institute of America',
      month: 3,
      week: 12,
      level: 'Advanced',
      durationSec: 3480,
      category: 'Mock Exams & Interviews',
      aiScore: 99,
      freeSource: true,
      tags: ['mock-exam', '40-questions', 'itil4-foundation', 'exam-walkthrough'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,    label: 'Exam Rules & Elimination Strategy' },
        { timeSec: 600,  label: 'Questions 1–15 (Concepts, Dimensions & Principles)' },
        { timeSec: 1680, label: 'Questions 16–30 (SVS, Value Chain & Practices)' },
        { timeSec: 2640, label: 'Questions 31–40 (Tricky Bloom L2 Scenarios)' }
      ],
      takeaways: [
        'Pause before each explanation, pick your answer, and track your score against the 26/40 (65%) pass bar (aim ≥ 34/40).',
        'Pay special attention to subtle AXELOS wording distinctions between Practice Purposes and Key Concepts.'
      ]
    },
    {
      id: 'vid-w12-master-test1',
      ytId: '94HuXl3y55I',
      title: 'ITIL 4 Foundation Practice Test 1: 30 Exam Questions & Explanations',
      channel: 'Master a Test',
      month: 3,
      week: 12,
      level: 'Intermediate',
      durationSec: 1620,
      category: 'Mock Exams & Interviews',
      aiScore: 95,
      freeSource: true,
      tags: ['practice-test', 'itil4', 'quiz', 'certification'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'Questions 1–10 (Core Definitions)' },
        { timeSec: 540, label: 'Questions 11–20 (Practices & Change)' },
        { timeSec: 1080, label: 'Questions 21–30 (SLM & Improvement)' }
      ],
      takeaways: [
        'Rapid 30-question drill to build exam stamina and 90-second-per-question pacing.'
      ]
    },
    {
      id: 'vid-w12-val-flash',
      ytId: '3IkJFntNtHQ',
      title: 'FREE ITIL 4 Foundation Exam Question Flash Cards & Traps',
      channel: 'Value Insights (AXELOS Partner)',
      month: 3,
      week: 12,
      level: 'Intermediate',
      durationSec: 960,
      category: 'Mock Exams & Interviews',
      aiScore: 97,
      freeSource: true,
      tags: ['flashcards', 'exam-traps', 'axelos', 'itil4-foundation'],
      linkedModules: ['kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'How AXELOS Structures Distractor Answers' },
        { timeSec: 320, label: 'Flashcards 1–5 (High-Miss Topics)' },
        { timeSec: 640, label: 'Flashcards 6–10 (Practice Comparisons)' }
      ],
      takeaways: [
        'Official AXELOS accredited trainer breakdown of why wrong distractors look tempting—ideal 48 hours before exam day.'
      ]
    },
    {
      id: 'vid-w12-sre-mock',
      ytId: 'wiv3G9symSQ',
      title: 'Real Site Reliability Engineer (SRE) Mock Interview Walkthrough',
      channel: 'Tech Apricate',
      month: 3,
      week: 12,
      level: 'Advanced',
      durationSec: 2520,
      category: 'Mock Exams & Interviews',
      aiScore: 96,
      freeSource: true,
      tags: ['sre-interview', 'mock-interview', 'troubleshooting', 'production-ops'],
      linkedModules: ['kb-incident-sim', 'itil-datadog-hub'],
      chapters: [
        { timeSec: 0,    label: 'Live Production Troubleshooting Round' },
        { timeSec: 840,  label: 'Observability, SLIs & Incident Command Questions' },
        { timeSec: 1680, label: 'Interviewer Debrief & Feedback' }
      ],
      takeaways: [
        'Demonstrates how senior candidates structure live outage troubleshooting calmly using Golden Signals and hypothesis elimination.'
      ]
    },
    {
      id: 'vid-w12-sre-qa',
      ytId: 'xQYWPjJOhNg',
      title: 'Top 25 SRE & Production Support Interview Questions & Answers',
      channel: 'InterviewGuide',
      month: 3,
      week: 12,
      level: 'Intermediate',
      durationSec: 1380,
      category: 'Mock Exams & Interviews',
      aiScore: 94,
      freeSource: true,
      tags: ['sre-interview', 'slos', 'postmortem', 'canary', 'toil'],
      linkedModules: ['kb-incident-sim', 'kb-itil-drills'],
      chapters: [
        { timeSec: 0,   label: 'SLI/SLO/SLA, Error Budgets & Toil Reduction' },
        { timeSec: 460, label: 'Debugging High CPU, Memory Leaks & Cascading Failures' },
        { timeSec: 920, label: 'Outage Handling, Postmortems & Canary Safety' }
      ],
      takeaways: [
        'Covers the exact intersection of ITIL v4 practices and SRE reliability engineering tested in Senior Technical Product Specialist & SRE interviews.'
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     EXPOSE GLOBAL API: window.OpsAcadVideosSRE
     ------------------------------------------------------------------------ */
  window.OpsAcadVideosSRE = {
    list: () => VIDEOS_W7_W12.slice(),
    getAll: () => VIDEOS_W7_W12.slice(),
    getByMonth: (m) => VIDEOS_W7_W12.filter((v) => v.month === Number(m)),
    getByWeek: (w) => VIDEOS_W7_W12.filter((v) => v.week === Number(w)),
    getById: (id) => VIDEOS_W7_W12.find((v) => v.id === id) || null,
    count: () => VIDEOS_W7_W12.length
  };
})();