/* ==========================================================================
   PART 45.06: OpsCommand 360 — YouTube Cinema Player & Custom Control Deck
   File: js/academy/acad-player.js
   Exposes: window.OpsAcadPlayer
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_LABELS = {
    'itil-ticket-queue':      'Open Part 07 Queue',
    'itil-service-catalog':   'Open Part 12 Catalog',
    'itil-csat-pulse':        'Open Part 14 CSAT',
    'itil-datadog-hub':       'Open Part 16 Datadog',
    'itil-log-clusterer':     'Open Part 17 Logs',
    'itil-apm-profiler':      'Open Part 18 APM',
    'itil-synthetics':        'Open Part 19 Synthetics',
    'itil-slo-tracker':       'Open Part 21 SLOs',
    'itil-k8s-watch':         'Open Part 22 K8s Watch',
    'itil-deploy-radar':      'Open Part 23 Deploys',
    'itil-problem-rca':       'Open Part 24 RCA',
    'itil-kedb-vault':        'Open Part 25 KEDB',
    'itil-change-cab':        'Open Part 26 CAB',
    'itil-fsc-calendar':      'Open Part 27 FSC',
    'itil-postmortem-studio': 'Open Part 28 MIM/PIR',
    'itil-cve-security':      'Open Part 29 CVEs',
    'itil-security-guard':    'Open Part 05 Guard',
    'itil-sla-engine':        'Open Part 10 SLAs',
    'itil-cmdb-topology':     'Open Part 30 CMDB',
    'itil-impact-sim':        'Open Part 31 Impact Sim',
    'itil-itam-finops':       'Open Part 32 ITAM',
    'itil-drift-auditor':     'Open Part 33 Drift',
    'lead-load-balancer':     'Open Part 35 Balancer',
    'lead-qa-grader':         'Open Part 36 QA Grader',
    'lead-handover-brief':    'Open Part 37 Handover',
    'lead-coaching-1on1':     'Open Part 38 Coaching',
    'lead-backlog-groomer':   'Open Part 39 Backlog',
    'lead-kpi-scorecard':     'Open Part 40 QBR',
    'kb-sop-studio':          'Open Part 41 KB Studio',
    'kb-rag-copilot':         'Open Part 42 RAG AI',
    'kb-incident-sim':        'Open Part 43 Outage Sim',
    'kb-itil-drills':         'Open Part 44 ITIL Lab'
  };

  /* ------------------------------------------------------------------------
     1. RUNTIME PLAYER STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let ytApiPromise = null;
  let ytPlayer = null;
  let ytReady = false;
  let currentVideo = null;
  let currentCallbacks = {};
  let activeHostEl = null;
  let pollTimer = null;
  let keyListenerAttached = false;
  let lastTrackedSec = 0;
  let lastSavedSec = 0;
  let autoMarkedWatched = false;
  let pendingSeekSec = null;
  let playerInstanceSeq = 0;

  function getCore() {
    return window.OpsAcadCore || null;
  }

  function esc(s) {
    return getCore()?.escapeHtml ? getCore().escapeHtml(s) : String(s ?? '');
  }

  function fmtTime(sec) {
    return getCore()?.formatTime ? getCore().formatTime(sec) : '0:00';
  }

  /* ------------------------------------------------------------------------
     2. YOUTUBE IFRAME API LOADER (SAFE CHAINING + TIMEOUT FALLBACK)
     ------------------------------------------------------------------------ */
  function loadYouTubeApi() {
    if (window.YT && typeof window.YT.Player === 'function') {
      return Promise.resolve(true);
    }
    if (ytApiPromise) return ytApiPromise;

    ytApiPromise = new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        resolve(ok);
      };

      const prevCb = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try { if (typeof prevCb === 'function') prevCb(); } catch {}
        done(true);
      };

      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const s = document.createElement('script');
        s.src = 'https://www.youtube.com/iframe_api';
        s.async = true;
        s.onerror = () => done(false);
        document.head.appendChild(s);
      }

      // Fallback timeout if offline or blocked
      setTimeout(() => {
        done(Boolean(window.YT && typeof window.YT.Player === 'function'));
      }, 4500);
    });

    return ytApiPromise;
  }

  /* ------------------------------------------------------------------------
     3. FLOATING "SAVED AT MM:SS ▶ RESUME" TOAST
     ------------------------------------------------------------------------ */
  function hideResumeToast() {
    document.querySelectorAll('.acd-resume-toast').forEach((el) => el.remove());
  }

  function showResumeToast(video, savedSec) {
    hideResumeToast();
    if (!video || !savedSec || savedSec < 5) return;
    if (video.durationSec > 30 && savedSec >= video.durationSec - 12) return;

    const toastEl = document.createElement('div');
    toastEl.className = 'acd-resume-toast';
    toastEl.innerHTML = `
      <span>Saved at <strong style="color:#38bdf8;">${esc(fmtTime(savedSec))}</strong></span>
      <button type="button" class="acd-deck-btn on" id="acdResumeGoBtn">▶ Resume</button>
      <button type="button" class="acd-deck-btn" id="acdResumeDismissBtn" title="Dismiss">✕</button>
    `;
    document.body.appendChild(toastEl);

    toastEl.querySelector('#acdResumeGoBtn')?.addEventListener('click', () => {
      seekTo(savedSec, true);
      hideResumeToast();
      currentCallbacks?.toast?.(`▶ Resumed "${video.title.slice(0, 36)}…" at ${fmtTime(savedSec)}`);
    });
    toastEl.querySelector('#acdResumeDismissBtn')?.addEventListener('click', hideResumeToast);
  }

  /* ------------------------------------------------------------------------
     4. EMBED ERROR & FILE:// LOCALHOST HELPER OVERLAY
     ------------------------------------------------------------------------ */
  function renderStageErrorOverlay(stageEl, video, code) {
    if (!stageEl || !video) return;
    const existing = stageEl.querySelector('.acd-stage-err');
    if (existing) existing.remove();

    const isFile = getCore()?.isFileOrigin?.();
    const msg = isFile || code === 153
      ? 'YouTube blocks embedded playback on local file:// URLs (Error 153). Run a 1-second local server in F:\\opscommand-itil or click Watch on YouTube.'
      : code === 101 || code === 150
      ? 'This creator restricted embedded playback on external sites — click Switch Mirror or Watch directly on YouTube.'
      : `YouTube player reported error code ${code || 'offline'}. Try switching mirror or opening directly on YouTube.`;

    const overlay = document.createElement('div');
    overlay.className = 'acd-stage-err';
    overlay.style.cssText = 'position:absolute;inset:0;z-index:20;background:rgba(5,10,20,0.92);color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;gap:12px;';
    overlay.innerHTML = `
      <div style="font-size:28px;">📺</div>
      <strong style="font-size:15px;max-width:520px;">${esc(msg)}</strong>
      ${isFile ? `<code style="padding:7px 12px;border-radius:9px;background:#0f172a;border:1px solid #38bdf8;color:#38bdf8;font-size:12px;">python -m http.server 8080  →  http://localhost:8080/index.html</code>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
        ${isFile ? `<button type="button" class="acd-btn primary sm" id="acdErrCopyCmd">📋 Copy Local Server Command</button>` : ''}
        <button type="button" class="acd-btn sm" id="acdErrMirror">🔄 Switch Mirror</button>
        <a class="acd-btn ai sm" href="https://www.youtube.com/watch?v=${encodeURIComponent(video.ytId)}" target="_blank" rel="noopener" style="text-decoration:none;">▶ Watch on YouTube ↗</a>
        <button type="button" class="acd-btn sm" id="acdErrDismiss">Dismiss</button>
      </div>
    `;
    stageEl.appendChild(overlay);

    overlay.querySelector('#acdErrCopyCmd')?.addEventListener('click', () => {
      getCore()?.copyText('python -m http.server 8080');
      currentCallbacks?.toast?.('📋 Copied "python -m http.server 8080" — run inside F:\\opscommand-itil!');
    });
    overlay.querySelector('#acdErrMirror')?.addEventListener('click', () => {
      const prefs = getCore()?.getState?.()?.prefs || {};
      const nextMirror = prefs.mirror === 'nocookie' ? 'standard' : 'nocookie';
      getCore()?.setPref('mirror', nextMirror);
      overlay.remove();
      mountIframeOrPlayer(stageEl, video, Math.floor(lastTrackedSec));
      syncDeckButtons();
    });
    overlay.querySelector('#acdErrDismiss')?.addEventListener('click', () => overlay.remove());
  }

  /* ------------------------------------------------------------------------
     5. MOUNT YOUTUBE IFRAME / YT.PLAYER & POLLING ENGINE
     ------------------------------------------------------------------------ */
  function destroyPlayerInstance() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    ytReady = false;
    if (ytPlayer) {
      try { ytPlayer.destroy(); } catch {}
      ytPlayer = null;
    }
  }

  function buildEmbedUrl(ytId, startSec = 0) {
    const prefs = getCore()?.getState?.()?.prefs || {};
    const host = prefs.mirror === 'standard' ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com';
    const params = new URLSearchParams({
      rel: '0',
      modestbranding: '1',
      playsinline: '1',
      enablejsapi: '1',
      cc_load_policy: prefs.ccOn === false ? '0' : '1',
      cc_lang_pref: 'en',
      hl: 'en'
    });
    if (startSec > 0) params.set('start', String(Math.floor(startSec)));
    if (window.location.origin && window.location.origin !== 'null') {
      params.set('origin', window.location.origin);
    }
    return `${host}/embed/${encodeURIComponent(ytId)}?${params.toString()}`;
  }

  function applyPrefsToActivePlayer() {
    if (!ytPlayer || !ytReady) return;
    const prefs = getCore()?.getState?.()?.prefs || {};
    try {
      if (typeof ytPlayer.setPlaybackRate === 'function') {
        ytPlayer.setPlaybackRate(Number(prefs.speed || 1));
      }
      if (typeof ytPlayer.setVolume === 'function') {
        ytPlayer.setVolume(Number(prefs.volume ?? 85));
      }
      if (prefs.muted) ytPlayer.mute?.();
      else ytPlayer.unMute?.();
      if (prefs.quality && prefs.quality !== 'auto' && typeof ytPlayer.setPlaybackQuality === 'function') {
        ytPlayer.setPlaybackQuality(prefs.quality);
      }
    } catch {}
  }

  function startTimePoller() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (!ytPlayer || !ytReady || !currentVideo) return;
      try {
        const cur = Number(ytPlayer.getCurrentTime?.() || 0);
        const dur = Number(ytPlayer.getDuration?.() || currentVideo.durationSec || 0);
        const pState = ytPlayer.getPlayerState?.();

        if (!Number.isNaN(cur)) {
          lastTrackedSec = cur;
          const timeLbl = activeHostEl?.querySelector('#acdDeckTime');
          if (timeLbl) {
            timeLbl.textContent = `${fmtTime(cur)} / ${dur > 0 ? fmtTime(dur) : (currentVideo.durationSec ? fmtTime(currentVideo.durationSec) : 'LIVE')}`;
          }
          currentCallbacks?.onTimeUpdate?.(cur, dur);

          // Persist resume timestamp every 4 seconds of movement while playing
          if (pState === 1 && Math.abs(cur - lastSavedSec) >= 4) {
            lastSavedSec = cur;
            getCore()?.saveResumeTime(currentVideo.id, cur);
          }

          // Auto-mark watched when reaching 90% completion
          if (dur > 20 && cur / dur >= 0.9 && !autoMarkedWatched && !getCore()?.isWatched(currentVideo.id)) {
            autoMarkedWatched = true;
            getCore()?.toggleWatched(currentVideo.id, true);
            syncMetaButtons();
            currentCallbacks?.onToggleWatched?.(currentVideo, true, { silent: true });
          }
        }
      } catch {}
    }, 1000);
  }

  async function mountIframeOrPlayer(stageEl, video, startSec = 0) {
    if (!stageEl || !video) return;
    destroyPlayerInstance();

    const seq = ++playerInstanceSeq;
    const prefs = getCore()?.getState?.()?.prefs || {};
    const hostDomain = prefs.mirror === 'standard' ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com';
    const slotId = `acd-yt-slot-${seq}`;
    stageEl.innerHTML = `<div id="${slotId}" class="acd-yt-host"></div>`;

    const apiReady = await loadYouTubeApi();
    if (seq !== playerInstanceSeq) return; // Superseded by another video click

    if (apiReady && window.YT && typeof window.YT.Player === 'function') {
      try {
        ytPlayer = new window.YT.Player(slotId, {
          host: hostDomain,
          videoId: video.ytId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            cc_load_policy: prefs.ccOn === false ? 0 : 1,
            cc_lang_pref: 'en',
            hl: 'en',
            start: startSec > 0 ? Math.floor(startSec) : undefined,
            origin: window.location.origin && window.location.origin !== 'null' ? window.location.origin : undefined
          },
          events: {
            onReady: () => {
              if (seq !== playerInstanceSeq) return;
              ytReady = true;
              applyPrefsToActivePlayer();
              if (pendingSeekSec !== null) {
                const target = pendingSeekSec;
                pendingSeekSec = null;
                try { ytPlayer.seekTo(target, true); ytPlayer.playVideo(); } catch {}
              }
              startTimePoller();
            },
            onStateChange: (ev) => {
              if (!currentVideo) return;
              // Playing -> hide resume toast
              if (ev.data === 1) {
                hideResumeToast();
                applyPrefsToActivePlayer();
              }
              // Paused -> immediately store resume time
              if (ev.data === 2) {
                try {
                  const t = Number(ytPlayer.getCurrentTime?.() || 0);
                  if (t >= 3) getCore()?.saveResumeTime(currentVideo.id, t);
                } catch {}
              }
              // Ended -> mark watched + Auto-Next if enabled
              if (ev.data === 0) {
                if (!getCore()?.isWatched(currentVideo.id)) {
                  getCore()?.toggleWatched(currentVideo.id, true);
                  syncMetaButtons();
                  currentCallbacks?.onToggleWatched?.(currentVideo, true, { silent: true });
                }
                const autoNext = getCore()?.getState?.()?.prefs?.autoNext !== false;
                if (autoNext && typeof currentCallbacks?.onNext === 'function') {
                  currentCallbacks.toast?.('⏭️ Auto-Next: advancing to next video…');
                  setTimeout(() => currentCallbacks.onNext(), 900);
                }
              }
            },
            onError: (ev) => {
              renderStageErrorOverlay(stageEl, video, ev?.data);
            }
          }
        });
        return;
      } catch {}
    }

    // Fallback: direct responsive iframe when YT API is unavailable
    stageEl.innerHTML = `
      <iframe
        src="${esc(buildEmbedUrl(video.ytId, startSec))}"
        title="${esc(video.title)}"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
        referrerpolicy="strict-origin-when-cross-origin"
      ></iframe>
    `;
  }

  /* ------------------------------------------------------------------------
     6. PUBLIC PLAYBACK CONTROLS (CALLED BY DECK, CHAPTERS & NOTES)
     ------------------------------------------------------------------------ */
  function getCurrentTime() {
    if (ytPlayer && ytReady) {
      try {
        const t = Number(ytPlayer.getCurrentTime?.() || 0);
        if (!Number.isNaN(t)) return t;
      } catch {}
    }
    return lastTrackedSec || 0;
  }

  function getDuration() {
    if (ytPlayer && ytReady) {
      try {
        const d = Number(ytPlayer.getDuration?.() || 0);
        if (d > 0) return d;
      } catch {}
    }
    return Number(currentVideo?.durationSec || 0);
  }

  function seekTo(sec, autoPlay = true) {
    const target = Math.max(0, Math.floor(Number(sec || 0)));
    lastTrackedSec = target;
    if (ytPlayer && ytReady && typeof ytPlayer.seekTo === 'function') {
      try {
        ytPlayer.seekTo(target, true);
        if (autoPlay) ytPlayer.playVideo?.();
        hideResumeToast();
        return true;
      } catch {}
    }
    pendingSeekSec = target;
    const stageEl = activeHostEl?.querySelector('#acdPlayerStage');
    if (stageEl && currentVideo) {
      mountIframeOrPlayer(stageEl, currentVideo, target);
    }
    return true;
  }

  function seekRelative(deltaSec) {
    const next = Math.max(0, getCurrentTime() + Number(deltaSec || 0));
    seekTo(next, true);
  }

  function togglePlay() {
    if (!ytPlayer || !ytReady) return;
    try {
      const st = ytPlayer.getPlayerState?.();
      if (st === 1) ytPlayer.pauseVideo?.();
      else ytPlayer.playVideo?.();
    } catch {}
  }

  function syncDeckButtons() {
    if (!activeHostEl) return;
    const prefs = getCore()?.getState?.()?.prefs || {};
    const ccBtn = activeHostEl.querySelector('#acdDeckCcBtn');
    if (ccBtn) {
      ccBtn.classList.toggle('on', prefs.ccOn !== false);
      ccBtn.textContent = prefs.ccOn !== false ? 'CC: EN ON' : 'CC: OFF';
    }
    const autoBtn = activeHostEl.querySelector('#acdDeckAutoBtn');
    if (autoBtn) {
      autoBtn.classList.toggle('on', prefs.autoNext !== false);
      autoBtn.textContent = prefs.autoNext !== false ? '⏭ Auto-Next: ON' : '⏭ Auto-Next: OFF';
    }
    const mirBtn = activeHostEl.querySelector('#acdDeckMirrorBtn');
    if (mirBtn) {
      mirBtn.textContent = `🔄 Mirror: ${prefs.mirror === 'standard' ? 'youtube' : 'nocookie'}`;
    }
    const muteBtn = activeHostEl.querySelector('#acdDeckMuteBtn');
    if (muteBtn) {
      muteBtn.textContent = prefs.muted ? '🔇' : '🔊';
    }
  }

  function syncMetaButtons() {
    if (!activeHostEl || !currentVideo) return;
    const core = getCore();
    const watched = core?.isWatched(currentVideo.id);
    const kept = core?.isKept(currentVideo.id);
    const saved = core?.isBookmarked(currentVideo.id);

    const wBtn = activeHostEl.querySelector('#acdMetaWatchBtn');
    if (wBtn) {
      wBtn.classList.toggle('active', watched);
      wBtn.textContent = watched ? '✓ Watched' : '○ Mark Watched';
    }
    const kBtn = activeHostEl.querySelector('#acdMetaKeepBtn');
    if (kBtn) {
      kBtn.classList.toggle('kept', kept);
      kBtn.textContent = kept ? '★ Kept' : '☆ Keep';
    }
    const bBtn = activeHostEl.querySelector('#acdMetaSaveBtn');
    if (bBtn) {
      bBtn.classList.toggle('active', saved);
      bBtn.textContent = saved ? '🔖 Saved' : '🔖 Save';
    }
  }

  /* ------------------------------------------------------------------------
     7. KEYBOARD SHORTCUTS (SPACE/K, J, L, M, T)
     ------------------------------------------------------------------------ */
  function handleKeydown(e) {
    if (!activeHostEl || !document.body.contains(activeHostEl)) return;
    const tag = (e.target?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('.modal-backdrop:not([hidden]), .uxp-help-backdrop.open, #copDrawer.open, .acd-drawer-backdrop, #authGate:not([hidden])')) return;

    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'k') {
      if (e.key === ' ' && (tag === 'button' || tag === 'a' || tag === 'summary' || e.target?.closest?.('button, [role="button"], a[href], summary'))) return;
      e.preventDefault();
      togglePlay();
    } else if (key === 'j') {
      e.preventDefault();
      seekRelative(-10);
    } else if (key === 'l') {
      e.preventDefault();
      seekRelative(10);
    } else if (key === 'm') {
      const prefs = getCore()?.getState?.()?.prefs || {};
      const nextMute = !prefs.muted;
      getCore()?.setPref('muted', nextMute);
      applyPrefsToActivePlayer();
      syncDeckButtons();
    } else if (key === 't') {
      currentCallbacks?.onToggleTheater?.();
    }
  }

  function ensureKeyListener() {
    if (keyListenerAttached) return;
    keyListenerAttached = true;
    document.addEventListener('keydown', handleKeydown);
  }

  /* ------------------------------------------------------------------------
     8. RENDER COMPLETE PLAYER CARD (STAGE + DECK + METADATA & DEEP-LINKS)
     ------------------------------------------------------------------------ */
  function render(container, video, callbacks = {}) {
    if (!container) return;
    const core = getCore();
    const prefs = core?.getState?.()?.prefs || {};
    const syl = window.OpsAcadSyllabus;

    activeHostEl = container;
    currentVideo = video;
    currentCallbacks = callbacks;
    lastTrackedSec = 0;
    lastSavedSec = 0;
    autoMarkedWatched = false;
    pendingSeekSec = null;
    hideResumeToast();

    if (!video) {
      destroyPlayerInstance();
      container.innerHTML = `
        <section class="acd-player-card" style="padding:36px;text-align:center;">
          <div style="font-size:32px;margin-bottom:8px;">🎬</div>
          <strong>No video selected</strong>
          <p style="margin:6px 0 0;font-size:13px;color:var(--text-secondary);">Choose any video from the playlist or reset your Month/Week filters.</p>
        </section>
      `;
      return;
    }

    const watched = Boolean(core?.isWatched(video.id));
    const kept = Boolean(core?.isKept(video.id));
    const saved = Boolean(core?.isBookmarked(video.id));
    const savedSec = Number(core?.getResumeTime(video.id) || 0);
    const isFile = Boolean(core?.isFileOrigin?.());
    const monthMeta = syl?.getMonth?.(video.month);
    const weekMeta = syl?.getWeek?.(video.week);
    const durLabel = video.durationSec > 0 ? fmtTime(video.durationSec) : 'LIVE';

    container.innerHTML = `
      <section class="acd-player-card">
        ${isFile ? `
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;background:rgba(245,158,11,0.14);border-bottom:1px solid rgba(245,158,11,0.35);font-size:11.5px;">
            <span>⚠️ <strong>Opened via <code>file://</code>:</strong> YouTube embeds require localhost/HTTP (Error 153). Run <code>python -m http.server 8080</code> in <code>F:\\opscommand-itil</code> for full in-page playback.</span>
            <button type="button" class="acd-btn sm" id="acdCopyLocalSrvBtn">📋 Copy Command</button>
          </div>
        ` : ''}

        <!-- 16:9 CINEMA YOUTUBE STAGE -->
        <div class="acd-stage" id="acdPlayerStage"></div>

        <!-- PRO DARK CUSTOM CONTROL DECK -->
        <div class="acd-deck">
          <div class="acd-deck-grp">
            <button type="button" class="acd-deck-btn ${prefs.ccOn !== false ? 'on' : ''}" id="acdDeckCcBtn" title="Toggle English Captions">
              ${prefs.ccOn !== false ? 'CC: EN ON' : 'CC: OFF'}
            </button>
            <button type="button" class="acd-deck-btn" id="acdDeckBackBtn" title="Back 10s (J)">↺ -10s</button>
            <button type="button" class="acd-deck-btn" id="acdDeckFwdBtn" title="Forward 10s (L)">+10s ↻</button>
            <select id="acdDeckSpeedSel" class="acd-deck-select" title="Playback Speed">
              ${[0.75, 1, 1.25, 1.5, 1.75, 2].map((sp) => `<option value="${sp}" ${Number(prefs.speed || 1) === sp ? 'selected' : ''}>${sp}x Speed</option>`).join('')}
            </select>
            <button type="button" class="acd-deck-btn ${prefs.autoNext !== false ? 'on' : ''}" id="acdDeckAutoBtn">
              ${prefs.autoNext !== false ? '⏭ Auto-Next: ON' : '⏭ Auto-Next: OFF'}
            </button>
          </div>

          <div class="acd-deck-grp">
            <span id="acdDeckTime" style="color:#94a3b8;padding:0 4px;">0:00 / ${esc(durLabel)}</span>
            <button type="button" class="acd-deck-btn" id="acdDeckMuteBtn" title="Mute / Unmute (M)">${prefs.muted ? '🔇' : '🔊'}</button>
            <input type="range" id="acdDeckVolRange" min="0" max="100" step="5" value="${Number(prefs.volume ?? 85)}" style="width:68px;accent-color:#38bdf8;" title="Volume" />
            <select id="acdDeckQualSel" class="acd-deck-select" title="Preferred Video Quality">
              <option value="auto" ${prefs.quality === 'auto' ? 'selected' : ''}>⚙ AUTO</option>
              <option value="hd1080" ${prefs.quality === 'hd1080' ? 'selected' : ''}>★ 1080p</option>
              <option value="hd720" ${prefs.quality === 'hd720' ? 'selected' : ''}>720p HD</option>
              <option value="large" ${prefs.quality === 'large' ? 'selected' : ''}>480p</option>
            </select>
            <button type="button" class="acd-deck-btn" id="acdDeckMirrorBtn" title="Switch YouTube Embed Mirror">
              🔄 Mirror: ${prefs.mirror === 'standard' ? 'youtube' : 'nocookie'}
            </button>
            <a class="acd-deck-btn" href="https://www.youtube.com/watch?v=${encodeURIComponent(video.ytId)}" target="_blank" rel="noopener" style="text-decoration:none;">
              Watch on YouTube ↗
            </a>
          </div>
        </div>

        <!-- VIDEO METADATA, ACTIONS & MONTH/WEEK DEEP-LINKS -->
        <div class="acd-meta-bar">
          <div class="acd-meta-top">
            <div style="flex:1;min-width:240px;">
              <h3 class="acd-meta-title">${esc(video.title)}</h3>
              <div class="acd-meta-sub">
                <span>📺 <strong>${esc(video.channel)}</strong></span>
                <span>• ⏱️ ${esc(durLabel)}</span>
                <span class="acd-badge acd-b-info">M${video.month} • W${video.week}</span>
                <span class="acd-badge acd-b-muted">${esc(video.level || 'Intermediate')}</span>
                <span class="acd-badge acd-b-warn">★ ${video.aiScore}/100</span>
                <span class="acd-badge acd-b-ok">✓ 100% Free Source</span>
                ${video.isLive ? '<span class="acd-badge acd-b-crit">LIVE FEED</span>' : ''}
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
              <button type="button" class="acd-btn sm ${watched ? 'active' : ''}" id="acdMetaWatchBtn">
                ${watched ? '✓ Watched' : '○ Mark Watched'}
              </button>
              <button type="button" class="acd-btn sm ${kept ? 'kept' : ''}" id="acdMetaKeepBtn" title="Lock permanently in OpsVault">
                ${kept ? '★ Kept' : '☆ Keep'}
              </button>
              <button type="button" class="acd-btn sm ${saved ? 'active' : ''}" id="acdMetaSaveBtn">
                ${saved ? '🔖 Saved' : '🔖 Save'}
              </button>
              <button type="button" class="acd-btn sm" id="acdMetaPrevBtn">◀ Prev</button>
              <button type="button" class="acd-btn sm" id="acdMetaNextBtn">Next ▶</button>
            </div>
          </div>

          <div class="acd-meta-links">
            <button type="button" class="acd-btn sm" id="acdOpenMonthBtn">
              📅 Open Month ${video.month}${monthMeta ? `: ${esc(monthMeta.title.slice(0, 26))}…` : ''}
            </button>
            <button type="button" class="acd-btn sm" id="acdOpenWeekBtn">
              📖 Open Week ${video.week} Lesson${weekMeta ? ` (${esc(weekMeta.shortTitle)})` : ''}
            </button>
            ${(video.linkedModules || []).slice(0, 2).map((modId) => `
              <button type="button" class="acd-btn sm" data-player-jump="${esc(modId)}">
                🚀 ${esc(MODULE_LABELS[modId] || modId)}
              </button>
            `).join('')}
          </div>
        </div>
      </section>
    `;

    // Wire deck & metadata events
    const q = (id) => container.querySelector(`#${id}`);
    const stageEl = q('acdPlayerStage');

    q('acdCopyLocalSrvBtn')?.addEventListener('click', () => {
      core?.copyText('python -m http.server 8080');
      callbacks.toast?.('📋 Copied "python -m http.server 8080" to clipboard!');
    });

    q('acdDeckCcBtn')?.addEventListener('click', () => {
      const cur = core?.getState?.()?.prefs?.ccOn !== false;
      core?.setPref('ccOn', !cur);
      syncDeckButtons();
      mountIframeOrPlayer(stageEl, video, Math.floor(getCurrentTime()));
      callbacks.toast?.(!cur ? 'CC: English Captions enabled.' : 'CC: Captions disabled.');
    });

    q('acdDeckBackBtn')?.addEventListener('click', () => seekRelative(-10));
    q('acdDeckFwdBtn')?.addEventListener('click', () => seekRelative(10));

    q('acdDeckSpeedSel')?.addEventListener('change', (e) => {
      const sp = Number(e.target.value || 1);
      core?.setPref('speed', sp);
      applyPrefsToActivePlayer();
      callbacks.toast?.(`Playback speed set to ${sp}x.`);
    });

    q('acdDeckAutoBtn')?.addEventListener('click', () => {
      const cur = core?.getState?.()?.prefs?.autoNext !== false;
      core?.setPref('autoNext', !cur);
      syncDeckButtons();
    });

    q('acdDeckMuteBtn')?.addEventListener('click', () => {
      const cur = Boolean(core?.getState?.()?.prefs?.muted);
      core?.setPref('muted', !cur);
      applyPrefsToActivePlayer();
      syncDeckButtons();
    });

    q('acdDeckVolRange')?.addEventListener('input', (e) => {
      const vol = Number(e.target.value || 85);
      core?.setPref('volume', vol);
      if (vol > 0 && core?.getState?.()?.prefs?.muted) core?.setPref('muted', false);
      applyPrefsToActivePlayer();
      syncDeckButtons();
    });

    q('acdDeckQualSel')?.addEventListener('change', (e) => {
      const qual = e.target.value || 'auto';
      core?.setPref('quality', qual);
      applyPrefsToActivePlayer();
      callbacks.toast?.(`Preferred quality set to ${qual === 'hd1080' ? '1080p' : qual === 'hd720' ? '720p' : qual.toUpperCase()}.`);
    });

    q('acdDeckMirrorBtn')?.addEventListener('click', () => {
      const cur = core?.getState?.()?.prefs?.mirror || 'nocookie';
      const next = cur === 'nocookie' ? 'standard' : 'nocookie';
      core?.setPref('mirror', next);
      syncDeckButtons();
      mountIframeOrPlayer(stageEl, video, Math.floor(getCurrentTime()));
      callbacks.toast?.(`Switched embed mirror to ${next === 'standard' ? 'youtube.com' : 'youtube-nocookie.com'}.`);
    });

    // Metadata Buttons
    q('acdMetaWatchBtn')?.addEventListener('click', () => {
      const next = core?.toggleWatched(video.id);
      syncMetaButtons();
      callbacks.onToggleWatched?.(video, next);
    });

    q('acdMetaKeepBtn')?.addEventListener('click', () => {
      const next = core?.toggleKeep(video);
      syncMetaButtons();
      callbacks.onToggleKeep?.(video, next);
    });

    q('acdMetaSaveBtn')?.addEventListener('click', () => {
      const next = core?.toggleBookmark(video.id);
      syncMetaButtons();
      callbacks.onToggleBookmark?.(video, next);
    });

    q('acdMetaPrevBtn')?.addEventListener('click', () => callbacks.onPrev?.());
    q('acdMetaNextBtn')?.addEventListener('click', () => callbacks.onNext?.());
    q('acdOpenMonthBtn')?.addEventListener('click', () => callbacks.onOpenMonth?.(video.month));
    q('acdOpenWeekBtn')?.addEventListener('click', () => callbacks.onOpenWeek?.(video.week));

    container.querySelectorAll('[data-player-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.playerJump;
        if (callbacks.onJumpModule) callbacks.onJumpModule(modId);
        else window.OpsModules?.open?.(modId);
      });
    });

    ensureKeyListener();
    mountIframeOrPlayer(stageEl, video, 0);

    // Show floating "Saved at MM:SS ▶ Resume" toast if user has previous progress
    if (savedSec >= 5) {
      showResumeToast(video, savedSec);
    }
  }

  function destroy() {
    playerInstanceSeq++;
    destroyPlayerInstance();
    hideResumeToast();
    if (keyListenerAttached) {
      document.removeEventListener('keydown', handleKeydown);
      keyListenerAttached = false;
    }
    activeHostEl = null;
    currentVideo = null;
    currentCallbacks = {};
  }

  /* ------------------------------------------------------------------------
     9. EXPOSE GLOBAL API: window.OpsAcadPlayer
     ------------------------------------------------------------------------ */
  window.OpsAcadPlayer = {
    render,
    destroy,
    seekTo,
    seekRelative,
    togglePlay,
    getCurrentTime,
    getDuration,
    syncMetaButtons,
    hideResumeToast,
    getActiveVideo: () => currentVideo,
    MODULE_LABELS
  };
})();