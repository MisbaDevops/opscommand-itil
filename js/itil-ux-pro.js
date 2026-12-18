/* ==========================================================================
   OpsCommand 360 — UX Pro Engine
   1. Animated Multi-Level Hub & Sub-Menu System (Accordion + State Memory)
   2. Distinct 8-Section Visual Identities
   3. Global 60fps Cursor-Following Liquid Hover Spotlight + Sidebar Hover Reach
   4. Context-Aware In-App Help & Feature Guide for Dayanidhi, Misba & Bhavana
   File: js/itil-ux-pro.js (Zero modifications to Parts 01–50 required)
   ========================================================================== */
(function () {
  'use strict';

  const HUB_THEMES = {
    hub1: { label: 'Core OS & Live Sync', tagline: 'Foundation, Security, Storage & Live Public Feeds', rgb: '124, 92, 255', color: '#7c5cff' },
    hub2: { label: 'ITIL v4 & Salesforce Ticketing', tagline: 'Salesforce Service Cloud Queue, Console, SLAs & Quick Text', rgb: '14, 165, 233', color: '#0ea5e9' },
    hub3: { label: 'Datadog Observability', tagline: 'Golden Signals, Logs, APM Flamegraphs & Uptime Probes', rgb: '168, 85, 247', color: '#a855f7' },
    hub4: { label: 'Problem, Change & CVE', tagline: '5-Whys RCA, KEDB, CAB Risk Scoring & Security Patching', rgb: '245, 158, 11', color: '#f59e0b' },
    hub5: { label: 'CMDB & Asset Intel', tagline: 'Service Registry, Blast-Radius Impact & Config Drift', rgb: '16, 185, 129', color: '#10b981' },
    hub6: { label: 'Team Lead Command', tagline: 'Rosters, WIP Load Balancing, Ticket QA & Executive QBRs', rgb: '244, 63, 94', color: '#f43f5e' },
    hub7: { label: 'AI Knowledge & Labs', tagline: 'Dual-Track SOPs, Local RAG Assistant & Outage Drills', rgb: '6, 182, 212', color: '#06b6d4' },
    hub8: { label: 'Copilot & Automations', tagline: 'Floating AI Copilot, No-Code Rules, NOC Wallboard & PWA', rgb: '234, 179, 8', color: '#eab308' },
    hub9: { label: 'ITIL 4 Foundation & App Support', tagline: 'Certification Exam Runner, 160-Q Mocks, Scenario Labs & Cram', rgb: '20, 184, 166', color: '#14b8a6' }
  };

  /* ------------------------------------------------------------------------
     DETAILED IN-APP HELP GUIDE KNOWLEDGE BASE (ALL 50 MODULES COVERED)
     ------------------------------------------------------------------------ */
  const RICH_GUIDES = {
    'ops-home': {
      why: 'Your master home launchpad showing live Bengaluru (IST) & UTC clocks, how many of the 50 isolated modules are installed, and instant access to every hub.',
      leadUse: 'Switch freely between Team Lead, Specialist, and Executive views in the top bar; use Ctrl+K to jump anywhere in under 1 second.',
      specUse: 'Check active modules, launch Salesforce Ticketing or Datadog views in 1 click, and monitor the top-right Sync & AI status pills.',
      controls: [
        ['Ctrl+K Command Palette', 'Instant global search across all 50 modules, theme toggles, and account switching.'],
        ['Role Switcher (Topbar)', 'Dayanidhi can toggle between Team Lead, Specialist, and Exec. Misba & Bhavana stay safely locked to Specialist.'],
        ['Sync & AI Status Pills', 'Green/Amber/Red indicators showing live Datadog/Salesforce outage health and active AI engine mode.'],
        ['Hub Filter Chips', 'Filter the 50-module architecture map down to a single Hub (e.g. Ticketing 07–15 or Datadog 16–23).']
      ],
      links: ['itil-ticket-queue', 'itil-live-feeds', 'itil-ai-router', 'itil-diagnostics']
    },
    'itil-vault-db': {
      why: 'Your zero-server local database (IndexedDB) that stores all Salesforce cases, macros, SLA policies, audit trails, and notes privately on your device—with optional Private GitHub Gist cross-device sync.',
      leadUse: 'Export a single .json backup before deploying updates, or link a Private GitHub Gist so your laptop and mobile stay automatically synced.',
      specUse: 'Pin critical shift checklists or notes so they are never cleared during cache cleanup.',
      controls: [
        ['Export / Merge Sync (.json)', 'Download all data as one file or merge a teammate’s backup without overwriting newer local edits.'],
        ['Private GitHub Gist Sync', 'Paste a gist-scoped GitHub token once to auto-sync across devices with a 3.5s debounce.'],
        ['Pin / Sweep Expired', 'Pinning protects records forever; Sweep removes expired feed/AI caches to keep mobile fast.']
      ],
      links: ['itil-diagnostics', 'itil-rbac-guard']
    },
    'itil-ai-router': {
      why: 'The single AI brain powering every "🤖 AI" button across all 50 modules. Works 100% free offline via the built-in Zero-Key ITIL Engine, or upgrades instantly with your own OpenRouter, Gemini, OpenAI, Groq, Claude, or local Ollama key.',
      leadUse: 'Configure a free-tier Gemini or OpenRouter key, monitor token spend in the Call Ledger, and enforce pre-flight PII scrubbing.',
      specUse: 'Test ticket triage, Datadog stacktrace diagnosis, or de-escalation rewrites inside the built-in Playground.',
      controls: [
        ['Provider Setup (BYOK)', 'API keys stay strictly in browser localStorage and are NEVER exported to GitHub Gist.'],
        ['Auto-Scrub PII & Secrets', 'Automatically masks emails, JWTs, API keys, and IPs before sending prompts to external AI providers.'],
        ['Live Public Model Pricing', 'Zero-key live sync from OpenRouter showing real-time free ($0/1M) and paid LLM models.'],
        ['1-Hour Vault Prompt Cache', 'Reuses identical triage/log responses at zero API cost.']
      ],
      links: ['itil-ai-triage', 'itil-macro-forge', 'itil-rbac-guard']
    },
    'itil-live-feeds': {
      why: 'Real-time public outage radar polling Datadog, Salesforce Trust (Service Cloud), GitHub, Cloudflare, Atlassian/Jira, PagerDuty, OpenAI, Anthropic, GCP, and live NVD/GitHub CVEs with zero API keys.',
      leadUse: 'Before blaming internal code during a ticket spike, check here first—then hit "AI Outage Impact Brief" to brief stakeholders in seconds.',
      specUse: 'Click "Log Case" on any degraded vendor card to spawn a linked Salesforce/ITIL Case directly into Part 07.',
      controls: [
        ['Sync All Live Feeds', 'Polls all 12+ public Statuspage & Salesforce Trust endpoints live with millisecond ping telemetry.'],
        ['Live CVE & Security Tab', 'Streams newly published Critical/High advisories from GitHub Advisory DB & NVD 2.0 with 1-click AI triage.'],
        ['Add Custom Feed', 'Paste any Statuspage URL (e.g. status.snowflake.com or status.okta.com) to monitor it forever.']
      ],
      links: ['itil-ticket-queue', 'itil-sla-engine']
    },
    'itil-rbac-guard': {
      why: 'Enterprise security layer protecting customer data and enforcing team roles across Dayanidhi (Team Lead), Misba (Specialist), and Bhavana (Specialist), backed by a tamper-evident hash-chained ITIL Audit Trail.',
      leadUse: 'Audit team activity by user in the Hash-Chained Audit Log, tune role permissions, set Idle Auto-Lock timers, and export SOC2-ready CSV logs.',
      specUse: 'Paste raw Salesforce cases, HAR files, or Datadog logs into the PII Scrubber Studio to strip Salesforce session tokens, DD_API_KEYs, AWS keys, emails, and cards before pasting into Jira.',
      controls: [
        ['PII & Log Scrubber Studio', '11 built-in enterprise detectors + custom Regex rule builder + AI SOC2 compliance check.'],
        ['Accounts & RBAC Matrix', 'Shows provisioned accounts and enforces which actions require Team Lead approval.'],
        ['Verify Audit Chain', 'Cryptographically verifies every recorded action hash to prove zero tampering.']
      ],
      links: ['itil-ticket-studio', 'itil-diagnostics']
    },
    'itil-diagnostics': {
      why: 'Self-testing QA suite verifying that all 50 isolated module slots, IndexedDB storage, EventBus, AI Gateway, Live Feeds, and RBAC audit chains run with zero regressions.',
      leadUse: 'Run Full System QA after adding any new module or before deploying to EC2; export a standalone HTML QA sign-off report.',
      specUse: 'Inspect live EventBus events or trigger a safe TTL cache sweep if browser storage feels heavy.',
      controls: [
        ['Run Full System QA', '8-point automated benchmark scoring platform health out of 100.'],
        ['50-Module Matrix & Hot Reload', 'Probe whether a js/*.js file exists and hot-reload modules live without refreshing the browser.'],
        ['Self-Healing Maintenance', 'Safely sweep expired caches, flush AI prompt cache, or download a full Vault backup.']
      ],
      links: ['itil-vault-db', 'ops-home']
    },
    'itil-ticket-queue': {
      why: 'Your main Salesforce Service Cloud & ITIL v4 ticketing command board with dual List Table & Kanban views, live SLA badges, Parent-Child Major Incident hierarchy, and real Salesforce CSV import/export.',
      leadUse: 'Select multiple cases for Team Lead Bulk Actions (reassign across Misba/Bhavana/Dayanidhi, change status, or link duplicates to a Master P0) and run "AI Queue Sweep".',
      specUse: 'Set Omni-Channel presence, claim unassigned intake cases, inspect cases in the quick slide-over drawer, or launch the full Part 08 Console.',
      controls: [
        ['List Table vs. Kanban Board', 'Switch between dense Salesforce list view and swipeable status columns.'],
        ['Import SF CSV / Export CSV', 'Upload real Salesforce Case Report CSVs with automatic column mapping.'],
        ['Slide-Over Quick Inspector', 'Shows agent collision alerts, inline Chatter notes, and 1-click AI Triage without leaving the queue.']
      ],
      links: ['itil-ticket-studio', 'itil-ai-triage', 'itil-sla-engine']
    },
    'itil-ticket-studio': {
      why: 'Full 3-column Salesforce Service Console for deep troubleshooting—combining Email-to-Case public replies, Internal Chatter mentions, live Milestones, Datadog/CMDB telemetry links, and L3 Jira escalation packets.',
      leadUse: 'Click "✅ QA Grade" on any specialist public reply to audit tone/accuracy, generate executive summaries, or convert resolved cases into Dual-Track SOPs.',
      specUse: 'Switch between Public Email-to-Case (with automatic PII leak guard) and Internal Chatter (@Dayanidhi/@Misba/@Bhavana), and generate sanitized L3 Jira packets in 1 click.',
      controls: [
        ['Dual Composer + Merge Chips', 'Insert Quick Ack, Request HAR, or 30m Update with auto-filled customer/case fields.'],
        ['Right Rail: AI / Telemetry / L3', 'Run AI RCA, save Datadog Trace + CMDB CI links, or escalate straight to L3 Engineering.'],
        ['Export Dossier (.html)', 'Generates a standalone offline HTML/Print-PDF case brief with full timeline.']
      ],
      links: ['itil-ticket-queue', 'itil-macro-forge', 'itil-sla-engine']
    },
    'itil-ai-triage': {
      why: 'AI engine that audits every open Salesforce Case for Priority/Queue drift, calculates Enterprise Churn Risk (0–100), clusters duplicate outage tickets automatically, and screens raw incoming emails/alerts.',
      leadUse: 'Click "Auto-Route Unassigned" to balance cases across Dayanidhi, Misba, and Bhavana using live WIP + skill affinity; promote duplicate clusters into a single Master P0.',
      specUse: 'Paste any raw Slack message, email, or Datadog alert into the Intake Sandbox to check for duplicates before opening a new case.',
      controls: [
        ['Live Queue Classifier', 'Flags priority/queue mismatches and churn risks with 1-click Apply.'],
        ['Duplicate & Outage Clusters', 'Groups cases sharing Datadog Trace IDs, CMDB CIs, or HTTP error signatures + drafts AI Customer Broadcasts.'],
        ['Skill Routing Rules', 'Customize team skill coverage and VIP churn keywords (stored in Vault).']
      ],
      links: ['itil-ticket-queue', 'itil-sla-engine', 'itil-live-feeds']
    },
    'itil-sla-engine': {
      why: 'Real-time 1-second Salesforce Entitlement & ITIL OLA/UC countdown board with AI breach-probability forecasting, clock pause/resume, and a multi-timezone Business Hours deadline simulator.',
      leadUse: 'Run "AI SLA Breach-Rescue Plan" at the start of every shift, track internal L3 OLA / vendor UC timers, grant audited +30m SLA waivers, and edit Entitlement policies.',
      specUse: 'Watch live HH:MM:SS countdowns sorted by urgency, pause clocks cleanly on "Waiting on Customer", and calculate exact deadlines for 24x7 vs 8x5 accounts.',
      controls: [
        ['Live Countdown Matrix', '1-second ticking timers + AI Breach Probability % + Pause/Resume clock controls.'],
        ['Internal OLA & Vendor UCs', 'Track L3 Engineering, Stripe, AWS, and Datadog escalation response windows separately from customer SLAs.'],
        ['Timezones & Calculator', 'Live IST (Bengaluru), UTC/EMEA, and US-East business windows + deadline simulator.']
      ],
      links: ['itil-ticket-queue', 'itil-ticket-studio', 'itil-ai-triage']
    },
    'itil-macro-forge': {
      why: 'Salesforce Quick Text library bound live to your active Cases, paired with a 6-mode AI Tone & De-Escalation Rewriter and automatic blame-phrase detector.',
      leadUse: 'Standardize official Team Lead Approved macros, export Salesforce Data Loader Quick Text CSVs, and coach tone quality.',
      specUse: 'Bind any open case to resolve merge fields ({!Contact.FirstName}, {!Case.JiraKey}) automatically, copy or post directly to the Case Feed, or polish rough technical drafts into empathetic English.',
      controls: [
        ['Bound Case Context Bar', 'Switches which Salesforce Case populates live merge fields across every preview.'],
        ['6-Mode AI Tone Lab', 'Rewrites drafts into De-Escalation, C-Suite Exec, Friendly, Technical L2→L3, Outage Update, or 3-Bullet Chatter.'],
        ['Blame-Word & PII Scanner', 'Catches defensive phrases ("your fault", "not our bug") and secrets before you hit send.']
      ],
      links: ['itil-ticket-studio', 'itil-ticket-queue', 'itil-ai-router']
    }
  };

  function getGuideForModule(meta) {
    const rich = RICH_GUIDES[meta.id];
    const hub = HUB_THEMES[meta.hub] || HUB_THEMES.hub1;
    if (rich) return { ...rich, meta, hub, detailed: true };

    return {
      meta,
      hub,
      detailed: false,
      why: `${meta.desc} Part ${meta.part} operates as an isolated plug-in inside ${hub.label} and shares live data automatically with OpsVault, OpsAI, and Salesforce/ITIL cases.`,
      leadUse: `Use Part ${meta.part} during shift leadership, governance reviews, and executive reporting once js/${meta.file} is installed.`,
      specUse: `Launch Part ${meta.part} directly from the ${hub.label} sub-menu or Ctrl+K during day-to-day product support workflows.`,
      controls: [
        ['Isolated Plug-In Architecture', `Lives in js/${meta.file} — drop it into js/ to activate with zero edits to other modules.`],
        ['AI Integration', meta.ai ? 'Connected to Part 03 Universal AI Gateway (BYOK + Zero-Key Local Fallback).' : 'Deterministic high-speed core utility.'],
        ['Role Access', `Designed for: ${meta.roles.map((r) => r.toUpperCase()).join(', ')}.`]
      ],
      links: ['ops-home', 'itil-ticket-queue', 'itil-diagnostics']
    };
  }

  /* ------------------------------------------------------------------------
     STATE & PERSISTENCE FOR MENU ACCORDION & HELP GUIDE
     ------------------------------------------------------------------------ */
  const NAV_PREF_KEY = 'ops360_uxpro_nav_v1';
  const loadNavPrefs = () => {
    try {
      const p = JSON.parse(localStorage.getItem(NAV_PREF_KEY) || 'null');
      if (p) return { accordionMode: Boolean(p.accordionMode), openHubs: new Set(p.openHubs || ['hub1', 'hub2']) };
    } catch {}
    return { accordionMode: false, openHubs: new Set(['hub1', 'hub2']) };
  };
  const navPrefs = loadNavPrefs();
  function saveNavPrefs() {
    localStorage.setItem(NAV_PREF_KEY, JSON.stringify({
      accordionMode: navPrefs.accordionMode,
      openHubs: [...navPrefs.openHubs]
    }));
  }

  let isDecorating = false;
  let activeModId = 'ops-home';
  let helpOpen = false;
  let helpTab = 'current'; // 'current' | 'all50' | 'workflow'
  let helpTargetModId = 'ops-home';
  let helpSearch = '';
  let xrayMode = false;

  /* ------------------------------------------------------------------------
     1. PER-SECTION THEME ENGINE & TOP SECTION BANNER
     ------------------------------------------------------------------------ */
  function getMetaById(id) {
    return (window.OpsModules?.manifest || []).find((m) => m.id === id) || window.OpsModules?.manifest?.[0];
  }

  function applySectionIdentity(modId) {
    const meta = getMetaById(modId);
    if (!meta) return;
    activeModId = meta.id;
    document.documentElement.setAttribute('data-active-hub', meta.hub);
    navPrefs.openHubs.add(meta.hub);
    saveNavPrefs();
    injectSectionContextBanner(meta);
    decorateHomeCards();
  }

  function injectSectionContextBanner(meta) {
    const stage = document.getElementById('moduleStage');
    if (!stage || meta.id === 'ops-home') return;
    if (stage.querySelector('.uxp-section-banner')) return;
    const hub = HUB_THEMES[meta.hub] || HUB_THEMES.hub1;
    const banner = document.createElement('div');
    banner.className = 'uxp-section-banner';
    banner.innerHTML = `
      <div class="uxp-sec-left">
        <span class="uxp-sec-dot"></span>
        <strong>${escapeHtml(hub.label)}</strong>
        <span style="color:var(--text-muted);">•</span>
        <span style="color:var(--text-secondary);">Part ${escapeHtml(meta.part)}: ${escapeHtml(meta.name)}</span>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button type="button" class="uxp-sec-help-btn" data-uxp-open-guide="${escapeHtml(meta.id)}">❓ How to use Part ${escapeHtml(meta.part)}</button>
      </div>
    `;
    banner.querySelector('[data-uxp-open-guide]')?.addEventListener('click', () => openHelpGuide(meta.id, 'current'));
    stage.insertBefore(banner, stage.firstChild);
  }

  function decorateHomeCards() {
    document.querySelectorAll('#moduleStage .mod-card[data-open-mod]').forEach((card) => {
      const meta = getMetaById(card.dataset.openMod);
      if (!meta) return;
      const theme = HUB_THEMES[meta.hub];
      if (theme) {
        card.setAttribute('data-hub-c', meta.hub);
        card.style.setProperty('--card-rgb', theme.rgb);
      }
      card.classList.add('uxp-reactive');
    });
  }

  /* ------------------------------------------------------------------------
     2. ADVANCED ANIMATED SIDEBAR MENU & SUB-MENU DECORATOR
     ------------------------------------------------------------------------ */
  function injectNavControls() {
    const searchWrap = document.querySelector('.sidebar-search-wrap');
    if (!searchWrap || document.getElementById('uxpNavControls')) return;
    const bar = document.createElement('div');
    bar.id = 'uxpNavControls';
    bar.className = 'uxp-nav-controls';
    bar.innerHTML = `
      <button type="button" class="uxp-nav-ctl-btn ${navPrefs.accordionMode ? 'active' : ''}" id="uxpAccBtn" title="Keep only 1 submenu open at a time">Accordion</button>
      <button type="button" class="uxp-nav-ctl-btn" id="uxpExpAllBtn" title="Expand all 8 hubs">Expand</button>
      <button type="button" class="uxp-nav-ctl-btn" id="uxpColAllBtn" title="Collapse all hubs">Collapse</button>
      <button type="button" class="uxp-nav-ctl-btn" id="uxpNavHelpBtn" title="Open Dayanidhi Feature Guide">❓ Help</button>
    `;
    searchWrap.insertAdjacentElement('afterend', bar);

    bar.querySelector('#uxpAccBtn')?.addEventListener('click', (e) => {
      navPrefs.accordionMode = !navPrefs.accordionMode;
      e.currentTarget.classList.toggle('active', navPrefs.accordionMode);
      if (navPrefs.accordionMode) {
        const activeHub = getMetaById(activeModId)?.hub || 'hub1';
        navPrefs.openHubs = new Set([activeHub]);
        applyHubCollapseStates();
      }
      saveNavPrefs();
      window.OpsModules?.toast(navPrefs.accordionMode ? 'Menu Accordion Mode ON (1 hub open at a time).' : 'Menu Multi-Expand Mode ON.');
    });

    bar.querySelector('#uxpExpAllBtn')?.addEventListener('click', () => {
      navPrefs.accordionMode = false;
      bar.querySelector('#uxpAccBtn')?.classList.remove('active');
      Object.keys(HUB_THEMES).forEach((h) => navPrefs.openHubs.add(h));
      saveNavPrefs();
      applyHubCollapseStates();
    });

    bar.querySelector('#uxpColAllBtn')?.addEventListener('click', () => {
      navPrefs.openHubs.clear();
      saveNavPrefs();
      applyHubCollapseStates();
    });

    bar.querySelector('#uxpNavHelpBtn')?.addEventListener('click', () => openHelpGuide(activeModId, 'all50'));
  }

  function applyHubCollapseStates() {
    const filterVal = (document.getElementById('menuFilterInput')?.value || '').trim();
    document.querySelectorAll('#sidebarNav .hub-group').forEach((grp) => {
      const hid = grp.dataset.hubGroup;
      if (filterVal) {
        grp.classList.remove('collapsed');
      } else {
        grp.classList.toggle('collapsed', !navPrefs.openHubs.has(hid));
      }
    });
  }

  function decorateSidebar() {
    const nav = document.getElementById('sidebarNav');
    if (!nav || isDecorating) return;
    isDecorating = true;
    try {
      injectNavControls();
      const filterVal = (document.getElementById('menuFilterInput')?.value || '').trim();

      nav.querySelectorAll('.hub-group').forEach((grp) => {
        const hubId = grp.dataset.hubGroup;
        const toggle = grp.querySelector('.hub-toggle');
        if (!toggle || toggle.dataset.uxpEnhanced) return;
        toggle.dataset.uxpEnhanced = '1';

        // Wrap icon in colored glass pill
        const iconSpan = toggle.querySelector('.hub-title-left > span:first-child');
        if (iconSpan) iconSpan.classList.add('uxp-hub-icon');

        // Wrap badge + animated chevron
        const badge = toggle.querySelector('.hub-badge');
        const rightWrap = document.createElement('span');
        rightWrap.className = 'uxp-hub-right';
        if (badge) rightWrap.appendChild(badge);
        const chev = document.createElement('span');
        chev.className = 'uxp-chev';
        chev.textContent = '▾';
        rightWrap.appendChild(chev);
        toggle.appendChild(rightWrap);

        // Compute loaded/total progress bar
        const [loaded = 0, total = 1] = (badge?.textContent || '0/1').split('/').map(Number);
        const pct = Math.round((loaded / Math.max(total, 1)) * 100);
        const prog = document.createElement('div');
        prog.className = 'uxp-hub-prog';
        prog.innerHTML = `<div class="uxp-hub-prog-fill" style="width:${pct}%"></div>`;
        toggle.insertAdjacentElement('afterend', prog);

        // Sync collapse state on click (runs right after core's toggle)
        toggle.addEventListener('click', () => {
          setTimeout(() => {
            const isNowOpen = !grp.classList.contains('collapsed');
            if (isNowOpen) {
              if (navPrefs.accordionMode) navPrefs.openHubs.clear();
              navPrefs.openHubs.add(hubId);
            } else {
              navPrefs.openHubs.delete(hubId);
            }
            saveNavPrefs();
            if (navPrefs.accordionMode) applyHubCollapseStates();
          }, 0);
        });

        // Enhance each submenu module item
        grp.querySelectorAll('.mod-link').forEach((link) => {
          if (link.dataset.uxpEnhanced) return;
          link.dataset.uxpEnhanced = '1';
          link.classList.add('uxp-reactive');
          const modId = link.dataset.modId;
          const dot = link.querySelector('.mod-dot');

          const rightBox = document.createElement('span');
          rightBox.className = 'uxp-mod-right';

          const helpBtn = document.createElement('span');
          helpBtn.className = 'uxp-inline-help';
          helpBtn.textContent = '?';
          helpBtn.title = 'Open Feature Help Guide';
          helpBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            hideHoverCard();
            openHelpGuide(modId, 'current');
          });

          rightBox.appendChild(helpBtn);
          if (dot) rightBox.appendChild(dot);
          link.appendChild(rightBox);

          // Hover Reach Preview Card (Desktop)
          link.addEventListener('mouseenter', () => showHoverCard(modId, link));
          link.addEventListener('mouseleave', hideHoverCard);
        });

        // Initial collapsed state
        if (!filterVal) {
          grp.classList.toggle('collapsed', !navPrefs.openHubs.has(hubId));
        }
      });
    } finally {
      isDecorating = false;
    }
  }

  /* ------------------------------------------------------------------------
     3. FLOATING HOVER REACH CARD FOR SIDEBAR SUB-MENUS
     ------------------------------------------------------------------------ */
  let hoverCardEl = null;
  let hoverHideTimer = null;

  function ensureHoverCard() {
    if (hoverCardEl) return hoverCardEl;
    hoverCardEl = document.createElement('div');
    hoverCardEl.id = 'uxpHoverCard';
    hoverCardEl.className = 'uxp-hover-card';
    document.body.appendChild(hoverCardEl);
    return hoverCardEl;
  }

  function showHoverCard(modId, anchorEl) {
    if (window.innerWidth <= 900 || xrayMode) return;
    if (hoverHideTimer) { clearTimeout(hoverHideTimer); hoverHideTimer = null; }
    const meta = getMetaById(modId);
    if (!meta) return;
    const guide = getGuideForModule(meta);
    const theme = HUB_THEMES[meta.hub] || HUB_THEMES.hub1;
    const loaded = window.OpsModules?.isLoaded(meta.id);
    const card = ensureHoverCard();

    card.classList.remove('ops-ux-pop-dismissed');
    card.style.display = '';
    card.style.opacity = '';
    card.style.visibility = '';
    card.style.pointerEvents = '';
    card.style.setProperty('--hc-rgb', theme.rgb);
    card.innerHTML = `
      <div class="uxp-hc-top">
        <span class="uxp-hc-hub">${escapeHtml(theme.label)}</span>
        <span class="tag ${loaded ? 'tag-ok' : 'tag-slot'}">${loaded ? '● LIVE' : 'PART ' + escapeHtml(meta.part)}</span>
      </div>
      <div class="uxp-hc-title">${meta.icon} Part ${escapeHtml(meta.part)}: ${escapeHtml(meta.name)}</div>
      <p class="uxp-hc-desc">${escapeHtml(meta.desc)}</p>
      <div class="uxp-hc-use"><strong>Use Case:</strong> ${escapeHtml(guide.why.slice(0, 155))}${guide.why.length > 155 ? '…' : ''}</div>
      <div class="uxp-hc-foot">
        <span>${meta.ai ? '🤖 AI Powered' : '⚙️ Core Engine'} • ${escapeHtml(meta.roles.join(', '))}</span>
        <span>Click <strong>?</strong> for Full Guide</span>
      </div>
    `;

    const rect = anchorEl.getBoundingClientRect();
    const cardH = 225;
    const clampedTop = Math.max(70, Math.min(window.innerHeight - cardH - 16, rect.top - 22));
    card.style.top = `${clampedTop}px`;
    card.style.left = `${Math.min(rect.right + 14, 332)}px`;
    card.classList.add('visible');
  }

  function hideHoverCard() {
    if (hoverHideTimer) clearTimeout(hoverHideTimer);
    hoverHideTimer = setTimeout(() => {
      hoverCardEl?.classList.remove('visible');
    }, 80);
  }

  /* ------------------------------------------------------------------------
     4. GLOBAL CURSOR-FOLLOWING LIQUID SPOTLIGHT ACROSS ENTIRE WEBSITE
     ------------------------------------------------------------------------ */
  const REACTIVE_SELECTOR = [
    '.mod-card', '.kpi-card', '.btn-primary', '.btn-secondary', '.mod-link',
    '.vdb-card', '.vdb-stat', '.air-card', '.air-stat', '.lfd-card', '.lfd-stat', '.lfd-vendor-card',
    '.rbg-card', '.rbg-stat', '.diag-card', '.diag-stat', '.diag-check-item',
    '.tkq-card', '.tkq-stat', '.tkq-kcard', '.tks-card', '.ait-card', '.ait-stat', '.ait-cluster-card',
    '.sla-card', '.sla-stat', '.mcf-card', '.uxp-hcard', '.uxp-enc-item'
  ].join(',');

  let rafPending = false;
  let lastPointerEvt = null;

  function initGlobalHoverReach() {
    if (window.matchMedia('(pointer: coarse)').matches) return; // Skip mouse spotlight on pure touch devices
    document.addEventListener('pointermove', (e) => {
      lastPointerEvt = e;
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        const evt = lastPointerEvt;
        if (!evt) return;

        // 1. Update cursor-following spotlight on any reactive surface under pointer
        const target = evt.target?.closest?.(REACTIVE_SELECTOR);
        if (target) {
          if (!target.classList.contains('uxp-reactive')) target.classList.add('uxp-reactive');
          const rect = target.getBoundingClientRect();
          target.style.setProperty('--hx', `${evt.clientX - rect.left}px`);
          target.style.setProperty('--hy', `${evt.clientY - rect.top}px`);
        }

        // 2. If X-Ray Interactive Help Mode is active, update floating explainer
        if (xrayMode) updateXrayTooltip(evt);
      });
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     5. INTERACTIVE X-RAY HOVER HELP MODE (EXPLAINS ANY UI ELEMENT ON HOVER)
     ------------------------------------------------------------------------ */
  let xrayTipEl = null;
  let xrayBannerEl = null;

  const XRAY_DICTIONARY = [
    { sel: '#cmdPaletteBtn', title: 'Global Command Palette (Ctrl+K)', text: 'Type any keyword (e.g. "Salesforce", "Datadog", "SLA", "lock") to jump instantly to any of the 50 modules.' },
    { sel: '.role-switcher', title: 'Role Perspective Switcher', text: 'Dayanidhi can flip between Team Lead (QA, Bulk Actions, Policies), Specialist (Support Execution), and Exec (Read-Only). Misba & Bhavana are locked to Specialist.' },
    { sel: '#liveSyncPill', title: 'Live Public Outage Sync (Part 04)', text: 'Polls real-time Datadog, Salesforce Trust, GitHub, Cloudflare & OpenAI status feeds with zero API key. Green = Operational, Amber = Degraded, Red = Outage.' },
    { sel: '#aiEnginePill', title: 'Universal AI Gateway (Part 03)', text: 'Shows whether OpsCommand is running on your BYOK key (OpenRouter/Gemini/OpenAI/Groq) or the built-in Zero-Key Local ITIL Engine.' },
    { sel: '#themeToggleBtn', title: 'Liquid Glass Theme Switcher', text: 'Switches smoothly between Dark Obsidian Glass and Light Frosted Pearl Glass across all 50 modules.' },
    { sel: '#topLockBtn, #sidebarLockBtn', title: 'Lock / Switch Account (Alt+L)', text: 'Locks the workspace back to the Liquid-Glass Login Gate so Dayanidhi, Misba, or Bhavana can sign in cleanly.' },
    { sel: '#menuFilterInput', title: 'Instant 50-Tool Filter', text: 'Filters all 8 Hubs and 50 sub-menu tools live as you type.' },
    { sel: '.uxp-nav-controls', title: 'Advanced Sub-Menu Controls', text: 'Toggle Accordion Mode (only 1 hub open at once), Expand All, Collapse All, or open the 50-Module Guide.' },
    { sel: '.workspace-tabs', title: 'Multi-Tab Workspace Bar', text: 'Keep up to 8 ITIL, Salesforce, and Datadog modules open side-by-side and switch without losing state.' }
  ];

  function toggleXrayMode(forceState) {
    xrayMode = forceState !== undefined ? forceState : !xrayMode;
    document.getElementById('uxpFabHelp')?.classList.toggle('xray-on', xrayMode);

    if (xrayMode) {
      hideHoverCard();
      if (!xrayTipEl) {
        xrayTipEl = document.createElement('div');
        xrayTipEl.className = 'uxp-xray-tooltip';
        document.body.appendChild(xrayTipEl);
      }
      if (!xrayBannerEl) {
        xrayBannerEl = document.createElement('div');
        xrayBannerEl.className = 'uxp-xray-banner';
        xrayBannerEl.innerHTML = `<span>🔍 Interactive Hover Guide ACTIVE — Hover over any button, menu, or card to see what it does</span><button type="button" id="uxpExitXray">Exit (ESC)</button>`;
        document.body.appendChild(xrayBannerEl);
        xrayBannerEl.querySelector('#uxpExitXray')?.addEventListener('click', () => toggleXrayMode(false));
      }
      xrayBannerEl.hidden = false;
      closeHelpGuide();
    } else {
      xrayTipEl?.classList.remove('show');
      if (xrayBannerEl) xrayBannerEl.hidden = true;
    }
  }

  function updateXrayTooltip(evt) {
    if (!xrayTipEl) return;
    const el = evt.target;
    if (!el || el.closest('.uxp-xray-banner') || el.closest('.uxp-help-drawer')) {
      xrayTipEl.classList.remove('show');
      return;
    }

    let title = '';
    let desc = '';

    // 1. Check explicit dictionary
    for (const item of XRAY_DICTIONARY) {
      if (el.closest(item.sel)) { title = item.title; desc = item.text; break; }
    }

    // 2. Check sidebar module link
    if (!title) {
      const modBtn = el.closest('.mod-link[data-mod-id]');
      if (modBtn) {
        const meta = getMetaById(modBtn.dataset.modId);
        if (meta) { title = `${meta.icon} Part ${meta.part}: ${meta.name}`; desc = getGuideForModule(meta).why; }
      }
    }

    // 3. Check generic interactive buttons / inputs / stat cards with title/aria/text
    if (!title) {
      const ctrl = el.closest('button, select, input, .kpi-card, .tkq-stat, .sla-stat, .ait-stat, .vdb-stat, .lfd-stat, .rbg-stat, .diag-stat');
      if (ctrl) {
        const lbl = ctrl.getAttribute('title') || ctrl.getAttribute('aria-label') || ctrl.getAttribute('placeholder') || ctrl.textContent?.trim().replace(/\s+/g, ' ').slice(0, 65);
        if (lbl) {
          const curMeta = getMetaById(activeModId);
          title = ctrl.tagName === 'BUTTON' ? `Action: ${lbl}` : `Control: ${lbl}`;
          desc = ctrl.getAttribute('title') || `Interactive control inside Part ${curMeta?.part || '01'} (${curMeta?.name || 'OpsCommand 360'}). Press Alt+H for the full module guide.`;
        }
      }
    }

    if (!title) {
      xrayTipEl.classList.remove('show');
      return;
    }

    xrayTipEl.innerHTML = `<strong style="display:block;margin-bottom:3px;color:var(--sec-c);">${escapeHtml(title)}</strong><span>${escapeHtml(desc)}</span>`;
    const x = Math.min(window.innerWidth - 330, evt.clientX + 16);
    const y = Math.min(window.innerHeight - 130, evt.clientY + 18);
    xrayTipEl.style.left = `${Math.max(12, x)}px`;
    xrayTipEl.style.top = `${Math.max(12, y)}px`;
    xrayTipEl.classList.add('show');
  }

  /* ------------------------------------------------------------------------
     6. IN-APP HELP & FEATURE GUIDE DRAWER (DAYANIDHI EDITION)
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function injectHelpTriggers() {
    // 1. Topbar Guide Pill
    const topRight = document.querySelector('.topbar-right');
    if (topRight && !document.getElementById('uxpTopHelpBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'uxpTopHelpBtn';
      btn.className = 'uxp-help-pill';
      btn.title = 'Open In-App Feature & Help Guide (Alt+H)';
      btn.innerHTML = `<span>❓</span><span class="uxp-hp-lbl">Guide</span>`;
      btn.addEventListener('click', () => openHelpGuide(activeModId, 'current'));
      const themeBtn = document.getElementById('themeToggleBtn');
      if (themeBtn) topRight.insertBefore(btn, themeBtn);
      else topRight.appendChild(btn);
    }

    // 2. Floating Bottom-Right Quick Help Button
    if (!document.getElementById('uxpFabHelp')) {
      const fab = document.createElement('button');
      fab.type = 'button';
      fab.id = 'uxpFabHelp';
      fab.className = 'uxp-fab-help';
      fab.title = 'Open Feature Help Guide (Alt+H)';
      fab.innerHTML = `<span>❓</span><span>Feature Guide</span>`;
      fab.addEventListener('click', () => {
        if (xrayMode) toggleXrayMode(false);
        else openHelpGuide(activeModId, 'current');
      });
      document.body.appendChild(fab);
    }
  }

  function openHelpGuide(modId = activeModId, tab = 'current') {
    helpOpen = true;
    helpTargetModId = modId || activeModId || 'ops-home';
    helpTab = tab;
    renderHelpDrawer();
  }

  function closeHelpGuide() {
    helpOpen = false;
    document.getElementById('uxpHelpBackdrop')?.remove();
  }

  function renderHelpDrawer() {
    document.getElementById('uxpHelpBackdrop')?.remove();
    if (!helpOpen) return;

    const meta = getMetaById(helpTargetModId) || getMetaById('ops-home');
    const guide = getGuideForModule(meta);
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const manifest = window.OpsModules?.manifest || [];

    const backdrop = document.createElement('div');
    backdrop.id = 'uxpHelpBackdrop';
    backdrop.className = 'uxp-help-backdrop';
    backdrop.innerHTML = `
      <aside class="uxp-help-drawer" role="dialog" aria-modal="true" aria-label="OpsCommand 360 Feature Guide">
        <div class="uxp-help-head">
          <div>
            <h3>📘 OpsCommand 360 — In-App Feature Guide</h3>
            <p>Tailored playbook for <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.role.toUpperCase())}) • Built for Dayanidhi's Support Team</p>
          </div>
          <div style="display:flex;gap:7px;">
            <button type="button" class="btn-secondary" style="padding:6px 11px;font-size:12px;" id="uxpStartXrayBtn" title="Hover any button on screen to see what it does">🔍 Hover X-Ray</button>
            <button type="button" class="icon-btn" id="uxpCloseHelpBtn">✕</button>
          </div>
        </div>

        <div class="uxp-help-tabs">
          <button type="button" class="uxp-htab ${helpTab === 'current' ? 'active' : ''}" data-htab="current">🎯 Part ${meta.part}: ${escapeHtml(meta.name.slice(0, 22))}</button>
          <button type="button" class="uxp-htab ${helpTab === 'all50' ? 'active' : ''}" data-htab="all50">📚 All 50 Tools Guide</button>
          <button type="button" class="uxp-htab ${helpTab === 'workflow' ? 'active' : ''}" data-htab="workflow">🚀 Daily Shift Playbook</button>
        </div>

        <div class="uxp-help-body">
          ${helpTab === 'current' ? renderCurrentGuideBody(guide) : ''}
          ${helpTab === 'all50' ? renderAll50GuideBody(manifest) : ''}
          ${helpTab === 'workflow' ? renderWorkflowGuideBody() : ''}
        </div>
      </aside>
    `;

    document.body.appendChild(backdrop);

    backdrop.addEventListener('click', (e) => { if (e.target.id === 'uxpHelpBackdrop') closeHelpGuide(); });
    backdrop.querySelector('#uxpCloseHelpBtn')?.addEventListener('click', closeHelpGuide);
    backdrop.querySelector('#uxpStartXrayBtn')?.addEventListener('click', () => toggleXrayMode(true));

    backdrop.querySelectorAll('[data-htab]').forEach((btn) => {
      btn.addEventListener('click', () => { helpTab = btn.dataset.htab; renderHelpDrawer(); });
    });

    backdrop.querySelectorAll('[data-jump-mod]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.jumpMod;
        closeHelpGuide();
        window.OpsModules?.open(id);
      });
    });

    backdrop.querySelectorAll('[data-read-guide]').forEach((btn) => {
      btn.addEventListener('click', () => {
        helpTargetModId = btn.dataset.readGuide;
        helpTab = 'current';
        renderHelpDrawer();
      });
    });

    const encSearch = backdrop.querySelector('#uxpEncSearch');
    if (encSearch) {
      encSearch.addEventListener('input', (e) => {
        helpSearch = e.target.value;
        const pos = e.target.selectionStart;
        renderHelpDrawer();
        const next = document.getElementById('uxpEncSearch');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
  }

  function renderCurrentGuideBody(g) {
    const isLoaded = window.OpsModules?.isLoaded(g.meta.id);
    return `
      <div class="uxp-hcard" style="border-left:4px solid ${g.hub.color};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span class="tag" style="background:rgba(${g.hub.rgb},0.18);color:${g.hub.color};">${g.hub.label} • PART ${g.meta.part}</span>
          <span class="tag ${isLoaded ? 'tag-ok' : 'tag-slot'}">${isLoaded ? '● LIVE & READY' : 'UPCOMING SLOT'}</span>
        </div>
        <h4 style="font-size:17px;">${g.meta.icon} ${escapeHtml(g.meta.name)}</h4>
        <p>${escapeHtml(g.why)}</p>
        ${g.meta.id !== activeModId ? `<div style="margin-top:12px;"><button type="button" class="btn-primary" style="padding:8px 14px;font-size:12.5px;" data-jump-mod="${g.meta.id}">Launch Part ${g.meta.part} →</button></div>` : ''}
      </div>

      <div class="uxp-role-grid">
        <div class="uxp-hcard">
          <h4>👥 For Dayanidhi (Team Lead)</h4>
          <p>${escapeHtml(g.leadUse)}</p>
        </div>
        <div class="uxp-hcard">
          <h4>🎧 For Misba &amp; Bhavana (Specialists)</h4>
          <p>${escapeHtml(g.specUse)}</p>
        </div>
      </div>

      <div class="uxp-hcard">
        <h4>🎛️ Key Features &amp; Controls Explained</h4>
        <div class="uxp-feat-list">
          ${g.controls.map(([title, desc]) => `
            <div class="uxp-feat-row">
              <strong>${escapeHtml(title)}</strong>
              <span>${escapeHtml(desc)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="uxp-hcard">
        <h4>🔗 Connected Modules (Jump Directly)</h4>
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">
          ${(g.links || []).map((id) => {
            const lm = getMetaById(id);
            if (!lm) return '';
            return `<button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" data-jump-mod="${lm.id}">${lm.icon} Part ${lm.part}: ${escapeHtml(lm.name)}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function renderAll50GuideBody(manifest) {
    const q = helpSearch.trim().toLowerCase();
    const list = manifest.filter((m) => !q || m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q) || m.part.includes(q) || (HUB_THEMES[m.hub]?.label || '').toLowerCase().includes(q));
    return `
      <input type="search" id="uxpEncSearch" class="tkq-input" style="width:100%;padding:11px 14px;border-radius:12px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);" value="${escapeHtml(helpSearch)}" placeholder="Search any of 50 features (e.g. Salesforce, Datadog, SLA, Macro, QA, Roster)..." />
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${list.map((m) => {
          const theme = HUB_THEMES[m.hub] || HUB_THEMES.hub1;
          const live = window.OpsModules?.isLoaded(m.id);
          return `
            <div class="uxp-enc-item" style="border-left:4px solid ${theme.color};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong>${m.icon} Part ${m.part}: ${escapeHtml(m.name)}</strong>
                <span class="tag ${live ? 'tag-ok' : 'tag-slot'}">${live ? 'LIVE' : 'PART ' + m.part}</span>
              </div>
              <div style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(m.desc)}</div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px;">
                <span style="font-size:11px;color:${theme.color};font-weight:700;">${theme.label}</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn-secondary" style="padding:4px 10px;font-size:11.5px;" data-read-guide="${m.id}">📖 Read Guide</button>
                  <button type="button" class="btn-primary" style="padding:4px 10px;font-size:11.5px;" data-jump-mod="${m.id}">Open →</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderWorkflowGuideBody() {
    return `
      <div class="uxp-hcard">
        <h4>🌅 5-Step Daily Support Shift Playbook (Dayanidhi, Misba &amp; Bhavana)</h4>
        <div class="uxp-feat-list">
          <div class="uxp-feat-row"><strong>Step 1 — Check Live Outage Radar (Part 04)</strong><span>Verify Datadog, Salesforce Trust, GitHub, Cloudflare &amp; OpenAI health before investigating customer reports.</span></div>
          <div class="uxp-feat-row"><strong>Step 2 — Triage &amp; Auto-Cluster (Parts 07 &amp; 09)</strong><span>Open the Salesforce Multi-Queue Board, import CSV cases if needed, and run AI Auto-Classifier to spot duplicate outage storms &amp; high churn accounts.</span></div>
          <div class="uxp-feat-row"><strong>Step 3 — Defend SLAs &amp; OLAs (Part 10)</strong><span>Check live 1-second Salesforce Milestone countdowns and run "AI SLA Breach-Rescue Plan" to prevent breaches before they happen.</span></div>
          <div class="uxp-feat-row"><strong>Step 4 — Reply Safely &amp; Escalate Cleanly (Parts 05, 08 &amp; 11)</strong><span>Use Salesforce Quick Text Macros + AI Tone Rewriter in Part 11 or Part 08 Console; PII Scrubber automatically protects secrets before posting to L3 Jira.</span></div>
          <div class="uxp-feat-row"><strong>Step 5 — Lead QA &amp; Cross-Device Sync (Parts 02, 05 &amp; 06)</strong><span>Dayanidhi audits replies via inline QA Grade, reviews the Hash-Chained Audit Log, and syncs work across devices via Private GitHub Gist.</span></div>
        </div>
      </div>

      <div class="uxp-hcard">
        <h4>⌨️ Keyboard Shortcuts &amp; Team Accounts</h4>
        <div class="uxp-feat-list">
          <div class="uxp-feat-row"><strong>Shortcuts</strong><span><code>Ctrl+K</code> Jump to any of 50 tools &nbsp;•&nbsp; <code>Alt+H</code> Open Feature Guide &nbsp;•&nbsp; <code>Alt+L</code> Lock / Switch Account &nbsp;•&nbsp; <code>ESC</code> Close modals or X-Ray mode.</span></div>
          <div class="uxp-feat-row"><strong>Provisioned Accounts</strong><span><strong>Dayanidhi</strong> (Team Lead + Specialist + Exec) • <strong>Misba</strong> (Product Support Specialist) • <strong>Bhavana</strong> (Product Support Specialist).</span></div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     7. BOOTSTRAP, MUTATION OBSERVER & GLOBAL API (window.OpsHelp)
     ------------------------------------------------------------------------ */
  window.OpsHelp = {
    open: openHelpGuide,
    close: closeHelpGuide,
    toggleXray: toggleXrayMode,
    getGuide: (id) => getGuideForModule(getMetaById(id || activeModId))
  };

  function bootUxPro() {
    injectHelpTriggers();
    initGlobalHoverReach();
    decorateSidebar();
    applySectionIdentity('ops-home');

    // Observe #sidebarNav so whenever itil-core.js re-renders the menu, animations & colors re-apply instantly
    const nav = document.getElementById('sidebarNav');
    if (nav) {
      const obs = new MutationObserver(() => decorateSidebar());
      obs.observe(nav, { childList: true });
    }

    // Re-attach section banner if a mounted module re-renders #moduleStage
    const stageEl = document.getElementById('moduleStage');
    if (stageEl) {
      const stageObs = new MutationObserver(() => {
        if (activeModId && activeModId !== 'ops-home' && !stageEl.querySelector('.uxp-section-banner')) {
          const meta = getMetaById(activeModId);
          if (meta) injectSectionContextBanner(meta);
        }
      });
      stageObs.observe(stageEl, { childList: true });
    }

    // Listen to module navigation & role events
    window.OpsBus?.on('module:mounted', (p) => {
      if (p?.id) applySectionIdentity(p.id);
      decorateSidebar();
    });
    window.OpsBus?.on('auth:unlocked', () => {
      setTimeout(() => {
        injectHelpTriggers();
        decorateSidebar();
        applySectionIdentity(activeModId);
      }, 60);
    });
    window.OpsBus?.on('role:changed', () => {
      setTimeout(() => decorateSidebar(), 30);
    });

    // Global Help Shortcuts (Alt+H / F1 / ESC)
    document.addEventListener('keydown', (e) => {
      const authGate = document.getElementById('authGate');
      if (authGate && !authGate.hidden) return;
      if (e.altKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        if (helpOpen) closeHelpGuide();
        else openHelpGuide(activeModId, 'current');
      } else if (e.key === 'F1') {
        e.preventDefault();
        openHelpGuide(activeModId, 'current');
      } else if (e.key === 'Escape') {
        if (xrayMode) toggleXrayMode(false);
        if (helpOpen) closeHelpGuide();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootUxPro);
  } else {
    bootUxPro();
  }
})();

/* ==========================================================================
   Draggable Feature Guide Pill (Mouse + Touch + Viewport Clamp + Persistence)
   ========================================================================== */
(function () {
  'use strict';
  const POS_KEY = 'ops360_fab_pos_v1';
  let justDragged = false;

  // Cancel the click event that fires right after a drag drop
  document.addEventListener('click', (e) => {
    if (justDragged && e.target?.closest?.('#uxpFabHelp')) {
      e.stopPropagation();
      e.preventDefault();
      justDragged = false;
    }
  }, true);

  function clampAndApply(fab, left, top) {
    const pad = 10;
    fab.dataset.uxpPos = 'custom';
    fab.style.removeProperty('inset');
    fab.style.setProperty('right', 'auto', 'important');
    fab.style.setProperty('bottom', 'auto', 'important');
    fab.style.setProperty('width', 'max-content', 'important');
    fab.style.setProperty('max-width', '240px', 'important');
    fab.style.setProperty('height', 'auto', 'important');
    fab.style.setProperty('max-height', '54px', 'important');
    const rect = fab.getBoundingClientRect();
    const w = Math.min(240, Math.max(80, rect.width || 156));
    const h = Math.min(54, Math.max(32, rect.height || 44));
    const safeLeft = Math.max(pad, Math.min(window.innerWidth - w - pad, left));
    const safeTop = Math.max(pad, Math.min(window.innerHeight - h - pad, top));
    fab.style.setProperty('left', `${Math.round(safeLeft)}px`, 'important');
    fab.style.setProperty('top', `${Math.round(safeTop)}px`, 'important');
    return { left: Math.round(safeLeft), top: Math.round(safeTop) };
  }

  function restorePosition(fab) {
    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
      if (saved && Number.isFinite(saved.left) && Number.isFinite(saved.top)) {
        clampAndApply(fab, saved.left, saved.top);
      }
    } catch {}
  }

  function makeFabDraggable() {
    const fab = document.getElementById('uxpFabHelp');
    if (!fab || fab.dataset.uxpDragReady) return;
    fab.dataset.uxpDragReady = '1';
    fab.title = 'Drag anywhere to move • Click to open Feature Guide (Alt+H)';

    if (!fab.querySelector('.uxp-fab-grip')) {
      const grip = document.createElement('span');
      grip.className = 'uxp-fab-grip';
      grip.textContent = '⋮⋮';
      fab.insertBefore(grip, fab.firstChild);
    }

    restorePosition(fab);

    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    fab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const rect = fab.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      fab.setPointerCapture?.(e.pointerId);
    });

    fab.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 5) {
        moved = true;
        fab.classList.add('uxp-dragging');
      }
      if (moved) {
        clampAndApply(fab, origLeft + dx, origTop + dy);
      }
    });

    const finishDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      fab.releasePointerCapture?.(e.pointerId);
      fab.classList.remove('uxp-dragging');
      if (moved) {
        justDragged = true;
        const rect = fab.getBoundingClientRect();
        const pos = clampAndApply(fab, rect.left, rect.top);
        localStorage.setItem(POS_KEY, JSON.stringify(pos));
        setTimeout(() => { justDragged = false; }, 180);
      }
    };

    fab.addEventListener('pointerup', finishDrag);
    fab.addEventListener('pointercancel', finishDrag);

    window.addEventListener('resize', () => {
      if (fab.style.left) {
        const rect = fab.getBoundingClientRect();
        clampAndApply(fab, rect.left, rect.top);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(makeFabDraggable, 40));
  } else {
    setTimeout(makeFabDraggable, 40);
  }
  window.OpsBus?.on('auth:unlocked', () => setTimeout(makeFabDraggable, 80));
})();