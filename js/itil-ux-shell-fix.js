/* ==========================================================================
   OPSCOMMAND 360 — Full-Width Fluid Workspace, Desktop Push-Sidebar &
   Buttery 60fps Shell Optimizer (v6)
   File: js/itil-ux-shell-fix.js  (Load LAST in index.html)
   Behavior:
     - Desktop (>1024px): Clicking ☰ smoothly slides #sidebar out AND adjusts
       the main screen width beside it (zero overlap, zero dark overlay).
       Clicking anywhere outside #sidebar smoothly slides it back inside and
       expands content across 100% of the viewport.
     - Mobile (<=1024px): Crisp solid-opaque slide-in drawer over a clean
       click-outside scrim + swipe-left + Pull-to-Refresh.
     - Full-Width Content: Removes artificial 1440px caps so modules fill the
       screen cleanly when the sidebar is collapsed.
     - Strict height-animated Accordion + instant info-popover dismissal.
   ========================================================================== */
(function () {
  'use strict';

  if (window.__opsUxShellFixV6Loaded) return;
  window.__opsUxShellFixV6Loaded = true;

  const MOBILE_BP = 1024;
  const SB_WIDTH = 312;
  const EASE_BUTTER = 'cubic-bezier(0.22, 1, 0.36, 1)';

  const STATE = {
    accordionMode: true,
    openHubKey: '',
    sidebarOpen: false,
    dismissLockUntil: 0,
    touchStartX: 0,
    touchStartY: 0,
    pullStartY: 0,
    pullDist: 0,
    pulling: false,
    refreshing: false,
    syncing: false
  };

  /* ------------------------------------------------------------------------
     1. FULL-WIDTH FLUID + SYNCHRONIZED PUSH-LAYOUT + 60FPS GPU STYLES
     ------------------------------------------------------------------------ */
  function injectStyles() {
    [
      'ops-ux-shell-fix-css',
      'ops-ux-shell-fix-v2-css',
      'ops-ux-shell-fix-v3-css',
      'ops-ux-shell-fix-v4-css',
      'ops-ux-shell-fix-v5-css'
    ].forEach((id) => document.getElementById(id)?.remove());

    if (document.getElementById('ops-ux-shell-fix-v6-css')) return;

    const style = document.createElement('style');
    style.id = 'ops-ux-shell-fix-v6-css';
    style.textContent = `
      /* === SMOOTH KEYFRAMES === */
      @keyframes opsV6ViewIn {
        from { opacity: 0; transform: translate3d(0, 8px, 0); }
        to   { opacity: 1; transform: translate3d(0, 0, 0); }
      }
      @keyframes opsV6Spin {
        to { transform: rotate(360deg); }
      }

      html {
        scroll-behavior: smooth;
      }

      /* === SILKY INTERACTIVE TRANSITIONS === */
      button, .btn-primary, .btn-secondary, .hub-toggle, .tab-item, .role-btn, .status-pill, .mod-card {
        transition:
          transform 180ms ${EASE_BUTTER},
          background-color 180ms ease,
          border-color 180ms ease,
          box-shadow 200ms ease,
          opacity 180ms ease;
      }
      button:active:not(:disabled) {
        transform: scale(0.97);
      }

      #moduleContainer > *, main > section:first-child, .workspace-body > * {
        animation: opsV6ViewIn 240ms ${EASE_BUTTER};
      }

      /* === GPU PAINT OPTIMIZATION (KEEPS DESKTOP PUSH & SCROLL AT 60FPS IN DARK/LIGHT) === */
      html:not([data-theme="liquid"]) .mod-card,
      html:not([data-theme="liquid"]) .kpi-card,
      .acd-pick-card, .acd-dock, .acd-rail, .acd-filter-shell, .acd-topbar,
      .cop-card, .cop-stat, .aut-card, .aut-stat, .pub-card, .pub-stat,
      .noc-card, .noc-stat, .pwa-card, .pwa-stat {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      .mod-card {
        content-visibility: auto;
        contain-intrinsic-size: auto 175px;
      }
      .mod-card:hover {
        transform: translate3d(0, -2px, 0);
      }

      /* === FULL-WIDTH FLUID WORKSPACE (NO DEAD LEFT/RIGHT MARGINS!) === */
      #appShell {
        display: flex !important;
        width: 100% !important;
        min-height: 100vh;
        overflow-x: hidden;
        z-index: auto !important;
        filter: none !important;
        transform: none !important;
      }

      /* Main workspace column: fills 100% when closed, smoothly adjusts beside #sidebar on desktop */
      #appShell > :not(#sidebar) {
        box-sizing: border-box !important;
        flex: 1 1 100% !important;
        width: 100% !important;
        min-width: 0 !important;
        padding-left: 0 !important;
        transition: padding-left 320ms ${EASE_BUTTER} !important;
        will-change: padding-left;
      }

      /* Remove artificial 1440px caps on module root wrappers so content fills the full viewport */
      .acd-wrap, .cop-wrap, .aut-wrap, .pub-wrap, .noc-wrap, .pwa-wrap,
      #moduleContainer > div,
      #mainContent > div,
      .main-content > div,
      .workspace-body > div,
      .module-stage > div,
      main > div:not([role="dialog"]) {
        max-width: none !important;
      }

      /* Balanced wide-screen proportions for Part 45 Video Studio */
      @media (min-width: 1520px) {
        .acd-cinema-grid:not(.theater) {
          grid-template-columns: minmax(0, 1fr) 410px !important;
        }
      }

      /* === #sidebar: GPU SLIDE-IN/OUT (312px) === */
      #sidebar {
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        bottom: 0 !important;
        right: auto !important;
        width: ${SB_WIDTH}px !important;
        min-width: 0 !important;
        max-width: 85vw !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        margin: 0 !important;
        display: flex !important;
        flex-direction: column !important;
        visibility: visible !important;
        opacity: 1 !important;
        z-index: 920 !important;
        background: #f8fafc !important;
        border-right: 1px solid rgba(148, 163, 184, 0.28) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        filter: none !important;
        transform: translate3d(-104%, 0, 0) !important;
        pointer-events: none !important;
        box-shadow: none !important;
        transition:
          transform 320ms ${EASE_BUTTER},
          box-shadow 320ms ${EASE_BUTTER} !important;
        will-change: transform;
      }
      html[data-theme="dark"] #sidebar {
        background: #0b1220 !important;
        border-right: 1px solid rgba(148, 163, 184, 0.22) !important;
      }
      html[data-theme="liquid"] #sidebar {
        background: linear-gradient(155deg, rgba(255, 255, 255, 0.62) 0%, rgba(255, 255, 255, 0.34) 46%, rgba(224, 242, 254, 0.48) 100%) !important;
        backdrop-filter: var(--blur-glass) !important;
        -webkit-backdrop-filter: var(--blur-glass) !important;
      }
      #sidebar .sidebar-footer {
        background: #ffffff !important;
      }
      html[data-theme="dark"] #sidebar .sidebar-footer {
        background: #0f172a !important;
      }
      html[data-theme="liquid"] #sidebar .sidebar-footer {
        background: rgba(255, 255, 255, 0.46) !important;
      }
      body.ops-drawer-open #sidebar {
        transform: translate3d(0, 0, 0) !important;
        pointer-events: auto !important;
      }

      /* === DESKTOP (>1024px): PUSH & ADJUST MAIN SCREEN (ZERO OVERLAP, ZERO DARK SCRIM) === */
      @media (min-width: 1025px) {
        body.ops-drawer-open #appShell > :not(#sidebar) {
          padding-left: ${SB_WIDTH}px !important;
        }
        body.ops-drawer-open #sidebar {
          box-shadow: 4px 0 24px rgba(2, 6, 23, 0.08) !important;
        }
        /* No dimming scrim on desktop so adjusted workspace stays crisp and readable */
        #opsUxScrim {
          display: none !important;
        }
      }

      /* === MOBILE & TABLET (<=1024px): CRISP OVERLAY DRAWER + SCRIM === */
      #opsUxScrim {
        position: fixed;
        inset: 0;
        z-index: 910;
        background: rgba(2, 6, 23, 0.50);
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        opacity: 0;
        pointer-events: none;
        transition: opacity 260ms ${EASE_BUTTER};
        will-change: opacity;
      }
      #opsUxScrim.active {
        opacity: 1;
        pointer-events: auto;
      }
      @media (max-width: 1024px) {
        body.ops-drawer-open {
          overflow: hidden !important;
        }
        body.ops-drawer-open #sidebar {
          box-shadow: 18px 0 48px rgba(2, 6, 23, 0.44) !important;
        }
        body.ops-drawer-open #opsFloatingCopilotFab,
        body.ops-drawer-open .ops-ux-guide-fab {
          opacity: 0 !important;
          pointer-events: none !important;
          transform: translate3d(0, 14px, 0) !important;
        }
      }

      /* === CLEAN 4-BUTTON #uxpNavControls (NO OVERFLOW) === */
      #uxpNavControls {
        display: flex !important;
        flex-wrap: nowrap !important;
        align-items: center !important;
        gap: 5px !important;
        padding: 6px 10px !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        width: 100% !important;
      }
      #uxpNavControls .uxp-nav-ctl-btn {
        flex: 1 1 auto !important;
        min-width: 0 !important;
        padding: 5px 6px !important;
        font-size: 11px !important;
        justify-content: center !important;
        white-space: nowrap !important;
      }

      /* === SILKY HEIGHT-ANIMATED ACCORDION === */
      #sidebarNav {
        flex: 1 1 auto !important;
        min-height: 0 !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch;
        overscroll-behavior: contain;
      }
      #sidebarNav > .hub-group {
        display: block !important;
        visibility: visible !important;
        opacity: 1 !important;
      }
      #sidebarNav > .hub-group > .hub-toggle {
        cursor: pointer !important;
        user-select: none;
      }
      #sidebarNav > .hub-group .uxp-chev {
        display: inline-block !important;
        transition: transform 280ms ${EASE_BUTTER} !important;
        will-change: transform;
      }
      #sidebarNav > .hub-group.ops-acc-closed .uxp-chev {
        transform: rotate(-90deg) !important;
      }
      #sidebarNav > .hub-group.ops-acc-open .uxp-chev {
        transform: rotate(0deg) !important;
      }
      .ops-acc-panel {
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        transition:
          height 300ms ${EASE_BUTTER},
          opacity 240ms ease,
          transform 300ms ${EASE_BUTTER} !important;
        will-change: height, opacity, transform;
      }

      /* === POPOVER DISMISSAL & ✕ BUTTON === */
      .ops-ux-pop-dismissed {
        display: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
        pointer-events: none !important;
      }
      .ops-ux-pop-close {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 10;
        width: 24px;
        height: 24px;
        border-radius: 999px;
        border: 1px solid rgba(148, 163, 184, 0.45);
        background: rgba(15, 23, 42, 0.12);
        color: inherit;
        font-size: 12px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .ops-ux-pop-close:hover {
        background: rgba(244, 63, 94, 0.18);
        border-color: rgba(244, 63, 94, 0.55);
        color: #f43f5e;
      }

      /* === PULL-TO-REFRESH SPRING PILL === */
      #opsPullRefreshPill {
        position: fixed;
        top: 14px;
        left: 50%;
        z-index: 9985;
        transform: translate3d(-50%, -86px, 0);
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 16px;
        border-radius: 999px;
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid rgba(56, 189, 248, 0.45);
        box-shadow: 0 10px 28px rgba(2, 6, 23, 0.28);
        font-family: var(--font-sans, system-ui, sans-serif);
        font-size: 12.5px;
        font-weight: 700;
        pointer-events: none;
        transition: transform 240ms ${EASE_BUTTER}, background-color 180ms ease;
        will-change: transform;
      }
      #opsPullRefreshPill.ready {
        background: linear-gradient(135deg, #4f46e5, #0ea5e9);
        border-color: transparent;
      }
      #opsPullRefreshPill .ops-ptr-spin { display: inline-block; }
      #opsPullRefreshPill.spinning .ops-ptr-spin { animation: opsV6Spin 680ms linear infinite; }

      /* === FLOATING PILLS (ZERO COLLISION & NO DRAG STRETCH) === */
      #opsFloatingCopilotFab {
        z-index: 840 !important;
        bottom: 66px !important;
        right: 18px !important;
      }
      #opsFloatingCopilotFab.left { right: auto !important; left: 18px !important; }
      .ops-ux-guide-fab {
        z-index: 835 !important;
        position: fixed !important;
      }
      .ops-ux-guide-fab:not([data-uxp-pos="custom"]) {
        bottom: 18px !important;
        right: 18px !important;
      }

      @media (max-width: 900px) {
        #opsFloatingCopilotFab {
          bottom: 74px !important;
          right: 12px !important;
          padding: 8px 13px !important;
          font-size: 12px !important;
        }
        .ops-ux-guide-fab:not([data-uxp-pos="custom"]) {
          bottom: 120px !important;
          right: 12px !important;
          padding: 7px 11px !important;
          font-size: 11.5px !important;
        }
        main, #mainContent, #moduleContainer, .main-content, .workspace-body {
          padding-bottom: 118px !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. ELEMENT ACCESSORS & CLEANUP
     ------------------------------------------------------------------------ */
  function isMobile() {
    return window.innerWidth <= MOBILE_BP;
  }

  function isTouch() {
    return window.matchMedia?.('(hover: none) and (pointer: coarse)').matches;
  }

  function getSidebar() {
    return document.getElementById('sidebar');
  }

  function getHubGroups() {
    return Array.from(document.querySelectorAll('#sidebarNav > .hub-group'));
  }

  function getHubPanel(group) {
    if (!group) return null;
    return Array.from(group.children).find(
      (c) => !c.classList.contains('hub-toggle') && !c.classList.contains('uxp-hub-prog')
    ) || null;
  }

  function cleanupOldPatches() {
    document.getElementById('opsDesktopPinBtn')?.remove();
    document.getElementById('opsUxMobileBackdrop')?.remove();
    document.body.classList.remove('ops-sidebar-closed', 'ops-mobile-nav-open');
    document.querySelectorAll('.ops-hub-open, .ops-hub-closed').forEach((el) => {
      el.classList.remove('ops-hub-open', 'ops-hub-closed');
    });
  }

  /* ------------------------------------------------------------------------
     3. DESKTOP PUSH-ASIDE + MOBILE OVERLAY DRAWER CONTROLLER
     ------------------------------------------------------------------------ */
  function ensureScrim() {
    let scrim = document.getElementById('opsUxScrim');
    if (!scrim) {
      scrim = document.createElement('div');
      scrim.id = 'opsUxScrim';
      scrim.setAttribute('aria-hidden', 'true');
      const closeOnScrim = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDrawerOpen(false);
      };
      scrim.addEventListener('pointerdown', closeOnScrim);
      scrim.addEventListener('click', closeOnScrim);
      document.body.appendChild(scrim);
    }
    return scrim;
  }

  function setDrawerOpen(open) {
    const sb = getSidebar();
    const scrim = ensureScrim();
    STATE.sidebarOpen = Boolean(open);
    dismissAllPopovers(260);

    document.body.classList.toggle('ops-drawer-open', STATE.sidebarOpen);
    scrim.classList.toggle('active', STATE.sidebarOpen && isMobile());
    if (sb) {
      sb.classList.toggle('open', STATE.sidebarOpen);
      sb.classList.toggle('mobile-open', STATE.sidebarOpen && isMobile());
    }
  }

  function toggleDrawer() {
    setDrawerOpen(!STATE.sidebarOpen);
  }

  function isMenuToggleTarget(target) {
    if (!target || !target.closest) return false;
    if (target.closest('#sidebarToggleBtn')) return true;

    const btn = target.closest('button, [role="button"]');
    if (!btn) return false;
    const sb = getSidebar();
    if (sb && sb.contains(btn)) return false;

    const txt = (btn.textContent || '').replace(/\s+/g, ' ').trim();
    return /^all\s*50$/i.test(txt);
  }

  function wireDrawerControls() {
    ensureScrim();
    // Start closed on mobile (clean screen), open or closed on desktop — start closed for instant full-width view
    setDrawerOpen(false);

    document.addEventListener('click', (e) => {
      const sb = getSidebar();

      // 1. Topbar #sidebarToggleBtn (☰) or mobile bottom "All 50" button
      if (isMenuToggleTarget(e.target)) {
        e.stopImmediatePropagation();
        e.preventDefault();
        toggleDrawer();
        return;
      }

      // 2. Inside #sidebar
      if (sb && sb.contains(e.target)) {
        if (e.target.closest('#sidebarCloseMobile')) {
          e.stopImmediatePropagation();
          e.preventDefault();
          setDrawerOpen(false);
          return;
        }

        // Selecting a module item closes drawer on mobile so user immediately sees full screen
        if (isMobile() && e.target.closest('#sidebarNav')) {
          const isHubToggle = Boolean(e.target.closest('.hub-toggle'));
          const isHelp = isHelpTrigger(e.target);
          if (!isHubToggle && !isHelp && e.target.closest('button, a, li, [role="button"]')) {
            setTimeout(() => setDrawerOpen(false), 100);
          }
        }
        return;
      }

      // 3. Click ANYWHERE outside #sidebar -> smoothly slide #sidebar inside & expand workspace to 100%
      if (STATE.sidebarOpen) {
        if (e.target.closest('.cop-drawer, .acd-drawer, .noc-fs-overlay, .modal-backdrop, [role="dialog"]')) return;
        setDrawerOpen(false);
      }
    }, true);

    // Swipe-left to dismiss drawer on touch devices
    document.addEventListener('touchstart', (e) => {
      if (!STATE.sidebarOpen || !isMobile() || !e.touches?.length) return;
      STATE.touchStartX = e.touches[0].clientX;
      STATE.touchStartY = e.touches[0].clientY;
    }, { passive: true });

    document.addEventListener('touchend', (e) => {
      if (!STATE.sidebarOpen || !isMobile() || !e.changedTouches?.length) return;
      const dx = e.changedTouches[0].clientX - STATE.touchStartX;
      const dy = Math.abs(e.changedTouches[0].clientY - STATE.touchStartY);
      if (dx < -45 && dy < 80) setDrawerOpen(false);
    }, { passive: true });

    window.addEventListener('resize', () => {
      const scrim = ensureScrim();
      scrim.classList.toggle('active', STATE.sidebarOpen && isMobile());
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && STATE.sidebarOpen) {
        setDrawerOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. HEIGHT-ANIMATED ACCORDION ENGINE (SILKY OPEN & CLOSE)
     ------------------------------------------------------------------------ */
  function animateHub(group, open, instant = false) {
    const panel = getHubPanel(group);
    if (!panel) return;

    group.classList.remove('collapsed');
    panel.classList.add('ops-acc-panel');

    const wasOpen = group.classList.contains('ops-acc-open');
    group.classList.toggle('ops-acc-open', open);
    group.classList.toggle('ops-acc-closed', !open);

    const toggleBtn = group.querySelector(':scope > .hub-toggle');
    if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(open));

    const chev = group.querySelector('.uxp-chev');
    if (chev && chev.textContent.trim() !== '▾') chev.textContent = '▾';

    if (instant) {
      panel.style.transition = 'none';
      panel.style.height = open ? 'auto' : '0px';
      panel.style.opacity = open ? '1' : '0';
      panel.style.transform = open ? 'translate3d(0,0,0)' : 'translate3d(0,-6px,0)';
      panel.style.pointerEvents = open ? 'auto' : 'none';
      void panel.offsetHeight;
      panel.style.transition = '';
      panel.dataset.opsInit = '1';
      return;
    }

    if (open === wasOpen && panel.dataset.opsInit === '1') return;
    panel.dataset.opsInit = '1';

    if (open) {
      panel.style.pointerEvents = 'auto';
      const startH = panel.getBoundingClientRect().height;
      panel.style.height = `${startH}px`;
      const targetH = panel.scrollHeight;
      requestAnimationFrame(() => {
        panel.style.height = `${targetH}px`;
        panel.style.opacity = '1';
        panel.style.transform = 'translate3d(0, 0, 0)';
      });
      const onEnd = (ev) => {
        if (ev.propertyName !== 'height') return;
        panel.removeEventListener('transitionend', onEnd);
        if (group.classList.contains('ops-acc-open')) panel.style.height = 'auto';
      };
      panel.addEventListener('transitionend', onEnd);
    } else {
      const curH = panel.scrollHeight;
      panel.style.height = `${curH}px`;
      panel.style.opacity = '1';
      void panel.offsetHeight;
      requestAnimationFrame(() => {
        panel.style.height = '0px';
        panel.style.opacity = '0';
        panel.style.transform = 'translate3d(0, -6px, 0)';
        panel.style.pointerEvents = 'none';
      });
    }
  }

  function applyAccordionStates(instant = false) {
    const groups = getHubGroups();
    if (!groups.length) return;
    STATE.syncing = true;
    try {
      groups.forEach((grp, idx) => {
        const key = grp.dataset.hubGroup || `hub${idx + 1}`;
        const shouldOpen = STATE.accordionMode
          ? key === STATE.openHubKey
          : grp.classList.contains('ops-acc-open');
        animateHub(grp, shouldOpen, instant);
      });
    } finally {
      setTimeout(() => { STATE.syncing = false; }, 20);
    }
  }

  function syncToolbarPills() {
    document.getElementById('uxpAccBtn')?.classList.toggle('active', STATE.accordionMode);
    document.getElementById('uxpExpAllBtn')?.classList.toggle('active', !STATE.accordionMode);
  }

  function wireAccordion() {
    const sb = getSidebar();
    if (!sb) return;

    const filterVal = (document.getElementById('menuFilterInput')?.value || '').trim();
    const groups = getHubGroups();
    const needsDomInit = groups.some((g) => {
      const p = getHubPanel(g);
      return p && p.dataset.opsInit !== '1';
    });

    if (sb.dataset.opsV6AccWired !== '1') {
      sb.dataset.opsV6AccWired = '1';

      sb.addEventListener('click', (e) => {
        if (e.target.closest('#uxpAccBtn')) {
          e.stopImmediatePropagation();
          e.preventDefault();
          STATE.accordionMode = true;
          if (!STATE.openHubKey) STATE.openHubKey = document.documentElement.dataset.activeHub || 'hub1';
          applyAccordionStates(false);
          syncToolbarPills();
          dismissAllPopovers(200);
          return;
        }
        if (e.target.closest('#uxpExpAllBtn')) {
          e.stopImmediatePropagation();
          e.preventDefault();
          STATE.accordionMode = false;
          getHubGroups().forEach((g) => animateHub(g, true, false));
          syncToolbarPills();
          dismissAllPopovers(200);
          return;
        }
        if (e.target.closest('#uxpColAllBtn')) {
          e.stopImmediatePropagation();
          e.preventDefault();
          STATE.openHubKey = '';
          getHubGroups().forEach((g) => animateHub(g, false, false));
          syncToolbarPills();
          dismissAllPopovers(200);
          return;
        }

        const toggleBtn = e.target.closest('#sidebarNav > .hub-group > .hub-toggle');
        if (toggleBtn) {
          e.stopImmediatePropagation();
          e.preventDefault();
          dismissAllPopovers(200);

          const grp = toggleBtn.parentElement;
          const key = grp.dataset.hubGroup || '';
          const currentlyOpen = grp.classList.contains('ops-acc-open');

          if (STATE.accordionMode) {
            STATE.openHubKey = currentlyOpen ? '' : key;
            applyAccordionStates(false);
          } else {
            animateHub(grp, !currentlyOpen, false);
          }
        }
      }, true);

      const filterInp = document.getElementById('menuFilterInput');
      if (filterInp) {
        filterInp.addEventListener('input', () => {
          const q = filterInp.value.trim();
          if (q.length > 0) {
            getHubGroups().forEach((g) => animateHub(g, true, true));
          } else {
            applyAccordionStates(false);
          }
        });
      }

      STATE.openHubKey = document.documentElement.dataset.activeHub || 'hub1';
      applyAccordionStates(true);
      syncToolbarPills();
      return;
    }

    if (needsDomInit) {
      if (filterVal.length > 0) {
        groups.forEach((g) => animateHub(g, true, true));
      } else {
        applyAccordionStates(true);
      }
      syncToolbarPills();
    }
  }

  /* ------------------------------------------------------------------------
     5. PULL-TO-REFRESH GESTURE (TOUCH / MOBILE)
     ------------------------------------------------------------------------ */
  function ensurePullPill() {
    let pill = document.getElementById('opsPullRefreshPill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'opsPullRefreshPill';
      pill.innerHTML = `<span class="ops-ptr-spin">↓</span><span class="ops-ptr-lbl">Pull to refresh</span>`;
      document.body.appendChild(pill);
    }
    return pill;
  }

  function getScrollContainer() {
    return document.querySelector('#moduleContainer, main, #mainContent, .main-content, .workspace-body') || document.scrollingElement;
  }

  function triggerWorkspaceRefresh() {
    const pill = ensurePullPill();
    const spin = pill.querySelector('.ops-ptr-spin');
    const lbl = pill.querySelector('.ops-ptr-lbl');

    STATE.refreshing = true;
    pill.classList.add('ready', 'spinning');
    pill.style.transform = 'translate3d(-50%, 0px, 0)';
    if (spin) spin.textContent = '↻';
    if (lbl) lbl.textContent = 'Refreshing…';

    try {
      const activeId = window.OpsModules?.getActiveId?.() || window.OpsModules?.activeId;
      if (activeId && typeof window.OpsModules?.open === 'function') {
        window.OpsModules.open(activeId);
      }
      window.dispatchEvent(new CustomEvent('ops:pull-refresh', { detail: { at: Date.now() } }));
    } catch {}

    setTimeout(() => {
      pill.classList.remove('spinning');
      if (spin) spin.textContent = '✓';
      if (lbl) lbl.textContent = 'Refreshed';
      setTimeout(() => {
        pill.style.transform = 'translate3d(-50%, -86px, 0)';
        pill.classList.remove('ready');
        STATE.refreshing = false;
        setTimeout(() => {
          if (spin) spin.textContent = '↓';
          if (lbl) lbl.textContent = 'Pull to refresh';
        }, 220);
      }, 450);
    }, 360);
  }

  function wirePullToRefresh() {
    const pill = ensurePullPill();
    const THRESHOLD = 68;

    document.addEventListener('touchstart', (e) => {
      if ((STATE.sidebarOpen && isMobile()) || STATE.refreshing || !e.touches?.length) return;
      if (e.target.closest('#sidebar, .acd-rail-list, .cop-drawer-feed, textarea, select')) return;

      const scroller = getScrollContainer();
      const atTop = (scroller?.scrollTop || 0) <= 2 && (window.scrollY || 0) <= 2;
      if (!atTop) return;

      STATE.pullStartY = e.touches[0].clientY;
      STATE.pullDist = 0;
      STATE.pulling = true;
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
      if (!STATE.pulling || STATE.refreshing || !e.touches?.length) return;
      const dy = e.touches[0].clientY - STATE.pullStartY;
      if (dy <= 0) {
        STATE.pullDist = 0;
        pill.style.transform = 'translate3d(-50%, -86px, 0)';
        return;
      }

      const damped = Math.min(115, Math.round(dy * 0.5));
      STATE.pullDist = damped;
      pill.style.transform = `translate3d(-50%, ${Math.min(16, damped - 64)}px, 0)`;

      const ready = damped >= THRESHOLD;
      pill.classList.toggle('ready', ready);
      const spin = pill.querySelector('.ops-ptr-spin');
      const lbl = pill.querySelector('.ops-ptr-lbl');
      if (spin) spin.textContent = ready ? '↻' : '↓';
      if (lbl) lbl.textContent = ready ? 'Release to refresh' : 'Pull to refresh';
    }, { passive: true });

    document.addEventListener('touchend', () => {
      if (!STATE.pulling) return;
      STATE.pulling = false;
      if (STATE.pullDist >= THRESHOLD && !STATE.refreshing) {
        triggerWorkspaceRefresh();
      } else {
        pill.style.transform = 'translate3d(-50%, -86px, 0)';
        pill.classList.remove('ready');
      }
      STATE.pullDist = 0;
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     6. STUCK INFO POPOVER DISMISSAL & FLOATING PILLS
     ------------------------------------------------------------------------ */
  function isHelpTrigger(target) {
    if (!target || !target.closest) return false;
    const btn = target.closest('button, [role="button"], span');
    if (!btn) return false;
    const txt = (btn.textContent || '').trim();
    const meta = `${btn.id} ${btn.className} ${btn.getAttribute('aria-label') || ''} ${btn.title || ''}`.toLowerCase();
    return txt === '?' || /uxp-info|uxp-help|uxp-q|help-btn|tip-btn/.test(meta);
  }

  function findInfoPopovers() {
    const hits = [];
    const sb = getSidebar();
    document.querySelectorAll('body > div, body > aside, [id*="uxp"], [class*="uxp-tip"], [class*="uxp-pop"], [class*="uxp-card"], [class*="hover-card"]').forEach((el) => {
      if (el.id === 'opsFloatingCopilotFab' || el.id === 'opsUxScrim' || el.id === 'opsPullRefreshPill' || el.id === 'uxpNavControls' || el.id === 'uxpHoverCard') return;
      if (sb && (el === sb || el.contains(sb))) return;
      if (el.closest('.cop-backdrop, .cop-drawer, .acd-drawer-backdrop, .acd-popover, .noc-fs-overlay, .modal-backdrop, [role="dialog"]')) return;
      const cs = window.getComputedStyle(el);
      if (cs.position !== 'fixed' && cs.position !== 'absolute') return;
      const txt = (el.textContent || '').trim();
      if ((/use case:/i.test(txt) && /part\s*\d+/i.test(txt)) || (/uxp-(?:tip|pop|preview|card)/.test(`${el.id} ${el.className}`.toLowerCase()) && txt.length > 20)) {
        hits.push(el);
      }
    });
    return hits;
  }

  function dismissAllPopovers(lockMs = 300) {
    STATE.dismissLockUntil = Date.now() + lockMs;
    findInfoPopovers().forEach((pop) => {
      pop.classList.add('ops-ux-pop-dismissed');
      pop.style.display = 'none';
      pop.style.opacity = '0';
      pop.style.visibility = 'hidden';
      pop.style.pointerEvents = 'none';
    });
  }

  function enhancePopover(pop) {
    if (!pop || pop.classList.contains('ops-ux-pop-dismissed')) return;
    if (Date.now() < STATE.dismissLockUntil) {
      dismissAllPopovers(140);
      return;
    }
    const cs = window.getComputedStyle(pop);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;

    pop.style.zIndex = '9998';
    pop.style.pointerEvents = 'auto';

    if (!pop.querySelector('.ops-ux-pop-close')) {
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'ops-ux-pop-close';
      x.setAttribute('aria-label', 'Close info popup');
      x.textContent = '✕';
      x.addEventListener('click', (e) => {
        e.stopPropagation();
        dismissAllPopovers(450);
      });
      pop.appendChild(x);
    }

    const rect = pop.getBoundingClientRect();
    const pad = 12;
    if (rect.width > 0 && rect.height > 0) {
      pop.style.maxWidth = `${Math.min(350, window.innerWidth - pad * 2)}px`;
      const left = Math.max(pad, Math.min(rect.left, window.innerWidth - rect.width - pad));
      const top = Math.max(pad, Math.min(rect.top, window.innerHeight - rect.height - pad));
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    }
  }

  function wirePopovers() {
    document.addEventListener('pointerdown', (e) => {
      if (isHelpTrigger(e.target)) {
        STATE.dismissLockUntil = 0;
        findInfoPopovers().forEach((pop) => {
          pop.classList.remove('ops-ux-pop-dismissed');
          pop.style.display = '';
          pop.style.opacity = '';
          pop.style.visibility = '';
          pop.style.pointerEvents = '';
        });
        return;
      }
      const pops = findInfoPopovers();
      if (pops.length && !pops.some((p) => p.contains(e.target))) {
        dismissAllPopovers(320);
      }
    }, true);

    const suppressTouchHover = (e) => {
      const sb = getSidebar();
      if (!sb || !sb.contains(e.target)) return;
      if ((isTouch() || Date.now() < STATE.dismissLockUntil) && !isHelpTrigger(e.target)) {
        e.stopImmediatePropagation();
      }
    };
    document.addEventListener('mouseover', suppressTouchHover, true);
    document.addEventListener('mouseenter', suppressTouchHover, true);

    document.addEventListener('scroll', () => dismissAllPopovers(180), true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') dismissAllPopovers(300);
    });
  }

  function fixFloatingPills() {
    document.querySelectorAll('body > button, body > div > button, [id*="guide"], [class*="guide"]').forEach((el) => {
      if (el.id === 'opsFloatingCopilotFab' || el.id === 'uxpTopHelpBtn') return;
      if (/feature guide/i.test((el.textContent || '').trim()) && window.getComputedStyle(el).position === 'fixed') {
        el.classList.add('ops-ux-guide-fab');
      }
    });

    const copFab = document.getElementById('opsFloatingCopilotFab');
    if (copFab && !copFab.dataset.opsSvgFixed) {
      const firstSpan = copFab.querySelector('span');
      if (firstSpan && !firstSpan.querySelector('svg')) {
        firstSpan.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;"><path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2L12 3z"/></svg>`;
        copFab.dataset.opsSvgFixed = '1';
      }
    }
  }

  /* ------------------------------------------------------------------------
     7. BOOTSTRAP
     ------------------------------------------------------------------------ */
  function boot() {
    cleanupOldPatches();
    injectStyles();
    wireDrawerControls();
    wireAccordion();
    wirePullToRefresh();
    wirePopovers();
    fixFloatingPills();

    let pending = false;
    const mo = new MutationObserver(() => {
      if (STATE.syncing || pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        document.getElementById('opsDesktopPinBtn')?.remove();
        wireAccordion();
        syncToolbarPills();
        fixFloatingPills();
        findInfoPopovers().forEach(enhancePopover);
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.OpsUxFix = {
    version: 'v6',
    toggleDrawer,
    setDrawerOpen,
    dismissAllPopovers,
    refreshActiveWorkspace: triggerWorkspaceRefresh,
    status: () => ({
      version: 'v6',
      mode: isMobile() ? 'mobile-overlay' : 'desktop-push-adjust',
      drawerOpen: STATE.sidebarOpen,
      accordionMode: STATE.accordionMode,
      totalHubs: getHubGroups().length,
      openHubs: getHubGroups().filter((g) => g.classList.contains('ops-acc-open')).map((g) => g.dataset.hubGroup)
    })
  };
})();