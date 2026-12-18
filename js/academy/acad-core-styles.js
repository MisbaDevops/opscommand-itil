/* ==========================================================================
   PART 45.01: OpsCommand 360 — Video Studio Core, Styles & State Engine
   File: js/academy/acad-core-styles.js
   Exposes: window.OpsAcadCore
   ========================================================================== */
(function () {
  'use strict';

  const VAULT_NS = 'kb_video_academy_v2';
  const LS_BACKUP_KEY = 'ops360_academy_v2_backup';
  const DEFAULT_START_DATE = '2026-12-14'; // Monday, Dec 14, 2026

  /* ------------------------------------------------------------------------
     1. DEFAULT PERSISTENT STATE SCHEMA (MONTH + WEEK + LIVE KEEP VAULT)
     ------------------------------------------------------------------------ */
  function createDefaultState() {
    return {
      version: 2,
      startDate: DEFAULT_START_DATE,
      // Permanent Vault locks: { [videoId]: { keptAt, snapshot } }
      kept: {},
      // Watched videos: { [videoId]: isoTimestamp }
      watched: {},
      // Quick bookmarks: { [videoId]: true }
      bookmarked: {},
      // Auto-resume playback timestamps in seconds: { [videoId]: number }
      resumeTimes: {},
      // Timestamped study notes: { [videoId]: [{ id, timeSec, month, week, text, at }] }
      notes: {},
      // User-added YouTube URLs (+ Add URL)
      customVideos: [],
      // User-imported/pasted transcripts: { [videoId]: [{ timeSec, text }] }
      customTranscripts: {},
      // Live RSS sync cache
      liveCache: {
        items: [],
        lastSyncedAt: '',
        channelsSynced: 0,
        lastError: ''
      },
      // Month-level capstone progress: { m1: { taskId: bool }, m2: {}, m3: {} }
      monthProgress: { m1: {}, m2: {}, m3: {} },
      // Week-level study & lab progress: { w1: { taskId: bool }, ..., w12: {} }
      weekProgress: {},
      // Player & Studio UI preferences
      prefs: {
        mirror: 'nocookie', // 'nocookie' | 'standard'
        ccOn: true,
        autoNext: true,
        speed: 1,
        quality: 'auto', // 'auto' | 'hd1080' | 'hd720'
        volume: 85,
        muted: false,
        theater: false,
        hidePicks: false,
        roadmapMode: 'months' // 'months' | 'weeks' | 'calendar'
      }
    };
  }

  let state = createDefaultState();
  let hydrated = false;
  let hydratePromise = null;
  let persistTimer = null;
  const listeners = new Set();

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS / LIGHT / DARK STUDIO STYLESHEET (acd- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('acd-studio-styles')) return;
    const style = document.createElement('style');
    style.id = 'acd-studio-styles';
    style.textContent = `
      /* === ROOT SHELL === */
      .acd-wrap {
        display: flex; flex-direction: column; gap: 14px;
        max-width: 1520px; margin: 0 auto; position: relative;
      }

      /* === TOP STUDIO COMMAND BAR === */
      .acd-topbar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
        padding: 14px 20px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .acd-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
      .acd-brand-icon {
        width: 38px; height: 38px; border-radius: 11px; background: var(--accent-gradient);
        color: #fff; display: inline-flex; align-items: center; justify-content: center;
        font-size: 18px; box-shadow: var(--accent-glow); flex-shrink: 0;
      }
      .acd-brand h2 {
        margin: 0; font-size: 17px; font-weight: 800; line-height: 1.2;
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
      }
      .acd-brand-sub {
        font-family: var(--font-mono); font-size: 10.5px; letter-spacing: 0.05em;
        color: var(--text-muted); text-transform: uppercase; margin-top: 2px;
      }
      .acd-top-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
      .acd-live-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px;
        border-radius: 999px; background: rgba(244, 63, 94, 0.13);
        border: 1px solid rgba(244, 63, 94, 0.34); color: var(--status-crit);
        font-family: var(--font-mono); font-size: 11px; font-weight: 700; white-space: nowrap;
      }
      .acd-live-dot {
        width: 7px; height: 7px; border-radius: 50%; background: var(--status-crit);
        box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.25); animation: acdPulse 1.8s infinite;
      }
      @keyframes acdPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(0.85); }
      }

      /* === BUTTONS & BADGES === */
      .acd-btn {
        display: inline-flex; align-items: center; gap: 6px; padding: 7px 12px;
        border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary);
        font-size: 12px; font-weight: 650; cursor: pointer; white-space: nowrap;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .acd-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .acd-btn:disabled { opacity: 0.5; cursor: not-allowed; }
      .acd-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; box-shadow: var(--accent-glow); }
      .acd-btn.ai { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; border-color: transparent; }
      .acd-btn.roadmap { background: linear-gradient(135deg, #0d9488, #0ea5e9); color: #fff; border-color: transparent; }
      .acd-btn.active { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.16); color: var(--accent-primary); }
      .acd-btn.kept { background: rgba(245, 158, 11, 0.18); border-color: rgba(245, 158, 11, 0.55); color: var(--status-warn); }
      .acd-btn.sm { padding: 4px 9px; font-size: 11px; border-radius: 8px; }

      .acd-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10.5px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .acd-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .acd-b-warn { background: rgba(245, 158, 11, 0.20); color: var(--status-warn); }
      .acd-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .acd-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .acd-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .acd-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      /* === FILTER & CASCADING MONTH/WEEK RIBBON === */
      .acd-filter-shell {
        display: flex; flex-direction: column; gap: 10px;
        padding: 13px 16px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm), var(--glass-rim);
      }
      .acd-search-row {
        display: flex; flex-wrap: wrap; align-items: center; gap: 9px;
      }
      .acd-search-wrap { position: relative; flex: 1; min-width: 240px; }
      .acd-search-wrap span { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); opacity: 0.6; pointer-events: none; }
      .acd-input, .acd-select, .acd-textarea {
        width: 100%; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .acd-search-wrap .acd-input { padding-left: 34px; }
      .acd-textarea { min-height: 90px; resize: vertical; line-height: 1.55; }
      .acd-input:focus, .acd-select:focus, .acd-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.16);
      }

      .acd-pill-row {
        display: flex; align-items: center; gap: 6px; overflow-x: auto; padding-bottom: 2px;
        scrollbar-width: thin;
      }
      .acd-pill-row::-webkit-scrollbar { height: 4px; }
      .acd-pill {
        display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px;
        border-radius: 999px; border: 1px solid var(--border-subtle); background: var(--bg-elevated);
        color: var(--text-secondary); font-size: 11.5px; font-weight: 650; cursor: pointer;
        white-space: nowrap; flex-shrink: 0; transition: all 140ms var(--ease-spring);
      }
      .acd-pill:hover { color: var(--text-primary); border-color: var(--accent-primary); }
      .acd-pill.active { background: var(--accent-gradient); color: #fff; border-color: transparent; box-shadow: var(--accent-glow); }
      .acd-pill.month-pill { border-radius: 10px; padding: 6px 12px; font-size: 12px; }
      .acd-pill.month-pill.active { background: linear-gradient(135deg, #0d9488, #0ea5e9); }
      .acd-pill.week-pill { padding: 4px 10px; font-size: 11px; font-family: var(--font-mono); }

      /* === AI LIVE NEXT-WATCH STRIP === */
      .acd-picks-strip {
        padding: 13px 16px; border-radius: var(--radius-md);
        background: linear-gradient(135deg, rgba(99, 102, 241, 0.09), rgba(14, 165, 233, 0.07));
        border: 1px solid rgba(99, 102, 241, 0.28); box-shadow: var(--shadow-sm), var(--glass-rim);
        display: flex; flex-direction: column; gap: 10px;
      }
      .acd-picks-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        font-size: 12.5px; font-weight: 700; color: var(--accent-primary);
      }
      .acd-picks-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
      .acd-pick-card {
        padding: 10px 12px; border-radius: 12px; background: var(--bg-surface);
        border: 1px solid var(--border-subtle); cursor: pointer; text-align: left;
        display: flex; flex-direction: column; gap: 4px;
        transition: transform 150ms var(--ease-spring), border-color 150ms ease;
      }
      .acd-pick-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .acd-pick-tag { font-family: var(--font-mono); font-size: 9.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.04em; color: var(--accent-primary); }
      .acd-pick-title { font-size: 12px; font-weight: 700; line-height: 1.35; color: var(--text-primary); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .acd-pick-meta { font-size: 10.5px; color: var(--text-muted); font-family: var(--font-mono); }

      /* === MAIN CINEMA WORKSPACE (PLAYER + RIGHT RAIL) === */
      .acd-cinema-grid {
        display: grid; grid-template-columns: minmax(0, 1.85fr) 365px; gap: 16px; align-items: start;
      }
      .acd-cinema-grid.theater { grid-template-columns: 1fr; }
      .acd-left-col { display: flex; flex-direction: column; gap: 14px; min-width: 0; }

      /* === YOUTUBE PLAYER STAGE & DARK CONTROL DECK === */
      .acd-player-card {
        border-radius: var(--radius-md); overflow: hidden;
        background: var(--bg-surface); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .acd-stage {
        position: relative; width: 100%; aspect-ratio: 16 / 9; background: #050a14; overflow: hidden;
      }
      .acd-stage iframe, .acd-stage .acd-yt-host {
        position: absolute; inset: 0; width: 100%; height: 100%; border: 0;
      }
      .acd-deck {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        padding: 9px 12px; background: #0b1222; color: #e2e8f0;
        border-top: 1px solid rgba(255, 255, 255, 0.10); font-family: var(--font-mono); font-size: 11px;
      }
      .acd-deck-grp { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
      .acd-deck-btn {
        display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px;
        border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.16);
        background: rgba(255, 255, 255, 0.07); color: #f8fafc;
        font-family: var(--font-mono); font-size: 11px; font-weight: 700; cursor: pointer;
        transition: background 140ms ease, border-color 140ms ease;
      }
      .acd-deck-btn:hover { background: rgba(56, 189, 248, 0.22); border-color: #38bdf8; }
      .acd-deck-btn.on { background: rgba(16, 185, 129, 0.24); border-color: #10b981; color: #6ee7b7; }
      .acd-deck-select {
        padding: 4px 7px; border-radius: 7px; border: 1px solid rgba(255, 255, 255, 0.18);
        background: #162138; color: #f8fafc; font-family: var(--font-mono); font-size: 11px; outline: none;
      }

      /* === VIDEO METADATA & ACTION HEADER BELOW PLAYER === */
      .acd-meta-bar {
        padding: 15px 18px; display: flex; flex-direction: column; gap: 10px;
        background: var(--bg-surface);
      }
      .acd-meta-top {
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 12px;
      }
      .acd-meta-title { margin: 0 0 5px; font-size: 17px; font-weight: 800; line-height: 1.3; }
      .acd-meta-sub { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 12px; color: var(--text-secondary); }
      .acd-meta-links { display: flex; flex-wrap: wrap; gap: 7px; padding-top: 4px; }

      /* === RIGHT-HAND PLAYLIST RAIL === */
      .acd-rail {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; display: flex; flex-direction: column;
        max-height: 820px;
      }
      .acd-rail-head {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 12px 14px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-mono); font-size: 11.5px; font-weight: 800;
      }
      .acd-rail-list {
        overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px; flex: 1;
      }
      .acd-vitem {
        display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 10px; align-items: start;
        padding: 8px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); cursor: pointer;
        transition: transform 140ms var(--ease-spring), border-color 140ms ease, background 140ms ease;
      }
      .acd-vitem:hover { transform: translateY(-1px); border-color: var(--accent-primary); }
      .acd-vitem.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .acd-thumb-wrap {
        position: relative; width: 112px; aspect-ratio: 16 / 9; border-radius: 8px;
        overflow: hidden; background: #0f172a; flex-shrink: 0;
      }
      .acd-thumb-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .acd-dur-tag {
        position: absolute; right: 4px; bottom: 4px; padding: 1px 5px; border-radius: 5px;
        background: rgba(2, 6, 23, 0.86); color: #fff; font-family: var(--font-mono); font-size: 9.5px; font-weight: 700;
      }
      .acd-live-tag {
        position: absolute; left: 4px; top: 4px; padding: 1px 5px; border-radius: 4px;
        background: #e11d48; color: #fff; font-family: var(--font-mono); font-size: 9px; font-weight: 800;
      }
      .acd-vitem-title {
        font-size: 12px; font-weight: 700; line-height: 1.32; color: var(--text-primary);
        display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
      }
      .acd-vitem-meta { font-size: 10.5px; color: var(--text-muted); margin-top: 3px; }
      .acd-vitem-foot {
        display: flex; align-items: center; justify-content: space-between; gap: 5px; margin-top: 5px; flex-wrap: wrap;
      }

      /* === 4-TAB STUDIO DOCK BELOW PLAYER === */
      .acd-dock {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden;
      }
      .acd-dock-tabs {
        display: flex; flex-wrap: wrap; gap: 4px; padding: 8px 12px;
        background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
      }
      .acd-dock-tab {
        padding: 7px 13px; border-radius: 9px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 12.5px; font-weight: 650; cursor: pointer;
        transition: all 140ms ease;
      }
      .acd-dock-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .acd-dock-tab.active { background: var(--bg-surface); color: var(--accent-primary); border-color: var(--border-strong); box-shadow: var(--shadow-sm); }
      .acd-dock-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 14px; }

      .acd-chapter-pills { display: flex; flex-wrap: wrap; gap: 7px; }
      .acd-chapter-pill {
        display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 9px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle);
        font-size: 12px; color: var(--text-primary); cursor: pointer; transition: border-color 140ms ease;
      }
      .acd-chapter-pill:hover { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.10); }
      .acd-chapter-ts { font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--accent-primary); }

      /* === FLOATING RESUME TOAST & HIGHLIGHT POPOVER === */
      .acd-resume-toast {
        position: fixed; left: 22px; bottom: 22px; z-index: 950;
        display: inline-flex; align-items: center; gap: 9px; padding: 8px 12px;
        border-radius: 999px; background: rgba(15, 23, 42, 0.94); color: #f8fafc;
        border: 1px solid rgba(56, 189, 248, 0.45); box-shadow: 0 12px 30px rgba(0,0,0,0.35);
        font-family: var(--font-mono); font-size: 11.5px; font-weight: 700;
        backdrop-filter: blur(12px);
      }
      .acd-popover {
        position: fixed; z-index: 980; max-width: 380px; padding: 13px 15px;
        border-radius: 14px; background: var(--bg-glass-strong); backdrop-filter: var(--blur-heavy);
        border: 1px solid var(--accent-primary); box-shadow: var(--shadow-lg);
        font-size: 12.5px; line-height: 1.55; color: var(--text-primary);
      }

      /* === AI TUTOR SLIDE-OVER DRAWER === */
      .acd-drawer-backdrop {
        position: fixed; inset: 0; z-index: 960; background: rgba(2, 6, 23, 0.48);
        backdrop-filter: blur(4px); display: flex; justify-content: flex-end;
      }
      .acd-drawer {
        width: 100%; max-width: 460px; height: 100%; background: var(--bg-surface);
        border-left: 1px solid var(--border-strong); box-shadow: var(--shadow-lg);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .acd-drawer-head {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 16px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-weight: 800; font-size: 15px;
      }
      .acd-drawer-body { padding: 16px 18px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 12px; }

      /* === MONTH / WEEK ROADMAP CARDS === */
      .acd-roadmap-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 15px; }
      .acd-month-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        border-top: 4px solid var(--accent-primary); box-shadow: var(--shadow-md), var(--glass-rim);
        padding: 18px 20px; display: flex; flex-direction: column; gap: 12px;
      }
      .acd-week-card {
        border-radius: 14px; background: var(--bg-elevated); border: 1px solid var(--border-subtle);
        padding: 15px 17px; display: flex; flex-direction: column; gap: 10px;
      }
      .acd-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .acd-bar-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 300ms var(--ease-spring); }

      /* === MODAL === */
      .acd-modal-box {
        width: 100%; max-width: 600px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
      }

      /* === CODE / TRANSCRIPT BOXES === */
      .acd-code-box {
        padding: 12px 14px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.28); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      /* === RESPONSIVE BREAKPOINTS === */
      @media (max-width: 1140px) {
        .acd-cinema-grid { grid-template-columns: 1fr; }
        .acd-rail { max-height: 460px; }
        .acd-picks-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (max-width: 720px) {
        .acd-topbar { padding: 12px 14px; }
        .acd-top-actions { width: 100%; }
        .acd-picks-grid { grid-template-columns: 1fr; }
        .acd-roadmap-grid { grid-template-columns: 1fr; }
        .acd-resume-toast { left: 10px; right: 10px; bottom: 10px; justify-content: space-between; }
      }
        
      /* === MOBILE & TABLET HARDENING PATCH === */
      .acd-popover { max-width: min(380px, calc(100vw - 24px)); }
      .acd-modal-box { max-width: min(600px, calc(100vw - 24px)); margin: 12px; }

      @media (max-width: 1140px) {
        .acd-cinema-grid { grid-template-columns: 1fr !important; }
      }
      @media (max-width: 720px) {
        .acd-dock-tabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; }
        .acd-dock-tabs::-webkit-scrollbar { display: none; }
        .acd-dock-tab { flex-shrink: 0; white-space: nowrap; padding: 7px 11px; font-size: 12px; }
        .acd-drawer { max-width: 100vw; }
        .acd-search-row > .acd-select { flex: 1 1 calc(50% - 6px); min-width: 0 !important; }
        .acd-deck { padding: 8px 10px; gap: 6px; }
        .acd-deck-btn { padding: 4px 7px; font-size: 10.5px; }
        #acdDeckVolRange { display: none; }
      }
      @media (max-width: 560px) {
        .acd-modal-box [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
        .acd-month-card [style*="grid-template-columns"] { grid-template-columns: 1fr !important; }
        .acd-vitem { grid-template-columns: 96px minmax(0, 1fr); }
        .acd-thumb-wrap { width: 96px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE ENGINE (OpsVault + localStorage FALLBACK)
     ------------------------------------------------------------------------ */
  function mergeDeep(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    return {
      ...base,
      ...saved,
      kept: { ...base.kept, ...(saved.kept || {}) },
      watched: { ...base.watched, ...(saved.watched || {}) },
      bookmarked: { ...base.bookmarked, ...(saved.bookmarked || {}) },
      resumeTimes: { ...base.resumeTimes, ...(saved.resumeTimes || {}) },
      notes: { ...base.notes, ...(saved.notes || {}) },
      customVideos: Array.isArray(saved.customVideos) ? saved.customVideos : base.customVideos,
      customTranscripts: { ...base.customTranscripts, ...(saved.customTranscripts || {}) },
      liveCache: { ...base.liveCache, ...(saved.liveCache || {}) },
      monthProgress: {
        m1: { ...(saved.monthProgress?.m1 || {}) },
        m2: { ...(saved.monthProgress?.m2 || {}) },
        m3: { ...(saved.monthProgress?.m3 || {}) }
      },
      weekProgress: { ...base.weekProgress, ...(saved.weekProgress || {}) },
      prefs: { ...base.prefs, ...(saved.prefs || {}) }
    };
  }

  async function hydrate() {
    if (hydrated) return state;
    if (hydratePromise) return hydratePromise;
    hydratePromise = (async () => {
      let loaded = null;
      if (window.OpsVault) {
        try {
          loaded = await window.OpsVault.ns(VAULT_NS).get('studio_state');
        } catch {}
      }
      if (!loaded) {
        try {
          const raw = localStorage.getItem(LS_BACKUP_KEY);
          if (raw) loaded = JSON.parse(raw);
        } catch {}
      }
      state = mergeDeep(createDefaultState(), loaded);
      hydrated = true;
      return state;
    })();
    return hydratePromise;
  }

  function schedulePersist(reason = 'update') {
    try {
      localStorage.setItem(LS_BACKUP_KEY, JSON.stringify(state));
    } catch {}
    clearTimeout(persistTimer);
    persistTimer = setTimeout(async () => {
      if (window.OpsVault) {
        try {
          await window.OpsVault.ns(VAULT_NS).set('studio_state', state, { pinned: true });
        } catch {}
      }
    }, 180);
    notify(reason);
  }

  function notify(reason) {
    listeners.forEach((fn) => {
      try { fn(state, reason); } catch {}
    });
    window.OpsBus?.emit('academy:state_changed', {
      reason,
      keptCount: Object.keys(state.kept).length,
      watchedCount: Object.keys(state.watched).length
    });
  }

  /* ------------------------------------------------------------------------
     4. STATE MUTATION HELPERS (KEEP / WATCHED / RESUME / NOTES / PROGRESS)
     ------------------------------------------------------------------------ */
  function toggleKeep(video) {
    if (!video || !video.id) return false;
    if (state.kept[video.id]) {
      delete state.kept[video.id];
      schedulePersist('unkeep');
      return false;
    }
    state.kept[video.id] = {
      keptAt: new Date().toISOString(),
      snapshot: {
        id: video.id,
        ytId: video.ytId,
        title: video.title,
        channel: video.channel,
        durationSec: video.durationSec || 0,
        month: video.month || 1,
        week: video.week || 1,
        level: video.level || 'Intermediate',
        category: video.category || 'ITIL v4',
        isLive: Boolean(video.isLive),
        aiScore: video.aiScore || 90,
        takeaways: Array.isArray(video.takeaways) ? video.takeaways : [],
        chapters: Array.isArray(video.chapters) ? video.chapters : []
      }
    };
    schedulePersist('keep');
    window.OpsBus?.emit('academy:video_kept', { id: video.id, title: video.title });
    window.OpsGuard?.log?.('academy:video_kept', `Kept video "${video.title}" (${video.id}) in OpsVault.`, 'info');
    return true;
  }

  function toggleWatched(videoId, forceVal) {
    if (!videoId) return false;
    const next = typeof forceVal === 'boolean' ? forceVal : !state.watched[videoId];
    if (next) state.watched[videoId] = new Date().toISOString();
    else delete state.watched[videoId];
    schedulePersist('watched');
    window.OpsBus?.emit('academy:video_watched', { id: videoId, watched: next });
    return next;
  }

  function toggleBookmark(videoId) {
    if (!videoId) return false;
    if (state.bookmarked[videoId]) delete state.bookmarked[videoId];
    else state.bookmarked[videoId] = true;
    schedulePersist('bookmark');
    return Boolean(state.bookmarked[videoId]);
  }

  function saveResumeTime(videoId, sec) {
    if (!videoId || typeof sec !== 'number' || Number.isNaN(sec)) return;
    const clean = Math.max(0, Math.floor(sec));
    if (clean < 3) return;
    state.resumeTimes[videoId] = clean;
    schedulePersist('resume');
  }

  function addNote(videoId, { timeSec = 0, month = 1, week = 1, text = '' }) {
    const clean = String(text || '').trim();
    if (!videoId || !clean) return null;
    state.notes[videoId] = state.notes[videoId] || [];
    const entry = {
      id: 'NT-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      timeSec: Math.max(0, Math.floor(timeSec)),
      month: Number(month || 1),
      week: Number(week || 1),
      text: clean,
      at: new Date().toISOString()
    };
    state.notes[videoId].unshift(entry);
    schedulePersist('note_added');
    return entry;
  }

  function deleteNote(videoId, noteId) {
    if (!state.notes[videoId]) return;
    state.notes[videoId] = state.notes[videoId].filter((n) => n.id !== noteId);
    schedulePersist('note_deleted');
  }

  function toggleWeekTask(weekNum, taskId) {
    const key = `w${weekNum}`;
    state.weekProgress[key] = state.weekProgress[key] || {};
    state.weekProgress[key][taskId] = !state.weekProgress[key][taskId];
    schedulePersist('week_progress');
    return Boolean(state.weekProgress[key][taskId]);
  }

  function toggleMonthTask(monthNum, taskId) {
    const key = `m${monthNum}`;
    state.monthProgress[key] = state.monthProgress[key] || {};
    state.monthProgress[key][taskId] = !state.monthProgress[key][taskId];
    schedulePersist('month_progress');
    return Boolean(state.monthProgress[key][taskId]);
  }

  function setPref(key, value) {
    state.prefs[key] = value;
    schedulePersist('pref');
  }

  function setStartDate(ymd) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return;
    state.startDate = ymd;
    schedulePersist('start_date');
  }

  /* ------------------------------------------------------------------------
     5. SHARED UTILITIES (YOUTUBE, TIME, CALENDAR PACING, EXPORT)
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec || 0)));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function timeAgo(iso) {
    if (!iso) return 'Never';
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return 'just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  function extractYouTubeId(input) {
    const raw = String(input || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;
    const patterns = [
      /[?&]v=([A-Za-z0-9_-]{11})/,
      /youtu\.be\/([A-Za-z0-9_-]{11})/,
      /youtube\.com\/embed\/([A-Za-z0-9_-]{11})/,
      /youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{11})/,
      /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
      /youtube\.com\/live\/([A-Za-z0-9_-]{11})/
    ];
    for (const re of patterns) {
      const m = raw.match(re);
      if (m) return m[1];
    }
    return '';
  }

  function getThumbUrl(ytId) {
    return ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
  }

  function addDays(ymd, delta) {
    const [y, m, d] = String(ymd || DEFAULT_START_DATE).split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + delta);
    return dt;
  }

  function fmtShortDate(dt) {
    return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getWeekWindow(weekNum, startYmd = state.startDate) {
    const w = Math.max(1, Math.min(12, Number(weekNum || 1)));
    const start = addDays(startYmd, (w - 1) * 7);
    const end = addDays(startYmd, w * 7 - 1);
    return { week: w, month: Math.ceil(w / 4), start, end, label: `${fmtShortDate(start)} – ${fmtShortDate(end)}` };
  }

  function getMonthWindow(monthNum, startYmd = state.startDate) {
    const m = Math.max(1, Math.min(3, Number(monthNum || 1)));
    const start = addDays(startYmd, (m - 1) * 28);
    const end = addDays(startYmd, m * 28 - 1);
    return { month: m, weeks: [(m - 1) * 4 + 1, (m - 1) * 4 + 2, (m - 1) * 4 + 3, m * 4], start, end, label: `${fmtShortDate(start)} – ${fmtShortDate(end)}` };
  }

  function getCurrentPace(startYmd = state.startDate) {
    const start = addDays(startYmd, 0).getTime();
    const diffDays = Math.floor((Date.now() - start) / 86400000);
    const week = Math.max(1, Math.min(12, Math.floor(diffDays / 7) + 1));
    const month = Math.ceil(week / 4);
    return { week, month, daysSinceStart: diffDays };
  }

  function downloadFile(content, filename, mime = 'text/plain') {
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

  function copyText(str) {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(String(str || ''));
    return Promise.resolve();
  }

  /* ------------------------------------------------------------------------
     6. EXPOSE GLOBAL API: window.OpsAcadCore
     ------------------------------------------------------------------------ */
  const OpsAcadCore = {
    VAULT_NS,
    DEFAULT_START_DATE,
    injectStyles,
    hydrate,
    getState: () => state,
    saveNow: () => schedulePersist('manual'),
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    // Mutations
    toggleKeep,
    isKept: (id) => Boolean(state.kept[id]),
    toggleWatched,
    isWatched: (id) => Boolean(state.watched[id]),
    toggleBookmark,
    isBookmarked: (id) => Boolean(state.bookmarked[id]),
    saveResumeTime,
    getResumeTime: (id) => Number(state.resumeTimes[id] || 0),
    addNote,
    deleteNote,
    getNotes: (id) => (state.notes[id] || []).slice(),
    toggleWeekTask,
    toggleMonthTask,
    setPref,
    setStartDate,
    addCustomVideo(videoObj) {
      state.customVideos.unshift(videoObj);
      schedulePersist('custom_video_added');
      return videoObj;
    },
    removeCustomVideo(videoId) {
      state.customVideos = state.customVideos.filter((v) => v.id !== videoId);
      delete state.kept[videoId];
      schedulePersist('custom_video_removed');
    },
    saveCustomTranscript(videoId, lines) {
      state.customTranscripts[videoId] = lines;
      schedulePersist('transcript_saved');
    },
    saveLiveCache(cacheObj) {
      state.liveCache = { ...state.liveCache, ...cacheObj };
      schedulePersist('live_sync');
    },
    resetAllProgress() {
      const customKeep = state.customVideos;
      state = createDefaultState();
      state.customVideos = customKeep;
      schedulePersist('reset');
    },
    // Utilities
    escapeHtml,
    formatTime,
    timeAgo,
    extractYouTubeId,
    getThumbUrl,
    getWeekWindow,
    getMonthWindow,
    getCurrentPace,
    downloadFile,
    copyText,
    isFileOrigin: () => window.location.protocol === 'file:'
  };

  window.OpsAcadCore = OpsAcadCore;
})();
