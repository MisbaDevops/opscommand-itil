/* ==========================================================================
   PART 45.08: OpsCommand 360 — AI Live "Next Watch" Suggestions Strip
   File: js/academy/acad-ai-picks.js
   Exposes: window.OpsAcadPicks
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. RUNTIME STATE (ZERO TDZ RISK)
     ------------------------------------------------------------------------ */
  let rotationSeed = 0;
  let lastPicks = [];
  let aiCoachLine = '';
  let aiBusy = false;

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
     2. CROSS-HUB DIAGNOSTIC SIGNAL READER (HUBS 6 & 7 + MONTH/WEEK PACE)
     ------------------------------------------------------------------------ */
  function gatherSignals(filters = {}) {
    const core = getCore();
    const syl = getSyl();
    const pace = core?.getCurrentPace?.() || { month: 1, week: 1 };

    // Determine focus Month & Week (respect active filter if set, else first incomplete week)
    let focusMonth = filters.month && filters.month !== 'all' ? Number(filters.month) : pace.month;
    let focusWeek = filters.week && filters.week !== 'all' ? Number(filters.week) : pace.week;

    if ((!filters.week || filters.week === 'all') && syl?.getWeeks) {
      const candidateWeeks = filters.month && filters.month !== 'all'
        ? syl.getWeeksForMonth(focusMonth)
        : syl.getWeeks();
      const firstOpen = candidateWeeks.find((w) => (syl.computeWeekProgress?.(w.week)?.pct || 0) < 100);
      if (firstOpen) {
        focusWeek = firstOpen.week;
        focusMonth = firstOpen.month;
      }
    }

    // Read Part 36 QA lowest dimension
    let qaGapLabel = '';
    let qaGapRegex = null;
    try {
      const qa = window.OpsQA?.getSummary?.('ALL');
      if (qa?.lowDim?.short) {
        qaGapLabel = qa.lowDim.short;
        const low = qaGapLabel.toLowerCase();
        if (/empath|tone|comm|clarity/.test(low)) qaGapRegex = /de-?escalat|empathy|service desk|qbr|comm/i;
        else if (/sec|pii|hygiene/.test(low)) qaGapRegex = /security|cve|saml|sso|okta|iam|tls/i;
        else if (/sla|pac|speed/.test(low)) qaGapRegex = /sla|slo|incident|error budget|watermelon/i;
        else if (/itil|cmdb|process/.test(low)) qaGapRegex = /cmdb|change|problem|kedb|itil|svs/i;
        else qaGapRegex = /datadog|apm|kubernetes|oom|rca|5 whys|incident/i;
      }
    } catch {}

    // Read Part 38 Bus-Factor=1 skill gaps
    let skillGapLabel = '';
    let skillGapRegex = null;
    try {
      const bf = window.OpsCoaching?.getBusFactorRisks?.();
      const firstRisk = bf?.risks?.[0];
      if (firstRisk?.domain?.label) {
        skillGapLabel = firstRisk.domain.label;
        const tokens = skillGapLabel.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length >= 3);
        if (tokens.length) {
          skillGapRegex = new RegExp(tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
        }
      }
    } catch {}

    // Read Part 43 Outage Sim & Part 44 ITIL Drills readiness
    let simAvg = null;
    let drillAvg = null;
    try {
      const rAvg = window.OpsIncidentSim?.getReadinessAvg?.();
      if (typeof rAvg === 'number' && rAvg > 0) simAvg = rAvg;
      const dHist = window.OpsDrills?.listHistory?.() || [];
      if (dHist.length) {
        drillAvg = Math.round(dHist.reduce((a, b) => a + Number(b.score || 0), 0) / dHist.length);
      }
    } catch {}

    return {
      focusMonth,
      focusWeek,
      qaGapLabel,
      qaGapRegex,
      skillGapLabel,
      skillGapRegex,
      simAvg,
      drillAvg
    };
  }

  /* ------------------------------------------------------------------------
     3. 4-SLOT SMART CURATION ENGINE (DEDUPLICATED + ROTATABLE)
     ------------------------------------------------------------------------ */
  function pickFromPool(pool, usedIds, offset = 0) {
    const clean = (pool || []).filter((v) => v && !usedIds.has(v.id));
    if (!clean.length) return null;
    const idx = Math.abs(offset) % clean.length;
    const chosen = clean[idx];
    usedIds.add(chosen.id);
    return chosen;
  }

  function computePicks(allVideos, opts = {}) {
    const videos = Array.isArray(allVideos) ? allVideos : [];
    if (!videos.length) {
      lastPicks = [];
      return [];
    }

    const activeId = opts.activeVideoId || '';
    const filters = opts.filters || {};
    const sig = gatherSignals(filters);
    const usedIds = new Set(activeId ? [activeId] : []);
    const unwatched = videos.filter((v) => !v.isWatched);
    const basePool = unwatched.length >= 4 ? unwatched : videos;
    const picks = [];

    // SLOT 1: Continue Watching OR Active Month/Week Priority
    const resumable = basePool
      .filter((v) => !v.isWatched && Number(v.resumeSec || 0) >= 10)
      .sort((a, b) => b.resumeSec - a.resumeSec);

    if (resumable.length && rotationSeed % 2 === 0) {
      const v1 = pickFromPool(resumable, usedIds, 0);
      if (v1) {
        picks.push({
          video: v1,
          tag: `▶ RESUME AT ${fmtTime(v1.resumeSec)}`,
          tagColor: '#10b981',
          reason: `In-progress from M${v1.month} • W${v1.week}`
        });
      }
    }

    if (picks.length < 1) {
      const weekPool = basePool
        .filter((v) => Number(v.week) === sig.focusWeek)
        .sort((a, b) => b.aiScore - a.aiScore);
      const monthPool = basePool
        .filter((v) => Number(v.month) === sig.focusMonth)
        .sort((a, b) => a.week - b.week || b.aiScore - a.aiScore);
      const v1 = pickFromPool(weekPool.length ? weekPool : monthPool, usedIds, rotationSeed);
      if (v1) {
        picks.push({
          video: v1,
          tag: `🎯 MONTH ${v1.month} • WEEK ${v1.week} NEXT`,
          tagColor: '#0ea5e9',
          reason: `Aligned to your Week ${sig.focusWeek} syllabus`
        });
      }
    }

    // SLOT 2: Fresh Live RSS Feed Upload (or High-Score Curated Discovery)
    const livePool = basePool
      .filter((v) => v.isLive)
      .sort((a, b) => b.aiScore - a.aiScore);

    if (livePool.length) {
      const v2 = pickFromPool(livePool, usedIds, rotationSeed);
      if (v2) {
        picks.push({
          video: v2,
          tag: '🔴 FRESH LIVE FEED UPLOAD',
          tagColor: '#f43f5e',
          reason: `Scored ★ ${v2.aiScore}/100 • Auto-mapped M${v2.month}•W${v2.week}`
        });
      }
    } else {
      const frontierPool = basePool
        .filter((v) => Number(v.aiScore || 0) >= 95)
        .sort((a, b) => b.aiScore - a.aiScore);
      const v2 = pickFromPool(frontierPool.length ? frontierPool : basePool, usedIds, rotationSeed + 1);
      if (v2) {
        picks.push({
          video: v2,
          tag: `⚡ TOP RATED • ★ ${v2.aiScore}/100`,
          tagColor: '#8b5cf6',
          reason: `High-impact ${v2.category} deep dive`
        });
      }
    }

    // SLOT 3: Live Cross-Hub Skill-Gap / QA Focus Booster
    let gapPool = [];
    let gapTag = '🛡️ SRE & INCIDENT MASTERY';
    let gapReason = 'Boosts Part 43 Outage Sim readiness';

    if (sig.skillGapRegex) {
      gapPool = basePool.filter((v) => sig.skillGapRegex.test(`${v.title} ${v.category} ${(v.tags || []).join(' ')}`));
      if (gapPool.length) {
        gapTag = `🧩 BUS-FACTOR GAP • ${sig.skillGapLabel.slice(0, 18).toUpperCase()}`;
        gapReason = 'Synced from Part 38 Skill Matrix';
      }
    }
    if (!gapPool.length && sig.qaGapRegex) {
      gapPool = basePool.filter((v) => sig.qaGapRegex.test(`${v.title} ${v.category} ${(v.tags || []).join(' ')}`));
      if (gapPool.length) {
        gapTag = `📊 QA FOCUS • ${sig.qaGapLabel.slice(0, 18).toUpperCase()}`;
        gapReason = 'Synced from Part 36 6-Dim QA';
      }
    }
    if (!gapPool.length) {
      gapPool = basePool
        .filter((v) => /incident|problem|sre|datadog|slo|security|de-?escalat/i.test(`${v.title} ${v.category}`))
        .sort((a, b) => b.aiScore - a.aiScore);
    }

    const v3 = pickFromPool(gapPool.length ? gapPool : basePool, usedIds, rotationSeed);
    if (v3) {
      picks.push({
        video: v3,
        tag: gapTag,
        tagColor: '#f59e0b',
        reason: gapReason
      });
    }

    // SLOT 4: Current Month Capstone / Mock Exam / Interview Walkthrough
    const capstoneWeek = sig.focusMonth * 4; // W4, W8, or W12
    const capstonePool = basePool
      .filter((v) =>
        Number(v.week) === capstoneWeek ||
        Number(v.week) === 12 ||
        /mock|exam|interview|review|cram/i.test(`${v.title} ${v.category}`)
      )
      .sort((a, b) => b.aiScore - a.aiScore);

    const v4 = pickFromPool(capstonePool.length ? capstonePool : basePool, usedIds, rotationSeed);
    if (v4) {
      picks.push({
        video: v4,
        tag: Number(v4.week) === 12 ? '🎓 MOCK EXAM / INTERVIEW' : `🏁 MONTH ${sig.focusMonth} CAPSTONE`,
        tagColor: '#06b6d4',
        reason: Number(v4.week) === 12 ? 'Prepares for 40-Q ITIL 4 & SRE interviews' : `Prepares for Month ${sig.focusMonth} Gate`
      });
    }

    // Backfill up to 4 cards if any slot came up short
    while (picks.length < 4 && picks.length < videos.length) {
      const filler = pickFromPool(basePool, usedIds, rotationSeed + picks.length);
      if (!filler) break;
      picks.push({
        video: filler,
        tag: `✨ RECOMMENDED • M${filler.month}•W${filler.week}`,
        tagColor: '#6366f1',
        reason: `${filler.category} • ★ ${filler.aiScore}/100`
      });
    }

    lastPicks = picks;
    return picks;
  }

  /* ------------------------------------------------------------------------
     4. OPTIONAL AI RATIONALE BOOST (NON-BLOCKING VIA PART 03 OpsAI)
     ------------------------------------------------------------------------ */
  async function generateAiRationale(picks, sig) {
    if (!window.OpsAI || !picks.length) return '';
    try {
      const list = picks.map((p, i) => `${i + 1}. "${p.video.title}" (M${p.video.month} W${p.video.week}, ${p.tag})`).join('\n');
      const res = await window.OpsAI.ask({
        task: 'handover',
        prompt: `You are an ITIL v4 & SRE study coach. Give ONE ultra-concise 22-word strategy sentence explaining why watching these 4 videos next accelerates Month ${sig.focusMonth} Week ${sig.focusWeek} certification readiness:\n${list}`
      });
      return String(res?.text || '').replace(/\s+/g, ' ').trim().slice(0, 220);
    } catch {
      return '';
    }
  }

  /* ------------------------------------------------------------------------
     5. RENDER COLLAPSIBLE 4-CARD SUGGESTIONS STRIP
     ------------------------------------------------------------------------ */
  function render(container, allVideos, opts = {}, callbacks = {}) {
    if (!container) return;
    const core = getCore();
    const hidden = Boolean(core?.getState?.()?.prefs?.hidePicks);
    const sig = gatherSignals(opts.filters || {});
    const picks = computePicks(allVideos, opts);

    if (hidden) {
      container.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;border-radius:12px;background:var(--bg-surface);border:1px solid var(--border-subtle);font-size:12px;">
          <span style="color:var(--text-secondary);">✨ <strong>AI Live "Next Watch" Suggestions</strong> minimized (Synced to M${sig.focusMonth}•W${sig.focusWeek} &amp; Hub 6/7 gaps)</span>
          <button type="button" class="acd-btn ai sm" id="acdPicksShowBtn">✨ Show 4 AI Picks</button>
        </div>
      `;
      container.querySelector('#acdPicksShowBtn')?.addEventListener('click', () => {
        core?.setPref('hidePicks', false);
        render(container, allVideos, opts, callbacks);
      });
      return;
    }

    const syncLabel = [
      `M${sig.focusMonth}•W${sig.focusWeek}`,
      sig.skillGapLabel ? `Skill Gap: ${sig.skillGapLabel}` : null,
      sig.qaGapLabel ? `QA: ${sig.qaGapLabel}` : null
    ].filter(Boolean).join(' • ');

    container.innerHTML = `
      <section class="acd-picks-strip">
        <div class="acd-picks-head">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span>✨ AI Live "Next Watch" Suggestions</span>
            <span style="font-size:11px;font-weight:600;color:var(--text-secondary);">(Synced to ${esc(syncLabel)})</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <button type="button" class="acd-btn ai sm" id="acdPicksRefreshBtn" ${aiBusy ? 'disabled' : ''}>
              ${aiBusy ? '⏳ Curating...' : '✨ AI Refresh Picks'}
            </button>
            <button type="button" class="acd-btn sm" id="acdPicksHideBtn">Hide</button>
          </div>
        </div>

        ${aiCoachLine ? `
          <div style="font-size:11.5px;color:var(--text-secondary);padding:6px 10px;border-radius:9px;background:var(--bg-surface);border:1px solid var(--border-subtle);">
            🤖 <strong>Study Coach:</strong> ${esc(aiCoachLine)}
          </div>
        ` : ''}

        <div class="acd-picks-grid">
          ${picks.map((p, idx) => {
            const v = p.video;
            const durText = v.durationSec > 0 ? fmtTime(v.durationSec) : 'LIVE';
            return `
              <div class="acd-pick-card" role="button" tabindex="0" data-pick-idx="${idx}" title="Click to play: ${esc(v.title)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span class="acd-pick-tag" style="color:${p.tagColor};">${esc(p.tag)}</span>
                  <button type="button" class="acd-btn sm ${v.isKept ? 'kept' : ''}" style="padding:1px 6px;font-size:9.5px;" data-pick-keep="${esc(v.id)}" title="Keep in OpsVault">
                    ${v.isKept ? '★' : '☆'}
                  </button>
                </div>
                <div class="acd-pick-title">${esc(v.title)}</div>
                <div class="acd-pick-meta">
                  M${v.month}•W${v.week} · ${esc(v.channel)} · ${esc(durText)}${v.isLive ? ' · LIVE' : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;

    // Wire events
    container.querySelector('#acdPicksHideBtn')?.addEventListener('click', () => {
      core?.setPref('hidePicks', true);
      render(container, allVideos, opts, callbacks);
    });

    container.querySelector('#acdPicksRefreshBtn')?.addEventListener('click', async () => {
      rotationSeed++;
      const nextPicks = computePicks(allVideos, opts);
      aiBusy = true;
      render(container, allVideos, opts, callbacks);
      if (window.OpsAI) {
        aiCoachLine = await generateAiRationale(nextPicks, sig);
      }
      aiBusy = false;
      render(container, allVideos, opts, callbacks);
      callbacks.toast?.('✨ Refreshed AI Next-Watch Picks based on your Month/Week pace & skill gaps.');
    });

    container.querySelectorAll('[data-pick-idx]').forEach((card) => {
      const openPick = () => {
        const pick = picks[Number(card.dataset.pickIdx)];
        if (pick?.video) callbacks.onSelectVideo?.(pick.video);
      };
      card.addEventListener('click', openPick);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPick(); }
      });
    });

    container.querySelectorAll('[data-pick-keep]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const vid = allVideos.find((x) => x.id === btn.dataset.pickKeep);
        if (!vid || !core) return;
        const kept = core.toggleKeep(vid);
        vid.isKept = kept;
        btn.classList.toggle('kept', kept);
        btn.textContent = kept ? '★' : '☆';
        callbacks.onToggleKeep?.(vid, kept);
      });
    });
  }

  function refresh(container, allVideos, opts = {}, callbacks = {}) {
    rotationSeed++;
    render(container, allVideos, opts, callbacks);
  }

  /* ------------------------------------------------------------------------
     6. EXPOSE GLOBAL API: window.OpsAcadPicks
     ------------------------------------------------------------------------ */
  window.OpsAcadPicks = {
    gatherSignals,
    computePicks,
    render,
    refresh,
    getLastPicks: () => lastPicks.slice()
  };
})();