/* ==========================================================================
   PART 03 (v2.3): OpsCommand 360 — Real Free-Tier AI Router
   Fixes:
     - Clean plain HTTPS endpoints + runtime cleanUrl() guard (kills HTTP 501)
     - Supports up to 50,000 output tokens on Gemini, auto-clamps Groq to 8,192
     - Native Gemini YouTube video support + Groq auto-failover + OpsRichRender
   File: js/itil-ai-router.js
   Exposes: window.OpsAI, window.OpsRichRender
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => Number(m.part) === 3)?.id) ||
    'itil-ai-router';

  const LS_CFG_KEY = 'ops360_ai_router_cfg_v1';
  const LS_LEDGER_KEY = 'ops360_ai_router_ledger_v2';
  const LS_CACHE_KEY = 'ops360_ai_router_cache_v2';
  const LS_MODELS_KEY = 'ops360_ai_live_models_v2';
  const REQUEST_TIMEOUT_MS = 35000;
  const VIDEO_TIMEOUT_MS = 85000;

  function cleanUrl(u) {
    return String(u || '').trim().replace(/^\[([^\]]+)\]\([^)]+\)$/, '$1').trim();
  }

  /* ------------------------------------------------------------------------
     1. INTERACTIVE RICH STUDY RENDERER (window.OpsRichRender)
     ------------------------------------------------------------------------ */
  function injectRichStyles() {
    if (document.getElementById('ops-rich-render-css')) return;
    const style = document.createElement('style');
    style.id = 'ops-rich-render-css';
    style.textContent = `
      .orr-root { display: flex; flex-direction: column; gap: 11px; font-size: 13px; line-height: 1.65; color: var(--text-primary); }
      .orr-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 7px 10px; border-radius: 10px; background: var(--bg-surface); border: 1px solid var(--border-subtle); font-size: 11px; }
      .orr-tbtn { padding: 3px 9px; border-radius: 7px; border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary); font-size: 11px; font-weight: 700; cursor: pointer; }
      .orr-tbtn:hover { border-color: var(--accent-primary); color: var(--accent-primary); }
      .orr-card { border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); overflow: hidden; box-shadow: 0 2px 8px rgba(2, 6, 23, 0.04); }
      .orr-card-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 13px; background: rgba(14, 165, 233, 0.07); border-bottom: 1px solid var(--border-subtle); cursor: pointer; user-select: none; }
      .orr-card.collapsed .orr-card-head { border-bottom-color: transparent; }
      .orr-card.collapsed .orr-card-body { display: none; }
      .orr-card-title { font-weight: 800; font-size: 13.5px; display: flex; align-items: center; gap: 7px; min-width: 0; }
      .orr-chev { font-family: var(--font-mono); font-size: 11px; color: var(--accent-primary); transition: transform 180ms ease; display: inline-block; }
      .orr-card.collapsed .orr-chev { transform: rotate(-90deg); }
      .orr-card-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
      .orr-p { margin: 0; }
      .orr-ul, .orr-ol { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 6px; }
      .orr-li { line-height: 1.62; }
      .orr-ts { display: inline-flex; align-items: center; gap: 3px; padding: 1px 7px; margin: 0 2px; border-radius: 999px; border: 1px solid rgba(14, 165, 233, 0.45); background: rgba(14, 165, 233, 0.13); color: var(--accent-primary, #0284c7); font-family: var(--font-mono); font-size: 11px; font-weight: 800; cursor: pointer; vertical-align: baseline; }
      .orr-ts:hover { background: var(--accent-primary, #0284c7); color: #fff; }
      .orr-check-row { display: flex; align-items: flex-start; gap: 8px; padding: 7px 10px; border-radius: 9px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); cursor: pointer; }
      .orr-check-row:hover { border-color: var(--accent-primary); }
      .orr-check-row input { margin-top: 3px; accent-color: var(--status-ok, #10b981); cursor: pointer; }
      .orr-check-row.done { opacity: 0.68; text-decoration: line-through; border-color: rgba(16, 185, 129, 0.4); }
      .orr-quote { padding: 9px 13px; border-radius: 9px; background: rgba(99, 102, 241, 0.08); border-left: 3.5px solid #6366f1; font-size: 12.5px; }
      .orr-code-wrap { position: relative; border-radius: 10px; overflow: hidden; border: 1px solid rgba(56, 189, 248, 0.25); }
      .orr-code { margin: 0; padding: 11px 13px; background: #070d19; color: #e2e8f0; font-family: var(--font-mono); font-size: 11.5px; overflow-x: auto; line-height: 1.52; }
      .orr-code-copy { position: absolute; top: 6px; right: 6px; padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(148, 163, 184, 0.35); background: rgba(15, 23, 42, 0.88); color: #e2e8f0; font-size: 10.5px; font-weight: 700; cursor: pointer; }
      .orr-inline-code { padding: 1px 5px; border-radius: 5px; background: rgba(148, 163, 184, 0.16); font-family: var(--font-mono); font-size: 0.9em; color: var(--accent-primary); }
      .orr-table-wrap { overflow-x: auto; border-radius: 10px; border: 1px solid var(--border-subtle); }
      .orr-table { width: 100%; border-collapse: collapse; font-size: 12px; }
      .orr-table th { background: var(--bg-elevated); text-align: left; padding: 8px 10px; border-bottom: 2px solid var(--border-strong); font-weight: 800; }
      .orr-table td { padding: 7px 10px; border-bottom: 1px solid var(--border-subtle); vertical-align: top; }
    `;
    document.head.appendChild(style);
  }

  function escHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function tsToSeconds(ts) {
    const parts = String(ts || '').trim().split(':').map((n) => parseInt(n, 10));
    if (parts.some((n) => Number.isNaN(n))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function formatInlineRich(rawEscaped) {
    const codeTokens = [];
    let s = rawEscaped.replace(/`([^`]+)`/g, (_, inner) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code class="orr-inline-code">${inner}</code>`);
      return `\u0000CODE_${idx}\u0000`;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/[\[(](\d{1,2}:\d{2}(?::\d{2})?)(?:\s*[-–—]\s*(\d{1,2}:\d{2}(?::\d{2})?))?[\])]/g, (_, startTs, endTs) => {
      const sec = tsToSeconds(startTs);
      const label = endTs ? `${startTs}–${endTs}` : startTs;
      return `<button type="button" class="orr-ts" data-orr-seek="${sec}" title="Jump video to ${startTs}">▶ ${label}</button>`;
    });
    return s.replace(/\u0000CODE_(\d+)\u0000/g, (_, i) => codeTokens[Number(i)] || '');
  }

  function renderBlockLines(lines) {
    const html = [];
    let i = 0;
    while (i < lines.length) {
      const trimmed = lines[i].trim();
      if (!trimmed) { i++; continue; }

      if (trimmed.startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) { codeLines.push(lines[i]); i++; }
        i++;
        html.push(`<div class="orr-code-wrap"><button type="button" class="orr-code-copy" data-orr-copy-code="1">📋 Copy</button><pre class="orr-code">${escHtml(codeLines.join('\n'))}</pre></div>`);
        continue;
      }

      if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
        const parseCells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => formatInlineRich(escHtml(c.trim())));
        const headers = parseCells(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(parseCells(lines[i])); i++; }
        html.push(`<div class="orr-table-wrap"><table class="orr-table"><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }

      if (trimmed.startsWith('&gt;') || trimmed.startsWith('>')) {
        const qLines = [];
        while (i < lines.length && (lines[i].trim().startsWith('>') || lines[i].trim().startsWith('&gt;'))) {
          qLines.push(lines[i].trim().replace(/^(?:&gt;|>)\s?/, ''));
          i++;
        }
        html.push(`<div class="orr-quote">${formatInlineRich(escHtml(qLines.join(' ')))}</div>`);
        continue;
      }

      if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
          const m = lines[i].trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
          items.push({ checked: m[1].toLowerCase() === 'x', text: m[2] });
          i++;
        }
        html.push(items.map((it) => `<label class="orr-check-row ${it.checked ? 'done' : ''}"><input type="checkbox" data-orr-chk="1" ${it.checked ? 'checked' : ''} /><span>${formatInlineRich(escHtml(it.text))}</span></label>`).join(''));
        continue;
      }

      if (/^[-*•]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^[-*•]\s+/, '')); i++; }
        html.push(`<ul class="orr-ul">${items.map((t) => `<li class="orr-li">${formatInlineRich(escHtml(t))}</li>`).join('')}</ul>`);
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) { items.push(lines[i].trim().replace(/^\d+\.\s+/, '')); i++; }
        html.push(`<ol class="orr-ol">${items.map((t) => `<li class="orr-li">${formatInlineRich(escHtml(t))}</li>`).join('')}</ol>`);
        continue;
      }

      if (/^#{3,6}\s+/.test(trimmed)) {
        const cleanTitle = trimmed.replace(/^#{3,6}\s+/, '').replace(/^\*\*|\*\*$/g, '');
        html.push(`<div style="font-weight:800;font-size:13px;color:var(--accent-primary);margin-top:4px;">${formatInlineRich(escHtml(cleanTitle))}</div>`);
        i++;
        continue;
      }

      if (/^---+$/.test(trimmed)) {
        html.push(`<hr style="border:none;border-top:1px solid var(--border-subtle);margin:4px 0;" />`);
        i++;
        continue;
      }

      const pLines = [];
      while (i < lines.length && lines[i].trim() && !/^(?:#{1,6}\s|[-*•]\s|\d+\.\s|>|\||```|---+$)/.test(lines[i].trim())) {
        pLines.push(lines[i].trim());
        i++;
      }
      html.push(`<p class="orr-p">${formatInlineRich(escHtml(pLines.join(' ')))}</p>`);
    }
    return html.join('');
  }

  function renderRichInto(container, markdownText, opts = {}) {
    if (!container) return;
    injectRichStyles();
    const raw = String(markdownText || '').replace(/\r\n/g, '\n').trim();
    if (!raw) { container.innerHTML = ''; return; }

    const lines = raw.split('\n');
    const sections = [];
    let curSec = { title: '', lines: [] };
    let inFence = false;
    lines.forEach((ln) => {
      const trimmed = ln.trim();
      if (trimmed.startsWith('```')) inFence = !inFence;
      const m = !inFence ? trimmed.match(/^#{1,4}\s+(.*)$/) : null;
      if (m) {
        if (curSec.title || curSec.lines.some((x) => x.trim())) sections.push(curSec);
        curSec = { title: m[1].replace(/^\*\*|\*\*$/g, '').trim(), lines: [] };
      } else {
        curSec.lines.push(ln);
      }
    });
    if (curSec.title || curSec.lines.some((x) => x.trim())) sections.push(curSec);

    const hasCards = sections.filter((s) => s.title).length >= 2;
    const tsCount = (raw.match(/[\[(]\d{1,2}:\d{2}(?::\d{2})?[\])]/g) || []).length;
    const wordCount = raw.split(/\s+/).filter(Boolean).length;

    let inner = '';
    if (hasCards) {
      inner += `
        <div class="orr-toolbar">
          <span style="color:var(--text-secondary);font-family:var(--font-mono);">
            <strong>${sections.filter((s) => s.title).length}</strong> sections &bull; <strong>${wordCount}</strong> words${tsCount ? ` &bull; <strong style="color:var(--accent-primary);">${tsCount}</strong> clickable timestamps` : ''}
          </span>
          <div style="display:flex;gap:5px;">
            <button type="button" class="orr-tbtn" data-orr-exp-all="1">Expand All</button>
            <button type="button" class="orr-tbtn" data-orr-col-all="1">Collapse All</button>
          </div>
        </div>
      `;
      sections.forEach((sec, idx) => {
        const bodyHtml = renderBlockLines(sec.lines);
        if (!sec.title) { if (bodyHtml) inner += `<div style="padding:4px 2px;">${bodyHtml}</div>`; return; }
        const plainSecText = `${sec.title}\n${sec.lines.join('\n').trim()}`;
        inner += `
          <section class="orr-card" data-orr-sec="${idx}">
            <div class="orr-card-head" data-orr-toggle="${idx}">
              <span class="orr-card-title"><span class="orr-chev">▾</span><span>${formatInlineRich(escHtml(sec.title))}</span></span>
              ${opts.onStampNote ? `<button type="button" class="orr-tbtn" data-orr-stamp="${idx}" title="Save section to Video Notes">📌 Save</button>` : ''}
            </div>
            <div class="orr-card-body">${bodyHtml}</div>
            <template data-orr-raw="${idx}">${escHtml(plainSecText)}</template>
          </section>
        `;
      });
    } else {
      inner = renderBlockLines(lines);
    }

    container.innerHTML = `<div class="orr-root">${inner}</div>`;

    container.querySelectorAll('[data-orr-seek]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sec = Number(btn.dataset.orrSeek);
        if (typeof opts.onSeek === 'function') opts.onSeek(sec);
        else window.OpsAcadPlayer?.seekTo?.(sec);
      });
    });
    container.querySelectorAll('[data-orr-toggle]').forEach((head) => {
      head.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        head.closest('.orr-card')?.classList.toggle('collapsed');
      });
    });
    container.querySelector('[data-orr-exp-all]')?.addEventListener('click', () => container.querySelectorAll('.orr-card').forEach((c) => c.classList.remove('collapsed')));
    container.querySelector('[data-orr-col-all]')?.addEventListener('click', () => container.querySelectorAll('.orr-card').forEach((c) => c.classList.add('collapsed')));
    container.querySelectorAll('[data-orr-stamp]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tpl = btn.closest('.orr-card')?.querySelector('template');
        const rawSec = tpl?.content?.textContent || tpl?.textContent || '';
        if (rawSec && typeof opts.onStampNote === 'function') { opts.onStampNote(rawSec); btn.textContent = '✓ Saved'; }
      });
    });
    container.querySelectorAll('[data-orr-chk]').forEach((chk) => chk.addEventListener('change', () => chk.closest('.orr-check-row')?.classList.toggle('done', chk.checked)));
    container.querySelectorAll('[data-orr-copy-code]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pre = btn.nextElementSibling;
        if (pre) { navigator.clipboard?.writeText(pre.textContent || ''); btn.textContent = '✓ Copied'; setTimeout(() => { btn.textContent = '📋 Copy'; }, 1200); }
      });
    });
  }

  window.OpsRichRender = { version: '1.1-interactive', renderInto: renderRichInto, tsToSeconds };

  /* ------------------------------------------------------------------------
     2. FREE-TIER PROVIDER REGISTRY (CLEAN PLAIN URLS)
     ------------------------------------------------------------------------ */
  const PROVIDERS = {
    gemini: {
      id: 'gemini',
      name: 'Google Gemini (Free Tier + Native YouTube Video)',
      short: 'Gemini',
      protocol: 'gemini',
      freeTier: true,
      endpoint: '[https://generativelanguage.googleapis.com/v1beta/models](https://generativelanguage.googleapis.com/v1beta/models)',
      keyUrl: '[https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)',
      keyHint: 'Free key from Google AI Studio (natively understands YouTube videos + 1M context).',
      defaultModel: 'gemini-3.5-flash-lite',
      presets: [
        { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Fastest High-RPM Free)' },
        { id: 'gemini-3.8-flash',      label: 'Gemini 3.8 Flash (Best Free Enterprise & Deep Video)' },
        { id: 'gemini-3.6-flash',      label: 'Gemini 3.6 Flash (Balanced Everyday Free)' },
        { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Lightweight Free Backup)' },
        { id: 'gemma-4-31b-it',        label: 'Gemma 4 31B IT (Open-Weights Free Backup)' },
        { id: 'gemini-4-hydrogen',     label: 'Gemini 4 Hydrogen (Latest General Purpose)' }
      ],
      failoverModels: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-3.6-flash']
    },
    groq: {
      id: 'groq',
      name: 'Groq Cloud (Ultra-Fast Free LPU)',
      short: 'Groq',
      protocol: 'openai',
      freeTier: true,
      endpoint: '[https://api.groq.com/openai/v1/chat/completions](https://api.groq.com/openai/v1/chat/completions)',
      modelsEndpoint: '[https://api.groq.com/openai/v1/models](https://api.groq.com/openai/v1/models)',
      keyUrl: '[https://console.groq.com/keys](https://console.groq.com/keys)',
      keyHint: 'Free key from Groq Console (280–500 tok/s LPU speed, instant failover).',
      defaultModel: 'llama-3.3-70b-versatile',
      presets: [
        { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (128K Context, Free)' },
        { id: 'openai/gpt-oss-120b',     label: 'OpenAI GPT-OSS 120B on Groq (Fast Free)' },
        { id: 'llama-3.1-8b-instant',    label: 'Llama 3.1 8B Instant (Ultra-High RPM Backup)' }
      ],
      failoverModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'openai/gpt-oss-120b']
    },
    openrouter: {
      id: 'openrouter',
      name: 'OpenRouter (:free Models)',
      short: 'OpenRouter',
      protocol: 'openai',
      freeTier: true,
      endpoint: '[https://openrouter.ai/api/v1/chat/completions](https://openrouter.ai/api/v1/chat/completions)',
      modelsEndpoint: '[https://openrouter.ai/api/v1/models](https://openrouter.ai/api/v1/models)',
      keyUrl: '[https://openrouter.ai/keys](https://openrouter.ai/keys)',
      keyHint: 'Optional secondary router for :free community models.',
      defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
      presets: [
        { id: 'meta-llama/llama-3.3-70b-instruct:free', label: 'Llama 3.3 70B Instruct (:free)' },
        { id: 'google/gemma-3-27b-it:free',             label: 'Gemma 3 27B IT (:free)' }
      ],
      failoverModels: ['meta-llama/llama-3.3-70b-instruct:free']
    },
    ollama: {
      id: 'ollama',
      name: 'Local Ollama (100% Private PC)',
      short: 'Ollama',
      protocol: 'openai',
      freeTier: true,
      endpoint: 'http://localhost:11434/v1/chat/completions',
      modelsEndpoint: 'http://localhost:11434/v1/models',
      keyUrl: '[https://ollama.com](https://ollama.com)',
      keyHint: 'Runs locally on your machine with zero API key needed.',
      defaultModel: 'llama3.2',
      presets: [
        { id: 'llama3.2', label: 'Llama 3.2 (Local)' },
        { id: 'qwen2.5:7b', label: 'Qwen 2.5 7B (Local)' }
      ],
      failoverModels: ['llama3.2']
    }
  };

  // Runtime self-healing URL sanitizer in case any copy/paste ever injected markdown links
  Object.values(PROVIDERS).forEach((p) => {
    if (p.endpoint) p.endpoint = cleanUrl(p.endpoint);
    if (p.modelsEndpoint) p.modelsEndpoint = cleanUrl(p.modelsEndpoint);
    if (p.keyUrl) p.keyUrl = cleanUrl(p.keyUrl);
  });

  const RETIRED_GEMINI_MAP = {
    'gemini-2.0-flash': 'gemini-3.5-flash-lite',
    'gemini-2.0-flash-lite': 'gemini-3.5-flash-lite',
    'gemini-2.5-flash': 'gemini-3.5-flash-lite',
    'gemini-2.5-pro': 'gemini-3.8-flash',
    'gemini-3.5-flash': 'gemini-3.5-flash-lite',
    'gemini-3.7-flash': 'gemini-3.8-flash'
  };

  const DEFAULT_CFG = {
    mode: 'live_strict',
    activeProvider: 'gemini',
    autoFailover: true,
    keys: { gemini: '', groq: '', openrouter: '', ollama: '' },
    models: {
      gemini: 'gemini-3.5-flash-lite',
      groq: 'llama-3.3-70b-versatile',
      openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
      ollama: 'llama3.2'
    },
    customModelOverride: '',
    temperature: 0.3,
    maxTokens: 16384,
    piiScrub: true,
    enableCache: true,
    autoFallbackOnError: false,
    lastTest: null
  };

  /* ------------------------------------------------------------------------
     3. ACTIVE REQUEST TRACKER & TIMEOUT GUARD
     ------------------------------------------------------------------------ */
  const activeControllers = new Map();

  function registerRequestController(externalSignal) {
    const reqId = 'req_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const ctrl = new AbortController();
    activeControllers.set(reqId, ctrl);
    if (externalSignal) {
      if (externalSignal.aborted) ctrl.abort('USER_CANCELLED');
      else externalSignal.addEventListener('abort', () => ctrl.abort('USER_CANCELLED'), { once: true });
    }
    return { reqId, ctrl };
  }

  function releaseRequestController(reqId) { activeControllers.delete(reqId); }

  function abortRequest(reqId) {
    const ctrl = activeControllers.get(reqId);
    if (ctrl) { try { ctrl.abort('USER_CANCELLED'); } catch {} activeControllers.delete(reqId); return true; }
    return false;
  }

  function abortAllRequests() {
    let count = 0;
    activeControllers.forEach((ctrl) => { try { ctrl.abort('USER_CANCELLED'); count++; } catch {} });
    activeControllers.clear();
    return count;
  }

  async function fetchWithTimeout(url, options = {}, parentSignal = null, timeoutMs = REQUEST_TIMEOUT_MS) {
    const localCtrl = new AbortController();
    let timedOut = false;
    const onParentAbort = () => localCtrl.abort('USER_CANCELLED');
    if (parentSignal) {
      if (parentSignal.aborted) { const e = new Error('Cancelled by user.'); e.cancelled = true; throw e; }
      parentSignal.addEventListener('abort', onParentAbort, { once: true });
    }
    const timer = setTimeout(() => { timedOut = true; localCtrl.abort('TIMEOUT'); }, timeoutMs);
    try {
      return await fetch(cleanUrl(url), { ...options, signal: localCtrl.signal });
    } catch (err) {
      if (parentSignal?.aborted) { const e = new Error('Cancelled by user.'); e.cancelled = true; throw e; }
      if (timedOut) { const e = new Error(`Timed out after ${Math.round(timeoutMs / 1000)}s (click Retry or switch model).`); e.timedOut = true; throw e; }
      throw err;
    } finally {
      clearTimeout(timer);
      if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
    }
  }

  /* ------------------------------------------------------------------------
     4. CONFIG, LEDGER, CACHE & PII SCRUBBER
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;

  const ui = {
    tab: 'setup',
    showKey: false,
    testing: false,
    testCtrl: null,
    fetchingModels: false,
    playPrompt: 'Build a comprehensive ITIL v4 Service Value System vs. SRE Reliability study guide with a comparison table and 3 AXELOS exam traps.',
    playOutput: '',
    playMeta: '',
    playError: '',
    playBusy: false,
    playCtrl: null
  };

  function hasKeyFor(cfg, providerId) {
    if (providerId === 'ollama') return true;
    return Boolean(String(cfg?.keys?.[providerId] || '').trim());
  }

  function loadCfg() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(LS_CFG_KEY) || 'null'); } catch {}
    const cfg = {
      ...DEFAULT_CFG,
      ...(raw || {}),
      keys: { ...DEFAULT_CFG.keys, ...(raw?.keys || {}) },
      models: { ...DEFAULT_CFG.models, ...(raw?.models || {}) }
    };
    if (!PROVIDERS[cfg.activeProvider]) cfg.activeProvider = 'gemini';
    if (!cfg.maxTokens || Number(cfg.maxTokens) <= 1600) cfg.maxTokens = 16384;

    const curGem = String(cfg.models.gemini || '').trim();
    if (!curGem || RETIRED_GEMINI_MAP[curGem]) {
      cfg.models.gemini = RETIRED_GEMINI_MAP[curGem] || PROVIDERS.gemini.defaultModel;
    }
    const anyRealKey = Boolean(String(cfg.keys.gemini || '').trim() || String(cfg.keys.groq || '').trim() || String(cfg.keys.openrouter || '').trim());
    if (anyRealKey && cfg.mode === 'local' && !raw?.userExplicitlyLockedOffline) {
      cfg.mode = 'live_strict';
      try { localStorage.setItem(LS_CFG_KEY, JSON.stringify(cfg)); } catch {}
    }
    return cfg;
  }

  function saveCfg(nextCfg) {
    const prev = loadCfg();
    const clean = {
      ...prev,
      ...nextCfg,
      keys: { ...prev.keys, ...(nextCfg.keys || {}) },
      models: { ...prev.models, ...(nextCfg.models || {}) }
    };
    try { localStorage.setItem(LS_CFG_KEY, JSON.stringify(clean)); } catch {}
    syncTopbarPill(clean);
    window.OpsBus?.emit?.('ai:config_updated', {
      mode: clean.mode,
      provider: clean.activeProvider,
      model: clean.customModelOverride || clean.models[clean.activeProvider]
    });
    return clean;
  }

  function loadLiveModelsCache() {
    try { return JSON.parse(localStorage.getItem(LS_MODELS_KEY) || '{}'); } catch { return {}; }
  }

  function saveLiveModelsCache(providerId, list) {
    const cur = loadLiveModelsCache();
    cur[providerId] = { fetchedAt: new Date().toISOString(), models: list };
    try { localStorage.setItem(LS_MODELS_KEY, JSON.stringify(cur)); } catch {}
  }

  function getModelOptionsFor(providerId) {
    const prov = PROVIDERS[providerId] || PROVIDERS.gemini;
    const cached = loadLiveModelsCache()[providerId]?.models || [];
    const seen = new Set();
    const out = [];
    prov.presets.forEach((p) => { seen.add(p.id); out.push(p); });
    cached.forEach((m) => { if (!seen.has(m.id)) { seen.add(m.id); out.push(m); } });
    return out;
  }

  function loadLedger() {
    try { return JSON.parse(localStorage.getItem(LS_LEDGER_KEY) || '[]'); } catch { return []; }
  }

  function recordLedger(entry) {
    const list = loadLedger();
    list.unshift({ id: 'AI-' + Date.now().toString(36).toUpperCase().slice(-5), at: new Date().toISOString(), ...entry });
    try { localStorage.setItem(LS_LEDGER_KEY, JSON.stringify(list.slice(0, 80))); } catch {}
  }

  function scrubPII(text) {
    if (window.OpsGuard?.scrub) {
      const res = window.OpsGuard.scrub(text);
      return { cleaned: res.cleaned, redactions: res.totalRedactions || 0 };
    }
    let cleaned = String(text || '');
    let redactions = 0;
    const rules = [
      [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[REDACTED_EMAIL]'],
      [/\bsk-(?:proj-)?[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_API_KEY]'],
      [/\bgsk_[A-Za-z0-9]{20,}\b/g, '[REDACTED_GROQ_KEY]'],
      [/\bAIza[0-9A-Za-z\-_]{30,}\b/g, '[REDACTED_GEMINI_KEY]'],
      [/\bBearer\s+[A-Za-z0-9._\-]{20,}\b/gi, 'Bearer [REDACTED_TOKEN]'],
      [/\b(?:\d{4}[-\s]?){3}\d{4}\b/g, '[REDACTED_CARD]']
    ];
    rules.forEach(([re, rep]) => { cleaned = cleaned.replace(re, () => { redactions++; return rep; }); });
    return { cleaned, redactions };
  }

  function hashKey(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i);
    return 'c_' + (h >>> 0).toString(36);
  }

  function getCachedAnswer(key) {
    try {
      const bag = JSON.parse(localStorage.getItem(LS_CACHE_KEY) || '{}');
      const hit = bag[key];
      if (hit && Date.now() - hit.at < 3600000) return hit;
    } catch {}
    return null;
  }

  function setCachedAnswer(key, data) {
    try {
      const bag = JSON.parse(localStorage.getItem(LS_CACHE_KEY) || '{}');
      const keys = Object.keys(bag);
      if (keys.length > 35) delete bag[keys[0]];
      bag[key] = { ...data, at: Date.now() };
      localStorage.setItem(LS_CACHE_KEY, JSON.stringify(bag));
    } catch {}
  }

  async function safeErrText(res) {
    try {
      const txt = await res.text();
      try { const j = JSON.parse(txt); return j?.error?.message || j?.message || txt.slice(0, 220); }
      catch { return txt.slice(0, 220); }
    } catch { return res.statusText || 'Request failed'; }
  }

  /* ------------------------------------------------------------------------
     5. LIVE /MODELS DISCOVERY
     ------------------------------------------------------------------------ */
  async function fetchLiveModels(providerId) {
    const cfg = loadCfg();
    const pid = providerId || cfg.activeProvider || 'gemini';
    const prov = PROVIDERS[pid];
    if (!prov) throw new Error(`Unknown provider: ${pid}`);
    const key = String(cfg.keys[pid] || '').trim();
    if (pid !== 'ollama' && !key) throw new Error(`Paste your ${prov.name} API key first.`);

    if (pid === 'gemini') {
      const url = `${cleanUrl(prov.endpoint)}?key=${encodeURIComponent(key)}&pageSize=100`;
      const res = await fetchWithTimeout(url, { method: 'GET' }, null, 15000);
      if (!res.ok) throw new Error(`Gemini /models HTTP ${res.status}: ${await safeErrText(res)}`);
      const data = await res.json();
      const models = (data.models || [])
        .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => {
          const id = String(m.name || '').replace(/^models\//, '');
          return { id, label: `${m.displayName || id} (${id})` };
        })
        .filter((m) => !/embedding|imagen|veo|tts|audio|live|aqa|image|robotics/i.test(m.id))
        .sort((a, b) => {
          const rank = (id) => (/gemini-3\.5-flash-lite/.test(id) ? 0 : /gemini-3\.8-flash/.test(id) ? 1 : /gemini-3\.1-flash-lite/.test(id) ? 2 : /gemini-3\.6-flash/.test(id) ? 3 : /gemini-4-hydrogen/.test(id) ? 4 : /flash/.test(id) ? 5 : 9);
          return rank(a.id) - rank(b.id);
        });
      saveLiveModelsCache('gemini', models);
      return models;
    }

    const headers = pid === 'ollama' ? {} : { Authorization: `Bearer ${key}` };
    const res = await fetchWithTimeout(cleanUrl(prov.modelsEndpoint), { headers }, null, 15000);
    if (!res.ok) throw new Error(`${prov.short} /models HTTP ${res.status}: ${await safeErrText(res)}`);
    const data = await res.json();
    let models = (data.data || [])
      .map((m) => ({ id: m.id, label: m.name ? `${m.name} (${m.id})` : m.id }))
      .filter((m) => !/whisper|tts|guard|embed|moderation|audio|playai/i.test(m.id));
    if (pid === 'openrouter') models = models.filter((m) => /:free$/i.test(m.id)).slice(0, 40);
    saveLiveModelsCache(pid, models);
    return models;
  }

  /* ------------------------------------------------------------------------
     6. DIRECT PROVIDER HTTP CALLERS (SAFE TOKEN CLAMPING PER PROVIDER)
     ------------------------------------------------------------------------ */
  function buildGeminiVideoPart(youtubeUrl, videoMetadata, includeMeta = true, includeFps = true) {
    const part = { fileData: { fileUri: cleanUrl(youtubeUrl), mimeType: 'video/*' } };
    if (includeMeta && videoMetadata && typeof videoMetadata === 'object') {
      const vm = {};
      if (videoMetadata.startOffset !== undefined && videoMetadata.startOffset !== '') {
        vm.startOffset = typeof videoMetadata.startOffset === 'number' ? `${Math.floor(videoMetadata.startOffset)}s` : String(videoMetadata.startOffset);
      }
      if (videoMetadata.endOffset !== undefined && videoMetadata.endOffset !== '') {
        vm.endOffset = typeof videoMetadata.endOffset === 'number' ? `${Math.floor(videoMetadata.endOffset)}s` : String(videoMetadata.endOffset);
      }
      if (includeFps && videoMetadata.fps) vm.fps = Number(videoMetadata.fps);
      if (Object.keys(vm).length) part.videoMetadata = vm;
    }
    return part;
  }

  async function callGeminiOnce({ apiKey, model, systemPrompt, prompt, maxTokens, onChunk, signal, timeoutMs, youtubeUrl = '', videoMetadata = null, mediaResolution = '' }) {
    const cleanModel = String(model || 'gemini-3.5-flash-lite').replace(/^models\//, '');
    const isStream = typeof onChunk === 'function';
    const action = isStream ? 'streamGenerateContent?alt=sse&' : 'generateContent?';
    const url = `${cleanUrl(PROVIDERS.gemini.endpoint)}/${encodeURIComponent(cleanModel)}:${action}key=${encodeURIComponent(apiKey)}`;
    const safeMax = Math.min(65536, Math.max(64, Number(maxTokens ?? 16384)));

    const attemptPayload = async (useMediaRes, useVideoMeta, useFps) => {
      const parts = [];
      if (youtubeUrl) parts.push(buildGeminiVideoPart(youtubeUrl, videoMetadata, useVideoMeta, useFps));
      parts.push({ text: prompt });

      const genCfg = { maxOutputTokens: safeMax };
      if (useMediaRes && mediaResolution) genCfg.mediaResolution = mediaResolution;

      const body = { contents: [{ role: 'user', parts }], generationConfig: genCfg };
      if (systemPrompt) body.systemInstruction = { parts: [{ text: systemPrompt }] };

      return fetchWithTimeout(
        url,
        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
        signal,
        timeoutMs || (youtubeUrl ? VIDEO_TIMEOUT_MS : REQUEST_TIMEOUT_MS)
      );
    };

    let res = await attemptPayload(Boolean(mediaResolution), Boolean(videoMetadata), Boolean(videoMetadata?.fps));

    if (res.status === 400 && youtubeUrl) {
      res = await attemptPayload(false, Boolean(videoMetadata), false);
      if (res.status === 400 && videoMetadata) res = await attemptPayload(false, false, false);
    }

    if (!res.ok) {
      const msg = await safeErrText(res);
      const err = new Error(`Gemini (${cleanModel}) HTTP ${res.status}: ${msg}`);
      err.httpStatus = res.status;
      throw err;
    }

    if (!isStream) {
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('').trim()
        || parts.map((p) => p.text || '').join('').trim();
      if (!text) {
        const reason = data?.candidates?.[0]?.finishReason || data?.promptFeedback?.blockReason || 'EMPTY_RESPONSE';
        throw new Error(`Gemini (${cleanModel}) returned empty response (${reason}).`);
      }
      const usage = data?.usageMetadata || {};
      return { text, tokensIn: usage.promptTokenCount || 0, tokensOut: usage.candidatesTokenCount || 0 };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';
    let tokensIn = 0;
    let tokensOut = 0;

    while (true) {
      if (signal?.aborted) {
        try { await reader.cancel(); } catch {}
        const e = new Error('Cancelled by user.');
        e.cancelled = true;
        throw e;
      }
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const j = JSON.parse(payload);
          const parts = j?.candidates?.[0]?.content?.parts || [];
          const chunk = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
          if (chunk) { fullText += chunk; onChunk(chunk, fullText); }
          if (j?.usageMetadata) {
            tokensIn = j.usageMetadata.promptTokenCount || tokensIn;
            tokensOut = j.usageMetadata.candidatesTokenCount || tokensOut;
          }
        } catch {}
      }
    }

    if (!fullText.trim()) throw new Error(`Gemini (${cleanModel}) stream ended empty.`);
    return { text: fullText.trim(), tokensIn, tokensOut };
  }

  async function callOpenAICompatOnce({ providerId, apiKey, model, systemPrompt, prompt, temperature, maxTokens, onChunk, signal, timeoutMs }) {
    const prov = PROVIDERS[providerId];
    const isStream = typeof onChunk === 'function';
    const messages = [];
    if (systemPrompt) messages.push({ role: 'system', content: systemPrompt });
    messages.push({ role: 'user', content: prompt });

    // Auto-clamp max_tokens so Groq never throws HTTP 400 when Gemini is set to 50000
    const cap = providerId === 'groq' ? 8192 : 32768;
    const safeMax = Math.min(cap, Math.max(64, Number(maxTokens ?? 8192)));

    const headers = { 'Content-Type': 'application/json' };
    if (providerId !== 'ollama' && apiKey) headers.Authorization = `Bearer ${apiKey}`;
    if (providerId === 'openrouter') {
      headers['HTTP-Referer'] = window.location.origin || 'http://localhost:8080';
      headers['X-Title'] = 'OpsCommand 360';
    }

    const res = await fetchWithTimeout(
      cleanUrl(prov.endpoint),
      {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, messages, temperature: Number(temperature ?? 0.3), max_tokens: safeMax, stream: isStream })
      },
      signal,
      timeoutMs || REQUEST_TIMEOUT_MS
    );

    if (!res.ok) {
      const msg = await safeErrText(res);
      const err = new Error(`${prov.short} (${model}) HTTP ${res.status}: ${msg}`);
      err.httpStatus = res.status;
      throw err;
    }

    if (!isStream) {
      const data = await res.json();
      const text = String(data?.choices?.[0]?.message?.content || '').trim();
      if (!text) throw new Error(`${prov.short} (${model}) returned empty text.`);
      return { text, tokensIn: data?.usage?.prompt_tokens || 0, tokensOut: data?.usage?.completion_tokens || 0 };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    while (true) {
      if (signal?.aborted) {
        try { await reader.cancel(); } catch {}
        const e = new Error('Cancelled by user.');
        e.cancelled = true;
        throw e;
      }
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const j = JSON.parse(payload);
          const chunk = j?.choices?.[0]?.delta?.content || '';
          if (chunk) { fullText += chunk; onChunk(chunk, fullText); }
        } catch {}
      }
    }

    if (!fullText.trim()) throw new Error(`${prov.short} (${model}) stream ended empty.`);
    return { text: fullText.trim(), tokensIn: 0, tokensOut: 0 };
  }

  /* ------------------------------------------------------------------------
     7. FAILOVER PLANNER & UNIFIED EXECUTION ENGINE
     ------------------------------------------------------------------------ */
  function buildExecutionPlan(cfg, modelOverride, singleAttemptOnly = false, preferGeminiForVideo = false) {
    const plan = [];
    const seen = new Set();
    const add = (pid, model) => {
      const prov = PROVIDERS[pid];
      if (!prov || !model) return;
      if (pid !== 'ollama' && !String(cfg.keys[pid] || '').trim()) return;
      const key = `${pid}::${model}`;
      if (seen.has(key)) return;
      seen.add(key);
      plan.push({ providerId: pid, model, apiKey: String(cfg.keys[pid] || '').trim() });
    };

    if (preferGeminiForVideo && String(cfg.keys.gemini || '').trim()) {
      const gModel = modelOverride && /gemini|gemma/i.test(modelOverride)
        ? modelOverride
        : (cfg.customModelOverride && /gemini/i.test(cfg.customModelOverride) ? cfg.customModelOverride : cfg.models.gemini || PROVIDERS.gemini.defaultModel);
      add('gemini', gModel);
      if (!singleAttemptOnly && cfg.autoFailover !== false) {
        PROVIDERS.gemini.failoverModels.slice(0, 2).forEach((m) => add('gemini', m));
      }
    }

    const primaryPid = cfg.activeProvider || 'gemini';
    const primaryModel = String(modelOverride || cfg.customModelOverride || cfg.models[primaryPid] || PROVIDERS[primaryPid].defaultModel).trim();
    add(primaryPid, primaryModel);

    if (!singleAttemptOnly && cfg.autoFailover !== false) {
      (PROVIDERS[primaryPid]?.failoverModels || []).slice(0, 2).forEach((m) => add(primaryPid, m));
      ['gemini', 'groq', 'openrouter'].filter((p) => p !== primaryPid).forEach((bPid) => {
        if (!String(cfg.keys[bPid] || '').trim()) return;
        add(bPid, cfg.models[bPid] || PROVIDERS[bPid].defaultModel);
      });
    }
    return plan;
  }

  function defaultSystemForTask(task) {
    const map = {
      triage: 'You are a Senior ITIL v4 Incident Manager and Technical Product Support Lead. Provide thorough severity classification, root-cause hypotheses, and concrete triage steps.',
      log_analysis: 'You are a Principal Site Reliability Engineer (SRE). Analyze logs/stack traces in depth, explain blast radius, and provide safe remediation steps.',
      tone_rewrite: 'You are an Executive Support Communications Specialist. Write clear, calm, empathetic, customer-safe American English with zero internal CLI commands, Jira IDs, or hostnames.',
      handover: 'You are an ITIL v4 Support Team Lead & SRE Mentor. Deliver thorough, practical, structured operational guidance in plain English.',
      qa_grade: 'You are an enterprise Support QA Calibration Lead. Evaluate responses objectively with concrete scores and actionable coaching fixes.',
      study_tutor: 'You are a Staff SRE & ITIL v4 Master Instructor. Deliver deep, comprehensive, structured explanations using clean Markdown headings (##), clickable [MM:SS] timestamps when referencing videos, comparison tables, checklists (- [ ]), and real production examples.'
    };
    return map[task] || 'You are the OpsCommand 360 AI Copilot — an expert ITIL v4, Technical Product Support, and SRE assistant. Respond thoroughly, clearly, and practically.';
  }

  async function executeAI({
    task = 'general',
    systemPrompt = '',
    prompt = '',
    forceLocal = false,
    bypassCache = false,
    modelOverride = '',
    maxTokens = null,
    youtubeUrl = '',
    videoMetadata = null,
    mediaResolution = 'MEDIA_RESOLUTION_LOW',
    onChunk = null,
    signal = null,
    timeoutMs = null,
    singleAttemptOnly = false
  } = {}) {
    const cfg = loadCfg();
    const t0 = performance.now();

    let cleanPrompt = String(prompt || '').trim();
    let redactions = 0;
    if (cfg.piiScrub && cleanPrompt) {
      const sc = scrubPII(cleanPrompt);
      cleanPrompt = sc.cleaned;
      redactions = sc.redactions;
    }

    const sys = String(systemPrompt || defaultSystemForTask(task)).trim();
    const effectiveMaxTokens = Number(maxTokens || cfg.maxTokens || 16384);

    if (forceLocal || cfg.mode === 'local') {
      return {
        ok: false, error: true, cancelled: false,
        text: '⚠️ AI Gateway is set to Offline Mode. Open Part 03 (or Copilot → BYOK Setup) and switch to "Live Free AI Only".',
        engine: 'OFFLINE_LOCKED', provider: 'none', model: 'none', latencyMs: 1, redactions
      };
    }

    const plan = buildExecutionPlan(cfg, modelOverride, singleAttemptOnly, Boolean(youtubeUrl));
    if (!plan.length) {
      return {
        ok: false, error: true, cancelled: false,
        text: '🔑 No free Gemini or Groq API key configured yet. Open Part 03 (or Copilot → BYOK Setup) and paste a free Google AI Studio (Gemini) or Groq Cloud key.',
        engine: 'NO_API_KEY', provider: 'none', model: 'none', latencyMs: 1, redactions
      };
    }

    const cacheKey = hashKey(`${plan[0].providerId}|${plan[0].model}|${cfg.temperature}|${mediaResolution}|${youtubeUrl}|${JSON.stringify(videoMetadata || '')}|${effectiveMaxTokens}|${sys}|${cleanPrompt}`);
    if (cfg.enableCache && !bypassCache && typeof onChunk !== 'function') {
      const cached = getCachedAnswer(cacheKey);
      if (cached) return { ...cached, cached: true, latencyMs: Math.max(1, Math.round(performance.now() - t0)) };
    }

    const { reqId, ctrl } = registerRequestController(signal);
    const errors = [];

    try {
      for (let i = 0; i < plan.length; i++) {
        if (ctrl.signal.aborted) {
          return {
            ok: false, error: true, cancelled: true,
            text: '⏹ Request cancelled. Click Try Again whenever you are ready.',
            engine: 'CANCELLED', provider: plan[i].providerId, model: plan[i].model,
            latencyMs: Math.round(performance.now() - t0), redactions
          };
        }

        const step = plan[i];
        const prov = PROVIDERS[step.providerId];
        const canUseNativeVideo = Boolean(youtubeUrl && prov.protocol === 'gemini' && !/gemma/i.test(step.model));

        try {
          const res = prov.protocol === 'gemini'
            ? await callGeminiOnce({
                apiKey: step.apiKey,
                model: step.model,
                systemPrompt: sys,
                prompt: cleanPrompt,
                maxTokens: effectiveMaxTokens,
                youtubeUrl: canUseNativeVideo ? youtubeUrl : '',
                videoMetadata: canUseNativeVideo ? videoMetadata : null,
                mediaResolution: canUseNativeVideo ? mediaResolution : '',
                onChunk,
                signal: ctrl.signal,
                timeoutMs: timeoutMs || (canUseNativeVideo ? VIDEO_TIMEOUT_MS : REQUEST_TIMEOUT_MS)
              })
            : await callOpenAICompatOnce({
                providerId: step.providerId,
                apiKey: step.apiKey,
                model: step.model,
                systemPrompt: sys,
                prompt: cleanPrompt,
                temperature: cfg.temperature,
                maxTokens: effectiveMaxTokens,
                onChunk,
                signal: ctrl.signal,
                timeoutMs: timeoutMs || REQUEST_TIMEOUT_MS
              });

          const latencyMs = Math.max(1, Math.round(performance.now() - t0));
          const resultObj = {
            ok: true, error: false, cancelled: false,
            text: res.text,
            engine: `${prov.short.toUpperCase()} · ${step.model}${canUseNativeVideo ? ' · VIDEO' : ''}`,
            provider: step.providerId,
            model: step.model,
            usedNativeVideo: canUseNativeVideo,
            failovered: i > 0,
            failoverAttempts: i,
            tokensIn: res.tokensIn || 0,
            tokensOut: res.tokensOut || 0,
            redactions,
            latencyMs
          };

          recordLedger({
            ok: true, task, provider: step.providerId, model: step.model, latencyMs, failovered: i > 0,
            tokensIn: res.tokensIn || 0, tokensOut: res.tokensOut || 0,
            note: canUseNativeVideo ? 'Native YouTube Video AI' : (i > 0 ? `Auto-failover (${i})` : 'Direct Live Hit')
          });

          if (cfg.enableCache && !bypassCache && typeof onChunk !== 'function') setCachedAnswer(cacheKey, resultObj);
          syncTopbarPill(cfg, step.providerId, step.model);
          return resultObj;
        } catch (err) {
          if (err?.cancelled || ctrl.signal.aborted) {
            return {
              ok: false, error: true, cancelled: true,
              text: '⏹ Request cancelled. Click Try Again whenever you are ready.',
              engine: 'CANCELLED', provider: step.providerId, model: step.model,
              latencyMs: Math.round(performance.now() - t0), redactions
            };
          }
          errors.push(`${prov.short}/${step.model}: ${err.message}`);
          recordLedger({
            ok: false, task, provider: step.providerId, model: step.model,
            latencyMs: Math.round(performance.now() - t0), note: err.message.slice(0, 140)
          });
          if ((err.httpStatus === 401 || err.httpStatus === 403) && plan[i + 1]?.providerId === step.providerId) {
            while (plan[i + 1]?.providerId === step.providerId) i++;
          }
        }
      }
    } finally {
      releaseRequestController(reqId);
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - t0));
    const errSummary = `⚠️ Live AI Call Failed (${errors.length} attempt${errors.length > 1 ? 's' : ''}):\n${errors.map((e) => `• ${e}`).join('\n')}\n\nFix: Click Try Again, switch model (e.g. Gemini 3.5 Flash-Lite or Groq Llama 3.3 70B), or click "🔄 Fetch Live Models" in Part 03.`;
    return {
      ok: false, error: true, cancelled: false,
      text: errSummary,
      errorDetail: errors.join(' | '),
      engine: 'LIVE_ERROR',
      provider: plan[0].providerId,
      model: plan[0].model,
      latencyMs,
      redactions
    };
  }

  /* ------------------------------------------------------------------------
     8. TOPBAR PILL SYNC (#aiEnginePill)
     ------------------------------------------------------------------------ */
  function syncTopbarPill(cfgIn, overridePid = '', overrideModel = '') {
    const pill = document.getElementById('aiEnginePill');
    if (!pill) return;
    const cfg = cfgIn || loadCfg();
    const pid = overridePid || cfg.activeProvider || 'gemini';
    const prov = PROVIDERS[pid] || PROVIDERS.gemini;
    const model = overrideModel || cfg.customModelOverride || cfg.models[pid] || prov.defaultModel;
    const ready = cfg.mode !== 'local' && hasKeyFor(cfg, pid);

    let dotEl = pill.querySelector('.dot');
    let textEl = pill.querySelector('.pill-text');
    if (!dotEl || !textEl) {
      pill.innerHTML = `<span class="dot"></span><span class="pill-text"></span>`;
      dotEl = pill.querySelector('.dot');
      textEl = pill.querySelector('.pill-text');
    }

    if (ready) {
      const shortModel = model.length > 20 ? model.slice(0, 19) + '…' : model;
      dotEl.className = 'dot dot-ok';
      textEl.textContent = `${prov.short}: ${shortModel}`;
      pill.title = `Live Free AI Active (${prov.name} • ${model})`;
      pill.style.borderColor = 'rgba(16, 185, 129, 0.55)';
      pill.style.color = 'var(--status-ok, #059669)';
    } else if (cfg.mode === 'local') {
      dotEl.className = 'dot dot-warn';
      textEl.textContent = 'AI Offline';
      pill.title = 'AI Gateway paused in Offline mode';
      pill.style.borderColor = 'rgba(245, 158, 11, 0.55)';
      pill.style.color = 'var(--status-warn, #d97706)';
    } else {
      dotEl.className = 'dot dot-warn';
      textEl.textContent = 'Add Key';
      pill.title = 'Add Free Gemini or Groq Key';
      pill.style.borderColor = 'rgba(245, 158, 11, 0.55)';
      pill.style.color = 'var(--status-warn, #d97706)';
    }
  }

  /* ------------------------------------------------------------------------
     9. PART 03 UI STYLES & RENDERER
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('air-v2-styles')) return;
    const style = document.createElement('style');
    style.id = 'air-v2-styles';
    style.textContent = `
      .air-wrap { display: flex; flex-direction: column; gap: 18px; width: 100%; }
      .air-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px; padding: 18px 22px; border-radius: var(--radius-lg); background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md); }
      .air-header h2 { margin: 0 0 4px; font-size: 20px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .air-header p { margin: 0; font-size: 13px; color: var(--text-secondary); }
      .air-tabs { display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px; border: 1px solid var(--border-subtle); background: var(--bg-surface); align-self: flex-start; }
      .air-tab { padding: 8px 15px; border-radius: 10px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 13px; font-weight: 650; cursor: pointer; }
      .air-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }
      .air-grid-2 { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px; align-items: start; }
      .air-card { border-radius: var(--radius-md); background: var(--bg-surface); border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm); overflow: hidden; }
      .air-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle); font-family: var(--font-display); font-size: 13.5px; font-weight: 750; }
      .air-card-body { padding: 16px; display: flex; flex-direction: column; gap: 13px; }
      .air-prov-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      .air-prov-card { padding: 12px 13px; border-radius: 12px; border: 1.5px solid var(--border-subtle); background: var(--bg-elevated); text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 4px; }
      .air-prov-card:hover { border-color: var(--accent-primary); }
      .air-prov-card.active { background: rgba(14, 165, 233, 0.11); border-color: var(--accent-primary); }
      .air-input, .air-select, .air-textarea { width: 100%; box-sizing: border-box; padding: 9px 11px; border-radius: 10px; border: 1px solid var(--border-strong); background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; }
      .air-textarea { min-height: 92px; resize: vertical; font-family: var(--font-sans); line-height: 1.5; }
      .air-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 800; font-family: var(--font-mono); white-space: nowrap; }
      .air-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .air-b-warn { background: rgba(245, 158, 11, 0.20); color: var(--status-warn); }
      .air-b-crit { background: rgba(244, 63, 94, 0.20); color: var(--status-crit); }
      .air-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .air-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }
      .air-btn { display: inline-flex; align-items: center; gap: 5px; padding: 7px 12px; border-radius: 9px; border: 1px solid var(--border-strong); background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 700; cursor: pointer; white-space: nowrap; }
      .air-btn:hover:not(:disabled) { border-color: var(--accent-primary); }
      .air-btn.primary { background: var(--accent-gradient); color: #fff; border-color: transparent; }
      .air-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.45); color: var(--status-crit); }
      .air-btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .air-out-box { padding: 14px 16px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); min-height: 160px; }
      @media (max-width: 980px) { .air-grid-2 { grid-template-columns: 1fr; } }
      @media (max-width: 640px) { .air-prov-grid { grid-template-columns: 1fr; } }
    `;
    document.head.appendChild(style);
  }

  function renderUI(ctx) {
    if (!activeContainer) return;
    const cfg = loadCfg();
    const prov = PROVIDERS[cfg.activeProvider] || PROVIDERS.gemini;
    const modelOpts = getModelOptionsFor(prov.id);
    const activeModel = cfg.models[prov.id] || prov.defaultModel;
    const plan = buildExecutionPlan(cfg);
    const ledger = loadLedger();
    const cachedMeta = loadLiveModelsCache()[prov.id];

    activeContainer.innerHTML = `
      <div class="air-wrap">
        <section class="air-header">
          <div>
            <h2>
              🤖 Real Free-Tier AI Gateway (v2.3)
              <span class="air-badge ${plan.length && cfg.mode !== 'local' ? 'air-b-ok' : 'air-b-warn'}">
                ${plan.length && cfg.mode !== 'local' ? `⚡ LIVE • ${escHtml(prov.short.toUpperCase())}: ${escHtml(cfg.customModelOverride || activeModel)}` : '🔑 ADD GEMINI OR GROQ KEY'}
              </span>
              <span class="air-badge air-b-info">50K GEMINI / 8K GROQ AUTO-CLAMP</span>
            </h2>
            <p>Direct free-tier <strong>Google Gemini</strong> &amp; <strong>Groq Cloud</strong> failover with live <code>/models</code> discovery, clean URL sanitization, and instant Cancel/Retry.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="air-btn" id="airFetchModelsTopBtn" ${ui.fetchingModels ? 'disabled' : ''}>
              ${ui.fetchingModels ? '⏳ Fetching…' : `🔄 Fetch Live ${escHtml(prov.short)} Models`}
            </button>
            ${ui.testing
              ? `<button type="button" class="air-btn danger" id="airCancelTestTopBtn">⏹ Cancel Test</button>`
              : `<button type="button" class="air-btn primary" id="airTestTopBtn">⚡ Test Live AI</button>`}
          </div>
        </section>

        <div class="air-tabs">
          <button type="button" class="air-tab ${ui.tab === 'setup' ? 'active' : ''}" data-air-tab="setup">🔑 Free Provider &amp; Failover Setup</button>
          <button type="button" class="air-tab ${ui.tab === 'playground' ? 'active' : ''}" data-air-tab="playground">⚡ Interactive Playground</button>
          <button type="button" class="air-tab ${ui.tab === 'ledger' ? 'active' : ''}" data-air-tab="ledger">📊 Call &amp; Failover Ledger (${ledger.length})</button>
        </div>

        ${ui.tab === 'setup' ? `
          <div class="air-grid-2">
            <section class="air-card">
              <div class="air-card-head">
                <span>1. Choose Free-Tier AI Provider (BYOK)</span>
                <span class="air-badge air-b-info">Browser Local Storage Only</span>
              </div>
              <div class="air-card-body">
                <div class="air-prov-grid">
                  ${Object.values(PROVIDERS).map((p) => {
                    const keySet = hasKeyFor(cfg, p.id);
                    return `
                      <button type="button" class="air-prov-card ${cfg.activeProvider === p.id ? 'active' : ''}" data-air-prov="${p.id}">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <strong style="font-size:13px;color:var(--text-primary);">${escHtml(p.short)}</strong>
                          <span class="air-badge ${keySet ? 'air-b-ok' : 'air-b-muted'}">${p.id === 'ollama' ? 'LOCAL' : keySet ? '● KEY SAVED' : 'NO KEY'}</span>
                        </div>
                        <span style="font-size:11px;color:var(--text-secondary);">${escHtml(p.name)}</span>
                      </button>
                    `;
                  }).join('')}
                </div>

                ${prov.id !== 'ollama' ? `
                  <div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                      <label style="font-size:12px;font-weight:700;color:var(--text-secondary);">${escHtml(prov.name)} API Key</label>
                      <a href="${escHtml(prov.keyUrl)}" target="_blank" rel="noopener" style="font-size:11.5px;font-weight:700;color:var(--accent-primary);">Get Free Key ↗</a>
                    </div>
                    <div style="display:flex;gap:7px;">
                      <input type="${ui.showKey ? 'text' : 'password'}" id="airKeyInp" class="air-input" style="flex:1;font-family:var(--font-mono);" value="${escHtml(cfg.keys[prov.id] || '')}" placeholder="Paste fresh free ${escHtml(prov.short)} API key..." autocomplete="off" />
                      <button type="button" class="air-btn" id="airToggleShowBtn">${ui.showKey ? 'HIDE' : 'SHOW'}</button>
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">${escHtml(prov.keyHint)}</div>
                  </div>
                ` : ''}

                <div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:6px;flex-wrap:wrap;">
                    <label style="font-size:12px;font-weight:700;color:var(--text-secondary);">Active Model (${modelOpts.length} available${cachedMeta ? ` • synced ${new Date(cachedMeta.fetchedAt).toLocaleTimeString()}` : ''})</label>
                    <button type="button" class="air-btn" style="padding:3px 9px;font-size:11px;" id="airFetchModelsBtn" ${ui.fetchingModels ? 'disabled' : ''}>
                      ${ui.fetchingModels ? '⏳ Syncing…' : '🔄 Fetch Live Models'}
                    </button>
                  </div>
                  <select id="airModelSel" class="air-select">
                    ${modelOpts.map((m) => `<option value="${escHtml(m.id)}" ${activeModel === m.id ? 'selected' : ''}>${escHtml(m.label)}</option>`).join('')}
                    ${!modelOpts.some((m) => m.id === activeModel) ? `<option value="${escHtml(activeModel)}" selected>${escHtml(activeModel)} (Custom)</option>` : ''}
                  </select>
                </div>

                <div>
                  <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Optional Custom Model ID Override</label>
                  <input type="text" id="airOverrideInp" class="air-input" style="font-family:var(--font-mono);" value="${escHtml(cfg.customModelOverride || '')}" placeholder="e.g. gemini-3.5-flash-lite or llama-3.3-70b-versatile" />
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;">
                  <button type="button" class="air-btn primary" id="airSaveBtn">💾 Save &amp; Activate Live AI</button>
                  ${ui.testing
                    ? `<button type="button" class="air-btn danger" id="airCancelTestBtn">⏹ Cancel Test</button>`
                    : `<button type="button" class="air-btn" id="airTestBtn">⚡ Test Live Connection</button>`}
                  ${prov.id !== 'ollama' ? `<button type="button" class="air-btn danger" id="airClearKeyBtn">🗑 Clear Key</button>` : ''}
                </div>

                ${cfg.lastTest ? `
                  <div style="padding:10px 12px;border-radius:10px;background:${cfg.lastTest.ok ? 'rgba(16,185,129,0.12)' : 'rgba(244,63,94,0.12)'};border:1px solid ${cfg.lastTest.ok ? 'rgba(16,185,129,0.4)' : 'rgba(244,63,94,0.4)'};font-size:12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                    <span style="flex:1;min-width:200px;">
                      ${cfg.lastTest.ok
                        ? `✅ <strong>Live Verified:</strong> <code>${escHtml(cfg.lastTest.provider)}/${escHtml(cfg.lastTest.model)}</code> responded in <strong>${cfg.lastTest.latencyMs}ms</strong>.`
                        : `❌ <strong>${cfg.lastTest.cancelled ? 'Cancelled' : 'Test Failed'}:</strong> ${escHtml(cfg.lastTest.error || 'Check API key / model ID')}`}
                    </span>
                    ${!cfg.lastTest.ok ? `<button type="button" class="air-btn" style="padding:4px 9px;font-size:11px;" id="airRetryTestBtn">↻ Try Again</button>` : ''}
                  </div>
                ` : ''}
              </div>
            </section>

            <section class="air-card">
              <div class="air-card-head">
                <span>2. Automatic Failover &amp; Deep Token Policy</span>
                <span class="air-badge ${cfg.autoFailover ? 'air-b-ok' : 'air-b-muted'}">${cfg.autoFailover ? 'FAILOVER ON' : 'SINGLE MODEL'}</span>
              </div>
              <div class="air-card-body">
                <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                  <strong style="font-size:12px;color:var(--accent-primary);">⚡ Active Live Failover Chain (${plan.length} step${plan.length === 1 ? '' : 's'})</strong>
                  ${plan.length ? plan.slice(0, 5).map((step, i) => `
                    <div style="font-family:var(--font-mono);font-size:11.5px;display:flex;align-items:center;gap:6px;">
                      <span class="air-badge ${i === 0 ? 'air-b-ok' : 'air-b-info'}">#${i + 1}</span>
                      <span>${escHtml(PROVIDERS[step.providerId].short)} → <strong>${escHtml(step.model)}</strong></span>
                    </div>
                  `).join('') : `<div style="font-size:12px;color:var(--status-warn);">Save a free Gemini or Groq key on the left to arm the failover chain.</div>`}
                </div>

                <div>
                  <label style="display:block;font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Execution Mode</label>
                  <select id="airModeSel" class="air-select">
                    <option value="live_strict" ${cfg.mode === 'live_strict' ? 'selected' : ''}>⚡ Live Free AI Only (Strict — Zero Fake Templates)</option>
                    <option value="local" ${cfg.mode === 'local' ? 'selected' : ''}>⏸ Offline Mode (Disable Cloud Calls)</option>
                  </select>
                </div>

                <label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:var(--bg-elevated);cursor:pointer;font-size:12.5px;">
                  <span><strong>Auto-Failover on Rate Limit / Error</strong><br/><span style="font-size:11px;color:var(--text-muted);">Rotates Gemini → Groq automatically (clamps Groq to 8K).</span></span>
                  <input type="checkbox" id="airFailoverChk" ${cfg.autoFailover ? 'checked' : ''} />
                </label>

                <label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:var(--bg-elevated);cursor:pointer;font-size:12.5px;">
                  <span><strong>Auto-Scrub PII &amp; API Keys Before Sending</strong></span>
                  <input type="checkbox" id="airPiiChk" ${cfg.piiScrub ? 'checked' : ''} />
                </label>

                <label style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:var(--bg-elevated);cursor:pointer;font-size:12.5px;">
                  <span><strong>1-Hour Local Response Cache</strong></span>
                  <input type="checkbox" id="airCacheChk" ${cfg.enableCache ? 'checked' : ''} />
                </label>

                <div>
                  <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Max Output Tokens (Gemini up to 50,000 • Groq auto-clamps to 8,192)</label>
                  <input type="number" id="airMaxTokInp" class="air-input" min="1024" max="65536" step="1024" value="${cfg.maxTokens}" />
                </div>
              </div>
            </section>
          </div>
        ` : ''}

        ${ui.tab === 'playground' ? `
          <section class="air-card">
            <div class="air-card-head">
              <span>⚡ Interactive Streaming Playground</span>
              <span class="air-badge air-b-info">${escHtml(ui.playMeta || 'Real SSE Streaming')}</span>
            </div>
            <div class="air-card-body">
              <textarea id="airPlayInp" class="air-textarea" placeholder="Ask any deep ITIL v4, SRE, or architecture question...">${escHtml(ui.playPrompt)}</textarea>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${ui.playBusy
                  ? `<button type="button" class="air-btn danger" id="airPlayCancelBtn">⏹ Cancel Streaming</button>`
                  : `<button type="button" class="air-btn primary" id="airPlayRunBtn">⚡ Stream Deep Response</button>`}
                ${!ui.playBusy && (ui.playError || ui.playOutput) ? `<button type="button" class="air-btn" id="airPlayRetryBtn">↻ Try Again</button>` : ''}
                <button type="button" class="air-btn" id="airPlayClearBtn">Clear</button>
              </div>
              ${ui.playError ? `<div style="padding:10px 12px;border-radius:10px;background:rgba(244,63,94,0.12);border:1px solid rgba(244,63,94,0.4);font-size:12px;white-space:pre-wrap;">${escHtml(ui.playError)}</div>` : ''}
              <div class="air-out-box" id="airPlayOut"></div>
            </div>
          </section>
        ` : ''}

        ${ui.tab === 'ledger' ? `
          <section class="air-card">
            <div class="air-card-head">
              <span>📊 Live API Call &amp; Failover Ledger (${ledger.length})</span>
              <button type="button" class="air-btn danger" id="airClearLedgerBtn">🗑 Clear Ledger</button>
            </div>
            <div class="air-card-body" style="padding:0;overflow-x:auto;">
              <table style="width:100%;border-collapse:collapse;font-size:12px;">
                <thead>
                  <tr style="text-align:left;border-bottom:2px solid var(--border-strong);font-family:var(--font-mono);font-size:10.5px;color:var(--text-muted);">
                    <th style="padding:9px 12px;">TIME</th>
                    <th style="padding:9px 12px;">STATUS</th>
                    <th style="padding:9px 12px;">PROVIDER / MODEL</th>
                    <th style="padding:9px 12px;">TASK</th>
                    <th style="padding:9px 12px;">LATENCY</th>
                    <th style="padding:9px 12px;">DETAIL</th>
                  </tr>
                </thead>
                <tbody>
                  ${ledger.length ? ledger.map((r) => `
                    <tr style="border-bottom:1px solid var(--border-subtle);">
                      <td style="padding:8px 12px;font-family:var(--font-mono);font-size:11px;white-space:nowrap;">${new Date(r.at).toLocaleTimeString()}</td>
                      <td style="padding:8px 12px;"><span class="air-badge ${r.ok ? 'air-b-ok' : 'air-b-crit'}">${r.ok ? (r.failovered ? 'FAILOVER OK' : 'LIVE OK') : 'ERROR'}</span></td>
                      <td style="padding:8px 12px;font-family:var(--font-mono);">${escHtml(r.provider)} / <strong>${escHtml(r.model)}</strong></td>
                      <td style="padding:8px 12px;">${escHtml(r.task || 'ask')}</td>
                      <td style="padding:8px 12px;font-family:var(--font-mono);">${r.latencyMs}ms</td>
                      <td style="padding:8px 12px;color:var(--text-secondary);">${escHtml(r.note || '')}</td>
                    </tr>
                  `).join('') : `<tr><td colspan="6" style="padding:26px;text-align:center;color:var(--text-muted);">No live API calls recorded yet.</td></tr>`}
                </tbody>
              </table>
            </div>
          </section>
        ` : ''}
      </div>
    `;

    if (ui.tab === 'playground') {
      const outEl = activeContainer.querySelector('#airPlayOut');
      if (outEl) {
        if (ui.playOutput) renderRichInto(outEl, ui.playOutput);
        else outEl.innerHTML = `<span style="color:var(--text-muted);font-size:12.5px;">Click "Stream Deep Response" to test live formatted cards, tables, and interactive checklists.</span>`;
      }
    }

    wireEvents(ctx);
  }

  function wireEvents(ctx) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const guardByok = (label) => (window.OpsGuard ? window.OpsGuard.guardAction('ai:configure_byok', label) : window.OpsModules?.getUser?.()?.role !== 'exec');

    activeContainer.querySelectorAll('[data-air-tab]').forEach((btn) => btn.addEventListener('click', () => { ui.tab = btn.dataset.airTab; renderUI(ctx); }));
    activeContainer.querySelectorAll('[data-air-prov]').forEach((btn) => btn.addEventListener('click', () => {
      if (!guardByok('Switch AI Provider')) return;
      saveCfg({ activeProvider: btn.dataset.airProv, customModelOverride: '' });
      renderUI(ctx);
    }));
    q('airToggleShowBtn')?.addEventListener('click', () => {
      ui.showKey = !ui.showKey;
      const inp = q('airKeyInp');
      const btn = q('airToggleShowBtn');
      if (inp) inp.type = ui.showKey ? 'text' : 'password';
      if (btn) btn.textContent = ui.showKey ? 'Hide' : 'Show';
    });

    const persistFormInputs = () => {
      const cfg = loadCfg();
      const pid = cfg.activeProvider;
      const keyVal = q('airKeyInp') ? q('airKeyInp').value.trim() : cfg.keys[pid];
      const modelVal = q('airModelSel') ? q('airModelSel').value : cfg.models[pid];
      const overrideVal = q('airOverrideInp') ? q('airOverrideInp').value.trim() : cfg.customModelOverride;
      const modeVal = q('airModeSel') ? q('airModeSel').value : cfg.mode;
      const nextMode = keyVal && modeVal === 'local' && !q('airModeSel')?.dataset.userChanged ? 'live_strict' : modeVal;

      return saveCfg({
        mode: nextMode,
        userExplicitlyLockedOffline: nextMode === 'local',
        keys: { ...cfg.keys, [pid]: keyVal },
        models: { ...cfg.models, [pid]: modelVal },
        customModelOverride: overrideVal,
        autoFailover: q('airFailoverChk') ? q('airFailoverChk').checked : cfg.autoFailover,
        piiScrub: q('airPiiChk') ? q('airPiiChk').checked : cfg.piiScrub,
        enableCache: q('airCacheChk') ? q('airCacheChk').checked : cfg.enableCache,
        maxTokens: q('airMaxTokInp') ? Number(q('airMaxTokInp').value) : cfg.maxTokens
      });
    };

    q('airModeSel')?.addEventListener('change', (e) => { e.target.dataset.userChanged = '1'; persistFormInputs(); renderUI(ctx); });
    q('airModelSel')?.addEventListener('change', () => { persistFormInputs(); renderUI(ctx); });
    q('airFailoverChk')?.addEventListener('change', () => { persistFormInputs(); renderUI(ctx); });
    q('airPiiChk')?.addEventListener('change', () => persistFormInputs());
    q('airCacheChk')?.addEventListener('change', () => persistFormInputs());
    q('airMaxTokInp')?.addEventListener('change', () => persistFormInputs());

    q('airSaveBtn')?.addEventListener('click', () => {
      if (!guardByok('Save AI Gateway Config')) return;
      const saved = persistFormInputs();
      if (hasKeyFor(saved, saved.activeProvider) && saved.mode !== 'live_strict') saveCfg({ mode: 'live_strict', userExplicitlyLockedOffline: false });
      ctx.toast(`💾 Saved ${PROVIDERS[saved.activeProvider].short} config & activated Live Free AI!`);
      renderUI(ctx);
    });

    q('airClearKeyBtn')?.addEventListener('click', () => {
      if (!guardByok('Clear AI API Key')) return;
      const cfg = loadCfg();
      saveCfg({ keys: { ...cfg.keys, [cfg.activeProvider]: '' }, lastTest: null });
      ctx.toast(`Cleared ${PROVIDERS[cfg.activeProvider].short} API key.`);
      renderUI(ctx);
    });

    const doFetchModels = async () => {
      const cfg = persistFormInputs();
      ui.fetchingModels = true;
      renderUI(ctx);
      try {
        const list = await fetchLiveModels(cfg.activeProvider);
        ctx.toast(`🔄 Discovered ${list.length} live ${PROVIDERS[cfg.activeProvider].short} models!`);
      } catch (err) { ctx.toast(`❌ ${err.message}`); }
      ui.fetchingModels = false;
      renderUI(ctx);
    };
    q('airFetchModelsBtn')?.addEventListener('click', doFetchModels);
    q('airFetchModelsTopBtn')?.addEventListener('click', doFetchModels);

    const doCancelTest = () => {
      try { ui.testCtrl?.abort('USER_CANCELLED'); } catch {}
      ui.testCtrl = null; ui.testing = false;
      ctx.toast('⏹ Cancelled connection test.');
      renderUI(ctx);
    };
    q('airCancelTestBtn')?.addEventListener('click', doCancelTest);
    q('airCancelTestTopBtn')?.addEventListener('click', doCancelTest);

    const doTestConn = async () => {
      const cfg = persistFormInputs();
      if (hasKeyFor(cfg, cfg.activeProvider)) saveCfg({ mode: 'live_strict', userExplicitlyLockedOffline: false });
      ui.testCtrl = new AbortController();
      ui.testing = true;
      renderUI(ctx);
      const res = await window.OpsAI.testConnection(undefined, ui.testCtrl.signal);
      ui.testing = false; ui.testCtrl = null;
      ctx.toast(res.ok ? `✅ Live ${res.provider}/${res.model} verified in ${res.latencyMs}ms!` : (res.cancelled ? '⏹ Cancelled.' : `❌ ${res.error || 'Connection failed'}`));
      renderUI(ctx);
    };
    q('airTestBtn')?.addEventListener('click', doTestConn);
    q('airTestTopBtn')?.addEventListener('click', doTestConn);
    q('airRetryTestBtn')?.addEventListener('click', doTestConn);

    q('airPlayInp')?.addEventListener('input', (e) => { ui.playPrompt = e.target.value; });
    q('airPlayClearBtn')?.addEventListener('click', () => { ui.playOutput = ''; ui.playError = ''; ui.playMeta = ''; renderUI(ctx); });

    const runPlay = async () => {
      const prompt = (q('airPlayInp')?.value || ui.playPrompt).trim();
      if (!prompt) return;
      ui.playPrompt = prompt;
      ui.playCtrl = new AbortController();
      ui.playBusy = true; ui.playOutput = ''; ui.playError = ''; ui.playMeta = 'Streaming…';
      renderUI(ctx);

      let lastPaint = 0;
      const res = await executeAI({
        task: 'study_tutor',
        prompt,
        bypassCache: true,
        signal: ui.playCtrl.signal,
        onChunk: (_delta, full) => {
          ui.playOutput = full;
          const now = performance.now();
          if (now - lastPaint > 200) {
            lastPaint = now;
            const outEl = activeContainer?.querySelector('#airPlayOut');
            if (outEl) { outEl.style.whiteSpace = 'pre-wrap'; outEl.textContent = full; }
          }
        }
      });
      ui.playBusy = false; ui.playCtrl = null;
      if (res.ok) { ui.playOutput = res.text; ui.playMeta = `⚡ ${res.engine} • ${res.latencyMs}ms`; }
      else { ui.playError = res.text; ui.playMeta = res.cancelled ? 'Cancelled' : 'Error'; }
      renderUI(ctx);
    };

    q('airPlayRunBtn')?.addEventListener('click', runPlay);
    q('airPlayRetryBtn')?.addEventListener('click', runPlay);
    q('airPlayCancelBtn')?.addEventListener('click', () => { try { ui.playCtrl?.abort('USER_CANCELLED'); } catch {} });
    q('airClearLedgerBtn')?.addEventListener('click', () => { try { localStorage.removeItem(LS_LEDGER_KEY); } catch {} ctx.toast('Cleared API call ledger.'); renderUI(ctx); });
  }

  /* ------------------------------------------------------------------------
     10. PUBLIC window.OpsAI API
     ------------------------------------------------------------------------ */
  const OpsAI = {
    version: '2.3-clean-urls-50k',
    providers: PROVIDERS,
    getConfig: loadCfg,
    setConfig: saveCfg,
    saveProviderKey(providerId, apiKey, modelId) {
      const cfg = loadCfg();
      const pid = PROVIDERS[providerId] ? providerId : 'gemini';
      return saveCfg({
        activeProvider: pid,
        mode: String(apiKey || '').trim() || pid === 'ollama' ? 'live_strict' : cfg.mode,
        userExplicitlyLockedOffline: false,
        keys: { ...cfg.keys, [pid]: String(apiKey || '').trim() },
        models: modelId ? { ...cfg.models, [pid]: String(modelId).trim() } : cfg.models
      });
    },
    getModelOptions: getModelOptionsFor,
    fetchLiveModels,
    syncPublicModels: fetchLiveModels,
    scrubPII,
    getLedger: loadLedger,
    getExecutionPlan: () => buildExecutionPlan(loadCfg()),
    isLiveReady: () => {
      const c = loadCfg();
      return c.mode !== 'local' && buildExecutionPlan(c).length > 0;
    },
    hasGeminiKey: () => Boolean(String(loadCfg().keys?.gemini || '').trim()),
    abort: abortRequest,
    abortAll: abortAllRequests,
    ask: (opts) => executeAI(opts),
    stream: (opts) => executeAI(opts),

    async testConnection(providerOverride, signal = null) {
      const cfg = loadCfg();
      const pid = providerOverride || cfg.activeProvider;
      const model = cfg.customModelOverride || cfg.models[pid] || PROVIDERS[pid].defaultModel;
      const res = await executeAI({
        task: 'general',
        prompt: 'Reply with exactly: OPS360 LIVE OK',
        bypassCache: true,
        modelOverride: model,
        maxTokens: 64,
        signal,
        timeoutMs: 14000,
        singleAttemptOnly: true
      });
      const testMeta = {
        ok: Boolean(res.ok),
        cancelled: Boolean(res.cancelled),
        provider: res.provider || pid,
        model: res.model || model,
        latencyMs: res.latencyMs,
        error: res.ok ? '' : (res.errorDetail || res.text),
        at: new Date().toISOString()
      };
      saveCfg({ lastTest: testMeta });
      return testMeta;
    },

    triageTicket: (text) => executeAI({ task: 'triage', prompt: `Triage this ITIL ticket (Priority P0–P4, Category, Likely Root Cause, First 5 Concrete Actions):\n\n${text}` }),
    analyzeLog:   (logs) => executeAI({ task: 'log_analysis', prompt: `Analyze these production logs/errors thoroughly and provide root cause, blast radius, and safe remediation:\n\n${logs}` }),
    rewriteTone:  (draft) => executeAI({ task: 'tone_rewrite', prompt: `Rewrite into calm, empathetic, customer-safe executive American English (zero CLI commands or Jira IDs):\n\n${draft}` }),
    draftHandover:(notes) => executeAI({ task: 'handover', prompt: `Draft a thorough Follow-the-Sun shift handover briefing from these notes:\n\n${notes}` }),
    gradeQA:      (reply) => executeAI({ task: 'qa_grade', prompt: `Grade this support response out of 100 across Empathy, Clarity, Technical Accuracy, Ownership, and Next ETA, with 3 specific rewrites:\n\n${reply}` })
  };

  window.OpsAI = OpsAI;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => syncTopbarPill(loadCfg()));
  else syncTopbarPill(loadCfg());

  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      syncTopbarPill(loadCfg());
      renderUI(ctx);
    },
    unmount() {
      try { ui.testCtrl?.abort(); ui.playCtrl?.abort(); } catch {}
      activeContainer = null;
      activeCtx = null;
    }
  });
})();