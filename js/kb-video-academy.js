/* ==========================================================================
   PART 45.12: OpsCommand 360 — SRE & ITIL v4 Video Learning Studio (Finale)
   File: js/kb-video-academy.js
   Exposes: window.OpsAcademy
   Registers: OpsModules.register('kb-video-academy', ...)
   Orchestrates: Parts 45.01 – 45.11 (Months + Weeks + Live RSS + Keep + AI)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '45')?.id) ||
    'kb-video-academy';

  /* ------------------------------------------------------------------------
     1. RUNTIME SHELL STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let rootContainer = null;
  let activeCtx = null;
  let escKeyHandler = null;
  let autoSyncedOnce = false;
  let autoSyncTimer = null;

  const ui = {
    viewMode: 'studio',     // 'studio' | 'roadmap'
    roadmapTab: 'months',   // 'months' | 'weeks' | 'calendar'
    roadmapMonth: 'all',    // 'all' | 1 | 2 | 3
    roadmapWeek: 1,         // 1..12
    dockTab: 'chapters',    // 'chapters' | 'copilot' | 'notes' | 'transcript'
    filters: null,
    activeVideoId: '',
    renderedPlayerVideoId: '',
    syncingBtn: false
  };

  function getCore()     { return window.OpsAcadCore || null; }
  function getSyl()      { return window.OpsAcadSyllabus || null; }
  function getSync()     { return window.OpsAcadSync || null; }
  function getPlayer()   { return window.OpsAcadPlayer || null; }
  function getPlaylist() { return window.OpsAcadPlaylist || null; }
  function getPicks()    { return window.OpsAcadPicks || null; }
  function getChapters() { return window.OpsAcadChapters || null; }
  function getNotes()    { return window.OpsAcadNotes || null; }
  function getTutor()    { return window.OpsAcadTutor || null; }

  function esc(s) {
    return getCore()?.escapeHtml ? getCore().escapeHtml(s) : String(s ?? '');
  }

  function fmtTime(sec) {
    return getCore()?.formatTime ? getCore().formatTime(sec) : '0:00';
  }

  function toast(msg, ms) {
    if (activeCtx?.toast) activeCtx.toast(msg, ms);
  }

  function ensureFilters() {
    if (!ui.filters) {
      ui.filters = getPlaylist()?.createDefaultFilters?.() || {
        search: '', month: 'all', week: 'all', scope: 'all',
        category: 'all', level: 'all', length: 'all', unwatchedOnly: false, sortBy: 'curriculum'
      };
    }
    return ui.filters;
  }

  function getAllVideos() {
    return getSync()?.getAllVideos?.() || [];
  }

  function getFilteredVideos(allVideos) {
    return getPlaylist()?.filterVideos?.(allVideos, ensureFilters()) || allVideos;
  }

  function resolveActiveVideo(allVideos, filteredVideos) {
    if (ui.activeVideoId) {
      const exact = allVideos.find((v) => v.id === ui.activeVideoId);
      if (exact) return exact;
    }
    const first = filteredVideos[0] || allVideos[0] || null;
    ui.activeVideoId = first ? first.id : '';
    return first;
  }

  function checkDependencies() {
    const req = [
      ['45.01', 'OpsAcadCore'],
      ['45.02', 'OpsAcadSyllabus'],
      ['45.03', 'OpsAcadVideosITIL'],
      ['45.04', 'OpsAcadVideosSRE'],
      ['45.05', 'OpsAcadSync'],
      ['45.06', 'OpsAcadPlayer'],
      ['45.07', 'OpsAcadPlaylist'],
      ['45.08', 'OpsAcadPicks'],
      ['45.09', 'OpsAcadChapters'],
      ['45.10', 'OpsAcadNotes'],
      ['45.11', 'OpsAcadTutor']
    ];
    return req.filter(([, key]) => !window[key]).map(([part, key]) => `Part ${part} (${key})`);
  }

  /* ------------------------------------------------------------------------
     2. TOP STUDIO COMMAND BAR (SHARED ACROSS CINEMA & ROADMAP MODES)
     ------------------------------------------------------------------------ */
  function renderTopbar(slotEl, allVideos) {
    if (!slotEl) return;
    const core = getCore();
    const st = core?.getState?.() || { liveCache: {}, prefs: {}, kept: {} };
    const liveCount = allVideos.filter((v) => v.isLive).length;
    const keptCount = Object.keys(st.kept || {}).length;
    const lastSyncText = st.liveCache?.lastSyncedAt ? core.timeAgo(st.liveCache.lastSyncedAt) : 'Not synced yet';
    const isTheater = Boolean(st.prefs?.theater);
    const inRoadmap = ui.viewMode === 'roadmap';

    slotEl.innerHTML = `
      <header class="acd-topbar">
        <div class="acd-brand">
          <div class="acd-brand-icon">🎬</div>
          <div style="min-width:0;">
            <h2>
              ITIL v4 &amp; SRE Video Learning Studio
              <span class="acd-badge acd-b-ok">HUB 7 • 5/5 LIVE</span>
              ${keptCount > 0 ? `<span class="acd-badge acd-b-warn">★ ${keptCount} KEPT</span>` : ''}
            </h2>
            <div class="acd-brand-sub">
              100% FREE PUBLIC SOURCES • ENGLISH CAPTIONS • 3-MONTH / 12-WEEK ROADMAP • LIVE RSS SYNC • AI COPILOT
            </div>
          </div>
        </div>

        <div class="acd-top-actions">
          <span class="acd-live-pill" title="${esc(st.liveCache?.lastError || 'Public YouTube RSS Live Feed Status')}">
            <span class="acd-live-dot"></span>
            <span>${liveCount} Live • Synced ${esc(lastSyncText)}</span>
          </span>

          <button type="button" class="acd-btn" id="acdTopSyncBtn" ${ui.syncingBtn ? 'disabled' : ''}>
            ${ui.syncingBtn ? '⏳ Syncing...' : '🔄 Sync Live'}
          </button>

          <button type="button" class="acd-btn" id="acdTopLiveSearchBtn">🔎 Live Search</button>
          <button type="button" class="acd-btn" id="acdTopAddUrlBtn">➕ Add URL</button>

          ${!inRoadmap ? `
            <button type="button" class="acd-btn ${isTheater ? 'active' : ''}" id="acdTopTheaterBtn" title="Toggle Theater Mode (T)">
              ${isTheater ? '◫ Exit Theater' : '▭ Theater'}
            </button>
          ` : ''}

          <button type="button" class="acd-btn ai" id="acdTopTutorBtn">🤖 AI Tutor</button>

          <button type="button" class="acd-btn roadmap" id="acdTopRoadmapBtn" title="Toggle Cinema Studio / 3-Month Roadmap (ESC)">
            ${inRoadmap ? '🎬 Back to Studio [ESC]' : '🗺️ Roadmap [ESC]'}
          </button>
        </div>
      </header>
    `;

    const q = (id) => slotEl.querySelector(`#${id}`);

    q('acdTopSyncBtn')?.addEventListener('click', () => triggerLiveSync(false));

    q('acdTopLiveSearchBtn')?.addEventListener('click', () => {
      getSync()?.openLiveSearchModal?.({
        toast,
        onSelectVideo: (vid) => jumpToVideo(vid),
        onAfterKeep: () => refreshStudioSurfaces({ keepPlayer: true })
      });
    });

    q('acdTopAddUrlBtn')?.addEventListener('click', () => {
      const f = ensureFilters();
      const defMonth = f.month !== 'all' ? Number(f.month) : (getCore()?.getCurrentPace?.()?.month || 1);
      const defWeek = f.week !== 'all' ? Number(f.week) : ((defMonth - 1) * 4 + 1);
      getSync()?.openAddUrlModal?.({
        defaultMonth: defMonth,
        defaultWeek: defWeek,
        toast,
        onAdded: (vid) => jumpToVideo(vid)
      });
    });

    q('acdTopTheaterBtn')?.addEventListener('click', toggleTheaterMode);

    q('acdTopTutorBtn')?.addEventListener('click', () => {
      const vid = getPlayer()?.getActiveVideo?.() || resolveActiveVideo(allVideos, getFilteredVideos(allVideos));
      getTutor()?.openDrawer?.({
        video: vid,
        month: vid?.month || (ui.roadmapMonth !== 'all' ? Number(ui.roadmapMonth) : 1),
        week: vid?.week || ui.roadmapWeek || 1,
        toast,
        onNoteAdded: () => renderActiveDockTab(vid),
        onJumpModule: (modId) => window.OpsModules?.open?.(modId)
      });
    });

    q('acdTopRoadmapBtn')?.addEventListener('click', () => {
      if (ui.viewMode === 'studio') openRoadmapView('months');
      else switchToStudioView();
    });
  }

  /* ------------------------------------------------------------------------
     3. CINEMA VIDEO STUDIO VIEW (ZERO-JITTER SLOT ARCHITECTURE)
     ------------------------------------------------------------------------ */
  function buildStudioScaffold() {
    if (!rootContainer) return;
    const isTheater = Boolean(getCore()?.getState?.()?.prefs?.theater);
    ui.renderedPlayerVideoId = '';

    rootContainer.innerHTML = `
      <div class="acd-wrap" id="acdStudioRoot">
        <div id="acdTopbarSlot"></div>
        <div id="acdFilterSlot"></div>
        <div id="acdPicksSlot"></div>

        <div class="acd-cinema-grid ${isTheater ? 'theater' : ''}" id="acdCinemaGrid">
          <div class="acd-left-col">
            <div id="acdPlayerSlot"></div>

            <!-- 4-TAB INTERACTIVE STUDIO DOCK -->
            <section class="acd-dock" id="acdDockCard">
              <div class="acd-dock-tabs" id="acdDockTabsBar"></div>
              <div class="acd-dock-body" id="acdDockBodySlot"></div>
            </section>
          </div>

          <div id="acdRailSlot"></div>
        </div>
      </div>
    `;
  }

  function renderDockTabsBar(video) {
    const bar = rootContainer?.querySelector('#acdDockTabsBar');
    if (!bar) return;
    const noteCount = video ? (getCore()?.getNotes?.(video.id)?.length || 0) : 0;
    const tabs = [
      { id: 'chapters',   label: '📑 Chapters & Takeaways' },
      { id: 'copilot',    label: '✨ AI Video Copilot' },
      { id: 'notes',      label: `📝 Timestamped Notes${noteCount ? ` (${noteCount})` : ''}` },
      { id: 'transcript', label: '📄 Transcript Lab' }
    ];

    bar.innerHTML = tabs.map((t) => `
      <button type="button" class="acd-dock-tab ${ui.dockTab === t.id ? 'active' : ''}" data-dock-tab="${t.id}">
        ${t.label}
      </button>
    `).join('');

    bar.querySelectorAll('[data-dock-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.dockTab = btn.dataset.dockTab;
        renderDockTabsBar(video);
        renderActiveDockTab(video);
      });
    });
  }

  function renderActiveDockTab(video) {
    const body = rootContainer?.querySelector('#acdDockBodySlot');
    if (!body) return;
    renderDockTabsBar(video);

    const commonCallbacks = {
      toast,
      onSeek: (sec) => getPlayer()?.seekTo?.(sec, true),
      onOpenWeek: (w) => openRoadmapView('weeks', { week: w, month: Math.ceil(w / 4) }),
      onJumpModule: (modId) => window.OpsModules?.open?.(modId),
      onNoteAdded: () => {
        renderDockTabsBar(video);
        if (ui.dockTab === 'notes') renderActiveDockTab(video);
      },
      onNotesChanged: () => renderDockTabsBar(video),
      onJumpVideo: (vidId, sec) => {
        const hit = getAllVideos().find((x) => x.id === vidId);
        if (hit) {
          selectVideo(hit, { seekSec: sec });
        }
      }
    };

    if (ui.dockTab === 'chapters') {
      getChapters()?.render?.(body, video, commonCallbacks);
    } else if (ui.dockTab === 'copilot') {
      getTutor()?.renderCopilotTab?.(body, video, commonCallbacks);
    } else if (ui.dockTab === 'notes') {
      getNotes()?.renderNotesTab?.(body, video, commonCallbacks);
    } else {
      getNotes()?.renderTranscriptTab?.(body, video, commonCallbacks);
    }
  }

  function mountVideoIntoPlayer(video, seekSec = null) {
    const playerSlot = rootContainer?.querySelector('#acdPlayerSlot');
    if (!playerSlot) return;

    ui.renderedPlayerVideoId = video ? video.id : '';
    getPlayer()?.render?.(playerSlot, video, {
      toast,
      onTimeUpdate: (curSec) => {
        const dockBody = rootContainer?.querySelector('#acdDockBodySlot');
        if (!dockBody) return;
        if (ui.dockTab === 'chapters') getChapters()?.syncActiveChapter?.(dockBody, curSec);
        if (ui.dockTab === 'transcript') getNotes()?.syncActiveCue?.(dockBody, curSec);
      },
      onToggleWatched: (vid, next, meta) => {
        if (!meta?.silent) toast(next ? `✓ Marked "${vid.title.slice(0, 36)}…" as watched.` : 'Marked video unwatched.');
        refreshStudioSurfaces({ keepPlayer: true });
      },
      onToggleKeep: (vid, next) => {
        toast(next ? `★ Kept "${vid.title.slice(0, 36)}…" permanently in OpsVault!` : 'Removed from Kept Vault.');
        refreshStudioSurfaces({ keepPlayer: true });
      },
      onToggleBookmark: (vid, next) => {
        toast(next ? '🔖 Saved to Bookmarks.' : 'Removed from Bookmarks.');
        refreshStudioSurfaces({ keepPlayer: true });
      },
      onPrev: () => stepVideo(-1),
      onNext: () => stepVideo(1),
      onOpenMonth: (m) => openRoadmapView('months', { month: m }),
      onOpenWeek: (w) => openRoadmapView('weeks', { week: w, month: Math.ceil(w / 4) }),
      onJumpModule: (modId) => window.OpsModules?.open?.(modId),
      onToggleTheater: toggleTheaterMode
    });

    if (typeof seekSec === 'number' && seekSec > 0) {
      setTimeout(() => getPlayer()?.seekTo?.(seekSec, true), 450);
    }
  }

  function refreshStudioSurfaces(opts = {}) {
    if (!rootContainer || ui.viewMode !== 'studio') return;
    const allVideos = getAllVideos();
    const filteredVideos = getFilteredVideos(allVideos);
    const activeVideo = resolveActiveVideo(allVideos, filteredVideos);

    // 1. Topbar
    renderTopbar(rootContainer.querySelector('#acdTopbarSlot'), allVideos);

    // 2. Cascading Month -> Week Filter Bar
    const filterSlot = rootContainer.querySelector('#acdFilterSlot');
    getPlaylist()?.renderFilterBar?.(filterSlot, allVideos, filteredVideos, ensureFilters(), {
      onFilterChange: (nextFilters, meta = {}) => {
        ui.filters = nextFilters;
        refreshStudioSurfaces({ keepPlayer: true, restoreSearch: meta.fromSearch, cursorPos: meta.cursorPos });
      }
    });
    if (opts.restoreSearch) {
      getPlaylist()?.restoreSearchFocus?.(filterSlot, opts.cursorPos);
    }

    // 3. AI Live Next-Watch Picks Strip
    getPicks()?.render?.(
      rootContainer.querySelector('#acdPicksSlot'),
      allVideos,
      { activeVideoId: activeVideo?.id || '', filters: ensureFilters() },
      {
        toast,
        onSelectVideo: (vid) => selectVideo(vid),
        onToggleKeep: (vid, kept) => {
          toast(kept ? `★ Kept "${vid.title.slice(0, 36)}…" permanently in OpsVault!` : 'Removed from Kept Vault.');
          getPlayer()?.syncMetaButtons?.();
          refreshStudioSurfaces({ keepPlayer: true });
        }
      }
    );

    // 4. Right-Hand Smart Playlist Rail
    const railSlot = rootContainer.querySelector('#acdRailSlot');
    getPlaylist()?.renderPlaylistRail?.(railSlot, filteredVideos, activeVideo?.id || '', ensureFilters(), {
      onFilterChange: (nextFilters) => {
        ui.filters = nextFilters;
        refreshStudioSurfaces({ keepPlayer: true });
      },
      onSelectVideo: (vid) => selectVideo(vid),
      onToggleKeep: (vid, kept) => {
        toast(kept ? `★ Kept "${vid.title.slice(0, 36)}…" permanently in OpsVault!` : 'Removed from Kept Vault.');
        getPlayer()?.syncMetaButtons?.();
        renderTopbar(rootContainer.querySelector('#acdTopbarSlot'), getAllVideos());
      },
      onRemoveCustom: (vidId) => {
        toast('Removed custom video.');
        if (ui.activeVideoId === vidId) ui.activeVideoId = '';
        refreshStudioSurfaces({ keepPlayer: false });
      }
    });

    // 5. Player & Studio Dock (only remount YouTube iframe if active video changed!)
    if (!opts.keepPlayer || ui.renderedPlayerVideoId !== (activeVideo?.id || '')) {
      mountVideoIntoPlayer(activeVideo, opts.seekSec);
      renderActiveDockTab(activeVideo);
    }
  }

  function selectVideo(video, opts = {}) {
    if (!video) return;
    ui.activeVideoId = video.id;
    if (ui.viewMode !== 'studio') {
      ui.viewMode = 'studio';
      buildStudioScaffold();
      refreshStudioSurfaces({ keepPlayer: false, seekSec: opts.seekSec });
      return;
    }
    mountVideoIntoPlayer(video, opts.seekSec);
    renderActiveDockTab(video);
    const railSlot = rootContainer?.querySelector('#acdRailSlot');
    getPlaylist()?.syncRailStates?.(railSlot, video.id);
    getPlaylist()?.scrollActiveIntoView?.(railSlot);
    // Refresh picks so active video doesn't duplicate inside Next-Watch cards
    getPicks()?.render?.(
      rootContainer?.querySelector('#acdPicksSlot'),
      getAllVideos(),
      { activeVideoId: video.id, filters: ensureFilters() },
      {
        toast,
        onSelectVideo: (v) => selectVideo(v),
        onToggleKeep: (v, kept) => {
          toast(kept ? `★ Kept "${v.title.slice(0, 36)}…" permanently in OpsVault!` : 'Removed from Kept Vault.');
          getPlayer()?.syncMetaButtons?.();
          refreshStudioSurfaces({ keepPlayer: true });
        }
      }
    );
  }

  function jumpToVideo(video) {
    if (!video) return;
    // Clear restrictive filters if the selected video wouldn't appear in current rail
    const curFiltered = getFilteredVideos(getAllVideos());
    if (!curFiltered.some((x) => x.id === video.id)) {
      ui.filters = getPlaylist()?.createDefaultFilters?.() || ui.filters;
    }
    selectVideo(video);
  }

  function stepVideo(delta) {
    const all = getAllVideos();
    const list = getFilteredVideos(all);
    const pool = list.length ? list : all;
    if (!pool.length) return;
    const idx = pool.findIndex((v) => v.id === ui.activeVideoId);
    const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
    selectVideo(pool[nextIdx]);
  }

  function toggleTheaterMode() {
    const core = getCore();
    if (!core || !rootContainer) return;
    const next = !core.getState().prefs.theater;
    core.setPref('theater', next);
    const grid = rootContainer.querySelector('#acdCinemaGrid');
    if (grid) grid.classList.toggle('theater', next);
    renderTopbar(rootContainer.querySelector('#acdTopbarSlot'), getAllVideos());
    toast(next ? '▭ Theater Mode enabled (press T to exit).' : '◫ Exited Theater Mode.');
  }

  function switchToStudioView(filterPatch = null) {
    if (filterPatch) {
      ui.filters = { ...(getPlaylist()?.createDefaultFilters?.() || {}), ...filterPatch };
      const nextFiltered = getFilteredVideos(getAllVideos());
      if (nextFiltered.length) ui.activeVideoId = nextFiltered[0].id;
    }
    ui.viewMode = 'studio';
    getChapters()?.detachHighlightScopes?.();
    buildStudioScaffold();
    refreshStudioSurfaces({ keepPlayer: false });
  }

  /* ------------------------------------------------------------------------
     4. 3-MODE CERTIFICATION ROADMAP VIEW (MONTHS / WEEKS / CALENDAR PACING)
     ------------------------------------------------------------------------ */
  function openRoadmapView(tab = 'months', opts = {}) {
    getPlayer()?.destroy?.();
    getChapters()?.detachHighlightScopes?.();
    ui.viewMode = 'roadmap';
    ui.renderedPlayerVideoId = '';
    if (tab) ui.roadmapTab = tab;
    if (opts.month) ui.roadmapMonth = opts.month;
    if (opts.week) ui.roadmapWeek = Number(opts.week);
    getCore()?.setPref?.('roadmapMode', ui.roadmapTab);
    renderRoadmapView();
  }

  function exportFullPortfolioMarkdown() {
    const syl = getSyl();
    const notes = getNotes();
    const core = getCore();
    const roadmapMd = syl?.exportRoadmapMarkdown?.() || '';
    const notesMd = notes?.exportNotesMarkdown?.(null) || '';
    const st = core?.getState?.() || { kept: {} };
    const keptItems = Object.values(st.kept || {}).map((e) => e?.snapshot).filter(Boolean);

    const keptSection = keptItems.length
      ? [
          `---`,
          `# Permanently Kept Video Vault (${keptItems.length} Videos)`,
          ...keptItems.map((k) => `- **M${k.month}•W${k.week}** [${k.title}](https://youtu.be/${k.ytId}) — _${k.channel}_ (★ ${k.aiScore}/100)`)
        ].join('\n')
      : '';

    const full = [roadmapMd, keptSection, '---', notesMd].filter(Boolean).join('\n\n');
    core?.downloadFile(full, `ops360-itil4-3month-portfolio-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
    toast('⬇ Exported complete 3-Month ITIL v4 Certification Portfolio (.md)!');
  }

  function renderRoadmapView() {
    if (!rootContainer) return;
    const core = getCore();
    const syl = getSyl();
    const allVideos = getAllVideos();
    const st = core?.getState?.() || {};
    const overall = syl?.computeOverallProgress?.() || { pct: 0, done: 0, total: 0, completedWeeks: 0 };
    const pace = core?.getCurrentPace?.() || { month: 1, week: 1 };
    const watchedCnt = allVideos.filter((v) => v.isWatched).length;
    const keptCnt = Object.keys(st.kept || {}).length;

    rootContainer.innerHTML = `
      <div class="acd-wrap" id="acdRoadmapRoot">
        <div id="acdTopbarSlot"></div>

        <!-- ROADMAP HERO & 3-MODE SWITCHER -->
        <section class="acd-filter-shell" style="gap:12px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <h3 style="margin:0 0 4px;font-size:17px;font-weight:800;">
                🎓 3-Month × 12-Week ITIL v4 Certification &amp; SRE Study Roadmap
              </h3>
              <div style="font-size:12.5px;color:var(--text-secondary);">
                Current Target Pace: <strong>Month ${pace.month} • Week ${pace.week}</strong> &bull;
                Syllabus Tasks: <strong>${overall.done}/${overall.total} (${overall.pct}%)</strong> &bull;
                Videos Watched: <strong>${watchedCnt}/${allVideos.length}</strong> &bull;
                Kept Vault: <strong>${keptCnt}</strong>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;">
              <button type="button" class="acd-btn ${ui.roadmapTab === 'months' ? 'primary' : ''}" data-rm-tab="months">🗓️ Month-Wise (M1–M3)</button>
              <button type="button" class="acd-btn ${ui.roadmapTab === 'weeks' ? 'primary' : ''}" data-rm-tab="weeks">📖 Week-Wise (W1–W12)</button>
              <button type="button" class="acd-btn ${ui.roadmapTab === 'calendar' ? 'primary' : ''}" data-rm-tab="calendar">📅 Calendar Pacing</button>
              <button type="button" class="acd-btn" id="acdRmExportBtn">⬇ Export 3-Month Portfolio .md</button>
            </div>
          </div>

          <div class="acd-bar-track"><div class="acd-bar-fill" style="width:${overall.pct}%;"></div></div>
        </section>

        <div id="acdRoadmapBody">
          ${ui.roadmapTab === 'months' ? renderMonthsRoadmap(allVideos, st) : ''}
          ${ui.roadmapTab === 'weeks' ? renderWeeksRoadmap(allVideos) : ''}
          ${ui.roadmapTab === 'calendar' ? renderCalendarRoadmap(allVideos, st, pace) : ''}
        </div>
      </div>
    `;

    renderTopbar(rootContainer.querySelector('#acdTopbarSlot'), allVideos);
    wireRoadmapEvents(allVideos);
  }

  function renderMonthsRoadmap(allVideos, st) {
    const core = getCore();
    const syl = getSyl();
    const months = syl?.getMonths?.() || [];

    return `
      <div class="acd-roadmap-grid">
        ${months.map((m) => {
          const mp = syl.computeMonthProgress(m.month);
          const mw = core?.getMonthWindow ? core.getMonthWindow(m.month) : { label: `Month ${m.month}` };
          const mVids = allVideos.filter((v) => Number(v.month) === m.month);
          const mWatched = mVids.filter((v) => v.isWatched).length;
          const savedM = st.monthProgress?.[`m${m.month}`] || {};
          const weeks = syl.getWeeksForMonth(m.month);

          return `
            <article class="acd-month-card" style="border-top-color:${m.accent};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                    <span class="acd-badge acd-b-info">${esc(m.badge)}</span>
                    <span class="acd-badge acd-b-ai">~${m.examWeightPct}% Exam Weight</span>
                  </div>
                  <h3 style="margin:0 0 3px;font-size:16px;font-weight:800;">${esc(m.title)}</h3>
                  <div style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">📅 ${esc(mw.label)}</div>
                </div>
                <span class="acd-badge ${mp.pct === 100 ? 'acd-b-ok' : 'acd-b-warn'}">${mp.pct}% DONE</span>
              </div>

              <div class="acd-bar-track"><div class="acd-bar-fill" style="width:${mp.pct}%;background:${m.accent};"></div></div>

              <p style="margin:0;font-size:12.5px;color:var(--text-secondary);line-height:1.55;">${esc(m.overview)}</p>

              <!-- 4 WEEKS INSIDE THIS MONTH -->
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
                ${weeks.map((w) => {
                  const wp = syl.computeWeekProgress(w.week);
                  const wVidCnt = allVideos.filter((v) => Number(v.week) === w.week).length;
                  return `
                    <button type="button" class="acd-btn sm" style="justify-content:space-between;padding:7px 9px;" data-rm-open-week="${w.week}">
                      <span style="overflow:hidden;text-overflow:ellipsis;"><strong>W${w.week}:</strong> ${esc(w.shortTitle)}</span>
                      <span style="font-family:var(--font-mono);font-size:10px;opacity:0.85;">${wp.pct}% • ${wVidCnt}v</span>
                    </button>
                  `;
                }).join('')}
              </div>

              <!-- MONTHLY CAPSTONE GATE CHECKLIST -->
              <div style="display:flex;flex-direction:column;gap:6px;padding-top:4px;border-top:1px solid var(--border-subtle);">
                <strong style="font-size:12px;">🏁 Month ${m.month} Capstone Gate (${mp.capstoneDone}/${mp.capstoneTotal})</strong>
                ${m.capstoneTasks.map((ct) => {
                  const chk = Boolean(savedM[ct.id]);
                  return `
                    <label style="display:flex;align-items:flex-start;gap:8px;font-size:12px;cursor:pointer;line-height:1.42;">
                      <input type="checkbox" data-month-task="${m.month}" data-task-id="${esc(ct.id)}" ${chk ? 'checked' : ''} style="margin-top:2px;" />
                      <span style="${chk ? 'text-decoration:line-through;opacity:0.7;' : ''}">${esc(ct.label)}</span>
                    </label>
                  `;
                }).join('')}
              </div>

              <!-- ACTIONS -->
              <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:auto;padding-top:6px;">
                <button type="button" class="acd-btn primary sm" style="flex:1;justify-content:center;" data-rm-watch-month="${m.month}">
                  ▶ Watch M${m.month} Videos (${mWatched}/${mVids.length})
                </button>
                <button type="button" class="acd-btn ai sm" data-rm-quiz-month="${m.month}">
                  🎓 M${m.month} Mock
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderWeeksRoadmap(allVideos) {
    const syl = getSyl();
    const months = syl?.getMonths?.() || [];
    const allWeeks = syl?.getWeeks?.() || [];
    const visibleWeeks = ui.roadmapMonth === 'all'
      ? allWeeks
      : allWeeks.filter((w) => w.month === Number(ui.roadmapMonth));

    if (!visibleWeeks.some((w) => w.week === ui.roadmapWeek) && visibleWeeks[0]) {
      ui.roadmapWeek = visibleWeeks[0].week;
    }

    const weekVideos = allVideos
      .filter((v) => Number(v.week) === Number(ui.roadmapWeek))
      .sort((a, b) => (Boolean(a.isLive) - Boolean(b.isLive)) || (b.aiScore - a.aiScore));

    return `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <!-- CASCADING MONTH + WEEK SELECTOR -->
        <section class="acd-filter-shell">
          <div class="acd-pill-row">
            <span style="font-family:var(--font-mono);font-size:10.5px;font-weight:800;color:var(--text-muted);">MONTH:</span>
            <button type="button" class="acd-pill month-pill ${ui.roadmapMonth === 'all' ? 'active' : ''}" data-rm-flt-month="all">All M1–M3</button>
            ${months.map((m) => `
              <button type="button" class="acd-pill month-pill ${Number(ui.roadmapMonth) === m.month ? 'active' : ''}" data-rm-flt-month="${m.month}">
                Month ${m.month}: ${esc(m.month === 1 ? 'Foundation' : m.month === 2 ? 'Core Ops' : 'Mastery & Exam')}
              </button>
            `).join('')}
          </div>
          <div class="acd-pill-row">
            <span style="font-family:var(--font-mono);font-size:10.5px;font-weight:800;color:var(--text-muted);">WEEK:</span>
            ${visibleWeeks.map((w) => {
              const wp = syl.computeWeekProgress(w.week);
              return `
                <button type="button" class="acd-pill week-pill ${Number(ui.roadmapWeek) === w.week ? 'active' : ''}" data-rm-sel-week="${w.week}">
                  W${w.week}: ${esc(w.shortTitle)}${wp.pct === 100 ? ' ✓' : ''}
                </button>
              `;
            }).join('')}
          </div>
        </section>

        <!-- FULL WRITTEN ITIL v4 LESSON + MATCHED WEEK VIDEOS -->
        <div class="acd-cinema-grid" style="grid-template-columns:minmax(0,1.65fr) 370px;">
          <section class="acd-dock" style="padding:18px 20px;" id="acdWeekLessonStudyZone">
            ${syl?.renderWeekLessonHtml ? syl.renderWeekLessonHtml(ui.roadmapWeek) : ''}
          </section>

          <aside class="acd-rail" style="max-height:920px;">
            <div class="acd-rail-head">
              <span>🎬 WEEK ${ui.roadmapWeek} VIDEOS (${weekVideos.length})</span>
              <div style="display:flex;gap:5px;">
                <button type="button" class="acd-btn ai sm" data-rm-quiz-week="${ui.roadmapWeek}">🎓 Quiz W${ui.roadmapWeek}</button>
                <button type="button" class="acd-btn primary sm" data-rm-watch-week="${ui.roadmapWeek}">▶ Studio</button>
              </div>
            </div>
            <div class="acd-rail-list">
              ${weekVideos.map((v) => `
                <article class="acd-vitem" data-rm-play-vid="${esc(v.id)}">
                  <div class="acd-thumb-wrap">
                    <img src="${esc(v.thumbUrl)}" alt="" loading="lazy" />
                    ${v.isLive ? '<span class="acd-live-tag">LIVE</span>' : ''}
                    <span class="acd-dur-tag">${v.durationSec > 0 ? esc(fmtTime(v.durationSec)) : 'LIVE'}</span>
                  </div>
                  <div style="min-width:0;">
                    <div class="acd-vitem-title">${esc(v.title)}</div>
                    <div class="acd-vitem-meta">${esc(v.channel)}</div>
                    <div class="acd-vitem-foot">
                      <span class="acd-badge acd-b-warn" style="font-size:9.5px;padding:1px 6px;">★ ${v.aiScore}/100</span>
                      <span class="acd-badge ${v.isWatched ? 'acd-b-ok' : 'acd-b-muted'}" style="font-size:9.5px;padding:1px 6px;">${v.isWatched ? '✓ Watched' : esc(v.level)}</span>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          </aside>
        </div>
      </div>
    `;
  }

  function renderCalendarRoadmap(allVideos, st, pace) {
    const core = getCore();
    const syl = getSyl();
    const weeks = syl?.getWeeks?.() || [];
    const startDate = st.startDate || core?.DEFAULT_START_DATE || '2026-12-14';

    return `
      <section class="acd-dock" style="padding:18px 20px;display:flex;flex-direction:column;gap:15px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div>
            <strong style="font-size:15px;">📅 12-Week Calendar Pacing Schedule</strong>
            <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">
              Adjust your Study Start Date to auto-recalculate target windows for Months 1–3 and Weeks 1–12.
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <label style="font-size:12px;font-weight:700;color:var(--text-secondary);">Start Date:</label>
            <input type="date" id="acdStartDateInp" class="acd-input" style="width:auto;" value="${esc(startDate)}" />
          </div>
        </div>

        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
            <thead>
              <tr style="text-align:left;border-bottom:2px solid var(--border-strong);color:var(--text-muted);font-family:var(--font-mono);font-size:11px;">
                <th style="padding:9px 10px;">MONTH / WEEK</th>
                <th style="padding:9px 10px;">TARGET WINDOW</th>
                <th style="padding:9px 10px;">ITIL v4 &amp; SRE FOCUS</th>
                <th style="padding:9px 10px;">VIDEOS</th>
                <th style="padding:9px 10px;">PROGRESS</th>
                <th style="padding:9px 10px;">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              ${weeks.map((w) => {
                const win = core?.getWeekWindow ? core.getWeekWindow(w.week, startDate) : { label: `Week ${w.week}` };
                const wp = syl.computeWeekProgress(w.week);
                const wVids = allVideos.filter((v) => Number(v.week) === w.week);
                const wDoneVids = wVids.filter((v) => v.isWatched).length;
                const isCurrent = w.week === pace.week;
                return `
                  <tr style="border-bottom:1px solid var(--border-subtle);${isCurrent ? 'background:rgba(14,165,233,0.09);' : ''}">
                    <td style="padding:10px;white-space:nowrap;">
                      <span class="acd-badge acd-b-info">M${w.month} • W${w.week}</span>
                      ${isCurrent ? '<span class="acd-badge acd-b-ok" style="margin-left:4px;">NOW</span>' : ''}
                    </td>
                    <td style="padding:10px;font-family:var(--font-mono);font-size:11.5px;white-space:nowrap;">${esc(win.label)}</td>
                    <td style="padding:10px;">
                      <strong>${esc(w.shortTitle)}</strong>
                      <div style="font-size:11px;color:var(--text-muted);">${esc(w.examWeight)}</div>
                    </td>
                    <td style="padding:10px;font-family:var(--font-mono);white-space:nowrap;">${wDoneVids} / ${wVids.length}</td>
                    <td style="padding:10px;white-space:nowrap;">
                      <span class="acd-badge ${wp.pct === 100 ? 'acd-b-ok' : wp.pct > 0 ? 'acd-b-warn' : 'acd-b-muted'}">${wp.pct}%</span>
                    </td>
                    <td style="padding:10px;white-space:nowrap;">
                      <div style="display:flex;gap:5px;">
                        <button type="button" class="acd-btn sm" data-rm-open-week="${w.week}">📖 Guide</button>
                        <button type="button" class="acd-btn primary sm" data-rm-watch-week="${w.week}">▶ Videos</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function wireRoadmapEvents(allVideos) {
    if (!rootContainer) return;
    const core = getCore();

    rootContainer.querySelectorAll('[data-rm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.roadmapTab = btn.dataset.rmTab;
        core?.setPref?.('roadmapMode', ui.roadmapTab);
        renderRoadmapView();
      });
    });

    rootContainer.querySelector('#acdRmExportBtn')?.addEventListener('click', exportFullPortfolioMarkdown);

    // Month Capstone Checkboxes
    rootContainer.querySelectorAll('[data-month-task]').forEach((chk) => {
      chk.addEventListener('change', () => {
        core?.toggleMonthTask(Number(chk.dataset.monthTask), chk.dataset.taskId);
        renderRoadmapView();
      });
    });

    // Week Task Checkboxes (rendered by OpsAcadSyllabus.renderWeekLessonHtml)
    rootContainer.querySelectorAll('[data-week-task]').forEach((chk) => {
      chk.addEventListener('change', () => {
        core?.toggleWeekTask(Number(chk.dataset.weekTask), chk.dataset.taskId);
        renderRoadmapView();
      });
    });

    // OpsCommand Hub Jump Buttons inside Week Lessons
    rootContainer.querySelectorAll('[data-acad-jump]').forEach((btn) => {
      btn.addEventListener('click', () => window.OpsModules?.open?.(btn.dataset.acadJump));
    });

    // Month / Week Navigation
    rootContainer.querySelectorAll('[data-rm-open-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = Number(btn.dataset.rmOpenWeek);
        ui.roadmapTab = 'weeks';
        ui.roadmapWeek = w;
        ui.roadmapMonth = Math.ceil(w / 4);
        renderRoadmapView();
      });
    });

    rootContainer.querySelectorAll('[data-rm-flt-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.roadmapMonth = btn.dataset.rmFltMonth === 'all' ? 'all' : Number(btn.dataset.rmFltMonth);
        renderRoadmapView();
      });
    });

    rootContainer.querySelectorAll('[data-rm-sel-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.roadmapWeek = Number(btn.dataset.rmSelWeek);
        renderRoadmapView();
      });
    });

    // Watch Month / Watch Week / Play Single Video
    rootContainer.querySelectorAll('[data-rm-watch-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchToStudioView({ month: Number(btn.dataset.rmWatchMonth), week: 'all' });
      });
    });

    rootContainer.querySelectorAll('[data-rm-watch-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = Number(btn.dataset.rmWatchWeek);
        switchToStudioView({ month: Math.ceil(w / 4), week: w });
      });
    });

    rootContainer.querySelectorAll('[data-rm-play-vid]').forEach((card) => {
      card.addEventListener('click', () => {
        const hit = allVideos.find((v) => v.id === card.dataset.rmPlayVid);
        if (hit) jumpToVideo(hit);
      });
    });

    // Month / Week AI Tutor Mock Launchers
    rootContainer.querySelectorAll('[data-rm-quiz-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = Number(btn.dataset.rmQuizMonth);
        getTutor()?.openDrawer?.({ initialMode: 'quiz', month: m, week: (m - 1) * 4 + 1, toast });
      });
    });

    rootContainer.querySelectorAll('[data-rm-quiz-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = Number(btn.dataset.rmQuizWeek);
        getTutor()?.openDrawer?.({ initialMode: 'quiz', month: Math.ceil(w / 4), week: w, toast });
      });
    });

    // Calendar Start Date Picker
    rootContainer.querySelector('#acdStartDateInp')?.addEventListener('change', (e) => {
      core?.setStartDate(e.target.value);
      toast(`📅 Updated Study Start Date to ${e.target.value}!`);
      renderRoadmapView();
    });

    // Attach Highlight-to-Explain on Week Written Lesson
    const lessonZone = rootContainer.querySelector('#acdWeekLessonStudyZone');
    if (lessonZone) {
      getChapters()?.attachHighlightScope?.(lessonZone, () => ({
        video: allVideos.find((v) => Number(v.week) === Number(ui.roadmapWeek)) || null,
        toast
      }));
    }
  }

  /* ------------------------------------------------------------------------
     5. LIVE SYNC TRIGGER & GLOBAL ESCAPE TOGGLE
     ------------------------------------------------------------------------ */
  async function triggerLiveSync(silent = false) {
    if (ui.syncingBtn || getSync()?.isSyncing?.()) return null;
    ui.syncingBtn = true;
    if (rootContainer) renderTopbar(rootContainer.querySelector('#acdTopbarSlot'), getAllVideos());
    try {
      const res = await getSync()?.syncLiveFeeds?.();
      ui.syncingBtn = false;
      if (!silent) {
        toast(res?.ok
          ? `🔄 Synced ${res.count} fresh public videos from ${res.channelsSynced} YouTube channels!`
          : `⚠️ ${res?.error || 'Live RSS sync unavailable — 60 curated videos & Kept Vault remain ready.'}`
        );
      }
      if (rootContainer) {
        if (ui.viewMode === 'studio') refreshStudioSurfaces({ keepPlayer: true });
        else renderRoadmapView();
      }
      return res;
    } catch {
      ui.syncingBtn = false;
      if (rootContainer) renderTopbar(rootContainer.querySelector('#acdTopbarSlot'), getAllVideos());
      return null;
    }
  }

  function attachEscapeShortcut() {
    if (escKeyHandler) return;
    escKeyHandler = (e) => {
      if (e.key !== 'Escape' || !rootContainer || !document.body.contains(rootContainer)) return;
      // Don't hijack Escape if a modal, popover, drawer, or auth gate is currently open
      if (document.querySelector('.modal-backdrop:not([hidden]), .uxp-help-backdrop.open, #copDrawer.open, #authGate:not([hidden]), .acd-drawer-backdrop, .acd-sync-modal-root, .acd-popover')) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (ui.viewMode === 'studio') openRoadmapView(ui.roadmapTab || 'months');
      else switchToStudioView();
    };
    document.addEventListener('keydown', escKeyHandler);
  }

  function detachEscapeShortcut() {
    if (escKeyHandler) {
      document.removeEventListener('keydown', escKeyHandler);
      escKeyHandler = null;
    }
  }

  /* ------------------------------------------------------------------------
     6. GLOBAL API: window.OpsAcademy (BACKWARD-COMPATIBLE + STUDIO METHODS)
     ------------------------------------------------------------------------ */
  const OpsAcademy = {
    async ready() {
      await getCore()?.hydrate?.();
      return {
        videos: getAllVideos(),
        roadmap: getSyl()?.computeOverallProgress?.() || { pct: 0 }
      };
    },
    listCourses: () => getAllVideos(),
    getCompletionPct: () => {
      const vids = getAllVideos();
      if (!vids.length) return 0;
      const done = vids.filter((v) => v.isWatched).length;
      return Math.round((done / vids.length) * 100);
    },
    openVideo: (vidId) => {
      const hit = getAllVideos().find((v) => v.id === vidId);
      if (hit) jumpToVideo(hit);
    },
    openRoadmap: (tab = 'months', opts = {}) => openRoadmapView(tab, opts),
    syncLive: () => triggerLiveSync(false),
    exportPortfolio: exportFullPortfolioMarkdown
  };
  window.OpsAcademy = OpsAcademy;

  /* ------------------------------------------------------------------------
     7. REGISTER WITH MASTER SHELL (EXACT PART 45 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    async mount(container, ctx) {
      rootContainer = container;
      activeCtx = ctx;

      const missing = checkDependencies();
      if (missing.length) {
        container.innerHTML = `
          <div style="padding:24px;border-radius:16px;background:var(--bg-surface);border:1px solid var(--status-crit);max-width:720px;margin:20px auto;">
            <h3 style="margin:0 0 8px;color:var(--status-crit);">⚠️ Missing Part 45 Studio Script(s)</h3>
            <p style="margin:0 0 10px;font-size:13px;color:var(--text-secondary);">Load all 12 scripts inside <code>index.html</code> above <code>js/kb-video-academy.js</code>:</p>
            <code style="display:block;padding:10px;border-radius:8px;background:var(--bg-input);font-size:12px;">${missing.join(', ')}</code>
          </div>
        `;
        return;
      }

      getCore().injectStyles();
      await getCore().hydrate();
      if (!rootContainer) return;

      const st = getCore().getState();
      ui.roadmapTab = st.prefs?.roadmapMode || 'months';
      const pace = getCore().getCurrentPace();
      ui.roadmapWeek = pace.week;

      attachEscapeShortcut();
      ui.viewMode = 'studio';
      buildStudioScaffold();
      refreshStudioSurfaces({ keepPlayer: false });

      // Gentle non-blocking background Live RSS refresh if never synced or >6h stale
      const lastIso = st.liveCache?.lastSyncedAt;
      const stale = !lastIso || (Date.now() - new Date(lastIso).getTime() > 6 * 3600 * 1000);
      if (!autoSyncedOnce && stale && navigator.onLine !== false) {
        autoSyncedOnce = true;
        if (autoSyncTimer) clearTimeout(autoSyncTimer);
        autoSyncTimer = setTimeout(() => {
          autoSyncTimer = null;
          if (rootContainer) triggerLiveSync(true);
        }, 600);
      }
    },
    unmount() {
      if (autoSyncTimer) { clearTimeout(autoSyncTimer); autoSyncTimer = null; }
      getPlayer()?.destroy?.();
      getChapters()?.detachHighlightScopes?.();
      getTutor()?.closeDrawer?.();
      detachEscapeShortcut();
      document.querySelectorAll('.acd-sync-modal-root').forEach((el) => el.remove());
      rootContainer = null;
      activeCtx = null;
      ui.renderedPlayerVideoId = '';
    }
  });
})();