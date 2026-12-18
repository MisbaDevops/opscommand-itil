/* ==========================================================================
   PART 52 (v2.0): OpsCommand 360 — ITIL 4 Timed Exam & Leitner SR Engine
   Pure ITIL 4 Foundation + Application Support Edition:
     - PeopleCert Timed Mode (60m Standard / 75m ESL) + Guided Study Mode
     - Flag-for-Review grid, Keyboard shortcuts (1–4, F, ←/→) & Phone sticky bar
     - Official 65% (26/40) Pass Bar + ≥85% (34/40) Mastery Target indicators
     - Automatic Leitner 5-Box Spaced-Repetition Queue for missed/flagged Qs
     - Live OpsAI Post-Exam ITIL 4 & Application Support Coach (with Cancel)
   File: js/cert-exam-engine.js
   Exposes: window.OpsExamEngine (100% compatible with Parts 53, 54, 55, 56)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID   = 'cert-exam-engine';
  const LS_ATTEMPTS = 'ops360_cert_attempts_v1';
  const LS_LEITNER  = 'ops360_cert_leitner_v1';

  const PROFILES = {
    itil4: {
      id: 'itil4',
      label: 'ITIL 4 Foundation',
      vendor: 'PeopleCert / AXELOS',
      durationMin: 60,
      targetQs: 40,
      scoring: 'percent',
      passPct: 65,
      passLabel: '65% (26/40)'
    }
  };

  const LEITNER_DAYS = [0, 1, 3, 7, 14];

  const BUILTIN_BANKS = [
    {
      id: 'calib-itil4-starter',
      examId: 'itil4',
      title: 'ITIL 4 App Support Calibration Warmup (4 AXELOS Traps)',
      durationMin: 6,
      questions: [
        {
          id: 'cal-itil-1',
          domain: 'LO1 Key Concepts',
          stem: 'Which term describes the functionality offered by a product or service to meet a particular need?',
          options: ['Warranty', 'Utility', 'Outcome', 'Output'],
          answerIndex: 1,
          rationale: 'Utility = "fit for purpose" (what the service does). Warranty = "fit for use" (availability, capacity, security, continuity).'
        },
        {
          id: 'cal-itil-2',
          domain: 'LO2 Guiding Principles',
          stem: 'An Application Support team automates noisy alert routing BEFORE removing duplicate false alerts. Which ITIL 4 Guiding Principle are they violating FIRST?',
          options: ['Collaborate and promote visibility', 'Optimize and automate', 'Focus on value', 'Start where you are'],
          answerIndex: 1,
          rationale: '"Optimize and automate" mandates simplifying and optimizing workflows BEFORE automating them.'
        },
        {
          id: 'cal-itil-3',
          domain: 'LO6 15 Practices Recall',
          stem: 'CI/CD pushes a new app version to production servers Monday night, and Product enables the feature flag for users Wednesday morning. Which TWO practices are Monday and Wednesday respectively?',
          options: ['Release, then Deployment', 'Deployment, then Release', 'Change Enablement, then Problem', 'ITAM, then CMDB'],
          answerIndex: 1,
          rationale: 'Deployment Management moves components into live environments; Release Management makes features available for use.'
        },
        {
          id: 'cal-itil-4',
          domain: 'LO7 7 Core Practices',
          stem: 'Which type of change is pre-authorized, low-risk, well-understood, and follows a documented procedure?',
          options: ['Normal change', 'Emergency change', 'Standard change', 'Major change'],
          answerIndex: 2,
          rationale: 'Standard changes are assessed once when defined and pre-authorized for repeatable execution.'
        }
      ]
    }
  ];

  const banks = new Map();
  BUILTIN_BANKS.forEach((b) => banks.set(b.id, b));

  let activeContainer = null;
  let activeCtx = null;
  let timerHandle = null;
  let keyHandler = null;

  const ui = {
    tab: 'lobby', // 'lobby' | 'runner' | 'review' | 'leitner' | 'history'
    mode: 'timed',
    session: null,
    navDrawerOpen: false,
    coachBusy: false,
    coachCtrl: null,
    coachText: '',
    coachMeta: '',
    leitnerIdx: 0,
    leitnerRevealed: false,
    showAddCard: false
  };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function loadAttempts() {
    try { return (JSON.parse(localStorage.getItem(LS_ATTEMPTS) || '[]') || []).filter((a) => !a.examId || a.examId === 'itil4'); }
    catch { return []; }
  }

  function saveAttempt(attempt) {
    let all = [];
    try { all = JSON.parse(localStorage.getItem(LS_ATTEMPTS) || '[]') || []; } catch {}
    all.unshift(attempt);
    try { localStorage.setItem(LS_ATTEMPTS, JSON.stringify(all.slice(0, 80))); } catch {}
    window.OpsBus?.emit?.('cert:attempt_saved', attempt);
    return attempt;
  }

  function loadLeitnerRaw() {
    try { return JSON.parse(localStorage.getItem(LS_LEITNER) || '{}') || {}; } catch { return {}; }
  }

  function loadLeitnerCards() {
    return Object.values(loadLeitnerRaw()).filter((c) => !c.examId || c.examId === 'itil4' || c.examId === 'custom');
  }

  function saveLeitnerRaw(map) {
    try { localStorage.setItem(LS_LEITNER, JSON.stringify(map)); } catch {}
  }

  function queueLeitnerCard(q, examId = 'itil4') {
    if (!q || !q.id) return;
    const map = loadLeitnerRaw();
    const expectedText = isMulti(q)
      ? (q.answerIndices || []).map((i) => q.options?.[i]).filter(Boolean).join(' + ')
      : (q.options?.[q.answerIndex] || '');
    const existing = map[q.id];
    map[q.id] = {
      id: q.id,
      examId: examId || 'itil4',
      domain: q.domain || 'ITIL 4',
      front: q.stem,
      back: `${expectedText}\n\n${q.rationale || ''}`.trim(),
      box: 1,
      dueAt: Date.now(),
      missCount: (existing?.missCount || 0) + 1,
      updatedAt: new Date().toISOString()
    };
    saveLeitnerRaw(map);
  }

  function getDueLeitnerCards() {
    const now = Date.now();
    return loadLeitnerCards()
      .filter((c) => Number(c.dueAt || 0) <= now)
      .sort((a, b) => (a.box - b.box) || (a.dueAt - b.dueAt));
  }

  function gradeLeitnerCard(cardId, outcome) {
    const map = loadLeitnerRaw();
    const card = map[cardId];
    if (!card) return;
    let nextBox = card.box || 1;
    if (outcome === 'again') nextBox = 1;
    else if (outcome === 'good') nextBox = Math.min(5, nextBox + 1);
    const days = LEITNER_DAYS[nextBox - 1] || 0;
    card.box = nextBox;
    card.dueAt = outcome === 'again' ? Date.now() : Date.now() + days * 86400000;
    card.updatedAt = new Date().toISOString();
    saveLeitnerRaw(map);
  }

  function isMulti(q) { return Boolean(q && (Number(q.multiSelect) > 1 || Array.isArray(q.answerIndices))); }

  function isQuestionCorrect(q, pick) {
    if (!q) return false;
    if (isMulti(q)) {
      const exp = [...(q.answerIndices || [])].sort((a, b) => a - b);
      const got = Array.isArray(pick) ? [...pick].sort((a, b) => a - b) : [];
      return exp.length > 0 && exp.length === got.length && exp.every((v, i) => v === got[i]);
    }
    return pick === q.answerIndex;
  }

  function computeScore(examId, questions, answers) {
    const prof = PROFILES[examId] || PROFILES.itil4;
    const total = Math.max(1, questions.length);
    let correct = 0;
    const domainMap = {};
    questions.forEach((q, idx) => {
      const dom = q.domain || 'ITIL 4';
      if (!domainMap[dom]) domainMap[dom] = { domain: dom, correct: 0, total: 0 };
      domainMap[dom].total++;
      if (isQuestionCorrect(q, answers[idx])) { correct++; domainMap[dom].correct++; }
    });
    const pct = Math.round((correct / total) * 100);
    const passed = pct >= prof.passPct;
    const domains = Object.values(domainMap).map((d) => ({ ...d, pct: Math.round((d.correct / Math.max(1, d.total)) * 100) }));
    return { correct, total, pct, scaled: pct, passed, domains, profile: prof };
  }

  function injectStyles() {
    if (document.getElementById('cee-v2-styles')) return;
    document.getElementById('cee-v1-styles')?.remove();
    const style = document.createElement('style');
    style.id = 'cee-v2-styles';
    style.textContent = `
      .cee-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 12px; background: var(--bg-surface); border: 1px solid var(--border-subtle); }
      .cee-tab { padding: 8px 13px; border-radius: 9px; border: 1px solid transparent; background: transparent; color: var(--text-secondary); font-size: 12.5px; font-weight: 750; cursor: pointer; white-space: nowrap; }
      .cee-tab.active { background: var(--accent-gradient); color: #fff; }
      .cee-runner-grid { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 14px; align-items: start; }
      .cee-qnav-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
      .cee-qnum { min-height: 36px; border-radius: 8px; border: 1px solid var(--border-strong); background: var(--bg-surface); color: var(--text-primary); font-family: var(--font-mono); font-size: 12px; font-weight: 800; cursor: pointer; position: relative; }
      .cee-qnum.current { border-color: var(--accent-primary); box-shadow: 0 0 0 2px rgba(14, 165, 233, 0.35); }
      .cee-qnum.answered { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: var(--status-ok); }
      .cee-qnum.flagged::after { content: '🚩'; position: absolute; top: -5px; right: -4px; font-size: 10px; }
      .cee-opt { display: flex; align-items: flex-start; gap: 10px; width: 100%; text-align: left; padding: 11px 13px; border-radius: 11px; border: 1.5px solid var(--border-subtle); background: var(--bg-elevated); color: var(--text-primary); font-size: 13px; line-height: 1.5; cursor: pointer; touch-action: manipulation; }
      .cee-opt:hover:not(:disabled) { border-color: var(--accent-primary); }
      .cee-opt.picked { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.13); font-weight: 700; }
      .cee-opt.correct { border-color: var(--status-ok); background: rgba(16, 185, 129, 0.16); color: var(--status-ok); font-weight: 700; }
      .cee-opt.wrong { border-color: var(--status-crit); background: rgba(244, 63, 94, 0.14); color: var(--status-crit); }
      .cee-clock { font-family: var(--font-mono); font-size: 14px; font-weight: 900; padding: 4px 10px; border-radius: 9px; background: var(--bg-surface); border: 1px solid var(--border-strong); }
      .cee-clock.warn { color: var(--status-warn); border-color: var(--status-warn); }
      .cee-clock.crit { color: var(--status-crit); border-color: var(--status-crit); }
      .cee-sticky-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; border-radius: 12px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .cee-flashcard { min-height: 185px; padding: 18px; border-radius: 14px; background: var(--bg-elevated); border: 1.5px solid var(--border-strong); display: flex; flex-direction: column; justify-content: space-between; gap: 14px; cursor: pointer; }
      @media (max-width: 960px) { .cee-runner-grid { grid-template-columns: 1fr; } .cee-nav-rail { display: none; } .cee-nav-rail.open { display: block; } }
      @media (max-width: 639px) { .cee-opt { min-height: 48px; padding: 12px; } .cee-sticky-bar { position: sticky; bottom: 64px; z-index: 20; box-shadow: 0 -4px 16px rgba(2, 6, 23, 0.2); } }
    `;
    document.head.appendChild(style);
  }

  function stopTimer() { if (timerHandle) { clearInterval(timerHandle); timerHandle = null; } }

  function startBank(bankId, mode = 'timed') {
    const bank = banks.get(bankId);
    if (!bank || !Array.isArray(bank.questions) || !bank.questions.length) return false;
    stopTimer();
    try { ui.coachCtrl?.abort(); } catch {}
    ui.coachBusy = false; ui.coachText = ''; ui.coachMeta = '';
    ui.mode = mode === 'study' ? 'study' : 'timed';
    ui.navDrawerOpen = false;

    const totalSec = Math.max(60, Math.round((bank.durationMin || 60) * 60));
    ui.session = {
      bankId: bank.id, examId: 'itil4', title: bank.title, mode: ui.mode,
      questions: bank.questions, index: 0, answers: {}, flagged: {}, revealed: {},
      startedAt: Date.now(), remainingSec: totalSec, totalSec, submitted: false, result: null
    };
    ui.tab = 'runner';

    if (ui.mode === 'timed') {
      timerHandle = setInterval(() => {
        if (!ui.session || ui.session.submitted) { stopTimer(); return; }
        ui.session.remainingSec = Math.max(0, ui.session.remainingSec - 1);
        const clk = activeContainer?.querySelector('#ceeClock');
        if (clk) {
          clk.textContent = `⏱️ ${fmtClock(ui.session.remainingSec)}`;
          clk.classList.toggle('warn', ui.session.remainingSec <= 600 && ui.session.remainingSec > 180);
          clk.classList.toggle('crit', ui.session.remainingSec <= 180);
        }
        if (ui.session.remainingSec <= 0) submitExam(true);
      }, 1000);
    }
    renderUI();
    return true;
  }

  function pickOption(qIdx, optIdx) {
    const s = ui.session;
    if (!s || s.submitted) return;
    const q = s.questions[qIdx];
    if (isMulti(q)) {
      const cur = Array.isArray(s.answers[qIdx]) ? s.answers[qIdx].slice() : [];
      const idx = cur.indexOf(optIdx);
      const maxPick = Math.max(2, Number(q.multiSelect || q.answerIndices?.length || 2));
      if (idx >= 0) {
        cur.splice(idx, 1);
      } else {
        if (cur.length >= maxPick) cur.shift();
        cur.push(optIdx);
      }
      if (cur.length) s.answers[qIdx] = cur.sort((a, b) => a - b);
      else delete s.answers[qIdx];
    } else {
      s.answers[qIdx] = optIdx;
    }
    renderUI();
  }

  function submitExam(autoTimeout = false) {
    const s = ui.session;
    if (!s || s.submitted) return;
    stopTimer();
    s.submitted = true;
    const res = computeScore('itil4', s.questions, s.answers);
    s.result = res;

    let queued = 0;
    s.questions.forEach((q, idx) => {
      if (!isQuestionCorrect(q, s.answers[idx]) || s.flagged[idx]) { queueLeitnerCard(q, 'itil4'); queued++; }
    });

    const elapsedSec = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
    saveAttempt({
      id: 'ATT-' + Date.now().toString(36).toUpperCase(),
      at: new Date().toISOString(),
      bankId: s.bankId, examId: 'itil4', title: s.title, mode: s.mode,
      correct: res.correct, total: res.total, pct: res.pct, scaled: res.pct,
      passed: res.passed, elapsedSec, domains: res.domains, queuedLeitner: queued
    });

    ui.tab = 'review';
    activeCtx?.toast?.(
      autoTimeout
        ? `⏰ Time expired — auto-submitted (${res.pct}%).`
        : (res.pct >= 85 ? `🏆 MASTERY SCORE (${res.pct}%)! Counts toward your 3× ≥85% Gate!` : res.passed ? `✅ PASSED (${res.pct}% ≥ 65%). ${queued} review cards queued.` : `📊 Scored ${res.pct}%. ${queued} weak cards sent to Leitner Box 1.`)
    );
    renderUI();
  }

  async function runAICoach() {
    const s = ui.session;
    if (!s || !s.result) return;
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    try { ui.coachCtrl?.abort(); } catch {}
    ui.coachCtrl = new AbortController();
    ui.coachBusy = true;
    ui.coachText = 'Analyzing missed ITIL 4 Foundation questions & AXELOS traps…';
    ui.coachMeta = 'COACHING…';
    renderUI();

    const missed = s.questions.map((q, idx) => ({ q, ok: isQuestionCorrect(q, s.answers[idx]) })).filter((x) => !x.ok).slice(0, 10);
    const summary = [
      `EXAM: ITIL 4 Foundation — ${s.title}`,
      `SCORE: ${s.result.correct}/${s.result.total} (${s.result.pct}%) — Official Pass: 65%, Target Gate: 85%`,
      `DOMAINS:\n${s.result.domains.map((d) => `- ${d.domain}: ${d.correct}/${d.total} (${d.pct}%)`).join('\n')}`,
      missed.length ? `MISSED:\n${missed.map((m) => `• [${m.q.domain}] ${m.q.stem} | Rationale: ${m.q.rationale}`).join('\n')}` : 'MISSED: None (100%!)'
    ].join('\n\n');

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 3500,
      timeoutMs: 45000,
      bypassCache: true,
      signal: ui.coachCtrl.signal,
      prompt: `${summary}\n\nAct as an Accredited ITIL 4 Foundation Instructor coaching an Application Support Engineer. Provide:\n## 🎯 Weak-Domain Diagnosis (LO1–LO7)\n## 🧠 AXELOS Wording Traps & App Support Memory Hooks\n## ✅ 15-Minute Fix-It Action Checklist (- [ ] checkboxes)`
    });

    ui.coachBusy = false; ui.coachCtrl = null;
    ui.coachText = res.text || 'Unable to generate coaching report.';
    ui.coachMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    renderUI();
  }

  function bindKeyboard() {
    if (keyHandler) return;
    keyHandler = (e) => {
      if (!activeContainer || ui.tab !== 'runner' || !ui.session || ui.session.submitted) return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const s = ui.session;
      const q = s.questions[s.index];
      if (['1', '2', '3', '4'].includes(e.key) && q?.options?.[Number(e.key) - 1]) { e.preventDefault(); pickOption(s.index, Number(e.key) - 1); }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); s.flagged[s.index] = !s.flagged[s.index]; renderUI(); }
      else if ((e.key === 'ArrowRight' || e.key === 'n' || e.key === 'N') && s.index < s.questions.length - 1) { e.preventDefault(); s.index++; renderUI(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'p' || e.key === 'P') && s.index > 0) { e.preventDefault(); s.index--; renderUI(); }
    };
    window.addEventListener('keydown', keyHandler);
  }

  function unbindKeyboard() { if (keyHandler) { window.removeEventListener('keydown', keyHandler); keyHandler = null; } }

  function renderUI() {
    if (!activeContainer) return;
    injectStyles();
    const attempts = loadAttempts();
    const dueCards = getDueLeitnerCards();
    const allCards = loadLeitnerCards();
    const itilBanks = Array.from(banks.values()).filter((b) => b.examId === 'itil4');

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🧪 Part 52 (v2.0): ITIL 4 Timed Exam Runner &amp; Leitner SR Engine</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <span class="crk-badge crk-b-info">${itilBanks.length} ITIL 4 PAPER${itilBanks.length === 1 ? '' : 'S'}</span>
              <span class="crk-badge ${dueCards.length ? 'crk-b-warn' : 'crk-b-ok'}">🧠 ${dueCards.length} DUE CARD${dueCards.length === 1 ? '' : 'S'}</span>
              <span class="crk-badge crk-b-muted">📊 ${attempts.length} ATTEMPT${attempts.length === 1 ? '' : 'S'}</span>
            </div>
          </div>
          <div class="crk-card-body" style="padding:10px 14px;">
            <div class="cee-tabs">
              <button type="button" class="cee-tab ${ui.tab === 'lobby' ? 'active' : ''}" data-cee-tab="lobby">🏁 ITIL 4 Papers (${itilBanks.length})</button>
              ${ui.session && !ui.session.submitted ? `<button type="button" class="cee-tab ${ui.tab === 'runner' ? 'active' : ''}" data-cee-tab="runner">⏱️ Active Exam</button>` : ''}
              ${ui.session && ui.session.submitted ? `<button type="button" class="cee-tab ${ui.tab === 'review' ? 'active' : ''}" data-cee-tab="review">📈 Scorecard &amp; Review</button>` : ''}
              <button type="button" class="cee-tab ${ui.tab === 'leitner' ? 'active' : ''}" data-cee-tab="leitner">🧠 Leitner Flashcards (${dueCards.length}/${allCards.length})</button>
              <button type="button" class="cee-tab ${ui.tab === 'history' ? 'active' : ''}" data-cee-tab="history">🗂️ History (${attempts.length})</button>
            </div>
          </div>
        </section>

        ${ui.tab === 'lobby'   ? renderLobbyHtml(itilBanks) : ''}
        ${ui.tab === 'runner'  ? renderRunnerHtml() : ''}
        ${ui.tab === 'review'  ? renderReviewHtml() : ''}
        ${ui.tab === 'leitner' ? renderLeitnerHtml(dueCards, allCards) : ''}
        ${ui.tab === 'history' ? renderHistoryHtml(attempts) : ''}
      </div>
    `;

    if (ui.tab === 'review' && ui.coachText) {
      const coachEl = activeContainer.querySelector('#ceeCoachOut');
      if (coachEl) {
        if (!ui.coachBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(coachEl, ui.coachText);
        else { coachEl.style.whiteSpace = 'pre-wrap'; coachEl.textContent = ui.coachText; }
      }
    }
    wireEvents(dueCards);
  }

  function renderLobbyHtml(itilBanks) {
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>PeopleCert ITIL 4 Foundation Exam Papers (Pass: 65% = 26/40 • Mastery Gate: ≥85%)</span>
          <button type="button" class="crk-btn" style="padding:5px 10px;font-size:11.5px;" id="ceeOpenMocksBtn">🏆 Configure 60m/75m &amp; AI Forge (Part 54)</button>
        </div>
        <div class="crk-card-body">
          <div class="crk-grid-2">
            ${itilBanks.map((b) => `
              <div style="padding:13px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:9px;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <strong style="font-size:13.5px;">${esc(b.title)}</strong>
                    <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">${b.questions.length} Qs • ${b.durationMin || 60} min • Closed Book</div>
                  </div>
                  <span class="crk-badge crk-b-info">ITIL 4</span>
                </div>
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  <button type="button" class="crk-btn primary" data-cee-start="${esc(b.id)}" data-cee-mode="timed">⏱️ Timed Exam</button>
                  <button type="button" class="crk-btn" data-cee-start="${esc(b.id)}" data-cee-mode="study">📚 Guided Study</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderRunnerHtml() {
    const s = ui.session;
    if (!s) return '';
    const q = s.questions[s.index];
    const pick = s.answers[s.index];
    const multi = isMulti(q);
    const reqCount = Math.max(2, Number(q?.multiSelect || q?.answerIndices?.length || 2));
    const hasAnswer = Array.isArray(pick) ? pick.length > 0 : pick !== undefined;
    const showStudyCheck = s.mode === 'study' && s.revealed[s.index];
    const answeredTotal = s.questions.reduce((n, _qq, i) => {
      const a = s.answers[i];
      return n + ((Array.isArray(a) ? a.length > 0 : a !== undefined) ? 1 : 0);
    }, 0);

    return `
      <div class="cee-runner-grid">
        <section class="crk-card">
          <div class="crk-card-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span>Q${s.index + 1} / ${s.questions.length}</span>
              <span class="crk-badge crk-b-info">${esc(q.domain || 'ITIL 4')}</span>
              ${multi ? `<span class="crk-badge crk-b-warn">Select ${reqCount}</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:7px;">
              ${s.mode === 'timed'
                ? `<span id="ceeClock" class="cee-clock ${s.remainingSec <= 180 ? 'crit' : (s.remainingSec <= 600 ? 'warn' : '')}">⏱️ ${fmtClock(s.remainingSec)}</span>`
                : `<span class="crk-badge crk-b-ok">GUIDED STUDY</span>`}
              <button type="button" class="crk-btn" style="padding:5px 9px;font-size:11.5px;" id="ceeToggleNavBtn">🔢 Grid (${answeredTotal}/${s.questions.length})</button>
            </div>
          </div>

          <div class="crk-card-body">
            <div style="font-size:14.5px;font-weight:700;line-height:1.58;white-space:pre-line;">${esc(q.stem)}</div>

            <div style="display:flex;flex-direction:column;gap:8px;">
              ${q.options.map((opt, oi) => {
                const picked = Array.isArray(pick) ? pick.includes(oi) : pick === oi;
                const isRight = Array.isArray(q.answerIndices) ? q.answerIndices.includes(oi) : oi === q.answerIndex;
                let cls = 'cee-opt';
                if (showStudyCheck) { if (isRight) cls += ' correct'; else if (picked) cls += ' wrong'; }
                else if (picked) cls += ' picked';
                return `<button type="button" class="${cls}" data-cee-opt="${oi}"><span style="font-family:var(--font-mono);font-weight:900;">${String.fromCharCode(65 + oi)}.</span><span>${esc(opt)}</span></button>`;
              }).join('')}
            </div>

            ${showStudyCheck ? `
              <div style="padding:11px 13px;border-radius:10px;background:rgba(14,165,233,0.10);border:1px solid rgba(14,165,233,0.38);font-size:12.5px;line-height:1.55;">
                <strong>${isQuestionCorrect(q, pick) ? '✅ Correct!' : '❌ Not quite.'}</strong> ${esc(q.rationale || '')}
              </div>
            ` : ''}

            <div class="cee-sticky-bar">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="crk-btn" id="ceePrevBtn" ${s.index === 0 ? 'disabled' : ''}>← Prev</button>
                <button type="button" class="crk-btn ${s.flagged[s.index] ? 'danger' : ''}" id="ceeFlagBtn">${s.flagged[s.index] ? '🚩 Flagged' : '🏳️ Flag'}</button>
                ${s.mode === 'study' ? `<button type="button" class="crk-btn ok" id="ceeCheckOneBtn" ${!hasAnswer ? 'disabled' : ''}>✓ Check</button>` : ''}
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                ${s.index < s.questions.length - 1
                  ? `<button type="button" class="crk-btn primary" id="ceeNextBtn">Next →</button>`
                  : `<button type="button" class="crk-btn primary" id="ceeSubmitBtn">🏁 Finish &amp; Grade</button>`}
              </div>
            </div>
            <div style="font-size:11px;color:var(--text-muted);">Desktop shortcuts: <code>1–4</code> select • <code>F</code> flag • <code>← / →</code> navigate</div>
          </div>
        </section>

        <aside class="crk-card cee-nav-rail ${ui.navDrawerOpen ? 'open' : ''}">
          <div class="crk-card-head"><span>Question Navigator</span><span class="crk-badge crk-b-muted">${answeredTotal}/${s.questions.length}</span></div>
          <div class="crk-card-body">
            <div class="cee-qnav-grid">
              ${s.questions.map((_qq, idx) => `<button type="button" class="cee-qnum ${idx === s.index ? 'current' : ''} ${s.answers[idx] !== undefined ? 'answered' : ''} ${s.flagged[idx] ? 'flagged' : ''}" data-cee-jump="${idx}">${idx + 1}</button>`).join('')}
            </div>
            <button type="button" class="crk-btn primary" style="width:100%;" id="ceeSubmitRailBtn">🏁 Submit Exam Now</button>
          </div>
        </aside>
      </div>
    `;
  }

  function renderReviewHtml() {
    const s = ui.session;
    const r = s?.result;
    if (!s || !r) return '';
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>${r.pct >= 85 ? '🏆 EXAM-DAY MASTERY (≥85%)' : r.passed ? '✅ PASSED (≥65%)' : '📉 BELOW PASS BAR (<65%)'} — ${esc(s.title)}</span>
          <span class="crk-badge ${r.pct >= 85 ? 'crk-b-ok' : (r.passed ? 'crk-b-warn' : 'crk-b-crit')}">${r.pct}% (${r.correct}/${r.total} • Pass: 65%)</span>
        </div>
        <div class="crk-card-body">
          <div class="crk-grid-3">
            ${r.domains.map((d) => `
              <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                <div style="font-size:11.5px;color:var(--text-secondary);">${esc(d.domain)}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;">
                  <strong>${d.correct}/${d.total} (${d.pct}%)</strong>
                  <span class="crk-badge ${d.pct >= 85 ? 'crk-b-ok' : (d.pct >= 65 ? 'crk-b-warn' : 'crk-b-crit')}">${d.pct >= 85 ? 'STRONG' : (d.pct >= 65 ? 'BORDERLINE' : 'WEAK')}</span>
                </div>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${ui.coachBusy ? `<button type="button" class="crk-btn danger" id="ceeCoachCancelBtn">⏹ Cancel AI Coach</button>` : `<button type="button" class="crk-btn primary" id="ceeCoachBtn">✨ Ask AI ITIL 4 Coach to Diagnose Weak LOs</button>`}
            <button type="button" class="crk-btn" id="ceeRetakeBtn">↻ Retake Paper</button>
            <button type="button" class="crk-btn ok" id="ceeGoLeitnerBtn">🧠 Review Missed in Leitner</button>
            ${ui.coachMeta ? `<span class="crk-badge crk-b-info" style="margin-left:auto;">${esc(ui.coachMeta)}</span>` : ''}
          </div>
          ${ui.coachText ? `<div id="ceeCoachOut" style="padding:14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);"></div>` : ''}
        </div>
      </section>

      <section class="crk-card">
        <div class="crk-card-head"><span>Question-by-Question AXELOS Rationale Review</span></div>
        <div class="crk-card-body">
          ${s.questions.map((q, idx) => {
            const ok = isQuestionCorrect(q, s.answers[idx]);
            return `
              <div style="padding:11px 13px;border-radius:11px;background:var(--bg-elevated);border-left:4px solid ${ok ? 'var(--status-ok)' : 'var(--status-crit)'};display:flex;flex-direction:column;gap:5px;">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                  <strong style="white-space:pre-line;">Q${idx + 1}. ${esc(q.stem)}</strong>
                  <span class="crk-badge ${ok ? 'crk-b-ok' : 'crk-b-crit'}">${ok ? '✓ CORRECT' : '✕ MISSED'}</span>
                </div>
                <div style="font-size:12px;color:var(--status-ok);"><strong>Answer:</strong> ${Array.isArray(q.answerIndices) ? q.answerIndices.map((i) => `${String.fromCharCode(65 + i)}) ${esc(q.options?.[i] || '')}`).join(' • ') : `${String.fromCharCode(65 + q.answerIndex)}) ${esc(q.options?.[q.answerIndex] || '')}`}</div>
                <div style="font-size:12px;color:var(--text-secondary);">${esc(q.rationale || '')}</div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function renderLeitnerHtml(dueCards, allCards) {
    const card = dueCards[ui.leitnerIdx % Math.max(1, dueCards.length)] || null;
    const boxCounts = [1, 2, 3, 4, 5].map((b) => allCards.filter((c) => (c.box || 1) === b).length);
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>🧠 ITIL 4 Leitner 5-Box Spaced-Repetition Deck</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${boxCounts.map((cnt, i) => `<span class="crk-badge ${i === 0 && cnt ? 'crk-b-warn' : 'crk-b-muted'}">B${i + 1}: ${cnt}</span>`).join('')}
            <button type="button" class="crk-btn" style="padding:4px 9px;font-size:11px;" id="ceeToggleAddCardBtn">+ Add Card</button>
          </div>
        </div>
        <div class="crk-card-body">
          ${ui.showAddCard ? `
            <div style="padding:12px;border-radius:11px;background:var(--bg-elevated);display:flex;flex-direction:column;gap:8px;">
              <input type="text" id="ceeCardDom" placeholder="Learning Outcome (e.g. LO7 Change Enablement)" style="padding:8px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);" />
              <textarea id="ceeCardFront" rows="2" placeholder="Front: ITIL 4 question, term or trap..." style="padding:8px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);"></textarea>
              <textarea id="ceeCardBack" rows="2" placeholder="Back: Verbatim AXELOS answer + App Support example..." style="padding:8px;border-radius:8px;border:1px solid var(--border-strong);background:var(--bg-input);color:var(--text-primary);"></textarea>
              <div style="display:flex;gap:7px;">
                <button type="button" class="crk-btn primary" id="ceeSaveCardBtn">💾 Save to Box 1</button>
                <button type="button" class="crk-btn" id="ceeCancelCardBtn">Cancel</button>
              </div>
            </div>
          ` : ''}
          ${card ? `
            <div class="cee-flashcard" id="ceeFlashCard">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="crk-badge crk-b-info">${esc(card.domain)}</span>
                <span class="crk-badge crk-b-warn">BOX ${card.box} • ${dueCards.length} DUE</span>
              </div>
              <div style="font-size:15px;font-weight:750;line-height:1.55;white-space:pre-line;">${esc(card.front)}</div>
              ${ui.leitnerRevealed
                ? `<div style="padding:12px;border-radius:10px;background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.4);white-space:pre-wrap;font-size:13px;line-height:1.55;">${esc(card.back)}</div>`
                : `<div style="font-size:12px;color:var(--text-muted);text-align:center;">Tap card or press Reveal Answer below…</div>`}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
              ${!ui.leitnerRevealed
                ? `<button type="button" class="crk-btn primary" id="ceeRevealCardBtn">👁️ Reveal Answer</button>`
                : `<button type="button" class="crk-btn danger" data-cee-rate="again">✕ Again (Box 1)</button><button type="button" class="crk-btn" data-cee-rate="hard">↺ Hard (Keep B${card.box})</button><button type="button" class="crk-btn ok" data-cee-rate="good">✓ Good (Box ${Math.min(5, card.box + 1)})</button>`}
            </div>
          ` : `<div style="padding:24px;text-align:center;color:var(--text-muted);">🎉 Zero due ITIL 4 cards right now! Missed/flagged mock questions and <code>+ 🧠</code> cards from Parts 53 &amp; 55 land here automatically.</div>`}
        </div>
      </section>
    `;
  }

  function renderHistoryHtml(attempts) {
    return `
      <section class="crk-card">
        <div class="crk-card-head">
          <span>🗂️ ITIL 4 Completed Attempts (${attempts.length})</span>
          ${attempts.length ? `<button type="button" class="crk-btn danger" style="padding:4px 9px;font-size:11px;" id="ceeClearHistBtn">🗑 Clear History</button>` : ''}
        </div>
        <div class="crk-card-body">
          ${attempts.length ? `
            <div class="cert-scroll-x">
              <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
                <thead><tr style="text-align:left;border-bottom:2px solid var(--border-strong);"><th style="padding:8px;">Date</th><th style="padding:8px;">ITIL 4 Paper</th><th style="padding:8px;">Mode</th><th style="padding:8px;">Score</th><th style="padding:8px;">Status</th><th style="padding:8px;">Time</th></tr></thead>
                <tbody>
                  ${attempts.map((a) => `
                    <tr style="border-bottom:1px solid var(--border-subtle);">
                      <td style="padding:8px;font-family:var(--font-mono);font-size:11.5px;">${new Date(a.at).toLocaleString()}</td>
                      <td style="padding:8px;"><strong>${esc(a.title)}</strong></td>
                      <td style="padding:8px;">${esc(a.mode || 'timed')}</td>
                      <td style="padding:8px;font-family:var(--font-mono);">${a.correct}/${a.total} (${a.pct}%)</td>
                      <td style="padding:8px;"><span class="crk-badge ${a.pct >= 85 ? 'crk-b-ok' : (a.passed ? 'crk-b-warn' : 'crk-b-crit')}">${a.pct >= 85 ? '≥85% GATE' : (a.passed ? 'PASS' : 'FAIL')}</span></td>
                      <td style="padding:8px;font-family:var(--font-mono);">${fmtClock(a.elapsedSec)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div style="padding:20px;text-align:center;color:var(--text-muted);">No ITIL 4 attempts yet. Launch Paper 1 from Part 54 or the Lobby above.</div>`}
        </div>
      </section>
    `;
  }

  function wireEvents(dueCards) {
    const q = (id) => activeContainer.querySelector(`#${id}`);
    activeContainer.querySelectorAll('[data-cee-tab]').forEach((b) => b.addEventListener('click', () => { ui.tab = b.dataset.ceeTab; renderUI(); }));
    activeContainer.querySelectorAll('[data-cee-start]').forEach((b) => b.addEventListener('click', () => startBank(b.dataset.ceeStart, b.dataset.ceeMode)));
    q('ceeOpenMocksBtn')?.addEventListener('click', () => window.OpsModules?.open?.('cert-itil4-mocks'));

    activeContainer.querySelectorAll('[data-cee-opt]').forEach((b) => b.addEventListener('click', () => pickOption(ui.session.index, Number(b.dataset.ceeOpt))));
    activeContainer.querySelectorAll('[data-cee-jump]').forEach((b) => b.addEventListener('click', () => { ui.session.index = Number(b.dataset.ceeJump); ui.navDrawerOpen = false; renderUI(); }));
    q('ceeToggleNavBtn')?.addEventListener('click', () => { ui.navDrawerOpen = !ui.navDrawerOpen; renderUI(); });
    q('ceePrevBtn')?.addEventListener('click', () => { if (ui.session.index > 0) { ui.session.index--; renderUI(); } });
    q('ceeNextBtn')?.addEventListener('click', () => { if (ui.session.index < ui.session.questions.length - 1) { ui.session.index++; renderUI(); } });
    q('ceeFlagBtn')?.addEventListener('click', () => { ui.session.flagged[ui.session.index] = !ui.session.flagged[ui.session.index]; renderUI(); });
    q('ceeCheckOneBtn')?.addEventListener('click', () => { ui.session.revealed[ui.session.index] = true; renderUI(); });
    q('ceeSubmitBtn')?.addEventListener('click', () => submitExam(false));
    q('ceeSubmitRailBtn')?.addEventListener('click', () => submitExam(false));

    q('ceeCoachBtn')?.addEventListener('click', runAICoach);
    q('ceeCoachCancelBtn')?.addEventListener('click', () => { try { ui.coachCtrl?.abort(); } catch {} });
    q('ceeRetakeBtn')?.addEventListener('click', () => ui.session && startBank(ui.session.bankId, ui.session.mode));
    q('ceeGoLeitnerBtn')?.addEventListener('click', () => { ui.tab = 'leitner'; ui.leitnerRevealed = false; renderUI(); });

    q('ceeFlashCard')?.addEventListener('click', () => { ui.leitnerRevealed = !ui.leitnerRevealed; renderUI(); });
    q('ceeRevealCardBtn')?.addEventListener('click', () => { ui.leitnerRevealed = true; renderUI(); });
    activeContainer.querySelectorAll('[data-cee-rate]').forEach((b) => b.addEventListener('click', () => {
      const rate = b.dataset.ceeRate;
      const card = dueCards[ui.leitnerIdx % Math.max(1, dueCards.length)];
      if (card) gradeLeitnerCard(card.id, rate);
      const nextDue = getDueLeitnerCards();
      ui.leitnerRevealed = false;
      ui.leitnerIdx = nextDue.length
        ? (rate === 'again' ? (ui.leitnerIdx + 1) % nextDue.length : ui.leitnerIdx % nextDue.length)
        : 0;
      renderUI();
    }));
    q('ceeToggleAddCardBtn')?.addEventListener('click', () => { ui.showAddCard = !ui.showAddCard; renderUI(); });
    q('ceeCancelCardBtn')?.addEventListener('click', () => { ui.showAddCard = false; renderUI(); });
    q('ceeSaveCardBtn')?.addEventListener('click', () => {
      const front = (q('ceeCardFront')?.value || '').trim();
      const back = (q('ceeCardBack')?.value || '').trim();
      const domain = (q('ceeCardDom')?.value || 'ITIL 4 Custom').trim();
      if (!front || !back) { activeCtx?.toast?.('Enter both Front and Back text.'); return; }
      const map = loadLeitnerRaw();
      const id = 'CUST-' + Date.now().toString(36);
      map[id] = { id, examId: 'itil4', domain, front, back, box: 1, dueAt: Date.now(), missCount: 0, updatedAt: new Date().toISOString() };
      saveLeitnerRaw(map);
      ui.showAddCard = false;
      activeCtx?.toast?.('💾 ITIL 4 card added to Box 1!');
      renderUI();
    });
    q('ceeClearHistBtn')?.addEventListener('click', () => { try { localStorage.removeItem(LS_ATTEMPTS); } catch {} renderUI(); });
  }

  function registerBank(bank) {
    if (!bank || !bank.id || !Array.isArray(bank.questions)) return false;
    banks.set(bank.id, bank);
    if (activeContainer && ui.tab === 'lobby') renderUI();
    return true;
  }

  function launchBank(bankId, mode = 'timed') {
    if (window.OpsModules?.open) window.OpsModules.open(MODULE_ID);
    return startBank(bankId, mode);
  }

  window.OpsExamEngine = {
    version: '2.0-itil4-exam',
    PROFILES,
    registerBank,
    getBanks: () => Array.from(banks.values()).filter((b) => b.examId === 'itil4'),
    startBank,
    launchBank,
    getAttempts: loadAttempts,
    getLeitnerCards: loadLeitnerCards,
    getDueLeitnerCards,
    queueLeitnerCard,
    computeScore
  };

  const meta = {
    part: '52',
    id: MODULE_ID,
    file: 'cert-exam-engine.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🧪',
    name: 'ITIL 4 Timed Exam & Leitner Engine',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: 'PeopleCert 60m/75m ITIL 4 timed exam runner, Flag-for-Review grid, Leitner 5-box SR & AI App Support Coach.'
  };

  const impl = {
    mount(container, ctx) { activeContainer = container; activeCtx = ctx; bindKeyboard(); renderUI(); },
    unmount() { stopTimer(); unbindKeyboard(); try { ui.coachCtrl?.abort(); } catch {} activeContainer = null; activeCtx = null; }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();