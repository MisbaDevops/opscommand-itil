/* ==========================================================================
   PART 45.05: OpsCommand 360 — Future-Proof Live Sync, AI Scorer & Keep Engine
   File: js/academy/acad-live-sync.js
   Exposes: window.OpsAcadSync
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. VERIFIED FREE PUBLIC YOUTUBE CHANNELS FOR LIVE RSS SYNC
     ------------------------------------------------------------------------ */
  const LIVE_CHANNELS = [
    { name: 'TechWorld with Nana',            channelId: 'UCdngmbVKX1Tgre699-XLlUA', defaultWeek: 9,  defaultCat: 'Kubernetes & Infra' },
    { name: 'ByteByteGo',                     channelId: 'UCZgt6AzoyjslHTC9dz0UoTw', defaultWeek: 8,  defaultCat: 'Observability & SRE' },
    { name: 'Grafana Labs',                   channelId: 'UCYCwgQAMm9sTJv0rgwQLCxw', defaultWeek: 8,  defaultCat: 'Observability & SRE' },
    { name: "John Savill's Technical Training", channelId: 'UCpIn7ox7j7bH_OFj7tYouOQ', defaultWeek: 10, defaultCat: 'IAM & Security' },
    { name: 'NetworkChuck',                   channelId: 'UC9x0AN7BWHpCDHSm9NiJFJQ', defaultWeek: 10, defaultCat: 'IAM & Security' },
    { name: 'freeCodeCamp.org',               channelId: 'UC8butISFwT-Wl7EV0hUK0BQ', defaultWeek: 7,  defaultCat: 'GitOps & Releases' }
  ];

  // Auto-classification rules mapping free video titles to ITIL v4 / SRE Months & Weeks
  const DOMAIN_RULES = [
    { week: 1,  cat: 'ITIL v4 Core',               re: /\b(itil|utility|warranty|co-?creation|service management|itsm)\b/i, mods: ['itil-ticket-queue', 'kb-itil-drills'] },
    { week: 2,  cat: '4 Dimensions',               re: /\b(four dimensions|4 dimensions|pestle|siam|value stream)\b/i, mods: ['itil-cmdb-topology', 'itil-itam-finops'] },
    { week: 3,  cat: 'Guiding Principles',         re: /\b(guiding principles|focus on value|optimize and automate|start where you are)\b/i, mods: ['lead-backlog-groomer', 'kb-itil-drills'] },
    { week: 4,  cat: 'SVS & Value Chain',          re: /\b(service value system|service value chain|svs|svc|governance)\b/i, mods: ['kb-itil-drills'] },
    { week: 5,  cat: 'Incident & SRE ICS',         re: /\b(incident|outage|on-?call|pager|triage|service desk|swarming|mttr|major incident)\b/i, mods: ['itil-postmortem-studio', 'kb-incident-sim'] },
    { week: 6,  cat: 'Problem & RCA',              re: /\b(problem management|root cause|5 whys|postmortem|kedb|known error|debugging|troubleshoot)\b/i, mods: ['itil-problem-rca', 'itil-kedb-vault'] },
    { week: 7,  cat: 'GitOps & Releases',          re: /\b(change enablement|cab|argocd|gitops|canary|blue-?green|ci\/?cd|rollback|release|deploy|feature flag)\b/i, mods: ['itil-change-cab', 'itil-deploy-radar'] },
    { week: 8,  cat: 'Observability & SRE',        re: /\b(slo|sli|sla|error budget|datadog|grafana|prometheus|opentelemetry|otel|observability|monitoring|logging|tracing|apm|metrics|system design)\b/i, mods: ['itil-datadog-hub', 'itil-slo-tracker'] },
    { week: 9,  cat: 'Kubernetes & Infra',         re: /\b(kubernetes|k8s|docker|helm|terraform|cmdb|itam|finops|cloud cost|oomkilled|postgres|database|redis|aws|azure|linux|drift)\b/i, mods: ['itil-k8s-watch', 'itil-drift-auditor'] },
    { week: 10, cat: 'IAM & Security',             re: /\b(security|cve|cvss|kev|sbom|saml|sso|okta|scim|oauth|oidc|iam|zero trust|tls|https|ssl|firewall|hack|auth|waf|envoy|network)\b/i, mods: ['itil-cve-security', 'itil-security-guard'] },
    { week: 11, cat: 'Support Leadership',         re: /\b(de-?escalat|customer|empathy|leadership|coaching|qbr|kpi|management|communication|agent|ai ops|mcp|llm)\b/i, mods: ['lead-kpi-scorecard', 'kb-itil-drills'] },
    { week: 12, cat: 'Mock Exams & Interviews',    re: /\b(mock exam|practice test|exam questions|interview|certification|cram|flashcard)\b/i, mods: ['kb-itil-drills', 'kb-incident-sim'] }
  ];

  const HIGH_VALUE_KEYWORDS = [
    'itil', 'sre', 'incident', 'postmortem', 'rca', 'kedb', 'cab', 'change', 'sla', 'slo',
    'error budget', 'datadog', 'grafana', 'opentelemetry', 'observability', 'kubernetes',
    'docker', 'argocd', 'gitops', 'canary', 'rollback', 'postgres', 'redis', 'aws', 'ec2',
    'saml', 'sso', 'okta', 'scim', 'oauth', 'cve', 'security', 'tls', 'http', 'api',
    'system design', 'debugging', 'troubleshoot', 'interview', 'exam', 'ai', 'agent', 'mcp', 'rag'
  ];

  let syncing = false;

  /* ------------------------------------------------------------------------
     2. AUTO-CLASSIFIER & AI QUALITY / RELEVANCE SCORER (0 - 100)
     ------------------------------------------------------------------------ */
  function getCore() {
    return window.OpsAcadCore || null;
  }

  function classifyVideoDomain(title, channelName = '', fallbackWeek = 8, fallbackCat = 'Observability & SRE') {
    const hay = `${title || ''} ${channelName || ''}`;
    for (const rule of DOMAIN_RULES) {
      if (rule.re.test(hay)) {
        return {
          week: rule.week,
          month: Math.ceil(rule.week / 4),
          category: rule.cat,
          linkedModules: rule.mods.slice()
        };
      }
    }
    const w = Math.max(1, Math.min(12, Number(fallbackWeek || 8)));
    return {
      week: w,
      month: Math.ceil(w / 4),
      category: fallbackCat,
      linkedModules: ['kb-sop-studio', 'kb-rag-copilot']
    };
  }

  function inferLevel(title) {
    const t = String(title || '').toLowerCase();
    if (/\b(beginner|intro|101|basics|crash course|for beginners|explained|overview)\b/.test(t)) return 'Beginner';
    if (/\b(advanced|deep dive|internals|production|architecture|scale|hardcore|mock interview|kernel|envoy)\b/.test(t)) return 'Advanced';
    return 'Intermediate';
  }

  function getActiveSkillGapKeywords() {
    const keywords = [];
    try {
      const qa = window.OpsQA?.getSummary?.('ALL');
      if (qa?.lowDim?.short) keywords.push(qa.lowDim.short.toLowerCase());
      const bf = window.OpsCoaching?.getBusFactorRisks?.();
      (bf?.risks || []).forEach((r) => {
        if (r?.domain?.label) keywords.push(r.domain.label.toLowerCase());
      });
    } catch {}
    return keywords;
  }

  function scoreVideo(video) {
    const title = String(video?.title || '').toLowerCase();
    const tags = (video?.tags || []).join(' ').toLowerCase();
    const hay = `${title} ${tags} ${String(video?.channel || '').toLowerCase()}`;

    let score = video?.isLive ? 54 : (Number(video?.aiScore) || 84);

    if (video?.isLive) {
      // Keyword depth match
      let kwHits = 0;
      HIGH_VALUE_KEYWORDS.forEach((kw) => {
        if (hay.includes(kw)) kwHits++;
      });
      score += Math.min(28, kwHits * 8);

      // Freshness boost
      if (video.publishedAt) {
        const ageDays = Math.max(0, (Date.now() - new Date(video.publishedAt).getTime()) / 86400000);
        if (ageDays <= 7) score += 11;
        else if (ageDays <= 30) score += 7;
        else if (ageDays <= 90) score += 3;
      }

      // Bonus for matching active QA / Bus-Factor skill gaps
      const gapWords = getActiveSkillGapKeywords();
      if (gapWords.some((g) => g.split(/\s+/).some((tok) => tok.length >= 4 && hay.includes(tok)))) {
        score += 6;
      }
    }

    return Math.max(42, Math.min(99, Math.round(score)));
  }

  /* ------------------------------------------------------------------------
     3. CORS-SAFE MULTI-PROXY YOUTUBE RSS FETCHER & ATOM XML PARSER
     ------------------------------------------------------------------------ */
  async function fetchWithTimeout(url, ms = 6000) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function parseAtomXml(xmlText, channelMeta) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) return [];
    const entries = Array.from(doc.querySelectorAll('entry'));
    const out = [];

    entries.slice(0, 8).forEach((entry) => {
      const linkEl = entry.querySelector('link');
      const href = linkEl?.getAttribute('href') || '';
      const idText = entry.querySelector('id')?.textContent || '';
      const ytId =
        entry.getElementsByTagNameNS('*', 'videoId')[0]?.textContent?.trim() ||
        getCore()?.extractYouTubeId(href) ||
        idText.replace(/^yt:video:/, '').trim();

      if (!ytId || ytId.length !== 11) return;
      const title = (entry.querySelector('title')?.textContent || '').trim();
      if (!title) return;
      // Skip obvious YouTube Shorts fluff (<60s vertical clips) if #shorts is explicitly tagged
      if (/#shorts\b/i.test(title)) return;

      const publishedAt = entry.querySelector('published')?.textContent?.trim() || new Date().toISOString();
      const authorName = entry.querySelector('author > name')?.textContent?.trim() || channelMeta.name;
      const cls = classifyVideoDomain(title, authorName, channelMeta.defaultWeek, channelMeta.defaultCat);

      const item = {
        id: `live-${ytId}`,
        ytId,
        title,
        channel: authorName,
        publishedAt,
        month: cls.month,
        week: cls.week,
        level: inferLevel(title),
        durationSec: 0, // YouTube Atom RSS omits exact seconds; player updates live on play
        category: cls.category,
        isLive: true,
        freeSource: true,
        tags: ['live-feed', cls.category.toLowerCase().replace(/[^a-z0-9]+/g, '-'), authorName.toLowerCase().split(/\s+/)[0]],
        linkedModules: cls.linkedModules,
        chapters: [{ timeSec: 0, label: 'Start of Live Feed Upload' }],
        takeaways: [
          `Fresh public upload from ${authorName} auto-mapped to Month ${cls.month} • Week ${cls.week} (${cls.category}).`,
          'Click "Keep" to permanently lock this video and your timestamped notes into OpsVault before future RSS refreshes rotate unkept items.'
        ]
      };
      item.aiScore = scoreVideo(item);
      out.push(item);
    });

    return out;
  }

  function parseRss2Json(json, channelMeta) {
    if (!json || json.status !== 'ok' || !Array.isArray(json.items)) return [];
    const out = [];
    json.items.slice(0, 8).forEach((raw) => {
      const ytId = getCore()?.extractYouTubeId(raw.link || raw.guid || '');
      const title = String(raw.title || '').trim();
      if (!ytId || !title || /#shorts\b/i.test(title)) return;
      const authorName = String(raw.author || channelMeta.name).trim();
      const cls = classifyVideoDomain(title, authorName, channelMeta.defaultWeek, channelMeta.defaultCat);
      const item = {
        id: `live-${ytId}`,
        ytId,
        title,
        channel: authorName,
        publishedAt: (() => {
          if (!raw.pubDate) return new Date().toISOString();
          const s = String(raw.pubDate).trim();
          const parsed = new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s) ? s.replace(' ', 'T') + 'Z' : s);
          return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
        })(),
        month: cls.month,
        week: cls.week,
        level: inferLevel(title),
        durationSec: 0,
        category: cls.category,
        isLive: true,
        freeSource: true,
        tags: ['live-feed', cls.category.toLowerCase().replace(/[^a-z0-9]+/g, '-'), authorName.toLowerCase().split(/\s+/)[0]],
        linkedModules: cls.linkedModules,
        chapters: [{ timeSec: 0, label: 'Start of Live Feed Upload' }],
        takeaways: [
          `Fresh public upload from ${authorName} auto-mapped to Month ${cls.month} • Week ${cls.week} (${cls.category}).`,
          'Click "Keep" to permanently lock this video and your timestamped notes into OpsVault before future RSS refreshes rotate unkept items.'
        ]
      };
      item.aiScore = scoreVideo(item);
      out.push(item);
    });
    return out;
  }

  async function fetchChannelFeed(ch) {
    const feedUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`;
    const encoded = encodeURIComponent(feedUrl);

    // Strategy 1: rss2json public endpoint (CORS enabled, returns JSON)
    try {
      const res = await fetchWithTimeout(`https://api.rss2json.com/v1/api.json?rss_url=${encoded}`, 5500);
      const json = await res.json();
      const parsed = parseRss2Json(json, ch);
      if (parsed.length) return parsed;
    } catch {}

    // Strategy 2: allorigins raw proxy (returns Atom XML)
    try {
      const res = await fetchWithTimeout(`https://api.allorigins.win/raw?url=${encoded}`, 6000);
      const xml = await res.text();
      const parsed = parseAtomXml(xml, ch);
      if (parsed.length) return parsed;
    } catch {}

    // Strategy 3: corsproxy.io fallback
    try {
      const res = await fetchWithTimeout(`https://corsproxy.io/?${encoded}`, 6000);
      const xml = await res.text();
      const parsed = parseAtomXml(xml, ch);
      if (parsed.length) return parsed;
    } catch {}

    return [];
  }

  async function syncLiveFeeds() {
    const core = getCore();
    if (!core) return { ok: false, count: 0, channelsSynced: 0, error: 'OpsAcadCore missing' };
    if (syncing) return { ok: false, count: 0, channelsSynced: 0, error: 'Sync already in progress' };

    syncing = true;
    try {
      const results = await Promise.allSettled(LIVE_CHANNELS.map((ch) => fetchChannelFeed(ch)));
      let channelsSynced = 0;
      const mergedMap = new Map();

      results.forEach((r) => {
        if (r.status === 'fulfilled' && Array.isArray(r.value) && r.value.length) {
          channelsSynced++;
          r.value.forEach((item) => {
            if (!mergedMap.has(item.ytId)) mergedMap.set(item.ytId, item);
          });
        }
      });

      const freshItems = Array.from(mergedMap.values())
        .sort((a, b) => (b.aiScore - a.aiScore) || (new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()))
        .slice(0, 48);

      if (freshItems.length > 0) {
        core.saveLiveCache({
          items: freshItems,
          lastSyncedAt: new Date().toISOString(),
          channelsSynced,
          lastError: ''
        });
        window.OpsGuard?.log?.('academy:live_sync', `Synced ${freshItems.length} live public videos from ${channelsSynced}/${LIVE_CHANNELS.length} YouTube RSS channels.`, 'info');
        return { ok: true, count: freshItems.length, channelsSynced, error: '' };
      }

      // Offline / firewall graceful preservation
      const prev = core.getState().liveCache?.items || [];
      core.saveLiveCache({
        lastError: 'Live RSS proxies unreachable (offline or blocked) — kept existing cache & 60 curated videos active.'
      });
      return { ok: false, count: prev.length, channelsSynced: 0, error: 'Offline or CORS proxy blocked' };
    } finally {
      syncing = false;
    }
  }

  /* ------------------------------------------------------------------------
     4. YOUTUBE oEMBED METADATA AUTO-FETCH & + ADD URL IMPORTER
     ------------------------------------------------------------------------ */
  async function fetchVideoMetadata(ytId) {
    const watchUrl = `https://www.youtube.com/watch?v=${ytId}`;
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    try {
      const res = await fetchWithTimeout(oembedUrl, 4500);
      const data = await res.json();
      if (data?.title) {
        return { title: data.title, channel: data.author_name || 'YouTube Creator' };
      }
    } catch {}
    try {
      const res = await fetchWithTimeout(`https://api.allorigins.win/raw?url=${encodeURIComponent(oembedUrl)}`, 5000);
      const data = await res.json();
      if (data?.title) {
        return { title: data.title, channel: data.author_name || 'YouTube Creator' };
      }
    } catch {}
    return null;
  }

  function addVideoFromUrl({ url, title, channel, month, week, level, category, durationMin, autoKeep = true }) {
    const core = getCore();
    if (!core) return { ok: false, error: 'OpsAcadCore not loaded' };
    const ytId = core.extractYouTubeId(url);
    if (!ytId) return { ok: false, error: 'Enter a valid YouTube URL or 11-character Video ID.' };

    const cleanTitle = String(title || '').trim() || `Custom Study Video (${ytId})`;
    const cleanChannel = String(channel || '').trim() || 'Custom YouTube Source';
    const wNum = Math.max(1, Math.min(12, Number(week || 1)));
    const mNum = Math.max(1, Math.min(3, Number(month || Math.ceil(wNum / 4))));
    const cls = classifyVideoDomain(cleanTitle, cleanChannel, wNum, category || 'Custom Study');

    const obj = {
      id: `custom-${ytId}-${Date.now().toString(36).slice(-4)}`,
      ytId,
      title: cleanTitle,
      channel: cleanChannel,
      month: mNum,
      week: wNum,
      level: level || inferLevel(cleanTitle),
      durationSec: Math.max(0, Math.round(Number(durationMin || 0) * 60)),
      category: category || cls.category,
      isCustom: true,
      isLive: false,
      freeSource: true,
      addedAt: new Date().toISOString(),
      tags: ['my-custom', `m${mNum}`, `w${wNum}`],
      linkedModules: cls.linkedModules,
      chapters: [{ timeSec: 0, label: 'Start of Custom Video' }],
      takeaways: [
        `Custom video added to Month ${mNum} • Week ${wNum} (${category || cls.category}).`,
        'Use the Timestamped Notes and AI Video Copilot tabs below to capture key exam insights.'
      ]
    };
    obj.aiScore = scoreVideo(obj);

    core.addCustomVideo(obj);
    if (autoKeep) core.toggleKeep(obj);
    window.OpsGuard?.log?.('academy:custom_added', `Added custom YouTube video "${obj.title}" (${ytId}) to M${mNum} • W${wNum}.`, 'info');
    return { ok: true, video: obj };
  }

  /* ------------------------------------------------------------------------
     5. UNIFIED CATALOG MERGER (CURATED + LIVE + KEPT SNAPSHOTS + CUSTOM)
     ------------------------------------------------------------------------ */
  function getAllVideos() {
    const core = getCore();
    const st = core?.getState?.() || { kept: {}, watched: {}, bookmarked: {}, resumeTimes: {}, customVideos: [], liveCache: { items: [] } };
    const byYtId = new Map();

    // 1. Curated Weeks 1–6 & Weeks 7–12 (highest baseline metadata richness)
    const curated = [
      ...(window.OpsAcadVideosITIL?.getAll?.() || []),
      ...(window.OpsAcadVideosSRE?.getAll?.() || [])
    ];
    curated.forEach((v) => {
      if (!v?.ytId) return;
      byYtId.set(v.ytId, { ...v, isLive: false, isCustom: false });
    });

    // 2. Live-Synced Public RSS Feed Items
    (st.liveCache?.items || []).forEach((lv) => {
      if (!lv?.ytId) return;
      if (byYtId.has(lv.ytId)) {
        const cur = byYtId.get(lv.ytId);
        cur.isLive = true;
        cur.publishedAt = lv.publishedAt || cur.publishedAt;
      } else {
        byYtId.set(lv.ytId, { ...lv, isLive: true });
      }
    });

    // 3. Permanently Kept Snapshots (protects kept live videos even after RSS rotation!)
    Object.values(st.kept || {}).forEach((entry) => {
      const snap = entry?.snapshot;
      if (!snap?.ytId || byYtId.has(snap.ytId)) return;
      byYtId.set(snap.ytId, {
        ...snap,
        freeSource: true,
        tags: snap.tags || ['kept'],
        linkedModules: snap.linkedModules || ['kb-itil-drills'],
        chapters: snap.chapters?.length ? snap.chapters : [{ timeSec: 0, label: 'Start of Kept Video' }],
        takeaways: snap.takeaways?.length ? snap.takeaways : ['Permanently preserved in your OpsVault Kept Library.']
      });
    });

    // 4. User Custom Videos (+ Add URL)
    (st.customVideos || []).forEach((cv) => {
      if (!cv?.ytId) return;
      byYtId.set(cv.ytId, { ...cv, isCustom: true, freeSource: true });
    });

    // Decorate every video with dynamic live state flags & thumbnail
    return Array.from(byYtId.values()).map((v) => {
      const kept = Boolean(st.kept?.[v.id]);
      const watched = Boolean(st.watched?.[v.id]);
      const bookmarked = Boolean(st.bookmarked?.[v.id]);
      const resumeSec = Number(st.resumeTimes?.[v.id] || 0);
      return {
        ...v,
        month: Number(v.month || Math.ceil((v.week || 1) / 4)),
        week: Number(v.week || 1),
        aiScore: Number(v.aiScore || scoreVideo(v)),
        thumbUrl: core?.getThumbUrl ? core.getThumbUrl(v.ytId) : `https://i.ytimg.com/vi/${v.ytId}/hqdefault.jpg`,
        isKept: kept,
        isWatched: watched,
        isBookmarked: bookmarked,
        resumeSec
      };
    });
  }

  function searchAll(query, limit = 24) {
    const q = String(query || '').trim().toLowerCase();
    const all = getAllVideos();
    if (!q) return all.slice(0, limit);
    const terms = q.split(/\s+/).filter(Boolean);
    return all
      .map((v) => {
        const hay = `${v.title} ${v.channel} ${v.category} m${v.month} w${v.week} month ${v.month} week ${v.week} ${(v.tags || []).join(' ')} ${(v.takeaways || []).join(' ')}`.toLowerCase();
        let hits = 0;
        terms.forEach((t) => {
          if (v.title.toLowerCase().includes(t)) hits += 3;
          else if (hay.includes(t)) hits += 1;
        });
        return { v, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits || b.v.aiScore - a.v.aiScore)
      .slice(0, limit)
      .map((x) => x.v);
  }

  /* ------------------------------------------------------------------------
     6. INTERACTIVE MODALS (+ ADD URL WITH MONTH/WEEK & LIVE SEARCH)
     ------------------------------------------------------------------------ */
  function removeExistingModals() {
    document.querySelectorAll('.acd-sync-modal-root').forEach((el) => el.remove());
  }

  function openAddUrlModal({ defaultMonth = 1, defaultWeek = 1, onAdded, toast } = {}) {
    const core = getCore();
    const syl = window.OpsAcadSyllabus;
    if (!core) return;
    removeExistingModals();

    const esc = core.escapeHtml;
    const months = syl?.getMonths?.() || [
      { month: 1, title: 'Foundation Core' },
      { month: 2, title: 'Core Practices & Ops' },
      { month: 3, title: 'Mastery & Exam Prep' }
    ];

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop acd-sync-modal-root';

    const buildWeekOpts = (mNum, selW) => {
      const wks = syl?.getWeeksForMonth?.(mNum) || [1, 2, 3, 4].map((i) => ({ week: (mNum - 1) * 4 + i, shortTitle: `Week ${(mNum - 1) * 4 + i}` }));
      return wks.map((w) => `<option value="${w.week}" ${Number(selW) === w.week ? 'selected' : ''}>W${w.week}: ${esc(w.shortTitle)}</option>`).join('');
    };

    backdrop.innerHTML = `
      <div class="acd-modal-box">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:15px 20px;background:var(--bg-elevated);border-bottom:1px solid var(--border-subtle);font-weight:800;font-size:15px;">
          <span>➕ Add Any Free Public YouTube Video to Studio</span>
          <button type="button" class="icon-btn" id="acdAddCloseBtn">✕</button>
        </div>
        <div style="padding:18px 20px;display:flex;flex-direction:column;gap:12px;max-height:76vh;overflow-y:auto;">
          <div>
            <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">YouTube Video URL or 11-Char ID *</label>
            <div style="display:flex;gap:8px;">
              <input type="text" id="acdAddUrlInp" class="acd-input" placeholder="https://www.youtube.com/watch?v=... or youtu.be/..." />
              <button type="button" class="acd-btn primary" id="acdFetchMetaBtn">⚡ Auto-Fill</button>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Video Title *</label>
              <input type="text" id="acdAddTitleInp" class="acd-input" placeholder="Auto-filled or enter title..." />
            </div>
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Channel / Creator</label>
              <input type="text" id="acdAddChanInp" class="acd-input" placeholder="e.g. AXELOS / ByteByteGo" />
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Assign to Month (M1–M3)</label>
              <select id="acdAddMonthSel" class="acd-select">
                ${months.map((m) => `<option value="${m.month}" ${Number(defaultMonth) === m.month ? 'selected' : ''}>Month ${m.month}: ${esc(m.title)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Assign to Week (W1–W12)</label>
              <select id="acdAddWeekSel" class="acd-select">
                ${buildWeekOpts(defaultMonth, defaultWeek)}
              </select>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr 110px;gap:10px;">
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Level</label>
              <select id="acdAddLvlSel" class="acd-select">
                <option value="Beginner">Beginner</option>
                <option value="Intermediate" selected>Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Category</label>
              <input type="text" id="acdAddCatInp" class="acd-input" value="ITIL v4 & SRE" />
            </div>
            <div>
              <label style="display:block;font-size:11.5px;font-weight:700;color:var(--text-secondary);margin-bottom:4px;">Min (opt)</label>
              <input type="number" id="acdAddDurInp" class="acd-input" min="0" max="600" value="15" />
            </div>
          </div>

          <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer;">
            <input type="checkbox" id="acdAddKeepChk" checked />
            <span>⭐ Auto-Keep permanently in OpsVault</span>
          </label>
          <div id="acdAddPreview" style="font-size:11.5px;color:var(--text-muted);"></div>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:8px;padding:13px 20px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);">
          <button type="button" class="acd-btn" id="acdAddCancelBtn">Cancel</button>
          <button type="button" class="acd-btn primary" id="acdAddSaveBtn">➕ Add &amp; Play Now</button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    const q = (id) => backdrop.querySelector(`#${id}`);
    const close = () => backdrop.remove();
    q('acdAddCloseBtn').addEventListener('click', close);
    q('acdAddCancelBtn').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

    q('acdAddMonthSel').addEventListener('change', (e) => {
      const m = Number(e.target.value || 1);
      q('acdAddWeekSel').innerHTML = buildWeekOpts(m, (m - 1) * 4 + 1);
    });

    q('acdFetchMetaBtn').addEventListener('click', async () => {
      const ytId = core.extractYouTubeId(q('acdAddUrlInp').value);
      if (!ytId) { toast?.('Paste a valid YouTube link or 11-character ID first.'); return; }
      q('acdFetchMetaBtn').textContent = '⏳ Fetching...';
      q('acdFetchMetaBtn').disabled = true;
      try {
        const meta = await fetchVideoMetadata(ytId);
        if (meta) {
          q('acdAddTitleInp').value = meta.title;
          q('acdAddChanInp').value = meta.channel;
          const cls = classifyVideoDomain(meta.title, meta.channel);
          q('acdAddMonthSel').value = String(cls.month);
          q('acdAddWeekSel').innerHTML = buildWeekOpts(cls.month, cls.week);
          q('acdAddCatInp').value = cls.category;
          q('acdAddLvlSel').value = inferLevel(meta.title);
          q('acdAddPreview').innerHTML = `<span class="acd-badge acd-b-ok">✓ Auto-classified → M${cls.month} • W${cls.week} (${esc(cls.category)})</span>`;
        } else {
          q('acdAddPreview').textContent = 'Could not auto-fetch metadata (offline/blocked) — enter title manually.';
        }
      } finally {
        q('acdFetchMetaBtn').textContent = '⚡ Auto-Fill';
        q('acdFetchMetaBtn').disabled = false;
      }
    });

    q('acdAddSaveBtn').addEventListener('click', () => {
      const res = addVideoFromUrl({
        url: q('acdAddUrlInp').value,
        title: q('acdAddTitleInp').value,
        channel: q('acdAddChanInp').value,
        month: Number(q('acdAddMonthSel').value),
        week: Number(q('acdAddWeekSel').value),
        level: q('acdAddLvlSel').value,
        category: q('acdAddCatInp').value,
        durationMin: Number(q('acdAddDurInp').value || 0),
        autoKeep: Boolean(q('acdAddKeepChk').checked)
      });
      if (!res.ok) {
        toast?.(res.error);
        return;
      }
      close();
      toast?.(`➕ Added "${res.video.title}" to Month ${res.video.month} • Week ${res.video.week}!`);
      onAdded?.(res.video);
    });

    setTimeout(() => q('acdAddUrlInp')?.focus(), 40);
  }

  function openLiveSearchModal({ onSelectVideo, onAfterKeep, toast } = {}) {
    const core = getCore();
    if (!core) return;
    removeExistingModals();

    const esc = core.escapeHtml;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop acd-sync-modal-root';

    let query = '';
    const renderResults = () => {
      const hits = searchAll(query, 18);
      const listEl = backdrop.querySelector('#acdLsList');
      if (!listEl) return;
      listEl.innerHTML = hits.length ? hits.map((v) => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 11px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
            <img src="${esc(v.thumbUrl)}" alt="" style="width:76px;aspect-ratio:16/9;object-fit:cover;border-radius:7px;flex-shrink:0;" />
            <div style="min-width:0;">
              <div style="font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(v.title)}</div>
              <div style="font-size:11px;color:var(--text-muted);display:flex;gap:6px;flex-wrap:wrap;margin-top:2px;">
                <span>${esc(v.channel)}</span>
                <span class="acd-badge acd-b-info" style="font-size:9.5px;padding:1px 6px;">M${v.month} • W${v.week}</span>
                <span class="acd-badge acd-b-warn" style="font-size:9.5px;padding:1px 6px;">★ ${v.aiScore}/100</span>
                ${v.isLive ? '<span class="acd-badge acd-b-crit" style="font-size:9.5px;padding:1px 6px;">LIVE</span>' : ''}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:5px;flex-shrink:0;">
            <button type="button" class="acd-btn sm ${v.isKept ? 'kept' : ''}" data-ls-keep="${esc(v.id)}">${v.isKept ? '★ Kept' : '☆ Keep'}</button>
            <button type="button" class="acd-btn primary sm" data-ls-play="${esc(v.id)}">▶ Play</button>
          </div>
        </div>
      `).join('') : `<div style="text-align:center;padding:24px;color:var(--text-muted);font-size:12.5px;">No indexed videos match "${esc(query)}" — click "Search YouTube Live ↗" below to grab any new URL and paste into + Add URL.</div>`;

      listEl.querySelectorAll('[data-ls-play]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hit = getAllVideos().find((x) => x.id === btn.dataset.lsPlay);
          if (hit) { backdrop.remove(); onSelectVideo?.(hit); }
        });
      });

      listEl.querySelectorAll('[data-ls-keep]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const hit = getAllVideos().find((x) => x.id === btn.dataset.lsKeep);
          if (hit) {
            const kept = core.toggleKeep(hit);
            toast?.(kept ? `★ Kept "${hit.title}" permanently in OpsVault!` : 'Removed from Kept library.');
            onAfterKeep?.();
            renderResults();
          }
        });
      });
    };

    backdrop.innerHTML = `
      <div class="acd-modal-box" style="max-width:740px;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:15px 20px;background:var(--bg-elevated);border-bottom:1px solid var(--border-subtle);font-weight:800;font-size:15px;">
          <span>🔎 Live Video Search (Curated + Live RSS + YouTube Discovery)</span>
          <button type="button" class="icon-btn" id="acdLsCloseBtn">✕</button>
        </div>
        <div style="padding:16px 20px;display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="search" id="acdLsInp" class="acd-input" style="flex:1;min-width:220px;" placeholder="Search ITIL v4, Utility, SVS, HikariCP, Okta SAML, CVE, QBR, Week 5..." />
            <button type="button" class="acd-btn" id="acdLsSyncBtn">🔄 Sync Live RSS</button>
            <button type="button" class="acd-btn ai" id="acdLsYtExtBtn">Search YouTube Live ↗</button>
          </div>
          <div id="acdLsList" style="display:flex;flex-direction:column;gap:8px;max-height:430px;overflow-y:auto;"></div>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);

    backdrop.querySelector('#acdLsCloseBtn').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });

    const inp = backdrop.querySelector('#acdLsInp');
    inp.addEventListener('input', (e) => { query = e.target.value; renderResults(); });

    backdrop.querySelector('#acdLsSyncBtn').addEventListener('click', async (e) => {
      e.target.disabled = true;
      e.target.textContent = '⏳ Syncing...';
      const r = await syncLiveFeeds();
      e.target.disabled = false;
      e.target.textContent = '🔄 Sync Live RSS';
      toast?.(r.ok ? `🔄 Synced ${r.count} live videos from ${r.channelsSynced} channels!` : `⚠️ ${r.error}`);
      renderResults();
    });

    backdrop.querySelector('#acdLsYtExtBtn').addEventListener('click', () => {
      const qTerm = encodeURIComponent((query || 'ITIL 4 Foundation SRE') + ' tutorial');
      window.open(`https://www.youtube.com/results?search_query=${qTerm}`, '_blank', 'noopener');
    });

    renderResults();
    setTimeout(() => inp.focus(), 40);
  }

  /* ------------------------------------------------------------------------
     7. EXPOSE GLOBAL API: window.OpsAcadSync
     ------------------------------------------------------------------------ */
  window.OpsAcadSync = {
    LIVE_CHANNELS,
    classifyVideoDomain,
    scoreVideo,
    syncLiveFeeds,
    fetchVideoMetadata,
    addVideoFromUrl,
    getAllVideos,
    searchAll,
    openAddUrlModal,
    openLiveSearchModal,
    isSyncing: () => syncing
  };
})();