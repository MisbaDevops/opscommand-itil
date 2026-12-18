/* ==========================================================================
   PART 45.11 (v3.0): OpsCommand 360 — Deep Interactive AI Video Copilot
   Clean Rewrite:
     - 3-Level Depth Selector (🔥 Masterclass | 📚 Deep Guide | ⚡ Quick Cram)
     - Provider-Safe Token Budgeting (8,192 with Groq failover / 32,768 Gemini-only)
     - Opt-In Raw YouTube Video Mode (no forced hangs on 2+ hour videos)
     - Self-Contained Interactive Markdown Renderer (collapsible cards,
       clickable ▶ MM:SS seek pills, tables, checkable - [ ] runbooks)
     - 5-Question Interactive Active-Recall Quiz with live grading & rationales
     - Smooth streaming (no DOM thrashing), ⏹ Cancel, ↻ Try Again & Error Sanitizer
   File: js/academy/acad-ai-tutor.js
   Exposes: window.OpsAcadTutor (100% compatible with kb-video-academy.js)
   ========================================================================== */
(function () {
  'use strict';

  const LS_CACHE_KEY = 'ops360_video_copilot_v3';

  const getCore = () => window.OpsAcadCore;
  const getSyl = () => window.OpsAcadSyllabus;
  const getNotes = () => window.OpsAcadNotes;
  const getPlayer = () => window.OpsAcadPlayer;

  /* ------------------------------------------------------------------------
     1. DEPTH PROFILES & SAFE TOKEN HELPER
     ------------------------------------------------------------------------ */
  const DEPTH_MODES = {
    masterclass: {
      id: 'masterclass',
      label: '🔥 Exhaustive Timeline Masterclass',
      short: '🔥 Masterclass',
      wordTarget: '2,000–3,500 words',
      milestones: '10–14 chronological milestones spanning the full video duration',
      directive: 'Write a deep, textbook-grade long-form study guide. Never compress a 1–2 hour course into 3 short paragraphs. Explain every major framework, operational workflow, and real production nuance thoroughly.'
    },
    deep: {
      id: 'deep',
      label: '📚 Deep Study Guide',
      short: '📚 Deep Guide',
      wordTarget: '1,000–1,800 words',
      milestones: '7–9 well-explained chronological milestones',
      directive: 'Write a thorough, high-signal structured study guide with concrete production examples, comparison tables, and clickable timeline references.'
    },
    cram: {
      id: 'cram',
      label: '⚡ Quick Cram',
      short: '⚡ Quick Cram',
      wordTarget: '450–750 words',
      milestones: '5 high-yield chronological highlights',
      directive: 'Write a crisp, high-density rapid revision sheet optimized for 5-minute pre-exam or pre-interview review.'
    }
  };

  function getSafeMaxTokens(forGeminiOnly = false, depthId = 'masterclass') {
    const cfg = window.OpsAI?.getConfig?.() || {};
    const pid = cfg.activeProvider || 'gemini';
    const failoverOn = cfg.autoFailover !== false;
    // Groq caps max_tokens at 8192; stay within 8192 if failover could hit Groq
    if (!forGeminiOnly && (pid !== 'gemini' || failoverOn)) {
      return depthId === 'cram' ? 4096 : 8192;
    }
    return depthId === 'cram' ? 8192 : 32768;
  }

  /* ------------------------------------------------------------------------
     2. UTILITIES & CLEAN ERROR SANITIZER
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

  function parseTsToSec(ts) {
    const clean = String(ts || '').trim().replace(',', '.').split('.')[0];
    const parts = clean.split(':').map((n) => parseInt(n, 10));
    if (parts.some(Number.isNaN)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function parseDurationSec(video) {
    const liveDur = Number(getPlayer()?.getDuration?.() || 0);
    if (liveDur > 60) return Math.round(liveDur);
    if (typeof video?.durationSec === 'number' && video.durationSec > 0) return video.durationSec;
    if (typeof video?.duration === 'string' && /\d+:\d+/.test(video.duration)) {
      const parsed = parseTsToSec(video.duration);
      if (parsed > 0) return parsed;
    }
    return 3600;
  }

  function getYouTubeWatchUrl(video) {
    const ytId = video?.ytId || getCore()?.extractYouTubeId?.(video?.url || video?.youtubeId || video?.id) || video?.youtubeId || '';
    if (ytId && /^[A-Za-z0-9_-]{11}$/.test(ytId)) return `https://www.youtube.com/watch?v=${ytId}`;
    if (video?.url && /youtube\.com|youtu\.be/i.test(video.url)) return video.url;
    return '';
  }

  function safeAddNote(videoId, sec, text) {
    const core = getCore();
    if (!core?.addNote) return;
    const s = Math.floor(sec || 0);
    if (core.addNote.length >= 3) core.addNote(videoId, s, text);
    else core.addNote(videoId, { id: 'N-' + Date.now().toString(36), timeSec: s, sec: s, text, at: new Date().toISOString() });
  }

  function formatCleanError(rawText) {
    const str = String(rawText || 'AI request failed.');
    if (/HTTP 501|<!DOCTYPE HTML/i.test(str)) {
      return `⚠️ **HTTP 501 Local Server / Proxy Interception Detected**\n\nThe POST request hit a local server or proxy returning an HTML \`501\` error page instead of reaching the AI provider.\n\n**Quick Fixes:**\n1. Check \`window.OpsAI.providers.gemini.endpoint\` in Console — it must begin with \`https://generativelanguage.googleapis.com\`.\n2. Disable any browser extension, local CORS proxy, or VPN web shield intercepting API POST requests.\n3. Verify your active provider & API key inside **🔑 BYOK Setup** (\`Alt + A\`).`;
    }
    return str;
  }

  /* ------------------------------------------------------------------------
     3. SELF-CONTAINED INTERACTIVE RICH RENDERER (FALLBACK + DELEGATION)
     ------------------------------------------------------------------------ */
  function fallbackFormatInline(escaped) {
    return escaped
      .replace(/`([^`]+)`/g, '<code class="avc-icode">$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/[\[(](\d{1,2}:\d{2}(?::\d{2})?)(?:\s*[-–—]\s*(\d{1,2}:\d{2}(?::\d{2})?))?[\])]/g, (_, t1, t2) => {
        const sec = parseTsToSec(t1);
        const lbl = t2 ? `${t1}–${t2}` : t1;
        return `<button type="button" class="avc-ts-pill" data-avc-seek="${sec}" title="Jump to ${t1}">▶ ${lbl}</button>`;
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
      } else {
        cur.lines.push(ln);
      }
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
          out.push(`<pre class="avc-pre">${esc(code.join('\n'))}</pre>`);
          continue;
        }
        if (t.startsWith('|') && i + 1 < arr.length && /^\|?[\s:-]+\|/.test(arr[i + 1].trim())) {
          const splitRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => fallbackFormatInline(esc(c.trim())));
          const th = splitRow(t);
          i += 2;
          const rows = [];
          while (i < arr.length && arr[i].trim().startsWith('|')) { rows.push(splitRow(arr[i])); i++; }
          out.push(`<div class="avc-tbl-wrap"><table class="avc-tbl"><thead><tr>${th.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
          continue;
        }
        if (/^[-*]\s+\[[ xX]\]\s+/.test(t)) {
          while (i < arr.length && /^[-*]\s+\[[ xX]\]\s+/.test(arr[i].trim())) {
            const m = arr[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
            const done = m[1].toLowerCase() === 'x';
            out.push(`<label class="avc-chk ${done ? 'done' : ''}"><input type="checkbox" data-avc-chk="1" ${done ? 'checked' : ''}/><span>${fallbackFormatInline(esc(m[2]))}</span></label>`);
            i++;
          }
          continue;
        }
        if (/^[-*•]\s+/.test(t)) {
          const items = [];
          while (i < arr.length && /^[-*•]\s+/.test(arr[i].trim())) { items.push(arr[i].trim().replace(/^[-*•]\s+/, '')); i++; }
          out.push(`<ul class="avc-ul">${items.map((x) => `<li>${fallbackFormatInline(esc(x))}</li>`).join('')}</ul>`);
          continue;
        }
        if (/^\d+\.\s+/.test(t)) {
          const items = [];
          while (i < arr.length && /^\d+\.\s+/.test(arr[i].trim())) { items.push(arr[i].trim().replace(/^\d+\.\s+/, '')); i++; }
          out.push(`<ol class="avc-ol">${items.map((x) => `<li>${fallbackFormatInline(esc(x))}</li>`).join('')}</ol>`);
          continue;
        }
        out.push(`<p class="avc-p">${fallbackFormatInline(esc(t))}</p>`);
        i++;
      }
      return out.join('');
    };

    const cardCount = sections.filter((s) => s.title).length;
    if (cardCount >= 2) {
      container.innerHTML = `<div class="avc-rich">${sections.map((sec, idx) => {
        const body = renderLines(sec.lines);
        if (!sec.title) return body ? `<div>${body}</div>` : '';
        return `
          <section class="avc-rcard">
            <div class="avc-rcard-head" data-avc-toggle="${idx}">
              <span>▾ ${fallbackFormatInline(esc(sec.title))}</span>
              ${opts.onStampNote ? `<button type="button" class="avc-btn" style="padding:2px 7px;font-size:10.5px;" data-avc-stamp="${idx}">📌 Save</button>` : ''}
            </div>
            <div class="avc-rcard-body">${body}</div>
            <template>${esc(`${sec.title}\n${sec.lines.join('\n').trim()}`)}</template>
          </section>
        `;
      }).join('')}</div>`;
    } else {
      container.innerHTML = `<div class="avc-rich">${renderLines(lines)}</div>`;
    }

    container.querySelectorAll('[data-avc-seek]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof opts.onSeek === 'function') opts.onSeek(Number(b.dataset.avcSeek));
        else getPlayer()?.seekTo?.(Number(b.dataset.avcSeek));
      });
    });
    container.querySelectorAll('[data-avc-toggle]').forEach((h) => {
      h.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        h.closest('.avc-rcard')?.classList.toggle('collapsed');
      });
    });
    container.querySelectorAll('[data-avc-stamp]').forEach((b) => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const tmpl = b.closest('.avc-rcard')?.querySelector('template');
        const txt = (tmpl?.content ? tmpl.content.textContent : tmpl?.textContent) || '';
        if (txt && typeof opts.onStampNote === 'function') {
          opts.onStampNote(txt);
          b.textContent = '✓ Saved';
        }
      });
    });
    container.querySelectorAll('[data-avc-chk]').forEach((c) => {
      c.addEventListener('change', () => c.closest('.avc-chk')?.classList.toggle('done', c.checked));
    });
  }

  function renderRichContent(targetEl, markdownText, video) {
    if (!targetEl) return;
    const opts = {
      onSeek: (s) => getPlayer()?.seekTo?.(s),
      onStampNote: (txt) => safeAddNote(video.id, Math.floor(getPlayer()?.getCurrentTime?.() || 0), txt)
    };
    if (window.OpsRichRender?.renderInto) {
      window.OpsRichRender.renderInto(targetEl, markdownText, opts);
    } else {
      fallbackRenderMarkdown(targetEl, markdownText, opts);
    }
  }

  /* ------------------------------------------------------------------------
     4. STRUCTURED GENERATOR CATALOG (5 GENERATORS)
     ------------------------------------------------------------------------ */
  const GENERATORS = [
    {
      id: 'brief',
      label: '✨ Timeline Master Brief',
      buildPrompt: (video, depth, durLabel) => `Build an interactive study guide for "${video.title}" (Full Duration: ${durLabel}, Month ${video.month || 1} • Week ${video.week || 1}).
DEPTH MODE: ${depth.label} (${depth.wordTarget}). ${depth.directive}
Use clean ## Markdown headings (each renders as a collapsible card) and clickable [MM:SS] or [H:MM:SS] timestamps:

## 🎯 Executive Thesis & Operational Architecture
Explain the core problem, why enterprise IT/SRE teams fail without these practices, and the end-to-end mental model.

## ⏱️ Complete Video Timeline Walkthrough ([00:00] → [${durLabel}])
Break the video into ${depth.milestones}. Include clickable [MM:SS] timestamps, thorough plain-English explanations, and concrete production examples.

## 📊 Core Concepts, Practices & Tradeoffs Matrix
Provide a clean Markdown comparison table contrasting the key frameworks, ITIL practices, or SRE tradeoffs taught here.

## ⚠️ Exam Traps & Production Misconceptions
List 5–7 critical traps (Common Wrong Assumption vs. Exact Correct Rule).

## ✅ Interactive Hands-On Practice Checklist
Provide 6–8 checkable items (- [ ] Action...) mapped to OpsCommand 360 labs (Part 41 KB, Part 43 Outage Sim, Part 44 ITIL Drills, Part 47 Automator).`
    },
    {
      id: 'interview',
      label: '🎯 Interview + 5-Pt Rubric',
      buildPrompt: (video, depth, durLabel) => `Design a Senior Technical Product Support / SRE Interview Prep Pack from "${video.title}" (${durLabel}).
DEPTH MODE: ${depth.label} (${depth.wordTarget}). ${depth.directive}
Use clean ## headings and clickable [MM:SS] video references:

## 🎤 3 Realistic Scenario Interview Questions
Include 3 progressively harder production scenarios (L2 Support, Senior SRE, Team Lead) with [MM:SS] ties.

## 📋 5-Point Hiring-Bar Grading Rubric
Markdown table: | Dimension (20 pts) | Weak / Reject Signal | Strong-Hire Signal |.

## 🏆 Complete STAR-Method Model Answers
Full Situation → Task → Action → Measurable Result model answers for the top 2 scenarios.

## ✅ Pre-Interview Drill Checklist
6 checkable self-review steps (- [ ] ...).`
    },
    {
      id: 'quiz',
      label: '⚡ 5-Question Active Quiz',
      isQuiz: true,
      buildPrompt: (video, _depth, durLabel) => `Generate exactly 5 high-yield multiple-choice active-recall questions (Bloom Level 2 realistic scenario style) spanning the ${durLabel} timeline of "${video.title}" (Month ${video.month || 1} • Week ${video.week || 1}).
Return ONLY valid raw JSON (no markdown code fences, no extra prose) matching this exact schema:
{"questions":[{"q":"Detailed scenario question text","timestamp":"MM:SS","options":["Option A","Option B","Option C","Option D"],"answerIndex":0,"rationale":"Thorough explanation of why the right option wins and the exact AXELOS/SRE trap in the distractors."}]}`
    },
    {
      id: 'runbook',
      label: '🛠️ Checkable Runbook & Guardrails',
      buildPrompt: (video, depth, durLabel) => `Convert "${video.title}" (${durLabel}) into an interactive, production-grade Support & SRE Operational Runbook.
DEPTH MODE: ${depth.label} (${depth.wordTarget}). ${depth.directive}
Use clean ## headings, clickable [MM:SS] references, and checkable (- [ ]) runbook steps:

## 🚨 Detection, Golden Signals & Triage Triggers
Concrete symptoms, SLI/SLO thresholds, and log signatures with [MM:SS] references.

## 🛠️ Interactive Step-by-Step Mitigation Checklist
8–12 checkable operational steps (- [ ] Step...) in strict execution order.

## 🔒 Preventative CAPA Guardrails Matrix
Markdown table covering Code/CI, Observability/Alerts, Change/CAB Governance, and KEDB Deflection.

## 📣 Track B Customer-Safe Executive Comms Templates
2 ready-to-send incident updates (Active Mitigation + Post-Resolution) with zero internal CLI commands or Jira keys.`
    },
    {
      id: 'traps',
      label: '⚠️ Exam Traps & Cram',
      buildPrompt: (video, depth, durLabel) => `Build a comprehensive ITIL v4 Foundation & SRE Exam Mastery Pack for "${video.title}" (${durLabel}, Month ${video.month || 1} • Week ${video.week || 1}).
DEPTH MODE: ${depth.label} (${depth.wordTarget}). ${depth.directive}
Use clean ## headings and clickable [MM:SS] timestamps:

## ⚠️ Top 8 AXELOS & SRE Wording Traps
Markdown table: | Exam Distractor / Trap | Why Candidates Pick It | Exact Winning Rule & [MM:SS] |.

## 📚 Verbatim-Grade Glossary (12+ Terms)
Define every core concept with a 1-line memory hook and real production example.

## 🧠 6 Rapid-Fire Recall Drills
Detailed Question → Answer breakdowns spanning the timeline.

## ✅ Final Pre-Exam Verification Checklist
6 checkable readiness items (- [ ] ...).`
    }
  ];

  /* ------------------------------------------------------------------------
     5. STATE & PER-VIDEO CACHE
     ------------------------------------------------------------------------ */
  let drawerEl = null;

  const ui = {
    activeVideoId: '',
    depthId: 'masterclass',
    activeGenId: 'brief',
    attachVideo: false,
    busy: false,
    ctrl: null,
    engine: '',
    latencyMs: 0,
    error: false,
    needsKey: false,
    outputText: '',
    quizItems: null,
    quizPicks: {},
    quizSubmitted: false,
    customDraft: '',
    lastCustomPrompt: ''
  };

  function loadCacheBag() {
    try { return JSON.parse(localStorage.getItem(LS_CACHE_KEY) || '{}'); } catch { return {}; }
  }

  function saveVideoOutputCache(videoId, patch) {
    if (!videoId) return;
    const bag = loadCacheBag();
    const keys = Object.keys(bag);
    if (keys.length > 25 && !bag[videoId]) delete bag[keys[0]];
    bag[videoId] = { ...(bag[videoId] || {}), ...patch, at: new Date().toISOString() };
    try { localStorage.setItem(LS_CACHE_KEY, JSON.stringify(bag)); } catch {}
  }

  function hydrateVideoState(video) {
    if (!video || ui.activeVideoId === video.id) return;
    try { ui.ctrl?.abort('VIDEO_SWITCHED'); } catch {}
    ui.ctrl = null;
    ui.busy = false;
    ui.activeVideoId = video.id;

    const cached = loadCacheBag()[video.id];
    if (cached) {
      ui.depthId = cached.depthId || ui.depthId || 'masterclass';
      ui.activeGenId = cached.activeGenId || 'brief';
      ui.outputText = cached.outputText || '';
      ui.engine = cached.engine || '';
      ui.latencyMs = cached.latencyMs || 0;
      ui.quizItems = Array.isArray(cached.quizItems) ? cached.quizItems : null;
    } else {
      ui.activeGenId = 'brief';
      ui.outputText = '';
      ui.engine = '';
      ui.latencyMs = 0;
      ui.quizItems = null;
    }
    ui.quizPicks = {};
    ui.quizSubmitted = false;
    ui.error = false;
    ui.needsKey = false;
  }

  /* ------------------------------------------------------------------------
     6. SCOPED STYLES (avc- prefix — MOBILE RESPONSIVE)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('avc-v30-styles')) return;
    document.getElementById('avc-v21-styles')?.remove();
    document.getElementById('avc-v2-styles')?.remove();
    const style = document.createElement('style');
    style.id = 'avc-v30-styles';
    style.textContent = `
      .avc-wrap { display: flex; flex-direction: column; gap: 11px; width: 100%; }
      .avc-depth-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px;
        padding: 8px 12px; border-radius: 11px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); font-size: 11.5px;
      }
      .avc-depth-pills { display: flex; flex-wrap: wrap; gap: 5px; }
      .avc-dpill {
        padding: 4px 10px; border-radius: 999px; border: 1px solid var(--border-strong);
        background: var(--bg-surface); color: var(--text-secondary);
        font-size: 11px; font-weight: 750; cursor: pointer; white-space: nowrap;
      }
      .avc-dpill:hover:not(:disabled) { border-color: var(--accent-primary); color: var(--text-primary); }
      .avc-dpill.active { background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff; border-color: transparent; }

      .avc-pills { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
      .avc-pill {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 7px 12px; border-radius: 10px;
        border: 1px solid var(--border-strong); background: var(--bg-surface);
        color: var(--text-primary); font-size: 12px; font-weight: 700;
        cursor: pointer; white-space: nowrap;
      }
      .avc-pill:hover:not(:disabled) { border-color: var(--accent-primary); }
      .avc-pill.active { background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff; border-color: transparent; }
      .avc-pill:disabled { opacity: 0.55; cursor: not-allowed; }

      .avc-stage {
        padding: 14px 16px; border-radius: 13px;
        background: var(--bg-elevated); border: 1px solid var(--border-subtle);
        min-height: 150px; max-height: 580px; overflow-y: auto;
        font-size: 12.8px; line-height: 1.62;
      }
      .avc-stage.error { border-color: rgba(244, 63, 94, 0.45); background: rgba(244, 63, 94, 0.06); }

      .avc-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
      .avc-btn {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 6px 11px; border-radius: 9px;
        border: 1px solid var(--border-strong); background: var(--bg-surface);
        color: var(--text-primary); font-size: 11.5px; font-weight: 700;
        cursor: pointer; white-space: nowrap;
      }
      .avc-btn:hover:not(:disabled) { border-color: var(--accent-primary); }
      .avc-btn.primary { background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff; border-color: transparent; }
      .avc-btn.ok { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .avc-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.48); color: var(--status-crit); }
      .avc-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .avc-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px;
        font-size: 10px; font-weight: 800; font-family: var(--font-mono); white-space: nowrap;
      }
      .avc-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .avc-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .avc-b-crit { background: rgba(244, 63, 94, 0.20); color: var(--status-crit); }

      .avc-input {
        flex: 1; min-width: 180px; box-sizing: border-box; padding: 8px 12px; border-radius: 10px;
        border: 1px solid var(--border-strong); background: var(--bg-input);
        color: var(--text-primary); font-size: 12.5px; outline: none;
      }
      .avc-input:focus { border-color: var(--accent-primary); }

      /* Interactive 5-Question Quiz */
      .avc-qcard { padding: 12px 14px; border-radius: 11px; background: var(--bg-surface); border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 7px; }
      .avc-opt { display: flex; align-items: flex-start; gap: 8px; width: 100%; text-align: left; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--border-subtle); background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; cursor: pointer; line-height: 1.48; }
      .avc-opt:hover:not(:disabled) { border-color: var(--accent-primary); }
      .avc-opt.picked { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.12); font-weight: 700; }
      .avc-opt.correct { border-color: var(--status-ok); background: rgba(16, 185, 129, 0.16); color: var(--status-ok); font-weight: 700; }
      .avc-opt.wrong { border-color: var(--status-crit); background: rgba(244, 63, 94, 0.14); color: var(--status-crit); }

      /* Fallback rich markdown styles */
      .avc-rich { display: flex; flex-direction: column; gap: 10px; }
      .avc-rcard { border-radius: 11px; background: var(--bg-surface); border: 1px solid var(--border-subtle); overflow: hidden; }
      .avc-rcard-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 9px 12px; background: rgba(14, 165, 233, 0.08); font-weight: 800; font-size: 13px; cursor: pointer; }
      .avc-rcard.collapsed .avc-rcard-body { display: none; }
      .avc-rcard-body { padding: 11px 13px; display: flex; flex-direction: column; gap: 7px; }
      .avc-p { margin: 0; }
      .avc-ul, .avc-ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 5px; }
      .avc-ts-pill { display: inline-flex; align-items: center; gap: 3px; padding: 1px 7px; margin: 0 2px; border-radius: 999px; border: 1px solid rgba(14, 165, 233, 0.45); background: rgba(14, 165, 233, 0.13); color: var(--accent-primary); font-family: var(--font-mono); font-size: 11px; font-weight: 800; cursor: pointer; }
      .avc-ts-pill:hover { background: var(--accent-primary); color: #fff; }
      .avc-chk { display: flex; align-items: flex-start; gap: 8px; padding: 7px 10px; border-radius: 8px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); cursor: pointer; }
      .avc-chk.done { opacity: 0.65; text-decoration: line-through; }
      .avc-icode { padding: 1px 5px; border-radius: 5px; background: rgba(148, 163, 184, 0.16); font-family: var(--font-mono); font-size: 0.9em; color: var(--accent-primary); }
      .avc-pre { margin: 0; padding: 10px 12px; border-radius: 9px; background: #070d19; color: #e2e8f0; font-family: var(--font-mono); font-size: 11.5px; overflow-x: auto; }
      .avc-tbl-wrap { overflow-x: auto; border-radius: 9px; border: 1px solid var(--border-subtle); }
      .avc-tbl { width: 100%; border-collapse: collapse; font-size: 12px; }
      .avc-tbl th { background: var(--bg-elevated); text-align: left; padding: 7px 9px; border-bottom: 2px solid var(--border-strong); }
      .avc-tbl td { padding: 6px 9px; border-bottom: 1px solid var(--border-subtle); vertical-align: top; }

      .avc-drawer-bg { position: fixed; inset: 0; z-index: 9993; background: rgba(2, 6, 23, 0.45); display: flex; justify-content: flex-end; }
      .avc-drawer { width: 100%; max-width: 540px; height: 100%; background: var(--bg-surface, #ffffff); color: var(--text-primary); border-left: 1px solid var(--border-strong); display: flex; flex-direction: column; overflow: hidden; }
      html[data-theme="dark"] .avc-drawer { background: #0b1220; }
      html[data-theme="light"] .avc-drawer { background: #f8fafc; }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     7. CONTEXT BUILDER, QUIZ PARSER & STREAMING AI CALLER
     ------------------------------------------------------------------------ */
  function buildVideoContextBlock(video) {
    if (!video) return 'No active video selected.';
    const syl = getSyl();
    const weekMeta = syl?.getWeek?.(video.week || 1);
    const durSec = parseDurationSec(video);
    const tr = getNotes()?.getTranscriptForVideo?.(video);
    const pid = window.OpsAI?.getConfig?.()?.activeProvider || 'gemini';
    const maxChars = pid === 'gemini' ? 60000 : 22000;

    const cuesText = tr?.cues?.length
      ? tr.cues.map((c) => `[${fmtTime(c.sec)}] ${c.text}`).join('\n').slice(0, maxChars)
      : '';
    const chapters = Array.isArray(video.chapters) && video.chapters.length
      ? video.chapters.map((c) => `- [${fmtTime(c.timeSec ?? c.sec ?? c.time ?? 0)}] ${c.title || c.label || ''}`).join('\n')
      : '';

    return [
      `VIDEO TITLE: "${video.title}"`,
      `CHANNEL: ${video.channel || 'Academy'} | FULL DURATION: ${fmtTime(durSec)} (${Math.round(durSec / 60)} min) | LEVEL: ${video.level || 'Intermediate'} | ROADMAP: Month ${video.month || 1} • Week ${video.week || 1}${weekMeta?.title ? ` (${weekMeta.title})` : ''}`,
      chapters ? `CHAPTERS:\n${chapters}` : '',
      cuesText ? `TRANSCRIPT / STUDY CUES (${tr.isCustom ? `Full Captured — ${tr.cues.length} cues` : `Guided Cues — ${tr.cues.length} cues`}):\n${cuesText}` : ''
    ].filter(Boolean).join('\n\n');
  }

  function tryParseQuizJson(raw) {
    try {
      const cleaned = String(raw || '').replace(/```json|```/gi, '').trim();
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start < 0 || end <= start) return null;
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      const arr = Array.isArray(parsed?.questions) ? parsed.questions : Array.isArray(parsed) ? parsed : null;
      if (!arr || !arr.length) return null;
      const valid = arr
        .filter((x) => x?.q && Array.isArray(x.options) && x.options.length >= 2)
        .map((x) => ({
          q: String(x.q),
          timestamp: x.timestamp ? String(x.timestamp) : '',
          options: x.options.map((o) => String(o)),
          answerIndex: Math.min(Math.max(0, Number(x.answerIndex || 0)), x.options.length - 1),
          rationale: String(x.rationale || 'Review the core concept for this module.')
        }))
        .slice(0, 6);
      return valid.length ? valid : null;
    } catch {
      return null;
    }
  }

  async function askCopilot(question, video, opts = {}) {
    const t0 = performance.now();
    const ctxBlock = buildVideoContextBlock(video);
    const tr = getNotes()?.getTranscriptForVideo?.(video);
    const useVideo = Boolean(opts.attachVideo && !tr?.isCustom && window.OpsAI?.hasGeminiKey?.());
    const ytUrl = useVideo ? getYouTubeWatchUrl(video) : '';
    const durSec = parseDurationSec(video);
    const vMeta = ytUrl && durSec > 2400 ? { startOffset: 0, endOffset: 2400 } : null;

    const systemPrompt = `You are a Staff SRE & ITIL v4 Master Instructor powering OpsCommand 360. Ground your response in the active video context below. Use clean ## Markdown headings, clickable [MM:SS] timestamps, Markdown comparison tables, and checkable checklists (- [ ]) when teaching or writing runbooks.`;
    const prompt = `${ctxBlock}\n\nUSER REQUEST:\n${String(question || '').trim()}`;

    if (!window.OpsAI?.stream && !window.OpsAI?.ask) {
      return { ok: false, error: true, engine: 'ROUTER_MISSING', latencyMs: 1, text: '⚠️ Part 03 AI Router (window.OpsAI) is not loaded.' };
    }

    const fn = window.OpsAI.stream || window.OpsAI.ask;
    const res = await fn({
      task: 'study_tutor',
      systemPrompt,
      prompt,
      youtubeUrl: ytUrl,
      videoMetadata: vMeta,
      maxTokens: opts.maxTokens || getSafeMaxTokens(Boolean(ytUrl), opts.depthId || ui.depthId),
      timeoutMs: ytUrl ? 75000 : 45000,
      signal: opts.signal || null,
      bypassCache: Boolean(opts.bypassCache),
      onChunk: opts.onChunk || null
    });
    return { ...res, latencyMs: res.latencyMs || Math.max(1, Math.round(performance.now() - t0)) };
  }

  async function runGenerator(genId, video, rerender, customPrompt = '') {
    try { ui.ctrl?.abort('SUPERSEDED'); } catch {}
    const myCtrl = new AbortController();
    const targetVideoId = video?.id;
    ui.ctrl = myCtrl;

    const gen = GENERATORS.find((g) => g.id === genId);
    const depth = DEPTH_MODES[ui.depthId] || DEPTH_MODES.masterclass;
    const durLabel = fmtTime(parseDurationSec(video));

    ui.activeGenId = customPrompt ? 'custom' : (gen?.id || 'brief');
    ui.busy = true;
    ui.error = false;
    ui.needsKey = false;
    ui.quizItems = null;
    ui.quizPicks = {};
    ui.quizSubmitted = false;
    ui.engine = 'STREAMING…';
    ui.outputText = gen?.isQuiz
      ? 'Generating 5 interactive ITIL v4 / SRE scenario questions…'
      : `Streaming ${depth.label}…`;
    rerender();

    const prompt = customPrompt
      ? `${customPrompt}\n\nDEPTH: ${depth.label} (${depth.wordTarget}). Use ## Markdown headings, clickable [MM:SS] timestamps, and concrete production examples.`
      : gen.buildPrompt(video, depth, durLabel);

    let lastPaint = 0;
    const res = await askCopilot(prompt, video, {
      depthId: ui.depthId,
      attachVideo: ui.attachVideo,
      signal: myCtrl.signal,
      bypassCache: true,
      onChunk: gen?.isQuiz
        ? null
        : (_delta, full) => {
            if (myCtrl.signal.aborted || ui.ctrl !== myCtrl || ui.currentVideoId !== targetVideoId) return;
            ui.outputText = full;
            const now = performance.now();
            if (now - lastPaint > 220) {
              lastPaint = now;
              const stageBody = document.getElementById('avcStageBody');
              if (stageBody) {
                stageBody.style.whiteSpace = 'pre-wrap';
                stageBody.textContent = full;
              }
            }
          }
    });

    if (myCtrl.signal.aborted) return;
    if (ui.ctrl === myCtrl) {
      ui.busy = false;
      ui.ctrl = null;
    }

    let formattedOutput = res.ok ? res.text : formatCleanError(res.text);
    let parsedQuiz = null;
    if (res.ok && gen?.isQuiz) {
      parsedQuiz = tryParseQuizJson(res.text);
      if (parsedQuiz) {
        formattedOutput = parsedQuiz.map((q, i) =>
          `Q${i + 1}${q.timestamp ? ` [${q.timestamp}]` : ''}: ${q.q}\n` +
          q.options.map((o, oi) => `  ${String.fromCharCode(65 + oi)}) ${o}`).join('\n') +
          `\nAnswer: ${String.fromCharCode(65 + q.answerIndex)} — ${q.rationale}`
        ).join('\n\n');
      }
    }

    if (res.ok) {
      saveVideoOutputCache(targetVideoId, {
        depthId: ui.depthId,
        activeGenId: ui.activeGenId,
        outputText: formattedOutput,
        quizItems: parsedQuiz,
        engine: res.engine || 'LIVE AI',
        latencyMs: res.latencyMs || 0
      });
    }

    if (ui.currentVideoId && ui.currentVideoId !== targetVideoId) return;
    ui.engine = res.engine || 'LIVE AI';
    ui.latencyMs = res.latencyMs || 0;
    ui.error = !res.ok;
    ui.needsKey = res.engine === 'NO_API_KEY' || res.engine === 'OFFLINE_LOCKED';
    ui.quizItems = parsedQuiz;
    ui.outputText = formattedOutput;
    rerender();
  }

  /* ------------------------------------------------------------------------
     8. SYNCHRONOUS LEGACY QUIZ FALLBACK (BACKWARD COMPATIBLE)
     ------------------------------------------------------------------------ */
  function generateQuiz({ video = null, month = 1, week = 1 } = {}) {
    const title = video?.title || `Month ${month} • Week ${week} ITIL v4 & SRE`;
    return [
      {
        q: `In the context of "${title}", what is the primary objective of ITIL v4 Incident Management?`,
        timestamp: '00:00',
        options: [
          'Restore normal service operation as quickly as possible with minimal business impact',
          'Permanently eliminate the underlying root cause before restoring service',
          'Approve all Standard Changes through the weekly CAB meeting',
          'Replace the Service Desk with autonomous chat bots'
        ],
        answerIndex: 0,
        rationale: 'Incident Management focuses on rapid restoration (workarounds are encouraged); root-cause elimination belongs to Problem Management.'
      },
      {
        q: `When applying SRE reliability practices tied to "${title}", what happens when a Tier-0 service exhausts its monthly SLO Error Budget?`,
        timestamp: '02:00',
        options: [
          'Ship more customer-facing features to recover revenue',
          'Pause non-critical feature releases and shift engineering focus to reliability work',
          'Raise the SLA target from 99.9% to 99.999%',
          'Silence P0/P1 pager alerts until next month'
        ],
        answerIndex: 1,
        rationale: 'Error budgets align Product and SRE: exhausting the budget triggers a feature freeze until stability is restored.'
      },
      {
        q: `During an active P0 customer outage related to "${title}", which update belongs in Customer-Safe (Track B) communications?`,
        timestamp: '04:00',
        options: [
          'Internal kubectl rollback command and Jira ENG-4419 ticket link',
          'Raw HikariCP pool stack trace with internal cluster IP addresses',
          'Calm confirmation of active mitigation, data safety posture, and explicit next-update ETA',
          'Deflecting blame onto a third-party vendor without giving an ETA'
        ],
        answerIndex: 2,
        rationale: 'Track B customer updates confirm ownership, mitigation progress, data safety, and a concrete next ETA while scrubbing internal infrastructure details.'
      }
    ];
  }

  /* ------------------------------------------------------------------------
     9. MAIN RENDERER: AI VIDEO COPILOT TAB
     ------------------------------------------------------------------------ */
  function renderCopilotTab(container, video, callbacks = {}) {
    if (!container) return;
    injectStyles();

    if (!video) {
      container.innerHTML = `<div class="avc-stage" style="text-align:center;color:var(--text-muted);">Select a video from the playlist to activate the AI Video Copilot.</div>`;
      return;
    }

    ui.currentVideoId = video.id;
    hydrateVideoState(video);
    const rerender = () => renderCopilotTab(container, video, callbacks);
    const weekTag = video.week ? ` (W${video.week})` : '';
    const durLabel = fmtTime(parseDurationSec(video));
    const tr = getNotes()?.getTranscriptForVideo?.(video);

    container.innerHTML = `
      <div class="avc-wrap">
        <div class="avc-depth-bar">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <strong style="font-size:11px;color:var(--text-secondary);letter-spacing:0.04em;">DEPTH:</strong>
            <div class="avc-depth-pills">
              ${Object.values(DEPTH_MODES).map((d) => `
                <button type="button" class="avc-dpill ${ui.depthId === d.id ? 'active' : ''}" data-avc-depth="${d.id}" ${ui.busy ? 'disabled' : ''}>
                  ${esc(d.short)}
                </button>
              `).join('')}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="avc-badge avc-b-info">⏱️ ${esc(durLabel)}</span>
            <span class="avc-badge ${tr?.isCustom ? 'avc-b-ok' : 'avc-b-info'}">
              ${tr?.isCustom ? `✓ ${tr.cues.length} Cues Grounded` : `Guided (${tr?.cues?.length || 0} Cues)`}
            </span>
          </div>
        </div>

        <div class="avc-pills">
          ${GENERATORS.map((g) => `
            <button type="button" class="avc-pill ${ui.activeGenId === g.id ? 'active' : ''}" data-avc-gen="${g.id}" ${ui.busy ? 'disabled' : ''}>
              ${esc(g.id === 'traps' ? `⚠️ Exam Traps${weekTag}` : g.label)}
            </button>
          `).join('')}
          ${ui.busy ? `<button type="button" class="avc-btn danger" id="avcCancelBtn">⏹ Cancel</button>` : ''}
          ${ui.engine ? `<span class="avc-badge ${ui.error ? 'avc-b-crit' : 'avc-b-info'}" style="margin-left:auto;">${esc(ui.engine)}${ui.latencyMs ? ` • ${ui.latencyMs}ms` : ''}</span>` : ''}
        </div>

        ${!tr?.isCustom ? `
          <label style="display:inline-flex;align-items:center;gap:7px;font-size:11.5px;color:var(--text-secondary);cursor:pointer;">
            <input type="checkbox" id="avcAttachVideoChk" ${ui.attachVideo ? 'checked' : ''} />
            <span>🎬 Experimental: Attach raw YouTube video stream to Gemini (slower on 1h+ videos; leave off for fast reliable output)</span>
          </label>
        ` : ''}

        <div class="avc-stage ${ui.error ? 'error' : ''}">
          ${ui.quizItems && !ui.busy
            ? renderInteractiveQuizHtml()
            : `<div id="avcStageBody"></div>`}
        </div>

        <div class="avc-foot">
          <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
            <button type="button" class="avc-btn ok" id="avcSaveNoteBtn" ${!ui.outputText || ui.busy || ui.error ? 'disabled' : ''}>📌 Save to Video Notes</button>
            <button type="button" class="avc-btn" id="avcCopyBtn" ${!ui.outputText ? 'disabled' : ''}>📋 Copy Markdown</button>
            ${!ui.busy && (ui.outputText || ui.error) ? `<button type="button" class="avc-btn" id="avcRetryBtn">↻ Try Again</button>` : ''}
            ${ui.needsKey ? `<button type="button" class="avc-btn primary" id="avcByokBtn">🔑 Open BYOK Setup</button>` : ''}
          </div>
          <button type="button" class="avc-btn primary" id="avcDiscussBtn">💬 Discuss in AI Copilot [Alt+A] →</button>
        </div>

        <div style="display:flex;gap:7px;flex-wrap:wrap;">
          <input type="text" id="avcCustomInp" class="avc-input" value="${esc(ui.customDraft)}" placeholder='Ask a follow-up about "${esc(video.title.slice(0, 44))}..."' ${ui.busy ? 'disabled' : ''} />
          ${ui.busy
            ? `<button type="button" class="avc-btn danger" id="avcCancelCustomBtn">⏹ Cancel</button>`
            : `<button type="button" class="avc-btn primary" id="avcAskCustomBtn">⚡ Ask Video</button>`}
        </div>
      </div>
    `;

    // Render interactive rich content once complete; plain smooth stream while busy
    if (!(ui.quizItems && !ui.busy)) {
      const stageBody = container.querySelector('#avcStageBody');
      if (stageBody) {
        if (ui.outputText && !ui.busy) {
          stageBody.style.whiteSpace = 'normal';
          renderRichContent(stageBody, ui.outputText, video);
        } else if (ui.busy) {
          stageBody.style.whiteSpace = 'pre-wrap';
          stageBody.textContent = ui.outputText;
        } else {
          stageBody.innerHTML = `<span style="color:var(--text-muted);">Ready for <strong>${esc(video.title)}</strong> (${esc(durLabel)}). Pick your depth above and click <strong>✨ Timeline Master Brief</strong>, <strong>⚡ 5-Question Active Quiz</strong>, or <strong>🛠️ Checkable Runbook</strong>.</span>`;
        }
      }
    }

    wireTabEvents(container, video, callbacks, rerender);
  }

  function renderInteractiveQuizHtml() {
    const items = ui.quizItems || [];
    const answered = Object.keys(ui.quizPicks).length;
    const correctCount = items.reduce((acc, q, idx) => acc + (ui.quizPicks[idx] === q.answerIndex ? 1 : 0), 0);

    return `
      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong style="font-size:13px;">⚡ ${items.length}-Question Active Recall Quiz (${answered}/${items.length} answered)</strong>
          ${ui.quizSubmitted
            ? `<span class="avc-badge ${correctCount >= Math.ceil(items.length * 0.7) ? 'avc-b-ok' : 'avc-b-crit'}">SCORE: ${correctCount}/${items.length} (${Math.round((correctCount / items.length) * 100)}%)</span>`
            : `<button type="button" class="avc-btn primary" id="avcGradeQuizBtn" ${answered < items.length ? 'disabled' : ''}>✓ Check Answers</button>`}
        </div>

        ${items.map((q, qi) => {
          const picked = ui.quizPicks[qi];
          const tsSec = q.timestamp ? parseTsToSec(q.timestamp) : null;
          return `
            <div class="avc-qcard">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <strong style="font-size:12.5px;line-height:1.48;">Q${qi + 1}. ${esc(q.q)}</strong>
                ${q.timestamp ? `<button type="button" class="avc-ts-pill" data-avc-qseek="${tsSec ?? 0}" title="Jump to ${esc(q.timestamp)}">▶ ${esc(q.timestamp)}</button>` : ''}
              </div>
              <div style="display:flex;flex-direction:column;gap:5px;">
                ${q.options.map((opt, oi) => {
                  let cls = 'avc-opt';
                  if (ui.quizSubmitted) {
                    if (oi === q.answerIndex) cls += ' correct';
                    else if (picked === oi) cls += ' wrong';
                  } else if (picked === oi) {
                    cls += ' picked';
                  }
                  return `
                    <button type="button" class="${cls}" data-q-idx="${qi}" data-o-idx="${oi}" ${ui.quizSubmitted ? 'disabled' : ''}>
                      <span style="font-family:var(--font-mono);font-weight:800;">${String.fromCharCode(65 + oi)}.</span>
                      <span>${esc(opt)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${ui.quizSubmitted ? `
                <div style="padding:8px 10px;border-radius:8px;background:rgba(14,165,233,0.09);font-size:11.8px;line-height:1.48;">
                  <strong>Rationale:</strong> ${esc(q.rationale)}
                </div>
              ` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function wireTabEvents(container, video, callbacks, rerender) {
    const q = (id) => container.querySelector(`#${id}`);

    container.querySelectorAll('[data-avc-depth]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.depthId = btn.dataset.avcDepth; rerender(); });
    });

    q('avcAttachVideoChk')?.addEventListener('change', (e) => { ui.attachVideo = e.target.checked; });

    container.querySelectorAll('[data-avc-gen]').forEach((btn) => {
      btn.addEventListener('click', () => runGenerator(btn.dataset.avcGen, video, rerender));
    });

    const doCancel = () => { try { ui.ctrl?.abort('USER_CANCELLED'); } catch {} };
    q('avcCancelBtn')?.addEventListener('click', doCancel);
    q('avcCancelCustomBtn')?.addEventListener('click', doCancel);

    q('avcRetryBtn')?.addEventListener('click', () => {
      if (ui.activeGenId === 'custom' && ui.lastCustomPrompt) {
        runGenerator('custom', video, rerender, ui.lastCustomPrompt);
      } else {
        runGenerator(ui.activeGenId || 'brief', video, rerender);
      }
    });

    q('avcSaveNoteBtn')?.addEventListener('click', () => {
      if (!ui.outputText) return;
      const sec = Math.floor(getPlayer()?.getCurrentTime?.() || 0);
      const genLabel = GENERATORS.find((g) => g.id === ui.activeGenId)?.label || 'AI Video Copilot';
      safeAddNote(video.id, sec, `[${genLabel}]\n${ui.outputText.slice(0, 4000)}`);
      callbacks.onNotify?.(`📌 Saved "${genLabel}" to Video Notes!`);
      const btn = q('avcSaveNoteBtn');
      if (btn) btn.textContent = '✓ Saved!';
    });

    q('avcCopyBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.outputText);
      callbacks.onNotify?.('📋 Copied AI Video Copilot Markdown.');
    });

    q('avcByokBtn')?.addEventListener('click', () => window.OpsCopilot?.openTab?.('byok'));

    q('avcDiscussBtn')?.addEventListener('click', () => {
      const starter = ui.outputText && !ui.error
        ? `Let us go deeper on "${video.title}". Based on this study guide, quiz me with 1 tough production SRE scenario:\n\n${ui.outputText.slice(0, 600)}`
        : `I am studying "${video.title}". Give me a deep plain-English walkthrough and 1 tough interview scenario.`;
      if (window.OpsCopilot?.open) window.OpsCopilot.open(starter, 'tutor');
      else openDrawer({ video });
    });

    // Interactive quiz clicks & timestamp jumps
    container.querySelectorAll('[data-q-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (ui.quizSubmitted) return;
        ui.quizPicks[Number(btn.dataset.qIdx)] = Number(btn.dataset.oIdx);
        rerender();
      });
    });
    container.querySelectorAll('[data-avc-qseek]').forEach((btn) => {
      btn.addEventListener('click', () => getPlayer()?.seekTo?.(Number(btn.dataset.avcQseek)));
    });
    q('avcGradeQuizBtn')?.addEventListener('click', () => { ui.quizSubmitted = true; rerender(); });

    // Custom follow-up bar
    q('avcCustomInp')?.addEventListener('input', (e) => { ui.customDraft = e.target.value; });
    const askCustom = () => {
      const txt = (q('avcCustomInp')?.value || ui.customDraft).trim();
      if (!txt || ui.busy) return;
      ui.lastCustomPrompt = txt;
      ui.customDraft = '';
      runGenerator('custom', video, rerender, txt);
    };
    q('avcAskCustomBtn')?.addEventListener('click', askCustom);
    q('avcCustomInp')?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); askCustom(); } });
  }

  /* ------------------------------------------------------------------------
     10. BACKWARD-COMPATIBLE DRAWER & PUBLIC API
     ------------------------------------------------------------------------ */
  function closeDrawer() {
    if (drawerEl) {
      drawerEl.remove();
      drawerEl = null;
    }
  }

  function openDrawer(opts = {}) {
    if (window.OpsCopilot?.open && !opts.forceLegacyDrawer) {
      const vid = opts.video || getPlayer()?.getActiveVideo?.();
      const seed = opts.prompt || (vid ? `Help me master "${vid.title}" (Month ${vid.month || 1} • Week ${vid.week || 1}).` : '');
      window.OpsCopilot.open(seed, opts.tab || 'tutor');
      return;
    }
    closeDrawer();
    injectStyles();
    const video = opts.video || getPlayer()?.getActiveVideo?.();
    drawerEl = document.createElement('div');
    drawerEl.className = 'avc-drawer-bg';
    drawerEl.addEventListener('click', (e) => { if (e.target === drawerEl) closeDrawer(); });
    drawerEl.innerHTML = `
      <aside class="avc-drawer" role="dialog" aria-label="AI Video Tutor">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:13px 16px;background:var(--bg-elevated);border-bottom:1px solid var(--border-subtle);">
          <strong>🤖 AI Video Tutor</strong>
          <button type="button" class="avc-btn primary" id="avcDrClose">✕</button>
        </div>
        <div id="avcDrBody" style="flex:1;overflow-y:auto;padding:14px;"></div>
      </aside>
    `;
    document.body.appendChild(drawerEl);
    drawerEl.querySelector('#avcDrClose')?.addEventListener('click', closeDrawer);
    renderCopilotTab(drawerEl.querySelector('#avcDrBody'), video, {});
  }

  window.OpsAcadTutor = {
    version: '3.0-clean-copilot',
    renderCopilotTab,
    openDrawer,
    closeDrawer,
    askCopilot,
    generateQuiz
  };
})();