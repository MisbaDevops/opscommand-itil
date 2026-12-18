/* ==========================================================================
   PART 45.10 (v3.2): OpsCommand 360 — Interactive 6-Tab Transcript & AI Notes Lab
   Supadata Full-Transcript Edition:
     - Auto-imports saved Supadata key & settings from aipm_transcript_fetch_cfg_v1
     - Official Supadata GET /v1/transcript?url=...&lang=en&mode=native&text=false
       with HTTP 202 async jobId polling & smart short-segment merging
     - Reads video.ytId first (supports all 108 academy videos + custom YouTube URLs)
     - 3-Tier Cascade: Supadata -> Local Helper (127.0.0.1:8765) -> Gemini 20m Chunks
     - Copy-proof URL assembly + Self-contained Interactive Markdown Renderer
   File: js/academy/acad-notes-transcript.js
   Exposes: window.OpsAcadNotes (100% compatible with kb-video-academy.js)
   ========================================================================== */
(function () {
  'use strict';

  const HTTPS = 'https' + '://';
  const HTTP = 'http' + '://';
  const SUPADATA_BASE = HTTPS + 'api.supadata.ai/v1/transcript';
  const DEFAULT_HELPER_URL = HTTP + '127.0.0.1:8765';
  const LS_TR_CFG = 'ops360_transcript_src_cfg_v1';
  const LS_AIPM_CFG = 'aipm_transcript_fetch_cfg_v1';
  const LS_AI_CACHE = 'ops360_transcript_ai_analysis_v3';

  const getCore = () => window.OpsAcadCore;
  const getSync = () => window.OpsAcadSync;
  const getPlayer = () => window.OpsAcadPlayer;

  const ui = {
    activeVideoId: '',
    subTab: 'transcript',
    search: '',
    showPasteBox: false,
    showSourceBox: false,
    pasteDraft: '',
    fetching: false,
    fetchCtrl: null,
    fetchStatus: '',
    fetchProgressPct: 0,
    attachVideoForAnalysis: false,
    aiBusy: false,
    aiCtrl: null,
    aiLastMode: 'masterclass',
    aiOutput: '',
    aiEngine: '',
    aiError: false,
    chatByVideo: {},
    chatDraft: '',
    chatBusy: false,
    chatCtrl: null,
    lastChatQuestion: ''
  };

  /* ------------------------------------------------------------------------
     1. URL SANITIZER, CONFIG (WITH AIPM AUTO-IMPORT) & TOKEN BUDGETING
     ------------------------------------------------------------------------ */
  function cleanUrl(u) {
    return String(u || '').trim().replace(/^\[([^\]]+)\]\([^)]+\)$/, '$1').trim();
  }

  function buildHelperFetchUrl(base, ytId) {
    const clean = cleanUrl(base || DEFAULT_HELPER_URL).replace(/\/+$/, '');
    if (!clean) return '';
    if (clean.includes('?')) return `${clean}${encodeURIComponent(ytId)}`;
    if (/\/transcript$/i.test(clean)) return `${clean}?v=${encodeURIComponent(ytId)}`;
    return `${clean}/transcript?v=${encodeURIComponent(ytId)}`;
  }

  function loadSourceCfg() {
    let ops = {};
    let aipm = {};
    try { ops = JSON.parse(localStorage.getItem(LS_TR_CFG) || '{}') || {}; } catch {}
    try { aipm = JSON.parse(localStorage.getItem(LS_AIPM_CFG) || '{}') || {}; } catch {}

    const importedKey = String(aipm?.keys?.supadata || '').trim();
    const supadataKey = String(ops.supadataKey || importedKey || '').trim();
    const supadataMode = (ops.supadataMode || aipm.supadataMode || 'native') === 'auto' ? 'auto' : 'native';
    const lang = String(ops.lang || aipm.lang || 'en').trim() || 'en';
    const mergeShortSegments = ops.mergeShortSegments !== undefined
      ? Boolean(ops.mergeShortSegments)
      : (aipm.mergeShortSegments !== undefined ? Boolean(aipm.mergeShortSegments) : true);
    const localHelperUrl = cleanUrl(ops.localHelperUrl || aipm.localHelperUrl || DEFAULT_HELPER_URL) || DEFAULT_HELPER_URL;

    return {
      supadataKey,
      supadataMode,
      lang,
      mergeShortSegments,
      localHelperUrl,
      importedFromAipm: Boolean(!ops.supadataKey && importedKey)
    };
  }

  function saveSourceCfg(patch) {
    const cur = loadSourceCfg();
    const next = {
      supadataKey: String(patch.supadataKey ?? cur.supadataKey).trim(),
      supadataMode: (patch.supadataMode ?? cur.supadataMode) === 'auto' ? 'auto' : 'native',
      lang: String(patch.lang ?? cur.lang ?? 'en').trim() || 'en',
      mergeShortSegments: patch.mergeShortSegments !== undefined ? Boolean(patch.mergeShortSegments) : cur.mergeShortSegments,
      localHelperUrl: cleanUrl(patch.localHelperUrl ?? cur.localHelperUrl) || DEFAULT_HELPER_URL
    };
    try { localStorage.setItem(LS_TR_CFG, JSON.stringify(next)); } catch {}
    return next;
  }

  function getSafeMaxTokens(forGeminiOnly = false) {
    const cfg = window.OpsAI?.getConfig?.() || {};
    const pid = cfg.activeProvider || 'gemini';
    const failoverOn = cfg.autoFailover !== false;
    if (!forGeminiOnly && (pid !== 'gemini' || failoverOn)) return 8192;
    return 32768;
  }

  function loadAnalysisCache() {
    try { return JSON.parse(localStorage.getItem(LS_AI_CACHE) || '{}'); } catch { return {}; }
  }

  function saveAnalysisCache(videoId, data) {
    if (!videoId) return;
    const bag = loadAnalysisCache();
    const keys = Object.keys(bag);
    if (keys.length > 25 && !bag[videoId]) delete bag[keys[0]];
    bag[videoId] = { ...data, at: new Date().toISOString() };
    try { localStorage.setItem(LS_AI_CACHE, JSON.stringify(bag)); } catch {}
  }

  function syncVideoSwitch(video) {
    if (!video || ui.activeVideoId === video.id) return;
    try { ui.fetchCtrl?.abort('VIDEO_SWITCHED'); } catch {}
    try { ui.aiCtrl?.abort('VIDEO_SWITCHED'); } catch {}
    try { ui.chatCtrl?.abort('VIDEO_SWITCHED'); } catch {}
    ui.activeVideoId = video.id;
    ui.fetching = false;
    ui.fetchCtrl = null;
    ui.fetchProgressPct = 0;
    ui.fetchStatus = '';
    ui.aiBusy = false;
    ui.aiCtrl = null;
    ui.aiError = false;
    ui.chatBusy = false;
    ui.chatCtrl = null;
    const cached = loadAnalysisCache()[video.id];
    ui.aiOutput = cached?.output || '';
    ui.aiEngine = cached?.engine || '';
    ui.aiLastMode = cached?.mode || 'masterclass';
  }

  /* ------------------------------------------------------------------------
     2. UTILITIES, YOUTUBE ID RESOLVER (video.ytId) & ERROR SANITIZER
     ------------------------------------------------------------------------ */
  function esc(s) {
    return getCore()?.escapeHtml?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
      : `${m}:${String(r).padStart(2, '0')}`;
  }

  function parseTimestampToSec(ts) {
    const clean = String(ts || '').trim().replace(',', '.').split('.')[0];
    const parts = clean.split(':').map((n) => parseInt(n, 10));
    if (parts.some((n) => Number.isNaN(n))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function getVideoDurationSec(video) {
    const liveDur = Number(getPlayer()?.getDuration?.() || 0);
    if (liveDur > 60) return Math.round(liveDur);
    if (typeof video?.durationSec === 'number' && video.durationSec > 0) return video.durationSec;
    if (typeof video?.duration === 'string' && /\d+:\d+/.test(video.duration)) {
      const parsed = parseTimestampToSec(video.duration);
      if (parsed > 0) return parsed;
    }
    return 3600;
  }

  function getYouTubeId(video) {
    if (!video) return '';
    for (const cand of [video.ytId, video.youtubeId, video.videoId]) {
      const s = String(cand || '').trim();
      if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    }
    for (const raw of [video.url, video.embedUrl, video.thumbUrl, video.id]) {
      const s = cleanUrl(raw);
      if (!s) continue;
      const fromCore = getCore()?.extractYouTubeId?.(s);
      if (fromCore && /^[A-Za-z0-9_-]{11}$/.test(fromCore)) return fromCore;
      const m = s.match(/(?:v=|youtu\.be\/|embed\/|\/vi\/)([A-Za-z0-9_-]{11})/);
      if (m) return m[1];
    }
    return '';
  }

  function getYouTubeWatchUrl(video) {
    const ytId = getYouTubeId(video);
    if (ytId) return HTTPS + 'www.youtube.com/watch?v=' + ytId;
    const rawUrl = cleanUrl(video?.url || '');
    if (rawUrl && /youtube\.com|youtu\.be/i.test(rawUrl)) return rawUrl;
    return '';
  }

  function formatCleanError(rawText) {
    const str = String(rawText || 'AI request failed.');
    if (/HTTP 501|<!DOCTYPE HTML/i.test(str)) {
      return `⚠️ **HTTP 501 Local Server/Proxy Interception Detected**\n\nVerify \`window.OpsAI.providers.gemini.endpoint\` starts with \`${HTTPS}generativelanguage.googleapis.com\` (no Markdown brackets) and disable any local CORS proxy intercepting POST calls.`;
    }
    return str;
  }

  /* ------------------------------------------------------------------------
     3. SELF-CONTAINED INTERACTIVE RICH RENDERER
     ------------------------------------------------------------------------ */
  function fallbackFormatInline(escaped) {
    return escaped
      .replace(/`([^`]+)`/g, '<code class="trl-icode">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/[\[(](\d{1,2}:\d{2}(?::\d{2})?)(?:\s*[-–—]\s*(\d{1,2}:\d{2}(?::\d{2})?))?[\])]/g, (_, t1, t2) => {
        const sec = parseTimestampToSec(t1);
        const lbl = t2 ? `${t1}–${t2}` : t1;
        return `<button type="button" class="trl-ts-pill" data-trl-seek="${sec}" title="Jump to ${t1}">▶ ${lbl}</button>`;
      });
  }

  function fallbackRenderMarkdown(container, markdownText, opts = {}) {
    const raw = String(markdownText || '').replace(/\r\n/g, '\n').trim();
    if (!raw) { container.innerHTML = ''; return; }

    const lines = raw.split('\n');
    const sections = [];
    let cur = { title: '', lines: [] };
    lines.forEach((ln) => {
      const m = ln.trim().match(/^#{1,4}\s+(.*)$/);
      if (m) {
        if (cur.title || cur.lines.some((x) => x.trim())) sections.push(cur);
        cur = { title: m[1].replace(/^\*\*|\*\*$/g, '').trim(), lines: [] };
      } else cur.lines.push(ln);
    });
    if (cur.title || cur.lines.some((x) => x.trim())) sections.push(cur);

    const renderLines = (arr) => {
      const out = [];
      let i = 0;
      while (i < arr.length) {
        const t = arr[i].trim();
        if (!t) { i++; continue; }
        if (t.startsWith('```')) {
          const code = [];
          i++;
          while (i < arr.length && !arr[i].trim().startsWith('```')) { code.push(arr[i]); i++; }
          i++;
          out.push(`<pre class="trl-pre">${esc(code.join('\n'))}</pre>`);
          continue;
        }
        if (t.startsWith('|') && i + 1 < arr.length && /^\|?[\s:-]+\|/.test(arr[i + 1].trim())) {
          const splitRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => fallbackFormatInline(esc(c.trim())));
          const th = splitRow(t);
          i += 2;
          const rows = [];
          while (i < arr.length && arr[i].trim().startsWith('|')) { rows.push(splitRow(arr[i])); i++; }
          out.push(`<div class="trl-tbl-wrap"><table class="trl-tbl"><thead><tr>${th.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
          continue;
        }
        if (/^[-*]\s+\[[ xX]\]\s+/.test(t)) {
          while (i < arr.length && /^[-*]\s+\[[ xX]\]\s+/.test(arr[i].trim())) {
            const m = arr[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
            const done = m[1].toLowerCase() === 'x';
            out.push(`<label class="trl-chk ${done ? 'done' : ''}"><input type="checkbox" data-trl-chk="1" ${done ? 'checked' : ''}/><span>${fallbackFormatInline(esc(m[2]))}</span></label>`);
            i++;
          }
          continue;
        }
        if (/^[-*•]\s+/.test(t)) {
          const items = [];
          while (i < arr.length && /^[-*•]\s+/.test(arr[i].trim())) { items.push(arr[i].trim().replace(/^[-*•]\s+/, '')); i++; }
          out.push(`<ul class="trl-ul">${items.map((x) => `<li>${fallbackFormatInline(esc(x))}</li>`).join('')}</ul>`);
          continue;
        }
        if (/^\d+\.\s+/.test(t)) {
          const items = [];
          while (i < arr.length && /^\d+\.\s+/.test(arr[i].trim())) { items.push(arr[i].trim().replace(/^\d+\.\s+/, '')); i++; }
          out.push(`<ol class="trl-ol">${items.map((x) => `<li>${fallbackFormatInline(esc(x))}</li>`).join('')}</ol>`);
          continue;
        }
        out.push(`<p class="trl-p">${fallbackFormatInline(esc(t))}</p>`);
        i++;
      }
      return out.join('');
    };

    if (sections.filter((s) => s.title).length >= 2) {
      container.innerHTML = `<div class="trl-rich">${sections.map((sec, idx) => {
        const body = renderLines(sec.lines);
        if (!sec.title) return body ? `<div>${body}</div>` : '';
        return `
          <section class="trl-rcard">
            <div class="trl-rcard-head" data-trl-toggle="${idx}">
              <span>▾ ${fallbackFormatInline(esc(sec.title))}</span>
              ${opts.onStampNote ? `<button type="button" class="trl-btn" style="padding:2px 7px;font-size:10.5px;" data-trl-stamp="${idx}">📌 Save</button>` : ''}
            </div>
            <div class="trl-rcard-body">${body}</div>
            <template>${esc(`${sec.title}\n${sec.lines.join('\n').trim()}`)}</template>
          </section>
        `;
      }).join('')}</div>`;
    } else {
      container.innerHTML = `<div class="trl-rich">${renderLines(lines)}</div>`;
    }

    container.querySelectorAll('[data-trl-seek]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (typeof opts.onSeek === 'function') opts.onSeek(Number(b.dataset.trlSeek));
      else getPlayer()?.seekTo?.(Number(b.dataset.trlSeek));
    }));
    container.querySelectorAll('[data-trl-toggle]').forEach((h) => h.addEventListener('click', (e) => {
      if (!e.target.closest('button')) h.closest('.trl-rcard')?.classList.toggle('collapsed');
    }));
    container.querySelectorAll('[data-trl-stamp]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const tmpl = b.closest('.trl-rcard')?.querySelector('template');
      const txt = (tmpl?.content ? tmpl.content.textContent : tmpl?.textContent) || '';
      if (txt && typeof opts.onStampNote === 'function') { opts.onStampNote(txt); b.textContent = '✓ Saved'; }
    }));
    container.querySelectorAll('[data-trl-chk]').forEach((c) => c.addEventListener('change', () => c.closest('.trl-chk')?.classList.toggle('done', c.checked)));
  }

  function renderRichContent(targetEl, markdownText, video) {
    if (!targetEl) return;
    const opts = {
      onSeek: (s) => getPlayer()?.seekTo?.(s),
      onStampNote: (txt) => safeAddNote(video.id, Math.floor(getPlayer()?.getCurrentTime?.() || 0), txt)
    };
    if (window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(targetEl, markdownText, opts);
    else fallbackRenderMarkdown(targetEl, markdownText, opts);
  }

  /* ------------------------------------------------------------------------
     4. SCOPED STYLES (trl- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('trl-v32-styles')) return;
    ['trl-v31-styles', 'trl-v30-styles', 'trl-v21-styles', 'trl-v2-styles'].forEach((id) => document.getElementById(id)?.remove());
    const style = document.createElement('style');
    style.id = 'trl-v32-styles';
    style.textContent = `
      .trl-wrap { display: flex; flex-direction: column; gap: 12px; width: 100%; }
      .trl-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; padding: 11px 14px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .trl-subtabs { display: flex; flex-wrap: wrap; gap: 5px; }
      .trl-stab { padding: 6px 11px; border-radius: 9px; border: 1px solid var(--border-subtle); background: var(--bg-surface); color: var(--text-secondary); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; }
      .trl-stab:hover { border-color: var(--accent-primary); color: var(--text-primary); }
      .trl-stab.active { background: var(--accent-gradient); color: #fff; border-color: transparent; }

      .trl-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong); background: var(--bg-surface); color: var(--text-primary); font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap; text-decoration: none; }
      .trl-btn:hover:not(:disabled) { border-color: var(--accent-primary); }
      .trl-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; }
      .trl-btn.ok { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .trl-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.45); color: var(--status-crit); }
      .trl-btn:disabled { opacity: 0.52; cursor: not-allowed; }

      .trl-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 800; font-family: var(--font-mono); white-space: nowrap; }
      .trl-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .trl-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .trl-b-crit { background: rgba(244, 63, 94, 0.20); color: var(--status-crit); }
      .trl-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .trl-input, .trl-select, .trl-textarea { width: 100%; box-sizing: border-box; padding: 8px 11px; border-radius: 9px; border: 1px solid var(--border-strong); background: var(--bg-input); color: var(--text-primary); font-size: 12.5px; outline: none; font-family: var(--font-sans); }
      .trl-textarea { min-height: 115px; resize: vertical; line-height: 1.5; font-family: var(--font-mono); font-size: 11.5px; }

      .trl-dropzone { border: 1.5px dashed var(--border-strong); border-radius: 10px; padding: 10px 12px; background: var(--bg-surface); display: flex; flex-direction: column; gap: 8px; }
      .trl-dropzone.dragover { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.08); }

      .trl-cue-list { display: flex; flex-direction: column; gap: 6px; max-height: 460px; overflow-y: auto; padding-right: 3px; }
      .trl-cue-row { display: flex; align-items: flex-start; gap: 10px; padding: 9px 11px; border-radius: 10px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); cursor: pointer; font-size: 12.5px; line-height: 1.56; }
      .trl-cue-row:hover { border-color: var(--accent-primary); }
      .trl-cue-row.active-cue { background: rgba(14, 165, 233, 0.13); border-color: var(--accent-primary); }
      .trl-ts-chip { padding: 2px 7px; border-radius: 7px; background: var(--bg-surface); border: 1px solid var(--border-strong); font-family: var(--font-mono); font-size: 11px; font-weight: 800; color: var(--accent-primary); flex-shrink: 0; }

      .trl-box { padding: 14px 16px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); font-size: 12.5px; line-height: 1.62; }
      .trl-prog-track { height: 6px; border-radius: 999px; background: var(--bg-input); overflow: hidden; margin-top: 6px; }
      .trl-prog-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 240ms ease; }

      .trl-chat-feed { display: flex; flex-direction: column; gap: 10px; max-height: 430px; overflow-y: auto; }
      .trl-msg { padding: 10px 13px; border-radius: 11px; font-size: 12.5px; line-height: 1.58; }
      .trl-msg.user { background: rgba(14, 165, 233, 0.12); border: 1px solid rgba(14, 165, 233, 0.35); white-space: pre-wrap; }
      .trl-msg.assistant { background: var(--bg-surface); border: 1px solid var(--border-subtle); border-left: 3px solid var(--accent-primary); }
      .trl-msg.error { border-left-color: var(--status-crit); background: rgba(244, 63, 94, 0.08); }

      .trl-rich { display: flex; flex-direction: column; gap: 10px; }
      .trl-rcard { border-radius: 11px; background: var(--bg-surface); border: 1px solid var(--border-subtle); overflow: hidden; }
      .trl-rcard-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 12px; background: rgba(14, 165, 233, 0.08); font-weight: 800; font-size: 13px; cursor: pointer; }
      .trl-rcard.collapsed .trl-rcard-body { display: none; }
      .trl-rcard-body { padding: 11px 13px; display: flex; flex-direction: column; gap: 7px; }
      .trl-p { margin: 0; }
      .trl-ul, .trl-ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 5px; }
      .trl-ts-pill { display: inline-flex; align-items: center; gap: 3px; padding: 1px 7px; margin: 0 2px; border-radius: 999px; border: 1px solid rgba(14, 165, 233, 0.45); background: rgba(14, 165, 233, 0.13); color: var(--accent-primary); font-family: var(--font-mono); font-size: 11px; font-weight: 800; cursor: pointer; }
      .trl-ts-pill:hover { background: var(--accent-primary); color: #fff; }
      .trl-chk { display: flex; align-items: flex-start; gap: 8px; padding: 7px 10px; border-radius: 8px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); cursor: pointer; }
      .trl-chk.done { opacity: 0.65; text-decoration: line-through; }
      .trl-icode { padding: 1px 5px; border-radius: 5px; background: rgba(148, 163, 184, 0.16); font-family: var(--font-mono); font-size: 0.9em; color: var(--accent-primary); }
      .trl-pre { margin: 0; padding: 10px 12px; border-radius: 9px; background: #070d19; color: #e2e8f0; font-family: var(--font-mono); font-size: 11.5px; overflow-x: auto; }
      .trl-tbl-wrap { overflow-x: auto; border-radius: 9px; border: 1px solid var(--border-subtle); }
      .trl-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
      .trl-tbl th { background: var(--bg-elevated); text-align: left; padding: 7px 9px; border-bottom: 2px solid var(--border-strong); }
      .trl-tbl td { padding: 6px 9px; border-bottom: 1px solid var(--border-subtle); vertical-align: top; }

      .trl-src-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
      @media (max-width: 640px) { .trl-src-grid { grid-template-columns: 1fr; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     5. TRANSCRIPT PARSER, SEGMENT MERGER & VAULT HELPERS
     ------------------------------------------------------------------------ */
  function mergeShortCues(rawCues) {
    if (!Array.isArray(rawCues) || rawCues.length < 2) return rawCues || [];
    const merged = [];
    let cur = null;

    const pushCur = () => {
      if (cur && cur.text.trim()) merged.push({ sec: cur.sec, text: cur.text.replace(/\s+/g, ' ').trim() });
      cur = null;
    };

    for (const item of rawCues) {
      const sec = Math.max(0, Math.floor(Number(item.sec || 0)));
      const text = String(item.text || '').replace(/\s+/g, ' ').trim();
      if (!text) continue;

      if (!cur) {
        cur = { sec, lastSec: sec, text };
        continue;
      }

      const elapsed = sec - cur.sec;
      const gap = sec - cur.lastSec;
      const endsSentence = /[.!?]["']?$/.test(cur.text);

      if (elapsed >= 22 || gap >= 5 || (cur.text.length >= 160 && endsSentence) || cur.text.length + text.length > 260) {
        pushCur();
        cur = { sec, lastSec: sec, text };
      } else {
        cur.text += ' ' + text;
        cur.lastSec = sec;
      }
    }
    pushCur();
    return merged;
  }

  function parseTranscriptText(rawText, offsetSec = 0) {
    const text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!text) return [];
    const lines = text.split('\n');
    const cues = [];
    let curSec = null;
    let curBuf = [];

    const flush = () => {
      const joined = curBuf.join(' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (joined) cues.push({ sec: Math.max(0, curSec ?? (offsetSec + cues.length * 18)), text: joined });
      curBuf = [];
    };

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i].trim();
      if (!ln || /^WEBVTT/i.test(ln) || /^NOTE\b/i.test(ln) || /^\d+$/.test(ln)) continue;

      const rangeMatch = ln.match(/^(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d+)?)\s*-->/);
      if (rangeMatch) { flush(); curSec = parseTimestampToSec(rangeMatch[1]); continue; }

      const ytMatch = ln.match(/^(?:[-*•]\s*)?(?:\*\*)?[\[(]?(\d{1,2}:\d{2}(?::\d{2})?)[\])]?(?:\*\*)?(?:[\s\-–—:]+(.*))?$/);
      if (ytMatch) {
        flush();
        let parsedSec = parseTimestampToSec(ytMatch[1]);
        if (offsetSec > 0 && parsedSec < offsetSec - 30) parsedSec += offsetSec;
        curSec = parsedSec;
        if (ytMatch[2]) curBuf.push(ytMatch[2]);
        continue;
      }
      curBuf.push(ln);
    }
    flush();

    if (!cues.length) {
      text.split(/(?<=[.!?])\s+/).filter(Boolean).forEach((s, idx) => cues.push({ sec: offsetSec + idx * 20, text: s.trim() }));
    }

    const seen = new Set();
    return cues
      .sort((a, b) => a.sec - b.sec)
      .filter((c) => {
        const key = `${c.sec}|${c.text.slice(0, 60)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 4000);
  }

  function buildGuidedFallbackCues(video) {
    const cues = [];
    (video?.chapters || []).forEach((ch, idx) => {
      cues.push({
        sec: Number(ch.timeSec ?? ch.sec ?? ch.time ?? idx * 120),
        text: `[Chapter ${idx + 1}: ${ch.title || ch.label || 'Segment'}] ${ch.summary || ch.note || video.title}`
      });
    });
    (video?.takeaways || []).forEach((tk, idx) => {
      cues.push({ sec: (idx + 1) * 45, text: `Key Takeaway: ${tk}` });
    });
    if (!cues.length && video) {
      cues.push({ sec: 0, text: `Guided cue for "${video.title}". Click ⚡ Auto-Fetch to capture the full timestamped transcript via Supadata.` });
    }
    return cues.sort((a, b) => a.sec - b.sec);
  }

  function getTranscriptForVideo(video) {
    if (!video) return { isCustom: false, cues: [] };
    const st = getCore()?.getState?.();
    const raw = st?.customTranscripts?.[video.id] || st?.transcripts?.[video.id];
    const list = Array.isArray(raw) ? raw : (Array.isArray(raw?.cues) ? raw.cues : []);
    if (list.length) return { isCustom: true, cues: list };
    return { isCustom: false, cues: buildGuidedFallbackCues(video) };
  }

  function getNotesForVideo(videoId) {
    const core = getCore();
    const raw = core?.getNotes?.(videoId) || core?.getState?.()?.notes?.[videoId] || [];
    return Array.isArray(raw) ? raw.map((n, i) => ({
      id: n.id || `note-${i}`,
      sec: Number(n.timeSec ?? n.sec ?? n.time ?? 0),
      text: String(n.text ?? n.body ?? ''),
      at: n.at || n.createdAt || new Date().toISOString()
    })) : [];
  }

  function safeAddNote(videoId, sec, text) {
    const core = getCore();
    if (!core?.addNote) return;
    const s = Math.floor(sec || 0);
    if (core.addNote.length >= 3) core.addNote(videoId, s, text);
    else core.addNote(videoId, { id: 'N-' + Date.now().toString(36), timeSec: s, sec: s, text, at: new Date().toISOString() });
  }

  function getAllNotesFlat() {
    const core = getCore();
    const notesMap = core?.getState?.()?.notes || {};
    const byId = Object.fromEntries((getSync()?.getAllVideos?.() || []).map((v) => [v.id, v]));
    const flat = [];
    Object.entries(notesMap).forEach(([vidId, arr]) => {
      if (!Array.isArray(arr)) return;
      const vid = byId[vidId];
      arr.forEach((n) => {
        flat.push({
          videoId: vidId, videoTitle: vid?.title || vidId, month: vid?.month || 1, week: vid?.week || 1,
          sec: Number(n.timeSec ?? n.sec ?? n.time ?? 0), text: String(n.text ?? n.body ?? ''), at: n.at || ''
        });
      });
    });
    return flat;
  }

  function exportNotesMarkdown(singleVideo = null) {
    const flat = singleVideo
      ? getNotesForVideo(singleVideo.id).map((n) => ({ ...n, videoTitle: singleVideo.title }))
      : getAllNotesFlat();
    const lines = [
      `# OpsCommand 360 — Video Study Notes Export`,
      `**Generated:** ${new Date().toLocaleString()} | **Total Notes:** ${flat.length}`,
      ''
    ];
    if (singleVideo) {
      lines.push(`## ${singleVideo.title}`, `**Channel:** ${singleVideo.channel || 'YouTube'} | **Duration:** ${fmtTime(getVideoDurationSec(singleVideo))}`, '');
    }
    flat.forEach((n) => lines.push(`- **[${fmtTime(n.sec)}]** ${singleVideo ? '' : `(${n.videoTitle}) `}${n.text}`));
    return lines.join('\n');
  }

  function syncActiveCue(container, currentSec) {
    if (!container) return;
    const rows = Array.from(container.querySelectorAll('.trl-cue-row[data-cue-sec]'));
    if (!rows.length) return;
    let activeIdx = -1;
    for (let i = 0; i < rows.length; i++) {
      if (Number(rows[i].dataset.cueSec) <= currentSec + 0.5) activeIdx = i;
      else break;
    }
    rows.forEach((r, idx) => r.classList.toggle('active-cue', idx === activeIdx));
  }

  /* ------------------------------------------------------------------------
     6. SUPADATA OFFICIAL v1/transcript CLIENT (WITH HTTP 202 JOB POLLING)
     ------------------------------------------------------------------------ */
  function normalizeSupadataContent(content, mergeShort) {
    if (Array.isArray(content)) {
      const usesMs = content.some((it) => (it.offset !== undefined ? (Number(it.offset) >= 100 || Number(it.duration || 0) >= 50) : Number(it.start || 0) >= 1000));
      const raw = content
        .map((item) => {
          const rawOff = Number(item.offset ?? item.start ?? 0);
          const sec = Math.max(0, Math.round(usesMs ? rawOff / 1000 : rawOff));
          const text = String(item.text || '').replace(/\s+/g, ' ').trim();
          return { sec, text };
        })
        .filter((c) => c.text && !/^\[?(music|applause|laughter)\]?$/i.test(c.text));
      return mergeShort ? mergeShortCues(raw) : raw;
    }
    if (typeof content === 'string' && content.trim()) {
      return parseTranscriptText(content);
    }
    return [];
  }

  async function sleepWithAbort(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) { reject(new Error('USER_CANCELLED')); return; }
      const t = setTimeout(resolve, ms);
      signal?.addEventListener('abort', () => { clearTimeout(t); reject(new Error('USER_CANCELLED')); }, { once: true });
    });
  }

  async function fetchViaSupadata(ytUrl, cfg, signal, onStatus) {
    const params = new URLSearchParams({
      url: ytUrl,
      lang: cfg.lang || 'en',
      mode: cfg.supadataMode || 'native',
      text: 'false'
    });
    const reqUrl = `${SUPADATA_BASE}?${params.toString()}`;
    const res = await fetch(reqUrl, {
      method: 'GET',
      headers: { 'x-api-key': cfg.supadataKey },
      signal
    });

    const bodyText = await res.text();
    let data = null;
    try { data = JSON.parse(bodyText); } catch {}

    if (!res.ok && res.status !== 202) {
      const detail = data?.message || data?.details || data?.error || bodyText.slice(0, 160);
      throw new Error(`Supadata HTTP ${res.status}: ${detail}`);
    }

    // Immediate transcript (HTTP 200)
    if (data?.content) {
      const cues = normalizeSupadataContent(data.content, cfg.mergeShortSegments);
      if (cues.length) return { cues, lang: data.lang || cfg.lang, rawCount: Array.isArray(data.content) ? data.content.length : cues.length };
    }

    // Async job (HTTP 202 with jobId — common on long videos or AI generation)
    const jobId = data?.jobId;
    if (jobId) {
      for (let attempt = 1; attempt <= 60; attempt++) {
        onStatus?.(`⏳ Supadata processing full video job (${attempt}s)…`, Math.min(92, 15 + attempt * 2));
        await sleepWithAbort(1500, signal);
        const pollRes = await fetch(`${SUPADATA_BASE}/${encodeURIComponent(jobId)}`, {
          method: 'GET',
          headers: { 'x-api-key': cfg.supadataKey },
          signal
        });
        const pollData = await pollRes.json().catch(() => ({}));
        if (pollData?.status === 'completed') {
          const content = pollData?.result?.content ?? pollData?.content;
          const cues = normalizeSupadataContent(content, cfg.mergeShortSegments);
          if (cues.length) return { cues, lang: pollData?.result?.lang || pollData?.lang || cfg.lang, rawCount: Array.isArray(content) ? content.length : cues.length };
          throw new Error('Supadata job completed with empty transcript.');
        }
        if (pollData?.status === 'failed') {
          throw new Error(`Supadata job failed: ${pollData?.error || 'Unknown error'}`);
        }
      }
      throw new Error('Supadata job timed out after 90s.');
    }

    throw new Error('Supadata returned no transcript content for this video.');
  }

  /* ------------------------------------------------------------------------
     7. 3-TIER AUTO-FETCH: SUPADATA -> LOCAL HELPER -> GEMINI 20-MIN CHUNKS
     ------------------------------------------------------------------------ */
  async function autoFetchTranscript(video, rerender) {
    const ytId = getYouTubeId(video);
    const ytUrl = getYouTubeWatchUrl(video);
    const cfg = loadSourceCfg();

    ui.fetchCtrl = new AbortController();
    ui.fetching = true;
    ui.fetchProgressPct = 6;
    ui.fetchStatus = 'Starting full-video transcript fetch…';
    rerender();

    let supaErrMsg = '';

    try {
      if (!ytId || !ytUrl) {
        ui.fetchStatus = '⚠️ This video has no YouTube ID (ytId). Use 📋 Paste / Drop (.srt/.vtt).';
        return { ok: false };
      }

      // TIER 1: SUPADATA API (Exact Timestamped Full Transcript)
      if (cfg.supadataKey) {
        ui.fetchProgressPct = 18;
        ui.fetchStatus = `⚡ Fetching full YouTube transcript via Supadata (${cfg.supadataMode} mode, ytId: ${ytId})…`;
        rerender();
        try {
          const supaRes = await fetchViaSupadata(ytUrl, cfg, ui.fetchCtrl.signal, (msg, pct) => {
            ui.fetchStatus = msg;
            ui.fetchProgressPct = pct;
            rerender();
          });
          getCore()?.saveCustomTranscript?.(video.id, supaRes.cues);
          ui.fetchProgressPct = 100;
          ui.fetchStatus = `✅ Full Transcript Captured via Supadata (${supaRes.cues.length} study blocks from ${supaRes.rawCount} raw captions • lang: ${supaRes.lang}) & saved permanently in Vault!`;
          return { ok: true, count: supaRes.cues.length, source: 'supadata' };
        } catch (err) {
          if (err?.name === 'AbortError' || err?.message === 'USER_CANCELLED' || ui.fetchCtrl.signal.aborted) {
            ui.fetchStatus = '⏹ Transcript fetch cancelled.';
            return { ok: false, cancelled: true };
          }
          supaErrMsg = err?.message || String(err);
        }
      }

      // TIER 2: Local PC Python Helper (127.0.0.1:8765 — 2s probe)
      const helperEndpoint = buildHelperFetchUrl(cfg.localHelperUrl, ytId);
      if (helperEndpoint) {
        ui.fetchProgressPct = 30;
        ui.fetchStatus = supaErrMsg
          ? `Supadata note (${supaErrMsg.slice(0, 80)}) — checking Local PC Helper…`
          : 'Checking Local PC Python Helper…';
        rerender();
        try {
          const c2 = new AbortController();
          const t2 = setTimeout(() => c2.abort(), 2000);
          const res = await fetch(helperEndpoint, { signal: c2.signal });
          clearTimeout(t2);
          if (res.ok) {
            const data = await res.json();
            const rawCues = (Array.isArray(data) ? data : data?.cues || data?.content || [])
              .map((c) => ({ sec: Math.round(Number(c.sec ?? c.start ?? (c.offset ? c.offset / 1000 : 0))), text: String(c.text || '').trim() }))
              .filter((c) => c.text);
            const cues = cfg.mergeShortSegments ? mergeShortCues(rawCues) : rawCues;
            if (cues.length) {
              getCore()?.saveCustomTranscript?.(video.id, cues);
              ui.fetchProgressPct = 100;
              ui.fetchStatus = `✅ Captured ${cues.length} exact caption blocks via Local PC Helper & saved to Vault!`;
              return { ok: true, count: cues.length, source: 'local_helper' };
            }
          }
        } catch {}
      }

      // TIER 3: Gemini Native Chunked Video Transcription (20-min windows)
      const hasGem = Boolean(window.OpsAI?.hasGeminiKey?.() || String(window.OpsAI?.getConfig?.()?.keys?.gemini || '').trim());
      if (hasGem) {
        const totalSec = getVideoDurationSec(video);
        const chunkLen = 1200;
        const chunks = [];
        for (let start = 0; start < totalSec; start += chunkLen) {
          const end = Math.min(totalSec, start + chunkLen);
          if (end - start < 20 && chunks.length > 0) break;
          chunks.push({ start, end });
        }

        const allCues = [];
        for (let idx = 0; idx < chunks.length; idx++) {
          if (ui.fetchCtrl.signal.aborted) break;
          const ch = chunks[idx];
          ui.fetchProgressPct = Math.max(10, Math.round(((idx + 0.15) / chunks.length) * 100));
          ui.fetchStatus = `🎬 Gemini Video Fallback — Segment ${idx + 1}/${chunks.length} (${fmtTime(ch.start)} → ${fmtTime(ch.end)})…${supaErrMsg ? ` [Supadata: ${supaErrMsg.slice(0, 65)}]` : ''}`;
          rerender();

          const res = await window.OpsAI.ask({
            task: 'study_tutor',
            youtubeUrl: ytUrl,
            videoMetadata: { startOffset: ch.start, endOffset: ch.end },
            maxTokens: getSafeMaxTokens(true),
            timeoutMs: 85000,
            bypassCache: true,
            signal: ui.fetchCtrl.signal,
            systemPrompt: 'You are an expert technical transcriber. Transcribe spoken technical lectures accurately with absolute timestamps.',
            prompt: `Transcribe the spoken explanations, definitions, and on-screen key points for this segment (${fmtTime(ch.start)} to ${fmtTime(ch.end)} of "${video.title}").
RULES:
- Emit one entry every 25–45 seconds across the full window [${fmtTime(ch.start)}] to [${fmtTime(ch.end)}].
- Use ABSOLUTE timestamps like [${fmtTime(ch.start)}] or [1:05:20].
- Output ONLY timestamped lines.`
          });

          if (res.cancelled || ui.fetchCtrl.signal.aborted) {
            ui.fetchStatus = allCues.length ? `⏹ Cancelled after saving ${allCues.length} cues.` : '⏹ Transcription cancelled.';
            break;
          }
          if (res.ok && res.text) {
            allCues.push(...parseTranscriptText(res.text, ch.start));
            const merged = parseTranscriptText(allCues.map((c) => `[${fmtTime(c.sec)}] ${c.text}`).join('\n'));
            getCore()?.saveCustomTranscript?.(video.id, merged);
            ui.fetchProgressPct = Math.round(((idx + 1) / chunks.length) * 100);
            ui.fetchStatus = `✓ Saved ${merged.length} timestamped cues (${idx + 1}/${chunks.length} segments)…`;
            rerender();
          } else {
            ui.fetchStatus = `⚠️ ${supaErrMsg ? `Supadata: ${supaErrMsg} | ` : ''}Gemini Segment ${idx + 1} failed. Try ⚙ Source (switch Supadata mode to "auto") or 📋 Paste / Drop.`;
            break;
          }
        }
        if (allCues.length && !ui.fetchCtrl.signal.aborted) {
          ui.fetchProgressPct = 100;
          ui.fetchStatus = `✅ Transcribed & saved ${allCues.length} cues covering ${fmtTime(0)} → ${fmtTime(totalSec)} in Vault!`;
          return { ok: true, count: allCues.length, source: 'gemini' };
        }
        return { ok: allCues.length > 0, count: allCues.length };
      }

      ui.fetchStatus = supaErrMsg
        ? `⚠️ ${supaErrMsg}. Open ⚙ Source to check your Supadata key/mode, or use 📋 Paste / Drop.`
        : '🔑 Configure a free Supadata key in ⚙ Source (or Gemini key in BYOK Setup) to auto-fetch full transcripts.';
      return { ok: false };
    } finally {
      ui.fetching = false;
      ui.fetchCtrl = null;
      rerender();
    }
  }

  /* ------------------------------------------------------------------------
     8. DEEP INTERACTIVE AI ANALYSIS & CHAT WITH VIDEO
     ------------------------------------------------------------------------ */
  function buildRichTranscriptContext(video) {
    const tr = getTranscriptForVideo(video);
    const durSec = getVideoDurationSec(video);
    const pid = window.OpsAI?.getConfig?.()?.activeProvider || 'gemini';
    const maxChars = pid === 'gemini' ? 95000 : 22000;
    const cuesText = tr.cues.map((c) => `[${fmtTime(c.sec)}] ${c.text}`).join('\n').slice(0, maxChars);
    return [
      `VIDEO TITLE: "${video.title}"`,
      `CHANNEL: ${video.channel || 'Academy'} | DURATION: ${fmtTime(durSec)} (${Math.round(durSec / 60)} min) | ROADMAP: Month ${video.month || 1} • Week ${video.week || 1}`,
      `TRANSCRIPT SOURCE: ${tr.isCustom ? `Full Captured Transcript (${tr.cues.length} blocks)` : `Guided Chapter Cues (${tr.cues.length} cues)`}`,
      `TRANSCRIPT:\n${cuesText}`
    ].join('\n\n');
  }

  async function runTranscriptAnalysis(video, mode, rerender) {
    try { ui.aiCtrl?.abort('SUPERSEDED'); } catch {}
    const myCtrl = new AbortController();
    const targetVideoId = video?.id;
    ui.aiLastMode = mode;
    ui.aiCtrl = myCtrl;
    ui.aiBusy = true;
    ui.aiError = false;
    ui.aiOutput = 'Streaming deep interactive study guide…';
    ui.aiEngine = 'STREAMING…';
    rerender();

    const durSec = getVideoDurationSec(video);
    const durMins = Math.max(5, Math.round(durSec / 60));
    const tr = getTranscriptForVideo(video);
    const ytUrl = ui.attachVideoForAnalysis && !tr.isCustom && window.OpsAI?.hasGeminiKey?.()
      ? getYouTubeWatchUrl(video)
      : '';
    const vMeta = ytUrl && durSec > 2400 ? { startOffset: 0, endOffset: 2400 } : null;

    const prompts = {
      masterclass: `Create an EXHAUSTIVE, long-form Masterclass Study Guide for "${video.title}" (${durMins} minutes).
Write 1,800–3,200 words using clean ## Markdown headings (each renders as a collapsible card) and clickable [MM:SS] timestamps from the transcript:
## 🎯 Core Architecture & Operational Mental Model
## ⏱️ Complete Chronological Timeline Walkthrough ([00:00] → [${fmtTime(durSec)}])
Break the course into 10–14 chronological milestones with exact [MM:SS] timestamps, thorough explanations, and concrete examples.
## 📊 Frameworks, Practices & Tradeoffs Matrix (Markdown table)
## ⚠️ AXELOS ITIL v4 & SRE Exam / Interview Traps (Markdown table: | Trap | Why It Fails | Exact Correct Principle |)
## 💼 Senior Support & SRE Interview Scenarios (2 STAR-method answers)
## ✅ Hands-On Practice Checklist (8 checkable - [ ] items)`,

      exam: `Build a COMPLETE ITIL v4 & SRE Certification Mastery Pack for "${video.title}" (${durMins} min):
## 📚 Verbatim-Grade Glossary (14+ Terms) with [MM:SS] timestamps.
## ⚠️ Top 8 AXELOS Exam Wording Traps (Markdown table).
## 🧠 10 Active-Recall Flashcards spanning [00:00] to [${fmtTime(durSec)}].
## ✅ Exam Readiness Checklist (8 checkable - [ ] items).`,

      runbook: `Convert "${video.title}" (${durMins} min) into a production-ready Support & SRE Operational Runbook:
## 🚨 Detection, Golden Signals & Alert Triggers (with [MM:SS] references).
## 🛠️ Interactive Mitigation & Triage Checklist (10 checkable - [ ] steps).
## 🔒 Preventative CAPA Guardrails Matrix (Markdown table).
## 📣 Track B Customer-Safe Executive Comms Templates (2 templates, zero internal CLI/Jira IDs).`
    };

    let lastPaint = 0;
    const res = await window.OpsAI.stream({
      task: 'study_tutor',
      youtubeUrl: ytUrl,
      videoMetadata: vMeta,
      maxTokens: getSafeMaxTokens(Boolean(ytUrl)),
      timeoutMs: ytUrl ? 75000 : 50000,
      bypassCache: true,
      prompt: `${buildRichTranscriptContext(video)}\n\nTASK:\n${prompts[mode] || prompts.masterclass}`,
      signal: myCtrl.signal,
      onChunk: (_d, full) => {
        if (myCtrl.signal.aborted || ui.aiCtrl !== myCtrl || ui.activeVideoId !== targetVideoId) return;
        ui.aiOutput = full;
        const now = performance.now();
        if (now - lastPaint > 220) {
          lastPaint = now;
          const outBox = document.getElementById('trlAiAnalysisOut');
          if (outBox) { outBox.style.whiteSpace = 'pre-wrap'; outBox.textContent = full; }
        }
      }
    });

    if (myCtrl.signal.aborted) return;
    if (ui.aiCtrl === myCtrl) {
      ui.aiBusy = false;
      ui.aiCtrl = null;
    }
    const outText = res.ok ? res.text : formatCleanError(res.text);
    if (res.ok) saveAnalysisCache(targetVideoId, { mode, output: res.text, engine: res.engine });
    if (ui.activeVideoId && ui.activeVideoId !== targetVideoId) return;
    ui.aiOutput = outText;
    ui.aiEngine = res.engine || 'LIVE AI';
    ui.aiError = !res.ok;
    rerender();
  }

  async function sendVideoChat(video, question, rerender) {
    const q = String(question || '').trim();
    if (!q) return;
    const targetVideoId = video?.id;
    ui.lastChatQuestion = q;
    ui.chatDraft = '';
    if (!ui.chatByVideo[video.id]) ui.chatByVideo[video.id] = [];
    const list = ui.chatByVideo[video.id];
    list.push({ id: 'U-' + Date.now().toString(36), role: 'user', text: q });

    const aId = 'A-' + (Date.now() + 1).toString(36);
    const botMsg = { id: aId, role: 'assistant', engine: 'STREAMING…', error: false, text: 'Streaming response…' };
    list.push(botMsg);

    const myChatCtrl = new AbortController();
    ui.chatCtrl = myChatCtrl;
    ui.chatBusy = true;
    rerender();

    let lastPaint = 0;
    const res = await window.OpsAI.stream({
      task: 'study_tutor',
      maxTokens: getSafeMaxTokens(false),
      timeoutMs: 45000,
      prompt: `${buildRichTranscriptContext(video)}\n\nUSER QUESTION ABOUT THIS VIDEO:\n${q}\n\nProvide a thorough, practical explanation using ## Markdown headings, concrete production examples, and clickable [MM:SS] timestamps.`,
      signal: myChatCtrl.signal,
      onChunk: (_d, full) => {
        botMsg.text = full;
        if (myChatCtrl.signal.aborted || ui.chatCtrl !== myChatCtrl || ui.activeVideoId !== targetVideoId) return;
        const now = performance.now();
        if (now - lastPaint > 200) {
          lastPaint = now;
          const node = document.querySelector(`[data-trl-msg="${aId}"]`);
          if (node) { node.style.whiteSpace = 'pre-wrap'; node.textContent = full; }
        }
      }
    });

    if (ui.chatCtrl === myChatCtrl) {
      ui.chatBusy = false;
      ui.chatCtrl = null;
    }
    botMsg.text = res.ok ? res.text : formatCleanError(res.text);
    botMsg.engine = res.engine || 'LIVE AI';
    botMsg.error = !res.ok;
    if (ui.activeVideoId && ui.activeVideoId !== targetVideoId) return;
    rerender();
  }

  /* ------------------------------------------------------------------------
     9. RENDERERS: TIMESTAMPED NOTES TAB & 6-TAB TRANSCRIPT LAB
     ------------------------------------------------------------------------ */
  function renderNotesTab(container, video, callbacks = {}) {
    if (!container || !video) return;
    ui.activeVideoId = video.id;
    injectStyles();
    const notes = getNotesForVideo(video.id);

    container.innerHTML = `
      <div class="trl-wrap">
        <div class="trl-head">
          <div>
            <strong style="font-size:13px;">📝 Timestamped Video Notes (${notes.length})</strong>
            <div style="font-size:11.5px;color:var(--text-secondary);">Click any timestamp to jump straight to that moment in the video.</div>
          </div>
          <button type="button" class="trl-btn" id="trlNoteExportBtn">⬇ Export .md</button>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          <input type="text" id="trlNoteInp" class="trl-input" style="flex:1;min-width:210px;" placeholder="Capture a key ITIL concept, CLI tip, or exam trap at the current timestamp..." />
          <button type="button" class="trl-btn primary" id="trlNoteAddBtn">+ Stamp Note</button>
        </div>
        <div class="trl-cue-list">
          ${notes.length ? notes.map((n) => `
            <div class="trl-cue-row" data-note-seek="${n.sec}">
              <span class="trl-ts-chip">${esc(fmtTime(n.sec))}</span>
              <span style="flex:1;white-space:pre-wrap;">${esc(n.text)}</span>
              <button type="button" class="trl-btn danger" style="padding:2px 7px;font-size:10.5px;" data-note-del="${esc(n.id)}">🗑</button>
            </div>
          `).join('') : `<div class="trl-box" style="text-align:center;color:var(--text-muted);">No notes saved yet. Stamp a takeaway above or click 📌 Save on any AI study card!</div>`}
        </div>
      </div>
    `;

    const add = () => {
      const txt = (container.querySelector('#trlNoteInp')?.value || '').trim();
      if (!txt) return;
      const sec = Math.floor(getPlayer()?.getCurrentTime?.() || 0);
      safeAddNote(video.id, sec, txt);
      callbacks.onNotify?.(`📝 Saved note at ${fmtTime(sec)}`);
      renderNotesTab(container, video, callbacks);
    };
    container.querySelector('#trlNoteAddBtn')?.addEventListener('click', add);
    container.querySelector('#trlNoteInp')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    container.querySelector('#trlNoteExportBtn')?.addEventListener('click', () => getCore()?.downloadFile?.(exportNotesMarkdown(video), `notes-${video.id}.md`, 'text/markdown'));
    container.querySelectorAll('[data-note-seek]').forEach((row) => row.addEventListener('click', (e) => { if (!e.target.closest('[data-note-del]')) getPlayer()?.seekTo?.(Number(row.dataset.noteSeek)); }));
    container.querySelectorAll('[data-note-del]').forEach((btn) => btn.addEventListener('click', (e) => { e.stopPropagation(); getCore()?.deleteNote?.(video.id, btn.dataset.noteDel); renderNotesTab(container, video, callbacks); }));
  }

  function renderTranscriptTab(container, video, callbacks = {}) {
    if (!container || !video) return;
    ui.activeVideoId = video.id;
    injectStyles();
    syncVideoSwitch(video);

    const tr = getTranscriptForVideo(video);
    const notes = getNotesForVideo(video.id);
    const chatList = ui.chatByVideo[video.id] || [];
    const srcCfg = loadSourceCfg();
    const durLabel = fmtTime(getVideoDurationSec(video));
    const ytWatchUrl = getYouTubeWatchUrl(video);
    const rerender = () => renderTranscriptTab(container, video, callbacks);

    container.innerHTML = `
      <div class="trl-wrap">
        <div class="trl-head">
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
              <strong style="font-size:12.5px;letter-spacing:0.03em;color:var(--accent-primary);">🎙️ INTERACTIVE TRANSCRIPT &amp; AI NOTES LAB</strong>
              <span class="trl-badge ${tr.isCustom ? 'trl-b-ok' : 'trl-b-muted'}">${tr.isCustom ? `✓ FULL TRANSCRIPT (${tr.cues.length} BLOCKS)` : `GUIDED CUES (${tr.cues.length})`}</span>
              <span class="trl-badge trl-b-info">⏱️ ${esc(durLabel)}</span>
              ${srcCfg.supadataKey ? `<span class="trl-badge trl-b-ok">⚡ SUPADATA READY (${esc(srcCfg.supadataMode.toUpperCase())})</span>` : ''}
            </div>
            <div style="font-size:11.5px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">${esc(video.title)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${ui.fetching
              ? `<button type="button" class="trl-btn danger" id="trlCancelFetchBtn">⏹ Cancel</button>`
              : `<button type="button" class="trl-btn primary" id="trlAutoFetchBtn">⚡ Auto-Fetch Full Transcript</button>`}
            <button type="button" class="trl-btn" id="trlTogglePasteBtn">📋 Paste / Drop</button>
            <button type="button" class="trl-btn" id="trlToggleSrcBtn">⚙ Source</button>
            <button type="button" class="trl-btn" id="trlQuickExportBtn">⬇ Export</button>
          </div>
        </div>

        <div class="trl-subtabs">
          <button type="button" class="trl-stab ${ui.subTab === 'transcript' ? 'active' : ''}" data-trl-sub="transcript">📄 Transcript (${tr.cues.length})</button>
          <button type="button" class="trl-stab ${ui.subTab === 'quotes' ? 'active' : ''}" data-trl-sub="quotes">📌 Quotes &amp; Notes (${notes.length})</button>
          <button type="button" class="trl-stab ${ui.subTab === 'analysis' ? 'active' : ''}" data-trl-sub="analysis">✨ Deep AI Analysis</button>
          <button type="button" class="trl-stab ${ui.subTab === 'chat' ? 'active' : ''}" data-trl-sub="chat">💬 Chat With Video (${chatList.length})</button>
          <button type="button" class="trl-stab ${ui.subTab === 'export' ? 'active' : ''}" data-trl-sub="export">💾 Export</button>
          <button type="button" class="trl-stab ${ui.subTab === 'vault' ? 'active' : ''}" data-trl-sub="vault">🗄️ Vault</button>
        </div>

        ${ui.fetchStatus ? `
          <div style="padding:10px 13px;border-radius:10px;background:rgba(14,165,233,0.10);border:1px solid rgba(14,165,233,0.38);font-size:12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span>${esc(ui.fetchStatus)}</span>
              ${!ui.fetching ? `<button type="button" class="trl-btn" style="padding:2px 7px;font-size:10.5px;" id="trlDismissStatusBtn">✕</button>` : `<span class="trl-badge trl-b-info">${ui.fetchProgressPct}%</span>`}
            </div>
            ${ui.fetching || (ui.fetchProgressPct > 0 && ui.fetchProgressPct < 100) ? `<div class="trl-prog-track"><div class="trl-prog-fill" style="width:${ui.fetchProgressPct}%;"></div></div>` : ''}
          </div>
        ` : ''}

        ${ui.showPasteBox ? `
          <div class="trl-dropzone" id="trlDropZone">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong>📋 Smart Paste YouTube Transcript or Drop <code>.srt</code> / <code>.vtt</code></strong>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${ytWatchUrl ? `<a class="trl-btn" href="${esc(ytWatchUrl)}" target="_blank" rel="noopener">▶ Open on YouTube ↗</a>` : ''}
                <label class="trl-btn" style="cursor:pointer;">📂 Load File<input type="file" id="trlFileInp" accept=".srt,.vtt,.txt" hidden /></label>
              </div>
            </div>
            <textarea id="trlPasteArea" class="trl-textarea" placeholder="Paste raw YouTube transcript or drag & drop a .srt/.vtt file here...">${esc(ui.pasteDraft)}</textarea>
            <div style="display:flex;gap:7px;justify-content:flex-end;">
              <button type="button" class="trl-btn" id="trlCancelPasteBtn">Close</button>
              <button type="button" class="trl-btn primary" id="trlSavePasteBtn">💾 Parse &amp; Save to Vault</button>
            </div>
          </div>
        ` : ''}

        ${ui.showSourceBox ? `
          <div class="trl-box" style="display:flex;flex-direction:column;gap:9px;border-color:var(--accent-primary);">
            <strong>⚙ Auto-Fetch Sources (Tier 1: Supadata → Tier 2: Local Helper → Tier 3: Gemini)</strong>
            ${srcCfg.importedFromAipm ? `<div style="font-size:11.5px;color:var(--status-ok);">✓ Automatically linked your saved Supadata key from <code>aipm_transcript_fetch_cfg_v1</code>!</div>` : ''}
            <div class="trl-src-grid">
              <div>
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">Supadata API Key (100 Free/mo)</label>
                <input type="password" id="trlSupaInp" class="trl-input" value="${esc(srcCfg.supadataKey)}" placeholder="sd_..." />
              </div>
              <div>
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">Supadata Mode</label>
                <select id="trlSupaModeSel" class="trl-select">
                  <option value="native" ${srcCfg.supadataMode === 'native' ? 'selected' : ''}>native (1 credit — existing YouTube captions only)</option>
                  <option value="auto" ${srcCfg.supadataMode === 'auto' ? 'selected' : ''}>auto (native + AI fallback if no captions)</option>
                </select>
              </div>
              <div>
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">Preferred Language (ISO 639-1)</label>
                <input type="text" id="trlLangInp" class="trl-input" value="${esc(srcCfg.lang)}" placeholder="en" />
              </div>
              <div>
                <label style="display:block;font-size:11px;font-weight:700;color:var(--text-secondary);margin-bottom:3px;">Local PC Helper URL</label>
                <input type="text" id="trlHelperInp" class="trl-input" value="${esc(srcCfg.localHelperUrl)}" />
              </div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:7px;font-size:12px;cursor:pointer;">
              <input type="checkbox" id="trlMergeChk" ${srcCfg.mergeShortSegments ? 'checked' : ''} />
              <span>Merge short 2–3s YouTube captions into clean study paragraphs (~15–20s blocks)</span>
            </label>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
              <button type="button" class="trl-btn" id="trlDlPyHelperBtn">🐍 Download Local Python Helper</button>
              <div style="display:flex;gap:6px;">
                <button type="button" class="trl-btn" id="trlCloseSrcBtn">Close</button>
                <button type="button" class="trl-btn primary" id="trlSaveSrcBtn">💾 Save Source</button>
              </div>
            </div>
          </div>
        ` : ''}

        ${ui.subTab === 'transcript' ? renderSubTranscript(tr) : ''}
        ${ui.subTab === 'quotes'     ? renderSubQuotes(notes) : ''}
        ${ui.subTab === 'analysis'   ? renderSubAnalysis(tr) : ''}
        ${ui.subTab === 'chat'       ? renderSubChat(chatList) : ''}
        ${ui.subTab === 'export'     ? renderSubExport(tr, notes) : ''}
        ${ui.subTab === 'vault'      ? renderSubVault() : ''}
      </div>
    `;

    if (ui.subTab === 'analysis') {
      const outEl = container.querySelector('#trlAiAnalysisOut');
      if (outEl) {
        if (ui.aiOutput && !ui.aiBusy) { outEl.style.whiteSpace = 'normal'; renderRichContent(outEl, ui.aiOutput, video); }
        else if (ui.aiBusy) { outEl.style.whiteSpace = 'pre-wrap'; outEl.textContent = ui.aiOutput; }
        else outEl.innerHTML = `<span style="color:var(--text-muted);">Click <strong>🔥 Full-Timeline Masterclass</strong>, <strong>🎓 Complete Exam Pack</strong>, or <strong>🛠️ Production SRE Runbook</strong> to generate an interactive study guide grounded in this transcript.</span>`;
      }
    }
    if (ui.subTab === 'chat') {
      chatList.filter((m) => m.role === 'assistant').forEach((m) => {
        const node = container.querySelector(`[data-trl-msg="${m.id}"]`);
        if (node) renderRichContent(node, m.text, video);
      });
    }

    wireTranscriptLabEvents(container, video, tr, notes, callbacks, rerender);
  }

  function renderSubTranscript(tr) {
    const q = ui.search.trim().toLowerCase();
    const filtered = tr.cues.filter((c) => !q || c.text.toLowerCase().includes(q));
    return `
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <input type="search" id="trlSearchInp" class="trl-input" style="flex:1;min-width:190px;" value="${esc(ui.search)}" placeholder="Search ${tr.cues.length} transcript cues & timestamps..." />
        <button type="button" class="trl-btn" id="trlCopyAllBtn">📋 Copy All</button>
      </div>
      <div style="font-size:11.5px;color:var(--text-secondary);">
        💡 Click any cue to jump the video, <strong>📝</strong> to stamp into Notes, or <strong>highlight any phrase</strong> for AI Highlight-to-Explain.
      </div>
      <div class="trl-cue-list">
        ${filtered.map((c) => `
          <div class="trl-cue-row" data-cue-sec="${c.sec}">
            <span class="trl-ts-chip">${esc(fmtTime(c.sec))}</span>
            <span style="flex:1;">${esc(c.text)}</span>
            <button type="button" class="trl-btn" style="padding:2px 7px;font-size:11px;" data-cue-stamp="${c.sec}" data-cue-txt="${esc(c.text)}" title="Stamp into Notes">📝</button>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderSubQuotes(notes) {
    return `
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        <input type="text" id="trlSubNoteInp" class="trl-input" style="flex:1;min-width:190px;" placeholder="Add a quote or study note at the current video timestamp..." />
        <button type="button" class="trl-btn primary" id="trlSubNoteAddBtn">+ Save Quote</button>
      </div>
      <div class="trl-cue-list">
        ${notes.length ? notes.map((n) => `
          <div class="trl-cue-row" data-cue-sec="${n.sec}">
            <span class="trl-ts-chip">${esc(fmtTime(n.sec))}</span>
            <span style="flex:1;white-space:pre-wrap;">${esc(n.text)}</span>
            <button type="button" class="trl-btn danger" style="padding:2px 7px;font-size:10.5px;" data-subnote-del="${esc(n.id)}">🗑</button>
          </div>
        `).join('') : `<div class="trl-box" style="text-align:center;color:var(--text-muted);">No saved quotes or notes for this video yet.</div>`}
      </div>
    `;
  }

  function renderSubAnalysis(tr) {
    return `
      <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="trl-btn primary" data-trl-ai="masterclass" ${ui.aiBusy ? 'disabled' : ''}>🔥 Full-Timeline Masterclass</button>
        <button type="button" class="trl-btn" data-trl-ai="exam" ${ui.aiBusy ? 'disabled' : ''}>🎓 Complete Exam Pack</button>
        <button type="button" class="trl-btn" data-trl-ai="runbook" ${ui.aiBusy ? 'disabled' : ''}>🛠️ Production SRE Runbook</button>
        ${ui.aiBusy ? `<button type="button" class="trl-btn danger" id="trlAiCancelBtn">⏹ Cancel</button>` : (ui.aiOutput ? `<button type="button" class="trl-btn" id="trlAiRetryBtn">↻ Try Again</button>` : '')}
        ${ui.aiEngine ? `<span class="trl-badge ${ui.aiError ? 'trl-b-crit' : 'trl-b-info'}" style="margin-left:auto;">${esc(ui.aiEngine)}</span>` : ''}
      </div>
      ${!tr.isCustom ? `
        <label style="display:inline-flex;align-items:center;gap:7px;font-size:11.5px;color:var(--text-secondary);cursor:pointer;">
          <input type="checkbox" id="trlAttachVideoChk" ${ui.attachVideoForAnalysis ? 'checked' : ''} />
          <span>🎬 Experimental: Attach raw YouTube video stream to Gemini (Tip: click ⚡ Auto-Fetch first for instant Supadata transcript!)</span>
        </label>
      ` : ''}
      <div class="trl-box" id="trlAiAnalysisOut" style="min-height:170px;max-height:560px;overflow-y:auto;"></div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;justify-content:space-between;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="trl-btn ok" id="trlAiSaveNoteBtn" ${!ui.aiOutput || ui.aiBusy || ui.aiError ? 'disabled' : ''}>📌 Save Full Guide to Notes</button>
          <button type="button" class="trl-btn" id="trlAiCopyBtn" ${!ui.aiOutput ? 'disabled' : ''}>📋 Copy Markdown</button>
        </div>
        ${ui.aiError ? `<button type="button" class="trl-btn primary" id="trlAiOpenByokBtn">🔑 Open BYOK Setup</button>` : ''}
      </div>
    `;
  }

  function renderSubChat(chatList) {
    return `
      <div class="trl-chat-feed" id="trlChatFeed">
        ${chatList.length ? chatList.map((m) => `
          <div class="trl-msg ${m.role} ${m.error ? 'error' : ''}">
            <div style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted);margin-bottom:5px;">
              <strong>${m.role === 'user' ? '👤 YOU' : '✨ VIDEO AI'}</strong>
              ${m.engine ? `<span class="trl-badge ${m.error ? 'trl-b-crit' : 'trl-b-info'}" style="margin-left:6px;">${esc(m.engine)}</span>` : ''}
            </div>
            <div data-trl-msg="${esc(m.id)}">${m.role === 'user' ? esc(m.text) : ''}</div>
          </div>
        `).join('') : `<div class="trl-box" style="color:var(--text-muted);">Ask deep questions grounded in the captured transcript (e.g., <em>"List every ITIL practice mentioned with exact timestamps"</em>).</div>`}
      </div>
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        <input type="text" id="trlChatInp" class="trl-input" style="flex:1;min-width:190px;" value="${esc(ui.chatDraft)}" placeholder="Ask anything deep about this video..." ${ui.chatBusy ? 'disabled' : ''} />
        ${ui.chatBusy ? `<button type="button" class="trl-btn danger" id="trlChatCancelBtn">⏹ Cancel</button>` : `<button type="button" class="trl-btn primary" id="trlChatSendBtn">⚡ Ask Video</button>`}
        ${!ui.chatBusy && ui.lastChatQuestion ? `<button type="button" class="trl-btn" id="trlChatRetryBtn">↻ Retry</button>` : ''}
      </div>
    `;
  }

  function renderSubExport(tr, notes) {
    return `
      <div class="trl-box" style="display:flex;flex-direction:column;gap:10px;">
        <strong>💾 Export Full Transcript, Study Notes &amp; Deep AI Analysis</strong>
        <div style="font-size:12px;color:var(--text-secondary);">Ready to export <strong>${tr.cues.length}</strong> transcript blocks and <strong>${notes.length}</strong> timestamped notes offline.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="trl-btn primary" id="trlExpMdBtn">📝 Complete Study Packet (.md)</button>
          <button type="button" class="trl-btn" id="trlExpVttBtn">🎬 Subtitles (.vtt)</button>
          <button type="button" class="trl-btn" id="trlExpJsonBtn">📦 Full JSON (.json)</button>
        </div>
      </div>
    `;
  }

  function renderSubVault() {
    const st = getCore()?.getState?.();
    const map = st?.customTranscripts || st?.transcripts || {};
    const entries = Object.entries(map).filter(([, arr]) => Array.isArray(arr) && arr.length);
    const totalKB = Math.round((JSON.stringify(map).length * 2) / 1024);
    return `
      <div class="trl-box" style="display:flex;flex-direction:column;gap:9px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <strong>🗄️ Cached Transcripts Vault (${entries.length} video${entries.length === 1 ? '' : 's'} • ~${totalKB} KB)</strong>
          <span class="trl-badge trl-b-ok">Offline OpsVault</span>
        </div>
        ${entries.length ? entries.map(([vidId, cues]) => `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;background:var(--bg-surface);font-size:12px;">
            <span><code>${esc(vidId)}</code> — <strong>${cues.length} blocks</strong></span>
            <button type="button" class="trl-btn danger" style="padding:2px 8px;font-size:10.5px;" data-vault-del="${esc(vidId)}">🗑 Remove</button>
          </div>
        `).join('') : `<div style="color:var(--text-muted);font-size:12px;">No custom transcripts cached yet. Click ⚡ Auto-Fetch Full Transcript to capture & cache permanently.</div>`}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     10. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireTranscriptLabEvents(container, video, tr, notes, callbacks, rerender) {
    const q = (id) => container.querySelector(`#${id}`);

    container.querySelectorAll('[data-trl-sub]').forEach((b) => b.addEventListener('click', () => { ui.subTab = b.dataset.trlSub; rerender(); }));
    q('trlDismissStatusBtn')?.addEventListener('click', () => { ui.fetchStatus = ''; ui.fetchProgressPct = 0; rerender(); });
    q('trlTogglePasteBtn')?.addEventListener('click', () => { ui.showPasteBox = !ui.showPasteBox; ui.showSourceBox = false; rerender(); });
    q('trlToggleSrcBtn')?.addEventListener('click', () => { ui.showSourceBox = !ui.showSourceBox; ui.showPasteBox = false; rerender(); });
    q('trlAutoFetchBtn')?.addEventListener('click', () => autoFetchTranscript(video, rerender));
    q('trlCancelFetchBtn')?.addEventListener('click', () => { try { ui.fetchCtrl?.abort('USER_CANCELLED'); } catch {} });

    q('trlPasteArea')?.addEventListener('input', (e) => { ui.pasteDraft = e.target.value; });
    q('trlFileInp')?.addEventListener('change', async (e) => { const f = e.target.files?.[0]; if (f) { ui.pasteDraft = await f.text(); rerender(); } });
    const dz = q('trlDropZone');
    if (dz) {
      dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
      dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
      dz.addEventListener('drop', async (e) => { e.preventDefault(); dz.classList.remove('dragover'); const f = e.dataTransfer?.files?.[0]; if (f) { ui.pasteDraft = await f.text(); rerender(); } });
    }
    q('trlCancelPasteBtn')?.addEventListener('click', () => { ui.showPasteBox = false; rerender(); });
    q('trlSavePasteBtn')?.addEventListener('click', () => {
      const cues = parseTranscriptText(q('trlPasteArea')?.value || ui.pasteDraft);
      if (!cues.length) { callbacks.onNotify?.('⚠️ Paste valid transcript text first.'); return; }
      getCore()?.saveCustomTranscript?.(video.id, cues);
      ui.pasteDraft = ''; ui.showPasteBox = false; ui.fetchProgressPct = 100;
      ui.fetchStatus = `✅ Parsed & saved ${cues.length} transcript cues offline!`;
      rerender();
    });

    q('trlCloseSrcBtn')?.addEventListener('click', () => { ui.showSourceBox = false; rerender(); });
    q('trlSaveSrcBtn')?.addEventListener('click', () => {
      saveSourceCfg({
        supadataKey: q('trlSupaInp')?.value?.trim() || '',
        supadataMode: q('trlSupaModeSel')?.value || 'native',
        lang: q('trlLangInp')?.value?.trim() || 'en',
        localHelperUrl: q('trlHelperInp')?.value?.trim() || DEFAULT_HELPER_URL,
        mergeShortSegments: Boolean(q('trlMergeChk')?.checked)
      });
      ui.showSourceBox = false;
      ui.fetchStatus = '💾 Saved Supadata & transcript source configuration.';
      rerender();
    });
    q('trlDlPyHelperBtn')?.addEventListener('click', () => {
      const py = `# OpsCommand 360 — Free Local YouTube Transcript Helper\n# pip install youtube-transcript-api && python transcript_helper.py\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\nfrom urllib.parse import urlparse, parse_qs\nfrom youtube_transcript_api import YouTubeTranscriptApi\nimport json\nclass H(BaseHTTPRequestHandler):\n    def do_GET(self):\n        vid = (parse_qs(urlparse(self.path).query).get('v') or [''])[0]\n        self.send_response(200); self.send_header('Content-Type','application/json'); self.send_header('Access-Control-Allow-Origin','*'); self.end_headers()\n        try:\n            out = [{'sec': int(i.start), 'text': i.text} for i in YouTubeTranscriptApi().fetch(vid)]\n            self.wfile.write(json.dumps({'cues': out}).encode())\n        except Exception as e:\n            self.wfile.write(json.dumps({'error': str(e), 'cues': []}).encode())\nprint('OpsCommand Helper live on 127.0.0.1:8765')\nHTTPServer(('127.0.0.1', 8765), H).serve_forever()\n`;
      getCore()?.downloadFile?.(py, 'transcript_helper.py', 'text/x-python');
    });

    q('trlSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      rerender();
      const el = container.querySelector('#trlSearchInp');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch {} }
    });
    q('trlCopyAllBtn')?.addEventListener('click', () => { navigator.clipboard?.writeText(tr.cues.map((c) => `[${fmtTime(c.sec)}] ${c.text}`).join('\n')); callbacks.onNotify?.('📋 Copied full transcript.'); });
    container.querySelectorAll('.trl-cue-row[data-cue-sec]').forEach((row) => row.addEventListener('click', (e) => { if (!e.target.closest('button')) getPlayer()?.seekTo?.(Number(row.dataset.cueSec)); }));
    container.querySelectorAll('[data-cue-stamp]').forEach((btn) => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      safeAddNote(video.id, Number(btn.dataset.cueStamp), btn.dataset.cueTxt);
      callbacks.onNotify?.(`📝 Stamped cue at ${fmtTime(Number(btn.dataset.cueStamp))} into Notes!`);
      rerender();
    }));

    const addSubNote = () => { const txt = (q('trlSubNoteInp')?.value || '').trim(); if (!txt) return; safeAddNote(video.id, Math.floor(getPlayer()?.getCurrentTime?.() || 0), txt); rerender(); };
    q('trlSubNoteAddBtn')?.addEventListener('click', addSubNote);
    q('trlSubNoteInp')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addSubNote(); } });
    container.querySelectorAll('[data-subnote-del]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); getCore()?.deleteNote?.(video.id, b.dataset.subnoteDel); rerender(); }));

    q('trlAttachVideoChk')?.addEventListener('change', (e) => { ui.attachVideoForAnalysis = e.target.checked; });
    container.querySelectorAll('[data-trl-ai]').forEach((b) => b.addEventListener('click', () => runTranscriptAnalysis(video, b.dataset.trlAi, rerender)));
    q('trlAiCancelBtn')?.addEventListener('click', () => { try { ui.aiCtrl?.abort('USER_CANCELLED'); } catch {} });
    q('trlAiRetryBtn')?.addEventListener('click', () => runTranscriptAnalysis(video, ui.aiLastMode, rerender));
    q('trlAiCopyBtn')?.addEventListener('click', () => { navigator.clipboard?.writeText(ui.aiOutput); callbacks.onNotify?.('📋 Copied Markdown analysis.'); });
    q('trlAiSaveNoteBtn')?.addEventListener('click', () => {
      safeAddNote(video.id, Math.floor(getPlayer()?.getCurrentTime?.() || 0), `[Deep AI Analysis]\n${ui.aiOutput.slice(0, 4000)}`);
      callbacks.onNotify?.('📌 Saved AI study guide to Video Notes!');
      rerender();
    });
    q('trlAiOpenByokBtn')?.addEventListener('click', () => window.OpsCopilot?.openTab?.('byok'));

    q('trlChatInp')?.addEventListener('input', (e) => { ui.chatDraft = e.target.value; });
    q('trlChatInp')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendVideoChat(video, e.target.value, rerender); } });
    q('trlChatSendBtn')?.addEventListener('click', () => sendVideoChat(video, q('trlChatInp')?.value || ui.chatDraft, rerender));
    q('trlChatCancelBtn')?.addEventListener('click', () => { try { ui.chatCtrl?.abort('USER_CANCELLED'); } catch {} });
    q('trlChatRetryBtn')?.addEventListener('click', () => sendVideoChat(video, ui.lastChatQuestion, rerender));

    const exportMd = () => {
      const md = [exportNotesMarkdown(video), '', ui.aiOutput ? `## Deep AI Transcript Analysis\n${ui.aiOutput}\n` : '', `## Full Transcript (${tr.cues.length} Blocks)`, ...tr.cues.map((c) => `- **[${fmtTime(c.sec)}]** ${c.text}`)].join('\n');
      getCore()?.downloadFile?.(md, `video-study-${video.id}.md`, 'text/markdown');
    };
    q('trlQuickExportBtn')?.addEventListener('click', exportMd);
    q('trlExpMdBtn')?.addEventListener('click', exportMd);
    q('trlExpVttBtn')?.addEventListener('click', () => {
      const vtt = ['WEBVTT', ''].concat(tr.cues.map((c, i) => {
        const end = tr.cues[i + 1]?.sec || (c.sec + 15);
        const f = (s) => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}.000`;
        return `${f(c.sec)} --> ${f(end)}\n${c.text}\n`;
      })).join('\n');
      getCore()?.downloadFile?.(vtt, `transcript-${video.id}.vtt`, 'text/vtt');
    });
    q('trlExpJsonBtn')?.addEventListener('click', () => {
      getCore()?.downloadFile?.(JSON.stringify({ video: { id: video.id, ytId: getYouTubeId(video), title: video.title }, cues: tr.cues, notes, aiAnalysis: ui.aiOutput }, null, 2), `transcript-${video.id}.json`, 'application/json');
    });

    container.querySelectorAll('[data-vault-del]').forEach((b) => b.addEventListener('click', () => { getCore()?.saveCustomTranscript?.(b.dataset.vaultDel, []); rerender(); }));

    const feed = q('trlChatFeed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  }

  /* ------------------------------------------------------------------------
     11. PUBLIC API (100% BACKWARD COMPATIBLE WITH kb-video-academy.js)
     ------------------------------------------------------------------------ */
  window.OpsAcadNotes = {
    version: '3.2-supadata-full',
    renderNotesTab,
    renderTranscriptTab,
    syncActiveCue,
    parseTranscriptText,
    getTranscriptForVideo,
    getAllNotesFlat,
    exportNotesMarkdown,
    getSourceConfig: loadSourceCfg
  };
})();