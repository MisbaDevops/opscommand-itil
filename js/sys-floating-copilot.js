/* ==========================================================================
   PART 46 (UPGRADE v2): OpsCommand 360 — Real Free-AI Ops & Study Copilot
   3-Tab Drawer (AI Tutor • Study & Ops Coach • Inline BYOK Setup) +
   Site-Wide Highlight-to-Explain (All 50 Modules) + Real SSE Token Streaming
   File: js/sys-floating-copilot.js
   Exposes: window.OpsCopilot
   Registers: OpsModules.register('sys-floating-copilot', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '46')?.id) ||
    'sys-floating-copilot';
  const VAULT_NS = 'sys_floating_copilot';
  const LS_KEY = 'ops360_copilot_v2';

  /* ------------------------------------------------------------------------
     1. MACROS, SLASH COMMANDS, STUDY GOALS & EXPLANATION DEPTH PROFILES
     ------------------------------------------------------------------------ */
  function buildDefaultMacros() {
    return [
      {
        id: 'MAC-01',
        title: 'P0 Executive Status Update (Track B)',
        category: 'Incident Comms',
        track: 'customer',
        prompt: 'Draft a calm, jargon-free P0 status update under 110 words confirming active mitigation, zero customer data loss, and a 15-minute next-update ETA. Exclude all internal CLI commands, cluster hostnames, and Jira keys.'
      },
      {
        id: 'MAC-02',
        title: 'L2 → L3 Engineering Escalation Brief',
        category: 'Escalation',
        track: 'internal',
        prompt: 'Structure a crisp L2-to-L3 engineering escalation handoff with: (1) Business Impact & ARR at risk, (2) Exact repro steps & timestamps, (3) Verified log/telemetry signatures, and (4) Concrete ask + SLA deadline.'
      },
      {
        id: 'MAC-03',
        title: 'Blameless 5-Whys RCA + CAPA Guardrails',
        category: 'Problem RCA',
        track: 'internal',
        prompt: 'Build a blameless ITIL v4 5-Whys Root Cause Analysis template and propose 3 preventative CAPA guardrails (Code/CI, Alerting/SLO, Runbook/KEDB) for our active context.'
      },
      {
        id: 'MAC-04',
        title: 'VIP Renewal De-Escalation Rewrite',
        category: 'Executive Tone',
        track: 'customer',
        prompt: 'Rewrite my rough draft into empathetic, accountable American English using the 3-paragraph Executive De-Escalation formula: Validate Impact + Own It -> Confirm Data Safety + Action -> Explicit Next ETA.'
      },
      {
        id: 'MAC-05',
        title: 'Follow-the-Sun Shift Handover Brief',
        category: 'Team Lead',
        track: 'internal',
        prompt: 'Generate a concise Follow-the-Sun shift handover briefing covering active risks, pending customer follow-ups, SLO error budget posture, and top 3 priorities for the incoming specialist.'
      },
      {
        id: 'MAC-06',
        title: 'ITIL v4 Exam Scenario + AXELOS Trap',
        category: 'Certification',
        track: 'internal',
        prompt: 'Give me 1 high-yield ITIL v4 Foundation Bloom Level 2 scenario question tied to my active module, include 4 options, reveal the correct answer with rationale, and call out the #1 AXELOS wording trap.'
      }
    ];
  }

  const DEPTH_PROFILES = {
    balanced: {
      label: 'Balanced ITIL & SRE Mentor (Practical + Interview Framing)',
      instruction: 'Explain clearly in practical American English with a real production example and concise interview framing.'
    },
    plain: {
      label: 'Plain English First (Zero Jargon, Step-by-Step)',
      instruction: 'Use crystal-clear plain English with a simple real-world analogy first, then connect it to ITIL v4 / SRE.'
    },
    executive: {
      label: 'Executive & Customer-Safe (Track B Ready)',
      instruction: 'Write in calm, executive-ready, customer-safe English with zero internal CLI commands, hostnames, or Jira keys.'
    },
    staff_sre: {
      label: 'Deep Staff SRE & Architecture Mode',
      instruction: 'Go deep into failure modes, SLO math, blast radius, observability signals, and production tradeoffs.'
    }
  };

  const STUDY_GOALS = {
    balanced: {
      label: 'Balanced OpsCommand Mastery (ITIL + SRE + Lead)',
      steps: [
        { tag: 'LEARN • ACTIVE WATCH', title: 'Complete Next 12-Week ITIL v4 & SRE Video Lesson', desc: 'Watch in Part 45 Video Studio, review chapters, and highlight any confusing term for instant AI breakdowns.', btn: '🎬 Open Video Studio →', target: 'kb-video-academy' },
        { tag: 'APPLY • HANDS-ON LAB', title: 'Run a Timed P0/P1 Outage Triage Simulation', desc: 'Apply what you learned under realistic production pressure with log correlation and war-room comms.', btn: '🔥 Launch Outage Sim →', target: 'kb-incident-sim' },
        { tag: 'RECALL • TIMED DRILL', title: 'ITIL v4 Exam & Executive De-Escalation Drill', desc: 'Answer Bloom Level 2 exam scenarios and verify your customer reply against the 5-signal rubric.', btn: '🎯 Start ITIL Drill →', target: 'kb-itil-drills' }
      ]
    },
    itil_cert: {
      label: 'ITIL v4 Foundation Certification Sprint (Target ≥85%)',
      steps: [
        { tag: 'LEARN • SYLLABUS', title: 'ITIL v4 Key Concepts, SVS & 7 Guiding Principles', desc: 'Follow the 3-Month / 12-Week roadmap in Part 45 and Keep high-yield cram videos in your vault.', btn: '📅 Open Video Roadmap →', target: 'kb-video-academy' },
        { tag: 'APPLY • GOVERNANCE', title: 'Practice Change Enablement, CAB & KEDB Workflows', desc: 'Walk through Emergency CAB vs. Standard Change decisions and Known Error Database entries.', btn: '📚 Open Dual-Track KB →', target: 'kb-sop-studio' },
        { tag: 'RECALL • MOCK EXAM', title: 'Timed ITIL v4 Foundation Question Drill', desc: 'Drill AXELOS wording traps (Outcomes vs. Outputs, Incident vs. Problem) until consistently ≥85%.', btn: '🎓 Start Mock Drill →', target: 'kb-itil-drills' }
      ]
    },
    team_lead: {
      label: 'Technical Product Support & Team Lead Track',
      steps: [
        { tag: 'LEARN • QUEUE & SLA', title: 'Review Live Multi-Queue & SLA Breach Watchlist', desc: 'Inspect active enterprise tickets, SLA burn clocks, and escalation readiness across pods.', btn: '🎫 Open Queue Board →', target: 'itil-ticket-queue' },
        { tag: 'APPLY • AUTOMATION', title: 'Dry-Run Visual ITIL Escalation & Anti-Bounce Rules', desc: 'Test SLA <15m escalators and L3 ping-pong STO locks in Part 47 Sandbox Simulator.', btn: '🔗 Launch Automator →', target: 'sys-workflow-automator' },
        { tag: 'RECALL • DE-ESCALATION', title: 'Executive VIP De-Escalation & QA Calibration', desc: 'Practice calm, leak-free Track B customer comms for high-stakes enterprise escalations.', btn: '🎭 Start De-Esc Lab →', target: 'kb-itil-drills' }
      ]
    },
    sre_obs: {
      label: 'SRE, Datadog Observability & RCA Mastery',
      steps: [
        { tag: 'LEARN • OBSERVABILITY', title: 'Inspect Golden Signals & Live Log Patterns', desc: 'Correlate latency p99, error budgets, and deployment anomalies across Tier-0 services.', btn: '📈 Open Observability →', target: 'obs-datadog-dash' },
        { tag: 'APPLY • INCIDENT WAR ROOM', title: 'Execute End-to-End P0 Outage Mitigation Drill', desc: 'Triage HikariCP pool exhaustion, execute rollback, and protect RPO = 0.', btn: '🚨 Launch Outage Sim →', target: 'kb-incident-sim' },
        { tag: 'RECALL • POSTMORTEM', title: 'Publish a Blameless Executive PIR Packet', desc: 'Compile 5-Whys RCA and CAPA guardrails into an offline customer-safe HTML/PDF brief.', btn: '📄 Open Report Studio →', target: 'sys-report-publisher' }
      ]
    }
  };

  const SLASH_HELP = [
    { cmd: '/status',           desc: 'Live cross-hub health pulse (OpsCommand 360 snapshot)' },
    { cmd: '/rag <query>',      desc: 'Search Part 42 In-Browser RAG with inline citations' },
    { cmd: '/exec <notes>',     desc: 'Rewrite notes into Track B customer-safe executive comms' },
    { cmd: '/deescalate <txt>', desc: 'Run Part 44 5-Signal De-Escalation & Leak Guard check' },
    { cmd: '/rca <symptom>',    desc: 'Generate a blameless 5-Whys RCA + CAPA guardrail plan' },
    { cmd: '/handover',         desc: 'Draft an instant Follow-the-Sun shift handover brief' },
    { cmd: '/jump <part|name>', desc: 'Navigate directly to any of the 50 OpsCommand modules' },
    { cmd: '/clear',            desc: 'Clear current Copilot conversation thread' }
  ];

  /* ------------------------------------------------------------------------
     2. HOISTED STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let fabEl = null;
  let drawerBackdropEl = null;
  let hlPillEl = null;
  let hlPopEl = null;
  let globalListenersWired = false;
  let activeModuleMeta = { part: '01', id: 'shell', title: 'Master Shell & Control Deck' };

  let store = {
    prefs: {
      fabVisible: true,
      fabSide: 'right',
      defaultTrack: 'internal',
      autoContext: true,
      hotkeyEnabled: true,
      highlightEnabled: true,
      depth: 'balanced',
      studyGoal: 'balanced',
      timeBudget: 45
    },
    macros: buildDefaultMacros(),
    savedPlans: [], // [{ id, at, title, goal, minutes, text }]
    messages: [
      {
        id: 'COP-WELCOME',
        role: 'assistant',
        engine: 'OPSCOMMAND AI COPILOT',
        latencyMs: 1,
        track: 'internal',
        citations: [],
        at: new Date().toISOString(),
        text: 'Welcome to your real free-tier AI Ops & Study Copilot (Gemini & Groq). I automatically see your active module, active video, and 12-week progress.\n\n• Highlight any confusing word or sentence anywhere on the site for instant Plain English, Failure Mode, or ITIL Exam Trap popups.\n• Open the 🧭 Study Coach tab for a personalized What & How to Study plan.\n• Open 🔑 BYOK Setup to connect or test your free Gemini / Groq key anytime.'
      }
    ],
    stats: {
      totalAsks: 0,
      slashRuns: 0,
      ragHits: 0,
      highlightExplains: 0,
      lastUsedAt: ''
    }
  };

  const ui = {
    pageTab: 'workspace',   // 'workspace' | 'macros' | 'plans' | 'settings'
    drawerTab: 'tutor',     // 'tutor' | 'coach' | 'byok'
    drawerOpen: false,
    busy: false,
    coachBusy: false,
    coachPlanText: '',
    coachMeta: '',
    inputDraft: '',
    drawerInputDraft: '',
    track: 'internal',
    // Inline BYOK Setup state
    byokShowKey: false,
    byokTesting: false,
    byokFetching: false,
    byokFeedback: null,
    // Macro form state
    mTitle: '',
    mCat: 'Incident Comms',
    mTrack: 'customer',
    mPrompt: '',
    // Active text selection state for Highlight-to-Explain
    hlText: '',
    hlRect: null,
    hlBusy: false,
    hlActionLabel: '',
    hlResultText: '',
    hlEngine: '',
    hlError: false
  };

  /* ------------------------------------------------------------------------
     3. SCOPED STYLES (cop- prefix — LIQUID / LIGHT / DARK SAFE)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    document.getElementById('cop-styles')?.remove();
    if (document.getElementById('cop-v2-styles')) return;
    const style = document.createElement('style');
    style.id = 'cop-v2-styles';
    style.textContent = `
      /* === FLOATING LAUNCHER FAB === */
      .cop-fab {
        position: fixed; bottom: 68px; right: 18px; z-index: 840;
        display: inline-flex; align-items: center; gap: 8px;
        padding: 10px 15px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.28);
        background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff;
        font-family: var(--font-sans); font-size: 12.5px; font-weight: 750;
        cursor: pointer; box-shadow: 0 10px 28px rgba(14, 165, 233, 0.36), inset 0 1px 0 rgba(255,255,255,0.3);
        transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease;
      }
      .cop-fab.left { right: auto; left: 18px; }
      .cop-fab:hover { transform: translateY(-2px) scale(1.03); box-shadow: 0 14px 34px rgba(99, 102, 241, 0.45); }
      .cop-fab-kbd {
        padding: 2px 6px; border-radius: 6px; background: rgba(15, 23, 42, 0.35);
        border: 1px solid rgba(255, 255, 255, 0.25); font-family: var(--font-mono); font-size: 10px;
      }

      /* === GLOBAL SLIDE-OVER 3-TAB DRAWER === */
      .cop-backdrop {
        position: fixed; inset: 0; z-index: 9750; background: rgba(2, 6, 23, 0.44);
        display: flex; justify-content: flex-end;
      }
      .cop-drawer {
        width: 100%; max-width: 520px; height: 100%;
        background: var(--bg-surface, #ffffff);
        color: var(--text-primary, #0f172a);
        border-left: 1px solid var(--border-strong);
        box-shadow: -16px 0 48px rgba(2, 6, 23, 0.28);
        display: flex; flex-direction: column; overflow: hidden;
      }
      html[data-theme="dark"] .cop-drawer { background: #0b1220; }
      html[data-theme="light"] .cop-drawer { background: #f8fafc; }

      .cop-drawer-head {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 13px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
      }
      .cop-drawer-tabs {
        display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
        padding: 8px 14px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
      }
      .cop-dtab {
        padding: 7px 8px; border-radius: 10px; border: 1px solid var(--border-subtle);
        background: var(--bg-surface); color: var(--text-secondary);
        font-size: 12px; font-weight: 700; cursor: pointer; text-align: center; white-space: nowrap;
        transition: all 150ms ease;
      }
      .cop-dtab:hover { border-color: var(--accent-primary); color: var(--text-primary); }
      .cop-dtab.active {
        background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff; border-color: transparent;
        box-shadow: 0 4px 12px rgba(79, 70, 229, 0.28);
      }
      .cop-drawer-ctx {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 8px 14px; background: rgba(14, 165, 233, 0.08); border-bottom: 1px solid var(--border-subtle);
        font-size: 11.5px;
      }
      .cop-drawer-scroll {
        flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px;
      }
      .cop-drawer-foot {
        padding: 11px 14px; background: var(--bg-elevated); border-top: 1px solid var(--border-subtle);
        display: flex; flex-direction: column; gap: 7px;
      }

      /* === SITE-WIDE HIGHLIGHT-TO-EXPLAIN FLOATING PILL & POPOVER === */
      .cop-hl-pill {
        position: fixed; z-index: 9997;
        display: inline-flex; align-items: center; gap: 4px; flex-wrap: wrap; max-width: 94vw;
        padding: 5px 7px; border-radius: 12px;
        background: #0f172a; color: #f8fafc;
        border: 1px solid rgba(56, 189, 248, 0.55);
        box-shadow: 0 12px 32px rgba(2, 6, 23, 0.36);
        font-family: var(--font-sans); font-size: 11.5px;
      }
      .cop-hl-btn {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 4px 8px; border-radius: 8px; border: 1px solid rgba(148, 163, 184, 0.25);
        background: rgba(30, 41, 59, 0.85); color: #f8fafc;
        font-size: 11px; font-weight: 700; cursor: pointer; white-space: nowrap;
      }
      .cop-hl-btn:hover { background: linear-gradient(135deg, #4f46e5, #0ea5e9); border-color: transparent; }
      .cop-hl-btn.primary { background: linear-gradient(135deg, #4f46e5, #0ea5e9); border-color: transparent; }

      .cop-hl-pop {
        position: fixed; z-index: 9998; width: min(440px, 94vw); max-height: 70vh;
        border-radius: 14px; background: var(--bg-surface, #ffffff); color: var(--text-primary, #0f172a);
        border: 1.5px solid var(--accent-primary, #0ea5e9);
        box-shadow: 0 18px 46px rgba(2, 6, 23, 0.36);
        display: flex; flex-direction: column; overflow: hidden;
      }
      html[data-theme="dark"] .cop-hl-pop { background: #0f172a; }
      html[data-theme="light"] .cop-hl-pop { background: #ffffff; }

      /* === STUDY COACH & BYOK CARDS === */
      .cop-section-box {
        padding: 13px 14px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
      }
      .cop-tel-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
      .cop-tel-box {
        padding: 9px 10px; border-radius: 10px; background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .cop-step-card {
        padding: 11px 12px; border-radius: 11px; background: var(--bg-surface);
        border: 1px solid var(--border-subtle); display: flex; gap: 10px; align-items: flex-start;
      }
      .cop-step-num {
        width: 24px; height: 24px; border-radius: 999px; flex-shrink: 0;
        background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff;
        font-size: 12px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center;
      }
      .cop-prov-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
      .cop-prov-btn {
        padding: 10px 11px; border-radius: 11px; border: 1.5px solid var(--border-subtle);
        background: var(--bg-surface); color: var(--text-primary); text-align: left;
        cursor: pointer; display: flex; flex-direction: column; gap: 3px;
      }
      .cop-prov-btn.active { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.11); }

      /* === FULL-PAGE COMMAND DECK === */
      .cop-wrap { display: flex; flex-direction: column; gap: 18px; width: 100%; }
      .cop-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 20px 24px; border-radius: var(--radius-lg); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md);
      }
      .cop-header h2 { margin: 0 0 5px; font-size: 20px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .cop-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
      .cop-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      .cop-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 13px; }
      .cop-stat {
        padding: 15px 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm);
      }
      .cop-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .cop-stat-val { font-family: var(--font-display); font-size: 22px; font-weight: 800; margin: 4px 0 2px; }
      .cop-stat-sub { font-size: 11.5px; color: var(--text-secondary); }

      .cop-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-surface); align-self: flex-start;
      }
      .cop-tab {
        padding: 8px 15px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 650; cursor: pointer;
      }
      .cop-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .cop-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm); overflow: hidden;
      }
      .cop-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 13px 18px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 13.5px; font-weight: 700;
      }
      .cop-card-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 13px; }

      .cop-workbench { display: grid; grid-template-columns: minmax(0, 1.55fr) 365px; gap: 16px; align-items: start; }
      .cop-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }

      .cop-msg {
        padding: 11px 13px; border-radius: 13px; display: flex; flex-direction: column; gap: 6px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle);
        font-size: 12.5px; line-height: 1.58;
      }
      .cop-msg.user { background: rgba(14, 165, 233, 0.12); border-color: rgba(14, 165, 233, 0.35); }
      .cop-msg.assistant { border-left: 4px solid var(--accent-primary); }
      .cop-msg.error { border-left: 4px solid var(--status-crit); background: rgba(244, 63, 94, 0.08); }

      .cop-input, .cop-select, .cop-textarea {
        width: 100%; padding: 8px 11px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; outline: none; font-family: var(--font-sans);
      }
      .cop-textarea { min-height: 82px; resize: vertical; line-height: 1.5; }
      .cop-input:focus, .cop-select:focus, .cop-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.16);
      }

      .cop-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10px; font-weight: 750; font-family: var(--font-mono); white-space: nowrap;
      }
      .cop-b-ok   { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .cop-b-warn { background: rgba(245, 158, 11, 0.20); color: var(--status-warn); }
      .cop-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .cop-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .cop-b-ai   { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .cop-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .cop-mini-btn {
        display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 8px;
        border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary);
        font-size: 11.5px; font-weight: 650; cursor: pointer; white-space: nowrap;
      }
      .cop-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); }
      .cop-mini-btn.active { background: rgba(14, 165, 233, 0.16); border-color: var(--accent-primary); color: var(--accent-primary); }
      .cop-mini-btn.primary { background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff; border-color: transparent; }
      .cop-mini-btn.ok { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .cop-mini-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.42); color: var(--status-crit); }
      .cop-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .cop-slash-menu {
        display: flex; flex-direction: column; gap: 4px; padding: 8px; border-radius: 10px;
        background: var(--bg-surface); border: 1px solid var(--accent-primary);
        max-height: 165px; overflow-y: auto;
      }

      @media (max-width: 1040px) { .cop-workbench { grid-template-columns: 1fr; } }
      @media (max-width: 760px) {
        .cop-header { padding: 15px; }
        .cop-header h2 { font-size: 17px; }
        .cop-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .cop-grid-2 { grid-template-columns: 1fr; }
        .cop-drawer { max-width: 100vw; }
        .cop-fab-kbd { display: none; }
        .cop-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .cop-tabs::-webkit-scrollbar { display: none; }
        .cop-tab { flex-shrink: 0; white-space: nowrap; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     4. PERSISTENCE & LIVE TELEMETRY CONTEXT READER
     ------------------------------------------------------------------------ */
  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    let saved = null;
    if (window.OpsVault) {
      try { saved = await window.OpsVault.ns(VAULT_NS).get('copilot_state_v2'); } catch {}
    }
    if (!saved) {
      try { saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch {}
    }
    if (saved && typeof saved === 'object') {
      store.prefs = { ...store.prefs, ...(saved.prefs || {}) };
      if (Array.isArray(saved.macros) && saved.macros.length) store.macros = saved.macros;
      if (Array.isArray(saved.savedPlans)) store.savedPlans = saved.savedPlans.slice(0, 30);
      if (Array.isArray(saved.messages) && saved.messages.length) store.messages = saved.messages.slice(-40);
      if (saved.stats) store.stats = { ...store.stats, ...saved.stats };
    }
    ui.track = store.prefs.defaultTrack || 'internal';
    syncFabVisibility();
  }

  async function persist() {
    const payload = {
      prefs: store.prefs,
      macros: store.macros.slice(0, 40),
      savedPlans: store.savedPlans.slice(0, 30),
      messages: store.messages.slice(-30),
      stats: store.stats
    };
    try { localStorage.setItem(LS_KEY, JSON.stringify(payload)); } catch {}
    if (window.OpsVault) {
      try { await window.OpsVault.ns(VAULT_NS).set('copilot_state_v2', payload, { pinned: true }); } catch {}
    }
  }

  function detectActiveContext() {
    let mod = activeModuleMeta;
    try {
      const activeId = window.OpsModules?.getActiveId?.() || window.OpsModules?.activeId;
      if (activeId) {
        const hit = (window.OpsModules?.manifest || []).find((m) => m.id === activeId);
        if (hit) mod = { part: String(hit.part).padStart(2, '0'), id: hit.id, title: hit.name || hit.title || hit.id };
      }
    } catch {}
    if (!mod || mod === activeModuleMeta) {
      const tab = document.querySelector('.ws-tab.active, .mod-link.active, .tab-item.active, .nav-item.active');
      if (tab) {
        const txt = (tab.textContent || '').replace(/\s+/g, ' ').replace(/[✕×]$/, '').trim();
        const modId = tab.dataset?.tabId || tab.dataset?.modId || tab.dataset?.module || tab.dataset?.id || '';
        const hit = (window.OpsModules?.manifest || []).find((m) => m.id === modId || (txt && txt.includes(m.name || m.title || '')));
        if (hit) mod = { part: String(hit.part).padStart(2, '0'), id: hit.id, title: hit.name || hit.title || hit.id };
        else if (txt) mod = { part: '--', id: modId || 'active', title: txt };
      }
    }
    activeModuleMeta = mod;

    // Also inspect active video inside Part 45 Video Studio if open
    let activeVideoTitle = '';
    try {
      const curVid = window.OpsAcadPlayer?.getActiveVideo?.() || window.OpsAcadCore?.getActiveVideo?.() || window.OpsAcademy?.getCurrentVideo?.();
      if (curVid?.title && mod?.id === 'kb-video-academy') activeVideoTitle = curVid.title;
      else if (mod?.id === 'kb-video-academy') {
        const vidHeading = document.querySelector('.acd-meta-title, .acd-video-title, .acd-now-title');
        if (vidHeading) activeVideoTitle = (vidHeading.textContent || '').trim();
      }
    } catch {}

    return {
      module: mod,
      activeVideoTitle,
      readingLabel: activeVideoTitle
        ? `Video: ${activeVideoTitle}`
        : `Part ${mod.part}: ${mod.title}`
    };
  }

  function gatherCrossHubTelemetry() {
    const ctxInfo = detectActiveContext();
    const user = window.OpsModules?.getUser?.() || { name: 'Dayanidhi', role: 'lead' };
    const kbCount = (window.OpsKB?.list?.() || []).length;
    const allVideos = window.OpsAcadSync?.getAllVideos?.() || [];
    const watchedVideos = allVideos.filter((v) => v.isWatched).length;
    const keptVideos = allVideos.filter((v) => v.isKept).length;
    const syl = window.OpsAcadSyllabus?.computeOverallProgress?.() || { pct: 0, done: 0, total: 48 };
    const simAvg = window.OpsIncidentSim?.getReadinessAvg?.() ?? null;
    const drillHist = window.OpsDrills?.listHistory?.() || [];
    const qaSummary = window.OpsQA?.getSummary?.('ALL') || null;
    const busRisks = window.OpsCoaching?.getBusFactorRisks?.()?.risks?.length ?? 0;

    const aiCfg = window.OpsAI?.getConfig?.() || {};
    const activePid = aiCfg.activeProvider || 'gemini';
    const activeModel = aiCfg.customModelOverride || aiCfg.models?.[activePid] || 'gemini-3.8-flash';
    const aiLive = Boolean(window.OpsAI?.isLiveReady?.());

    return {
      activeModule: ctxInfo.module,
      readingLabel: ctxInfo.readingLabel,
      activeVideoTitle: ctxInfo.activeVideoTitle,
      user,
      kbCount,
      videosTotal: allVideos.length,
      videosWatched: watchedVideos,
      videosKept: keptVideos,
      syllabusDone: syl.done,
      syllabusTotal: syl.total || 48,
      syllabusPct: syl.pct || 0,
      simAvg,
      drillCount: drillHist.length,
      qaAvg: qaSummary?.avgScore ?? null,
      qaLowDim: qaSummary?.lowDim?.short || '',
      busRisks,
      aiProvider: activePid,
      aiModel: activeModel,
      aiLive
    };
  }

  /* ------------------------------------------------------------------------
     5. REAL STREAMING AI CALLER + SLASH COMMAND ROUTER (ZERO FAKE TEMPLATES)
     ------------------------------------------------------------------------ */
  function findModuleByQuery(q) {
    const clean = String(q || '').trim().toLowerCase();
    const list = window.OpsModules?.manifest || [];
    if (!clean || !list.length) return null;
    const num = clean.replace(/^part\s*/i, '');
    if (/^\d{1,2}$/.test(num)) {
      const padded = num.padStart(2, '0');
      const hit = list.find((m) => String(m.part).padStart(2, '0') === padded);
      if (hit) return hit;
    }
    return list.find((m) => String(m.id || '').toLowerCase().includes(clean) || String(m.name || m.title || '').toLowerCase().includes(clean)) || null;
  }

  function runRagLookup(query, track = 'internal', topK = 3) {
    if (!window.OpsRAG?.search || !query) return [];
    try {
      const hits = window.OpsRAG.search(query, { audience: track === 'customer' ? 'customer' : 'internal', topK, minScorePct: 18 }) || [];
      if (hits.length) store.stats.ragHits += hits.length;
      return hits.map((h) => ({
        docId: h.chunk.docId,
        title: h.chunk.title,
        scorePct: h.scorePct,
        moduleTarget: h.chunk.moduleTarget || 'kb-rag-copilot',
        snippet: h.chunk.text.replace(/\s+/g, ' ').slice(0, 180)
      }));
    } catch { return []; }
  }

  async function callLiveStreamingAI({ userPrompt, track, tel, citations, task = 'study_tutor', onChunk }) {
    const depth = DEPTH_PROFILES[store.prefs.depth] || DEPTH_PROFILES.balanced;
    const ctxLine = store.prefs.autoContext
      ? `ACTIVE CONTEXT: User=${tel.user.name} (${tel.user.role}), Currently Viewing="${tel.readingLabel}", Syllabus=${tel.syllabusPct}% (${tel.syllabusDone}/${tel.syllabusTotal}), Videos=${tel.videosWatched}/${tel.videosTotal}, Drills=${tel.drillCount}, SafetyTrack=${track === 'customer' ? 'TRACK B CUSTOMER-SAFE (ZERO CLI/JIRA/HOSTNAMES)' : 'TRACK A INTERNAL SRE'}.`
      : '';
    const ragLines = citations?.length
      ? `RETRIEVED OPSCOMMAND KNOWLEDGE:\n${citations.map((c, i) => `[${i + 1}] ${c.docId} (${c.title}): ${c.snippet}`).join('\n')}`
      : '';

    const systemPrompt = `You are the OpsCommand 360 AI Ops & Study Copilot — an expert ITIL v4 Foundation, Technical Product Support, and Site Reliability Engineering (SRE) mentor.
STYLE: ${depth.instruction}
${track === 'customer' ? 'STRICT GUARDRAIL: Customer-Safe Track B mode. Never include CLI commands, internal hostnames, cluster names, or Jira ticket IDs.' : ''}
Cite [1]/[2] when using retrieved knowledge. Be concise, concrete, and high-signal.`;

    const fullPrompt = [ctxLine, ragLines, `REQUEST:\n${userPrompt}`].filter(Boolean).join('\n\n');

    if (!window.OpsAI?.stream && !window.OpsAI?.ask) {
      return { ok: false, error: true, engine: 'ROUTER_MISSING', text: '⚠️ Part 03 AI Router (window.OpsAI) is not loaded.' };
    }
    const fn = window.OpsAI.stream || window.OpsAI.ask;
    return fn({ task, systemPrompt, prompt: fullPrompt, onChunk });
  }

  async function executeCopilotPrompt(rawInput, opts = {}) {
    const t0 = performance.now();
    const input = String(rawInput || '').trim();
    if (!input) return null;

    const track = opts.track || ui.track || 'internal';
    const tel = gatherCrossHubTelemetry();

    if (/^\/clear\b/i.test(input)) {
      store.messages = store.messages.slice(0, 1);
      await persist();
      return { cleared: true };
    }

    store.messages.push({
      id: 'U-' + Date.now().toString(36),
      role: 'user',
      track,
      at: new Date().toISOString(),
      text: input
    });
    store.stats.totalAsks++;
    store.stats.lastUsedAt = new Date().toISOString();

    const msgId = 'A-' + (Date.now() + 1).toString(36);
    const placeholder = {
      id: msgId,
      role: 'assistant',
      engine: 'STREAMING…',
      latencyMs: 0,
      track,
      citations: [],
      error: false,
      needsKey: false,
      leakWarning: false,
      at: new Date().toISOString(),
      text: '▌'
    };
    store.messages.push(placeholder);

    const updateLiveBubble = (liveText) => {
      placeholder.text = liveText;
      const drNode = drawerBackdropEl?.querySelector(`[data-msg-body="${msgId}"]`);
      if (drNode) {
        drNode.textContent = liveText;
        const feed = drawerBackdropEl.querySelector('#copDrFeed');
        if (feed) feed.scrollTop = feed.scrollHeight;
      }
      const pgNode = activeContainer?.querySelector(`[data-msg-body="${msgId}"]`);
      if (pgNode) {
        pgNode.textContent = liveText;
        const feed = activeContainer.querySelector('#copPgFeed');
        if (feed) feed.scrollTop = feed.scrollHeight;
      }
    };

    // 1. BUILT-IN INSTANT SLASH COMMANDS (Offline deterministic + AI hybrid)
    if (input.startsWith('/')) {
      store.stats.slashRuns++;
      const [cmdRaw, ...rest] = input.split(/\s+/);
      const cmd = cmdRaw.toLowerCase();
      const arg = rest.join(' ').trim();

      if (cmd === '/jump') {
        const target = findModuleByQuery(arg);
        placeholder.engine = 'SLASH ROUTER';
        placeholder.text = target
          ? `🚀 Opened Part ${target.part}: ${target.title || target.id} (${target.id}).`
          : `No module matched "${arg}". Try /jump 45, /jump 44, /jump 03, or /jump queue.`;
        if (target) window.OpsModules?.open?.(target.id);
      } else if (cmd === '/status') {
        placeholder.engine = 'LIVE TELEMETRY';
        placeholder.text = [
          `📡 OpsCommand 360 Live Pulse (${tel.user.name} • ${String(tel.user.role || 'lead').toUpperCase()}):`,
          `• Active Screen: ${tel.readingLabel}`,
          `• Live Free AI: ${tel.aiLive ? `⚡ ${tel.aiProvider.toUpperCase()} · ${tel.aiModel}` : '🔑 No Key Configured (Open BYOK Setup tab)'}`,
          `• 12-Week ITIL Syllabus: ${tel.syllabusPct}% (${tel.syllabusDone}/${tel.syllabusTotal} tasks)`,
          `• Video Studio: ${tel.videosWatched}/${tel.videosTotal} watched • ${tel.videosKept} permanently Kept`,
          `• Outage Sim & Drills: Sim ${tel.simAvg !== null ? tel.simAvg + '%' : 'Ready'} • ${tel.drillCount} graded runs | KBs: ${tel.kbCount}`
        ].join('\n');
      } else if (cmd === '/rag') {
        const qTerm = arg || tel.activeModule.title;
        placeholder.citations = runRagLookup(qTerm, track, 4);
        placeholder.engine = 'PART 42 RAG';
        placeholder.text = placeholder.citations.length
          ? `🧠 Part 42 RAG Matches (${track === 'customer' ? 'Track B' : 'Track A'}) for "${qTerm}":\n\n` +
            placeholder.citations.map((c, i) => `[${i + 1}] ${c.docId} — ${c.title} (${c.scorePct}%)\n    ${c.snippet}…`).join('\n')
          : `No RAG matches found for "${qTerm}" in ${track === 'customer' ? 'Track B' : 'Track A'}.`;
      } else if (cmd === '/deescalate') {
        const draft = arg || 'Please calm down, as per policy this is ENG-4419 and we have no ETA.';
        const ev = window.OpsDrills?.evaluateReply?.(draft);
        placeholder.engine = 'PART 44 GRADER';
        if (ev) {
          placeholder.leakWarning = ev.leakCount > 0;
          placeholder.text = [
            `🎭 Part 44 5-Signal De-Escalation Audit — Score: ${ev.total}/100 (${ev.verdict})`,
            ...ev.signals.map((s) => `• ${s.label}: ${s.pts}/${s.max}`),
            '',
            ev.tips.length ? `🎯 Fixes Needed:\n${ev.tips.map((t) => `- ${t}`).join('\n')}` : '✅ Clean executive tone & zero internal leaks!'
          ].join('\n');
        } else {
          placeholder.text = 'Part 44 De-Escalation Grader is not loaded.';
        }
      } else if (cmd === '/exec' || cmd === '/rca' || cmd === '/handover') {
        const map = {
          '/exec': `Rewrite these rough notes into a calm, empathetic, Track B customer-safe executive update under 120 words with explicit next ETA and zero CLI/Jira IDs:\n\n${arg || 'Mitigating webhook 504 latency via rollback, zero data loss, updating in 15 min.'}`,
          '/rca': `Create a blameless ITIL v4 5-Whys Root Cause Analysis and 3 preventative CAPA guardrails for:\n\n${arg || 'Recurring webhook HTTP 504 timeouts after deployment.'}`,
          '/handover': `Draft a crisp Follow-the-Sun shift handover briefing for ${tel.user.name} currently in "${tel.readingLabel}" with top 3 priorities and watch items.`
        };
        const aiRes = await callLiveStreamingAI({
          userPrompt: map[cmd],
          track: cmd === '/exec' ? 'customer' : track,
          tel,
          citations: [],
          task: cmd === '/exec' ? 'tone_rewrite' : 'handover',
          onChunk: (_d, full) => updateLiveBubble(full)
        });
        placeholder.text = aiRes.text;
        placeholder.engine = aiRes.engine || 'LIVE AI';
        placeholder.error = !aiRes.ok;
        placeholder.needsKey = aiRes.engine === 'NO_API_KEY' || aiRes.engine === 'OFFLINE_LOCKED';
      } else {
        placeholder.engine = 'SLASH HELP';
        placeholder.text = 'Built-in Slash Commands:\n' + SLASH_HELP.map((h) => `• ${h.cmd} — ${h.desc}`).join('\n');
      }
    } else {
      // 2. REAL STREAMING FREE-AI CONVERSATION + RAG GROUNDING
      placeholder.citations = runRagLookup(input, track, 2);
      const aiRes = await callLiveStreamingAI({
        userPrompt: input,
        track,
        tel,
        citations: placeholder.citations,
        task: track === 'customer' ? 'tone_rewrite' : 'study_tutor',
        onChunk: (_d, full) => updateLiveBubble(full)
      });
      placeholder.text = aiRes.text;
      placeholder.engine = aiRes.engine || 'LIVE AI';
      placeholder.error = !aiRes.ok;
      placeholder.needsKey = aiRes.engine === 'NO_API_KEY' || aiRes.engine === 'OFFLINE_LOCKED';
    }

    // Track B Leak Guard check on successful customer-safe output
    if (!placeholder.error && track === 'customer' && window.OpsKB?.scanPublicLeaks) {
      const leaks = window.OpsKB.scanPublicLeaks(placeholder.text) || [];
      if (leaks.length) {
        placeholder.leakWarning = true;
        placeholder.text += `\n\n⚠️ [TRACK B LEAK GUARD]: Detected ${leaks.length} internal pattern(s) (${leaks.map((l) => l.match).slice(0, 3).join(', ')}). Scrub before sharing externally.`;
      }
    }

    placeholder.latencyMs = Math.max(1, Math.round(performance.now() - t0));
    await persist();
    window.OpsGuard?.log?.('copilot:ask', `Copilot responded via ${placeholder.engine} (${placeholder.latencyMs}ms).`, placeholder.error ? 'warn' : 'info');
    return placeholder;
  }

  /* ------------------------------------------------------------------------
     6. GLOBAL SITE-WIDE HIGHLIGHT-TO-EXPLAIN ENGINE (ALL 50 MODULES)
     ------------------------------------------------------------------------ */
  function hideHighlightPill() {
    if (hlPillEl) { hlPillEl.remove(); hlPillEl = null; }
  }

  function closeHighlightPopover() {
    if (hlPopEl) { hlPopEl.remove(); hlPopEl = null; }
  }

  function showHighlightPill(text, rect) {
    hideHighlightPill();
    if (!store.prefs.highlightEnabled) return;
    ui.hlText = text;
    ui.hlRect = rect;

    hlPillEl = document.createElement('div');
    hlPillEl.className = 'cop-hl-pill';
    hlPillEl.setAttribute('data-ops-protected', '1');
    hlPillEl.innerHTML = `
      <span style="padding:0 4px;font-weight:800;color:#38bdf8;">✨ AI</span>
      <button type="button" class="cop-hl-btn primary" data-hl-act="plain">Plain English</button>
      <button type="button" class="cop-hl-btn" data-hl-act="failure">⚠️ Failure Mode</button>
      <button type="button" class="cop-hl-btn" data-hl-act="exam">🎓 Exam Trap</button>
      <button type="button" class="cop-hl-btn" data-hl-act="interview">🎯 Interview</button>
      <button type="button" class="cop-hl-btn" data-hl-act="chat">💬 Copilot</button>
    `;

    document.body.appendChild(hlPillEl);
    const pr = hlPillEl.getBoundingClientRect();
    const pad = 10;
    const top = rect.top - pr.height - 10 > pad ? rect.top - pr.height - 10 : Math.min(window.innerHeight - pr.height - pad, rect.bottom + 10);
    const left = Math.max(pad, Math.min(rect.left + rect.width / 2 - pr.width / 2, window.innerWidth - pr.width - pad));
    hlPillEl.style.top = `${Math.round(top)}px`;
    hlPillEl.style.left = `${Math.round(left)}px`;

    hlPillEl.querySelectorAll('[data-hl-act]').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        runHighlightAction(btn.dataset.hlAct, text, rect);
      });
    });
  }

  async function runHighlightAction(action, selectedText, rect) {
    hideHighlightPill();
    const snippet = String(selectedText || '').trim().slice(0, 420);
    if (!snippet) return;
    store.stats.highlightExplains++;

    if (action === 'chat') {
      await openDrawer(`Explain this in the context of what I am studying:\n"${snippet}"`);
      return;
    }

    const actionPrompts = {
      plain:     { label: '✨ Plain English Breakdown', prompt: `Explain this selected phrase in crystal-clear plain English (3–4 short bullets + 1 real-world analogy):\n\n"${snippet}"` },
      failure:   { label: '⚠️ Real Production Failure Mode', prompt: `Give a real-world enterprise production outage / failure mode tied to this concept, how an SRE detects it, and how to prevent it:\n\n"${snippet}"` },
      exam:      { label: '🎓 ITIL v4 Exam Trap & Distinction', prompt: `Explain how AXELOS ITIL v4 Foundation exams test this concept, the #1 wording trap students fall for, and a 1-line memory hook:\n\n"${snippet}"` },
      interview: { label: '🎯 Interview Answer Framing (STAR)', prompt: `Give me a crisp 45-second interview answer explaining this concept as a Technical Product Support Specialist / Team Lead:\n\n"${snippet}"` }
    };
    const meta = actionPrompts[action] || actionPrompts.plain;

    ui.hlActionLabel = meta.label;
    ui.hlBusy = true;
    ui.hlResultText = 'Streaming live AI explanation…';
    ui.hlEngine = 'STREAMING…';
    ui.hlError = false;
    renderHighlightPopover(snippet, rect);

    const tel = gatherCrossHubTelemetry();
    const res = await callLiveStreamingAI({
      userPrompt: meta.prompt,
      track: 'internal',
      tel,
      citations: [],
      task: 'study_tutor',
      onChunk: (_d, full) => {
        ui.hlResultText = full;
        const body = hlPopEl?.querySelector('#copHlBody');
        if (body) body.textContent = full;
      }
    });

    ui.hlBusy = false;
    ui.hlResultText = res.text;
    ui.hlEngine = res.engine || 'LIVE AI';
    ui.hlError = !res.ok;
    persist();
    renderHighlightPopover(snippet, rect);
  }

  function renderHighlightPopover(snippet, rect) {
    if (!hlPopEl) {
      hlPopEl = document.createElement('div');
      hlPopEl.className = 'cop-hl-pop';
      hlPopEl.setAttribute('role', 'dialog');
      hlPopEl.setAttribute('aria-label', 'Highlight to Explain');
      document.body.appendChild(hlPopEl);
    }

    const needsKey = ui.hlEngine === 'NO_API_KEY' || ui.hlEngine === 'OFFLINE_LOCKED';
    hlPopEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 13px;background:var(--bg-elevated);border-bottom:1px solid var(--border-subtle);">
        <div style="min-width:0;">
          <strong style="font-size:12.5px;display:block;">${esc(ui.hlActionLabel)}</strong>
          <span class="cop-badge ${ui.hlError ? 'cop-b-crit' : 'cop-b-ai'}" style="margin-top:2px;">${esc(ui.hlEngine)}</span>
        </div>
        <button type="button" class="cop-mini-btn" id="copHlCloseBtn">✕</button>
      </div>
      <div style="padding:8px 13px;background:rgba(14,165,233,0.08);border-bottom:1px solid var(--border-subtle);font-size:11.5px;color:var(--text-secondary);font-style:italic;">
        "${esc(snippet.slice(0, 140))}${snippet.length > 140 ? '…' : ''}"
      </div>
      <div id="copHlBody" style="padding:12px 14px;overflow-y:auto;font-size:12.5px;line-height:1.58;white-space:pre-wrap;flex:1;">${esc(ui.hlResultText)}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:9px 12px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);">
        ${needsKey
          ? `<button type="button" class="cop-mini-btn primary" id="copHlByokBtn">🔑 Open Free BYOK Setup</button>`
          : `<button type="button" class="cop-mini-btn" id="copHlCopyBtn">📋 Copy</button>
             <button type="button" class="cop-mini-btn ok" id="copHlSaveBtn">📌 Save Note</button>
             <button type="button" class="cop-mini-btn primary" id="copHlDiscussBtn">💬 Discuss in Copilot →</button>`}
      </div>
    `;

    // Position safely inside viewport
    const pr = hlPopEl.getBoundingClientRect();
    const pad = 14;
    const baseTop = rect ? rect.bottom + 10 : window.innerHeight / 2 - pr.height / 2;
    const baseLeft = rect ? rect.left : window.innerWidth / 2 - pr.width / 2;
    const top = Math.max(pad, Math.min(baseTop, window.innerHeight - pr.height - pad));
    const left = Math.max(pad, Math.min(baseLeft, window.innerWidth - pr.width - pad));
    hlPopEl.style.top = `${Math.round(top)}px`;
    hlPopEl.style.left = `${Math.round(left)}px`;

    hlPopEl.querySelector('#copHlCloseBtn')?.addEventListener('click', closeHighlightPopover);
    hlPopEl.querySelector('#copHlCopyBtn')?.addEventListener('click', () => navigator.clipboard?.writeText(ui.hlResultText));
    hlPopEl.querySelector('#copHlSaveBtn')?.addEventListener('click', async () => {
      store.savedPlans.unshift({
        id: 'HL-' + Date.now().toString(36).toUpperCase().slice(-4),
        at: new Date().toISOString(),
        title: `${ui.hlActionLabel}: ${snippet.slice(0, 42)}`,
        goal: 'Highlight Note',
        minutes: 0,
        text: `Selected: "${snippet}"\n\n${ui.hlResultText}`
      });
      await persist();
      const btn = hlPopEl?.querySelector('#copHlSaveBtn');
      if (btn) btn.textContent = '✓ Saved!';
    });
    hlPopEl.querySelector('#copHlByokBtn')?.addEventListener('click', () => {
      closeHighlightPopover();
      openDrawer('', 'byok');
    });
    hlPopEl.querySelector('#copHlDiscussBtn')?.addEventListener('click', () => {
      const carry = `Continuing from "${snippet.slice(0, 90)}":\nGive me a follow-up scenario or question to test my mastery.`;
      closeHighlightPopover();
      openDrawer(carry, 'tutor');
    });
  }

  /* ------------------------------------------------------------------------
     7. STUDY & OPS COACH AI GENERATOR
     ------------------------------------------------------------------------ */
  async function generateStudyCoachPlan(kind = 'plan') {
    const tel = gatherCrossHubTelemetry();
    const goalMeta = STUDY_GOALS[store.prefs.studyGoal] || STUDY_GOALS.balanced;
    const mins = Number(store.prefs.timeBudget || 45);

    ui.coachBusy = true;
    ui.coachPlanText = 'Generating your live personalized plan…';
    ui.coachMeta = 'STREAMING…';
    renderDrawer();

    const prompt = kind === 'howto'
      ? `Create a concise, high-impact "How to Study OpsCommand 360 Effectively" active-recall playbook tailored for ${tel.user.name} using our 3-step loop: (1) Watch/Read in Part 45 Video Studio + Highlight-to-Explain, (2) Apply in Part 43 Outage Sim / Part 47 Automator, (3) Timed Recall in Part 44 ITIL & De-Escalation Lab. Keep it under 220 words with exact bullet steps.`
      : `Build a structured, minute-by-minute ${mins}-minute study & hands-on practice schedule for ${tel.user.name} right now.
