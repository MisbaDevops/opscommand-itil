/* ==========================================================================
   PART 42: OpsCommand 360 — In-Browser RAG Knowledge AI (Hub 7: 2/5)
   File: js/kb-rag-copilot.js
   Exposes: window.OpsRAG (Hybrid BM25 + TF-IDF Cosine Indexer & Copilot)
   Registers: OpsModules.register('kb-rag-copilot', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '42')?.id) ||
    'kb-rag-copilot';
  const VAULT_NS = 'kb_rag_copilot';

  const STOP_WORDS = new Set([
    'a','an','the','and','or','but','if','then','else','when','at','by','for','with','about',
    'against','between','into','through','during','before','after','above','below','to','from',
    'up','down','in','out','on','off','over','under','again','further','once','here','there',
    'all','any','both','each','few','more','most','other','some','such','no','nor','not','only',
    'own','same','so','than','too','very','can','will','just','should','now','is','are','was',
    'were','be','been','being','have','has','had','do','does','did','i','me','my','we','our',
    'you','your','it','its','they','them','this','that','these','those','how','what','why','who'
  ]);

  const QUICK_PROMPTS = [
    { label: '🔥 Mitigate Webhook 504 HikariCP', query: 'How do I mitigate svc-webhook-dispatcher HTTP 504 HikariCP pool exhaustion and check rollback?' },
    { label: '🔐 Okta SCIM SAML 401 Fix',       query: 'Customer newly provisioned Okta SCIM users hitting SAML 401 redirect loop — what are the steps?' },
    { label: '📄 CSV 502 OOM Exit 137',          query: 'Large CSV export over 150k rows returning 502 OOMKilled Exit 137 workaround and permanent fix' },
    { label: '☕ Java 8 PKIX TLS Handshake',      query: 'Legacy Java 8 client failing TLS handshake with PKIX path building failed' },
    { label: '🛡️ Active CISA KEV CVEs',           query: 'Which active CISA KEV CVEs impact svc-api-edge or svc-sso-gateway and what are the mitigations?' }
  ];

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let customDocs = [];
  let chatHistory = [];
  let queryLog = [];
  let indexState = {
    chunks: [],
    idf: new Map(),
    avgDocLen: 1,
    vocabSize: 0,
    buildMs: 0,
    builtAt: '',
    sourceCounts: {}
  };

  const ui = {
    tab: 'copilot', // 'copilot' | 'chunks' | 'ingest' | 'gaps'
    audience: 'internal', // 'internal' | 'public'
    sourceScope: 'all',   // 'all' | 'KB' | 'KEDB' | 'RCA' | 'PIR' | 'CVE' | 'CUSTOM'
    topK: 4,
    minScorePct: 22,
    useAiGateway: true,
    question: '',
    applyCaseId: localStorage.getItem('ops360_active_case_id') || '',
    // Chunk Explorer filters
    chunkSearch: '',
    chunkSource: 'all',
    xrayQuery: 'webhook 504 hikaricp rollback',
    // Custom Ingestion inputs
    newDocTitle: '',
    newDocService: 'svc-api-edge',
    newDocAudience: 'internal',
    newDocBody: '',
    busy: false
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (rag- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('rag-styles')) return;
    const style = document.createElement('style');
    style.id = 'rag-styles';
    style.textContent = `
      .rag-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .rag-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .rag-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .rag-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .rag-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .rag-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .rag-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .rag-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .rag-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .rag-stat-val { font-family: var(--font-display); font-size: 24px; font-weight: 800; margin: 5px 0 3px; }
      .rag-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .rag-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .rag-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .rag-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .rag-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .rag-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .rag-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .rag-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .rag-layout { display: grid; grid-template-columns: minmax(0, 1.45fr) 365px; gap: 18px; align-items: start; }
      .rag-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }

      /* Grounded Chat Feed */
      .rag-chat-feed {
        display: flex; flex-direction: column; gap: 14px;
        max-height: 540px; overflow-y: auto; padding-right: 4px;
      }
      .rag-msg {
        padding: 14px 16px; border-radius: 14px; border: 1px solid var(--border-subtle);
        display: flex; flex-direction: column; gap: 9px;
      }
      .rag-msg.user {
        background: rgba(14, 165, 233, 0.12); border-color: rgba(14, 165, 233, 0.35);
        align-self: flex-end; width: 92%;
      }
      .rag-msg.assistant {
        background: var(--bg-elevated); border-left: 4px solid var(--accent-primary);
      }
      .rag-msg.assistant.pub-safe { border-left-color: var(--status-ok); }
      .rag-msg-body {
        font-size: 13px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
      }

      /* Source Citation Cards */
      .rag-cite-list { display: flex; flex-direction: column; gap: 7px; }
      .rag-cite-card {
        padding: 9px 12px; border-radius: 10px; background: var(--bg-input);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 4px;
      }
      .rag-cite-snip { font-size: 11.5px; color: var(--text-secondary); line-height: 1.45; }

      .rag-chunk-card {
        padding: 12px 14px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--accent-primary);
        display: flex; flex-direction: column; gap: 6px;
      }
      .rag-chunk-card.aud-public { border-left-color: var(--status-ok); }

      .rag-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .rag-bar-fill { height: 100%; border-radius: 999px; transition: width 300ms var(--ease-spring); }

      .rag-input, .rag-select, .rag-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .rag-textarea { min-height: 140px; resize: vertical; line-height: 1.55; font-family: var(--font-mono); font-size: 12px; }
      .rag-input:focus, .rag-select:focus, .rag-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .rag-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .rag-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .rag-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .rag-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .rag-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .rag-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .rag-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .rag-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .rag-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .rag-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .rag-dropzone {
        padding: 18px; border-radius: 14px; border: 2px dashed var(--border-strong);
        background: var(--bg-elevated); text-align: center; cursor: pointer;
        transition: border-color 160ms ease, background 160ms ease;
      }
      .rag-dropzone:hover { border-color: var(--accent-primary); background: rgba(14, 165, 233, 0.08); }

      @media (max-width: 1080px) {
        .rag-layout { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .rag-wrap { gap: 14px; }
        .rag-header { padding: 16px; }
        .rag-header h2 { font-size: 17px; }
        .rag-toolbar { width: 100%; }
        .rag-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .rag-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .rag-stat { padding: 13px 14px; }
        .rag-stat-val { font-size: 19px; }
        .rag-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .rag-tabs::-webkit-scrollbar { display: none; }
        .rag-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .rag-split { grid-template-columns: 1fr; }
        .rag-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. TOKENIZER, CHUNKER & HYBRID BM25 + TF-IDF COSINE ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function tokenize(text) {
    const raw = String(text || '').toLowerCase();
    // Preserve technical tokens like svc-webhook-dispatcher, ke-0042, cve-2026-31842, http 504, v4.12.3
    const parts = raw.match(/[a-z0-9]+(?:[-._][a-z0-9]+)*/g) || [];
    const tokens = [];
    parts.forEach((p) => {
      if (p.length >= 2 && !STOP_WORDS.has(p)) tokens.push(p);
      // Also emit sub-parts of hyphenated identifiers (e.g. svc-webhook-dispatcher -> webhook, dispatcher)
      if (p.includes('-') || p.includes('_')) {
        p.split(/[-_]+/).forEach((sub) => {
          if (sub.length >= 2 && !STOP_WORDS.has(sub)) tokens.push(sub);
        });
      }
    });
    return tokens;
  }

  function splitIntoChunks(text, maxChars = 420) {
    const cleaned = String(text || '').trim();
    if (!cleaned) return [];
    const paras = cleaned.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    const out = [];
    let buf = '';
    paras.forEach((p) => {
      if ((buf + '\n\n' + p).length <= maxChars) {
        buf = buf ? `${buf}\n\n${p}` : p;
      } else {
        if (buf) out.push(buf);
        if (p.length <= maxChars) {
          buf = p;
        } else {
          // Split long block by lines
          const lines = p.split(/\n/);
          let lineBuf = '';
          lines.forEach((ln) => {
            if ((lineBuf + '\n' + ln).length <= maxChars) {
              lineBuf = lineBuf ? `${lineBuf}\n${ln}` : ln;
            } else {
              if (lineBuf) out.push(lineBuf);
              lineBuf = ln.slice(0, maxChars);
            }
          });
          buf = lineBuf;
        }
      }
    });
    if (buf) out.push(buf);
    return out;
  }

  function collectAllRawChunks() {
    const raw = [];
    const pushDocChunks = (meta, bodyText) => {
      const slices = splitIntoChunks(bodyText, 460);
      slices.forEach((slice, i) => {
        raw.push({
          chunkId: `${meta.docId}#${meta.track || 'main'}-${i + 1}`,
          docId: meta.docId,
          source: meta.source, // 'KB' | 'KEDB' | 'RCA' | 'PIR' | 'CVE' | 'CUSTOM'
          sourceLabel: meta.sourceLabel,
          title: meta.title,
          service: meta.service || 'general',
          audience: meta.audience || 'internal', // 'internal' | 'public'
          tags: meta.tags || [],
          moduleTarget: meta.moduleTarget || '',
          text: slice
        });
      });
    };

    // 1. Part 41 Dual-Track KB (Track A = internal, Track B = public)
    const kbDocs = window.OpsKB?.getRagCorpus?.() || [];
    kbDocs.forEach((a) => {
      pushDocChunks({
        docId: a.id, source: 'KB', sourceLabel: 'Part 41 KB (Track A SOP)',
        title: a.title, service: a.service, audience: 'internal',
        tags: a.tags, moduleTarget: 'kb-sop-studio', track: 'sop'
      }, `${a.title} (${a.service}) [${(a.tags || []).join(', ')}]\n${a.internalSop}`);

      pushDocChunks({
        docId: a.id, source: 'KB', sourceLabel: 'Part 41 KB (Track B Public)',
        title: a.title, service: a.service, audience: 'public',
        tags: a.tags, moduleTarget: 'kb-sop-studio', track: 'pub'
      }, `${a.title}\n${a.publicKb}`);
    });

    // 2. Part 25 KEDB Vault
    (window.OpsKEDB?.list?.() || []).forEach((k) => {
      pushDocChunks({
        docId: k.id, source: 'KEDB', sourceLabel: 'Part 25 KEDB (Internal)',
        title: k.title, service: k.service, audience: 'internal',
        tags: k.signatures || [], moduleTarget: 'itil-kedb-vault', track: 'int'
      }, `${k.id} ${k.title} (${k.service}) Signatures: ${(k.signatures || []).join(', ')}\nSymptoms: ${k.symptoms}\nRoot Cause: ${k.rootCause}\nInternal Workaround:\n${k.workaroundInternal}\nPermanent Fix: ${k.permanentFix}`);

      if (k.workaroundCustomer) {
        pushDocChunks({
          docId: k.id, source: 'KEDB', sourceLabel: 'Part 25 KEDB (Customer-Safe)',
          title: k.title, service: k.service, audience: 'public',
          tags: k.signatures || [], moduleTarget: 'itil-kedb-vault', track: 'cust'
        }, `${k.title}\nCustomer-Safe Guidance: ${k.workaroundCustomer}`);
      }
    });

    // 3. Part 24 Problem Management 5-Whys RCA
    (window.OpsProblems?.list?.() || []).forEach((p) => {
      pushDocChunks({
        docId: p.id, source: 'RCA', sourceLabel: 'Part 24 Problem RCA',
        title: p.title, service: p.service, audience: 'internal',
        tags: [p.service, p.status, p.priority], moduleTarget: 'itil-problem-rca', track: 'rca'
      }, `${p.id} ${p.title} (${p.service})\nImpact: ${p.impactSummary || ''}\n5-Whys Root Cause: ${(p.whys || []).filter(Boolean).join(' -> ')}\nPermanent Fix: ${p.permanentFix || ''}`);
    });

    // 4. Part 28 MIM Blameless PIRs
    (window.OpsMIM?.list?.() || []).forEach((m) => {
      pushDocChunks({
        docId: m.id, source: 'PIR', sourceLabel: 'Part 28 MIM PIR',
        title: m.title, service: m.service, audience: 'internal',
        tags: [m.severity, m.service, 'pir'], moduleTarget: 'itil-postmortem-studio', track: 'pir'
      }, `${m.id} ${m.title} (${m.service})\nSummary: ${m.pir?.summary || ''}\nRoot Cause: ${m.pir?.rootCause || ''}\nLessons: ${m.pir?.lessons || ''}`);
    });

    // 5. Part 29 Live CVE Advisories
    (window.OpsSecurity?.list?.() || []).forEach((v) => {
      pushDocChunks({
        docId: v.id, source: 'CVE', sourceLabel: 'Part 29 Security CVE',
        title: v.title, service: v.service, audience: 'internal',
        tags: [v.id, v.service, v.packageName, v.severity, v.isKev ? 'cisa-kev' : 'cve'], moduleTarget: 'itil-cve-security', track: 'cve'
      }, `${v.id} (${v.severity} CVSS ${v.cvss}${v.isKev ? ' CISA KEV' : ''}) on ${v.service} (${v.packageName} ${v.installedVersion} -> ${v.fixedVersion})\n${v.summary}\nMitigation: ${v.workaround}`);

      if (v.customerNote) {
        pushDocChunks({
          docId: v.id, source: 'CVE', sourceLabel: 'Part 29 Trust Statement',
          title: v.title, service: v.service, audience: 'public',
          tags: [v.id, v.severity, 'security'], moduleTarget: 'itil-cve-security', track: 'trust'
        }, `Security Trust Note (${v.id}): ${v.customerNote}`);
      }
    });

    // 6. Custom Uploaded / Pasted Documents
    customDocs.forEach((doc) => {
      pushDocChunks({
        docId: doc.id, source: 'CUSTOM', sourceLabel: 'Custom Uploaded Doc',
        title: doc.title, service: doc.service || 'custom', audience: doc.audience || 'internal',
        tags: doc.tags || ['custom'], moduleTarget: '', track: 'doc'
      }, `${doc.title}\n${doc.body}`);
    });

    return raw;
  }

  function rebuildIndex() {
    const t0 = performance.now();
    const rawChunks = collectAllRawChunks();
    const N = Math.max(1, rawChunks.length);
    const df = new Map();
    const sourceCounts = {};
    let totalLen = 0;

    const processed = rawChunks.map((c) => {
      sourceCounts[c.source] = (sourceCounts[c.source] || 0) + 1;
      const headerBoost = tokenize(`${c.docId} ${c.title} ${c.service} ${(c.tags || []).join(' ')}`);
      const bodyToks = tokenize(c.text);
      const tf = new Map();
      // Boost title/tag tokens slightly for stronger retrieval precision
      headerBoost.forEach((tok) => tf.set(tok, (tf.get(tok) || 0) + 1.8));
      bodyToks.forEach((tok) => tf.set(tok, (tf.get(tok) || 0) + 1));

      const docLen = bodyToks.length + headerBoost.length;
      totalLen += docLen;
      tf.forEach((_, term) => df.set(term, (df.get(term) || 0) + 1));
      return { ...c, tf, docLen };
    });

    const idf = new Map();
    df.forEach((count, term) => {
      idf.set(term, Math.log((N - count + 0.5) / (count + 0.5) + 1));
    });

    // Precompute TF-IDF L2 norms for fast cosine similarity
    processed.forEach((c) => {
      let sqSum = 0;
      c.tf.forEach((freq, term) => {
        const w = (1 + Math.log(freq)) * (idf.get(term) || 0.5);
        sqSum += w * w;
      });
      c.norm = Math.sqrt(sqSum) || 1;
    });

    const buildMs = Math.max(1, Math.round(performance.now() - t0));
    indexState = {
      chunks: processed,
      idf,
      avgDocLen: totalLen / N || 1,
      vocabSize: idf.size,
      buildMs,
      builtAt: new Date().toISOString(),
      sourceCounts
    };
    return indexState;
  }

  function searchIndex(query, opts = {}) {
    if (!indexState.chunks.length) rebuildIndex();
    const audience = opts.audience || ui.audience;
    const sourceScope = opts.sourceScope || ui.sourceScope;
    const topK = Number(opts.topK || ui.topK || 4);
    const minScorePct = Number(opts.minScorePct ?? ui.minScorePct ?? 18);

    const qTokens = tokenize(query);
    if (!qTokens.length) return [];

    // Query TF-IDF vector
    const qTf = new Map();
    qTokens.forEach((t) => qTf.set(t, (qTf.get(t) || 0) + 1));
    let qSq = 0;
    const qWeights = new Map();
    qTf.forEach((freq, term) => {
      const w = (1 + Math.log(freq)) * (indexState.idf.get(term) || 1.1);
      qWeights.set(term, w);
      qSq += w * w;
    });
    const qNorm = Math.sqrt(qSq) || 1;
    const uniqueQ = Array.from(qTf.keys());

    const k1 = 1.5;
    const b = 0.75;
    const avgLen = indexState.avgDocLen || 40;

    const scored = [];
    indexState.chunks.forEach((chunk) => {
      // Audience isolation guard: Track B ('public' or 'customer') cannot retrieve internal SOPs/CLI
      if ((audience === 'public' || audience === 'customer') && chunk.audience !== 'public') return;
      if (sourceScope !== 'all' && chunk.source !== sourceScope) return;

      let bm25 = 0;
      let dot = 0;
      const matchedTerms = [];

      uniqueQ.forEach((term) => {
        const f = chunk.tf.get(term) || 0;
        if (f > 0) {
          matchedTerms.push(term);
          const termIdf = indexState.idf.get(term) || 0.5;
          bm25 += termIdf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (chunk.docLen / avgLen))));
          const dW = (1 + Math.log(f)) * termIdf;
          dot += (qWeights.get(term) || 0) * dW;
        }
      });

      if (!matchedTerms.length) return;
      const cosine = dot / (qNorm * chunk.norm);
      const coverage = matchedTerms.length / uniqueQ.length;
      // Blend normalized BM25, TF-IDF Cosine, and Query Term Coverage into a 0–99 confidence score
      const bm25Norm = Math.min(1, bm25 / (uniqueQ.length * 2.2 + 1.5));
      const hybrid = bm25Norm * 0.48 + cosine * 0.32 + coverage * 0.20;
      const scorePct = Math.min(99, Math.round(hybrid * 115));

      if (scorePct >= minScorePct) {
        scored.push({
          chunk,
          scorePct,
          bm25: Number(bm25.toFixed(2)),
          cosine: Number(cosine.toFixed(3)),
          coveragePct: Math.round(coverage * 100),
          matchedTerms
        });
      }
    });

    return scored.sort((a, b) => b.scorePct - a.scorePct || b.bm25 - a.bm25).slice(0, topK);
  }

  function buildLocalGroundedAnswer(question, hits, audience) {
    if (!hits.length) {
      return `I found no high-confidence knowledge chunks matching "${question}" under ${audience === 'public' ? 'Customer-Safe Public' : 'Internal SRE'} mode.\n\n• Try switching to Internal SRE Mode, lowering the minimum match slider, or authoring a new Dual-Track KB article in Part 41.\n• This query has been logged in the Knowledge Gaps tab for follow-up.`;
    }
    const top = hits[0];
    const header = audience === 'public'
      ? `Here is the verified customer-safe guidance grounded in ${hits.length} published OpsCommand 360 source(s):`
      : `Grounded SRE & Support synthesis across ${hits.length} indexed OpsCommand 360 source(s) (Top confidence: ${top.scorePct}%):`;

    const sections = hits.map((h, i) => {
      const snippet = h.chunk.text.replace(/\s+/g, ' ').trim();
      return `[${i + 1}] ${h.chunk.docId} — ${h.chunk.title} (${h.chunk.sourceLabel}, ${h.scorePct}% match):\n${snippet.slice(0, 340)}${snippet.length > 340 ? '…' : ''}`;
    });

    return `${header}\n\n${sections.join('\n\n')}`;
  }

  function sanitizeIfPublic(text) {
    let out = String(text || '');
    if (window.OpsGuard?.scrub) out = window.OpsGuard.scrub(out).cleaned;
    const leaks = window.OpsKB?.scanPublicLeaks?.(out) || [];
    return { text: out, leaks };
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE & GLOBAL API: window.OpsRAG
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('rag_state_v1');
        if (saved) {
          if (Array.isArray(saved.customDocs)) customDocs = saved.customDocs;
          if (Array.isArray(saved.chatHistory)) chatHistory = saved.chatHistory;
          if (Array.isArray(saved.queryLog)) queryLog = saved.queryLog;
        }
      } catch {}
    }
    if (!chatHistory.length) {
      chatHistory = [{
        id: 'MSG-WELCOME',
        role: 'assistant',
        audience: 'internal',
        engine: 'HYBRID-RAG',
        latencyMs: 2,
        at: new Date().toISOString(),
        text: 'OpsCommand 360 In-Browser RAG Copilot is indexed and ready. Ask any troubleshooting, runbook, CVE, or customer-response question—every answer is grounded in live Hub 4 & Hub 7 records with inline citations.',
        citations: []
      }];
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('rag_state_v1', {
        customDocs: customDocs.slice(0, 30),
        chatHistory: chatHistory.slice(-24),
        queryLog: queryLog.slice(0, 60)
      }, { pinned: true });
    }
  }

  function ensureScript(src, globalName) {
    if (window[globalName]) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = () => resolve(Boolean(window[globalName]));
      s.onerror = () => resolve(false);
      document.body.appendChild(s);
    });
  }

  function downloadFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const OpsRAG = {
    async ready() {
      await Promise.all([
        hydrate(),
        ensureScript('js/kb-sop-studio.js', 'OpsKB'),
        ensureScript('js/itil-kedb-vault.js', 'OpsKEDB')
      ]);
      if (window.OpsKB?.ready) await window.OpsKB.ready();
      if (window.OpsKEDB?.ready) await window.OpsKEDB.ready();
      return rebuildIndex();
    },
    rebuildIndex,
    search: searchIndex,
    getStats: () => ({
      chunks: indexState.chunks.length,
      vocabSize: indexState.vocabSize,
      buildMs: indexState.buildMs,
      sourceCounts: indexState.sourceCounts
    }),
    async ask(question, opts = {}) {
      if (!indexState.chunks.length) rebuildIndex();
      const hits = searchIndex(question, opts);
      return { hits, answer: buildLocalGroundedAnswer(question, hits, opts.audience || 'internal') };
    }
  };
  window.OpsRAG = OpsRAG;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([
      hydrate(),
      ensureScript('js/kb-sop-studio.js', 'OpsKB'),
      ensureScript('js/itil-kedb-vault.js', 'OpsKEDB'),
      ensureScript('js/itil-ticket-queue.js', 'OpsTickets')
    ]);
    if (window.OpsKB?.ready) await window.OpsKB.ready();
    if (window.OpsKEDB?.ready) await window.OpsKEDB.ready();
    if (window.OpsTickets?.ready) await window.OpsTickets.ready();
    rebuildIndex();

    const allCases = window.OpsTickets?.list?.() || [];
    const pubChunkCount = indexState.chunks.filter((c) => c.audience === 'public').length;
    const gapQueries = queryLog.filter((q) => q.topScorePct < 35);
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="rag-wrap">
        <!-- HEADER -->
        <section class="rag-header">
          <div>
            <h2>
              🧠 In-Browser RAG Knowledge AI Copilot
              <span class="rag-badge rag-b-info">HUB 7 • 2/5 LIVE</span>
              <span class="rag-badge ${ui.audience === 'public' ? 'rag-b-ok' : 'rag-b-ai'}">
                ${ui.audience === 'public' ? '🌐 CUSTOMER-SAFE ISOLATION' : '🔒 INTERNAL SRE CORPUS'}
              </span>
            </h2>
            <p>Hybrid BM25 + TF-IDF Cosine retrieval engine indexing live Part 41 KBs, Part 25 KEDBs, RCAs, PIRs, CVEs, and custom uploaded docs directly in your browser.</p>
          </div>
          <div class="rag-toolbar">
            <button type="button" class="btn-secondary" id="ragReindexBtn">🔄 Re-Index (${indexState.buildMs}ms)</button>
            <button type="button" class="btn-secondary" id="ragExportMdBtn">⬇ Transcript .md</button>
            <button type="button" class="btn-primary" id="ragOpenKbBtn">📖 Open Part 41 Studio</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="rag-stats">
          <div class="rag-stat">
            <div class="rag-stat-lbl">Indexed Knowledge Chunks</div>
            <div class="rag-stat-val" style="color:var(--accent-primary);">${indexState.chunks.length}</div>
            <div class="rag-stat-sub">${pubChunkCount} Customer-Safe • ${indexState.chunks.length - pubChunkCount} Internal SRE</div>
          </div>
          <div class="rag-stat">
            <div class="rag-stat-lbl">Vector Vocabulary &amp; Speed</div>
            <div class="rag-stat-val" style="color:var(--status-ok);">${indexState.vocabSize.toLocaleString()} terms</div>
            <div class="rag-stat-sub">Built in <strong>${indexState.buildMs}ms</strong> • 100% offline-ready</div>
          </div>
          <div class="rag-stat">
            <div class="rag-stat-lbl">Connected Live Sources</div>
            <div class="rag-stat-val">${Object.keys(indexState.sourceCounts).length} Hubs</div>
            <div class="rag-stat-sub">KB, KEDB, RCA, PIR, CVE &amp; ${customDocs.length} Custom</div>
          </div>
          <div class="rag-stat">
            <div class="rag-stat-lbl">Knowledge Gaps (&lt;35% Hit)</div>
            <div class="rag-stat-val" style="color:${gapQueries.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${gapQueries.length}</div>
            <div class="rag-stat-sub">${queryLog.length} total RAG queries evaluated</div>
          </div>
        </section>

        <!-- SUB-TABS -->
        <div class="rag-tabs">
          <button type="button" class="rag-tab ${ui.tab === 'copilot' ? 'active' : ''}" data-rag-tab="copilot">🤖 Grounded RAG Copilot</button>
          <button type="button" class="rag-tab ${ui.tab === 'chunks' ? 'active' : ''}" data-rag-tab="chunks">🔬 Retrieval X-Ray &amp; Chunks (${indexState.chunks.length})</button>
          <button type="button" class="rag-tab ${ui.tab === 'ingest' ? 'active' : ''}" data-rag-tab="ingest">📥 Upload / Ingest Docs (${customDocs.length})</button>
          <button type="button" class="rag-tab ${ui.tab === 'gaps' ? 'active' : ''}" data-rag-tab="gaps">📊 Eval Log &amp; Gaps (${gapQueries.length})</button>
        </div>

        ${ui.tab === 'copilot' ? renderCopilotTab(allCases, isReadOnly) : ''}
        ${ui.tab === 'chunks' ? renderChunksTab() : ''}
        ${ui.tab === 'ingest' ? renderIngestTab(isReadOnly) : ''}
        ${ui.tab === 'gaps' ? renderGapsTab(gapQueries) : ''}
      </div>
    `;

    wireEvents(ctx, allCases, user, isReadOnly);
  }

  function renderCopilotTab(allCases, isReadOnly) {
    const lastAsst = chatHistory.slice().reverse().find((m) => m.role === 'assistant');
    return `
      <div class="rag-layout">
        <!-- LEFT: CONVERSATION & QUERY INPUT -->
        <section class="rag-card">
          <div class="rag-card-head">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <span>💬 Grounded Knowledge Assistant</span>
              <div style="display:inline-flex;gap:4px;">
                <button type="button" class="rag-mini-btn" style="padding:4px 9px;font-size:11.5px;${ui.audience === 'internal' ? 'border-color:var(--accent-primary);background:rgba(124,92,255,0.20);font-weight:800;' : ''}" data-set-aud="internal">🔒 Internal SRE</button>
                <button type="button" class="rag-mini-btn" style="padding:4px 9px;font-size:11.5px;${ui.audience === 'public' ? 'border-color:var(--status-ok);background:rgba(16,185,129,0.20);font-weight:800;' : ''}" data-set-aud="public">🌐 Customer-Safe</button>
              </div>
            </div>
            <button type="button" class="rag-mini-btn" id="ragClearChatBtn">↺ Clear Chat</button>
          </div>
          <div class="rag-card-body">
            <!-- Quick Prompts -->
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${QUICK_PROMPTS.map((qp, idx) => `
                <button type="button" class="rag-mini-btn" style="padding:4px 9px;font-size:11.5px;" data-quick-q="${idx}">${escapeHtml(qp.label)}</button>
              `).join('')}
            </div>

            <!-- Chat Stream -->
            <div class="rag-chat-feed" id="ragChatFeed">
              ${chatHistory.map((m) => `
                <div class="rag-msg ${m.role} ${m.audience === 'public' ? 'pub-safe' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--text-muted);font-family:var(--font-mono);">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                      <strong>${m.role === 'user' ? '👤 YOU' : '🧠 OPSCOMMAND RAG'}</strong>
                      ${m.engine ? `<span class="rag-badge rag-b-ai" style="font-size:9.5px;padding:1px 6px;">${escapeHtml(m.engine)} • ${m.latencyMs}ms</span>` : ''}
                      ${m.role === 'assistant' ? `<span class="rag-badge ${m.audience === 'public' ? 'rag-b-ok' : 'rag-b-muted'}" style="font-size:9.5px;padding:1px 6px;">${m.audience === 'public' ? 'CUSTOMER-SAFE' : 'INTERNAL SRE'}</span>` : ''}
                      ${m.leakWarning ? `<span class="rag-badge rag-b-crit" style="font-size:9.5px;padding:1px 6px;">⚠️ LEAK GUARD</span>` : ''}
                    </div>
                    <span>${new Date(m.at).toLocaleTimeString()}</span>
                  </div>
                  <div class="rag-msg-body">${escapeHtml(m.text)}</div>
                  ${m.citations && m.citations.length ? `
                    <div class="rag-cite-list">
                      <strong style="font-size:11px;color:var(--text-muted);text-transform:uppercase;">📚 Grounded Sources (${m.citations.length})</strong>
                      ${m.citations.map((c, ci) => `
                        <div class="rag-cite-card">
                          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                            <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                              <span class="rag-badge rag-b-info" style="font-size:10px;padding:1px 6px;">[${ci + 1}] ${escapeHtml(c.docId)}</span>
                              <strong style="font-size:12px;">${escapeHtml(c.title)}</strong>
                              <span class="rag-badge rag-b-muted" style="font-size:9.5px;padding:1px 6px;">${escapeHtml(c.sourceLabel)}</span>
                            </div>
                            <div style="display:flex;gap:5px;align-items:center;">
                              <span class="rag-badge ${c.scorePct >= 60 ? 'rag-b-ok' : 'rag-b-warn'}" style="font-size:10px;padding:1px 6px;">${c.scorePct}%</span>
                              ${c.moduleTarget ? `<button type="button" class="rag-mini-btn" style="padding:2px 7px;font-size:10.5px;" data-jump-mod="${escapeHtml(c.moduleTarget)}">Open ↗</button>` : ''}
                            </div>
                          </div>
                          <div class="rag-cite-snip">${escapeHtml(c.snippet)}</div>
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}
                  ${m.role === 'assistant' && m.id !== 'MSG-WELCOME' ? `
                    <div style="display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="rag-mini-btn" style="padding:4px 9px;font-size:11px;" data-copy-msg="${escapeHtml(m.id)}">📋 Copy Answer</button>
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>

            <!-- Query Input Bar -->
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding-top:8px;border-top:1px solid var(--border-subtle);">
              <input type="text" id="ragQueryInp" class="rag-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.question)}" placeholder="Ask across KBs, KEDBs, RCAs, PIRs, CVEs, or uploaded runbooks..." ${ui.busy ? 'disabled' : ''} />
              <button type="button" class="btn-primary" id="ragAskBtn" ${ui.busy ? 'disabled' : ''}>
                ${ui.busy ? '⏳ Retrieving...' : '⚡ Ask RAG AI'}
              </button>
            </div>
          </div>
        </section>

        <!-- RIGHT: RETRIEVAL CONTROLS & SALESFORCE CASE BRIDGE -->
        <aside style="display:flex;flex-direction:column;gap:15px;min-width:0;">
          <section class="rag-card">
            <div class="rag-card-head">
              <span>🎛️ Retrieval Controls</span>
              <span class="rag-badge rag-b-info">BM25 + Cosine</span>
            </div>
            <div class="rag-card-body" style="gap:12px;">
              <div>
                <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Knowledge Source Scope</label>
                <select id="ragScopeSel" class="rag-select">
                  <option value="all" ${ui.sourceScope === 'all' ? 'selected' : ''}>All Live Hubs (${indexState.chunks.length} chunks)</option>
                  <option value="KB" ${ui.sourceScope === 'KB' ? 'selected' : ''}>Part 41 Dual-Track KB (${indexState.sourceCounts.KB || 0})</option>
                  <option value="KEDB" ${ui.sourceScope === 'KEDB' ? 'selected' : ''}>Part 25 KEDB Vault (${indexState.sourceCounts.KEDB || 0})</option>
                  <option value="RCA" ${ui.sourceScope === 'RCA' ? 'selected' : ''}>Part 24 Problem RCAs (${indexState.sourceCounts.RCA || 0})</option>
                  <option value="PIR" ${ui.sourceScope === 'PIR' ? 'selected' : ''}>Part 28 MIM PIRs (${indexState.sourceCounts.PIR || 0})</option>
                  <option value="CVE" ${ui.sourceScope === 'CVE' ? 'selected' : ''}>Part 29 Security CVEs (${indexState.sourceCounts.CVE || 0})</option>
                  <option value="CUSTOM" ${ui.sourceScope === 'CUSTOM' ? 'selected' : ''}>Custom Uploaded Docs (${indexState.sourceCounts.CUSTOM || 0})</option>
                </select>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
                  <span>Top-K Retrieved Chunks</span><strong style="font-family:var(--font-mono);">${ui.topK}</strong>
                </div>
                <input type="range" id="ragTopKRange" min="2" max="8" step="1" value="${ui.topK}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px;">
                  <span>Minimum Relevance Threshold</span><strong style="font-family:var(--font-mono);">${ui.minScorePct}%</strong>
                </div>
                <input type="range" id="ragMinScoreRange" min="10" max="65" step="5" value="${ui.minScorePct}" style="width:100%;accent-color:var(--accent-primary);" />
              </div>

              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="ragUseAiChk" ${ui.useAiGateway ? 'checked' : ''} />
                <span>🤖 Synthesize with Part 03 OpsAI (uncheck for instant local retrieval)</span>
              </label>
            </div>
          </section>

          <section class="rag-card">
            <div class="rag-card-head">
              <span>🎫 Post Latest Answer to Case</span>
              <span class="rag-badge rag-b-ok">Part 07 Sync</span>
            </div>
            <div class="rag-card-body" style="gap:10px;">
              <select id="ragCaseSel" class="rag-select" ${isReadOnly ? 'disabled' : ''}>
                ${allCases.length ? allCases.map((c) => `<option value="${escapeHtml(c.id)}" ${ui.applyCaseId === c.id ? 'selected' : ''}>#${escapeHtml(c.caseNumber)} [${escapeHtml(c.priority)}] ${escapeHtml(c.accountName)}</option>`).join('') : '<option value="">No Part 07 Cases Loaded</option>'}
              </select>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                <button type="button" class="btn-secondary" style="flex:1;justify-content:center;font-size:12px;" id="ragPostChatterBtn" ${isReadOnly || !allCases.length || !lastAsst ? 'disabled' : ''}>🔒 Internal Chatter</button>
                <button type="button" class="btn-primary" style="flex:1;justify-content:center;font-size:12px;" id="ragPostPublicBtn" ${isReadOnly || !allCases.length || !lastAsst ? 'disabled' : ''}>📧 Customer Reply</button>
              </div>
              <div style="font-size:11px;color:var(--text-muted);line-height:1.45;">
                Customer Reply automatically enforces the Part 41 Public Leakage Guard so internal CLI commands or Jira IDs cannot leak.
              </div>
            </div>
          </section>
        </aside>
      </div>
    `;
  }

  function renderChunksTab() {
    const xrayHits = ui.xrayQuery.trim()
      ? searchIndex(ui.xrayQuery, { audience: ui.audience, sourceScope: ui.chunkSource, topK: 8, minScorePct: 5 })
      : [];
    const q = ui.chunkSearch.trim().toLowerCase();
    const filteredChunks = indexState.chunks.filter((c) => {
      if (ui.chunkSource !== 'all' && c.source !== ui.chunkSource) return false;
      if (!q) return true;
      return `${c.chunkId} ${c.title} ${c.service} ${c.text}`.toLowerCase().includes(q);
    });

    return `
      <!-- LIVE RETRIEVAL X-RAY -->
      <section class="rag-card">
        <div class="rag-card-head">
          <span>🔬 Live BM25 + TF-IDF Cosine Retrieval X-Ray</span>
          <span class="rag-badge rag-b-ai">Inspect Exact Vector Scores</span>
        </div>
        <div class="rag-card-body">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="ragXrayInp" class="rag-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.xrayQuery)}" placeholder="Test any retrieval query to inspect BM25, Cosine & token overlap..." />
            <select id="ragChunkSrcSel" class="rag-select" style="width:auto;">
              <option value="all">All Sources (${indexState.chunks.length})</option>
              ${['KB', 'KEDB', 'RCA', 'PIR', 'CVE', 'CUSTOM'].map((s) => `<option value="${s}" ${ui.chunkSource === s ? 'selected' : ''}>${s} (${indexState.sourceCounts[s] || 0})</option>`).join('')}
            </select>
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${xrayHits.map((h, idx) => `
              <div class="rag-chunk-card aud-${escapeHtml(h.chunk.audience)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <strong>#${idx + 1} ${escapeHtml(h.chunk.chunkId)}</strong>
                    <span class="rag-badge rag-b-info">${escapeHtml(h.chunk.sourceLabel)}</span>
                    <span class="rag-badge ${h.chunk.audience === 'public' ? 'rag-b-ok' : 'rag-b-muted'}">${escapeHtml(h.chunk.audience.toUpperCase())}</span>
                  </div>
                  <div style="display:flex;gap:6px;font-family:var(--font-mono);font-size:11px;flex-wrap:wrap;">
                    <span class="rag-badge ${h.scorePct >= 60 ? 'rag-b-ok' : 'rag-b-warn'}">Hybrid ${h.scorePct}%</span>
                    <span class="rag-badge rag-b-muted">BM25 ${h.bm25}</span>
                    <span class="rag-badge rag-b-muted">Cos ${h.cosine}</span>
                    <span class="rag-badge rag-b-muted">Cov ${h.coveragePct}%</span>
                  </div>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(h.chunk.text.slice(0, 260))}${h.chunk.text.length > 260 ? '…' : ''}</div>
                <div style="font-family:var(--font-mono);font-size:11px;color:var(--accent-primary);">Matched Tokens: ${escapeHtml(h.matchedTerms.join(', '))}</div>
              </div>
            `).join('') || `<div style="text-align:center;padding:20px;color:var(--text-muted);">No chunks matched your X-Ray query.</div>`}
          </div>
        </div>
      </section>

      <!-- FULL CHUNK BROWSER -->
      <section class="rag-card">
        <div class="rag-card-head">
          <span>🗂️ Indexed Chunk Corpus (${filteredChunks.length})</span>
          <input type="search" id="ragChunkSearchInp" class="rag-input" style="width:auto;min-width:210px;padding:6px 10px;font-size:12px;" value="${escapeHtml(ui.chunkSearch)}" placeholder="Filter indexed chunks..." />
        </div>
        <div class="rag-card-body" style="max-height:420px;overflow-y:auto;">
          ${filteredChunks.slice(0, 25).map((c) => `
            <div class="rag-chunk-card aud-${escapeHtml(c.audience)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;">
                <strong><code>${escapeHtml(c.chunkId)}</code> — ${escapeHtml(c.title)}</strong>
                <span class="rag-badge rag-b-muted">${escapeHtml(c.sourceLabel)} • ${c.docLen} toks</span>
              </div>
              <div style="font-size:11.5px;color:var(--text-secondary);line-height:1.45;">${escapeHtml(c.text.slice(0, 210))}${c.text.length > 210 ? '…' : ''}</div>
            </div>
          `).join('')}
        </div>
      </section>
    `;
  }

  function renderIngestTab(isReadOnly) {
    return `
      <div class="rag-split">
        <!-- LEFT: UPLOAD OR PASTE CUSTOM RUNBOOKS -->
        <section class="rag-card">
          <div class="rag-card-head">
            <span>📥 Ingest Custom Runbooks, Release Notes &amp; Docs</span>
            <span class="rag-badge rag-b-ok">Persisted in OpsVault</span>
          </div>
          <div class="rag-card-body">
            <div class="rag-dropzone" id="ragDropZone">
              <strong style="display:block;font-size:13.5px;margin-bottom:4px;">📄 Click to Upload Local File (.md, .txt, .json, .log, .yaml)</strong>
              <span style="font-size:12px;color:var(--text-muted);">Files are chunked and indexed 100% locally in your browser — zero cloud upload.</span>
              <input type="file" id="ragFileInp" accept=".md,.txt,.json,.log,.yaml,.yml,.csv" hidden />
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              <input type="text" id="ragDocTitleInp" class="rag-input" value="${escapeHtml(ui.newDocTitle)}" placeholder="Document Title (e.g. PgBouncer v1.23 Runbook) *" ${isReadOnly ? 'readonly' : ''} />
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input type="text" id="ragDocSvcInp" class="rag-input" style="flex:1;font-family:var(--font-mono);" value="${escapeHtml(ui.newDocService)}" placeholder="Service CI (e.g. svc-postgres-primary)" ${isReadOnly ? 'readonly' : ''} />
                <select id="ragDocAudSel" class="rag-select" style="width:auto;" ${isReadOnly ? 'disabled' : ''}>
                  <option value="internal" ${ui.newDocAudience === 'internal' ? 'selected' : ''}>🔒 Internal SRE Only</option>
                  <option value="public" ${ui.newDocAudience === 'public' ? 'selected' : ''}>🌐 Customer-Safe Public</option>
                </select>
              </div>
              <textarea id="ragDocBodyArea" class="rag-textarea" placeholder="Paste runbook steps, release notes, FAQ markdown, or troubleshooting guides to index immediately..." ${isReadOnly ? 'readonly' : ''}>${escapeHtml(ui.newDocBody)}</textarea>
              <div style="display:flex;justify-content:flex-end;">
                <button type="button" class="btn-primary" id="ragIngestBtn" ${isReadOnly ? 'disabled' : ''}>⚡ Chunk &amp; Index Document</button>
              </div>
            </div>
          </div>
        </section>

        <!-- RIGHT: CUSTOM INDEXED DOCUMENTS -->
        <section class="rag-card">
          <div class="rag-card-head">
            <span>📚 Custom Ingested Documents (${customDocs.length})</span>
            <span class="rag-badge rag-b-info">Live in Vector Index</span>
          </div>
          <div class="rag-card-body">
            ${customDocs.length ? customDocs.map((d) => `
              <div class="rag-chunk-card aud-${escapeHtml(d.audience)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div>
                    <strong style="font-size:13.5px;">${escapeHtml(d.title)}</strong>
                    <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);">
                      ${escapeHtml(d.id)} • <code>${escapeHtml(d.service)}</code> • ${splitIntoChunks(d.body, 460).length} chunk(s)
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;">
                    <span class="rag-badge ${d.audience === 'public' ? 'rag-b-ok' : 'rag-b-muted'}">${escapeHtml(d.audience.toUpperCase())}</span>
                    ${!isReadOnly ? `<button type="button" class="rag-mini-btn" style="padding:4px 8px;font-size:11px;" data-del-doc="${escapeHtml(d.id)}">🗑️</button>` : ''}
                  </div>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(d.body.slice(0, 155))}…</div>
              </div>
            `).join('') : `
              <div style="text-align:center;padding:28px;color:var(--text-muted);font-size:13px;">
                No custom documents uploaded yet. Upload a Markdown runbook or paste release notes on the left to add them to your local RAG index.
              </div>
            `}
          </div>
        </section>
      </div>
    `;
  }

  function renderGapsTab(gapQueries) {
    const sourceEntries = Object.entries(indexState.sourceCounts).sort((a, b) => b[1] - a[1]);
    const maxSrc = Math.max(1, ...sourceEntries.map((x) => x[1]));

    return `
      <div class="rag-split">
        <section class="rag-card">
          <div class="rag-card-head">
            <span>⚠️ Low-Confidence Queries &amp; Knowledge Gaps (${gapQueries.length})</span>
            <button type="button" class="rag-mini-btn" id="ragExportEvalCsvBtn">⬇ Eval Log .csv</button>
          </div>
          <div class="rag-card-body">
            ${gapQueries.length ? gapQueries.map((g) => `
              <div style="padding:11px 13px;border-radius:11px;background:rgba(245,158,11,0.10);border:1px solid rgba(245,158,11,0.36);display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <strong style="font-size:13px;">"${escapeHtml(g.query)}"</strong>
                  <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);">Peak match: ${g.topScorePct}% • Mode: ${escapeHtml(g.audience)} • ${new Date(g.at).toLocaleTimeString()}</div>
                </div>
                <button type="button" class="rag-mini-btn" id="ragCloseGapBtn" data-gap-open="kb-sop-studio">📝 Draft KB in Part 41</button>
              </div>
            `).join('') : `
              <div style="text-align:center;padding:26px;color:var(--status-ok);font-weight:700;">
                ✓ Zero Knowledge Gaps recorded — all RAG queries hit verified sources above 35% confidence.
              </div>
            `}

            ${queryLog.length ? `
              <div style="padding-top:10px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:6px;">
                <strong style="font-size:12px;color:var(--text-muted);text-transform:uppercase;">Recent RAG Queries (${queryLog.length})</strong>
                ${queryLog.slice(0, 8).map((q) => `
                  <div style="display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:7px 10px;border-radius:9px;background:var(--bg-elevated);">
                    <span>${escapeHtml(q.query.slice(0, 62))}</span>
                    <span class="rag-badge ${q.topScorePct >= 50 ? 'rag-b-ok' : q.topScorePct >= 35 ? 'rag-b-info' : 'rag-b-warn'}" style="font-size:10px;">${q.topScorePct}% (${q.hits} hits)</span>
                  </div>
                `).join('')}
              </div>
            ` : ''}
          </div>
        </section>

        <section class="rag-card">
          <div class="rag-card-head">
            <span>📊 Indexed Chunks by Connected Hub</span>
            <span class="rag-badge rag-b-info">${indexState.chunks.length} Total</span>
          </div>
          <div class="rag-card-body">
            ${sourceEntries.map(([src, cnt]) => {
              const pct = Math.max(8, Math.round((cnt / maxSrc) * 100));
              return `
                <div style="display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-radius:11px;background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;">
                    <strong>${escapeHtml(src)}</strong>
                    <span style="font-family:var(--font-mono);font-weight:700;">${cnt} chunk(s)</span>
                  </div>
                  <div class="rag-bar-track"><div class="rag-bar-fill" style="width:${pct}%;background:var(--accent-gradient);"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, allCases, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-rag-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.ragTab; renderUI(ctx); });
    });

    // Header Actions
    q('ragReindexBtn')?.addEventListener('click', () => {
      const st = rebuildIndex();
      ctx.toast(`🔄 Re-indexed ${st.chunks.length} chunks (${st.vocabSize} terms) in ${st.buildMs}ms!`);
      renderUI(ctx);
    });

    q('ragOpenKbBtn')?.addEventListener('click', () => window.OpsModules?.open('kb-sop-studio'));

    q('ragExportMdBtn')?.addEventListener('click', () => {
      const md = [
        `# OpsCommand 360 — In-Browser RAG Transcript (${new Date().toLocaleDateString()})`,
        ``,
        ...chatHistory.map((m) => [
          `### ${m.role === 'user' ? 'Question' : `RAG Answer (${m.audience.toUpperCase()} • ${m.engine || 'LOCAL'})`}`,
          m.text,
          m.citations?.length ? `**Citations:** ${m.citations.map((c, i) => `[${i + 1}] ${c.docId} (${c.scorePct}%)`).join(', ')}` : ''
        ].filter(Boolean).join('\n\n'))
      ].join('\n\n---\n\n');
      downloadFile(md, `ops360-rag-transcript-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast('Exported grounded RAG Q&A transcript (.md).');
    });

    // Copilot Query Execution
    const runAsk = async (rawQuestion) => {
      const question = String(rawQuestion || '').trim();
      if (!question || ui.busy) return;
      ui.question = '';
      ui.busy = true;

      chatHistory.push({
        id: 'MSG-' + Date.now().toString(36),
        role: 'user',
        audience: ui.audience,
        at: new Date().toISOString(),
        text: question
      });
      renderUI(ctx);

      const t0 = performance.now();
      const hits = searchIndex(question, {
        audience: ui.audience,
        sourceScope: ui.sourceScope,
        topK: ui.topK,
        minScorePct: ui.minScorePct
      });

      const topScorePct = hits[0]?.scorePct || 0;
      queryLog.unshift({
        id: 'QL-' + Date.now().toString(36),
        at: new Date().toISOString(),
        query: question,
        audience: ui.audience,
        hits: hits.length,
        topScorePct
      });

      let answerText = buildLocalGroundedAnswer(question, hits, ui.audience);
      let engine = 'LOCAL-BM25+TFIDF';
      let latencyMs = Math.max(1, Math.round(performance.now() - t0));

      if (ui.useAiGateway && window.OpsAI && hits.length) {
        try {
          const contextBlock = hits.map((h, i) => `[${i + 1}] (${h.chunk.docId} | ${h.chunk.sourceLabel} | ${h.chunk.title}):\n${h.chunk.text}`).join('\n\n');
          const modeRule = ui.audience === 'public'
            ? 'STRICT CUSTOMER-SAFE MODE: Write a clear, empathetic customer-facing reply. NEVER mention internal CLI commands, cluster names, Jira IDs, or feature flags.'
            : 'INTERNAL SRE MODE: Give concise, actionable L2/L3 diagnostic and mitigation steps including exact CLI commands or runbook IDs from context.';
          const res = await window.OpsAI.ask({
            task: ui.audience === 'public' ? 'tone_rewrite' : 'log_analysis',
            prompt: `Answer the user's question using ONLY the retrieved OpsCommand 360 knowledge chunks below. Cite sources inline as [1], [2], etc.\n\n${modeRule}\n\nQUESTION: ${question}\n\nRETRIEVED CONTEXT:\n${contextBlock}`
          });
          if (res?.text) {
            answerText = res.text;
            engine = `RAG + ${String(res.engine || 'AI').toUpperCase()}`;
            latencyMs = Number(res.latencyMs || latencyMs);
          }
        } catch {}
      }

      let leakWarning = false;
      if (ui.audience === 'public') {
        const checked = sanitizeIfPublic(answerText);
        answerText = checked.text;
        leakWarning = checked.leaks.length > 0;
      }

      chatHistory.push({
        id: 'MSG-' + (Date.now() + 1).toString(36),
        role: 'assistant',
        audience: ui.audience,
        engine,
        latencyMs,
        leakWarning,
        at: new Date().toISOString(),
        text: answerText,
        citations: hits.map((h) => ({
          docId: h.chunk.docId,
          title: h.chunk.title,
          sourceLabel: h.chunk.sourceLabel,
          moduleTarget: h.chunk.moduleTarget,
          scorePct: h.scorePct,
          snippet: h.chunk.text.replace(/\s+/g, ' ').slice(0, 170) + (h.chunk.text.length > 170 ? '…' : '')
        }))
      });

      ui.busy = false;
      await persist();
      renderUI(ctx);
      setTimeout(() => {
        const feed = activeContainer?.querySelector('#ragChatFeed');
        if (feed) feed.scrollTop = feed.scrollHeight;
      }, 40);
    };

    q('ragQueryInp')?.addEventListener('input', (e) => { ui.question = e.target.value; });
    q('ragQueryInp')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); runAsk(e.target.value); }
    });
    q('ragAskBtn')?.addEventListener('click', () => runAsk(q('ragQueryInp')?.value || ui.question));

    activeContainer.querySelectorAll('[data-quick-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qp = QUICK_PROMPTS[Number(btn.dataset.quickQ)];
        if (qp) runAsk(qp.query);
      });
    });

    activeContainer.querySelectorAll('[data-set-aud]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.audience = btn.dataset.setAud;
        ctx.toast(ui.audience === 'public' ? '🌐 Switched to Customer-Safe Public Isolation Mode.' : '🔒 Switched to Internal SRE Full Corpus Mode.');
        renderUI(ctx);
      });
    });

    q('ragClearChatBtn')?.addEventListener('click', async () => {
      chatHistory = [];
      await persist();
      hydrated = false;
      await hydrate();
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-copy-msg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = chatHistory.find((x) => x.id === btn.dataset.copyMsg);
        if (m) { navigator.clipboard?.writeText(m.text); ctx.toast('📋 Copied grounded RAG answer.'); }
      });
    });

    activeContainer.querySelectorAll('[data-jump-mod]').forEach((btn) => {
      btn.addEventListener('click', () => window.OpsModules?.open(btn.dataset.jumpMod));
    });

    // Retrieval Controls
    q('ragScopeSel')?.addEventListener('change', (e) => { ui.sourceScope = e.target.value; renderUI(ctx); });
    q('ragTopKRange')?.addEventListener('input', (e) => { ui.topK = Number(e.target.value); renderUI(ctx); });
    q('ragMinScoreRange')?.addEventListener('input', (e) => { ui.minScorePct = Number(e.target.value); renderUI(ctx); });
    q('ragUseAiChk')?.addEventListener('change', (e) => { ui.useAiGateway = e.target.checked; });
    q('ragCaseSel')?.addEventListener('change', (e) => { ui.applyCaseId = e.target.value; });

    // Post Latest Answer -> Part 07 Case Feed
    const postToCase = async (mode) => {
      if (isReadOnly || !window.OpsTickets) return;
      const lastAsst = chatHistory.slice().reverse().find((m) => m.role === 'assistant' && m.id !== 'MSG-WELCOME');
      if (!lastAsst) { ctx.toast('Ask a RAG question first before posting to a case.'); return; }
      const cid = q('ragCaseSel')?.value || allCases[0]?.id;
      const target = window.OpsTickets.getById?.(cid);
      if (!target) { ctx.toast('Select a valid Salesforce Case.'); return; }

      if (mode === 'public') {
        const leaks = window.OpsKB?.scanPublicLeaks?.(lastAsst.text) || [];
        if (leaks.length || lastAsst.audience !== 'public') {
          ctx.toast('🚨 Blocked: Switch to 🌐 Customer-Safe mode and re-run query before posting publicly to a customer!', 4200);
          return;
        }
      }

      const citeSuffix = lastAsst.citations?.length
        ? `\n\n[Grounded Sources: ${lastAsst.citations.map((c) => c.docId).join(', ')}]`
        : '';
      await window.OpsTickets.addFeedEntry(cid, {
        type: mode,
        body: `${lastAsst.text}${citeSuffix}`
      });
      window.OpsGuard?.log('rag:posted_to_case', `${user.name} posted RAG response (${mode}) to Case #${target.caseNumber}.`, 'info');
      ctx.toast(`🚀 Posted grounded RAG answer (${mode}) to Case #${target.caseNumber}!`);
    };

    q('ragPostChatterBtn')?.addEventListener('click', () => postToCase('chatter'));
    q('ragPostPublicBtn')?.addEventListener('click', () => postToCase('public'));

    // Chunk Explorer & X-Ray Controls
    q('ragXrayInp')?.addEventListener('input', (e) => {
      ui.xrayQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#ragXrayInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('ragChunkSrcSel')?.addEventListener('change', (e) => { ui.chunkSource = e.target.value; renderUI(ctx); });
    q('ragChunkSearchInp')?.addEventListener('input', (e) => {
      ui.chunkSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#ragChunkSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    // Custom Document Upload & Ingestion
    q('ragDropZone')?.addEventListener('click', () => q('ragFileInp')?.click());
    q('ragFileInp')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      ui.newDocTitle = file.name.replace(/\.[^.]+$/, '');
      ui.newDocBody = (await file.text()).slice(0, 60000);
      ctx.toast(`Loaded "${file.name}" — review settings and click Chunk & Index Document.`);
      renderUI(ctx);
    });

    q('ragDocTitleInp')?.addEventListener('input', (e) => { ui.newDocTitle = e.target.value; });
    q('ragDocSvcInp')?.addEventListener('input', (e) => { ui.newDocService = e.target.value; });
    q('ragDocAudSel')?.addEventListener('change', (e) => { ui.newDocAudience = e.target.value; });
    q('ragDocBodyArea')?.addEventListener('input', (e) => { ui.newDocBody = e.target.value; });

    q('ragIngestBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Ingest Knowledge Document'))) return;
      const title = (q('ragDocTitleInp')?.value || '').trim();
      const body = (q('ragDocBodyArea')?.value || '').trim();
      if (!title || !body) { ctx.toast('Document Title and Body text are required.'); return; }
      const doc = {
        id: 'DOC-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.random().toString(36).slice(2, 4).toUpperCase(),
        title,
        service: (q('ragDocSvcInp')?.value || 'custom').trim(),
        audience: q('ragDocAudSel')?.value || 'internal',
        tags: ['custom', (q('ragDocSvcInp')?.value || 'runbook').trim()],
        body,
        addedBy: user.name,
        addedAt: new Date().toISOString()
      };
      customDocs.unshift(doc);
      ui.newDocTitle = '';
      ui.newDocBody = '';
      await persist();
      const st = rebuildIndex();
      window.OpsGuard?.log('rag:doc_ingested', `${user.name} ingested custom RAG document "${doc.title}" (${doc.id}).`, 'info');
      ctx.toast(`⚡ Indexed "${doc.title}" — corpus now has ${st.chunks.length} chunks!`);
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-del-doc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly) return;
        customDocs = customDocs.filter((d) => d.id !== btn.dataset.delDoc);
        await persist();
        rebuildIndex();
        ctx.toast('Removed custom document from local RAG index.');
        renderUI(ctx);
      });
    });

    // Gaps Tab
    activeContainer.querySelectorAll('[data-gap-open]').forEach((btn) => {
      btn.addEventListener('click', () => window.OpsModules?.open(btn.dataset.gapOpen));
    });

    q('ragExportEvalCsvBtn')?.addEventListener('click', () => {
      const head = 'Query ID,Timestamp,Audience,Query,Hits,Top Match %\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = queryLog.map((r) => [r.id, r.at, r.audience, r.query, r.hits, r.topScorePct].map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-rag-eval-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast(`Exported ${queryLog.length} RAG evaluation queries to CSV.`);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 42 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        ['kb:updated', 'kedb:updated', 'mim:updated', 'security:updated'].forEach((ev) => {
          window.OpsBus.on(ev, () => {
            rebuildIndex();
            if (activeContainer && activeCtx) renderUI(activeCtx);
          });
        });
      }
      renderUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();