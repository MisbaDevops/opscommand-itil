/* ==========================================================================
   PART 56 (v2.1): OpsCommand 360 — ITIL 4 Readiness & Study Command Center
   Pure ITIL 4 Foundation + Application Support Command Deck (Unifies P51–P60):
     - Unified ITIL 4 Readiness Gauge + Official Exam-Day Gate:
         (3× Consecutive ≥85% Timed 40-Q Mocks + 6/6 App Support Labs Passed)
     - Official LO1–LO7 Red/Amber/Green Heatmap with exact PeopleCert weights
     - Dynamic Daily 15-Min Mobile Study Sprint + Study Streak Counter
     - Target Exam Date Countdown (active thru Dec 31, 2027)
     - Live OpsAI 7-Day Personalized ITIL 4 Study Plan + Offline .md Export
   File: js/cert-readiness-command.js
   Exposes: window.OpsCertCommand
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'cert-readiness-command';
  const LS_CMD    = 'ops360_itil4_command_v2';

  const LO_WEIGHTS = [
    { key: 'LO1 Key Concepts',        marks: 5,  pct: '12.5%' },
    { key: 'LO2 Guiding Principles',  marks: 6,  pct: '15.0%' },
    { key: 'LO3 4 Dimensions',        marks: 2,  pct: '5.0%' },
    { key: 'LO4 SVS',                 marks: 1,  pct: '2.5%' },
    { key: 'LO5 SVC',                 marks: 2,  pct: '5.0%' },
    { key: 'LO6 15 Practices Recall', marks: 7,  pct: '17.5%' },
    { key: 'LO7 7 Core Practices',    marks: 17, pct: '42.5%' }
  ];

  const DEFAULT_STATE = { targetDate: '', sprintDate: '', sprintDone: {}, streakDays: 0, lastStreakDate: '' };

  let activeContainer = null;
  let activeCtx = null;

  const ui = { aiBusy: false, aiCtrl: null, aiPlan: '', aiMeta: '' };

  function esc(s) {
    return window.OpsCertKit?.esc?.(s) ?? String(s ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadCmdState() {
    let raw = {};
    try { raw = JSON.parse(localStorage.getItem(LS_CMD) || '{}') || {}; } catch {}
    const st = { ...DEFAULT_STATE, ...raw, sprintDone: { ...(raw.sprintDone || {}) } };
    const today = todayKey();
    if (st.sprintDate !== today) { st.sprintDate = today; st.sprintDone = {}; }
    return st;
  }

  function saveCmdState(next) {
    try { localStorage.setItem(LS_CMD, JSON.stringify(next)); } catch {}
    return next;
  }

  function daysUntil(isoDate) {
    if (!isoDate) return null;
    const t = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(t.getTime())) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((t.getTime() - today.getTime()) / 86400000);
  }

  function getSnapshot() {
    const vault   = window.OpsITIL4Blueprint?.getProgress?.()     || { done: 0, total: 51, pct: 0 };
    const matcher = window.OpsITIL4Blueprint?.getMatcherStats?.() || { roundsWon: 0, bestSec: null };
    const mocks   = window.OpsITIL4Mocks?.getReadiness?.()        || { timedAttempts: 0, bestPct: 0, avgPct: 0, streak85: 0, readyForExam: false };
    const appLabs = window.OpsITIL4AppLabs?.getProgress?.()       || { passed: 0, total: 6, pct: 0 };
    const attempts = (window.OpsExamEngine?.getAttempts?.() || []).filter((a) => !a.examId || a.examId === 'itil4');
    const dueCards = window.OpsExamEngine?.getDueLeitnerCards?.() || [];
    const allCards = window.OpsExamEngine?.getLeitnerCards?.()    || [];

    // Weighted ITIL 4 Foundation Readiness Score (0–100%)
    const readinessScore = Math.min(100, Math.round(
      vault.pct * 0.20 +
      appLabs.pct * 0.20 +
      Math.min(100, mocks.avgPct || mocks.bestPct) * 0.40 +
      Math.min(3, mocks.streak85) * (20 / 3)
    ));
    const gateUnlocked = Boolean(mocks.readyForExam && appLabs.passed === appLabs.total);

    // Aggregate accuracy across LO1–LO7
    const domAgg = {};
    attempts.forEach((att) => {
      (att.domains || []).forEach((d) => {
        if (!domAgg[d.domain]) domAgg[d.domain] = { domain: d.domain, correct: 0, total: 0 };
        domAgg[d.domain].correct += Number(d.correct || 0);
        domAgg[d.domain].total += Number(d.total || 0);
      });
    });

    const loHeatmap = LO_WEIGHTS.map((lo) => {
      const hit = domAgg[lo.key] || { correct: 0, total: 0 };
      const pct = hit.total ? Math.round((hit.correct / hit.total) * 100) : null;
      return { ...lo, weightPct: lo.pct, correct: hit.correct, total: hit.total, pct };
    });

    const roadmap = (window.OpsCertKit?.ROADMAP_PARTS || []).map((p) => ({
      ...p,
      installed: Boolean(window.OpsModules?.isLoaded?.(p.id) || p.id === MODULE_ID)
    }));

    return {
      readinessScore,
      gateUnlocked,
      vault,
      matcher,
      mocks,
      appLabs,
      attemptsCount: attempts.length,
      dueLeitner: dueCards.length,
      totalLeitner: allCards.length,
      loHeatmap,
      roadmap
    };
  }

  function buildDailySprint(snap) {
    return [
      {
        id: 'sp-leitner', mins: 4,
        title: snap.dueLeitner > 0
          ? `Clear ${snap.dueLeitner} Due Leitner Card${snap.dueLeitner === 1 ? '' : 's'} (Missed AXELOS Traps)`
          : 'Review or Add 3 Tricky ITIL 4 Terms in Leitner Deck',
        btn: '🧠 Leitner', run: () => window.OpsModules?.open?.('cert-exam-engine')
      },
      {
        id: 'sp-match', mins: 3,
        title: `Win 1 Speed Matcher Round (15 Practices & 7 Verbatim Terms — ${snap.matcher.roundsWon}W so far)`,
        btn: '⚡ Matcher', run: () => window.OpsModules?.open?.('cert-itil4-blueprint')
      },
      {
        id: 'sp-lab', mins: 4,
        title: snap.appLabs.passed < snap.appLabs.total
          ? `Pass 1 App Support Scenario Lab (${snap.appLabs.passed}/${snap.appLabs.total} complete)`
          : 'Speed-Drill 1 App Support Scenario Lab (All 6/6 Passed!)',
        btn: '🛠️ App Labs', run: () => window.OpsModules?.open?.('cert-itil4-appsupport-labs')
      },
      {
        id: 'sp-mock', mins: 5,
        title: snap.mocks.timedAttempts < 4
          ? `Sit Next Unseen 40-Q Timed Paper (${snap.mocks.streak85}/3 ≥85% Gate)`
          : 'Run Paper 5 Adaptive Weak-Domain Blitz (Focuses on LO7 42.5%)',
        btn: '🏆 Mocks', run: () => window.OpsModules?.open?.('cert-itil4-mocks')
      }
    ];
  }

  function buildMarkdownReport(snap, cmd) {
    return [
      '# OpsCommand 360 — ITIL 4 Foundation Readiness Report (Application Support Track)',
      `**Generated:** ${new Date().toLocaleString()} | **Readiness:** ${snap.readinessScore}% | **Daily Streak:** ${cmd.streakDays}d | **Target Exam Date:** ${cmd.targetDate || 'Not set'}`,
      '',
      '## 1. Exam-Day Gate (Target: 3× Consecutive ≥85% Timed 40-Q Mocks + 6/6 App Support Labs)',
      `- **Gate Status:** ${snap.gateUnlocked ? 'EXAM-DAY READY' : 'IN PROGRESS'}`,
      `- **Syllabus Vault (Part 53):** ${snap.vault.done}/${snap.vault.total} (${snap.vault.pct}%) | Speed Matcher Wins: ${snap.matcher.roundsWon}`,
      `- **App Support Labs (Part 55):** ${snap.appLabs.passed}/${snap.appLabs.total} (${snap.appLabs.pct}%)`,
      `- **Timed Mocks (Part 54):** ${snap.mocks.timedAttempts} attempts | Best: ${snap.mocks.bestPct}% | Avg: ${snap.mocks.avgPct}% | ≥85% Streak: ${snap.mocks.streak85}/3`,
      `- **Leitner Deck (Part 52):** ${snap.dueLeitner} due now / ${snap.totalLeitner} total`,
      '',
      '## 2. Official PeopleCert LO1–LO7 Heatmap',
      ...snap.loHeatmap.map((h) => `- **${h.key}** (${h.marks}/40 marks = ${h.weightPct}): ${h.pct === null ? 'Not tested yet' : `${h.correct}/${h.total} (${h.pct}%)`}`)
    ].join('\n');
  }

  function downloadMd(filename, text) {
    if (window.OpsAcadCore?.downloadFile) { window.OpsAcadCore.downloadFile(text, filename, 'text/markdown'); return; }
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  async function generateAi7DayPlan() {
    if (!window.OpsAI?.ask) { activeCtx?.toast?.('⚠️ Part 03 AI Router not loaded.'); return; }
    const snap = getSnapshot();
    const cmd = loadCmdState();
    try { ui.aiCtrl?.abort(); } catch {}
    ui.aiCtrl = new AbortController();
    ui.aiBusy = true;
    ui.aiPlan = 'Building your personalized 7-day ITIL 4 Foundation + Application Support exam plan…';
    ui.aiMeta = 'PLANNING…';
    renderUI();

    const res = await window.OpsAI.ask({
      task: 'study_tutor',
      maxTokens: 3072,
      timeoutMs: 45000,
      bypassCache: true,
      signal: ui.aiCtrl.signal,
      prompt: `${buildMarkdownReport(snap, cmd)}\n\nAct as an Accredited ITIL 4 Foundation Coach for an Application Support Engineer. Build a mobile-friendly 7-day plan:\n## 🎯 Highest-ROI Focus (Prioritizing LO7 42.5% + LO6 17.5%)\n## 📅 7-Day 20-Min Study Schedule (Markdown table: | Day | Focus | Exact OpsCommand Part | Target |)\n## ⚠️ Top 5 Personal Traps to Eliminate Before Booking PeopleCert\n## ✅ Final 24-Hour Exam-Day Checklist (- [ ] checkboxes)`
    });

    ui.aiBusy = false; ui.aiCtrl = null;
    ui.aiPlan = res.text || 'Unable to generate plan.';
    ui.aiMeta = res.ok ? `⚡ ${res.engine} • ${res.latencyMs}ms` : 'ERROR';
    renderUI();
  }

  function injectStyles() {
    if (document.getElementById('crc-v2-styles')) return;
    document.getElementById('crc-v1-styles')?.remove();
    const style = document.createElement('style');
    style.id = 'crc-v2-styles';
    style.textContent = `
      .crc-bar { height: 10px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .crc-fill { height: 100%; border-radius: 999px; background: var(--accent-gradient); transition: width 260ms ease; }
      .crc-fill.ok { background: linear-gradient(90deg, #10b981, #34d399); }
      .crc-sprint-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .crc-sprint-row.done { opacity: 0.72; border-color: rgba(16, 185, 129, 0.45); }
      .crc-date-inp { padding: 6px 9px; border-radius: 8px; border: 1px solid var(--border-strong); background: var(--bg-input); color: var(--text-primary); font-size: 12px; }
    `;
    document.head.appendChild(style);
  }

  function renderUI() {
    if (!activeContainer) return;
    injectStyles();
    const snap = getSnapshot();
    const cmd = loadCmdState();
    const sprint = buildDailySprint(snap);
    const sprintDone = sprint.filter((x) => Boolean(cmd.sprintDone[x.id])).length;
    const rem = daysUntil(cmd.targetDate);
    const remTxt = rem === null ? 'Set target exam date' : (rem > 0 ? `${rem} days left` : (rem === 0 ? 'EXAM DAY!' : `${Math.abs(rem)}d ago`));
    const installed = snap.roadmap.filter((r) => r.installed).length;

    activeContainer.innerHTML = `
      <div class="crk-wrap">
        <section class="crk-card">
          <div class="crk-card-head">
            <span style="font-size:15px;">🎖️ Part 56 (v2.1): ITIL 4 Foundation Readiness Command Center</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="crk-badge ${snap.gateUnlocked ? 'crk-b-ok' : 'crk-b-info'}">${snap.gateUnlocked ? '✅ EXAM-DAY READY' : `READINESS: ${snap.readinessScore}%`}</span>
              <span class="crk-badge crk-b-ok">🔥 STREAK: ${cmd.streakDays}d</span>
              <span class="crk-badge ${snap.dueLeitner ? 'crk-b-warn' : 'crk-b-ok'}">🧠 ${snap.dueLeitner} DUE</span>
            </div>
          </div>
          <div class="crk-card-body">
            <div class="crc-bar"><div class="crc-fill ${snap.gateUnlocked ? 'ok' : ''}" style="width:${snap.readinessScore}%;"></div></div>

            <div class="crk-grid-4">
              <div style="padding:11px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">EXAM-DAY GATE</div>
                <strong style="font-size:15px;color:${snap.mocks.readyForExam ? 'var(--status-ok)' : 'var(--text-primary)'};">${snap.mocks.streak85} / 3 (≥85%)</strong>
                <div style="font-size:11px;color:var(--text-secondary);">Best: ${snap.mocks.bestPct}% • Official Pass: 65%</div>
              </div>
              <div style="padding:11px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">SYLLABUS VAULT (P53)</div>
                <strong style="font-size:15px;">${snap.vault.done} / ${snap.vault.total} (${snap.vault.pct}%)</strong>
                <div style="font-size:11px;color:var(--text-secondary);">Matcher Wins: ${snap.matcher.roundsWon}</div>
              </div>
              <div style="padding:11px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">APP SUPPORT LABS (P55)</div>
                <strong style="font-size:15px;color:${snap.appLabs.passed === snap.appLabs.total ? 'var(--status-ok)' : 'var(--text-primary)'};">${snap.appLabs.passed} / ${snap.appLabs.total} Passed</strong>
                <div style="font-size:11px;color:var(--text-secondary);">Hands-on ITIL 4 Prod Labs</div>
              </div>
              <div style="padding:11px 12px;border-radius:10px;background:var(--bg-elevated);">
                <div style="font-size:11px;color:var(--text-muted);">📅 ${esc(remTxt)}</div>
                <input type="date" id="crcDateInp" class="crc-date-inp" style="margin-top:4px;width:100%;box-sizing:border-box;" value="${esc(cmd.targetDate || '')}" />
              </div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="crk-btn primary" data-crc-open="cert-itil4-mocks">🏆 Launch 160-Q Mocks (P54)</button>
              <button type="button" class="crk-btn" data-crc-open="cert-itil4-blueprint">📘 Mastery Vault &amp; SVGs (P53)</button>
              <button type="button" class="crk-btn" data-crc-open="cert-itil4-appsupport-labs">🛠️ App Support Labs (P55)</button>
              <button type="button" class="crk-btn" data-crc-open="kb-video-academy">🎬 Video + Supadata (P45)</button>
              ${ui.aiBusy
                ? `<button type="button" class="crk-btn danger" id="crcAiCancelBtn">⏹ Cancel AI</button>`
                : `<button type="button" class="crk-btn ok" id="crcAiPlanBtn">✨ AI 7-Day Exam Plan</button>`}
              <button type="button" class="crk-btn" id="crcExportBtn">⬇ Export .md</button>
            </div>

            ${ui.aiPlan ? `
              <div style="padding:12px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--accent-primary);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <strong>✨ Personalized 7-Day ITIL 4 + App Support Coaching Plan</strong>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="crk-badge crk-b-info">${esc(ui.aiMeta)}</span>
                    <button type="button" class="crk-btn" style="padding:2px 8px;font-size:11px;" id="crcAiCloseBtn">✕</button>
                  </div>
                </div>
                <div id="crcAiOut"></div>
              </div>
            ` : ''}
          </div>
        </section>

        <!-- DAILY 15-MIN MOBILE SPRINT -->
        <section class="crk-card">
          <div class="crk-card-head">
            <span>⚡ Daily 15-Minute ITIL 4 Study Sprint (${todayKey()})</span>
            <span class="crk-badge ${sprintDone === sprint.length ? 'crk-b-ok' : 'crk-b-info'}">${sprintDone} / ${sprint.length} DONE</span>
          </div>
          <div class="crk-card-body">
            ${sprint.map((it) => {
              const checked = Boolean(cmd.sprintDone[it.id]);
              return `
                <div class="crc-sprint-row ${checked ? 'done' : ''}">
                  <label style="display:flex;align-items:center;gap:10px;cursor:pointer;flex:1;min-width:200px;">
                    <input type="checkbox" data-crc-sprint="${it.id}" ${checked ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--status-ok);" />
                    <span><strong style="font-size:13px;">${esc(it.title)}</strong> <span class="crk-badge crk-b-muted">~${it.mins}m</span></span>
                  </label>
                  <button type="button" class="crk-btn primary" style="padding:6px 11px;font-size:11.5px;" data-crc-run="${it.id}">${it.btn} →</button>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- OFFICIAL PEOPLECERT LO1–LO7 HEATMAP -->
        <section class="crk-card">
          <div class="crk-card-head">
            <span>🌡️ Official PeopleCert LO1–LO7 Accuracy Heatmap (${snap.attemptsCount} ITIL 4 Attempt${snap.attemptsCount === 1 ? '' : 's'})</span>
            <span class="crk-badge crk-b-info">LO7 = 17/40 MARKS (42.5%)</span>
          </div>
          <div class="crk-card-body">
            <div class="crk-grid-3">
              ${snap.loHeatmap.map((h) => {
                const tone = h.pct === null ? 'crk-b-muted' : (h.pct >= 85 ? 'crk-b-ok' : (h.pct >= 65 ? 'crk-b-warn' : 'crk-b-crit'));
                const tag  = h.pct === null ? 'UNTESTED' : `${h.pct}% ${h.pct >= 85 ? 'STRONG' : (h.pct >= 65 ? 'BORDERLINE' : 'WEAK')}`;
                return `
                  <div style="padding:10px 12px;border-radius:10px;background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div>
                      <strong style="font-size:12.5px;">${esc(h.key)}</strong>
                      <div style="font-size:11px;color:var(--text-secondary);">Weight: <strong>${h.marks}/40 (${h.pct === null ? '' : `${h.correct}/${h.total} • `}${h.weightPct})</strong></div>
                    </div>
                    <span class="crk-badge ${tone}">${tag}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </section>

        <!-- PURE ITIL 4 HUB 9 SUITE STATUS -->
        <section class="crk-card">
          <div class="crk-card-head">
            <span>✅ Pure ITIL 4 + Application Support Suite (Hub 9)</span>
            <span class="crk-badge crk-b-ok">${installed} / ${snap.roadmap.length} ACTIVE</span>
          </div>
          <div class="crk-card-body">
            <div class="crk-grid-2">
              ${snap.roadmap.map((r) => `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 10px;border-radius:9px;background:var(--bg-elevated);font-size:12px;">
                  <span><strong>P${esc(r.part)}</strong> · ${esc(r.name)}</span>
                  <button type="button" class="crk-btn ${r.installed ? 'ok' : ''}" style="padding:3px 9px;font-size:11px;" data-crc-open="${esc(r.id)}" ${r.installed ? '' : 'disabled'}>${r.installed ? 'Open →' : 'Missing'}</button>
                </div>
              `).join('')}
            </div>
          </div>
        </section>
      </div>
    `;

    if (ui.aiPlan) {
      const outEl = activeContainer.querySelector('#crcAiOut');
      if (outEl) {
        if (!ui.aiBusy && window.OpsRichRender?.renderInto) window.OpsRichRender.renderInto(outEl, ui.aiPlan);
        else { outEl.style.whiteSpace = 'pre-wrap'; outEl.textContent = ui.aiPlan; }
      }
    }

    activeContainer.querySelectorAll('[data-crc-open]').forEach((b) => b.addEventListener('click', () => window.OpsModules?.open?.(b.dataset.crcOpen)));
    activeContainer.querySelector('#crcDateInp')?.addEventListener('change', (e) => { const c = loadCmdState(); c.targetDate = e.target.value; saveCmdState(c); renderUI(); });
    activeContainer.querySelectorAll('[data-crc-sprint]').forEach((chk) => {
      chk.addEventListener('change', () => {
        const c = loadCmdState();
        if (chk.checked) c.sprintDone[chk.dataset.crcSprint] = true;
        else delete c.sprintDone[chk.dataset.crcSprint];
        const today = todayKey();
        if (sprint.every((it) => Boolean(c.sprintDone[it.id])) && c.lastStreakDate !== today) {
          c.streakDays = (c.streakDays || 0) + 1;
          c.lastStreakDate = today;
          activeCtx?.toast?.(`🔥 Daily ITIL 4 Sprint Complete! Streak: ${c.streakDays}d`);
        }
        saveCmdState(c);
        renderUI();
      });
    });
    activeContainer.querySelectorAll('[data-crc-run]').forEach((b) => b.addEventListener('click', () => sprint.find((x) => x.id === b.dataset.crcRun)?.run?.()));
    activeContainer.querySelector('#crcAiPlanBtn')?.addEventListener('click', generateAi7DayPlan);
    activeContainer.querySelector('#crcAiCancelBtn')?.addEventListener('click', () => { try { ui.aiCtrl?.abort(); } catch {} });
    activeContainer.querySelector('#crcAiCloseBtn')?.addEventListener('click', () => { ui.aiPlan = ''; renderUI(); });
    activeContainer.querySelector('#crcExportBtn')?.addEventListener('click', () => {
      downloadMd(`opscommand-itil4-readiness-${todayKey()}.md`, buildMarkdownReport(snap, cmd));
      activeCtx?.toast?.('⬇ Exported ITIL 4 Readiness Report (.md)!');
    });
  }

  window.OpsCertCommand = {
    version: '2.1-itil4-command',
    getSnapshot,
    exportMarkdown: () => buildMarkdownReport(getSnapshot(), loadCmdState())
  };

  const meta = {
    part: '56',
    id: MODULE_ID,
    file: 'cert-readiness-command.js',
    hub: window.OpsCertKit?.HUB_ID || 'hub9',
    icon: '🎖️',
    name: 'ITIL 4 Readiness Command Center',
    ai: true,
    roles: ['specialist', 'lead', 'exec'],
    desc: 'Pure ITIL 4 Foundation + App Support readiness gauge, LO1–LO7 heatmap, 3× ≥85% gate & daily 15-min sprint.'
  };

  const impl = {
    mount(container, ctx) { activeContainer = container; activeCtx = ctx; renderUI(); },
    unmount() { try { ui.aiCtrl?.abort(); } catch {} activeContainer = null; activeCtx = null; }
  };

  if (window.OpsCertKit?.registerModule) window.OpsCertKit.registerModule(meta, impl);
  else window.OpsModules?.register?.(MODULE_ID, impl);
})();