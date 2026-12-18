/* ==========================================================================
   PART 45.07: OpsCommand 360 — Cascading Month/Week Filter Bar & Playlist Rail
   File: js/academy/acad-playlist-bar.js
   Exposes: window.OpsAcadPlaylist
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. DEFAULT FILTER STATE & HELPERS
     ------------------------------------------------------------------------ */
  function createDefaultFilters() {
    return {
      search: '',
      month: 'all',       // 'all' | 1 | 2 | 3
      week: 'all',        // 'all' | 1..12
      scope: 'all',       // 'all' | 'live' | 'kept' | 'bookmarked' | 'mock' | 'custom'
      category: 'all',    // 'all' | category string
      level: 'all',       // 'all' | 'Beginner' | 'Intermediate' | 'Advanced'
      length: 'all',      // 'all' | 'short' (<10m) | 'medium' (10-30m) | 'long' (>30m)
      unwatchedOnly: false,
      sortBy: 'curriculum' // 'curriculum' | 'score' | 'newest' | 'shortest'
    };
  }

  function getCore() {
    return window.OpsAcadCore || null;
  }

  function getSyl() {
    return window.OpsAcadSyllabus || null;
  }

  function esc(s) {
    return getCore()?.escapeHtml ? getCore().escapeHtml(s) : String(s ?? '');
  }

  function fmtTime(sec) {
    return getCore()?.formatTime ? getCore().formatTime(sec) : '0:00';
  }

  /* ------------------------------------------------------------------------
     2. DETERMINISTIC MULTI-AXIS FILTER & SORT ENGINE
     ------------------------------------------------------------------------ */
  function matchesLength(durationSec, lenFilter) {
    if (!lenFilter || lenFilter === 'all') return true;
    const d = Number(durationSec || 0);
    if (d <= 0) return lenFilter === 'medium'; // Live RSS items without duration fit medium bucket
    if (lenFilter === 'short') return d < 600;
    if (lenFilter === 'medium') return d >= 600 && d <= 1800;
    if (lenFilter === 'long') return d > 1800;
    return true;
  }

  function filterVideos(allVideos, filters = {}) {
    const f = { ...createDefaultFilters(), ...filters };
    const q = String(f.search || '').trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];

    const filtered = (allVideos || []).filter((v) => {
      if (!v) return false;

      // Month & Week cascade
      if (f.month !== 'all' && Number(v.month) !== Number(f.month)) return false;
      if (f.week !== 'all' && Number(v.week) !== Number(f.week)) return false;

      // Scope filter
      if (f.scope === 'live' && !v.isLive) return false;
      if (f.scope === 'kept' && !v.isKept) return false;
      if (f.scope === 'bookmarked' && !v.isBookmarked) return false;
      if (f.scope === 'custom' && !v.isCustom) return false;
      if (f.scope === 'mock') {
        const isMock =
          Number(v.week) === 12 ||
          /mock|exam|interview|flashcard|practice test/i.test(`${v.title} ${v.category} ${(v.tags || []).join(' ')}`);
        if (!isMock) return false;
      }

      // Category, Level, Length, Unwatched
      if (f.category !== 'all' && v.category !== f.category) return false;
      if (f.level !== 'all' && String(v.level || '').toLowerCase() !== String(f.level).toLowerCase()) return false;
      if (!matchesLength(v.durationSec, f.length)) return false;
      if (f.unwatchedOnly && v.isWatched) return false;

      // Full-text multi-term search
      if (terms.length) {
        const hay = `${v.title} ${v.channel} ${v.category} ${v.level} m${v.month} w${v.week} month ${v.month} week ${v.week} ${(v.tags || []).join(' ')} ${(v.takeaways || []).join(' ')}`.toLowerCase();
        for (const t of terms) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });

    // Sort results
    return filtered.sort((a, b) => {
      if (f.sortBy === 'score') {
        return (Number(b.aiScore || 0) - Number(a.aiScore || 0)) || (a.week - b.week);
      }
      if (f.sortBy === 'newest') {
        const ta = a.publishedAt || a.addedAt ? new Date(a.publishedAt || a.addedAt).getTime() : 0;
        const tb = b.publishedAt || b.addedAt ? new Date(b.publishedAt || b.addedAt).getTime() : 0;
        return (tb - ta) || (Number(b.aiScore || 0) - Number(a.aiScore || 0));
      }
      if (f.sortBy === 'shortest') {
        const da = a.durationSec > 0 ? a.durationSec : 900;
        const db = b.durationSec > 0 ? b.durationSec : 900;
        return da - db;
      }
      // Default: Curriculum order (Month -> Week -> Curated before Live -> AI Score desc)
      if (a.month !== b.month) return a.month - b.month;
      if (a.week !== b.week) return a.week - b.week;
      if (Boolean(a.isLive) !== Boolean(b.isLive)) return a.isLive ? 1 : -1;
      return Number(b.aiScore || 0) - Number(a.aiScore || 0);
    });
  }

  function hasActiveFilters(filters = {}) {
    return Boolean(
      (filters.search && filters.search.trim()) ||
      filters.month !== 'all' ||
      filters.week !== 'all' ||
      filters.scope !== 'all' ||
      filters.category !== 'all' ||
      filters.level !== 'all' ||
      filters.length !== 'all' ||
      filters.unwatchedOnly
    );
  }

  /* ------------------------------------------------------------------------
     3. TOP SEARCH & CASCADING MONTH -> WEEK FILTER RIBBON
     ------------------------------------------------------------------------ */
  function renderFilterBar(container, allVideos, filteredVideos, filters, callbacks = {}) {
    if (!container) return;
    const f = { ...createDefaultFilters(), ...filters };
    const syl = getSyl();
    const months = syl?.getMonths?.() || [
      { month: 1, title: 'Foundation Core', weeks: [1, 2, 3, 4] },
      { month: 2, title: 'Core Practices & Ops', weeks: [5, 6, 7, 8] },
      { month: 3, title: 'Mastery & Exam Prep', weeks: [9, 10, 11, 12] }
    ];
    const allWeeks = syl?.getWeeks?.() || Array.from({ length: 12 }, (_, i) => ({
      week: i + 1,
      month: Math.ceil((i + 1) / 4),
      shortTitle: `Week ${i + 1}`
    }));

    // Cascading weeks based on selected month
    const visibleWeeks = f.month === 'all'
      ? allWeeks
      : allWeeks.filter((w) => w.month === Number(f.month));

    // Counts for scope pills
    const totalCount = allVideos.length;
    const watchedCount = allVideos.filter((v) => v.isWatched).length;
    const liveCount = allVideos.filter((v) => v.isLive).length;
    const keptCount = allVideos.filter((v) => v.isKept).length;
    const bookmarkedCount = allVideos.filter((v) => v.isBookmarked).length;
    const customCount = allVideos.filter((v) => v.isCustom).length;
    const mockCount = allVideos.filter((v) => Number(v.week) === 12 || /mock|exam|interview|flashcard|practice test/i.test(`${v.title} ${v.category} ${(v.tags || []).join(' ')}`)).length;

    const categories = Array.from(new Set(allVideos.map((v) => v.category).filter(Boolean))).sort();

    container.innerHTML = `
      <section class="acd-filter-shell">
        <!-- ROW 1: INSTANT SEARCH + LEVEL / LENGTH / SORT / UNWATCHED / PROGRESS -->
        <div class="acd-search-row">
          <div class="acd-search-wrap">
            <span>🔍</span>
            <input
              type="search"
              id="acdSearchInput"
              class="acd-input"
              value="${esc(f.search)}"
              placeholder="Filter videos by topic, ITIL practice, channel, month, or week (e.g. Utility, SVS, Okta, OOMKilled, W5, M2)..."
            />
          </div>

          <select id="acdLevelSel" class="acd-select" style="width:auto;min-width:120px;">
            <option value="all" ${f.level === 'all' ? 'selected' : ''}>All Levels</option>
            <option value="Beginner" ${f.level === 'Beginner' ? 'selected' : ''}>Beginner</option>
            <option value="Intermediate" ${f.level === 'Intermediate' ? 'selected' : ''}>Intermediate</option>
            <option value="Advanced" ${f.level === 'Advanced' ? 'selected' : ''}>Advanced</option>
          </select>

          <select id="acdLenSel" class="acd-select" style="width:auto;min-width:120px;">
            <option value="all" ${f.length === 'all' ? 'selected' : ''}>Any Length</option>
            <option value="short" ${f.length === 'short' ? 'selected' : ''}>Short (&lt;10m)</option>
            <option value="medium" ${f.length === 'medium' ? 'selected' : ''}>Medium (10–30m)</option>
            <option value="long" ${f.length === 'long' ? 'selected' : ''}>Deep Dive (30m+)</option>
          </select>

          <select id="acdSortSel" class="acd-select" style="width:auto;min-width:138px;">
            <option value="curriculum" ${f.sortBy === 'curriculum' ? 'selected' : ''}>Sort: M/W Roadmap</option>
            <option value="score" ${f.sortBy === 'score' ? 'selected' : ''}>Sort: AI Score ★</option>
            <option value="newest" ${f.sortBy === 'newest' ? 'selected' : ''}>Sort: Newest Live</option>
            <option value="shortest" ${f.sortBy === 'shortest' ? 'selected' : ''}>Sort: Shortest First</option>
          </select>

          <button type="button" class="acd-btn sm ${f.unwatchedOnly ? 'active' : ''}" id="acdUnwatchedBtn" title="Hide already watched videos">
            ${f.unwatchedOnly ? '● Unwatched Only' : '○ Unwatched'}
          </button>

          <span class="acd-badge acd-b-ok" style="padding:5px 10px;font-size:11px;">
            ✓ ${watchedCount} / ${totalCount} Watched
          </span>
        </div>

        <!-- ROW 2: MACRO MONTH PILLS (M1 - M3) -->
        <div class="acd-pill-row" aria-label="Month Filter">
          <span style="font-family:var(--font-mono);font-size:10.5px;font-weight:800;color:var(--text-muted);text-transform:uppercase;padding-right:4px;flex-shrink:0;">MONTHS:</span>
          <button type="button" class="acd-pill month-pill ${f.month === 'all' ? 'active' : ''}" data-flt-month="all">
            🗓️ All Months (${totalCount})
          </button>
          ${months.map((m) => {
            const mp = syl?.computeMonthProgress ? syl.computeMonthProgress(m.month) : { pct: 0 };
            const cnt = allVideos.filter((v) => Number(v.month) === m.month).length;
            const shortName = m.month === 1 ? 'Foundation' : m.month === 2 ? 'Core Ops' : 'Mastery & Exam';
            return `
              <button type="button" class="acd-pill month-pill ${Number(f.month) === m.month ? 'active' : ''}" data-flt-month="${m.month}">
                M${m.month}: ${shortName} (W${m.weeks[0]}–W${m.weeks[3]})
                <span style="opacity:0.85;font-family:var(--font-mono);font-size:10px;">• ${cnt}v • ${mp.pct}%</span>
              </button>
            `;
          }).join('')}
        </div>

        <!-- ROW 3: CASCADING WEEK PILLS (W1 - W12) -->
        <div class="acd-pill-row" aria-label="Week Filter">
          <span style="font-family:var(--font-mono);font-size:10.5px;font-weight:800;color:var(--text-muted);text-transform:uppercase;padding-right:4px;flex-shrink:0;">WEEKS:</span>
          <button type="button" class="acd-pill week-pill ${f.week === 'all' ? 'active' : ''}" data-flt-week="all">
            ${f.month === 'all' ? 'All W1–W12' : `All M${f.month} Weeks`}
          </button>
          ${visibleWeeks.map((w) => {
            const cnt = allVideos.filter((v) => Number(v.week) === w.week).length;
            const wp = syl?.computeWeekProgress ? syl.computeWeekProgress(w.week) : { pct: 0 };
            return `
              <button type="button" class="acd-pill week-pill ${Number(f.week) === w.week ? 'active' : ''}" data-flt-week="${w.week}" title="Week ${w.week}: ${esc(w.shortTitle)} (${wp.pct}% tasks done)">
                W${w.week}: ${esc(w.shortTitle)} (${cnt})${wp.pct === 100 ? ' ✓' : ''}
              </button>
            `;
          }).join('')}
        </div>

        <!-- ROW 4: QUICK SCOPES (ALL / LIVE / KEPT / BOOKMARKED / MOCKS / CUSTOM) + CATEGORIES -->
        <div class="acd-pill-row" aria-label="Scope & Category Filter">
          <button type="button" class="acd-pill ${f.scope === 'all' && f.category === 'all' ? 'active' : ''}" data-flt-scope="all">
            📺 All (${totalCount})
          </button>
          <button type="button" class="acd-pill ${f.scope === 'live' ? 'active' : ''}" data-flt-scope="live">
            🔴 Live Feed (${liveCount})
          </button>
          <button type="button" class="acd-pill ${f.scope === 'kept' ? 'active' : ''}" data-flt-scope="kept">
            ★ Kept Vault (${keptCount})
          </button>
          <button type="button" class="acd-pill ${f.scope === 'mock' ? 'active' : ''}" data-flt-scope="mock">
            🎓 Mock Exams (${mockCount})
          </button>
          <button type="button" class="acd-pill ${f.scope === 'bookmarked' ? 'active' : ''}" data-flt-scope="bookmarked">
            🔖 Saved (${bookmarkedCount})
          </button>
          <button type="button" class="acd-pill ${f.scope === 'custom' ? 'active' : ''}" data-flt-scope="custom">
            ➕ My Custom (${customCount})
          </button>

          <span style="width:1px;height:18px;background:var(--border-strong);margin:0 3px;flex-shrink:0;"></span>

          ${categories.map((cat) => `
            <button type="button" class="acd-pill ${f.category === cat ? 'active' : ''}" data-flt-cat="${esc(cat)}">
              ${esc(cat)}
            </button>
          `).join('')}

          ${hasActiveFilters(f) ? `
            <button type="button" class="acd-btn sm" id="acdResetFiltersBtn" style="margin-left:auto;flex-shrink:0;">✕ Clear Filters</button>
          ` : ''}
        </div>
      </section>
    `;

    const q = (id) => container.querySelector(`#${id}`);
    const emit = (patch, meta = {}) => {
      const next = { ...f, ...patch };
      callbacks.onFilterChange?.(next, meta);
    };

    q('acdSearchInput')?.addEventListener('input', (e) => {
      emit({ search: e.target.value }, { fromSearch: true, cursorPos: e.target.selectionStart });
    });

    q('acdLevelSel')?.addEventListener('change', (e) => emit({ level: e.target.value }));
    q('acdLenSel')?.addEventListener('change', (e) => emit({ length: e.target.value }));
    q('acdSortSel')?.addEventListener('change', (e) => emit({ sortBy: e.target.value }));
    q('acdUnwatchedBtn')?.addEventListener('click', () => emit({ unwatchedOnly: !f.unwatchedOnly }));
    q('acdResetFiltersBtn')?.addEventListener('click', () => callbacks.onFilterChange?.(createDefaultFilters(), { reset: true }));

    // Cascading Month selector
    container.querySelectorAll('[data-flt-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.fltMonth === 'all' ? 'all' : Number(btn.dataset.fltMonth);
        let nextWeek = f.week;
        if (val !== 'all' && nextWeek !== 'all') {
          const wMonth = Math.ceil(Number(nextWeek) / 4);
          if (wMonth !== val) nextWeek = 'all';
        }
        emit({ month: val, week: nextWeek });
      });
    });

    // Cascading Week selector (auto-aligns Month pill cleanly)
    container.querySelectorAll('[data-flt-week]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.fltWeek === 'all' ? 'all' : Number(btn.dataset.fltWeek);
        const nextMonth = val === 'all' ? f.month : Math.ceil(val / 4);
        emit({ month: nextMonth, week: val });
      });
    });

    // Scope pills
    container.querySelectorAll('[data-flt-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = btn.dataset.fltScope;
        if (sc === 'all') emit({ scope: 'all', category: 'all' });
        else emit({ scope: f.scope === sc ? 'all' : sc, category: 'all' });
      });
    });

    // Category pills
    container.querySelectorAll('[data-flt-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.fltCat;
        emit({ category: f.category === cat ? 'all' : cat, scope: 'all' });
      });
    });
  }

  function restoreSearchFocus(container, cursorPos) {
    const inp = container?.querySelector('#acdSearchInput');
    if (!inp) return;
    inp.focus();
    if (typeof cursorPos === 'number') {
      try { inp.setSelectionRange(cursorPos, cursorPos); } catch {}
    }
  }

  /* ------------------------------------------------------------------------
     4. RIGHT-HAND SMART PLAYLIST RAIL
     ------------------------------------------------------------------------ */
  function buildHeaderLabel(f) {
    if (f.scope === 'kept') return '★ KEPT VAULT';
    if (f.scope === 'live') return '🔴 LIVE FEED';
    if (f.scope === 'mock') return '🎓 MOCK EXAMS';
    if (f.scope === 'custom') return '➕ MY CUSTOM';
    if (f.scope === 'bookmarked') return '🔖 SAVED';
    if (f.week !== 'all') return `MONTH ${Math.ceil(Number(f.week) / 4)} • WEEK ${f.week}`;
    if (f.month !== 'all') return `MONTH ${f.month} VIDEOS`;
    if (f.category !== 'all') return String(f.category).toUpperCase();
    return 'ALL VIDEOS';
  }

  function renderPlaylistRail(container, filteredVideos, activeVideoId, filters = {}, callbacks = {}) {
    if (!container) return;
    const core = getCore();
    const f = { ...createDefaultFilters(), ...filters };
    const headLabel = buildHeaderLabel(f);

    container.innerHTML = `
      <aside class="acd-rail">
        <div class="acd-rail-head">
          <span style="display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            <span>📋</span>
            <span>${esc(headLabel)}</span>
          </span>
          <span style="color:var(--text-muted);flex-shrink:0;">${filteredVideos.length} video${filteredVideos.length === 1 ? '' : 's'}</span>
        </div>

        <div class="acd-rail-list" id="acdRailScrollList">
          ${filteredVideos.length ? filteredVideos.map((v) => {
            const isActive = v.id === activeVideoId;
            const durText = v.durationSec > 0 ? fmtTime(v.durationSec) : 'LIVE';
            const resumePct = v.durationSec > 0 && v.resumeSec > 5
              ? Math.min(100, Math.round((v.resumeSec / v.durationSec) * 100))
              : (v.isWatched ? 100 : 0);

            return `
              <article class="acd-vitem ${isActive ? 'active' : ''}" data-rail-vid="${esc(v.id)}">
                <div class="acd-thumb-wrap">
                  <img src="${esc(v.thumbUrl)}" alt="" loading="lazy" />
                  ${v.isLive ? '<span class="acd-live-tag">LIVE</span>' : ''}
                  ${v.isWatched ? '<span style="position:absolute;right:4px;top:4px;padding:1px 5px;border-radius:4px;background:rgba(16,185,129,0.92);color:#fff;font-size:9px;font-weight:800;">✓</span>' : ''}
                  <span class="acd-dur-tag">${esc(durText)}</span>
                  ${resumePct > 0 ? `<div style="position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,0.25);"><div style="width:${resumePct}%;height:100%;background:${v.isWatched ? '#10b981' : '#38bdf8'};"></div></div>` : ''}
                </div>

                <div style="min-width:0;display:flex;flex-direction:column;">
                  <div class="acd-vitem-title" title="${esc(v.title)}">${esc(v.title)}</div>
                  <div class="acd-vitem-meta">
                    <strong style="color:var(--accent-primary);">M${v.month}•W${v.week}</strong> · ${esc(v.channel)}
                  </div>
                  <div class="acd-vitem-foot">
                    <span class="acd-badge ${v.aiScore >= 95 ? 'acd-b-ok' : 'acd-b-warn'}" style="font-size:9.5px;padding:1px 6px;">★ ${v.aiScore}/100</span>
                    <div style="display:flex;gap:4px;align-items:center;">
                      ${v.isCustom ? `<button type="button" class="acd-btn sm" style="padding:2px 6px;font-size:10px;" data-rail-del="${esc(v.id)}" title="Remove custom video">🗑</button>` : ''}
                      <button type="button" class="acd-btn sm ${v.isKept ? 'kept' : ''}" style="padding:2px 8px;font-size:10.5px;" data-rail-keep="${esc(v.id)}" title="${v.isKept ? 'Kept permanently in OpsVault' : 'Click Keep to lock in OpsVault'}">
                        ${v.isKept ? '★ Kept' : 'Keep'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            `;
          }).join('') : `
            <div style="text-align:center;padding:34px 16px;display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div style="font-size:28px;">🔎</div>
              <strong style="font-size:13.5px;">No videos match these filters</strong>
              <p style="margin:0;font-size:12px;color:var(--text-secondary);">Try clearing your filters, clicking Sync Live, or pasting any free YouTube URL via + Add URL.</p>
              <button type="button" class="acd-btn primary sm" id="acdRailClearBtn">↺ Reset All Filters</button>
            </div>
          `}
        </div>
      </aside>
    `;

    // Wire rail clicks
    container.querySelector('#acdRailClearBtn')?.addEventListener('click', () => {
      callbacks.onFilterChange?.(createDefaultFilters(), { reset: true });
    });

    container.querySelectorAll('[data-rail-vid]').forEach((card) => {
      card.addEventListener('click', () => {
        const vidId = card.dataset.railVid;
        const found = filteredVideos.find((x) => x.id === vidId);
        if (found) callbacks.onSelectVideo?.(found);
      });
    });

    container.querySelectorAll('[data-rail-keep]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const vidId = btn.dataset.railKeep;
        const found = filteredVideos.find((x) => x.id === vidId);
        if (!found || !core) return;
        const kept = core.toggleKeep(found);
        found.isKept = kept;
        btn.classList.toggle('kept', kept);
        btn.textContent = kept ? '★ Kept' : 'Keep';
        callbacks.onToggleKeep?.(found, kept);
      });
    });

    container.querySelectorAll('[data-rail-del]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const vidId = btn.dataset.railDel;
        if (!core) return;
        core.removeCustomVideo(vidId);
        callbacks.onRemoveCustom?.(vidId);
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. ZERO-JITTER IN-PLACE RAIL SYNC & SCROLL HELPER
     ------------------------------------------------------------------------ */
  function syncRailStates(container, activeVideoId) {
    if (!container) return;
    const core = getCore();
    container.querySelectorAll('[data-rail-vid]').forEach((card) => {
      const id = card.dataset.railVid;
      card.classList.toggle('active', id === activeVideoId);
      const keepBtn = card.querySelector('[data-rail-keep]');
      if (keepBtn && core) {
        const kept = core.isKept(id);
        keepBtn.classList.toggle('kept', kept);
        keepBtn.textContent = kept ? '★ Kept' : 'Keep';
      }
    });
  }

  function scrollActiveIntoView(container) {
    const active = container?.querySelector('.acd-vitem.active');
    if (active && typeof active.scrollIntoView === 'function') {
      active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  /* ------------------------------------------------------------------------
     6. EXPOSE GLOBAL API: window.OpsAcadPlaylist
     ------------------------------------------------------------------------ */
  window.OpsAcadPlaylist = {
    createDefaultFilters,
    filterVideos,
    hasActiveFilters,
    renderFilterBar,
    restoreSearchFocus,
    renderPlaylistRail,
    syncRailStates,
    scrollActiveIntoView
  };
})();