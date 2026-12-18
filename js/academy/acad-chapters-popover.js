/* ==========================================================================
   PART 45.09: OpsCommand 360 — Chapters, Takeaways & Highlight-to-Explain
   File: js/academy/acad-chapters-popover.js
   Exposes: window.OpsAcadChapters
   ========================================================================== */
(function () {
  'use strict';

  const CUSTOM_CH_KEY = 'ops360_academy_custom_chapters_v1';

  /* ------------------------------------------------------------------------
     1. RUNTIME STATE & HELPERS (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let activePopoverEl = null;
  let globalDismissWired = false;
  const attachedScopes = new Map(); // element -> { handler, getCtx }
  let customChaptersMap = loadCustomChapters();

  function getCore() {
    return window.OpsAcadCore || null;
  }

  function getSyl() {
    return window.OpsAcadSyllabus || null;
  }

  function getPlayer() {
    return window.OpsAcadPlayer || null;
  }

  function esc(s) {
    return getCore()?.escapeHtml ? getCore().escapeHtml(s) : String(s ?? '');
  }

  function fmtTime(sec) {
    return getCore()?.formatTime ? getCore().formatTime(sec) : '0:00';
  }

  function loadCustomChapters() {
    try {
      const raw = localStorage.getItem(CUSTOM_CH_KEY);
      if (raw) return JSON.parse(raw) || {};
    } catch {}
    return {};
  }

  function saveCustomChapters() {
    try {
      localStorage.setItem(CUSTOM_CH_KEY, JSON.stringify(customChaptersMap));
    } catch {}
  }

  function getChaptersForVideo(video) {
    if (!video) return [];
    const base = Array.isArray(video.chapters) ? video.chapters.map((c) => ({ ...c, isCustom: false })) : [];
    const extra = Array.isArray(customChaptersMap[video.id])
      ? customChaptersMap[video.id].map((c) => ({ ...c, isCustom: true }))
      : [];
    const combined = [...base, ...extra].sort((a, b) => Number(a.timeSec || 0) - Number(b.timeSec || 0));
    return combined.length ? combined : [{ timeSec: 0, label: 'Start of Video', isCustom: false }];
  }

  function addCustomChapter(videoId, timeSec, label) {
    const clean = String(label || '').trim();
    if (!videoId || !clean) return null;
    customChaptersMap[videoId] = customChaptersMap[videoId] || [];
    const entry = {
      id: 'CH-' + Date.now().toString(36),
      timeSec: Math.max(0, Math.floor(Number(timeSec || 0))),
      label: clean.slice(0, 72)
    };
    customChaptersMap[videoId].push(entry);
    saveCustomChapters();
    return entry;
  }

  function removeCustomChapter(videoId, chId) {
    if (!customChaptersMap[videoId]) return;
    customChaptersMap[videoId] = customChaptersMap[videoId].filter((c) => c.id !== chId);
    saveCustomChapters();
  }

  /* ------------------------------------------------------------------------
     2. HIGHLIGHT-TO-EXPLAIN INSTANT POPOVER ENGINE (GLOSSARY + RAG + OpsAI)
     ------------------------------------------------------------------------ */
  function hidePopover() {
    if (activePopoverEl) {
      activePopoverEl.remove();
      activePopoverEl = null;
    }
  }

  let onDocMouseDown = null;
  let onDocKeyDown = null;

  function ensureGlobalDismiss() {
    if (globalDismissWired) return;
    globalDismissWired = true;
    onDocMouseDown = (e) => {
      if (activePopoverEl && !activePopoverEl.contains(e.target)) {
        hidePopover();
      }
    };
    onDocKeyDown = (e) => {
      if (e.key === 'Escape' && activePopoverEl) hidePopover();
    };
    document.addEventListener('mousedown', onDocMouseDown);
    document.addEventListener('keydown', onDocKeyDown);
  }

  function removeGlobalDismiss() {
    if (!globalDismissWired) return;
    if (onDocMouseDown) document.removeEventListener('mousedown', onDocMouseDown);
    if (onDocKeyDown) document.removeEventListener('keydown', onDocKeyDown);
    onDocMouseDown = null;
    onDocKeyDown = null;
    globalDismissWired = false;
  }

  function positionPopover(popEl, rect) {
    const pad = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    popEl.style.left = `${pad}px`;
    popEl.style.top = `${pad}px`;

    const pw = popEl.offsetWidth || 350;
    const ph = popEl.offsetHeight || 180;

    let left = (rect?.left ?? vw / 2 - pw / 2) + ((rect?.width || 0) / 2) - pw / 2;
    left = Math.max(pad, Math.min(vw - pw - pad, left));

    let top = (rect?.bottom ?? vh / 2) + 10;
    if (top + ph + pad > vh && (rect?.top ?? 0) - ph - 10 > pad) {
      top = rect.top - ph - 10;
    } else {
      top = Math.max(pad, Math.min(vh - ph - pad, top));
    }

    popEl.style.left = `${Math.round(left)}px`;
    popEl.style.top = `${Math.round(top)}px`;
  }

  function lookupLocalKnowledge(selectedText) {
    const syl = getSyl();
    const glossaryHit = syl?.lookupGlossary ? syl.lookupGlossary(selectedText) : null;

    let ragHit = null;
    try {
      if (window.OpsRAG?.search) {
        const hits = window.OpsRAG.search(selectedText, { audience: 'internal', topK: 1, minScorePct: 24 });
        if (hits && hits[0]) {
          ragHit = {
            docId: hits[0].chunk.docId,
            title: hits[0].chunk.title,
            scorePct: hits[0].scorePct,
            snippet: hits[0].chunk.text.replace(/\s+/g, ' ').slice(0, 190)
          };
        }
      }
    } catch {}

    return { glossaryHit, ragHit };
  }

  function explainSelection(rawText, rect, ctx = {}) {
    const clean = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!clean || clean.length < 2 || clean.length > 140) return;

    hidePopover();
    ensureGlobalDismiss();

    const { glossaryHit, ragHit } = lookupLocalKnowledge(clean);
    const pop = document.createElement('div');
    pop.className = 'acd-popover';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'Highlight to Explain');

    const activeVideo = ctx.video || getPlayer()?.getActiveVideo?.() || null;

    const buildBodyHtml = (aiText = '', aiBusy = false) => {
      let mainBlock = '';
      if (glossaryHit) {
        mainBlock = `
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
            <span class="acd-badge acd-b-ok">📘 ITIL / SRE GLOSSARY</span>
            <span class="acd-badge acd-b-info">M${glossaryHit.month} • W${glossaryHit.week}</span>
          </div>
          <strong style="font-size:13px;color:var(--accent-primary);display:block;margin-bottom:4px;">${esc(glossaryHit.term)}</strong>
          <div style="font-size:12px;line-height:1.55;">${esc(glossaryHit.def)}</div>
          ${glossaryHit.examTip ? `<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(16,185,129,0.10);color:var(--status-ok);font-size:11.5px;">💡 <strong>Exam Tip:</strong> ${esc(glossaryHit.examTip)}</div>` : ''}
        `;
      } else if (ragHit) {
        mainBlock = `
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:5px;">
            <span class="acd-badge acd-b-ai">🧠 PART 42 RAG MATCH (${ragHit.scorePct}%)</span>
            <span class="acd-badge acd-b-muted">${esc(ragHit.docId)}</span>
          </div>
          <strong style="font-size:12.5px;display:block;margin-bottom:4px;">${esc(ragHit.title)}</strong>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${esc(ragHit.snippet)}…</div>
        `;
      } else {
        mainBlock = `
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">
            No exact offline glossary match for <strong>"${esc(clean)}"</strong>. Click <strong>🤖 Deep Explain</strong> below for an instant ITIL v4 &amp; SRE explanation tailored to this video.
          </div>
        `;
      }

      const aiSection = aiBusy
        ? `<div style="margin-top:8px;padding:8px 10px;border-radius:9px;background:var(--bg-input);font-size:11.5px;color:var(--accent-primary);">⏳ Generating contextual explanation via Part 03 OpsAI…</div>`
        : aiText
        ? `<div style="margin-top:8px;padding:8px 10px;border-radius:9px;background:var(--bg-input);border:1px solid rgba(124,92,255,0.32);font-size:12px;line-height:1.55;max-height:150px;overflow-y:auto;white-space:pre-wrap;">${esc(aiText)}</div>`
        : '';

      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--border-subtle);">
          <span style="font-family:var(--font-mono);font-size:11px;font-weight:800;color:var(--accent-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            ✨ "${esc(clean.slice(0, 38))}${clean.length > 38 ? '…' : ''}"
          </span>
          <button type="button" class="acd-btn sm" id="acdPopCloseBtn" style="padding:2px 6px;">✕</button>
        </div>
        ${mainBlock}
        ${aiSection}
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;padding-top:8px;border-top:1px solid var(--border-subtle);">
          <button type="button" class="acd-btn ai sm" id="acdPopAiBtn" ${aiBusy ? 'disabled' : ''}>🤖 Deep Explain</button>
          ${activeVideo ? `<button type="button" class="acd-btn sm" id="acdPopNoteBtn">📝 Stamp to Notes</button>` : ''}
          <button type="button" class="acd-btn sm" id="acdPopCopyBtn">📋 Copy</button>
        </div>
      `;
    };

    let currentAiText = '';
    const paint = (busy = false) => {
      pop.innerHTML = buildBodyHtml(currentAiText, busy);
      positionPopover(pop, rect);

      pop.querySelector('#acdPopCloseBtn')?.addEventListener('click', hidePopover);

      pop.querySelector('#acdPopCopyBtn')?.addEventListener('click', () => {
        const toCopy = currentAiText || (glossaryHit ? `${glossaryHit.term}: ${glossaryHit.def}` : ragHit ? ragHit.snippet : clean);
        getCore()?.copyText(toCopy);
        ctx.toast?.('📋 Copied explanation to clipboard.');
      });

      pop.querySelector('#acdPopNoteBtn')?.addEventListener('click', () => {
        if (!activeVideo || !getCore()) return;
        const sec = Math.floor(getPlayer()?.getCurrentTime?.() || 0);
        const body = currentAiText
          ? `[${clean}] ${currentAiText.slice(0, 240)}`
          : glossaryHit
          ? `[${glossaryHit.term}] ${glossaryHit.def}`
          : `[Highlight] ${clean}`;
        getCore().addNote(activeVideo.id, {
          timeSec: sec,
          month: activeVideo.month,
          week: activeVideo.week,
          text: body
        });
        ctx.toast?.(`📝 Stamped "${clean.slice(0, 24)}" into Notes at ${fmtTime(sec)}!`);
        ctx.onNoteAdded?.();
        hidePopover();
      });

      pop.querySelector('#acdPopAiBtn')?.addEventListener('click', async () => {
        if (!window.OpsAI) {
          ctx.toast?.('Load Part 03 AI Gateway for Deep Explain.');
          return;
        }
        paint(true);
        try {
          const vidCtx = activeVideo ? `Video: "${activeVideo.title}" (M${activeVideo.month}•W${activeVideo.week}, ${activeVideo.category})` : 'ITIL v4 & SRE Certification Study';
          const res = await window.OpsAI.ask({
            task: 'tone_rewrite',
            prompt: `Explain the highlighted term/phrase concisely in 3 bullet points (Definition, Real Support/SRE Example, and 1 ITIL v4 Exam Tip).\n\nCONTEXT: ${vidCtx}\nHIGHLIGHTED TEXT: "${clean}"`
          });
          currentAiText = String(res?.text || 'No response generated.').trim();
        } catch {
          currentAiText = 'Unable to reach OpsAI right now — offline glossary explanation remains available above.';
        }
        paint(false);
      });
    };

    document.body.appendChild(pop);
    activePopoverEl = pop;
    paint(false);
  }

  function attachHighlightScope(rootEl, getCtxFn) {
    if (!rootEl) return;
    attachedScopes.forEach((info, el) => {
      if (!document.body.contains(el)) {
        el.removeEventListener('mouseup', info.handler);
        el.removeEventListener('touchend', info.handler);
        attachedScopes.delete(el);
      }
    });
    if (attachedScopes.has(rootEl)) {
      const prev = attachedScopes.get(rootEl);
      rootEl.removeEventListener('mouseup', prev.handler);
      rootEl.removeEventListener('touchend', prev.handler);
    }

    const handler = (ev) => {
      const tag = (ev.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || tag === 'a') return;

      setTimeout(() => {
        const sel = window.getSelection?.();
        if (!sel || sel.isCollapsed) return;
        const txt = sel.toString().replace(/\s+/g, ' ').trim();
        if (txt.length < 2 || txt.length > 140) return;

        // Ensure selection lives inside this attached study zone
        const anchorNode = sel.anchorNode;
        if (anchorNode && !rootEl.contains(anchorNode)) return;

        try {
          const range = sel.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          if (rect && (rect.width > 0 || rect.height > 0)) {
            const ctx = typeof getCtxFn === 'function' ? getCtxFn() : (getCtxFn || {});
            explainSelection(txt, rect, ctx);
          }
        } catch {}
      }, 20);
    };

    rootEl.addEventListener('mouseup', handler);
    rootEl.addEventListener('touchend', handler);
    attachedScopes.set(rootEl, { handler, getCtxFn });
  }

  function detachHighlightScopes() {
    attachedScopes.forEach((info, el) => {
      el.removeEventListener('mouseup', info.handler);
      el.removeEventListener('touchend', info.handler);
    });
    attachedScopes.clear();
    removeGlobalDismiss();
    hidePopover();
  }

  /* ------------------------------------------------------------------------
     3. LIVE ACTIVE-CHAPTER HIGHLIGHT SYNC (CALLED ON PLAYER TIME UPDATE)
     ------------------------------------------------------------------------ */
  function syncActiveChapter(container, currentSec) {
    if (!container) return;
    const pills = Array.from(container.querySelectorAll('[data-ch-sec]'));
    if (!pills.length) return;
    const sec = Number(currentSec || 0);
    let activeIdx = 0;
    pills.forEach((p, idx) => {
      const start = Number(p.dataset.chSec || 0);
      if (sec >= start) activeIdx = idx;
    });
    pills.forEach((p, idx) => {
      const isAct = idx === activeIdx;
      p.style.borderColor = isAct ? 'var(--accent-primary)' : '';
      p.style.background = isAct ? 'rgba(14, 165, 233, 0.16)' : '';
    });
  }

  /* ------------------------------------------------------------------------
     4. RENDER DOCK TAB 1: CHAPTERS, TAKEAWAYS & EXAM CONTEXT
     ------------------------------------------------------------------------ */
  function render(container, video, callbacks = {}) {
    if (!container) return;
    if (!video) {
      container.innerHTML = `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:13px;">Select any video to view interactive chapters and ITIL v4 exam takeaways.</div>`;
      return;
    }

    const syl = getSyl();
    const player = getPlayer();
    const chapters = getChaptersForVideo(video);
    const weekObj = syl?.getWeek?.(video.week);
    const takeaways = Array.isArray(video.takeaways) && video.takeaways.length
      ? video.takeaways
      : ['Highlight any concept or keyword in this panel to trigger an instant ITIL v4 & SRE explanation.'];
    const curSec = Math.floor(player?.getCurrentTime?.() || 0);
    const modLabels = player?.MODULE_LABELS || {};

    // Quick clickable glossary pills from this week's concepts
    const quickTerms = (weekObj?.keyConcepts || []).slice(0, 6).map((kc) => kc.term.replace(/^\d+\.\s*/, ''));

    container.innerHTML = `
      <div id="acdChaptersStudyZone" style="display:flex;flex-direction:column;gap:15px;">
        <!-- JUMP TO VIDEO CHAPTERS -->
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span style="font-family:var(--font-mono);font-size:11px;font-weight:800;letter-spacing:0.05em;color:var(--text-muted);text-transform:uppercase;">
              JUMP TO VIDEO CHAPTERS (${chapters.length})
            </span>
            <button type="button" class="acd-btn sm" id="acdToggleAddChBtn">➕ Pin Chapter at ${esc(fmtTime(curSec))}</button>
          </div>

          <div id="acdAddChRow" style="display:none;gap:7px;flex-wrap:wrap;padding:9px 11px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
            <input type="text" id="acdNewChLabel" class="acd-input" style="flex:1;min-width:180px;padding:6px 10px;font-size:12px;" placeholder="Chapter label (e.g. HikariCP Pool Ratio Fix)..." />
            <input type="number" id="acdNewChSec" class="acd-input" style="width:92px;padding:6px 10px;font-size:12px;font-family:var(--font-mono);" value="${curSec}" min="0" title="Timestamp in seconds" />
            <button type="button" class="acd-btn primary sm" id="acdSaveChBtn">Save Marker</button>
          </div>

          <div class="acd-chapter-pills">
            ${chapters.map((ch) => `
              <button type="button" class="acd-chapter-pill" data-ch-sec="${Number(ch.timeSec || 0)}" title="Jump to ${esc(fmtTime(ch.timeSec))}">
                <span class="acd-chapter-ts">${esc(fmtTime(ch.timeSec))}</span>
                <span>${esc(ch.label)}</span>
                ${ch.isCustom && ch.id ? `<span data-del-ch="${esc(ch.id)}" style="margin-left:3px;opacity:0.6;font-size:10px;" title="Remove custom marker">✕</span>` : ''}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- CORE ITIL v4 & SRE TAKEAWAYS -->
        <div style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span style="font-family:var(--font-mono);font-size:11px;font-weight:800;letter-spacing:0.05em;color:var(--text-muted);text-transform:uppercase;">
              CORE ITIL v4 &amp; SRE TAKEAWAYS
            </span>
            <span class="acd-badge acd-b-info">M${video.month} • W${video.week}${weekObj ? ` · ${esc(weekObj.shortTitle)}` : ''}</span>
          </div>

          <ul style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px;font-size:13px;line-height:1.6;color:var(--text-primary);">
            ${takeaways.map((t) => `<li>${esc(t)}</li>`).join('')}
          </ul>

          <div style="font-size:11.5px;color:var(--text-muted);padding:7px 11px;border-radius:9px;background:var(--bg-elevated);border:1px dashed var(--border-strong);">
            ✨ <strong>Tip:</strong> Highlight any term or phrase above (or click a Week ${video.week} concept chip below) to trigger your instant <strong>Highlight-to-Explain</strong> popover.
          </div>
        </div>

        <!-- CLICKABLE WEEK CONCEPT CHIPS -->
        ${quickTerms.length ? `
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <span style="font-family:var(--font-mono);font-size:10.5px;font-weight:800;color:var(--text-muted);text-transform:uppercase;">EXPLAIN CONCEPTS:</span>
            ${quickTerms.map((term) => `
              <button type="button" class="acd-btn sm" data-quick-term="${esc(term)}">📘 ${esc(term)}</button>
            `).join('')}
          </div>
        ` : ''}

        <!-- MATCHED WEEK EXAM TRAP & HANDS-ON LAB CARD -->
        ${weekObj ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:11px;">
            <div style="padding:12px 14px;border-radius:12px;background:rgba(244,63,94,0.07);border:1px solid rgba(244,63,94,0.28);display:flex;flex-direction:column;gap:5px;">
              <strong style="font-size:12px;color:var(--status-crit);">⚠️ Week ${weekObj.week} AXELOS Exam Trap</strong>
              <div style="font-size:12px;line-height:1.55;color:var(--text-primary);">${esc(weekObj.examTraps?.[0] || '')}</div>
            </div>
            <div style="padding:12px 14px;border-radius:12px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.30);display:flex;flex-direction:column;gap:6px;">
              <strong style="font-size:12px;color:var(--status-ok);">🧪 Week ${weekObj.week} Hands-On OpsCommand Lab</strong>
              <div style="font-size:12px;line-height:1.5;color:var(--text-primary);">${esc(weekObj.opsLab?.title || '')}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;">
                <button type="button" class="acd-btn primary sm" id="acdChOpenWeekBtn">📖 Full Week ${weekObj.week} Guide</button>
                ${weekObj.opsLab?.moduleId ? `<button type="button" class="acd-btn sm" data-ch-jump="${esc(weekObj.opsLab.moduleId)}">${esc(weekObj.opsLab.moduleLabel || modLabels[weekObj.opsLab.moduleId] || 'Open Lab')} ↗</button>` : ''}
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;

    // Wire Chapter Jumps & Custom Chapter Pinning
    container.querySelectorAll('[data-ch-sec]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const delSpan = e.target.closest?.('[data-del-ch]');
        if (delSpan) {
          e.stopPropagation();
          removeCustomChapter(video.id, delSpan.dataset.delCh);
          callbacks.toast?.('Removed custom chapter marker.');
          render(container, video, callbacks);
          return;
        }
        const sec = Number(btn.dataset.chSec || 0);
        if (callbacks.onSeek) callbacks.onSeek(sec);
        else getPlayer()?.seekTo?.(sec, true);
        syncActiveChapter(container, sec);
      });
    });

    const addRow = container.querySelector('#acdAddChRow');
    container.querySelector('#acdToggleAddChBtn')?.addEventListener('click', () => {
      if (!addRow) return;
      const open = addRow.style.display !== 'flex';
      addRow.style.display = open ? 'flex' : 'none';
      if (open) {
        const secInp = container.querySelector('#acdNewChSec');
        if (secInp) secInp.value = String(Math.floor(getPlayer()?.getCurrentTime?.() || 0));
        container.querySelector('#acdNewChLabel')?.focus();
      }
    });

    container.querySelector('#acdSaveChBtn')?.addEventListener('click', () => {
      const lbl = container.querySelector('#acdNewChLabel')?.value || '';
      const sec = Number(container.querySelector('#acdNewChSec')?.value || 0);
      if (!lbl.trim()) { callbacks.toast?.('Enter a short chapter label first.'); return; }
      addCustomChapter(video.id, sec, lbl);
      callbacks.toast?.(`📌 Pinned custom chapter "${lbl.trim()}" at ${fmtTime(sec)}!`);
      render(container, video, callbacks);
    });

    // Quick Concept Chips -> instant popover
    container.querySelectorAll('[data-quick-term]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rect = btn.getBoundingClientRect();
        explainSelection(btn.dataset.quickTerm, rect, { video, toast: callbacks.toast, onNoteAdded: callbacks.onNoteAdded });
      });
    });

    // Week Guide & Live OpsCommand Module Jumps
    container.querySelector('#acdChOpenWeekBtn')?.addEventListener('click', () => {
      callbacks.onOpenWeek?.(video.week);
    });
    container.querySelectorAll('[data-ch-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.chJump;
        if (callbacks.onJumpModule) callbacks.onJumpModule(modId);
        else window.OpsModules?.open?.(modId);
      });
    });

    // Attach Highlight-to-Explain on this study panel
    const zone = container.querySelector('#acdChaptersStudyZone');
    attachHighlightScope(zone, () => ({
      video,
      toast: callbacks.toast,
      onNoteAdded: callbacks.onNoteAdded
    }));

    syncActiveChapter(container, curSec);
  }

  /* ------------------------------------------------------------------------
     5. EXPOSE GLOBAL API: window.OpsAcadChapters
     ------------------------------------------------------------------------ */
  window.OpsAcadChapters = {
    render,
    syncActiveChapter,
    getChaptersForVideo,
    addCustomChapter,
    removeCustomChapter,
    attachHighlightScope,
    detachHighlightScopes,
    explainSelection,
    hidePopover
  };
})();