/* ==========================================================================
   PART 04: OpsCommand 360 — Live Public Telemetry, Salesforce Trust & CVE Hub
   File: js/itil-live-feeds.js
   Exposes: window.OpsFeeds (Global real-time public feed engine for Parts 05–50)
   Registers: OpsModules.register('itil-live-feeds', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-live-feeds';
  const VAULT_NS = 'ops_live_feeds';

  /* ------------------------------------------------------------------------
     1. DEFAULT FREE PUBLIC FEED REGISTRY (ZERO API KEY REQUIRED)
     ------------------------------------------------------------------------ */
  const DEFAULT_SOURCES = [
    {
      id: 'datadog',
      name: 'Datadog',
      category: 'Observability',
      type: 'statuspage',
      baseUrl: 'https://status.datadoghq.com',
      apiUrl: 'https://status.datadoghq.com/api/v2/summary.json',
      enabled: true,
      pinned: true
    },
    {
      id: 'salesforce',
      name: 'Salesforce Trust (Service Cloud)',
      category: 'Ticketing / CRM',
      type: 'salesforce_trust',
      baseUrl: 'https://status.salesforce.com',
      apiUrl: 'https://api.status.salesforce.com/v1/incidents/active',
      enabled: true,
      pinned: true
    },
    {
      id: 'github',
      name: 'GitHub',
      category: 'DevOps & SCM',
      type: 'statuspage',
      baseUrl: 'https://www.githubstatus.com',
      apiUrl: 'https://www.githubstatus.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'cloudflare',
      name: 'Cloudflare',
      category: 'Edge & DNS',
      type: 'statuspage',
      baseUrl: 'https://www.cloudflarestatus.com',
      apiUrl: 'https://www.cloudflarestatus.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'atlassian',
      name: 'Atlassian (Jira / Confluence)',
      category: 'Engineering / ITSM',
      type: 'statuspage',
      baseUrl: 'https://status.atlassian.com',
      apiUrl: 'https://status.atlassian.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'pagerduty',
      name: 'PagerDuty',
      category: 'On-Call & Alerting',
      type: 'statuspage',
      baseUrl: 'https://status.pagerduty.com',
      apiUrl: 'https://status.pagerduty.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'openai',
      name: 'OpenAI API',
      category: 'AI Infrastructure',
      type: 'statuspage',
      baseUrl: 'https://status.openai.com',
      apiUrl: 'https://status.openai.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'anthropic',
      name: 'Anthropic Claude',
      category: 'AI Infrastructure',
      type: 'statuspage',
      baseUrl: 'https://status.anthropic.com',
      apiUrl: 'https://status.anthropic.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'twilio',
      name: 'Twilio (Voice / SMS / Comms)',
      category: 'Communications',
      type: 'statuspage',
      baseUrl: 'https://status.twilio.com',
      apiUrl: 'https://status.twilio.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'gcp',
      name: 'Google Cloud Platform',
      category: 'Cloud Provider',
      type: 'gcp_json',
      baseUrl: 'https://status.cloud.google.com',
      apiUrl: 'https://status.cloud.google.com/incidents.json',
      enabled: true
    },
    {
      id: 'vercel',
      name: 'Vercel Edge Network',
      category: 'Cloud Hosting',
      type: 'statuspage',
      baseUrl: 'https://www.vercel-status.com',
      apiUrl: 'https://www.vercel-status.com/api/v2/summary.json',
      enabled: true
    },
    {
      id: 'zoom',
      name: 'Zoom Cloud Comms',
      category: 'Communications',
      type: 'statuspage',
      baseUrl: 'https://status.zoom.us',
      apiUrl: 'https://status.zoom.us/api/v2/summary.json',
      enabled: true
    }
  ];

  /* ------------------------------------------------------------------------
     2. SCOPED MODULE CSS (lfd- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('lfd-styles')) return;
    const style = document.createElement('style');
    style.id = 'lfd-styles';
    style.textContent = `
      .lfd-wrap { display: flex; flex-direction: column; gap: 16px; max-width: 1280px; margin: 0 auto; }
      .lfd-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
        padding: 18px 20px; border-radius: var(--radius-lg); background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .lfd-header h2 { margin: 0 0 4px; font-size: 19px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .lfd-header p { margin: 0; font-size: 12.5px; color: var(--text-secondary); }
      .lfd-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      .lfd-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px; }
      .lfd-stat {
        padding: 14px 16px; border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .lfd-stat-lbl { font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .lfd-stat-val { font-size: 22px; font-weight: 800; font-family: var(--font-mono); margin: 3px 0; }
      .lfd-stat-sub { font-size: 11.5px; color: var(--text-secondary); }

      .lfd-tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid var(--border-subtle); padding-bottom: 10px; }
      .lfd-tab {
        padding: 8px 14px; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle);
        background: var(--bg-surface); color: var(--text-secondary); font-size: 12.5px; font-weight: 600; cursor: pointer;
      }
      .lfd-tab:hover { border-color: var(--accent-primary); color: var(--text-primary); }
      .lfd-tab.active { background: rgba(124, 92, 255, 0.16); border-color: var(--accent-primary); color: var(--text-primary); }

      .lfd-vendor-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(295px, 1fr)); gap: 12px; }
      .lfd-vendor-card {
        padding: 15px; border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
        transition: border-color .15s, transform .15s;
      }
      .lfd-vendor-card:hover { border-color: var(--accent-primary); }
      .lfd-vendor-card.state-crit { border-left: 4px solid var(--status-crit); }
      .lfd-vendor-card.state-warn { border-left: 4px solid var(--status-warn); }
      .lfd-vendor-card.state-ok { border-left: 4px solid var(--status-ok); }
      .lfd-vendor-card.state-err { border-left: 4px solid var(--text-muted); }

      .lfd-vc-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
      .lfd-vc-name { font-weight: 700; font-size: 14px; display: flex; align-items: center; gap: 6px; }
      .lfd-vc-cat { font-size: 11px; color: var(--text-muted); }
      .lfd-vc-desc { font-size: 12.5px; color: var(--text-secondary); min-height: 20px; }
      .lfd-vc-meta {
        display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px;
        font-size: 11px; color: var(--text-muted); font-family: var(--font-mono);
        padding-top: 8px; border-top: 1px solid var(--border-subtle);
      }
      .lfd-vc-actions { display: flex; flex-wrap: wrap; gap: 6px; }

      .lfd-badge {
        display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px;
        font-size: 10.5px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .lfd-b-ok { background: rgba(16, 185, 129, 0.16); color: var(--status-ok); }
      .lfd-b-warn { background: rgba(245, 158, 11, 0.18); color: var(--status-warn); }
      .lfd-b-crit { background: rgba(239, 68, 68, 0.2); color: var(--status-crit); }
      .lfd-b-muted { background: rgba(148, 163, 184, 0.16); color: var(--text-secondary); }
      .lfd-b-ai { background: rgba(124, 92, 255, 0.18); color: #a78bfa; }

      .lfd-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); overflow: hidden;
      }
      .lfd-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-weight: 700; font-size: 13px;
      }
      .lfd-card-body { padding: 15px 16px; display: flex; flex-direction: column; gap: 12px; }

      .lfd-inc-item {
        padding: 13px 15px; border-radius: var(--radius-sm); background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 7px;
      }
      .lfd-inc-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }

      .lfd-input, .lfd-select {
        padding: 8px 11px; border-radius: var(--radius-sm); border: 1px solid var(--border-strong);
        background: var(--bg-root); color: var(--text-primary); font-size: 12.5px; outline: none;
      }
      .lfd-input:focus, .lfd-select:focus { border-color: var(--accent-primary); }

      .lfd-mini-btn {
        padding: 4px 9px; border-radius: 5px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 11px;
        font-weight: 600; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 4px;
      }
      .lfd-mini-btn:hover { border-color: var(--accent-primary); background: var(--bg-hover); }

      .lfd-ai-box {
        padding: 14px; border-radius: var(--radius-md); background: rgba(124, 92, 255, 0.08);
        border: 1px solid rgba(124, 92, 255, 0.32); font-family: var(--font-mono); font-size: 12px;
        white-space: pre-wrap; line-height: 1.55; max-height: 360px; overflow-y: auto;
      }

      .lfd-table { width: 100%; border-collapse: collapse; font-size: 12px; }
      .lfd-table th {
        text-align: left; padding: 8px; font-size: 10.5px; text-transform: uppercase;
        color: var(--text-muted); border-bottom: 1px solid var(--border-subtle);
      }
      .lfd-table td { padding: 8px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LIVE NETWORK FETCHERS WITH TIMEOUT & NORMALIZATION
     ------------------------------------------------------------------------ */
  async function fetchJsonWithTimeout(url, timeoutMs = 10000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const t0 = performance.now();
    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      const latencyMs = Math.round(performance.now() - t0);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      return { data, latencyMs };
    } finally {
      clearTimeout(timer);
    }
  }

  function mapStatuspageIndicator(ind) {
    const k = String(ind || 'none').toLowerCase();
    if (k === 'critical' || k === 'major') return { severity: 'crit', label: k.toUpperCase() };
    if (k === 'minor' || k === 'maintenance') return { severity: 'warn', label: k.toUpperCase() };
    return { severity: 'ok', label: 'OPERATIONAL' };
  }

  async function pollSource(src) {
    const checkedAt = new Date().toISOString();
    try {
      // A. Standard Atlassian Statuspage v2 JSON
      if (src.type === 'statuspage') {
        const { data, latencyMs } = await fetchJsonWithTimeout(src.apiUrl);
        const mapped = mapStatuspageIndicator(data?.status?.indicator);
        const components = Array.isArray(data?.components) ? data.components : [];
        const degradedComponents = components
          .filter((c) => c.status && c.status !== 'operational')
          .map((c) => ({ name: c.name, status: c.status }));

        const activeIncidents = (Array.isArray(data?.incidents) ? data.incidents : []).map((inc) => ({
          id: inc.id,
          sourceId: src.id,
          vendor: src.name,
          category: src.category,
          title: inc.name,
          status: inc.status || 'investigating',
          impact: inc.impact || 'minor',
          updatedAt: inc.updated_at || inc.created_at || checkedAt,
          url: inc.shortlink || src.baseUrl,
          latestUpdate: inc.incident_updates?.[0]?.body || ''
        }));

        const finalSeverity = activeIncidents.some((i) => i.impact === 'critical' || i.impact === 'major')
          ? 'crit'
          : (degradedComponents.length > 0 || activeIncidents.length > 0 ? 'warn' : mapped.severity);

        return {
          ...src,
          ok: true,
          severity: finalSeverity,
          statusLabel: finalSeverity === 'ok' ? 'OPERATIONAL' : (finalSeverity === 'crit' ? 'MAJOR OUTAGE' : 'DEGRADED'),
          description: data?.status?.description || 'All Systems Operational',
          latencyMs,
          checkedAt,
          totalComponents: components.length,
          degradedComponents,
          incidents: activeIncidents
        };
      }

      // B. Salesforce Trust Public Incidents API
      if (src.type === 'salesforce_trust') {
        const { data, latencyMs } = await fetchJsonWithTimeout(src.apiUrl);
        const list = Array.isArray(data) ? data : [];
        const incidents = list.slice(0, 15).map((inc) => {
          const isDisruption = /disruption|outage|critical/i.test(String(inc.serviceStatus || inc.message?.action || ''));
          return {
            id: `sf-${inc.id}`,
            sourceId: src.id,
            vendor: src.name,
            category: src.category,
            title: `${(inc.instanceKeys || ['Global']).slice(0, 4).join(', ')} — ${inc.serviceKeys?.join(', ') || 'Service Cloud'}`,
            status: inc.status || 'Active',
            impact: isDisruption ? 'major' : 'minor',
            updatedAt: inc.updatedAt || inc.createdAt || checkedAt,
            url: `https://status.salesforce.com/incidents/${inc.id}`,
            latestUpdate: inc.message?.rootCause || inc.message?.action || inc.additionalInformation || 'Active Salesforce Trust advisory.'
          };
        });
        const sev = incidents.some((i) => i.impact === 'major') ? 'crit' : (incidents.length > 0 ? 'warn' : 'ok');
        return {
          ...src,
          ok: true,
          severity: sev,
          statusLabel: sev === 'ok' ? 'ALL INSTANCES OK' : `${incidents.length} ACTIVE INCIDENT(S)`,
          description: incidents.length === 0 ? 'No active Service Cloud / Trust disruptions reported.' : `${incidents.length} active Salesforce Trust incident(s) detected.`,
          latencyMs,
          checkedAt,
          totalComponents: 1,
          degradedComponents: incidents.map((i) => ({ name: i.title, status: i.impact })),
          incidents
        };
      }

      // C. Google Cloud Public Incidents JSON
      if (src.type === 'gcp_json') {
        const { data, latencyMs } = await fetchJsonWithTimeout(src.apiUrl);
        const list = Array.isArray(data) ? data : [];
        const openOnly = list.filter((i) => !i.end).slice(0, 12);
        const incidents = openOnly.map((inc) => ({
          id: `gcp-${inc.id}`,
          sourceId: src.id,
          vendor: src.name,
          category: src.category,
          title: inc.external_desc || inc.service_name || 'GCP Incident',
          status: inc.status_impact || 'Investigating',
          impact: /OUTAGE/i.test(String(inc.status_impact)) ? 'major' : 'minor',
          updatedAt: inc.modified || inc.begin || checkedAt,
          url: inc.uri ? `https://status.cloud.google.com${inc.uri}` : src.baseUrl,
          latestUpdate: inc.most_recent_update?.text || ''
        }));
        const sev = incidents.some((i) => i.impact === 'major') ? 'crit' : (incidents.length > 0 ? 'warn' : 'ok');
        return {
          ...src,
          ok: true,
          severity: sev,
          statusLabel: sev === 'ok' ? 'OPERATIONAL' : `${incidents.length} OPEN`,
          description: incidents.length === 0 ? 'All Google Cloud regions reporting healthy.' : `${incidents.length} active Google Cloud incident(s).`,
          latencyMs,
          checkedAt,
          totalComponents: 1,
          degradedComponents: [],
          incidents
        };
      }

      // D. Generic Public JSON Endpoint
      const { data, latencyMs } = await fetchJsonWithTimeout(src.apiUrl);
      return {
        ...src,
        ok: true,
        severity: 'ok',
        statusLabel: 'LIVE JSON',
        description: `Reachable (${Object.keys(data || {}).length} top-level fields).`,
        latencyMs,
        checkedAt,
        totalComponents: 0,
        degradedComponents: [],
        incidents: []
      };
    } catch (err) {
      return {
        ...src,
        ok: false,
        severity: 'err',
        statusLabel: 'UNREACHABLE / CORS',
        description: `Fetch error (${err.name === 'AbortError' ? 'Timeout 10s' : err.message}). Open status page directly.`,
        latencyMs: null,
        checkedAt,
        totalComponents: 0,
        degradedComponents: [],
        incidents: []
      };
    }
  }

  async function pollSecurityAdvisories() {
    const items = [];
    const errors = [];

    // 1. GitHub Global Security Advisories Public API (Fast, CORS-open, Zero-Key)
    try {
      const { data } = await fetchJsonWithTimeout('https://api.github.com/advisories?per_page=18', 10000);
      if (Array.isArray(data)) {
        data.forEach((adv) => {
          items.push({
            id: adv.cve_id || adv.ghsa_id,
            ghsa: adv.ghsa_id,
            source: 'GitHub Advisory DB',
            severity: String(adv.severity || 'medium').toLowerCase(),
            score: adv.cvss?.score ?? null,
            summary: adv.summary || 'Security Advisory',
            ecosystem: adv.vulnerabilities?.[0]?.package?.ecosystem || 'General',
            pkg: adv.vulnerabilities?.[0]?.package?.name || '',
            publishedAt: adv.published_at || adv.updated_at,
            url: adv.html_url || 'https://github.com/advisories'
          });
        });
      }
    } catch (err) {
      errors.push(`GitHub Advisories: ${err.message}`);
    }

    // 2. NVD CVE 2.0 Public API (Fallback/Enrichment)
    try {
      const { data } = await fetchJsonWithTimeout('https://services.nvd.nist.gov/rest/json/cves/2.0?resultsPerPage=10', 10000);
      const vulns = Array.isArray(data?.vulnerabilities) ? data.vulnerabilities : [];
      vulns.forEach((v) => {
        const cve = v.cve || {};
        if (items.some((x) => x.id === cve.id)) return;
        const metric = cve.metrics?.cvssMetricV31?.[0]?.cvssData || cve.metrics?.cvssMetricV30?.[0]?.cvssData || {};
        const sev = String(metric.baseSeverity || 'MEDIUM').toLowerCase();
        items.push({
          id: cve.id,
          ghsa: '',
          source: 'NVD NIST 2.0',
          severity: sev,
          score: metric.baseScore ?? null,
          summary: cve.descriptions?.find((d) => d.lang === 'en')?.value || 'NVD CVE Record',
          ecosystem: 'CVE',
          pkg: '',
          publishedAt: cve.published || cve.lastModified,
          url: `https://nvd.nist.gov/vuln/detail/${cve.id}`
        });
      });
    } catch (err) {
      errors.push(`NVD 2.0: ${err.message}`);
    }

    items.sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
    return { syncedAt: new Date().toISOString(), items, errors };
  }

  /* ------------------------------------------------------------------------
     4. STATE, VAULT CACHE & GLOBAL API: window.OpsFeeds
     ------------------------------------------------------------------------ */
  let state = {
    sources: DEFAULT_SOURCES.slice(),
    vendors: [],
    incidents: [],
    cves: { syncedAt: null, items: [], errors: [] },
    lastSyncAt: null,
    autoIntervalMin: 5,
    syncing: false,
    aiBrief: null
  };
  let autoTimer = null;

  function updateTopbarSyncPill() {
    const pill = document.getElementById('liveSyncPill');
    if (!pill) return;
    const dot = pill.querySelector('.dot');
    const txt = pill.querySelector('.pill-text');
    if (state.syncing) {
      if (dot) dot.className = 'dot dot-warn';
      if (txt) txt.textContent = 'Syncing...';
      return;
    }
    if (!state.vendors.length) {
      if (dot) dot.className = 'dot dot-warn';
      if (txt) txt.textContent = 'Sync';
      return;
    }
    const crit = state.vendors.filter((v) => v.severity === 'crit').length;
    const warn = state.vendors.filter((v) => v.severity === 'warn').length;
    if (crit > 0) {
      if (dot) dot.className = 'dot dot-crit';
      if (txt) txt.textContent = `${crit} Outage`;
      pill.title = `${crit} critical vendor outage(s) detected — Click to inspect`;
    } else if (warn > 0) {
      if (dot) dot.className = 'dot dot-warn';
      if (txt) txt.textContent = `${warn} Degraded`;
      pill.title = `${warn} vendor(s) reporting minor degradation`;
    } else {
      if (dot) dot.className = 'dot dot-ok';
      if (txt) txt.textContent = `${state.vendors.filter((v) => v.ok).length} Live OK`;
      pill.title = `All monitored cloud/SaaS feeds operational (Last sync: ${state.lastSyncAt ? new Date(state.lastSyncAt).toLocaleTimeString() : 'N/A'})`;
    }
  }

  async function hydrateFromVault() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    const savedSources = await ns.get('feed_sources');
    if (Array.isArray(savedSources) && savedSources.length) state.sources = savedSources;

    const cachedSnap = await ns.get('latest_snapshot');
    if (cachedSnap) {
      state.vendors = cachedSnap.vendors || [];
      state.incidents = cachedSnap.incidents || [];
      state.cves = cachedSnap.cves || { syncedAt: null, items: [], errors: [] };
      state.lastSyncAt = cachedSnap.lastSyncAt || null;
      state.autoIntervalMin = cachedSnap.autoIntervalMin ?? 5;
      updateTopbarSyncPill();
    }
  }

  async function persistToVault() {
    if (!window.OpsVault) return;
    const ns = window.OpsVault.ns(VAULT_NS);
    await ns.set('feed_sources', state.sources, { pinned: true });
    await ns.set('latest_snapshot', {
      vendors: state.vendors,
      incidents: state.incidents,
      cves: state.cves,
      lastSyncAt: state.lastSyncAt,
      autoIntervalMin: state.autoIntervalMin
    }, { ttlMs: 12 * 60 * 60 * 1000 });
  }

  function scheduleAutoSync() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (state.autoIntervalMin > 0) {
      autoTimer = setInterval(() => {
        OpsFeeds.syncAll().catch(() => {});
      }, state.autoIntervalMin * 60 * 1000);
    }
  }

  const OpsFeeds = {
    getState: () => ({ ...state }),
    getActiveIncidents: () => state.incidents.slice(),
    getVendors: () => state.vendors.slice(),
    getCVEs: () => state.cves.items.slice(),

    async syncAll() {
      if (state.syncing) return state;
      state.syncing = true;
      updateTopbarSyncPill();
      if (activeContainer) renderUI(activeCtx);

      try {
        const enabled = state.sources.filter((s) => s.enabled !== false);
        const [vendorResults, cveResult] = await Promise.all([
          Promise.all(enabled.map((s) => pollSource(s))),
          pollSecurityAdvisories()
        ]);

        state.vendors = vendorResults;
        state.incidents = vendorResults
          .flatMap((v) => v.incidents || [])
          .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
        state.cves = cveResult;
        state.lastSyncAt = new Date().toISOString();
      } finally {
        state.syncing = false;
      }

      await persistToVault();
      updateTopbarSyncPill();
      window.OpsBus?.emit('feeds:synced', {
        syncedAt: state.lastSyncAt,
        vendorCount: state.vendors.length,
        incidentCount: state.incidents.length,
        cveCount: state.cves.items.length
      });
      if (activeContainer) renderUI(activeCtx);
      return state;
    },

    async addCustomSource({ name, category, baseUrl, type = 'statuspage' }) {
      const cleanBase = String(baseUrl || '').trim().replace(/\/+$/, '');
      if (!name || !cleanBase) throw new Error('Vendor name and URL are required.');
      let parsedUrl;
      try { parsedUrl = new URL(cleanBase); } catch { throw new Error('Please enter a valid https:// or http:// URL.'); }
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        throw new Error('Only https:// or http:// URLs are allowed.');
      }
      const apiUrl = type === 'statuspage' && !cleanBase.endsWith('.json')
        ? `${cleanBase}/api/v2/summary.json`
        : cleanBase;
      const newSrc = {
        id: 'custom_' + Date.now().toString(36),
        name: name.trim(),
        category: (category || 'Custom SaaS').trim(),
        type,
        baseUrl: cleanBase,
        apiUrl,
        enabled: true,
        custom: true
      };
      state.sources.push(newSrc);
      await persistToVault();
      return this.syncAll();
    },

    async toggleSource(id) {
      state.sources = state.sources.map((s) => (s.id === id ? { ...s, enabled: s.enabled === false } : s));
      await persistToVault();
    },

    async removeSource(id) {
      state.sources = state.sources.filter((s) => s.id !== id);
      state.vendors = state.vendors.filter((v) => v.id !== id);
      await persistToVault();
    },

    async resetDefaults() {
      state.sources = DEFAULT_SOURCES.slice();
      await persistToVault();
      return this.syncAll();
    },

    async setAutoInterval(mins) {
      state.autoIntervalMin = Number(mins || 0);
      scheduleAutoSync();
      await persistToVault();
    }
  };

  window.OpsFeeds = OpsFeeds;

  // Hydrate cached data immediately at boot & run a silent background sync once unlocked
  hydrateFromVault().then(() => {
    scheduleAutoSync();
    window.OpsBus?.on('auth:unlocked', () => {
      if (!state.lastSyncAt) OpsFeeds.syncAll().catch(() => {});
    });
  });

  /* ------------------------------------------------------------------------
     5. MODULE UI (MOUNT / UNMOUNT)
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let activeCtx = null;
  const ui = {
    tab: 'vendors', // 'vendors' | 'incidents' | 'cves' | 'manage'
    filter: '',
    severityFilter: 'all',
    aiBusy: false
  };

  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function safeUrl(u) {
    try {
      const parsed = new URL(String(u || ''));
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '#';
    } catch {
      return '#';
    }
  }

  function sevBadge(sev, text) {
    const map = { ok: 'lfd-b-ok', warn: 'lfd-b-warn', crit: 'lfd-b-crit', err: 'lfd-b-muted' };
    return `<span class="lfd-badge ${map[sev] || 'lfd-b-muted'}">${escapeHtml(text)}</span>`;
  }

  function renderUI(ctx) {
    if (!activeContainer) return;
    const okCount = state.vendors.filter((v) => v.severity === 'ok').length;
    const issueCount = state.vendors.filter((v) => v.severity === 'warn' || v.severity === 'crit').length;
    const highCveCount = state.cves.items.filter((c) => c.severity === 'critical' || c.severity === 'high').length;

    activeContainer.innerHTML = `
      <div class="lfd-wrap">
        <!-- HEADER -->
        <section class="lfd-header">
          <div>
            <h2>
              📡 Public Telemetry, Salesforce Trust &amp; Outage Sync
              ${state.syncing ? '<span class="lfd-badge lfd-b-warn">SYNCING LIVE...</span>' : '<span class="lfd-badge lfd-b-ok">ZERO-KEY PUBLIC APIS</span>'}
            </h2>
            <p>Live multi-source ingestion for Datadog, Salesforce Service Cloud, Cloud/SaaS vendors, and real-time CVE advisories.</p>
          </div>
          <div class="lfd-toolbar">
            <select id="lfdIntervalSel" class="lfd-select" title="Auto-Sync Interval">
              <option value="0" ${state.autoIntervalMin === 0 ? 'selected' : ''}>Auto-Sync: Off</option>
              <option value="2" ${state.autoIntervalMin === 2 ? 'selected' : ''}>Auto-Sync: 2m</option>
              <option value="5" ${state.autoIntervalMin === 5 ? 'selected' : ''}>Auto-Sync: 5m</option>
              <option value="15" ${state.autoIntervalMin === 15 ? 'selected' : ''}>Auto-Sync: 15m</option>
            </select>
            <button type="button" class="btn-secondary" id="lfdAiBriefBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Analyzing...' : '🤖 AI Outage Impact Brief'}
            </button>
            <button type="button" class="btn-primary" id="lfdSyncNowBtn" ${state.syncing ? 'disabled' : ''}>
              ${state.syncing ? '⏳ Syncing...' : '↻ Sync All Live Feeds'}
            </button>
          </div>
        </section>

        <!-- STATS STRIP -->
        <section class="lfd-stats">
          <div class="lfd-stat">
            <div class="lfd-stat-lbl">Monitored Feeds</div>
            <div class="lfd-stat-val">${state.vendors.length || state.sources.filter((s) => s.enabled !== false).length}</div>
            <div class="lfd-stat-sub">${okCount} Operational • ${issueCount} Degraded/Outage</div>
          </div>
          <div class="lfd-stat">
            <div class="lfd-stat-lbl">Active Vendor Incidents</div>
            <div class="lfd-stat-val" style="color:${state.incidents.length ? 'var(--status-warn)' : 'var(--status-ok)'};">${state.incidents.length}</div>
            <div class="lfd-stat-sub">Salesforce, Datadog &amp; Cloud feeds</div>
          </div>
          <div class="lfd-stat">
            <div class="lfd-stat-lbl">Live Security Advisories</div>
            <div class="lfd-stat-val">${state.cves.items.length}</div>
            <div class="lfd-stat-sub">${highCveCount} High / Critical CVEs</div>
          </div>
          <div class="lfd-stat">
            <div class="lfd-stat-lbl">Last Live Sync</div>
            <div class="lfd-stat-val" style="font-size:15px;margin-top:8px;">${state.lastSyncAt ? new Date(state.lastSyncAt).toLocaleTimeString() : 'Never'}</div>
            <div class="lfd-stat-sub">${state.lastSyncAt ? new Date(state.lastSyncAt).toLocaleDateString() : 'Click Sync All Live Feeds'}</div>
          </div>
        </section>

        <!-- AI EXECUTIVE BRIEF DRAWER (SHOWN WHEN GENERATED) -->
        ${state.aiBrief ? `
          <section class="lfd-card">
            <div class="lfd-card-head">
              <span>🤖 AI Cross-Vendor Impact &amp; Support Comms Brief (${escapeHtml(state.aiBrief.engine.toUpperCase())} • ${state.aiBrief.latencyMs}ms)</span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="lfd-mini-btn" id="lfdCopyAiBtn">📋 Copy Brief</button>
                <button type="button" class="lfd-mini-btn" id="lfdCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="lfd-card-body">
              <div class="lfd-ai-box">${escapeHtml(state.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="lfd-tabs">
          <button type="button" class="lfd-tab ${ui.tab === 'vendors' ? 'active' : ''}" data-lfd-tab="vendors">🌐 Live Vendor Status (${state.vendors.length})</button>
          <button type="button" class="lfd-tab ${ui.tab === 'incidents' ? 'active' : ''}" data-lfd-tab="incidents">🚨 Active Incidents (${state.incidents.length})</button>
          <button type="button" class="lfd-tab ${ui.tab === 'cves' ? 'active' : ''}" data-lfd-tab="cves">🛡️ Live CVE &amp; Security (${state.cves.items.length})</button>
          <button type="button" class="lfd-tab ${ui.tab === 'manage' ? 'active' : ''}" data-lfd-tab="manage">➕ Add / Manage Feeds (${state.sources.length})</button>
        </div>

        ${ui.tab === 'vendors' ? renderVendorsTab() : ''}
        ${ui.tab === 'incidents' ? renderIncidentsTab() : ''}
        ${ui.tab === 'cves' ? renderCvesTab() : ''}
        ${ui.tab === 'manage' ? renderManageTab() : ''}
      </div>
    `;

    wireEvents(ctx);
  }

  function renderVendorsTab() {
    const q = ui.filter.trim().toLowerCase();
    const list = state.vendors.filter((v) => {
      if (ui.severityFilter !== 'all' && v.severity !== ui.severityFilter) return false;
      if (!q) return true;
      return v.name.toLowerCase().includes(q) || v.category.toLowerCase().includes(q) || (v.description || '').toLowerCase().includes(q);
    });

    return `
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <input type="search" id="lfdFilterInput" class="lfd-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.filter)}" placeholder="Filter vendors (e.g. Datadog, Salesforce, Cloudflare, OpenAI)..." />
        <select id="lfdSevSelect" class="lfd-select">
          <option value="all" ${ui.severityFilter === 'all' ? 'selected' : ''}>All Health States</option>
          <option value="crit" ${ui.severityFilter === 'crit' ? 'selected' : ''}>Critical / Major Outage</option>
          <option value="warn" ${ui.severityFilter === 'warn' ? 'selected' : ''}>Degraded / Minor</option>
          <option value="ok" ${ui.severityFilter === 'ok' ? 'selected' : ''}>Operational</option>
          <option value="err" ${ui.severityFilter === 'err' ? 'selected' : ''}>Unreachable / CORS</option>
        </select>
      </div>

      ${!state.vendors.length ? `
        <div class="lfd-card"><div class="lfd-card-body" style="text-align:center;padding:30px;color:var(--text-muted);">
          No live telemetry snapshot loaded yet. Click <strong>↻ Sync All Live Feeds</strong> to pull live Datadog, Salesforce Trust, GitHub, Cloudflare, and OpenAI status.
        </div></div>
      ` : `
        <div class="lfd-vendor-grid">
          ${list.map((v) => `
            <article class="lfd-vendor-card state-${escapeHtml(v.severity)}">
              <div class="lfd-vc-top">
                <div>
                  <div class="lfd-vc-name">${v.pinned ? '⭐ ' : ''}${escapeHtml(v.name)}</div>
                  <div class="lfd-vc-cat">${escapeHtml(v.category)}</div>
                </div>
                ${sevBadge(v.severity, v.statusLabel)}
              </div>
              <div class="lfd-vc-desc">${escapeHtml(v.description)}</div>
              ${v.degradedComponents?.length ? `
                <div style="font-size:11.5px;color:var(--status-warn);">
                  <strong>Affected:</strong> ${v.degradedComponents.slice(0, 3).map((c) => escapeHtml(c.name)).join(', ')}${v.degradedComponents.length > 3 ? ` +${v.degradedComponents.length - 3} more` : ''}
                </div>
              ` : ''}
              <div class="lfd-vc-actions">
                <a class="lfd-mini-btn" href="${escapeHtml(safeUrl(v.baseUrl))}" target="_blank" rel="noopener">Status Page ↗</a>
                <button type="button" class="lfd-mini-btn" data-ai-vendor="${escapeHtml(v.id)}">🤖 AI Impact</button>
                <button type="button" class="lfd-mini-btn" data-emit-vendor-inc="${escapeHtml(v.id)}">🎫 Log Case</button>
              </div>
              <div class="lfd-vc-meta">
                <span>${v.latencyMs !== null ? `Ping: ${v.latencyMs}ms` : 'Direct Link Only'}</span>
                <span>Incidents: ${v.incidents?.length || 0}</span>
                <span>${v.checkedAt ? new Date(v.checkedAt).toLocaleTimeString() : ''}</span>
              </div>
            </article>
          `).join('')}
        </div>
      `}
    `;
  }

  function renderIncidentsTab() {
    if (!state.incidents.length) {
      return `
        <div class="lfd-card"><div class="lfd-card-body" style="text-align:center;padding:30px;">
          <div style="font-size:28px;margin-bottom:6px;">✅</div>
          <strong>All Clear — Zero Active External Outages</strong>
          <p style="margin:6px 0 0;font-size:12.5px;color:var(--text-secondary);">None of your monitored Salesforce, Datadog, or Cloud providers currently report open incidents.</p>
        </div></div>
      `;
    }
    return `
      <div class="lfd-card">
        <div class="lfd-card-head">
          <span>🚨 Live Active External Vendor &amp; Cloud Incidents</span>
          <span class="lfd-badge lfd-b-warn">${state.incidents.length} ACTIVE</span>
        </div>
        <div class="lfd-card-body">
          ${state.incidents.map((inc, idx) => `
            <div class="lfd-inc-item">
              <div class="lfd-inc-top">
                <div>
                  <strong>${escapeHtml(inc.vendor)}</strong> — ${escapeHtml(inc.title)}
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  ${sevBadge(inc.impact === 'critical' || inc.impact === 'major' ? 'crit' : 'warn', `${inc.impact.toUpperCase()} • ${inc.status}`)}
                </div>
              </div>
              ${inc.latestUpdate ? `<div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(inc.latestUpdate.slice(0, 320))}${inc.latestUpdate.length > 320 ? '…' : ''}</div>` : ''}
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;font-size:11px;color:var(--text-muted);">
                <span>Updated: ${new Date(inc.updatedAt).toLocaleString()}</span>
                <div style="display:flex;gap:6px;">
                  <a class="lfd-mini-btn" href="${escapeHtml(safeUrl(inc.url))}" target="_blank" rel="noopener">Official Update ↗</a>
                  <button type="button" class="lfd-mini-btn" data-ai-comms-idx="${idx}">🤖 Draft Customer Comms</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderCvesTab() {
    const items = state.cves.items || [];
    return `
      <div class="lfd-card">
        <div class="lfd-card-head">
          <span>🛡️ Live Public Security Advisories (GitHub Advisory DB + NVD CVE 2.0)</span>
          <span style="font-size:11.5px;color:var(--text-muted);">${state.cves.syncedAt ? 'Synced: ' + new Date(state.cves.syncedAt).toLocaleTimeString() : ''}</span>
        </div>
        <div class="lfd-card-body" style="overflow-x:auto;">
          ${(state.cves.errors || []).length ? `<div style="padding:8px 12px;border-radius:8px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.4);color:var(--status-warn);font-size:12px;">⚠️ Partial feed error: ${escapeHtml(state.cves.errors.join(' | '))}</div>` : ''}
          ${items.length === 0 ? `
            <div style="text-align:center;padding:24px;color:var(--text-muted);">Click <strong>↻ Sync All Live Feeds</strong> to load real-time CVEs and security advisories.</div>
          ` : `
            <table class="lfd-table">
              <thead>
                <tr><th>Advisory / CVE</th><th>Severity</th><th>Component</th><th>Summary</th><th style="text-align:right;">Actions</th></tr>
              </thead>
              <tbody>
                ${items.map((c, idx) => {
                  const sevClass = c.severity === 'critical' ? 'crit' : (c.severity === 'high' ? 'warn' : 'ok');
                  return `
                    <tr>
                      <td>
                        <a href="${escapeHtml(safeUrl(c.url))}" target="_blank" rel="noopener" style="color:var(--accent-secondary);font-weight:700;text-decoration:none;">${escapeHtml(c.id)} ↗</a>
                        <div style="font-size:10.5px;color:var(--text-muted);">${escapeHtml(c.source)}</div>
                      </td>
                      <td>${sevBadge(sevClass, `${c.severity.toUpperCase()}${c.score ? ' ' + c.score : ''}`)}</td>
                      <td><code>${escapeHtml(c.pkg || c.ecosystem)}</code></td>
                      <td style="max-width:420px;color:var(--text-secondary);">${escapeHtml(c.summary.slice(0, 150))}${c.summary.length > 150 ? '…' : ''}</td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button type="button" class="lfd-mini-btn" data-ai-cve-idx="${idx}">🤖 AI Triage</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `}
        </div>
      </div>
    `;
  }

  function renderManageTab() {
    return `
      <div class="lfd-card">
        <div class="lfd-card-head">
          <span>➕ Add Any Public Statuspage v2 or JSON Status Feed</span>
          <span class="lfd-badge lfd-b-ai">Future-Proof Extensible</span>
        </div>
        <div class="lfd-card-body">
          <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">
            Add any company using Atlassian Statuspage (e.g. <code>https://status.snowflake.com</code>, <code>https://status.okta.com</code>, <code>https://www.redditstatus.com</code>, <code>https://status.launchdarkly.com</code>). The engine automatically appends <code>/api/v2/summary.json</code>.
          </p>
          <div style="display:grid;grid-template-columns:1fr 1fr 1.4fr auto;gap:8px;">
            <input type="text" id="lfdAddName" class="lfd-input" placeholder="Vendor Name (e.g. Snowflake)" />
            <input type="text" id="lfdAddCat" class="lfd-input" placeholder="Category (e.g. Data Warehouse)" />
            <input type="url" id="lfdAddUrl" class="lfd-input" placeholder="https://status.snowflake.com" />
            <button type="button" class="btn-primary" id="lfdAddFeedBtn">+ Add &amp; Sync</button>
          </div>
        </div>
      </div>

      <div class="lfd-card">
        <div class="lfd-card-head">
          <span>Configured Live Telemetry Sources (${state.sources.length})</span>
          <button type="button" class="lfd-mini-btn" id="lfdResetDefaultsBtn">↺ Restore Default 12</button>
        </div>
        <div class="lfd-card-body" style="overflow-x:auto;">
          <table class="lfd-table">
            <thead>
              <tr><th>Enabled</th><th>Vendor</th><th>Category</th><th>Live Endpoint</th><th style="text-align:right;">Action</th></tr>
            </thead>
            <tbody>
              ${state.sources.map((s) => `
                <tr>
                  <td><input type="checkbox" data-toggle-src="${escapeHtml(s.id)}" ${s.enabled !== false ? 'checked' : ''} /></td>
                  <td><strong>${escapeHtml(s.name)}</strong></td>
                  <td>${escapeHtml(s.category)}</td>
                  <td><code style="font-size:11px;">${escapeHtml(s.apiUrl)}</code></td>
                  <td style="text-align:right;">
                    ${s.custom ? `<button type="button" class="lfd-mini-btn" data-remove-src="${escapeHtml(s.id)}">✕ Remove</button>` : '<span style="font-size:11px;color:var(--text-muted);">Built-in</span>'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  async function runAiAnalysis(ctx, task, prompt) {
    if (!window.OpsAI) {
      ctx.toast('Load Part 03 (Universal AI Gateway) to run AI analysis.');
      return;
    }
    ui.aiBusy = true;
    renderUI(ctx);
    try {
      state.aiBrief = await window.OpsAI.ask({ task, prompt });
    } catch (err) {
      ctx.toast(`AI Analysis error: ${err.message}`, 4000);
    } finally {
      ui.aiBusy = false;
      renderUI(ctx);
    }
  }

  function wireEvents(ctx) {
    const q = (id) => activeContainer.querySelector(`#${id}`);
    const canEditFeeds = () => (window.OpsGuard ? window.OpsGuard.guardAction('ticket:edit', 'Modify Live Telemetry Feeds') : window.OpsModules?.getUser?.()?.role !== 'exec');

    q('lfdSyncNowBtn')?.addEventListener('click', async () => {
      ctx.toast('Syncing Datadog, Salesforce Trust, Cloud & CVE feeds...');
      await OpsFeeds.syncAll();
      ctx.toast(`Live sync complete: ${state.vendors.length} vendors, ${state.incidents.length} active incidents, ${state.cves.items.length} CVEs.`);
    });

    q('lfdIntervalSel')?.addEventListener('change', async (e) => {
      if (!canEditFeeds()) { e.target.value = String(state.autoIntervalMin); return; }
      await OpsFeeds.setAutoInterval(Number(e.target.value));
      ctx.toast(Number(e.target.value) ? `Auto-sync set to every ${e.target.value} minute(s).` : 'Auto-sync paused.');
    });

    q('lfdAiBriefBtn')?.addEventListener('click', () => {
      const summaryText = [
        `Live Telemetry Snapshot (${state.lastSyncAt || 'current'}):`,
        `Vendors Checked: ${state.vendors.length}`,
        `Degraded/Outage Vendors: ${state.vendors.filter((v) => v.severity === 'warn' || v.severity === 'crit').map((v) => `${v.name} (${v.statusLabel}: ${v.description})`).join('; ') || 'None'}`,
        `Active Incidents: ${state.incidents.map((i) => `${i.vendor} - ${i.title} [${i.impact}]`).join(' | ') || 'None'}`,
        `Top High/Critical CVEs: ${state.cves.items.filter((c) => c.severity === 'critical' || c.severity === 'high').slice(0, 5).map((c) => `${c.id} (${c.pkg})`).join(', ') || 'None'}`,
        `Generate a concise Product Support Team Lead shift impact brief for Dayanidhi including Salesforce Case spike watch, Datadog alert checks, and proactive customer messaging.`
      ].join('\n');
      runAiAnalysis(ctx, 'handover', summaryText);
    });

    q('lfdCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(state.aiBrief?.text || '');
      ctx.toast('AI Outage Brief copied to clipboard.');
    });
    q('lfdCloseAiBtn')?.addEventListener('click', () => {
      state.aiBrief = null;
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-lfd-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.tab = btn.dataset.lfdTab;
        renderUI(ctx);
      });
    });

    // Vendors tab filters & actions
    q('lfdFilterInput')?.addEventListener('input', (e) => {
      ui.filter = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx);
      const next = activeContainer?.querySelector('#lfdFilterInput');
      if (next) { next.focus(); next.setSelectionRange(pos, pos); }
    });
    q('lfdSevSelect')?.addEventListener('change', (e) => {
      ui.severityFilter = e.target.value;
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-ai-vendor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = state.vendors.find((x) => x.id === btn.dataset.aiVendor);
        if (!v) return;
        runAiAnalysis(ctx, 'triage', `Vendor status check for ${v.name} (${v.category}): Status=${v.statusLabel}, Description="${v.description}", Degraded Components=${JSON.stringify(v.degradedComponents)}, Active Incidents=${JSON.stringify(v.incidents)}. Assess potential customer support impact and Salesforce ticketing preparation.`);
      });
    });

    activeContainer.querySelectorAll('[data-emit-vendor-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!canEditFeeds()) return;
        const v = state.vendors.find((x) => x.id === btn.dataset.emitVendorInc);
        if (!v) return;
        ctx.bus.emit('ticket:draft_from_feed', {
          subject: `[Vendor Watch] ${v.name} — ${v.statusLabel}`,
          description: `${v.description}\nStatus URL: ${v.baseUrl}\nChecked: ${v.checkedAt}`,
          priority: v.severity === 'crit' ? 'P0' : v.severity === 'warn' ? 'P1' : 'P3',
          source: 'Live Telemetry Hub'
        });
        ctx.toast(`Queued Salesforce/ITIL Case draft for ${v.name} (ready in Part 07 Queue).`);
      });
    });

    // Incidents tab AI customer comms
    activeContainer.querySelectorAll('[data-ai-comms-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inc = state.incidents[Number(btn.dataset.aiComsIdx || btn.dataset.aiCommsIdx)];
        if (!inc) return;
        runAiAnalysis(ctx, 'tone_rewrite', `Draft a transparent, empathetic proactive customer update for our Salesforce Service Cloud customers regarding an ongoing third-party incident at ${inc.vendor}: "${inc.title}" (Impact: ${inc.impact}, Status: ${inc.status}). Latest update: ${inc.latestUpdate}`);
      });
    });

    // CVE tab AI triage
    activeContainer.querySelectorAll('[data-ai-cve-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = state.cves.items[Number(btn.dataset.aiCveIdx)];
        if (!c) return;
        runAiAnalysis(ctx, 'triage', `Evaluate Security Advisory ${c.id} (Severity: ${c.severity}, Score: ${c.score}, Package: ${c.pkg || c.ecosystem}): "${c.summary}". Provide ITIL Emergency Change (RFC) recommendation, support FAQ talking points, and Datadog monitoring checks.`);
      });
    });

    // Manage tab
    q('lfdAddFeedBtn')?.addEventListener('click', async () => {
      if (!canEditFeeds()) return;
      try {
        await OpsFeeds.addCustomSource({
          name: q('lfdAddName').value,
          category: q('lfdAddCat').value,
          baseUrl: q('lfdAddUrl').value
        });
        ctx.toast('Custom live feed added & synced!');
        ui.tab = 'vendors';
        renderUI(ctx);
      } catch (err) {
        ctx.toast(err.message, 3500);
      }
    });

    activeContainer.querySelectorAll('[data-toggle-src]').forEach((chk) => {
      chk.addEventListener('change', async () => {
        if (!canEditFeeds()) { chk.checked = !chk.checked; return; }
        await OpsFeeds.toggleSource(chk.dataset.toggleSrc);
        ctx.toast('Feed visibility updated. Click Sync All to refresh.');
      });
    });

    activeContainer.querySelectorAll('[data-remove-src]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!canEditFeeds()) return;
        await OpsFeeds.removeSource(btn.dataset.removeSrc);
        ctx.toast('Removed custom feed.');
        renderUI(ctx);
      });
    });

    q('lfdResetDefaultsBtn')?.addEventListener('click', async () => {
      if (!canEditFeeds()) return;
      await OpsFeeds.resetDefaults();
      ctx.toast('Restored default 12 live telemetry sources.');
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
      if (!state.lastSyncAt && !state.syncing) {
        OpsFeeds.syncAll().catch(() => {});
      }
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();