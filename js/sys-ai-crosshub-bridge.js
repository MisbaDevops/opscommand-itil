/* ==========================================================================
   ROADMAP PART 5 OF 5: OpsCommand 360 — Cross-Hub Real Free-AI Bridge &
   Global Cancel / Retry HUD (Covers All 50 Modules Automatically)
   File: js/sys-ai-crosshub-bridge.js
   Exposes: window.OpsAIBridge
   ========================================================================== */
(function () {
  'use strict';

  if (window.__opsAiCrossHubBridgeLoaded) return;
  window.__opsAiCrossHubBridgeLoaded = true;

  const STATE = {
    inFlight: 0,
    startedAt: 0,
    activeTask: '',
    activeProviderLabel: '',
    timerHandle: null,
    hideErrorTimer: null,
    lastResult: null,
    lastCallParams: null,
    popOpen: false,
    sessionCalls: 0,
    sessionSuccess: 0,
    sessionErrors: 0,
    sessionCancelled: 0
  };

  let hudEl = null;
  let pillPopEl = null;

  /* ------------------------------------------------------------------------
     1. SCOPED STYLES (aib- prefix — TOP-LAYER HUD & TOPBAR QUICK POPOVER)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('aib-v1-styles')) return;
    const style = document.createElement('style');
    style.id = 'aib-v1-styles';
    style.textContent = `
      @keyframes aibPulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(0.84); }
      }
      @keyframes aibSlideIn {
        from { opacity: 0; transform: translate3d(-50%, -14px, 0); }
        to   { opacity: 1; transform: translate3d(-50%, 0, 0); }
      }

      /* === GLOBAL TOP-CENTER AI ACTIVITY & CANCEL / RECOVERY HUD === */
      #opsGlobalAiHud {
        position: fixed;
        top: 12px;
        left: 50%;
        transform: translate3d(-50%, 0, 0);
        z-index: 10020;
        max-width: calc(100vw - 24px);
        display: none;
        align-items: center;
        gap: 9px;
        flex-wrap: wrap;
        padding: 8px 13px;
        border-radius: 14px;
        background: #0b1220;
        color: #f8fafc;
        border: 1px solid rgba(56, 189, 248, 0.55);
        box-shadow: 0 14px 36px rgba(2, 6, 23, 0.42);
        font-family: var(--font-sans, system-ui, sans-serif);
        font-size: 12px;
        animation: aibSlideIn 190ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      #opsGlobalAiHud.visible { display: inline-flex; }
      #opsGlobalAiHud.err { border-color: rgba(244, 63, 94, 0.65); }
      #opsGlobalAiHud.ok  { border-color: rgba(16, 185, 129, 0.60); }

      .aib-dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: #38bdf8; flex-shrink: 0;
        animation: aibPulse 1.1s ease-in-out infinite;
      }
      #opsGlobalAiHud.err .aib-dot { background: #f43f5e; animation: none; }
      #opsGlobalAiHud.ok  .aib-dot { background: #10b981; animation: none; }

      .aib-hud-btn {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 4px 9px; border-radius: 8px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        background: rgba(30, 41, 59, 0.9); color: #f8fafc;
        font-size: 11px; font-weight: 750; cursor: pointer; white-space: nowrap;
      }
      .aib-hud-btn:hover { border-color: #38bdf8; background: rgba(14, 165, 233, 0.22); }
      .aib-hud-btn.danger { background: rgba(244, 63, 94, 0.22); border-color: rgba(244, 63, 94, 0.6); color: #fecdd3; }
      .aib-hud-btn.danger:hover { background: #e11d48; color: #fff; }
      .aib-hud-btn.primary { background: linear-gradient(135deg, #4f46e5, #0ea5e9); border-color: transparent; color: #fff; }

      /* === TOPBAR #aiEnginePill QUICK-SWITCHER POPOVER === */
      #opsAiPillPop {
        position: fixed;
        top: 62px;
        right: 16px;
        z-index: 10010;
        width: min(360px, calc(100vw - 24px));
        border-radius: 15px;
        background: var(--bg-surface, #ffffff);
        color: var(--text-primary, #0f172a);
        border: 1.5px solid var(--border-strong, rgba(56, 189, 248, 0.45));
        box-shadow: 0 20px 48px rgba(2, 6, 23, 0.30);
        overflow: hidden;
        font-family: var(--font-sans, system-ui, sans-serif);
      }
      html[data-theme="dark"] #opsAiPillPop { background: #0b1220; }
      html[data-theme="light"] #opsAiPillPop { background: #ffffff; }

      .aib-pop-head {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 11px 14px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
      }
      .aib-pop-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; font-size: 12px; }
      .aib-prov-row { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
      .aib-prov-chip {
        padding: 8px 10px; border-radius: 10px; border: 1.5px solid var(--border-subtle);
        background: var(--bg-elevated); color: var(--text-primary); text-align: left;
        cursor: pointer; display: flex; flex-direction: column; gap: 2px;
      }
      .aib-prov-chip:hover { border-color: var(--accent-primary); }
      .aib-prov-chip.active { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.12); }

      .aib-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 5px;
        padding: 6px 10px; border-radius: 9px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary);
        font-size: 11.5px; font-weight: 700; cursor: pointer; white-space: nowrap;
      }
      .aib-btn:hover { border-color: var(--accent-primary); }
      .aib-btn.primary { background: linear-gradient(135deg, #4f46e5, #0ea5e9); color: #fff; border-color: transparent; }
      .aib-btn.danger { background: rgba(244, 63, 94, 0.14); border-color: rgba(244, 63, 94, 0.45); color: var(--status-crit); }
    `;
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ------------------------------------------------------------------------
     2. GLOBAL FLOATING AI HUD (LIVE TIMER + ⏹ CANCEL + ERROR RECOVERY)
     ------------------------------------------------------------------------ */
  function ensureHud() {
    injectStyles();
    if (!hudEl || !document.body.contains(hudEl)) {
      hudEl = document.createElement('div');
      hudEl.id = 'opsGlobalAiHud';
      hudEl.setAttribute('role', 'status');
      hudEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(hudEl);
    }
    return hudEl;
  }

  function stopHudTimer() {
    if (STATE.timerHandle) {
      clearInterval(STATE.timerHandle);
      STATE.timerHandle = null;
    }
  }

  function hideHud() {
    stopHudTimer();
    if (STATE.hideErrorTimer) {
      clearTimeout(STATE.hideErrorTimer);
      STATE.hideErrorTimer = null;
    }
    if (hudEl) {
      hudEl.classList.remove('visible', 'err', 'ok');
    }
  }

  function showInFlightHud(taskLabel, providerLabel) {
    const el = ensureHud();
    if (STATE.hideErrorTimer) { clearTimeout(STATE.hideErrorTimer); STATE.hideErrorTimer = null; }
    el.classList.remove('err', 'ok');
    el.classList.add('visible');

    const renderRunning = () => {
      const sec = ((performance.now() - STATE.startedAt) / 1000).toFixed(1);
      el.innerHTML = `
        <span class="aib-dot"></span>
        <span><strong>${esc(providerLabel)}</strong> · ${esc(taskLabel)} <span style="font-family:var(--font-mono);color:#38bdf8;">${sec}s</span></span>
        <button type="button" class="aib-hud-btn danger" id="aibHudCancelBtn">⏹ Cancel</button>
      `;
      el.querySelector('#aibHudCancelBtn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const killed = window.OpsAI?.abortAll?.() || 0;
        STATE.inFlight = 0;
        showErrorOrNoticeHud(killed ? '⏹ AI request cancelled.' : '⏹ Stopped.', { cancelled: true });
      });
    };

    renderRunning();
    stopHudTimer();
    STATE.timerHandle = setInterval(() => {
      if (STATE.inFlight <= 0) { stopHudTimer(); return; }
      const timeSpan = el.querySelector('span[style*="font-mono"]');
      if (timeSpan) timeSpan.textContent = `${((performance.now() - STATE.startedAt) / 1000).toFixed(1)}s`;
    }, 150);
  }

  function showErrorOrNoticeHud(message, opts = {}) {
    const el = ensureHud();
    stopHudTimer();
    if (STATE.hideErrorTimer) { clearTimeout(STATE.hideErrorTimer); STATE.hideErrorTimer = null; }

    el.classList.remove('err', 'ok');
    el.classList.add('visible', opts.ok ? 'ok' : 'err');

    const cfg = window.OpsAI?.getConfig?.() || {};
    const altPid = cfg.activeProvider === 'gemini' ? 'groq' : 'gemini';
    const hasAltKey = Boolean(String(cfg.keys?.[altPid] || '').trim());

    el.innerHTML = `
      <span class="aib-dot"></span>
      <span style="max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(message)}">${esc(message)}</span>
      ${!opts.ok && hasAltKey ? `<button type="button" class="aib-hud-btn" id="aibHudSwitchBtn">⇄ Switch to ${altPid === 'groq' ? 'Groq' : 'Gemini'}</button>` : ''}
      ${!opts.ok ? `<button type="button" class="aib-hud-btn primary" id="aibHudByokBtn">🔑 Setup Key</button>` : ''}
      <button type="button" class="aib-hud-btn" id="aibHudCloseBtn" aria-label="Dismiss">✕</button>
    `;

    el.querySelector('#aibHudCloseBtn')?.addEventListener('click', hideHud);
    el.querySelector('#aibHudByokBtn')?.addEventListener('click', () => {
      hideHud();
      if (window.OpsCopilot?.openTab) window.OpsCopilot.openTab('byok');
      else window.OpsModules?.open?.('itil-ai-router');
    });
    el.querySelector('#aibHudSwitchBtn')?.addEventListener('click', () => {
      window.OpsAI?.setConfig?.({ activeProvider: altPid, customModelOverride: '' });
      showErrorOrNoticeHud(`✅ Switched primary AI to ${altPid.toUpperCase()}. Click Retry in your module.`, { ok: true });
    });

    STATE.hideErrorTimer = setTimeout(hideHud, opts.ok ? 3200 : 8500);
  }

  /* ------------------------------------------------------------------------
     3. WRAP window.OpsAI.ask() & .stream() FOR ALL 50 MODULES
     ------------------------------------------------------------------------ */
  function prettifyTaskName(task) {
    const map = {
      triage: 'Ticket Triage',
      log_analysis: 'Log Analysis',
      tone_rewrite: 'Executive Rewrite',
      handover: 'Ops Synthesis',
      qa_grade: 'QA Grading',
      study_tutor: 'AI Tutor',
      general: 'Live AI'
    };
    return map[task] || String(task || 'Live AI');
  }

  function enhanceLegacyPrompt(opts) {
    const out = { ...(opts || {}) };
    const cfg = window.OpsAI?.getConfig?.() || {};

    // Prevent older modules from accidentally forcing offline local mode when live free AI is ready!
    if (out.forceLocal === true && cfg.mode !== 'local' && window.OpsAI?.isLiveReady?.()) {
      out.forceLocal = false;
    }

    // If an older module omits systemPrompt, attach active-module context for sharper responses
    if (!out.systemPrompt && window.OpsCopilot?.getTelemetry) {
      try {
        const tel = window.OpsCopilot.getTelemetry();
        if (tel?.readingLabel) {
          out.systemPrompt = `You are the OpsCommand 360 AI Assistant (ITIL v4, Technical Product Support & SRE). The user is currently working inside "${tel.readingLabel}". Be accurate, concise, and actionable.`;
        }
      } catch {}
    }
    return out;
  }

  function normalizeResponseShape(res) {
    if (!res || typeof res !== 'object') return res;
    if (typeof res.text === 'string') {
      if (res.reply === undefined) res.reply = res.text;
      if (res.output === undefined) res.output = res.text;
      if (res.content === undefined) res.content = res.text;
      if (res.answer === undefined) res.answer = res.text;
    }
    return res;
  }

  function installOpsAiBridge() {
    const ai = window.OpsAI;
    if (!ai || ai.__crossHubWrapped) return Boolean(ai);

    const origAsk = typeof ai.ask === 'function' ? ai.ask.bind(ai) : null;
    const origStream = typeof ai.stream === 'function' ? ai.stream.bind(ai) : null;
    if (!origAsk) return false;

    const makeWrapped = (origFn) => async function wrappedCrossHubAI(opts = {}) {
      const enhanced = enhanceLegacyPrompt(opts);
      const cfg = ai.getConfig?.() || {};
      const pid = cfg.activeProvider || 'gemini';
      const provShort = ai.providers?.[pid]?.short || pid.toUpperCase();
      const modelShort = String(enhanced.modelOverride || cfg.customModelOverride || cfg.models?.[pid] || '').slice(0, 22);

      STATE.inFlight++;
      STATE.sessionCalls++;
      STATE.startedAt = performance.now();
      STATE.activeTask = prettifyTaskName(enhanced.task);
      STATE.activeProviderLabel = modelShort ? `${provShort} · ${modelShort}` : provShort;
      STATE.lastCallParams = enhanced;
      const callSeq = STATE.sessionCalls;

      // Only display HUD if a live key is configured (skip flashing on instant NO_API_KEY errors)
      const willCallCloud = cfg.mode !== 'local' && Boolean(ai.isLiveReady?.());
      if (willCallCloud) {
        showInFlightHud(STATE.activeTask, STATE.activeProviderLabel);
      }

      try {
        const rawRes = await origFn(enhanced);
        const res = normalizeResponseShape(rawRes);
        STATE.lastResult = res;

        if (res?.ok) {
          STATE.sessionSuccess++;
          if (STATE.inFlight <= 1 && callSeq === STATE.sessionCalls) hideHud();
        } else if (res?.cancelled) {
          STATE.sessionCancelled++;
          if (callSeq === STATE.sessionCalls || STATE.inFlight <= 1) {
            showErrorOrNoticeHud('⏹ Request cancelled.', { cancelled: true });
          }
        } else {
          STATE.sessionErrors++;
          const shortErr = res?.engine === 'NO_API_KEY'
            ? '🔑 Add a free Gemini or Groq key to run live AI.'
            : (res?.errorDetail || res?.text || 'Live AI request failed.').split('\n')[0].slice(0, 110);
          showErrorOrNoticeHud(shortErr, { ok: false });
        }
        return res;
      } catch (err) {
        STATE.sessionErrors++;
        showErrorOrNoticeHud(`⚠️ ${err?.message || 'Unexpected AI error'}`, { ok: false });
        throw err;
      } finally {
        STATE.inFlight = Math.max(0, STATE.inFlight - 1);
        if (STATE.inFlight === 0) stopHudTimer();
      }
    };

    ai.ask = makeWrapped(origAsk);
    ai.stream = makeWrapped(origStream || origAsk);
    ai.__crossHubWrapped = true;
    return true;
  }

  /* ------------------------------------------------------------------------
     4. INTERACTIVE TOPBAR #aiEnginePill QUICK-SWITCHER POPOVER
     ------------------------------------------------------------------------ */
  function closePillPopover() {
    STATE.popOpen = false;
    if (pillPopEl) {
      pillPopEl.remove();
      pillPopEl = null;
    }
  }

  function renderPillPopover() {
    closePillPopover();
    injectStyles();
    STATE.popOpen = true;

    const ai = window.OpsAI;
    const cfg = ai?.getConfig?.() || { activeProvider: 'gemini', keys: {}, models: {}, mode: 'live_strict' };
    const plan = ai?.getExecutionPlan?.() || [];
    const activePid = cfg.activeProvider || 'gemini';

    pillPopEl = document.createElement('div');
    pillPopEl.id = 'opsAiPillPop';
    pillPopEl.setAttribute('role', 'dialog');
    pillPopEl.setAttribute('aria-label', 'Live Free AI Switcher');
    pillPopEl.innerHTML = `
      <div class="aib-pop-head">
        <div>
          <strong style="font-size:13px;">⚡ Real Free-Tier AI Control</strong>
          <div style="font-size:10.5px;color:var(--text-muted);">${ai?.isLiveReady?.() ? 'Live Gemini / Groq Failover Armed' : 'Configure a Free Key to Activate'}</div>
        </div>
        <button type="button" class="aib-btn" style="padding:3px 8px;" id="aibPopClose">✕</button>
      </div>
      <div class="aib-pop-body">
        <div class="aib-prov-row">
          ${['gemini', 'groq'].map((pid) => {
            const p = ai?.providers?.[pid] || { short: pid, defaultModel: '' };
            const hasKey = Boolean(String(cfg.keys?.[pid] || '').trim());
            const mod = cfg.models?.[pid] || p.defaultModel || '';
            return `
              <button type="button" class="aib-prov-chip ${activePid === pid ? 'active' : ''}" data-aib-switch="${pid}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
                  <strong style="font-size:12px;">${esc(p.short)}</strong>
                  <span style="font-size:9.5px;font-weight:800;color:${hasKey ? 'var(--status-ok)' : 'var(--status-warn)'};">${hasKey ? '● READY' : '○ NO KEY'}</span>
                </div>
                <span style="font-size:10px;font-family:var(--font-mono);color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(mod)}</span>
              </button>
            `;
          }).join('')}
        </div>

        <div style="padding:8px 10px;border-radius:9px;background:var(--bg-elevated);font-size:11px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span>Failover Chain: <strong>${plan.length} model${plan.length === 1 ? '' : 's'}</strong></span>
          <span>Session: <strong>${STATE.sessionSuccess} OK</strong> · ${STATE.sessionErrors} Err</span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;">
          <button type="button" class="aib-btn primary" id="aibPopByokBtn">🔑 Free BYOK Setup</button>
          <button type="button" class="aib-btn" id="aibPopCopilotBtn">✨ Copilot (Alt+A)</button>
          <button type="button" class="aib-btn" id="aibPopPart03Btn">🤖 Full AI Gateway</button>
          <button type="button" class="aib-btn" id="aibPopAuditBtn">🧪 5-Part AI Audit</button>
        </div>
        ${STATE.inFlight > 0 ? `<button type="button" class="aib-btn danger" id="aibPopAbortBtn">⏹ Cancel Active AI Call</button>` : ''}
      </div>
    `;

    document.body.appendChild(pillPopEl);

    pillPopEl.querySelector('#aibPopClose')?.addEventListener('click', closePillPopover);
    pillPopEl.querySelectorAll('[data-aib-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.dataset.aibSwitch;
        const hasKey = Boolean(String(cfg.keys?.[pid] || '').trim());
        window.OpsAI?.setConfig?.({ activeProvider: pid, customModelOverride: '' });
        if (!hasKey) {
          closePillPopover();
          window.OpsCopilot?.openTab?.('byok');
        } else {
          renderPillPopover();
        }
      });
    });
    pillPopEl.querySelector('#aibPopByokBtn')?.addEventListener('click', () => {
      closePillPopover();
      window.OpsCopilot?.openTab?.('byok');
    });
    pillPopEl.querySelector('#aibPopCopilotBtn')?.addEventListener('click', () => {
      closePillPopover();
      window.OpsCopilot?.open?.('', 'tutor');
    });
    pillPopEl.querySelector('#aibPopPart03Btn')?.addEventListener('click', () => {
      closePillPopover();
      window.OpsModules?.open?.('itil-ai-router');
    });
    pillPopEl.querySelector('#aibPopAuditBtn')?.addEventListener('click', () => {
      const aud = runFullAiAudit();
      closePillPopover();
      showErrorOrNoticeHud(`✅ 5-Part Free-AI Audit: ${aud.partsPassed}/5 parts online • ${aud.liveReady ? `LIVE (${aud.activeModel})` : 'Ready for API Key'}`, { ok: aud.partsPassed === 5 });
    });
    pillPopEl.querySelector('#aibPopAbortBtn')?.addEventListener('click', () => {
      window.OpsAI?.abortAll?.();
      closePillPopover();
    });
  }

  function wireTopbarAiPill() {
    document.addEventListener('click', (e) => {
      const pill = e.target.closest?.('#aiEnginePill');
      if (pill) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (STATE.popOpen) closePillPopover();
        else renderPillPopover();
        return;
      }
      if (STATE.popOpen && pillPopEl && !pillPopEl.contains(e.target)) {
        closePillPopover();
      }
    }, true);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && STATE.popOpen) closePillPopover();
    });
  }

  /* ------------------------------------------------------------------------
     5. 5-PART REAL FREE-AI ROADMAP VERIFICATION AUDIT
     ------------------------------------------------------------------------ */
  function runFullAiAudit() {
    const cfg = window.OpsAI?.getConfig?.() || {};
    const activePid = cfg.activeProvider || 'gemini';
    const activeModel = cfg.customModelOverride || cfg.models?.[activePid] || '';

    const parts = {
      part1_routerV2:        Boolean(window.OpsAI?.version) && typeof window.OpsAI?.abortAll === 'function',
      part2_copilotCoachHL:  window.OpsCopilot?.version === '2.0-study-coach' && typeof window.OpsCopilot?.explainSelection === 'function',
      part3_transcriptLab6:  Boolean(window.OpsAcadNotes?.version) && typeof window.OpsAcadNotes?.renderTranscriptTab === 'function',
      part4_videoCopilotV2:  Boolean(window.OpsAcadTutor?.version) && typeof window.OpsAcadTutor?.askCopilot === 'function',
      part5_crossHubBridge:  Boolean(window.OpsAI?.__crossHubWrapped)
    };
    const partsPassed = Object.values(parts).filter(Boolean).length;

    const hubApis = {
      OpsKB: Boolean(window.OpsKB),
      OpsRAG: Boolean(window.OpsRAG),
      OpsIncidentSim: Boolean(window.OpsIncidentSim),
      OpsDrills: Boolean(window.OpsDrills),
      OpsAutomator: Boolean(window.OpsAutomator),
      OpsPublisher: Boolean(window.OpsPublisher),
      OpsWallboard: Boolean(window.OpsWallboard),
      OpsDeployer: Boolean(window.OpsDeployer)
    };

    return {
      bridgeVersion: '1.0-crosshub-free-ai',
      partsPassed,
      totalParts: 5,
      all5PartsLive: partsPassed === 5,
      parts,
      liveReady: Boolean(window.OpsAI?.isLiveReady?.()),
      mode: cfg.mode || 'unknown',
      activeProvider: activePid,
      activeModel,
      failoverChainCount: (window.OpsAI?.getExecutionPlan?.() || []).length,
      sessionStats: {
        calls: STATE.sessionCalls,
        ok: STATE.sessionSuccess,
        errors: STATE.sessionErrors,
        cancelled: STATE.sessionCancelled
      },
      hubApisOnline: `${Object.values(hubApis).filter(Boolean).length}/${Object.keys(hubApis).length}`
    };
  }

  /* ------------------------------------------------------------------------
     6. BOOTSTRAP & PUBLIC API
     ------------------------------------------------------------------------ */
  function boot() {
    injectStyles();
    installOpsAiBridge();
    wireTopbarAiPill();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.OpsAIBridge = {
    version: '1.0-crosshub-free-ai',
    runAudit: runFullAiAudit,
    cancelAll: () => window.OpsAI?.abortAll?.() || 0,
    openQuickSwitcher: renderPillPopover,
    closeQuickSwitcher: closePillPopover,
    getSessionStats: () => ({
      inFlight: STATE.inFlight,
      calls: STATE.sessionCalls,
      ok: STATE.sessionSuccess,
      errors: STATE.sessionErrors,
      cancelled: STATE.sessionCancelled
    })
  };
})();