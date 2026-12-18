/* ==========================================================================
   PART 01 (v1.2): OpsCommand 360 — Core Shell, Multi-User Auth Gate & Loader
   File: js/itil-core.js
   Accounts:
     - Dayanidhi (pass: bhavna) -> Team Lead, Specialist, Exec
     - Misba     (pass: bhavna) -> Product Support Specialist ONLY
     - Bhavana   (pass: bhavna) -> Product Support Specialist ONLY
   ========================================================================== */
(function () {
  'use strict';

  const USER_ACCOUNTS = [
    {
      id: 'dayanidhi',
      aliases: ['dayanidhi'],
      displayName: 'Dayanidhi',
      avatar: 'D',
      title: 'Product Support Specialist & Team Lead',
      pass: 'bhavna',
      defaultRole: 'lead',
      allowedRoles: ['lead', 'specialist', 'exec']
    },
    {
      id: 'misba',
      aliases: ['misba', 'sayed misba', 'sayed misba rizvi'],
      displayName: 'Misba',
      avatar: 'M',
      title: 'Product Support Specialist',
      pass: 'bhavna',
      defaultRole: 'specialist',
      allowedRoles: ['specialist']
    },
    {
      id: 'bhavana',
      aliases: ['bhavana', 'bhavna'],
      displayName: 'Bhavana',
      avatar: 'B',
      title: 'Product Support Specialist',
      pass: 'bhavna',
      defaultRole: 'specialist',
      allowedRoles: ['specialist']
    }
  ];

  const AUTH_KEYS = {
    sessionKey: 'ops360_auth_session_v1',
    themeKey: 'ops360_theme_v1',
    roleKey: 'ops360_role_v1'
  };

  function findAccount(username) {
    const clean = String(username || '').trim().toLowerCase();
    if (!clean) return null;
    return USER_ACCOUNTS.find((acc) => acc.id === clean || acc.aliases.includes(clean)) || null;
  }

  const OPS_HUBS = [
    { id: 'hub1', name: 'Core OS & Live Sync', icon: '⚙️', range: '01–06' },
    { id: 'hub2', name: 'ITIL v4 Ticketing Engine', icon: '🎫', range: '07–15' },
    { id: 'hub3', name: 'Datadog Observability', icon: '📈', range: '16–23' },
    { id: 'hub4', name: 'Problem, Change & CVE', icon: '🛡️', range: '24–29' },
    { id: 'hub5', name: 'CMDB & Asset Intel', icon: '🗺️', range: '30–33' },
    { id: 'hub6', name: 'Team Lead Command', icon: '👥', range: '34–40' },
    { id: 'hub7', name: 'AI Knowledge & Labs', icon: '🧠', range: '41–45' },
    { id: 'hub8', name: 'Copilot & Automations', icon: '⚡', range: '46–50' }
  ];

  const OPS_MANIFEST = [
    { part: '01', id: 'ops-home', file: 'itil-core.js', hub: 'hub1', icon: '◆', name: 'Master Shell & Control Deck', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Central router, multi-tab shell, Ctrl+K launcher, and 50-module health grid.' },
    { part: '02', id: 'itil-vault-db', file: 'itil-vault-db.js', hub: 'hub1', icon: '💾', name: 'Unified Vault & Gist Sync', ai: false, roles: ['specialist', 'lead'], desc: 'IndexedDB storage manager, JSON backup/merge, and private GitHub Gist cross-device sync.' },
    { part: '03', id: 'itil-ai-router', file: 'itil-ai-router.js', hub: 'hub1', icon: '🤖', name: 'Universal BYOK AI Gateway', ai: true, roles: ['specialist', 'lead'], desc: 'OpenAI/Gemini/Claude/OpenRouter/Ollama router with zero-key local heuristic fallback.' },
    { part: '04', id: 'itil-live-feeds', file: 'itil-live-feeds.js', hub: 'hub1', icon: '📡', name: 'Public Telemetry & Outage Sync', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Live Statuspage JSON & RSS aggregator (Datadog, Salesforce Trust, GitHub, Cloudflare, OpenAI, NVD).' },
    { part: '05', id: 'itil-rbac-guard', file: 'itil-rbac-guard.js', hub: 'hub1', icon: '🔐', name: 'RBAC, PII Scrubber & Audit Log', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Automated PII/API-key redactor before AI calls, session policies, and ITIL audit trails.' },
    { part: '06', id: 'itil-diagnostics', file: 'itil-diagnostics.js', hub: 'hub1', icon: '🩺', name: '60-Module QA & Self-Healing', ai: false, roles: ['lead'], desc: 'Zero-regression diagnostic runner checking all 60 modules, EventBus latency, and storage.' },

    { part: '07', id: 'itil-ticket-queue', file: 'itil-ticket-queue.js', hub: 'hub2', icon: '🎫', name: 'Omnichannel Multi-Queue Board', ai: true, roles: ['specialist', 'lead'], desc: 'Salesforce & ITIL P0–P4 Kanban/Table ticketing board, parent-child linking & CSV import.' },
    { part: '08', id: 'itil-ticket-studio', file: 'itil-ticket-studio.js', hub: 'hub2', icon: '🔎', name: 'Deep Ticket Inspector Studio', ai: true, roles: ['specialist', 'lead'], desc: 'Salesforce Service Console view: Chatter/public replies, CMDB links & 1-click L3 escalation.' },
    { part: '09', id: 'itil-ai-triage', file: 'itil-ai-triage.js', hub: 'hub2', icon: '✨', name: 'AI Auto-Classifier & Clusterer', ai: true, roles: ['specialist', 'lead'], desc: 'Automatic intent/priority tagging, churn risk scoring & duplicate outage clustering.' },
    { part: '10', id: 'itil-sla-engine', file: 'itil-sla-engine.js', hub: 'hub2', icon: '⏱️', name: 'Real-Time SLA / OLA Matrix', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Salesforce Entitlements & Milestones countdown timers & AI Breach-Probability alerts.' },
    { part: '11', id: 'itil-macro-forge', file: 'itil-macro-forge.js', hub: 'hub2', icon: '📝', name: 'Smart Macros & Tone Rewriter', ai: true, roles: ['specialist', 'lead'], desc: 'Salesforce Quick Text templates, merge fields & AI Empathy/De-escalation rewriter.' },
    { part: '12', id: 'itil-service-catalog', file: 'itil-service-catalog.js', hub: 'hub2', icon: '📋', name: 'Service Request & Approvals', ai: true, roles: ['specialist', 'lead'], desc: 'Structured ITIL intake forms, manager approval gates & fulfillment checklists.' },
    { part: '13', id: 'itil-repro-sandbox', file: 'itil-repro-sandbox.js', hub: 'hub2', icon: '🐞', name: 'Bug Repro & Eng Bridge', ai: true, roles: ['specialist', 'lead'], desc: 'HAR/JSON inspector, cURL/REST replayer & 1-click Jira/GitHub engineering bug packet.' },
    { part: '14', id: 'itil-csat-pulse', file: 'itil-csat-pulse.js', hub: 'hub2', icon: '💬', name: 'CSAT Pulse & Recovery Hub', ai: true, roles: ['lead', 'exec'], desc: 'Live CSAT/NPS tracker, detractor early-warning flags & AI recovery outreach drafter.' },
    { part: '15', id: 'itil-ticket-sql', file: 'itil-ticket-sql.js', hub: 'hub2', icon: '🗄️', name: 'In-Browser Ticket SQL & SOQL', ai: true, roles: ['specialist', 'lead'], desc: 'Client-side SQL + Salesforce SOQL workbench over ticket/SLA tables & Auto-Charts.' },

    { part: '16', id: 'obs-datadog-dash', file: 'obs-datadog-dash.js', hub: 'hub3', icon: '📈', name: 'Datadog Golden Signals Dash', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Live Latency (p50/p95/p99), Traffic, Errors & Saturation charts with anomaly bands.' },
    { part: '17', id: 'obs-log-cluster', file: 'obs-log-cluster.js', hub: 'hub3', icon: '📜', name: 'Log Pattern & Anomaly Clusterer', ai: true, roles: ['specialist', 'lead'], desc: 'Facet filtering, regex search, pattern clustering, AI Log Explainer & Convert-Log-to-Ticket.' },
    { part: '18', id: 'obs-apm-traces', file: 'obs-apm-traces.js', hub: 'hub3', icon: '🔥', name: 'APM Flamegraph & Trace Viewer', ai: true, roles: ['specialist', 'lead'], desc: 'Microservice request waterfall, slow-span bottlenecks & AI Root-Cause Span Pinpointer.' },
    { part: '19', id: 'obs-synthetics', file: 'obs-synthetics.js', hub: 'hub3', icon: '🌐', name: 'Synthetic API & PoP Monitor', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Live browser HTTP/REST probes, global PoP latency assertions & SSL expiry watch.' },
    { part: '20', id: 'obs-alert-correlator', file: 'obs-alert-correlator.js', hub: 'hub3', icon: '🚨', name: 'Alert Noise Correlator', ai: true, roles: ['specialist', 'lead'], desc: 'Deduplicates flapping Datadog/PagerDuty alerts & recommends AI suppression tuning.' },
    { part: '21', id: 'obs-slo-budget', file: 'obs-slo-budget.js', hub: 'hub3', icon: '🎯', name: 'SLO & Error Budget Tracker', ai: true, roles: ['specialist', 'lead', 'exec'], desc: '99.9%–99.999% availability calculators, burn-rate alerts & release freeze gates.' },
    { part: '22', id: 'obs-k8s-capacity', file: 'obs-k8s-capacity.js', hub: 'hub3', icon: '☸️', name: 'Kubernetes & Cloud Capacity Watch', ai: true, roles: ['specialist', 'lead'], desc: 'Node/pod saturation, HPA autoscaling thresholds, AWS limits & FinOps rightsizing.' },
    { part: '23', id: 'obs-deploy-radar', file: 'obs-deploy-radar.js', hub: 'hub3', icon: '🚀', name: 'CI/CD Deployment & Rollback Radar', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Release correlation radar, feature flag kill-switches, SLO freeze gates & DORA metrics.' },

    { part: '24', id: 'itil-problem-rca', file: 'itil-problem-rca.js', hub: 'hub4', icon: '🔬', name: 'Problem Mgmt & 5-Whys RCA', ai: true, roles: ['specialist', 'lead'], desc: 'Master problem records, interactive 5-Whys/Fishbone builder & AI RCA hypotheses.' },
    { part: '25', id: 'itil-kedb-vault', file: 'itil-kedb-vault.js', hub: 'hub4', icon: '📚', name: 'Known Error Database (KEDB)', ai: true, roles: ['specialist', 'lead'], desc: 'Verified workarounds catalog with automatic AI symptom matching inside tickets.' },
    { part: '26', id: 'itil-change-cab', file: 'itil-change-cab.js', hub: 'hub4', icon: '⚖️', name: 'Change Enablement & AI CAB', ai: true, roles: ['lead', 'exec'], desc: 'RFC workflows, automated blast-radius risk scoring, backout validator & CAB sign-off.' },
    { part: '27', id: 'itil-change-calendar', file: 'itil-change-calendar.js', hub: 'hub4', icon: '📅', name: 'Forward Schedule of Change', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Visual deployment timeline, freeze windows & post-deploy ticket surge correlation.' },
    { part: '28', id: 'itil-postmortem-studio', file: 'itil-postmortem-studio.js', hub: 'hub4', icon: '🔥', name: 'MIM War Room & PIR Studio', ai: true, roles: ['lead', 'exec'], desc: 'P0/P1 war-room console, status-page comms & AI Blameless Post-Mortem drafter.' },
    { part: '29', id: 'itil-cve-security', file: 'itil-cve-security.js', hub: 'hub4', icon: '🛡️', name: 'Live CVE & Security Triage', ai: true, roles: ['specialist', 'lead'], desc: 'Live NVD & CISA KEV vulnerability feed mapped to CMDB assets with Emergency RFCs.' },

    { part: '30', id: 'itil-cmdb-explorer', file: 'itil-cmdb-explorer.js', hub: 'hub5', icon: '🗂️', name: 'CMDB CI Registry Explorer', ai: true, roles: ['specialist', 'lead'], desc: 'Searchable inventory of APIs, DBs, cloud regions & enterprise tenants with on-call owners.' },
    { part: '31', id: 'itil-impact-graph', file: 'itil-impact-graph.js', hub: 'hub5', icon: '💥', name: 'CI Dependency & Impact Sim', ai: true, roles: ['lead', 'exec'], desc: 'Simulates cascading SLA/tenant impact if a service degrades + outage comms drafter.' },
    { part: '32', id: 'itil-itam-lifecycle', file: 'itil-itam-lifecycle.js', hub: 'hub5', icon: '💻', name: 'IT Asset & License Tracker', ai: false, roles: ['lead'], desc: 'Hardware/SaaS seats, vendor renewal reminders & license utilization insights.' },
    { part: '33', id: 'itil-drift-auditor', file: 'itil-drift-auditor.js', hub: 'hub5', icon: '⚖️', name: 'Config Drift & Payload Diff', ai: true, roles: ['specialist', 'lead'], desc: 'Semantic JSON/YAML/ENV diffing comparing known-good baselines vs broken configs.' },

    { part: '34', id: 'lead-shift-roster', file: 'lead-shift-roster.js', hub: 'hub6', icon: '🗓️', name: 'Shift Roster & On-Call Planner', ai: true, roles: ['lead', 'specialist'], desc: 'Follow-the-sun multi-timezone shift roster, PTO coverage & escalation contact cards.' },
    { part: '35', id: 'lead-load-balancer', file: 'lead-load-balancer.js', hub: 'hub6', icon: '⚖️', name: 'Queue Capacity & Load Balancer', ai: true, roles: ['lead'], desc: 'Real-time WIP tracker, cognitive load meter & AI ticket reassignment suggestions.' },
    { part: '36', id: 'lead-qa-grader', file: 'lead-qa-grader.js', hub: 'hub6', icon: '✅', name: '6-Dimension Ticket QA Grader', ai: true, roles: ['lead'], desc: 'Audits specialist replies across Accuracy, Empathy, ITIL, Depth, Clarity & SLA Hygiene.' },
    { part: '37', id: 'lead-handover-brief', file: 'lead-handover-brief.js', hub: 'hub6', icon: '🤝', name: 'Automated Shift Handover Brief', ai: true, roles: ['lead', 'specialist'], desc: '1-click handover summary of P0/P1s, at-risk SLAs, L3 escalations & active outages.' },
    { part: '38', id: 'lead-coaching-1on1', file: 'lead-coaching-1on1.js', hub: 'hub6', icon: '🎓', name: '1-on-1 Coaching & Skill Matrix', ai: true, roles: ['lead'], desc: 'Team skill heatmap (SQL, APIs, Logs, Empathy) + AI coaching plans from QA trends.' },
    { part: '39', id: 'lead-backlog-groomer', file: 'lead-backlog-groomer.js', hub: 'hub6', icon: '🧹', name: 'Aging Backlog & L3 Ping-Pong', ai: true, roles: ['lead'], desc: 'Surfaces stale tickets, Support↔Eng handoff loops & drafts AI unblock summaries.' },
    { part: '40', id: 'lead-kpi-scorecard', file: 'lead-kpi-scorecard.js', hub: 'hub6', icon: '📊', name: 'Support Ops KPI & QBR Studio', ai: true, roles: ['lead', 'exec'], desc: 'MTTR, MTTA, FCR, Deflection % & Cost-per-Ticket with offline Executive QBR export.' },

    { part: '41', id: 'kb-sop-studio', file: 'kb-sop-studio.js', hub: 'hub7', icon: '📖', name: 'Dual-Track KB & SOP Studio', ai: true, roles: ['specialist', 'lead'], desc: 'Customer Help Docs + Internal L2/L3 Runbooks; 1-click AI conversion from tickets.' },
    { part: '42', id: 'kb-rag-copilot', file: 'kb-rag-copilot.js', hub: 'hub7', icon: '🧭', name: 'In-Browser RAG Knowledge AI', ai: true, roles: ['specialist', 'lead'], desc: 'Local semantic search over SOPs, KEDBs & PIRs with clickable [SOP-104] citations.' },
    { part: '43', id: 'kb-incident-sim', file: 'kb-incident-sim.js', hub: 'hub7', icon: '🎮', name: 'Timed P0/P1 Outage Simulator', ai: true, roles: ['specialist', 'lead'], desc: 'Branching war-room drills (504 storm, DB deadlock, expired cert) with AI grading.' },
    { part: '44', id: 'kb-itil-drills', file: 'kb-itil-drills.js', hub: 'hub7', icon: '🗣️', name: 'ITIL v4 & De-Escalation Lab', ai: true, roles: ['specialist', 'lead'], desc: 'Certification drills, RCA practice & AI Angry-Customer De-Escalation simulator.' },
    { part: '45', id: 'kb-video-academy', file: 'kb-video-academy.js', hub: 'hub7', icon: '🎬', name: 'SRE & Support Video Studio', ai: true, roles: ['specialist', 'lead'], desc: 'Live-synced YouTube/MP4 training library with custom controls & AI transcript quizzes.' },

    { part: '46', id: 'sys-floating-copilot', file: 'sys-floating-copilot.js', hub: 'hub8', icon: '🪄', name: 'Floating AI Copilot (Alt+A)', ai: true, roles: ['specialist', 'lead', 'exec'], desc: 'Context-aware slide-over drawer; highlight text anywhere to Explain or Draft Reply.' },
    { part: '47', id: 'sys-workflow-automator', file: 'sys-workflow-automator.js', hub: 'hub8', icon: '🔗', name: 'Visual ITIL Rule Automator', ai: true, roles: ['lead'], desc: 'No-code Trigger → Condition → Action workflow builder & Slack/PagerDuty webhook tester.' },
    { part: '48', id: 'sys-report-publisher', file: 'sys-report-publisher.js', hub: 'hub8', icon: '📄', name: 'Offline HTML / PDF Exporter', ai: false, roles: ['specialist', 'lead', 'exec'], desc: 'Exports standalone offline .html / Print-to-PDF / .md reports for any module.' },
    { part: '49', id: 'sys-ux-accessibility', file: 'sys-ux-accessibility.js', hub: 'hub8', icon: '🖥️', name: '24/7 NOC Wallboard & Eye-Care', ai: false, roles: ['specialist', 'lead', 'exec'], desc: 'High-density NOC monitoring wallboard mode, blue-light tint presets & shortcuts.' },
    { part: '50', id: 'sys-pwa-deployer', file: 'sys-pwa-deployer.js', hub: 'hub8', icon: '🚀', name: 'Offline PWA & Deploy Kit', ai: false, roles: ['lead'], desc: 'Service Worker cache manager, white-label SLA branding & Nginx/Apache HTTPS config.' }
  ];

  const busListeners = new Map();
  const busHistory = [];

  const OpsBus = {
    on(event, fn) {
      if (!busListeners.has(event)) busListeners.set(event, new Set());
      busListeners.get(event).add(fn);
      return () => this.off(event, fn);
    },
    off(event, fn) {
      if (busListeners.has(event)) busListeners.get(event).delete(fn);
    },
    emit(event, payload = {}) {
      const entry = { ts: new Date().toISOString(), event, payload };
      busHistory.unshift(entry);
      if (busHistory.length > 100) busHistory.pop();
      if (busListeners.has(event)) {
        busListeners.get(event).forEach((fn) => {
          try { fn(payload, entry); } catch (err) { console.error(`[OpsBus:${event}]`, err); }
        });
      }
    },
    history() { return busHistory.slice(); }
  };

  const registry = new Map();
  const loadingScripts = new Map();

  const state = {
    unlocked: false,
    activeAccount: USER_ACCOUNTS[0],
    role: localStorage.getItem(AUTH_KEYS.roleKey) || 'lead',
    theme: localStorage.getItem(AUTH_KEYS.themeKey) || 'dark',
    activeModuleId: 'ops-home',
    openTabs: ['ops-home'],
    homeHubFilter: 'all',
    cmdSelectedIdx: 0
  };

  const ID_ALIASES = {
    'obs-log-explorer': 'obs-log-cluster',
    'obs-service-map': 'obs-synthetics',
    'obs-slo-burn': 'obs-slo-budget',
    'obs-cloud-radar': 'obs-deploy-radar',
    'itil-csat-hub': 'itil-csat-pulse',
    'itil-slo-tracker': 'obs-slo-budget',
    'itil-security-guard': 'itil-cve-security',
    'itil-cmdb-topology': 'itil-impact-graph',
    'itil-itam-finops': 'itil-itam-lifecycle',
    'itil-deploy-radar': 'obs-deploy-radar',
    'itil-datadog-hub': 'obs-datadog-dash',
    'itil-k8s-watch': 'obs-k8s-capacity',
    'itil-golden-signals': 'obs-datadog-dash',
    'itil-cmd': 'cert-readiness-command'
  };

  function resolveModuleId(id) {
    return ID_ALIASES[id] || id;
  }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMeta(id) {
    const target = resolveModuleId(id);
    return OPS_MANIFEST.find((m) => m.id === target) || OPS_MANIFEST[0];
  }

  function getHub(hubId) {
    return OPS_HUBS.find((h) => h.id === hubId) || OPS_HUBS[0];
  }

  let openSeq = 0;

  function toast(message, duration = 3000) {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  function loadScript(file) {
    if (loadingScripts.has(file)) return loadingScripts.get(file);
    const promise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `js/${file}`;
      s.async = true;
      s.onload = () => resolve(true);
      s.onerror = () => {
        loadingScripts.delete(file);
        reject(new Error(`Module script js/${file} not found yet.`));
      };
      document.body.appendChild(s);
    });
    loadingScripts.set(file, promise);
    return promise;
  }

  const OpsModules = {
    manifest: OPS_MANIFEST,
    hubs: OPS_HUBS,
    toast,
    getActiveId: () => state.activeModuleId,
    get activeId() { return state.activeModuleId; },

    getAccounts: () => USER_ACCOUNTS.map((a) => ({
      id: a.id,
      displayName: a.displayName,
      avatar: a.avatar,
      title: a.title,
      defaultRole: a.defaultRole,
      allowedRoles: a.allowedRoles.slice()
    })),

    getUser: () => ({
      id: state.activeAccount.id,
      name: state.activeAccount.displayName,
      avatar: state.activeAccount.avatar,
      title: state.activeAccount.title,
      role: state.role,
      allowedRoles: state.activeAccount.allowedRoles.slice()
    }),

    register(id, impl) {
      const targetId = resolveModuleId(id);
      registry.set(targetId, impl);
      OpsBus.emit('module:registered', { id: targetId });
      renderSidebar(document.getElementById('menuFilterInput')?.value || '');
      if (state.activeModuleId === 'ops-home') renderHomeDashboard(document.getElementById('moduleStage'));
    },

    isLoaded(id) {
      const targetId = resolveModuleId(id);
      return targetId === 'ops-home' || registry.has(targetId);
    },

    async open(id) {
      const meta = getMeta(id);
      if (!meta) return;

      if (Array.isArray(meta.roles) && !meta.roles.includes(state.role)) {
        const userName = state.activeAccount?.displayName || 'User';
        window.OpsGuard?.log?.('rbac:module_denied', `Blocked "${meta.name}" (${meta.id}) for ${userName} under '${state.role}' role.`, 'warn');
        toast(`Access Denied: Part ${meta.part} (${meta.name}) requires ${meta.roles.join(' / ').toUpperCase()} access.`);
        if (state.activeModuleId !== meta.id) return;
        const home = getMeta('ops-home');
        if (home) return this.open(home.id);
        return;
      }

      const seq = ++openSeq;

      const prev = registry.get(state.activeModuleId);
      if (prev && typeof prev.unmount === 'function') {
        try { prev.unmount(); } catch (e) { console.warn('Unmount error:', e); }
      }

      state.activeModuleId = meta.id;
      if (!state.openTabs.includes(meta.id)) {
        state.openTabs.push(meta.id);
        if (state.openTabs.length > 9) state.openTabs.splice(1, 1);
      }

      updateHeaderAndTabs();
      renderSidebar(document.getElementById('menuFilterInput')?.value || '');
      closeMobileSidebar();

      const stage = document.getElementById('moduleStage');
      if (meta.id === 'ops-home') {
        renderHomeDashboard(stage);
        OpsBus.emit('module:mounted', { id: meta.id });
        return;
      }

      if (!registry.has(meta.id)) {
        stage.innerHTML = `<div class="slot-card"><p>Loading <strong>Part ${meta.part}: ${escapeHtml(meta.name)}</strong> (<code>js/${escapeHtml(meta.file)}</code>)...</p></div>`;
        try {
          await loadScript(meta.file);
        } catch (err) {
          if (seq !== openSeq) return;
          renderSlotPlaceholder(stage, meta);
          return;
        }
      }

      if (seq !== openSeq || state.activeModuleId !== meta.id) return;

      const mod = registry.get(meta.id);
      if (mod && typeof mod.mount === 'function') {
        stage.innerHTML = '';
        try {
          mod.mount(stage, {
            meta,
            bus: OpsBus,
            modules: OpsModules,
            role: state.role,
            user: this.getUser(),
            toast
          });
          OpsBus.emit('module:mounted', { id: meta.id });
        } catch (err) {
          stage.innerHTML = `
            <div class="slot-card">
              <span class="tag tag-crit">Module Render Error</span>
              <h2>Part ${meta.part}: ${escapeHtml(meta.name)}</h2>
              <p>${escapeHtml(err.message)}</p>
              <div class="slot-actions">
                <button class="btn-primary" onclick="window.OpsModules.open('${meta.id}')">Retry Mount</button>
                <button class="btn-secondary" onclick="window.OpsModules.open('ops-home')">Return Home</button>
              </div>
            </div>`;
        }
      } else {
        renderSlotPlaceholder(stage, meta);
      }
    }
  };

  let clockTimer = null;

  function renderHomeDashboard(stage) {
    if (!stage) return;
    const totalCount = OPS_MANIFEST.length;
    const loadedCount = OPS_MANIFEST.filter((m) => OpsModules.isLoaded(m.id)).length;
    const aiCount = OPS_MANIFEST.filter((m) => m.ai).length;
    const roleLabelMap = {
      lead: 'Team Lead Command View',
      specialist: 'Product Support Specialist View',
      exec: 'Executive Stakeholder View'
    };

    const filteredMods = OPS_MANIFEST.filter((m) =>
      state.homeHubFilter === 'all' ? true : m.hub === state.homeHubFilter
    );

    stage.innerHTML = `
      <section class="hero-banner">
        <div>
          <h2>Welcome to OpsCommand 360, ${state.activeAccount.displayName}</h2>
          <p>${state.activeAccount.title} &bull; Active Perspective: <strong>${roleLabelMap[state.role]}</strong></p>
        </div>
        <div class="hero-clocks">
          <div class="clock-chip"><small>IST (Bengaluru)</small><span id="clkIST">--:--:--</span></div>
          <div class="clock-chip"><small>UTC (Global Ops)</small><span id="clkUTC">--:--:--</span></div>
        </div>
      </section>

      <section class="kpi-strip">
        <div class="kpi-card">
          <div class="kpi-label">Installed Modules</div>
          <div class="kpi-value">${loadedCount} / ${totalCount}</div>
          <div class="kpi-sub">Zero-regression isolated plug-in slots</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">AI-Powered Studios</div>
          <div class="kpi-value">${aiCount}</div>
          <div class="kpi-sub">BYOK + Zero-Key fallback architecture</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Authorized Team</div>
          <div class="kpi-value">${USER_ACCOUNTS.length}</div>
          <div class="kpi-sub">Dayanidhi (Lead) • Misba &amp; Bhavana (Specialist)</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">EventBus Activity</div>
          <div class="kpi-value">${OpsBus.history().length}</div>
          <div class="kpi-sub">Live cross-module telemetry events</div>
        </div>
      </section>

      <div class="section-head">
        <h3>${totalCount}-Part Modular Architecture Map</h3>
        <div class="hub-filter-bar" id="homeHubFilters">
          <button class="filter-chip ${state.homeHubFilter === 'all' ? 'active' : ''}" data-hub="all">All (${totalCount})</button>
          ${OPS_HUBS.map((h) => `
            <button class="filter-chip ${state.homeHubFilter === h.id ? 'active' : ''}" data-hub="${h.id}">
              ${h.icon} ${h.range || ''}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="modules-grid">
        ${filteredMods.map((m) => {
          const ready = OpsModules.isLoaded(m.id);
          const roleDim = !m.roles.includes(state.role);
          return `
            <article class="mod-card ${roleDim ? 'role-dim' : ''}" data-open-mod="${m.id}">
              <div class="mod-card-top">
                <div class="mod-card-title"><span>${m.icon}</span><span>${m.name}</span></div>
                <span class="tag ${roleDim ? 'tag-slot' : ready ? 'tag-ok' : 'tag-slot'}">${roleDim ? '🔒 ' + m.roles.join('/').toUpperCase() : ready ? 'LIVE' : 'PART ' + m.part}</span>
              </div>
              <div class="mod-card-desc">${m.desc}</div>
              <div class="mod-card-foot">
                <code>js/${m.file}</code>
                ${m.ai ? '<span class="tag tag-ai">AI Ready</span>' : '<span>Core</span>'}
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    stage.querySelectorAll('[data-open-mod]').forEach((card) => {
      card.addEventListener('click', () => OpsModules.open(card.dataset.openMod));
    });
    stage.querySelectorAll('#homeHubFilters .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.homeHubFilter = btn.dataset.hub;
        renderHomeDashboard(stage);
      });
    });

    startClocks();
  }

  function startClocks() {
    if (clockTimer) clearInterval(clockTimer);
    const tick = () => {
      const ist = document.getElementById('clkIST');
      const utc = document.getElementById('clkUTC');
      if (!ist || !utc) { clearInterval(clockTimer); return; }
      const now = new Date();
      ist.textContent = now.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false });
      utc.textContent = now.toLocaleTimeString('en-GB', { timeZone: 'UTC', hour12: false });
    };
    tick();
    clockTimer = setInterval(tick, 1000);
  }

  function renderSlotPlaceholder(stage, meta) {
    const hub = getHub(meta.hub);
    stage.innerHTML = `
      <div class="slot-card">
        <span class="tag tag-slot">Modular Slot Ready • Part ${meta.part} of 50</span>
        <h2>${meta.icon} ${meta.name}</h2>
        <p style="color:var(--text-secondary)">${meta.desc}</p>
        <div class="slot-meta">
          <div><small style="color:var(--text-muted)">Target File</small><br/><code>js/${meta.file}</code></div>
          <div><small style="color:var(--text-muted)">Parent Hub</small><br/><strong>${hub.icon} ${hub.name}</strong></div>
          <div><small style="color:var(--text-muted)">AI Integration</small><br/><strong>${meta.ai ? 'BYOK + Local Fallback' : 'Deterministic Core'}</strong></div>
          <div><small style="color:var(--text-muted)">Role Access</small><br/><strong>${meta.roles.join(', ')}</strong></div>
        </div>
        <p style="font-size:12.5px;color:var(--text-muted)">
          Drop <code>js/${meta.file}</code> into your <code>js/</code> folder and click <strong>Retry Load</strong> — it will mount automatically with zero edits to <code>index.html</code> or <code>itil-core.js</code>.
        </p>
        <div class="slot-actions">
          <button type="button" class="btn-primary" id="retrySlotBtn">↻ Retry Load Module</button>
          <button type="button" class="btn-secondary" id="backHomeSlotBtn">← Back to Control Deck</button>
        </div>
      </div>
    `;
    document.getElementById('retrySlotBtn')?.addEventListener('click', () => OpsModules.open(meta.id));
    document.getElementById('backHomeSlotBtn')?.addEventListener('click', () => OpsModules.open('ops-home'));
  }

  function renderSidebar(filterText = '') {
    const nav = document.getElementById('sidebarNav');
    if (!nav) return;
    const q = filterText.trim().toLowerCase();

    nav.innerHTML = OPS_HUBS.map((hub) => {
      const mods = OPS_MANIFEST.filter((m) => {
        if (m.hub !== hub.id) return false;
        if (!q) return true;
        return m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q) || m.part.includes(q);
      });
      if (q && mods.length === 0) return '';

      const loadedInHub = mods.filter((m) => OpsModules.isLoaded(m.id)).length;
      return `
        <div class="hub-group" data-hub-group="${hub.id}">
          <button type="button" class="hub-toggle">
            <span class="hub-title-left"><span>${hub.icon}</span><span>${hub.name}</span></span>
            <span class="hub-badge">${loadedInHub}/${mods.length}</span>
          </button>
          <div class="hub-items">
            ${mods.map((m) => {
              const isActive = m.id === state.activeModuleId;
              const isLoaded = OpsModules.isLoaded(m.id);
              const roleDim = !m.roles.includes(state.role);
              return `
                <button type="button" class="mod-link ${isActive ? 'active' : ''} ${roleDim ? 'role-dim' : ''}" data-mod-id="${m.id}" title="${m.desc}">
                  <span class="mod-left">
                    <span class="mod-num">${m.part}</span>
                    <span>${m.icon}</span>
                    <span class="mod-name">${m.name}</span>
                  </span>
                  <span class="mod-dot ${isLoaded ? 'loaded' : ''}" title="${isLoaded ? 'Loaded' : 'Slot Ready'}"></span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');

    nav.querySelectorAll('.hub-toggle').forEach((btn) => {
      btn.addEventListener('click', () => btn.closest('.hub-group').classList.toggle('collapsed'));
    });
    nav.querySelectorAll('.mod-link').forEach((btn) => {
      btn.addEventListener('click', () => OpsModules.open(btn.dataset.modId));
    });
  }

  function updateHeaderAndTabs() {
    const meta = getMeta(state.activeModuleId);
    const hub = getHub(meta.hub);
    document.getElementById('crumbHub').textContent = `${hub.icon} ${hub.name}`;
    document.getElementById('crumbModule').textContent = `Part ${meta.part}: ${meta.name}`;

    const tabsEl = document.getElementById('workspaceTabs');
    tabsEl.innerHTML = state.openTabs.map((id) => {
      const m = getMeta(id);
      const active = id === state.activeModuleId;
      return `
        <div class="ws-tab ${active ? 'active' : ''}" role="tab" data-tab-id="${id}">
          <span>${m.icon}</span>
          <span>${m.name}</span>
          ${id !== 'ops-home' ? `<span class="ws-tab-close" data-close-tab="${id}" title="Close tab">✕</span>` : ''}
        </div>
      `;
    }).join('');

    tabsEl.querySelectorAll('.ws-tab').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        const closeId = e.target.dataset?.closeTab;
        if (closeId) {
          e.stopPropagation();
          state.openTabs = state.openTabs.filter((t) => t !== closeId);
          if (state.activeModuleId === closeId) {
            OpsModules.open(state.openTabs[state.openTabs.length - 1] || 'ops-home');
          } else {
            updateHeaderAndTabs();
          }
          return;
        }
        OpsModules.open(tab.dataset.tabId);
      });
    });
  }

  function syncLoginCardForUsername(rawName) {
    const acc = findAccount(rawName);
    const titleEl = document.getElementById('authTitle');
    const avatarEl = document.querySelector('.auth-avatar');
    const badgeEl = document.querySelector('.auth-role-badge');
    const roleSel = document.getElementById('authStartRole');

    if (acc) {
      if (titleEl) titleEl.textContent = `Welcome back, ${acc.displayName}`;
      if (avatarEl) avatarEl.textContent = acc.avatar;
      if (badgeEl) badgeEl.textContent = acc.title;
      if (roleSel) {
        let defIdx = -1;
        Array.from(roleSel.options).forEach((opt, i) => {
          const allowed = acc.allowedRoles.includes(opt.value);
          opt.disabled = !allowed;
          opt.hidden = !allowed;
          if (allowed && opt.value === acc.defaultRole) defIdx = i;
          opt.selected = allowed && opt.value === acc.defaultRole;
        });
        if (defIdx >= 0) roleSel.selectedIndex = defIdx;
        roleSel.value = acc.defaultRole;
      }
    } else {
      if (titleEl) titleEl.textContent = 'OpsCommand 360 Sign In';
      if (avatarEl) avatarEl.textContent = (rawName || '?').trim().charAt(0).toUpperCase() || '?';
      if (badgeEl) badgeEl.textContent = 'Authorized Support Team Only';
    }

    document.querySelectorAll('[data-quick-user]').forEach((pill) => {
      pill.style.borderColor = acc && pill.dataset.quickUser === acc.id ? 'var(--accent-primary)' : 'var(--border-subtle)';
      pill.style.background = acc && pill.dataset.quickUser === acc.id ? 'rgba(124,92,255,0.18)' : 'var(--bg-elevated)';
    });
  }

  function injectQuickUserPicker() {
    const form = document.getElementById('authForm');
    if (!form || document.getElementById('authQuickUsers')) return;
    const wrap = document.createElement('div');
    wrap.id = 'authQuickUsers';
    wrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-bottom:16px;';
    wrap.innerHTML = USER_ACCOUNTS.map((a) => `
      <button type="button" data-quick-user="${a.id}" style="padding:6px 12px;border-radius:999px;border:1px solid var(--border-subtle);background:var(--bg-elevated);color:var(--text-primary);font-size:12px;font-weight:600;cursor:pointer;">
        ${a.displayName} <span style="opacity:.7;font-size:10.5px;">(${a.allowedRoles.includes('lead') ? 'Lead' : 'Specialist'})</span>
      </button>
    `).join('');
    form.parentNode.insertBefore(wrap, form);

    wrap.querySelectorAll('[data-quick-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const acc = findAccount(btn.dataset.quickUser);
        if (!acc) return;
        const userEl = document.getElementById('authUser');
        const passEl = document.getElementById('authPass');
        if (userEl) userEl.value = acc.displayName;
        syncLoginCardForUsername(acc.displayName);
        if (passEl) passEl.focus();
      });
    });
  }

  function syncUserProfileUI() {
    const av = document.querySelector('.user-mini-avatar');
    const nm = document.querySelector('.user-mini-name');
    if (av) av.textContent = state.activeAccount.avatar;
    if (nm) nm.textContent = state.activeAccount.displayName;

    document.querySelectorAll('.role-btn').forEach((btn) => {
      const allowed = state.activeAccount.allowedRoles.includes(btn.dataset.role);
      btn.hidden = !allowed;
      btn.disabled = !allowed;
      btn.classList.toggle('active', btn.dataset.role === state.role);
    });
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(AUTH_KEYS.themeKey, theme);
    const icon = theme === 'dark' ? '☀️' : '🌙';
    const b1 = document.getElementById('themeToggleBtn');
    const b2 = document.getElementById('authThemeIcon');
    if (b1) b1.textContent = icon;
    if (b2) b2.textContent = icon;
    OpsBus.emit('theme:changed', { theme });
  }

  OpsBus.on('theme:changed', (p) => {
    if (p?.theme) state.theme = p.theme;
  });

  function applyRole(requestedRole) {
    const allowed = state.activeAccount.allowedRoles;
    const role = allowed.includes(requestedRole) ? requestedRole : state.activeAccount.defaultRole;
    if (requestedRole && !allowed.includes(requestedRole)) {
      toast(`${state.activeAccount.displayName} is restricted to Product Support Specialist access.`);
    }

    state.role = role;
    localStorage.setItem(AUTH_KEYS.roleKey, role);
    syncUserProfileUI();

    const labels = { lead: 'Team Lead Mode', specialist: 'Product Support Specialist', exec: 'Executive View' };
    const lbl = document.getElementById('sidebarRoleLabel');
    if (lbl) lbl.textContent = labels[role] || role;

    renderSidebar(document.getElementById('menuFilterInput')?.value || '');
    OpsBus.emit('role:changed', { role, user: state.activeAccount.displayName });

    if (state.activeModuleId === 'ops-home') {
      renderHomeDashboard(document.getElementById('moduleStage'));
    } else if (state.activeModuleId) {
      const curMeta = getMeta(state.activeModuleId);
      if (curMeta && !curMeta.roles.includes(role)) {
        toast(`Switched to ${labels[role] || role}: Part ${curMeta.part} requires ${curMeta.roles.join(' / ').toUpperCase()}. Returning Home.`);
        OpsModules.open('ops-home');
      } else {
        OpsModules.open(state.activeModuleId);
      }
    }
  }

  function unlockWorkspace(account, startRole, remember) {
    state.activeAccount = account || USER_ACCOUNTS[0];
    const safeRole = state.activeAccount.allowedRoles.includes(startRole)
      ? startRole
      : state.activeAccount.defaultRole;

    state.unlocked = true;
    const payload = JSON.stringify({
      userId: state.activeAccount.id,
      user: state.activeAccount.displayName,
      role: safeRole,
      unlockedAt: Date.now()
    });
    if (remember) localStorage.setItem(AUTH_KEYS.sessionKey, payload);
    else sessionStorage.setItem(AUTH_KEYS.sessionKey, payload);

    document.getElementById('authGate').hidden = true;
    document.getElementById('appShell').hidden = false;
    syncUserProfileUI();
    applyRole(safeRole);
    OpsModules.open(state.activeModuleId || 'ops-home');
    OpsBus.emit('auth:unlocked', {
      userId: state.activeAccount.id,
      user: state.activeAccount.displayName,
      role: state.role
    });
    toast(`Welcome back, ${state.activeAccount.displayName} (${state.activeAccount.title}).`);
  }

  function lockWorkspace() {
    const prevUser = state.activeAccount?.displayName || 'User';
    state.unlocked = false;
    localStorage.removeItem(AUTH_KEYS.sessionKey);
    sessionStorage.removeItem(AUTH_KEYS.sessionKey);
    document.getElementById('appShell').hidden = true;
    document.getElementById('authGate').hidden = false;
    const passInput = document.getElementById('authPass');
    if (passInput) { passInput.value = ''; passInput.focus(); }
    syncLoginCardForUsername(document.getElementById('authUser')?.value || prevUser);
    OpsBus.emit('auth:locked', { user: prevUser });
  }

  function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('mobile-open');
  }

  function openCmdPalette() {
    const modal = document.getElementById('cmdModal');
    const input = document.getElementById('cmdSearchInput');
    modal.hidden = false;
    input.value = '';
    state.cmdSelectedIdx = 0;
    renderCmdResults('');
    setTimeout(() => input.focus(), 10);
  }

  function closeCmdPalette() {
    document.getElementById('cmdModal').hidden = true;
  }

  function getCmdItems(query) {
    const q = query.trim().toLowerCase();
    const curTheme = document.documentElement.getAttribute('data-theme') || state.theme || 'dark';
    const actions = [
      { type: 'action', icon: '🔒', title: 'Lock Workspace / Switch Account', sub: 'Shortcut: Alt+L (Dayanidhi, Misba, Bhavana)', run: () => lockWorkspace() },
      { type: 'action', icon: '🌗', title: 'Toggle Dark / Light Theme', sub: 'Switch glass visual mode', run: () => applyTheme(curTheme === 'dark' ? 'light' : 'dark') }
    ];
    if (state.activeAccount.allowedRoles.includes('lead')) {
      actions.push({ type: 'action', icon: '👥', title: 'Switch to Team Lead Perspective', sub: 'QA, Rosters, KPIs + Full Ops', run: () => applyRole('lead') });
    }
    if (state.activeAccount.allowedRoles.includes('specialist')) {
      actions.push({ type: 'action', icon: '🎫', title: 'Switch to Support Specialist Perspective', sub: 'Ticketing, Logs, Bug Repro', run: () => applyRole('specialist') });
    }
    if (state.activeAccount.allowedRoles.includes('exec')) {
      actions.push({ type: 'action', icon: '📊', title: 'Switch to Executive Read-Only Perspective', sub: 'Stakeholder Dashboards (Read-Only)', run: () => applyRole('exec') });
    }
    const mods = OPS_MANIFEST
      .filter((m) => !Array.isArray(m.roles) || m.roles.includes(state.role))
      .map((m) => ({
        type: 'mod',
        icon: m.icon,
        title: `Part ${m.part}: ${m.name}`,
        sub: `${getHub(m.hub).name} • js/${m.file}`,
        run: () => OpsModules.open(m.id)
      }));
    const all = [...mods, ...actions];
    if (!q) return all.slice(0, 14);
    return all.filter((item) => item.title.toLowerCase().includes(q) || item.sub.toLowerCase().includes(q)).slice(0, 16);
  }

  function renderCmdResults(query) {
    const box = document.getElementById('cmdResults');
    const items = getCmdItems(query);
    if (state.cmdSelectedIdx >= items.length) state.cmdSelectedIdx = 0;

    box.innerHTML = items.length ? items.map((it, idx) => `
      <button type="button" class="cmd-item ${idx === state.cmdSelectedIdx ? 'selected' : ''}" data-cmd-idx="${idx}">
        <div>
          <div><strong>${it.icon} ${it.title}</strong></div>
          <div class="cmd-item-sub">${it.sub}</div>
        </div>
        <span class="cmd-item-sub">↵</span>
      </button>
    `).join('') : `<div style="padding:18px;text-align:center;color:var(--text-muted)">No matching tools or commands.</div>`;

    box.querySelectorAll('.cmd-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = items[Number(btn.dataset.cmdIdx)];
        closeCmdPalette();
        if (chosen) chosen.run();
      });
    });
  }

  function init() {
    applyTheme(state.theme);
    injectQuickUserPicker();

    const authForm = document.getElementById('authForm');
    const authUser = document.getElementById('authUser');
    const authPass = document.getElementById('authPass');
    const authErr = document.getElementById('authError');
    const authCard = document.querySelector('.auth-card');

    if (authUser) {
      syncLoginCardForUsername(authUser.value);
      authUser.addEventListener('input', (e) => syncLoginCardForUsername(e.target.value));
    }

    document.getElementById('authShowPass')?.addEventListener('click', (e) => {
      const isPass = authPass.type === 'password';
      authPass.type = isPass ? 'text' : 'password';
      e.target.textContent = isPass ? 'HIDE' : 'SHOW';
    });

    document.getElementById('authThemeBtn')?.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    authForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const acc = findAccount(authUser.value);
      const p = (authPass.value || '').trim();
      if (acc && p === acc.pass) {
        authErr.hidden = true;
        const requestedRole = document.getElementById('authStartRole')?.value || acc.defaultRole;
        const remember = document.getElementById('authRemember')?.checked;
        unlockWorkspace(acc, requestedRole, remember);
      } else {
        authErr.textContent = 'Invalid credentials. Authorized users: Dayanidhi (Team Lead), Misba (Specialist), Bhavana (Specialist).';
        authErr.hidden = false;
        authCard.classList.remove('shake');
        void authCard.offsetWidth;
        authCard.classList.add('shake');
        authPass.select();
      }
    });

    document.getElementById('brandHomeBtn')?.addEventListener('click', () => OpsModules.open('ops-home'));
    document.getElementById('themeToggleBtn')?.addEventListener('click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));
    document.getElementById('topLockBtn')?.addEventListener('click', lockWorkspace);
    document.getElementById('sidebarLockBtn')?.addEventListener('click', lockWorkspace);
    document.getElementById('liveSyncPill')?.addEventListener('click', () => OpsModules.open('itil-live-feeds'));
    document.getElementById('aiEnginePill')?.addEventListener('click', () => OpsModules.open('itil-ai-router'));

    document.getElementById('sidebarToggleBtn')?.addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      if (window.innerWidth <= 900) sb.classList.toggle('mobile-open');
      else sb.classList.toggle('collapsed');
    });
    document.getElementById('sidebarCloseMobile')?.addEventListener('click', closeMobileSidebar);
    document.getElementById('menuFilterInput')?.addEventListener('input', (e) => renderSidebar(e.target.value));

    document.querySelectorAll('.role-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyRole(btn.dataset.role));
    });

    document.querySelectorAll('#mobileBottomNav [data-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#mobileBottomNav .mob-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        OpsModules.open(btn.dataset.quick);
      });
    });
    document.getElementById('mobCmdBtn')?.addEventListener('click', openCmdPalette);

    document.getElementById('cmdPaletteBtn')?.addEventListener('click', openCmdPalette);
    document.getElementById('cmdModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'cmdModal') closeCmdPalette();
    });
    document.getElementById('cmdSearchInput')?.addEventListener('input', (e) => {
      state.cmdSelectedIdx = 0;
      renderCmdResults(e.target.value);
    });
    document.getElementById('cmdSearchInput')?.addEventListener('keydown', (e) => {
      const items = getCmdItems(e.target.value);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        state.cmdSelectedIdx = (state.cmdSelectedIdx + 1) % Math.max(items.length, 1);
        renderCmdResults(e.target.value);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        state.cmdSelectedIdx = (state.cmdSelectedIdx - 1 + Math.max(items.length, 1)) % Math.max(items.length, 1);
        renderCmdResults(e.target.value);
      } else if (e.key === 'Enter' && items[state.cmdSelectedIdx]) {
        e.preventDefault();
        closeCmdPalette();
        items[state.cmdSelectedIdx].run();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!state.unlocked) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmdPalette();
      } else if (e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        lockWorkspace();
      } else if (e.key === 'Escape') {
        closeCmdPalette();
      }
    });

    const rawSess = localStorage.getItem(AUTH_KEYS.sessionKey) || sessionStorage.getItem(AUTH_KEYS.sessionKey);
    if (rawSess) {
      try {
        const parsed = JSON.parse(rawSess);
        const acc = parsed && findAccount(parsed.userId || parsed.user);
        if (acc) {
          unlockWorkspace(acc, parsed.role || acc.defaultRole, Boolean(localStorage.getItem(AUTH_KEYS.sessionKey)));
        } else {
          localStorage.removeItem(AUTH_KEYS.sessionKey);
          sessionStorage.removeItem(AUTH_KEYS.sessionKey);
        }
      } catch {
        localStorage.removeItem(AUTH_KEYS.sessionKey);
        sessionStorage.removeItem(AUTH_KEYS.sessionKey);
      }
    }
  }

  window.OpsBus = OpsBus;
  window.OpsModules = OpsModules;
  window.OpsAuth = {
    getUser: () => OpsModules.getUser(),
    getAccounts: () => OpsModules.getAccounts(),
    applyRole
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();