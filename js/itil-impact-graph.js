/* ==========================================================================
   PART 31: OpsCommand 360 — CI Dependency & Impact Simulator (Hub 5)
   File: js/itil-impact-graph.js
   Exposes: window.OpsImpact (BFS Blast-Radius Engine, SPOF Radar & Chaos Drills)
   Registers: OpsModules.register('itil-impact-graph', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '31')?.id) ||
    'itil-impact-graph';
  const VAULT_NS = 'itil_impact_graph';

  // Enterprise customer & hourly business-risk mapping per service CI
  const BUSINESS_IMPACT_MAP = {
    'svc-api-edge':           { accounts: ['Acme FinTech Corp', 'Kinetix Health', 'CloudScale Retail', 'Heritage Bancorp', 'Vertex Logistics'], revPerHrUsd: 48000, sloMinPerHr: 60 },
    'svc-webhook-dispatcher': { accounts: ['Acme FinTech Corp', 'Nordic Freight Group'], revPerHrUsd: 26500, sloMinPerHr: 48 },
    'svc-sso-gateway':        { accounts: ['Kinetix Health', 'MedCore Global', 'Heritage Bancorp'], revPerHrUsd: 21000, sloMinPerHr: 42 },
    'svc-postgres-primary':   { accounts: ['Acme FinTech Corp', 'Nordic Freight Group', 'Vertex Logistics'], revPerHrUsd: 34000, sloMinPerHr: 55 },
    'rds-pg-replica-01':      { accounts: ['Nordic Freight Group'], revPerHrUsd: 6200, sloMinPerHr: 12 },
    'redis-rl-bom-01':        { accounts: ['CloudScale Retail', 'Acme FinTech Corp'], revPerHrUsd: 15500, sloMinPerHr: 30 },
    'svc-sf-sync-bridge':     { accounts: ['Nordic Freight Group', 'Internal Support Team'], revPerHrUsd: 8800, sloMinPerHr: 18 },
    'svc-billing-stripe':     { accounts: ['Vertex Logistics Ltd', 'CloudScale Retail'], revPerHrUsd: 14200, sloMinPerHr: 20 },
    'eks-prod-ap-south-1':    { accounts: ['Acme FinTech Corp', 'Kinetix Health', 'Nordic Freight Group'], revPerHrUsd: 39000, sloMinPerHr: 58 },
    'cert-sso-medcore':       { accounts: ['MedCore Global'], revPerHrUsd: 9400, sloMinPerHr: 25 },
    'ec2-ops-gateway-01':     { accounts: ['Internal SRE Ops'], revPerHrUsd: 1200, sloMinPerHr: 5 }
  };

  function buildSeedScenarios() {
    return [
      {
        id: 'SCN-01',
        name: '🔥 RDS PostgreSQL Primary Outage (Mumbai)',
        targets: ['svc-postgres-primary'],
        mode: 'OUTAGE',
        failoverActive: false,
        desc: 'Simulates sudden failure of rds-pg-primary-bom: cascades upward to Webhooks, Billing, API Edge, and stalls Read Replica replication.'
      },
      {
        id: 'SCN-02',
        name: '☸️ EKS ap-south-1 Cluster AZ Partition',
        targets: ['eks-prod-ap-south-1'],
        mode: 'OUTAGE',
        failoverActive: false,
        desc: 'Simulates full EKS Mumbai control/worker outage hitting svc-webhook-dispatcher and svc-sso-gateway simultaneously.'
      },
      {
        id: 'SCN-03',
        name: '⚡ Redis Rate-Limiter Latency Degradation',
        targets: ['redis-rl-bom-01'],
        mode: 'DEGRADATION',
        failoverActive: false,
        desc: 'Models Redis sliding-window store latency spiking >500ms, degrading global Envoy Edge ingress throughput.'
      },
      {
        id: 'SCN-04',
        name: '🌐 Dual Failure: Webhook Dispatcher + SSO Gateway',
        targets: ['svc-webhook-dispatcher', 'svc-sso-gateway'],
        mode: 'OUTAGE',
        failoverActive: false,
        desc: 'Multi-node worst-case drill combining active P0 webhook storm and P1 Okta SAML auth failure.'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let busWired = false;
  let savedScenarios = buildSeedScenarios();

  const ui = {
    tab: 'graph', // 'graph' | 'spof' | 'scenarios' | 'rfc'
    failedNodes: ['svc-postgres-primary'],
    failureMode: 'OUTAGE', // 'OUTAGE' | 'DEGRADATION' | 'MAINTENANCE'
    failoverActive: false,
    focusedNode: 'svc-postgres-primary',
    newScenarioName: '',
    showSaveRow: false,
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (imp- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('imp-styles')) return;
    const style = document.createElement('style');
    style.id = 'imp-styles';
    style.textContent = `
      .imp-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .imp-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .imp-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .imp-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .imp-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .imp-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .imp-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .imp-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .imp-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .imp-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .imp-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .imp-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .imp-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .imp-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .imp-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .imp-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .imp-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .imp-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .imp-workbench { display: grid; grid-template-columns: minmax(0, 1.45fr) 370px; gap: 18px; align-items: start; }
      .imp-scn-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 14px; }

      /* Interactive SVG Canvas */
      .imp-svg-wrap {
        border-radius: 14px; background: var(--bg-input); border: 1px solid var(--border-subtle);
        overflow-x: auto; padding: 10px;
      }
      .imp-svg { width: 100%; min-width: 780px; height: 470px; display: block; }
      .imp-node { cursor: pointer; transition: opacity 150ms ease; }
      .imp-node:hover { opacity: 0.92; }

      @keyframes impDashFlow {
        to { stroke-dashoffset: -28; }
      }
      .imp-edge-impact { stroke-dasharray: 7 7; animation: impDashFlow 1.05s linear infinite; }

      /* Cascade Hop Rows */
      .imp-hop-row {
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
        padding: 9px 12px; border-radius: 10px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-info);
        font-size: 12px; cursor: pointer;
      }
      .imp-hop-row:hover { border-color: var(--accent-primary); }
      .imp-hop-row.lv-ROOT { border-left-color: var(--status-crit); }
      .imp-hop-row.lv-CRITICAL { border-left-color: var(--status-crit); }
      .imp-hop-row.lv-DEGRADED { border-left-color: var(--status-warn); }

      .imp-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .imp-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .imp-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .imp-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .imp-table tbody tr:hover td { background: var(--bg-hover); }

      .imp-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .imp-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .imp-input, .imp-select {
        width: 100%; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .imp-input:focus, .imp-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .imp-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .imp-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .imp-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .imp-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .imp-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .imp-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .imp-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .imp-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .imp-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .imp-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .imp-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 1080px) {
        .imp-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .imp-wrap { gap: 14px; }
        .imp-header { padding: 16px; }
        .imp-header h2 { font-size: 17px; }
        .imp-toolbar { width: 100%; }
        .imp-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .imp-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .imp-stat { padding: 13px 14px; }
        .imp-stat-val { font-size: 20px; }
        .imp-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .imp-tabs::-webkit-scrollbar { display: none; }
        .imp-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .imp-scn-grid { grid-template-columns: 1fr; }
        .imp-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LIVE CMDB BRIDGE + BFS BLAST-RADIUS PROPAGATION ENGINE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function getGraphData() {
    const cis = window.OpsCMDB?.list?.() || [];
    const edges = window.OpsCMDB?.listEdges?.() || [];
    return { cis, edges };
  }

  function simulateImpact(rootNames, mode = 'OUTAGE', failoverActive = false) {
    const { cis, edges } = getGraphData();
    const ciByName = new Map(cis.map((c) => [c.name, c]));
    const roots = (Array.isArray(rootNames) ? rootNames : [rootNames]).filter((n) => ciByName.has(n));

    // stateByNode: { level: 'ROOT' | 'CRITICAL' | 'DEGRADED', hop: number, viaEdge: string }
    const stateByNode = new Map();
    const impactedEdges = new Map(); // edge.id -> 'CRITICAL' | 'DEGRADED'
    const queue = [];

    roots.forEach((name) => {
      stateByNode.set(name, {
        name,
        ci: ciByName.get(name),
        level: mode === 'OUTAGE' ? 'ROOT' : 'DEGRADED',
        hop: 0,
        via: mode === 'OUTAGE' ? 'Primary Outage Injection' : mode === 'DEGRADATION' ? 'Latency / Error Degradation' : 'Planned Maintenance Window'
      });
      queue.push({ name, hop: 0, level: mode === 'OUTAGE' ? 'CRITICAL' : 'DEGRADED' });
    });

    const rank = (lv) => (lv === 'ROOT' ? 3 : lv === 'CRITICAL' ? 2 : lv === 'DEGRADED' ? 1 : 0);

    while (queue.length) {
      const cur = queue.shift();
      // Find all edges affected when cur.name fails
      edges.forEach((e) => {
        let nextNode = null;
        let reason = '';
        if (e.type === 'REPLICATES_TO' && e.source === cur.name) {
          nextNode = e.target;
          reason = `Replication stalled from ${cur.name}`;
        } else if (e.type !== 'REPLICATES_TO' && e.target === cur.name) {
          nextNode = e.source;
          reason = `${e.type} ${cur.name}`;
        }
        if (!nextNode || !ciByName.has(nextNode)) return;

        // Determine severity across this hop
        let nextLevel = (cur.level === 'CRITICAL' && e.critical) ? 'CRITICAL' : 'DEGRADED';
        if (failoverActive) {
          // Multi-AZ / Replica failover dampens hard outages by one tier on infra/DB hops
          if (['svc-postgres-primary', 'eks-prod-ap-south-1', 'redis-rl-bom-01'].includes(cur.name)) {
            nextLevel = 'DEGRADED';
          }
        }
        if (mode === 'MAINTENANCE') nextLevel = 'DEGRADED';

        const prevEdgeLv = impactedEdges.get(e.id);
        if (!prevEdgeLv || rank(nextLevel) > rank(prevEdgeLv)) {
          impactedEdges.set(e.id, nextLevel);
        }

        const existing = stateByNode.get(nextNode);
        if (!existing || rank(nextLevel) > rank(existing.level)) {
          stateByNode.set(nextNode, {
            name: nextNode,
            ci: ciByName.get(nextNode),
            level: existing?.hop === 0 ? existing.level : nextLevel,
            hop: existing ? Math.min(existing.hop, cur.hop + 1) : cur.hop + 1,
            via: existing?.hop === 0 ? existing.via : reason
          });
          queue.push({ name: nextNode, hop: cur.hop + 1, level: nextLevel });
        }
      });
    }

    const impactedList = Array.from(stateByNode.values()).sort((a, b) => a.hop - b.hop || rank(b.level) - rank(a.level));
    const tier0Hit = impactedList.filter((x) => x.ci?.tier === 'Tier-0 Critical').length;
    const criticalHit = impactedList.filter((x) => x.level === 'ROOT' || x.level === 'CRITICAL').length;
    const degradedHit = impactedList.filter((x) => x.level === 'DEGRADED').length;

    const accountsSet = new Set();
    let revAtRiskHr = 0;
    impactedList.forEach((x) => {
      const biz = BUSINESS_IMPACT_MAP[x.name];
      if (!biz) return;
      biz.accounts.forEach((a) => accountsSet.add(a));
      const weight = x.level === 'ROOT' || x.level === 'CRITICAL' ? 1.0 : 0.35;
      revAtRiskHr += Math.round(biz.revPerHrUsd * weight);
    });
    // Cap deduplicated portfolio revenue risk reasonably
    revAtRiskHr = Math.min(85000, revAtRiskHr);

    const haNodes = ['svc-postgres-primary', 'eks-prod-ap-south-1', 'redis-rl-bom-01'];
    const haHelped = failoverActive && impactedList.some((x) => haNodes.includes(x.name));
    const blastScore = Math.max(
      0,
      Math.min(100, Math.round((impactedList.length / Math.max(1, cis.length)) * 55 + tier0Hit * 11 + (haHelped ? -14 : 0)))
    );

    return {
      roots,
      mode,
      failoverActive,
      stateByNode,
      impactedEdges,
      impactedList,
      tier0Hit,
      criticalHit,
      degradedHit,
      accounts: Array.from(accountsSet),
      revAtRiskHr,
      blastScore: Math.max(0, blastScore)
    };
  }

  function computeSpofRankings() {
    const { cis } = getGraphData();
    return cis
      .map((ci) => {
        const sim = simulateImpact([ci.name], 'OUTAGE', false);
        const transitiveConsumers = Math.max(0, sim.impactedList.length - 1);
        return {
          ci,
          transitiveConsumers,
          tier0Hit: sim.tier0Hit,
          accountsCount: sim.accounts.length,
          revAtRiskHr: sim.revAtRiskHr,
          blastScore: sim.blastScore
        };
      })
      .sort((a, b) => b.blastScore - a.blastScore || b.transitiveConsumers - a.transitiveConsumers);
  }

  /* ------------------------------------------------------------------------
     4. LAYERED SVG GRAPH LAYOUT ENGINE
     ------------------------------------------------------------------------ */
  function computeNodePositions(cis) {
    const layers = [
      { label: 'LAYER 0 • EDGE INGRESS', y: 42, items: [] },
      { label: 'LAYER 1 • CORE MICROSERVICES', y: 156, items: [] },
      { label: 'LAYER 2 • DATA, CACHE & TLS', y: 274, items: [] },
      { label: 'LAYER 3 • CLOUD & K8S COMPUTE', y: 388, items: [] }
    ];

    cis.forEach((c) => {
      if (c.name === 'svc-api-edge') layers[0].items.push(c);
      else if (c.ciClass === 'Microservice') layers[1].items.push(c);
      else if (c.ciClass === 'Database' || c.ciClass === 'Cache / Queue' || c.ciClass === 'TLS Certificate') layers[2].items.push(c);
      else layers[3].items.push(c);
    });

    const maxInLayer = Math.max(1, ...layers.map((l) => l.items.length));
    const nodeW = maxInLayer >= 6 ? 144 : 164;
    const width = Math.max(920, maxInLayer * nodeW + Math.max(0, maxInLayer - 1) * 14 + 48);
    const nodeH = 54;
    const pos = new Map();

    layers.forEach((layer) => {
      const n = layer.items.length;
      if (!n) return;
      const gap = Math.min(34, Math.max(12, (width - 60 - n * nodeW) / Math.max(1, n - 1)));
      const totalW = n * nodeW + Math.max(0, n - 1) * gap;
      const startX = Math.max(24, (width - totalW) / 2);
      layer.items.forEach((ci, idx) => {
        const x = startX + idx * (nodeW + gap);
        pos.set(ci.name, { x, y: layer.y, w: nodeW, h: nodeH, cx: x + nodeW / 2, cy: layer.y + nodeH / 2, ci });
      });
    });

    return { pos, layers, width };
  }

  function buildTopologySvg(cis, edges, sim) {
    const { pos, layers, width } = computeNodePositions(cis);
    const height = 468;

    const layerGuides = layers.map((l) => `
      <line x1="16" y1="${l.y - 12}" x2="${width - 16}" y2="${l.y - 12}" stroke="currentColor" stroke-opacity="0.08" stroke-dasharray="3 5" />
      <text x="20" y="${l.y - 16}" fill="currentColor" opacity="0.46" font-size="9.5" font-family="monospace" font-weight="700">${escapeHtml(l.label)}</text>
    `).join('');

    const edgePaths = edges.map((e) => {
      const a = pos.get(e.source);
      const b = pos.get(e.target);
      if (!a || !b) return '';
      const impLv = sim.impactedEdges.get(e.id);
      const col = impLv === 'CRITICAL' ? '#f43f5e' : impLv === 'DEGRADED' ? '#f59e0b' : 'rgba(148,163,184,0.48)';
      const strokeW = impLv ? 2.8 : 1.5;

      // Connect bottom of upper node to top of lower node, or side-to-side if same layer
      let x1 = a.cx, y1 = a.cy, x2 = b.cx, y2 = b.cy;
      if (Math.abs(a.y - b.y) > 20) {
        if (a.y < b.y) { y1 = a.y + a.h; y2 = b.y; }
        else { y1 = a.y; y2 = b.y + b.h; }
      } else {
        if (a.x < b.x) { x1 = a.x + a.w; x2 = b.x; }
        else { x1 = a.x; x2 = b.x + b.w; }
      }
      const my = (y1 + y2) / 2;
      const d = Math.abs(a.y - b.y) > 20
        ? `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`
        : `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${y1 - 24}, ${x2} ${y2}`;

      return `
        <path d="${d}" fill="none" stroke="${col}" stroke-width="${strokeW}"
          class="${impLv ? 'imp-edge-impact' : ''}" marker-end="url(#${impLv === 'CRITICAL' ? 'impArrCrit' : impLv === 'DEGRADED' ? 'impArrWarn' : 'impArrNorm'})" />
      `;
    }).join('');

    const nodeBoxes = Array.from(pos.values()).map(({ x, y, w, h, ci }) => {
      const st = sim.stateByNode.get(ci.name);
      const isRoot = ui.failedNodes.includes(ci.name);
      const isFocused = ui.focusedNode === ci.name;
      const ring = isRoot ? '#f43f5e' : st?.level === 'CRITICAL' ? '#fb7185' : st?.level === 'DEGRADED' ? '#f59e0b' : '#10b981';
      const fillBg = isRoot ? 'rgba(136, 19, 55, 0.90)' : st?.level === 'CRITICAL' ? 'rgba(76, 5, 25, 0.86)' : st?.level === 'DEGRADED' ? 'rgba(69, 26, 3, 0.84)' : 'rgba(15, 23, 42, 0.86)';
      const badgeTxt = isRoot ? 'ROOT FAIL' : st ? `HOP ${st.hop} • ${st.level}` : ci.tier.split(' ')[0];

      return `
        <g class="imp-node" data-toggle-node="${escapeHtml(ci.name)}">
          ${isRoot || isFocused ? `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="15" fill="none" stroke="${ring}" stroke-opacity="0.45" stroke-width="3" />` : ''}
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fillBg}" stroke="${ring}" stroke-width="${isRoot ? 2.6 : 1.8}" />
          <circle cx="${x + 14}" cy="${y + 18}" r="4.5" fill="${ring}" />
          <text x="${x + 24}" y="${y + 21}" fill="#ffffff" font-size="10.5" font-family="monospace" font-weight="700">${escapeHtml(ci.name.replace('svc-', '').slice(0, 18))}</text>
          <text x="${x + 14}" y="${y + 38}" fill="#cbd5e1" font-size="9.5" font-family="sans-serif">${escapeHtml(ci.ciClass)} • ${escapeHtml(badgeTxt)}</text>
        </g>
      `;
    }).join('');

    return `
      <svg class="imp-svg" viewBox="0 0 ${width} ${height}" aria-label="CMDB Dependency Impact Graph">
        <defs>
          <marker id="impArrNorm" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(148,163,184,0.6)" />
          </marker>
          <marker id="impArrCrit" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
          </marker>
          <marker id="impArrWarn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
          </marker>
        </defs>
        ${layerGuides}
        ${edgePaths}
        ${nodeBoxes}
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     5. PERSISTENCE, EXPORTS & GLOBAL API: window.OpsImpact
     ------------------------------------------------------------------------ */
  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    const jumpCi = localStorage.getItem('ops360_impact_ci');
    if (jumpCi) {
      ui.failedNodes = [jumpCi];
      ui.focusedNode = jumpCi;
      localStorage.removeItem('ops360_impact_ci');
    }
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('chaos_scenarios_v1');
        if (Array.isArray(saved) && saved.length) savedScenarios = saved;
      } catch {}
    }
  }

  async function persistScenarios() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('chaos_scenarios_v1', savedScenarios, { pinned: true });
    }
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

  function buildImpactMarkdown(sim) {
    return [
      `# CMDB Blast-Radius & Impact Simulation Report`,
      `**Injected Failure Point(s):** ${sim.roots.map((r) => `\`${r}\``).join(', ') || 'None'}`,
      `**Mode:** ${sim.mode} | **Multi-AZ Failover Toggle:** ${sim.failoverActive ? 'ENABLED' : 'OFF'} | **Blast Score:** ${sim.blastScore}/100`,
      `**Impacted CIs:** ${sim.impactedList.length} (${sim.tier0Hit} Tier-0 Critical) | **Est. Business Exposure:** $${sim.revAtRiskHr.toLocaleString()}/hr`,
      `**Impacted Enterprise Accounts:** ${sim.accounts.join(', ') || 'Internal Only'}`,
      ``,
      `## Hop-by-Hop Failure Cascade`,
      ...sim.impactedList.map((x) => `- **Hop ${x.hop} [${x.level}]** \`${x.name}\` (${x.ci?.tier || ''}) — _${x.via}_`)
    ].join('\n');
  }

  const OpsImpact = {
    async ready() {
      await Promise.all([hydrate(), ensureScript('js/itil-cmdb-explorer.js', 'OpsCMDB')]);
      if (window.OpsCMDB?.ready) await window.OpsCMDB.ready();
      return { scenarios: savedScenarios };
    },
    simulate: simulateImpact,
    getSpofs: computeSpofRankings,
    listScenarios: () => savedScenarios.slice()
  };
  window.OpsImpact = OpsImpact;

  /* ------------------------------------------------------------------------
     6. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await Promise.all([
      hydrate(),
      ensureScript('js/itil-cmdb-explorer.js', 'OpsCMDB'),
      ensureScript('js/itil-change-cab.js', 'OpsChanges')
    ]);
    if (window.OpsCMDB?.ready) await window.OpsCMDB.ready();
    if (window.OpsChanges?.ready) await window.OpsChanges.ready();
    if (!activeContainer) return;

    const { cis, edges } = getGraphData();
    // Ensure failedNodes exist in current CMDB
    ui.failedNodes = ui.failedNodes.filter((n) => cis.some((c) => c.name === n));
    if (!ui.failedNodes.length && cis.length) {
      ui.failedNodes = [cis.find((c) => c.name === 'svc-postgres-primary')?.name || cis[0].name];
    }

    const sim = simulateImpact(ui.failedNodes, ui.failureMode, ui.failoverActive);
    const spofs = computeSpofRankings();
    const topSpof = spofs[0];
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('ticket:edit'));

    activeContainer.innerHTML = `
      <div class="imp-wrap">
        <!-- HEADER -->
        <section class="imp-header">
          <div>
            <h2>
              🕸️ CI Dependency &amp; Blast-Radius Impact Simulator
              <span class="imp-badge imp-b-info">HUB 5 • 2/4 LIVE</span>
              <span class="imp-badge ${sim.blastScore >= 70 ? 'imp-b-crit' : sim.blastScore >= 35 ? 'imp-b-warn' : 'imp-b-ok'}">
                BLAST SCORE ${sim.blastScore}/100
              </span>
            </h2>
            <p>Simulate single or multi-CI failures across live Part 30 CMDB relationships, uncover N-1 SPOFs, and pre-flight Part 26 CAB RFC blast radius.</p>
          </div>
          <div class="imp-toolbar">
            <button type="button" class="btn-secondary" id="impExportMdBtn">⬇ Impact Report .md</button>
            <button type="button" class="btn-secondary" id="impOpenCmdbBtn">🗄️ Edit Part 30 CMDB</button>
            <button type="button" class="btn-primary" id="impAiBriefBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Simulating Mitigation...' : '🤖 AI Resilience Strategy'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="imp-stats">
          <div class="imp-stat">
            <div class="imp-stat-lbl">Impacted CIs (Blast Radius)</div>
            <div class="imp-stat-val" style="color:${sim.criticalHit ? 'var(--status-crit)' : 'var(--status-warn)'};">${sim.impactedList.length} / ${cis.length}</div>
            <div class="imp-stat-sub">${sim.criticalHit} hard outage • ${sim.degradedHit} degraded</div>
          </div>
          <div class="imp-stat">
            <div class="imp-stat-lbl">Tier-0 Services Hit</div>
            <div class="imp-stat-val" style="color:${sim.tier0Hit ? 'var(--status-crit)' : 'var(--status-ok)'};">${sim.tier0Hit}</div>
            <div class="imp-stat-sub">${sim.accounts.length} Enterprise account(s) exposed</div>
          </div>
          <div class="imp-stat">
            <div class="imp-stat-lbl">Est. Business Exposure</div>
            <div class="imp-stat-val" style="color:var(--status-warn);">$${sim.revAtRiskHr.toLocaleString()}/hr</div>
            <div class="imp-stat-sub">${ui.failoverActive ? 'Multi-AZ failover dampening ON' : 'No automatic failover modeled'}</div>
          </div>
          <div class="imp-stat">
            <div class="imp-stat-lbl">Top Fleet SPOF (N-1)</div>
            <div class="imp-stat-val" style="font-size:17px;margin-top:9px;font-family:var(--font-mono);color:var(--accent-primary);">${escapeHtml(topSpof?.ci?.name || '—')}</div>
            <div class="imp-stat-sub">${topSpof ? `Cascades to ${topSpof.transitiveConsumers} consumer CI(s)` : 'Map edges in Part 30'}</div>
          </div>
        </section>

        <!-- AI RESILIENCE BRIEF -->
        ${ui.aiBrief ? `
          <section class="imp-card">
            <div class="imp-card-head">
              <span>🤖 AI Blast-Radius &amp; Resilience Strategy <span class="imp-badge imp-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="imp-mini-btn" id="impCopyAiBtn">📋 Copy</button>
                <button type="button" class="imp-mini-btn" id="impCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="imp-card-body">
              <div class="imp-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="imp-tabs">
          <button type="button" class="imp-tab ${ui.tab === 'graph' ? 'active' : ''}" data-imp-tab="graph">🕸️ Interactive Impact Graph</button>
          <button type="button" class="imp-tab ${ui.tab === 'spof' ? 'active' : ''}" data-imp-tab="spof">🎯 N-1 SPOF Radar (${spofs.length})</button>
          <button type="button" class="imp-tab ${ui.tab === 'scenarios' ? 'active' : ''}" data-imp-tab="scenarios">⚡ Chaos Scenarios (${savedScenarios.length})</button>
          <button type="button" class="imp-tab ${ui.tab === 'rfc' ? 'active' : ''}" data-imp-tab="rfc">⚖️ Part 26 RFC Blast Check</button>
        </div>

        ${ui.tab === 'graph' ? renderGraphTab(cis, edges, sim, isReadOnly) : ''}
        ${ui.tab === 'spof' ? renderSpofTab(spofs) : ''}
        ${ui.tab === 'scenarios' ? renderScenariosTab(isReadOnly) : ''}
        ${ui.tab === 'rfc' ? renderRfcTab() : ''}
      </div>
    `;

    wireEvents(ctx, cis, sim, spofs, user, isReadOnly);
  }

  function renderGraphTab(cis, edges, sim, isReadOnly) {
    return `
      <div class="imp-workbench">
        <!-- LEFT: INTERACTIVE SVG CANVAS -->
        <section class="imp-card">
          <div class="imp-card-head">
            <span>🕸️ Live Topology Map (Click any CI Node to Toggle Failure)</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <select id="impModeSel" class="imp-select" style="width:auto;padding:5px 10px;font-size:12px;">
                <option value="OUTAGE" ${ui.failureMode === 'OUTAGE' ? 'selected' : ''}>💥 Complete Outage</option>
                <option value="DEGRADATION" ${ui.failureMode === 'DEGRADATION' ? 'selected' : ''}>🐢 Latency Degradation</option>
                <option value="MAINTENANCE" ${ui.failureMode === 'MAINTENANCE' ? 'selected' : ''}>🔧 Planned Maintenance</option>
              </select>
              <label class="checkbox-inline" style="font-size:12px;">
                <input type="checkbox" id="impFailoverChk" ${ui.failoverActive ? 'checked' : ''} />
                <span>🛡️ Multi-AZ Failover</span>
              </label>
              <button type="button" class="imp-mini-btn" id="impClearNodesBtn">↺ Clear</button>
            </div>
          </div>
          <div class="imp-card-body">
            <div class="imp-svg-wrap">
              ${buildTopologySvg(cis, edges, sim)}
            </div>
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">
              <span>
                <span style="color:#f43f5e;">■ Root / Hard Outage</span> &nbsp;
                <span style="color:#f59e0b;">■ Degraded Cascade</span> &nbsp;
                <span style="color:#10b981;">■ Unaffected / Healthy</span>
              </span>
              <span>Active Root Failures: <strong>${escapeHtml(ui.failedNodes.join(', ') || 'None')}</strong></span>
            </div>
          </div>
        </section>

        <!-- RIGHT: BLAST RADIUS & CASCADE BREAKDOWN -->
        <aside style="display:flex;flex-direction:column;gap:14px;min-width:0;">
          <section class="imp-card">
            <div class="imp-card-head">
              <span>💥 Cascade &amp; Account Blast Radius</span>
              <button type="button" class="imp-mini-btn" id="impToggleSaveScnBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Drill</button>
            </div>
            <div class="imp-card-body" style="gap:11px;">
              ${ui.showSaveRow ? `
                <div style="display:flex;gap:6px;">
                  <input type="text" id="impScnNameInp" class="imp-input" value="${escapeHtml(ui.newScenarioName)}" placeholder="Scenario name..." />
                  <button type="button" class="btn-primary" style="padding:7px 12px;font-size:12px;" id="impConfirmSaveScnBtn">Save</button>
                </div>
              ` : ''}

              <div>
                <strong style="font-size:11.5px;text-transform:uppercase;color:var(--text-muted);display:block;margin-bottom:6px;">🏢 Exposed Enterprise Accounts (${sim.accounts.length})</strong>
                <div style="display:flex;flex-wrap:wrap;gap:5px;">
                  ${sim.accounts.length ? sim.accounts.map((a) => `<span class="imp-badge imp-b-warn">${escapeHtml(a)}</span>`).join('') : `<span class="imp-badge imp-b-ok">Zero External Account Exposure</span>`}
                </div>
              </div>

              <div>
                <strong style="font-size:11.5px;text-transform:uppercase;color:var(--text-muted);display:block;margin-bottom:6px;">🔗 Propagation Hops (${sim.impactedList.length} CIs)</strong>
                <div style="display:flex;flex-direction:column;gap:7px;max-height:310px;overflow-y:auto;">
                  ${sim.impactedList.map((x) => {
                    const bCls = x.level === 'ROOT' || x.level === 'CRITICAL' ? 'imp-b-crit' : 'imp-b-warn';
                    return `
                      <div class="imp-hop-row lv-${escapeHtml(x.level)}" data-toggle-node="${escapeHtml(x.name)}">
                        <div style="min-width:0;">
                          <strong style="font-family:var(--font-mono);">${escapeHtml(x.name)}</strong>
                          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(x.via)}</div>
                        </div>
                        <span class="imp-badge ${bCls}" style="font-size:10px;padding:2px 7px;">HOP ${x.hop} • ${escapeHtml(x.level)}</span>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>

              <div style="display:flex;flex-direction:column;gap:7px;padding-top:8px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="btn-primary" style="width:100%;justify-content:center;" id="impSpawnCaseBtn" ${isReadOnly ? 'disabled' : ''}>🎫 Spawn Resilience / Chaos Case</button>
                <button type="button" class="btn-secondary" style="width:100%;justify-content:center;" id="impJumpMimBtn">🚨 Open Part 28 MIM War Room</button>
              </div>
            </div>
          </section>
        </aside>
      </div>
    `;
  }

  function renderSpofTab(spofs) {
    return `
      <section class="imp-card">
        <div class="imp-card-head">
          <span>🎯 Automated N-1 Single-Point-of-Failure (SPOF) Risk Rankings</span>
          <span class="imp-badge imp-b-info">Exhaustive CMDB Simulation</span>
        </div>
        <div class="imp-card-body">
          <div class="imp-table-wrap">
            <table class="imp-table">
              <thead>
                <tr><th>CI Name &amp; Class</th><th>Tier</th><th>Blast Score</th><th>Transitive Consumers</th><th>Accounts Exposed</th><th>Est. Risk / Hr</th><th style="text-align:right;">Action</th></tr>
              </thead>
              <tbody>
                ${spofs.map((row) => {
                  const col = row.blastScore >= 70 ? 'var(--status-crit)' : row.blastScore >= 40 ? 'var(--status-warn)' : 'var(--status-ok)';
                  return `
                    <tr>
                      <td>
                        <strong style="font-family:var(--font-mono);">${escapeHtml(row.ci.name)}</strong><br/>
                        <span style="font-size:11px;color:var(--text-muted);">${escapeHtml(row.ci.ciClass)} • 👤 ${escapeHtml(row.ci.owner)}</span>
                      </td>
                      <td><span class="imp-badge ${row.ci.tier === 'Tier-0 Critical' ? 'imp-b-crit' : 'imp-b-info'}">${escapeHtml(row.ci.tier.split(' ')[0])}</span></td>
                      <td style="min-width:130px;">
                        <div style="display:flex;justify-content:space-between;font-family:var(--font-mono);font-size:11.5px;margin-bottom:3px;">
                          <strong style="color:${col};">${row.blastScore}/100</strong>
                        </div>
                        <div class="imp-bar-track"><div class="imp-bar-fill" style="width:${row.blastScore}%;background:${col};"></div></div>
                      </td>
                      <td style="font-family:var(--font-mono);font-weight:700;">+${row.transitiveConsumers} CI(s)</td>
                      <td>${row.accountsCount} account(s)</td>
                      <td style="font-family:var(--font-mono);font-weight:700;">$${row.revAtRiskHr.toLocaleString()}/hr</td>
                      <td style="text-align:right;">
                        <button type="button" class="imp-mini-btn" data-sim-single="${escapeHtml(row.ci.name)}">🕸️ Simulate</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderScenariosTab(isReadOnly) {
    return `
      <div class="imp-scn-grid">
        ${savedScenarios.map((sc) => {
          const preview = simulateImpact(sc.targets, sc.mode, Boolean(sc.failoverActive));
          return `
            <article class="imp-card">
              <div class="imp-card-head">
                <span>${escapeHtml(sc.name)}</span>
                <span class="imp-badge ${preview.blastScore >= 70 ? 'imp-b-crit' : 'imp-b-warn'}">Score ${preview.blastScore}</span>
              </div>
              <div class="imp-card-body">
                <div style="font-size:12.5px;color:var(--text-secondary);line-height:1.5;">${escapeHtml(sc.desc)}</div>
                <div style="display:flex;flex-wrap:wrap;gap:5px;">
                  ${sc.targets.map((t) => `<span class="imp-badge imp-b-info">${escapeHtml(t)}</span>`).join('')}
                  <span class="imp-badge imp-b-muted">${escapeHtml(sc.mode)}</span>
                  <span class="imp-badge imp-b-warn">${preview.impactedList.length} CIs • $${preview.revAtRiskHr.toLocaleString()}/hr</span>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:6px;border-top:1px solid var(--border-subtle);">
                  ${!isReadOnly && !sc.id.startsWith('SCN-0') ? `<button type="button" class="imp-mini-btn" data-del-scn="${escapeHtml(sc.id)}">🗑️</button>` : '<span></span>'}
                  <button type="button" class="btn-primary" style="padding:6px 13px;font-size:12px;" data-run-scn="${escapeHtml(sc.id)}">▶ Launch Chaos Drill</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderRfcTab() {
    const rfcs = window.OpsChanges?.list?.() || [];
    return `
      <section class="imp-card">
        <div class="imp-card-head">
          <span>⚖️ Part 26 CAB RFC Pre-Flight Blast-Radius Checker (${rfcs.length} RFCs)</span>
          <button type="button" class="imp-mini-btn" id="impJumpCabBtn">⚖️ Open Part 26 CAB</button>
        </div>
        <div class="imp-card-body">
          ${rfcs.length ? `
            <div class="imp-table-wrap">
              <table class="imp-table">
                <thead>
                  <tr><th>RFC &amp; Type</th><th>Target Service CI</th><th>CAB Status</th><th>Simulated Blast Radius</th><th>Exposed Accounts</th><th style="text-align:right;">Pre-Flight</th></tr>
                </thead>
                <tbody>
                  ${rfcs.map((chg) => {
                    const sim = simulateImpact([chg.service], chg.type === 'Emergency' ? 'OUTAGE' : 'DEGRADATION', false);
                    return `
                      <tr>
                        <td>
                          <strong style="font-family:var(--font-mono);">${escapeHtml(chg.id)}</strong>
                          <span class="imp-badge ${chg.type === 'Emergency' ? 'imp-b-crit' : chg.type === 'Standard' ? 'imp-b-ok' : 'imp-b-info'}" style="font-size:10px;padding:1px 6px;margin-left:4px;">${escapeHtml(chg.type)}</span>
                          <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">${escapeHtml(chg.title.slice(0, 56))}${chg.title.length > 56 ? '…' : ''}</div>
                        </td>
                        <td><code>${escapeHtml(chg.service)}</code></td>
                        <td><span class="imp-badge imp-b-muted">${escapeHtml(chg.status)}</span></td>
                        <td>
                          <span class="imp-badge ${sim.blastScore >= 60 ? 'imp-b-crit' : sim.blastScore >= 30 ? 'imp-b-warn' : 'imp-b-ok'}">${sim.impactedList.length} CI(s) • Score ${sim.blastScore}</span>
                        </td>
                        <td style="font-size:12px;">${escapeHtml(sim.accounts.slice(0, 2).join(', ') || 'Internal')}${sim.accounts.length > 2 ? ` +${sim.accounts.length - 2}` : ''}</td>
                        <td style="text-align:right;">
                          <button type="button" class="imp-mini-btn" data-sim-rfc="${escapeHtml(chg.service)}" data-sim-mode="${chg.type === 'Emergency' ? 'OUTAGE' : 'DEGRADATION'}">🕸️ Visualize</button>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          ` : `<div style="text-align:center;padding:28px;color:var(--text-muted);">No Part 26 RFCs loaded. Open Part 26 Change Enablement to populate active RFCs.</div>`}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     7. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, cis, sim, spofs, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-imp-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.impTab; renderUI(ctx); });
    });

    // Header Actions
    q('impExportMdBtn')?.addEventListener('click', () => {
      downloadFile(buildImpactMarkdown(sim), `ops360-blast-radius-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown');
      ctx.toast('Exported CMDB Blast-Radius Simulation Report (.md).');
    });

    q('impOpenCmdbBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-cmdb-explorer'));
    q('impJumpMimBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-postmortem-studio'));
    q('impJumpCabBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-change-cab'));

    q('impAiBriefBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const cascadeLines = sim.impactedList.map((x) => `Hop ${x.hop} [${x.level}] ${x.name} (${x.ci?.tier}) via ${x.via}`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Staff Chaos & Resilience Architect advising Team Lead Dayanidhi.\n\nSIMULATED FAILURE: ${sim.roots.join(', ')} (Mode=${sim.mode}, Failover=${sim.failoverActive})\nBlast Score: ${sim.blastScore}/100 | Est. Exposure: $${sim.revAtRiskHr.toLocaleString()}/hr\nExposed Accounts: ${sim.accounts.join(', ') || 'Internal'}\n\nCASCADE HOPS:\n${cascadeLines}\n\nProvide: (1) Exact Circuit-Breaker / Bulkhead Change to cut this blast radius in half, (2) First 5-Minute War Room Containment Order, and (3) Proactive Customer Communication Trigger.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('impCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Resilience Strategy.');
    });
    q('impCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Graph Controls
    q('impModeSel')?.addEventListener('change', (e) => { ui.failureMode = e.target.value; renderUI(ctx); });
    q('impFailoverChk')?.addEventListener('change', (e) => { ui.failoverActive = e.target.checked; renderUI(ctx); });
    q('impClearNodesBtn')?.addEventListener('click', () => {
      ui.failedNodes = cis.length ? [cis[0].name] : [];
      ui.failoverActive = false;
      ui.failureMode = 'OUTAGE';
      renderUI(ctx);
    });

    // Click SVG Node or Hop Row -> Toggle multi-node failure
    activeContainer.querySelectorAll('[data-toggle-node]').forEach((el) => {
      el.addEventListener('click', () => {
        const name = el.dataset.toggleNode;
        ui.focusedNode = name;
        if (ui.failedNodes.includes(name)) {
          if (ui.failedNodes.length > 1) {
            ui.failedNodes = ui.failedNodes.filter((n) => n !== name);
          } else {
            ctx.toast(`Keep at least one node selected, or click another CI to switch root failure.`);
            return;
          }
        } else {
          ui.failedNodes = [...ui.failedNodes, name];
        }
        renderUI(ctx);
      });
    });

    // Save Custom Chaos Drill
    q('impToggleSaveScnBtn')?.addEventListener('click', () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Open Save Chaos Scenario Form'))) return;
      ui.showSaveRow = !ui.showSaveRow;
      renderUI(ctx);
    });
    q('impScnNameInp')?.addEventListener('input', (e) => { ui.newScenarioName = e.target.value; });
    q('impConfirmSaveScnBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Save Chaos Drill Scenario'))) return;
      const name = (q('impScnNameInp')?.value || '').trim();
      if (!name) { ctx.toast('Enter a scenario name.'); return; }
      savedScenarios.unshift({
        id: 'SCN-' + Date.now().toString(36).toUpperCase(),
        name,
        targets: ui.failedNodes.slice(),
        mode: ui.failureMode,
        failoverActive: ui.failoverActive,
        desc: `Custom Chaos Drill saved by ${user.name} (${ui.failedNodes.join(' + ')}).`
      });
      await persistScenarios();
      window.OpsGuard?.log('impact:scenario_saved', `Saved Chaos Drill "${name}" targeting ${ui.failedNodes.join(', ')}.`, 'info');
      ui.newScenarioName = '';
      ui.showSaveRow = false;
      ctx.toast(`💾 Saved Chaos Drill "${name}" to OpsVault!`);
      renderUI(ctx);
    });

    // Spawn Resilience / Chaos Case
    q('impSpawnCaseBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Spawn Resilience Case'))) return;
      const ok = await ensureScript('js/itil-ticket-queue.js', 'OpsTickets');
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const created = await window.OpsTickets.create({
        itilType: 'Problem',
        subject: `[CHAOS / SPOF] Mitigate Blast Radius (${sim.blastScore}/100) for ${sim.roots.join(' + ')}`,
        description: buildImpactMarkdown(sim),
        accountName: sim.accounts[0] || 'Internal Platform Resilience',
        contactName: user.name,
        priority: sim.blastScore >= 70 ? 'P1' : 'P2',
        status: 'Working',
        queue: 'L3 Engineering Bridge',
        owner: user.name,
        cmdbCi: sim.roots[0] || 'svc-postgres-primary',
        origin: 'CMDB Impact Simulator',
        tags: ['chaos-drill', 'spof', 'blast-radius']
      });
      window.OpsGuard?.log('impact:case_spawned', `Spawned Resilience Case #${created.caseNumber} for ${sim.roots.join(', ')}.`, 'info');
      ctx.toast(`🎫 Spawned Resilience Case #${created.caseNumber} in Part 07!`);
    });

    // SPOF Tab Single Simulate
    activeContainer.querySelectorAll('[data-sim-single]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.failedNodes = [btn.dataset.simSingle];
        ui.focusedNode = btn.dataset.simSingle;
        ui.failureMode = 'OUTAGE';
        ui.failoverActive = false;
        ui.tab = 'graph';
        renderUI(ctx);
      });
    });

    // Scenarios Tab
    activeContainer.querySelectorAll('[data-run-scn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = savedScenarios.find((s) => s.id === btn.dataset.runScn);
        if (!sc) return;
        ui.failedNodes = sc.targets.slice();
        ui.focusedNode = sc.targets[0] || '';
        ui.failureMode = sc.mode || 'OUTAGE';
        ui.failoverActive = Boolean(sc.failoverActive);
        ui.tab = 'graph';
        ctx.toast(`⚡ Launched Chaos Drill: ${sc.name}`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-scn]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Delete Saved Chaos Scenario'))) return;
        savedScenarios = savedScenarios.filter((s) => s.id !== btn.dataset.delScn);
        await persistScenarios();
        ctx.toast('Removed saved chaos scenario.');
        renderUI(ctx);
      });
    });

    // RFC Pre-Flight Tab
    activeContainer.querySelectorAll('[data-sim-rfc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.failedNodes = [btn.dataset.simRfc];
        ui.focusedNode = btn.dataset.simRfc;
        ui.failureMode = btn.dataset.simMode || 'DEGRADATION';
        ui.failoverActive = false;
        ui.tab = 'graph';
        ctx.toast(`Loaded RFC pre-flight blast radius for ${btn.dataset.simRfc}.`);
        renderUI(ctx);
      });
    });
  }

  /* ------------------------------------------------------------------------
     8. REGISTER WITH MASTER SHELL (EXACT PART 31 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      if (!busWired && window.OpsBus?.on) {
        busWired = true;
        window.OpsBus.on('cmdb:updated', () => {
          if (activeContainer && activeCtx) renderUI(activeCtx);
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