Goal: ${goalMeta.label}.
Live Progress: Currently on "${tel.readingLabel}", 12-Week Syllabus=${tel.syllabusPct}% (${tel.syllabusDone}/${tel.syllabusTotal}), Videos=${tel.videosWatched}/${tel.videosTotal} (${tel.videosKept} Kept), Outage Sim Avg=${tel.simAvg !== null ? tel.simAvg + '%' : 'Not started'}, ITIL Drills=${tel.drillCount}.
Break the ${mins} minutes into 3 concrete time-boxed blocks referencing exact OpsCommand 360 modules (Part 45, Part 43, Part 44, Part 41, Part 47) and end with 1 quick recall check.`;

    const res = await callLiveStreamingAI({
      userPrompt: prompt,
      track: 'internal',
      tel,
      citations: [],
      task: 'study_tutor',
      onChunk: (_d, full) => {
        ui.coachPlanText = full;
        const box = drawerBackdropEl?.querySelector('#copCoachOutBox');
        if (box) box.textContent = full;
      }
    });

    ui.coachBusy = false;
    ui.coachPlanText = res.text;
    ui.coachMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : res.engine;
    renderDrawer();
  }

  /* ------------------------------------------------------------------------
     8. FLOATING LAUNCHER FAB & 3-TAB SLIDE-OVER DRAWER
     ------------------------------------------------------------------------ */
  function syncFabVisibility() {
    if (!fabEl) return;
    fabEl.style.display = store.prefs.fabVisible ? 'inline-flex' : 'none';
    fabEl.classList.toggle('left', store.prefs.fabSide === 'left');
  }

  function ensureFloatingFab() {
    injectStyles();
    if (fabEl && document.body.contains(fabEl)) {
      syncFabVisibility();
      return;
    }
    fabEl = document.createElement('button');
    fabEl.type = 'button';
    fabEl.id = 'opsFloatingCopilotFab';
    fabEl.dataset.opsSvgFixed = '1';
    fabEl.className = `cop-fab ${store.prefs.fabSide === 'left' ? 'left' : ''}`;
    fabEl.title = 'Open AI Ops & Study Copilot (Alt + A)';
    fabEl.innerHTML = `
      <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/></svg></span>
      <span>AI Copilot</span>
      <span class="cop-fab-kbd">Alt+A</span>
    `;
    fabEl.addEventListener('click', () => toggleDrawer());
    document.body.appendChild(fabEl);
    syncFabVisibility();
  }

  function closeDrawer() {
    ui.drawerOpen = false;
    if (drawerBackdropEl) {
      drawerBackdropEl.remove();
      drawerBackdropEl = null;
    }
  }

  async function openDrawer(initialPrompt = '', targetTab = '') {
    await hydrate();
    injectStyles();
    ui.drawerOpen = true;
    if (targetTab) ui.drawerTab = targetTab;
    if (initialPrompt) {
      ui.drawerTab = 'tutor';
      ui.drawerInputDraft = initialPrompt;
    }
    renderDrawer();
    if (ui.drawerTab === 'tutor') {
      setTimeout(() => drawerBackdropEl?.querySelector('#copDrInput')?.focus(), 40);
    }
  }

  function toggleDrawer() {
    if (ui.drawerOpen) closeDrawer();
    else openDrawer();
  }

  function renderMessageListHtml(messages, idPrefix) {
    return messages.map((m) => `
      <div class="cop-msg ${m.role} ${m.error ? 'error' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-family:var(--font-mono);font-size:10px;color:var(--text-muted);">
          <span>
            <strong>${m.role === 'user' ? '👤 YOU' : '✨ AI COPILOT'}</strong>
            ${m.engine ? `<span class="cop-badge ${m.error ? 'cop-b-crit' : 'cop-b-ai'}" style="margin-left:5px;font-size:9.5px;padding:1px 6px;">${esc(m.engine)}${m.latencyMs ? ` • ${m.latencyMs}ms` : ''}</span>` : ''}
            ${m.track === 'customer' ? '<span class="cop-badge cop-b-ok" style="margin-left:4px;font-size:9.5px;padding:1px 6px;">TRACK B</span>' : ''}
            ${m.leakWarning ? '<span class="cop-badge cop-b-crit" style="margin-left:4px;font-size:9.5px;padding:1px 6px;">⚠️ LEAK</span>' : ''}
          </span>
          <span>${new Date(m.at).toLocaleTimeString()}</span>
        </div>

        <div data-msg-body="${esc(m.id)}" style="white-space:pre-wrap;word-break:break-word;">${esc(m.text)}</div>

        ${m.needsKey ? `
          <div style="padding-top:4px;">
            <button type="button" class="cop-mini-btn primary" data-${idPrefix}-open-byok="1">🔑 Open Free BYOK Setup (Gemini / Groq)</button>
          </div>
        ` : ''}

        ${m.citations?.length ? `
          <div style="display:flex;flex-wrap:wrap;gap:5px;padding-top:2px;">
            ${m.citations.map((c, idx) => `
              <button type="button" class="cop-mini-btn" style="padding:2px 7px;font-size:10px;" data-${idPrefix}-jump="${esc(c.moduleTarget)}" title="${esc(c.title)}">
                📚 [${idx + 1}] ${esc(c.docId)} (${c.scorePct}%)
              </button>
            `).join('')}
          </div>
        ` : ''}

        ${m.role === 'assistant' && m.id !== 'COP-WELCOME' && !m.error ? `
          <div style="display:flex;justify-content:flex-end;gap:5px;">
            <button type="button" class="cop-mini-btn" style="padding:2px 8px;font-size:10px;" data-${idPrefix}-copy="${esc(m.id)}">📋 Copy</button>
          </div>
        ` : ''}
      </div>
    `).join('');
  }

  function renderDrawerTutorTab(tel) {
    const showSlash = ui.drawerInputDraft.trim().startsWith('/');
    return `
      <!-- TRACK & QUICK SLASH STRIP -->
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 14px;border-bottom:1px solid var(--border-subtle);flex-wrap:wrap;">
        <div style="display:flex;gap:4px;">
          <button type="button" class="cop-mini-btn ${ui.track === 'internal' ? 'active' : ''}" style="padding:2px 8px;font-size:10.5px;" data-dr-track="internal">Track A (SRE)</button>
          <button type="button" class="cop-mini-btn ${ui.track === 'customer' ? 'active' : ''}" style="padding:2px 8px;font-size:10.5px;" data-dr-track="customer">Track B (Safe)</button>
        </div>
        <div style="display:flex;gap:4px;">
          <button type="button" class="cop-mini-btn" style="padding:2px 7px;font-size:10.5px;" data-dr-cmd="/status">📡 /status</button>
          <button type="button" class="cop-mini-btn" style="padding:2px 7px;font-size:10.5px;" id="copDrClearBtn">↺ Clear</button>
        </div>
      </div>

      <div class="cop-drawer-scroll" id="copDrFeed">
        ${renderMessageListHtml(store.messages, 'dr')}
      </div>

      <div class="cop-drawer-foot">
        <!-- 4 ONE-CLICK SMART CHIPS (MATCHING becomeaipm.in) -->
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
          <button type="button" class="cop-mini-btn" style="font-size:11px;justify-content:flex-start;" data-dr-chip="Explain '${esc(tel.readingLabel)}' simply in plain English with a clear analogy.">✨ Explain this simply</button>
          <button type="button" class="cop-mini-btn" style="font-size:11px;justify-content:flex-start;" data-dr-chip="Give me a tough ITIL v4 / Technical Support interview question on '${esc(tel.readingLabel)}' with a 5-point rubric.">🎯 Interview Question</button>
          <button type="button" class="cop-mini-btn" style="font-size:11px;justify-content:flex-start;" data-dr-chip="Walk me through a real production failure mode & SRE mitigation related to '${esc(tel.readingLabel)}'.">⚠️ Real Failure Mode</button>
          <button type="button" class="cop-mini-btn" style="font-size:11px;justify-content:flex-start;" id="copDrGotoCoachChip">🧭 What &amp; How to Study Next</button>
        </div>

        ${showSlash ? `
          <div class="cop-slash-menu">
            ${SLASH_HELP.map((s) => `
              <button type="button" class="cop-mini-btn" style="justify-content:space-between;width:100%;font-size:11px;" data-dr-slash-pick="${esc(s.cmd.split(' ')[0])} ">
                <strong style="font-family:var(--font-mono);color:var(--accent-primary);">${esc(s.cmd)}</strong>
                <span style="color:var(--text-secondary);font-weight:500;overflow:hidden;text-overflow:ellipsis;">${esc(s.desc)}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div style="display:flex;gap:7px;">
          <input type="text" id="copDrInput" class="cop-input" style="flex:1;" value="${esc(ui.drawerInputDraft)}" placeholder='Ask about this screen, confusing jargon, or type "/"...' ${ui.busy ? 'disabled' : ''} />
          <button type="button" class="cop-mini-btn primary" id="copDrSendBtn" ${ui.busy ? 'disabled' : ''}>${ui.busy ? '⏳' : 'Send ↑'}</button>
        </div>
      </div>
    `;
  }

  function renderDrawerCoachTab(tel) {
    const goalMeta = STUDY_GOALS[store.prefs.studyGoal] || STUDY_GOALS.balanced;
    const mins = Number(store.prefs.timeBudget || 45);
    return `
      <div class="cop-drawer-scroll">
        <!-- LIVE TELEMETRY STRIP -->
        <div class="cop-section-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:10.5px;letter-spacing:0.06em;color:var(--accent-primary);font-family:var(--font-mono);">YOUR LIVE OPSCOMMAND TELEMETRY</strong>
            <span class="cop-badge cop-b-info">AUTO-SYNCED</span>
          </div>
          <div class="cop-tel-grid">
            <div class="cop-tel-box">
              <div style="font-size:9.5px;color:var(--text-muted);font-weight:700;">12-WK SYLLABUS</div>
              <strong style="font-size:16px;display:block;margin:2px 0;">${tel.syllabusDone}/${tel.syllabusTotal}</strong>
              <span style="font-size:10.5px;color:var(--text-secondary);">${tel.syllabusPct}% done</span>
            </div>
            <div class="cop-tel-box">
              <div style="font-size:9.5px;color:var(--text-muted);font-weight:700;">VIDEO STUDIO</div>
              <strong style="font-size:16px;display:block;margin:2px 0;">${tel.videosWatched}/${tel.videosTotal || 60}</strong>
              <span style="font-size:10.5px;color:var(--text-secondary);">${tel.videosKept} Kept</span>
            </div>
            <div class="cop-tel-box">
              <div style="font-size:9.5px;color:var(--text-muted);font-weight:700;">SIM &amp; DRILLS</div>
              <strong style="font-size:16px;display:block;margin:2px 0;">${tel.simAvg !== null ? `${tel.simAvg}%` : `${tel.drillCount}x`}</strong>
              <span style="font-size:10.5px;color:var(--text-secondary);">${tel.drillCount} graded</span>
            </div>
          </div>
        </div>

        <!-- RECOMMENDED 3-STEP LOOP -->
        <div class="cop-section-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:10.5px;letter-spacing:0.06em;color:var(--accent-primary);font-family:var(--font-mono);">RECOMMENDED 3-STEP LOOP RIGHT NOW</strong>
            <span class="cop-badge cop-b-ai">1-CLICK JUMP</span>
          </div>

          <div style="display:grid;grid-template-columns:1.25fr 0.95fr;gap:8px;">
            <div>
              <label style="display:block;font-size:10.5px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">Study / Ops Goal</label>
              <select id="copCoachGoalSel" class="cop-select" style="padding:6px 8px;font-size:11.5px;">
                ${Object.entries(STUDY_GOALS).map(([k, v]) => `<option value="${k}" ${store.prefs.studyGoal === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:10.5px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">Today's Time Budget</label>
              <select id="copCoachTimeSel" class="cop-select" style="padding:6px 8px;font-size:11.5px;">
                <option value="20" ${mins === 20 ? 'selected' : ''}>20 min (Quick Sprint)</option>
                <option value="45" ${mins === 45 ? 'selected' : ''}>45 min (Standard Block)</option>
                <option value="90" ${mins === 90 ? 'selected' : ''}>90 min (Deep Mastery)</option>
              </select>
            </div>
          </div>

          ${goalMeta.steps.map((st, idx) => `
            <div class="cop-step-card">
              <span class="cop-step-num">${idx + 1}</span>
              <div style="flex:1;min-width:0;">
                <div style="font-family:var(--font-mono);font-size:9.5px;font-weight:800;color:var(--accent-primary);">${esc(st.tag)}</div>
                <strong style="font-size:12.5px;display:block;margin:2px 0;">${esc(st.title)}</strong>
                <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.42;margin-bottom:7px;">${esc(st.desc)}</div>
                <button type="button" class="cop-mini-btn primary" style="padding:4px 10px;font-size:11px;" data-dr-jump="${esc(st.target)}">${esc(st.btn)}</button>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- AI STUDY COACH PLAN GENERATOR -->
        <div class="cop-section-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:10.5px;letter-spacing:0.06em;color:var(--accent-primary);font-family:var(--font-mono);">AI STUDY COACH ("WHAT &amp; HOW TO STUDY")</strong>
            <span class="cop-badge cop-b-ok">${esc(ui.coachMeta || 'ON DEMAND')}</span>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="cop-mini-btn primary" id="copGenPlanBtn" ${ui.coachBusy ? 'disabled' : ''}>${ui.coachBusy ? '⏳ Streaming…' : `✨ Generate ${mins}-Min Plan`}</button>
            <button type="button" class="cop-mini-btn" id="copHowToBtn" ${ui.coachBusy ? 'disabled' : ''}>📖 How to Study This Site</button>
          </div>
          <div id="copCoachOutBox" style="padding:11px 12px;border-radius:10px;background:var(--bg-surface);border:1px solid rgba(16,185,129,0.4);font-size:12px;line-height:1.55;white-space:pre-wrap;min-height:74px;">
            ${esc(ui.coachPlanText || `Click "Generate ${mins}-Min Plan" for a live AI-tailored schedule built from your real OpsCommand 360 progress, or click "How to Study This Site".`)}
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="cop-mini-btn ok" id="copSavePlanBtn" ${!ui.coachPlanText ? 'disabled' : ''}>📌 + Save Plan to Vault</button>
            <button type="button" class="cop-mini-btn" id="copDiscussPlanBtn" ${!ui.coachPlanText ? 'disabled' : ''}>💬 Discuss in AI Chat</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderDrawerByokTab() {
    const ai = window.OpsAI;
    const cfg = ai?.getConfig?.() || { activeProvider: 'gemini', keys: {}, models: {}, customModelOverride: '' };
    const providers = ai?.providers || {};
    const pid = cfg.activeProvider || 'gemini';
    const prov = providers[pid] || { id: 'gemini', short: 'Gemini', name: 'Google Gemini (Free Tier)', keyUrl: 'https://aistudio.google.com/app/apikey', keyHint: 'Free key from Google AI Studio.' };
    const modelOpts = ai?.getModelOptions?.(pid) || [{ id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' }];
    const activeModel = cfg.models?.[pid] || prov.defaultModel || 'gemini-3.8-flash';

    return `
      <div class="cop-drawer-scroll">
        <div class="cop-section-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:10.5px;letter-spacing:0.06em;color:var(--accent-primary);font-family:var(--font-mono);">1. CHOOSE FREE AI PROVIDER (BYOK)</strong>
            <span class="cop-badge cop-b-info">LOCAL ONLY</span>
          </div>

          <div class="cop-prov-grid">
            ${Object.values(providers).map((p) => {
              const saved = p.id === 'ollama' || Boolean(String(cfg.keys?.[p.id] || '').trim());
              return `
                <button type="button" class="cop-prov-btn ${pid === p.id ? 'active' : ''}" data-byok-prov="${esc(p.id)}">
                  <strong style="font-size:12.5px;">${esc(p.short)}</strong>
                  <span style="font-size:10.5px;color:${saved ? 'var(--status-ok)' : 'var(--text-muted)'};font-weight:700;">
                    ${p.id === 'ollama' ? '● Local PC' : saved ? '● Key Saved' : '○ Free Key'}
                  </span>
                </button>
              `;
            }).join('')}
          </div>

          ${pid !== 'ollama' ? `
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <label style="font-size:11.5px;font-weight:700;color:var(--text-secondary);">${esc(prov.short)} API Key</label>
                <a href="${esc(prov.keyUrl)}" target="_blank" rel="noopener" style="font-size:11px;font-weight:700;color:var(--accent-primary);">Get Free Key ↗</a>
              </div>
              <div style="display:flex;gap:6px;">
                <input type="${ui.byokShowKey ? 'text' : 'password'}" id="copByokKeyInp" class="cop-input" style="flex:1;font-family:var(--font-mono);" value="${esc(cfg.keys?.[pid] || '')}" placeholder="Paste fresh free ${esc(prov.short)} key..." autocomplete="off" />
                <button type="button" class="cop-mini-btn" id="copByokEyeBtn">${ui.byokShowKey ? '🙈' : '👁️'}</button>
              </div>
              <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">${esc(prov.keyHint || '')}</div>
            </div>
          ` : ''}

          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <label style="font-size:11.5px;font-weight:700;color:var(--text-secondary);">Model Selection</label>
              <button type="button" class="cop-mini-btn" style="padding:2px 8px;font-size:10.5px;" id="copByokFetchBtn" ${ui.byokFetching ? 'disabled' : ''}>
                ${ui.byokFetching ? '⏳ Fetching…' : '🔄 Fetch Live Models'}
              </button>
            </div>
            <select id="copByokModelSel" class="cop-select">
              ${modelOpts.map((m) => `<option value="${esc(m.id)}" ${activeModel === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
              ${!modelOpts.some((m) => m.id === activeModel) ? `<option value="${esc(activeModel)}" selected>${esc(activeModel)}</option>` : ''}
            </select>
          </div>

          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Optional Custom Model ID Override</label>
            <input type="text" id="copByokOverrideInp" class="cop-input" style="font-family:var(--font-mono);" value="${esc(cfg.customModelOverride || '')}" placeholder="e.g. gemini-3.8-flash or llama-3.3-70b-versatile" />
          </div>

          <div style="display:flex;gap:7px;flex-wrap:wrap;">
            <button type="button" class="cop-mini-btn primary" id="copByokTestBtn" ${ui.byokTesting ? 'disabled' : ''}>${ui.byokTesting ? '⏳ Testing…' : '⚡ Save & Test Live Connection'}</button>
            ${pid !== 'ollama' ? `<button type="button" class="cop-mini-btn danger" id="copByokClearBtn">Clear Key</button>` : ''}
          </div>

          ${ui.byokFeedback || cfg.lastTest ? `
            <div style="padding:9px 11px;border-radius:10px;background:${(ui.byokFeedback || cfg.lastTest).ok ? 'rgba(16,185,129,0.12)' : 'rgba(244,63,94,0.12)'};border:1px solid ${(ui.byokFeedback || cfg.lastTest).ok ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'};font-size:11.5px;line-height:1.45;">
              ${(ui.byokFeedback || cfg.lastTest).ok
                ? `✅ <strong>Live Connected:</strong> <code>${esc((ui.byokFeedback || cfg.lastTest).provider)}/${esc((ui.byokFeedback || cfg.lastTest).model)}</code> (${(ui.byokFeedback || cfg.lastTest).latencyMs}ms).`
                : `❌ <strong>Not Connected:</strong> ${esc((ui.byokFeedback || cfg.lastTest).error || 'Check key / model')}`}
            </div>
          ` : ''}
        </div>

        <!-- LEARNING STYLE & HIGHLIGHT-TO-EXPLAIN -->
        <div class="cop-section-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:10.5px;letter-spacing:0.06em;color:var(--accent-primary);font-family:var(--font-mono);">2. LEARNING STYLE &amp; HIGHLIGHT POPUPS</strong>
            <span class="cop-badge cop-b-ai">PERSONALIZE</span>
          </div>
          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Default Explanation Depth</label>
            <select id="copDepthSel" class="cop-select">
              ${Object.entries(DEPTH_PROFILES).map(([k, v]) => `<option value="${k}" ${store.prefs.depth === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
            </select>
          </div>
          <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:10px;background:var(--bg-surface);border:1px solid var(--border-subtle);cursor:pointer;font-size:12px;">
            <span><strong>Highlight-to-Explain Floating Pill</strong><br/><span style="font-size:11px;color:var(--text-muted);">Show instant AI Explain pill whenever you select any word or sentence on the site.</span></span>
            <input type="checkbox" id="copByokHlChk" ${store.prefs.highlightEnabled ? 'checked' : ''} />
          </label>
        </div>

        <div style="padding:10px 12px;border-radius:11px;background:rgba(16,185,129,0.09);border:1px solid rgba(16,185,129,0.32);font-size:11px;color:var(--text-secondary);line-height:1.48;">
          <strong>Privacy Guarantee:</strong> Your free API keys stay strictly inside this browser's <code>localStorage</code> and are sent only to Google Gemini / Groq Cloud when you ask a question. Auto-failover protects you automatically if one free quota hits 429.
        </div>
      </div>
    `;
  }

  function renderDrawer() {
    if (!ui.drawerOpen) return;
    if (!drawerBackdropEl) {
      drawerBackdropEl = document.createElement('div');
      drawerBackdropEl.className = 'cop-backdrop';
      drawerBackdropEl.addEventListener('click', (e) => {
        if (e.target === drawerBackdropEl) closeDrawer();
      });
      document.body.appendChild(drawerBackdropEl);
    }

    const tel = gatherCrossHubTelemetry();
    const shortModel = tel.aiLive
      ? (tel.aiModel.length > 20 ? tel.aiModel.slice(0, 19) + '…' : tel.aiModel)
      : 'Setup Free Key';

    drawerBackdropEl.innerHTML = `
      <aside class="cop-drawer" role="dialog" aria-label="AI Ops and Study Copilot">
        <!-- HEADER -->
        <div class="cop-drawer-head">
          <div style="display:flex;align-items:center;gap:9px;min-width:0;">
            <span style="width:32px;height:32px;border-radius:10px;background:linear-gradient(135deg,#4f46e5,#0ea5e9);color:#fff;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/></svg>
            </span>
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <strong style="font-size:14.5px;">AI Ops &amp; Study Copilot</strong>
                <button type="button" class="cop-badge ${tel.aiLive ? 'cop-b-ok' : 'cop-b-warn'}" style="border:none;cursor:pointer;" id="copDrModelBadge" title="Configure Free AI Provider">${esc(shortModel)}</button>
              </div>
              <span style="font-size:10.5px;color:var(--text-muted);">Free BYOK Tutor • Highlight-to-Explain • Study Coach</span>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0;">
            <button type="button" class="cop-mini-btn" id="copDrOpenFullBtn" title="Open Full Part 46 Command Deck">⤢</button>
            <button type="button" class="cop-mini-btn primary" id="copDrCloseBtn" aria-label="Close Copilot">✕</button>
          </div>
        </div>

        <!-- 3-TAB BAR -->
        <div class="cop-drawer-tabs">
          <button type="button" class="cop-dtab ${ui.drawerTab === 'tutor' ? 'active' : ''}" data-dr-tab="tutor">💬 AI Tutor</button>
          <button type="button" class="cop-dtab ${ui.drawerTab === 'coach' ? 'active' : ''}" data-dr-tab="coach">🧭 Study Coach</button>
          <button type="button" class="cop-dtab ${ui.drawerTab === 'byok' ? 'active' : ''}" data-dr-tab="byok">🔑 BYOK Setup</button>
        </div>

        <!-- LIVE CONTEXT & HIGHLIGHT TOGGLE BAR -->
        <div class="cop-drawer-ctx">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            Reading: <strong>${esc(tel.readingLabel)}</strong>
          </span>
          <button type="button" class="cop-mini-btn ${store.prefs.highlightEnabled ? 'ok' : ''}" style="padding:2px 9px;font-size:10.5px;flex-shrink:0;" id="copDrHlToggleBtn">
            ✨ Highlight: ${store.prefs.highlightEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        ${ui.drawerTab === 'tutor' ? renderDrawerTutorTab(tel) : ''}
        ${ui.drawerTab === 'coach' ? renderDrawerCoachTab(tel) : ''}
        ${ui.drawerTab === 'byok'  ? renderDrawerByokTab() : ''}
      </aside>
    `;

    wireDrawerEvents();
  }

  function wireDrawerEvents() {
    if (!drawerBackdropEl) return;
    const q = (id) => drawerBackdropEl.querySelector(`#${id}`);

    q('copDrCloseBtn')?.addEventListener('click', closeDrawer);
    q('copDrModelBadge')?.addEventListener('click', () => { ui.drawerTab = 'byok'; renderDrawer(); });
    q('copDrOpenFullBtn')?.addEventListener('click', () => { closeDrawer(); window.OpsModules?.open?.(MODULE_ID); });

    drawerBackdropEl.querySelectorAll('[data-dr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.drawerTab = btn.dataset.drTab; renderDrawer(); });
    });

    q('copDrHlToggleBtn')?.addEventListener('click', async () => {
      store.prefs.highlightEnabled = !store.prefs.highlightEnabled;
      if (!store.prefs.highlightEnabled) { hideHighlightPill(); closeHighlightPopover(); }
      await persist();
      renderDrawer();
    });

    // TUTOR TAB EVENTS
    if (ui.drawerTab === 'tutor') {
      const feed = q('copDrFeed');
      if (feed) feed.scrollTop = feed.scrollHeight;

      drawerBackdropEl.querySelectorAll('[data-dr-track]').forEach((btn) => {
        btn.addEventListener('click', () => { ui.track = btn.dataset.drTrack; renderDrawer(); });
      });

      q('copDrClearBtn')?.addEventListener('click', async () => {
        store.messages = store.messages.slice(0, 1);
        await persist();
        renderDrawer();
      });

      q('copDrGotoCoachChip')?.addEventListener('click', () => {
        ui.drawerTab = 'coach';
        renderDrawer();
      });

      const submitDrawer = async (raw, overrideTrack = null) => {
        const txt = String(raw || '').trim();
        if (!txt || ui.busy) return;
        ui.drawerInputDraft = '';
        ui.busy = true;
        renderDrawer();
        await executeCopilotPrompt(txt, { track: overrideTrack || ui.track });
        ui.busy = false;
        renderDrawer();
        if (activeContainer) renderPageUI(activeCtx);
      };

      q('copDrInput')?.addEventListener('input', (e) => {
        const prevSlash = ui.drawerInputDraft.trim().startsWith('/');
        ui.drawerInputDraft = e.target.value;
        if (prevSlash !== ui.drawerInputDraft.trim().startsWith('/')) {
          const pos = e.target.selectionStart;
          renderDrawer();
          const inp = drawerBackdropEl?.querySelector('#copDrInput');
          if (inp) { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch {} }
        }
      });
      q('copDrInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submitDrawer(e.target.value); }
      });
      q('copDrSendBtn')?.addEventListener('click', () => submitDrawer(q('copDrInput')?.value || ui.drawerInputDraft));

      drawerBackdropEl.querySelectorAll('[data-dr-cmd]').forEach((b) => b.addEventListener('click', () => submitDrawer(b.dataset.drCmd)));
      drawerBackdropEl.querySelectorAll('[data-dr-chip]').forEach((b) => b.addEventListener('click', () => submitDrawer(b.dataset.drChip)));
      drawerBackdropEl.querySelectorAll('[data-dr-slash-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          ui.drawerInputDraft = b.dataset.drSlashPick;
          renderDrawer();
          drawerBackdropEl?.querySelector('#copDrInput')?.focus();
        });
      });
      drawerBackdropEl.querySelectorAll('[data-dr-open-byok]').forEach((b) => {
        b.addEventListener('click', () => { ui.drawerTab = 'byok'; renderDrawer(); });
      });
      drawerBackdropEl.querySelectorAll('[data-dr-copy]').forEach((b) => {
        b.addEventListener('click', () => {
          const hit = store.messages.find((m) => m.id === b.dataset.drCopy);
          if (hit) navigator.clipboard?.writeText(hit.text);
        });
      });
    }

    // COACH TAB EVENTS
    if (ui.drawerTab === 'coach') {
      q('copCoachGoalSel')?.addEventListener('change', async (e) => {
        store.prefs.studyGoal = e.target.value;
        await persist();
        renderDrawer();
      });
      q('copCoachTimeSel')?.addEventListener('change', async (e) => {
        store.prefs.timeBudget = Number(e.target.value || 45);
        await persist();
        renderDrawer();
      });
      q('copGenPlanBtn')?.addEventListener('click', () => generateStudyCoachPlan('plan'));
      q('copHowToBtn')?.addEventListener('click', () => generateStudyCoachPlan('howto'));
      q('copSavePlanBtn')?.addEventListener('click', async () => {
        if (!ui.coachPlanText) return;
        store.savedPlans.unshift({
          id: 'PLN-' + Date.now().toString(36).toUpperCase().slice(-4),
          at: new Date().toISOString(),
          title: `${store.prefs.timeBudget}-Min Study Plan (${STUDY_GOALS[store.prefs.studyGoal]?.label || 'Custom'})`,
          goal: store.prefs.studyGoal,
          minutes: store.prefs.timeBudget,
          text: ui.coachPlanText
        });
        await persist();
        const btn = q('copSavePlanBtn');
        if (btn) btn.textContent = '✓ Saved to Vault!';
      });
      q('copDiscussPlanBtn')?.addEventListener('click', () => {
        if (!ui.coachPlanText) return;
        ui.drawerTab = 'tutor';
        ui.drawerInputDraft = 'Let us start Block 1 of my study plan — quiz me on the first key concept!';
        renderDrawer();
      });
    }

    // BYOK TAB EVENTS
    if (ui.drawerTab === 'byok') {
      drawerBackdropEl.querySelectorAll('[data-byok-prov]').forEach((b) => {
        b.addEventListener('click', () => {
          window.OpsAI?.setConfig?.({ activeProvider: b.dataset.byokProv, customModelOverride: '' });
          ui.byokFeedback = null;
          renderDrawer();
        });
      });
      q('copByokEyeBtn')?.addEventListener('click', () => {
        ui.byokShowKey = !ui.byokShowKey;
        const inp = q('copByokKeyInp');
        const eye = q('copByokEyeBtn');
        if (inp) inp.type = ui.byokShowKey ? 'text' : 'password';
        if (eye) eye.textContent = ui.byokShowKey ? '🙈' : '👁️';
      });

      const saveByokFields = () => {
        const cfg = window.OpsAI?.getConfig?.() || { activeProvider: 'gemini', keys: {}, models: {} };
        const pid = cfg.activeProvider || 'gemini';
        const keyVal = q('copByokKeyInp') ? q('copByokKeyInp').value.trim() : (cfg.keys?.[pid] || '');
        const modVal = q('copByokModelSel') ? q('copByokModelSel').value : cfg.models?.[pid];
        const ovVal = q('copByokOverrideInp') ? q('copByokOverrideInp').value.trim() : '';
        window.OpsAI?.saveProviderKey?.(pid, keyVal, modVal);
        window.OpsAI?.setConfig?.({ customModelOverride: ovVal });
      };

      q('copByokModelSel')?.addEventListener('change', () => { saveByokFields(); renderDrawer(); });

      q('copByokFetchBtn')?.addEventListener('click', async () => {
        saveByokFields();
        ui.byokFetching = true;
        renderDrawer();
        try {
          const cfg = window.OpsAI.getConfig();
          const list = await window.OpsAI.fetchLiveModels(cfg.activeProvider);
          ui.byokFeedback = { ok: true, provider: cfg.activeProvider, model: `${list.length} live models loaded`, latencyMs: 1 };
        } catch (err) {
          ui.byokFeedback = { ok: false, error: err.message };
        }
        ui.byokFetching = false;
        renderDrawer();
      });

      q('copByokTestBtn')?.addEventListener('click', async () => {
        saveByokFields();
        ui.byokTesting = true;
        renderDrawer();
        const res = await window.OpsAI?.testConnection?.();
        ui.byokTesting = false;
        ui.byokFeedback = res;
        renderDrawer();
        if (activeContainer) renderPageUI(activeCtx);
      });

      q('copByokClearBtn')?.addEventListener('click', () => {
        const cfg = window.OpsAI?.getConfig?.();
        if (cfg) window.OpsAI.saveProviderKey(cfg.activeProvider, '');
        ui.byokFeedback = null;
        renderDrawer();
      });

      q('copDepthSel')?.addEventListener('change', async (e) => {
        store.prefs.depth = e.target.value;
        await persist();
      });
      q('copByokHlChk')?.addEventListener('change', async (e) => {
        store.prefs.highlightEnabled = e.target.checked;
        await persist();
        renderDrawer();
      });
    }

    // Shared 1-click jump handler
    drawerBackdropEl.querySelectorAll('[data-dr-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeDrawer();
        window.OpsModules?.open?.(btn.dataset.drJump);
      });
    });
  }

  /* ------------------------------------------------------------------------
     9. GLOBAL HOTKEYS & HIGHLIGHT-TO-EXPLAIN SELECTION LISTENERS
     ------------------------------------------------------------------------ */
  function wireGlobalListeners() {
    if (globalListenersWired) return;
    globalListenersWired = true;

    document.addEventListener('keydown', (e) => {
      const authGate = document.getElementById('authGate');
      if (authGate && !authGate.hidden) return;
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'a') {
        if (!store.prefs.hotkeyEnabled) return;
        e.preventDefault();
        toggleDrawer();
      } else if (e.key === 'Escape') {
        if (hlPopEl) closeHighlightPopover();
        else if (hlPillEl) hideHighlightPill();
        else if (ui.drawerOpen) {
          e.stopPropagation();
          closeDrawer();
        }
      }
    });

    // Site-wide Highlight-to-Explain detector (mouse + touch)
    const handleSelectionCheck = (e) => {
      const authGate = document.getElementById('authGate');
      if ((authGate && !authGate.hidden) || !store.prefs.highlightEnabled) return;
      if (e.target?.closest?.('.cop-hl-pill, .cop-hl-pop, input, textarea, select, [contenteditable="true"]')) return;
      setTimeout(() => {
        const sel = window.getSelection?.();
        const txt = String(sel?.toString() || '').replace(/\s+/g, ' ').trim();
        if (txt.length < 4 || txt.length > 450) {
          hideHighlightPill();
          return;
        }
        try {
          const range = sel.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            showHighlightPill(txt, rect);
          }
        } catch {}
      }, 30);
    };

    document.addEventListener('mouseup', handleSelectionCheck);
    document.addEventListener('touchend', handleSelectionCheck, { passive: true });

    document.addEventListener('pointerdown', (e) => {
      if (hlPillEl && !hlPillEl.contains(e.target)) hideHighlightPill();
      if (hlPopEl && !hlPopEl.contains(e.target)) closeHighlightPopover();
    }, true);

    document.addEventListener('scroll', () => hideHighlightPill(), true);
  }

  /* ------------------------------------------------------------------------
     10. FULL-PAGE PART 46 COMMAND DECK RENDERER
     ------------------------------------------------------------------------ */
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

  function exportTranscript(format = 'md') {
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      downloadFile(JSON.stringify(store, null, 2), `ops360-copilot-${stamp}.json`, 'application/json');
      return;
    }
    const md = [
      `# OpsCommand 360 — AI Ops & Study Copilot Export`,
      `**Generated:** ${new Date().toLocaleString()} | **Queries:** ${store.stats.totalAsks} | **Highlights Explained:** ${store.stats.highlightExplains}`,
      '',
      ...store.messages.map((m) => `### ${m.role === 'user' ? '👤 User' : `✨ Copilot (${m.engine || 'AI'})`} — ${new Date(m.at).toLocaleTimeString()}\n${m.text}\n`)
    ].join('\n');
    downloadFile(md, `ops360-copilot-${stamp}.md`, 'text/markdown');
  }

  async function renderPageUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    const tel = gatherCrossHubTelemetry();

    activeContainer.innerHTML = `
      <div class="cop-wrap">
        <section class="cop-header">
          <div>
            <h2>
              ✨ AI Ops &amp; Study Copilot (Alt + A)
              <span class="cop-badge ${tel.aiLive ? 'cop-b-ok' : 'cop-b-warn'}">${tel.aiLive ? `⚡ LIVE • ${esc(tel.aiProvider.toUpperCase())}: ${esc(tel.aiModel)}` : '🔑 CONFIGURE FREE KEY'}</span>
              <span class="cop-badge cop-b-info">HIGHLIGHT: ${store.prefs.highlightEnabled ? 'ON' : 'OFF'}</span>
            </h2>
            <p>Real streaming free-tier AI tutor (<strong>Gemini &amp; Groq</strong>), site-wide <strong>Highlight-to-Explain</strong> across all 50 modules, and live <strong>Study &amp; Ops Coach</strong>.</p>
          </div>
          <div class="cop-toolbar">
            <button type="button" class="btn-secondary" id="copOpenByokBtn">🔑 Free BYOK Setup</button>
            <button type="button" class="btn-secondary" id="copOpenCoachBtn">🧭 Study Coach</button>
            <button type="button" class="btn-secondary" id="copExportMdBtn">⬇ Export .md</button>
            <button type="button" class="btn-primary" id="copLaunchDrawerBtn">✨ Open Copilot Drawer (Alt+A)</button>
          </div>
        </section>

        <section class="cop-stats">
          <div class="cop-stat">
            <div class="cop-stat-lbl">Live Free AI Engine</div>
            <div class="cop-stat-val" style="font-size:16px;margin-top:7px;color:${tel.aiLive ? 'var(--status-ok)' : 'var(--status-warn)'};">
              ${tel.aiLive ? `${esc(tel.aiProvider.toUpperCase())} · ${esc(tel.aiModel)}` : 'No Key Saved'}
            </div>
            <div class="cop-stat-sub">Real SSE streaming • Zero fake templates</div>
          </div>
          <div class="cop-stat">
            <div class="cop-stat-lbl">Copilot &amp; Highlights</div>
            <div class="cop-stat-val" style="color:var(--accent-primary);">${store.stats.totalAsks} / ${store.stats.highlightExplains}</div>
            <div class="cop-stat-sub">Chat asks • Highlight-to-Explain runs</div>
          </div>
          <div class="cop-stat">
            <div class="cop-stat-lbl">Saved Study Plans &amp; Notes</div>
            <div class="cop-stat-val">${store.savedPlans.length}</div>
            <div class="cop-stat-sub">Persisted in Part 02 OpsVault</div>
          </div>
          <div class="cop-stat">
            <div class="cop-stat-lbl">Prompt Macros Vault</div>
            <div class="cop-stat-val">${store.macros.length}</div>
            <div class="cop-stat-sub">${tel.kbCount} Dual-Track SOPs grounded</div>
          </div>
        </section>

        <div class="cop-tabs">
          <button type="button" class="cop-tab ${ui.pageTab === 'workspace' ? 'active' : ''}" data-cop-tab="workspace">💬 Live Streaming Workspace</button>
          <button type="button" class="cop-tab ${ui.pageTab === 'macros' ? 'active' : ''}" data-cop-tab="macros">⚡ Prompt Macros (${store.macros.length})</button>
          <button type="button" class="cop-tab ${ui.pageTab === 'plans' ? 'active' : ''}" data-cop-tab="plans">📌 Saved Plans &amp; Highlights (${store.savedPlans.length})</button>
          <button type="button" class="cop-tab ${ui.pageTab === 'settings' ? 'active' : ''}" data-cop-tab="settings">⚙️ Highlight, Hotkey &amp; FAB</button>
        </div>

        ${ui.pageTab === 'workspace' ? renderPageWorkspace(tel) : ''}
        ${ui.pageTab === 'macros' ? renderPageMacros() : ''}
        ${ui.pageTab === 'plans' ? renderPageSavedPlans() : ''}
        ${ui.pageTab === 'settings' ? renderPageSettings() : ''}
      </div>
    `;

    wirePageEvents(ctx);
  }

  function renderPageWorkspace(tel) {
    return `
      <div class="cop-workbench">
        <section class="cop-card">
          <div class="cop-card-head">
            <span>💬 Live Free-AI Copilot Thread (Real Streaming)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <button type="button" class="cop-mini-btn ${ui.track === 'internal' ? 'active' : ''}" data-pg-track="internal">Track A (SRE)</button>
              <button type="button" class="cop-mini-btn ${ui.track === 'customer' ? 'active' : ''}" data-pg-track="customer">Track B (Safe)</button>
              <button type="button" class="cop-mini-btn" id="copClearChatBtn">↺ Clear</button>
            </div>
          </div>
          <div class="cop-card-body">
            <div id="copPgFeed" style="display:flex;flex-direction:column;gap:10px;max-height:440px;overflow-y:auto;padding-right:3px;">
              ${renderMessageListHtml(store.messages, 'pg')}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <input type="text" id="copPgInput" class="cop-input" style="flex:1;min-width:220px;" value="${esc(ui.inputDraft)}" placeholder='Ask Gemini/Groq anything or run /status, /rag, /exec, /jump 45...' ${ui.busy ? 'disabled' : ''} />
              <button type="button" class="btn-primary" id="copPgSendBtn" ${ui.busy ? 'disabled' : ''}>${ui.busy ? '⏳ Streaming…' : '⚡ Ask Live AI'}</button>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${SLASH_HELP.slice(0, 6).map((s) => `<button type="button" class="cop-mini-btn" data-pg-slash="${esc(s.cmd.split(' ')[0])}">${esc(s.cmd)}</button>`).join('')}
            </div>
          </div>
        </section>

        <div style="display:flex;flex-direction:column;gap:14px;">
          <section class="cop-card">
            <div class="cop-card-head">
              <span>✨ Try Highlight-to-Explain Right Here</span>
              <span class="cop-badge ${store.prefs.highlightEnabled ? 'cop-b-ok' : 'cop-b-muted'}">${store.prefs.highlightEnabled ? 'ACTIVE' : 'OFF'}</span>
            </div>
            <div class="cop-card-body" style="font-size:12.5px;line-height:1.58;color:var(--text-secondary);">
              Highlight any technical phrase below with your mouse or finger to test the floating AI popup immediately:
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);color:var(--text-primary);border:1px dashed var(--accent-primary);">
                In ITIL v4, <strong>Service Value Co-Creation</strong> separates <strong>Incident Management</strong> (restoring service fast) from <strong>Problem Management</strong> (eliminating root cause via KEDB &amp; CAPA) while protecting <strong>SLO Error Budgets</strong>.
              </div>
            </div>
          </section>

          <section class="cop-card">
            <div class="cop-card-head"><span>⚡ 1-Click Prompt Macros</span><span class="cop-badge cop-b-info">Live AI</span></div>
            <div class="cop-card-body" style="gap:7px;">
              ${store.macros.slice(0, 6).map((m) => `
                <button type="button" class="cop-mini-btn" style="justify-content:space-between;width:100%;padding:8px 10px;text-align:left;" data-pg-run-macro="${esc(m.id)}">
                  <span style="overflow:hidden;text-overflow:ellipsis;">${esc(m.title)}</span>
                  <span class="cop-badge ${m.track === 'customer' ? 'cop-b-ok' : 'cop-b-muted'}" style="font-size:9px;">${m.track === 'customer' ? 'Track B' : 'Track A'}</span>
                </button>
              `).join('')}
            </div>
          </section>
        </div>
      </div>
    `;
  }

  function renderPageMacros() {
    return `
      <div class="cop-grid-2">
        <section class="cop-card">
          <div class="cop-card-head"><span>➕ Create Custom Prompt Macro</span><span class="cop-badge cop-b-ai">OpsVault</span></div>
          <div class="cop-card-body">
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Macro Title *</label>
              <input type="text" id="copMacTitle" class="cop-input" value="${esc(ui.mTitle)}" placeholder="e.g. CISO Security CVE Attestation Email" />
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Category</label>
                <input type="text" id="copMacCat" class="cop-input" value="${esc(ui.mCat)}" />
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Safety Track</label>
                <select id="copMacTrack" class="cop-select">
                  <option value="customer" ${ui.mTrack === 'customer' ? 'selected' : ''}>Track B (Customer-Safe)</option>
                  <option value="internal" ${ui.mTrack === 'internal' ? 'selected' : ''}>Track A (Internal SRE)</option>
                </select>
              </div>
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Prompt Instructions *</label>
              <textarea id="copMacPrompt" class="cop-textarea" placeholder="Write the reusable instruction sent to Gemini/Groq...">${esc(ui.mPrompt)}</textarea>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button type="button" class="btn-primary" id="copSaveMacroBtn">+ Save Macro</button>
            </div>
          </div>
        </section>

        <section class="cop-card">
          <div class="cop-card-head">
            <span>📚 Saved Prompt Macros (${store.macros.length})</span>
            <button type="button" class="cop-mini-btn" id="copResetMacrosBtn">↺ Restore Defaults</button>
          </div>
          <div class="cop-card-body" style="max-height:430px;overflow-y:auto;gap:9px;">
            ${store.macros.map((m) => `
              <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:13px;">${esc(m.title)}</strong>
                  <div style="display:flex;gap:4px;">
                    <span class="cop-badge ${m.track === 'customer' ? 'cop-b-ok' : 'cop-b-info'}">${m.track === 'customer' ? 'Track B' : 'Track A'}</span>
                    <button type="button" class="cop-mini-btn primary" style="padding:2px 8px;font-size:10.5px;" data-pg-run-macro="${esc(m.id)}">▶ Run</button>
                    <button type="button" class="cop-mini-btn" style="padding:2px 6px;font-size:10.5px;" data-del-macro="${esc(m.id)}">🗑</button>
                  </div>
                </div>
                <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.45;">${esc(m.prompt)}</div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function renderPageSavedPlans() {
    return `
      <section class="cop-card">
        <div class="cop-card-head">
          <span>📌 Saved Study Coach Plans &amp; Highlight Notes (${store.savedPlans.length})</span>
          ${store.savedPlans.length ? `<button type="button" class="cop-mini-btn danger" id="copClearPlansBtn">🗑 Clear All</button>` : ''}
        </div>
        <div class="cop-card-body">
          ${store.savedPlans.length ? store.savedPlans.map((p) => `
            <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:7px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong>${esc(p.title)}</strong>
                <div style="display:flex;gap:5px;align-items:center;">
                  <span style="font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);">${new Date(p.at).toLocaleString()}</span>
                  <button type="button" class="cop-mini-btn" data-copy-plan="${esc(p.id)}">📋 Copy</button>
                  <button type="button" class="cop-mini-btn danger" data-del-plan="${esc(p.id)}">🗑</button>
                </div>
              </div>
              <div style="font-size:12px;line-height:1.55;white-space:pre-wrap;color:var(--text-secondary);">${esc(p.text)}</div>
            </div>
          `).join('') : `<div style="text-align:center;padding:30px;color:var(--text-muted);font-size:13px;">No saved plans or highlight notes yet. Generate a plan in <strong>🧭 Study Coach</strong> or click <strong>📌 Save Note</strong> in any Highlight-to-Explain popup.</div>`}
        </div>
      </section>
    `;
  }

  function renderPageSettings() {
    return `
      <div class="cop-grid-2">
        <section class="cop-card">
          <div class="cop-card-head"><span>⚙️ Global Copilot &amp; Highlight Controls</span><span class="cop-badge cop-b-ok">Persisted</span></div>
          <div class="cop-card-body">
            <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-elevated);cursor:pointer;">
              <span><strong>Global Highlight-to-Explain Pill</strong><br/><span style="font-size:11.5px;color:var(--text-muted);">Select any text across all 50 modules for instant free-AI explanations.</span></span>
              <input type="checkbox" id="copSetHl" ${store.prefs.highlightEnabled ? 'checked' : ''} />
            </label>
            <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-elevated);cursor:pointer;">
              <span><strong>Show Floating Launcher Pill</strong><br/><span style="font-size:11.5px;color:var(--text-muted);">Displays the persistent ✨ AI Copilot pill above Feature Guide.</span></span>
              <input type="checkbox" id="copSetFabVis" ${store.prefs.fabVisible ? 'checked' : ''} />
            </label>
            <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-elevated);cursor:pointer;">
              <span><strong>Enable Global <code>Alt + A</code> Shortcut</strong></span>
              <input type="checkbox" id="copSetHotkey" ${store.prefs.hotkeyEnabled ? 'checked' : ''} />
            </label>
            <div>
              <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Default Explanation Depth</label>
              <select id="copSetDepth" class="cop-select">
                ${Object.entries(DEPTH_PROFILES).map(([k, v]) => `<option value="${k}" ${store.prefs.depth === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
              </select>
            </div>
          </div>
        </section>

        <section class="cop-card">
          <div class="cop-card-head"><span>⌨️ Built-In Slash Commands</span><span class="cop-badge cop-b-info">Instant</span></div>
          <div class="cop-card-body" style="gap:7px;">
            ${SLASH_HELP.map((s) => `
              <div style="display:flex;justify-content:space-between;gap:10px;padding:8px 11px;border-radius:9px;background:var(--bg-elevated);font-size:12px;">
                <code style="color:var(--accent-primary);font-weight:700;">${esc(s.cmd)}</code>
                <span style="color:var(--text-secondary);text-align:right;">${esc(s.desc)}</span>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function wirePageEvents(ctx) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    activeContainer.querySelectorAll('[data-cop-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.pageTab = b.dataset.copTab; renderPageUI(ctx); });
    });

    q('copLaunchDrawerBtn')?.addEventListener('click', () => openDrawer('', 'tutor'));
    q('copOpenCoachBtn')?.addEventListener('click', () => openDrawer('', 'coach'));
    q('copOpenByokBtn')?.addEventListener('click', () => openDrawer('', 'byok'));
    q('copExportMdBtn')?.addEventListener('click', () => { exportTranscript('md'); ctx.toast('⬇ Exported Copilot transcript (.md).'); });

    activeContainer.querySelectorAll('[data-pg-track]').forEach((b) => {
      b.addEventListener('click', () => { ui.track = b.dataset.pgTrack; renderPageUI(ctx); });
    });

    q('copClearChatBtn')?.addEventListener('click', async () => {
      store.messages = store.messages.slice(0, 1);
      await persist();
      renderPageUI(ctx);
    });

    const sendPageAsk = async (raw, overrideTrack = null) => {
      const txt = String(raw || '').trim();
      if (!txt || ui.busy) return;
      ui.inputDraft = '';
      ui.busy = true;
      renderPageUI(ctx);
      await executeCopilotPrompt(txt, { track: overrideTrack || ui.track });
      ui.busy = false;
      renderPageUI(ctx);
      const feed = activeContainer?.querySelector('#copPgFeed');
      if (feed) feed.scrollTop = feed.scrollHeight;
    };

    q('copPgInput')?.addEventListener('input', (e) => { ui.inputDraft = e.target.value; });
    q('copPgInput')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendPageAsk(e.target.value); } });
    q('copPgSendBtn')?.addEventListener('click', () => sendPageAsk(q('copPgInput')?.value || ui.inputDraft));

    activeContainer.querySelectorAll('[data-pg-slash]').forEach((b) => {
      b.addEventListener('click', () => {
        const cmd = b.dataset.pgSlash;
        if (cmd === '/status' || cmd === '/handover') sendPageAsk(cmd);
        else { ui.inputDraft = `${cmd} `; renderPageUI(ctx).then(() => activeContainer?.querySelector('#copPgInput')?.focus()); }
      });
    });

    activeContainer.querySelectorAll('[data-pg-run-macro]').forEach((b) => {
      b.addEventListener('click', () => {
        const mac = store.macros.find((m) => m.id === b.dataset.pgRunMacro);
        if (!mac) return;
        ui.pageTab = 'workspace';
        sendPageAsk(mac.prompt, mac.track);
      });
    });

    activeContainer.querySelectorAll('[data-pg-open-byok]').forEach((b) => {
      b.addEventListener('click', () => openDrawer('', 'byok'));
    });
    activeContainer.querySelectorAll('[data-pg-jump]').forEach((b) => {
      b.addEventListener('click', () => window.OpsModules?.open?.(b.dataset.pgJump));
    });
    activeContainer.querySelectorAll('[data-pg-copy]').forEach((b) => {
      b.addEventListener('click', () => {
        const hit = store.messages.find((m) => m.id === b.dataset.pgCopy);
        if (hit) { navigator.clipboard?.writeText(hit.text); ctx.toast('📋 Copied answer.'); }
      });
    });

    // Macros tab
    q('copMacTitle')?.addEventListener('input', (e) => { ui.mTitle = e.target.value; });
    q('copMacCat')?.addEventListener('input', (e) => { ui.mCat = e.target.value; });
    q('copMacTrack')?.addEventListener('change', (e) => { ui.mTrack = e.target.value; });
    q('copMacPrompt')?.addEventListener('input', (e) => { ui.mPrompt = e.target.value; });

    q('copSaveMacroBtn')?.addEventListener('click', async () => {
      const title = (q('copMacTitle')?.value || '').trim();
      const prompt = (q('copMacPrompt')?.value || '').trim();
      if (!title || !prompt) { ctx.toast('Title and Prompt Instructions are required.'); return; }
      store.macros.unshift({
        id: 'MAC-' + Date.now().toString(36).toUpperCase().slice(-4),
        title, category: (q('copMacCat')?.value || 'Custom').trim(), track: q('copMacTrack')?.value || 'customer', prompt
      });
      ui.mTitle = ''; ui.mPrompt = '';
      await persist();
      ctx.toast(`⚡ Saved custom macro "${title}"!`);
      renderPageUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-macro]').forEach((b) => {
      b.addEventListener('click', async () => {
        store.macros = store.macros.filter((m) => m.id !== b.dataset.delMacro);
        await persist();
        renderPageUI(ctx);
      });
    });
    q('copResetMacrosBtn')?.addEventListener('click', async () => {
      store.macros = buildDefaultMacros();
      await persist();
      renderPageUI(ctx);
    });

    // Saved Plans tab
    q('copClearPlansBtn')?.addEventListener('click', async () => {
      store.savedPlans = [];
      await persist();
      renderPageUI(ctx);
    });
    activeContainer.querySelectorAll('[data-copy-plan]').forEach((b) => {
      b.addEventListener('click', () => {
        const hit = store.savedPlans.find((p) => p.id === b.dataset.copyPlan);
        if (hit) { navigator.clipboard?.writeText(hit.text); ctx.toast('📋 Copied saved note.'); }
      });
    });
    activeContainer.querySelectorAll('[data-del-plan]').forEach((b) => {
      b.addEventListener('click', async () => {
        store.savedPlans = store.savedPlans.filter((p) => p.id !== b.dataset.delPlan);
        await persist();
        renderPageUI(ctx);
      });
    });

    // Settings tab
    q('copSetHl')?.addEventListener('change', async (e) => { store.prefs.highlightEnabled = e.target.checked; await persist(); renderPageUI(ctx); });
    q('copSetFabVis')?.addEventListener('change', async (e) => { store.prefs.fabVisible = e.target.checked; syncFabVisibility(); await persist(); });
    q('copSetHotkey')?.addEventListener('change', async (e) => { store.prefs.hotkeyEnabled = e.target.checked; await persist(); });
    q('copSetDepth')?.addEventListener('change', async (e) => { store.prefs.depth = e.target.value; await persist(); });

    const feed = q('copPgFeed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  /* ------------------------------------------------------------------------
     11. GLOBAL API EXPOSURE & BOOTSTRAP
     ------------------------------------------------------------------------ */
  const OpsCopilot = {
    version: '2.0-study-coach',
    open: (prompt = '', tab = 'tutor') => openDrawer(prompt, tab),
    openTab: (tab) => openDrawer('', tab),
    close: closeDrawer,
    toggle: toggleDrawer,
    ask: executeCopilotPrompt,
    explainSelection: (text, action = 'plain') => runHighlightAction(action, text, null),
    getTelemetry: gatherCrossHubTelemetry,
    listMacros: () => store.macros.slice(),
    setHighlightEnabled(v) { store.prefs.highlightEnabled = Boolean(v); persist(); },
    setFabVisible(v) { store.prefs.fabVisible = Boolean(v); syncFabVisibility(); persist(); }
  };
  window.OpsCopilot = OpsCopilot;

  function bootGlobalCopilot() {
    hydrate().then(() => {
      ensureFloatingFab();
      wireGlobalListeners();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootGlobalCopilot);
  else bootGlobalCopilot();

  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      ensureFloatingFab();
      wireGlobalListeners();
      activeContainer = container;
      activeCtx = ctx;
      renderPageUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();