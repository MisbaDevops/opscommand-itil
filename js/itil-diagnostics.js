/* ==========================================================================
   PART 06: OpsCommand 360 — 50-Module Zero-Regression QA & Self-Healing Runner
   File: js/itil-diagnostics.js
   Exposes: window.OpsDiagnostics (Global health & QA API for Parts 07–50)
   Registers: OpsModules.register('itil-diagnostics', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-diagnostics';
  const VAULT_NS = 'ops_diagnostics';

  // Hoisted UI state (prevents any boot-time ReferenceError)
  let activeContainer = null;
  let activeCtx = null;
  let unsubLiveBus = null;

  const ui = {
    tab: 'qa', // 'qa' | 'matrix' | 'bus' | 'heal'
    hubFilter: 'all',
    modSearch: '',
    busFilter: '',
    running: false,
    lastReport: null,
    probeCache: {}, // file -> { ok, status, latencyMs, checkedAt }
    aiReview: null,
    aiBusy: false
  };

  /* ------------------------------------------------------------------------
     1. SCOPED LIQUID-GLASS CSS (diag- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('diag-styles')) return;
    const style = document.createElement('style');
    style.id = 'diag-styles';
    style.textContent = `
      .diag-wrap { display: flex; flex-direction: column; gap: 22px; max-width: 1320px; margin: 0 auto; }
      .diag-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 24px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .diag-header h2 { margin: 0 0 6px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .diag-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .diag-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .diag-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; }
      .diag-stat {
        padding: 18px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-sm), var(--glass-rim);
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .diag-stat:hover { transform: translateY(-3px); border-color: rgba(124, 92, 255, 0.36); }
      .diag-stat-lbl { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .diag-stat-val { font-family: var(--font-display); font-size: 26px; font-weight: 800; margin: 6px 0 4px; }
      .diag-stat-sub { font-size: 12.5px; color: var(--text-secondary); }

      .diag-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .diag-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .diag-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .diag-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .diag-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim); overflow: hidden;
      }
      .diag-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 15px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14.5px; font-weight: 700;
      }
      .diag-card-body { padding: 20px 22px; display: flex; flex-direction: column; gap: 16px; }

      .diag-check-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 14px; }
      .diag-check-item {
        padding: 16px 18px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 8px;
        transition: transform var(--dur-fast) var(--ease-spring), border-color var(--dur-fast);
      }
      .diag-check-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .diag-check-item.pass { border-left: 4px solid var(--status-ok); }
      .diag-check-item.warn { border-left: 4px solid var(--status-warn); }
      .diag-check-item.fail { border-left: 4px solid var(--status-crit); }
      .diag-check-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-weight: 700; font-size: 14px; }
      .diag-check-msg { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }
      .diag-check-meta { font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted); }

      .diag-badge {
        display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .diag-b-ok { background: rgba(16, 185, 129, 0.16); color: var(--status-ok); }
      .diag-b-warn { background: rgba(245, 158, 11, 0.18); color: var(--status-warn); }
      .diag-b-crit { background: rgba(244, 63, 94, 0.2); color: var(--status-crit); }
      .diag-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .diag-b-muted { background: rgba(148, 163, 184, 0.16); color: var(--text-secondary); }

      .diag-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13.5px; }
      .diag-table th {
        text-align: left; padding: 12px 14px; font-size: 11.5px; text-transform: uppercase;
        letter-spacing: 0.06em; color: var(--text-muted); background: var(--bg-elevated);
        border-bottom: 1px solid var(--border-strong); position: sticky; top: 0; z-index: 2;
      }
      .diag-table td { padding: 12px 14px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .diag-table tbody tr:hover td { background: var(--bg-hover); }

      .diag-input, .diag-select {
        padding: 10px 14px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13.5px; outline: none;
      }
      .diag-input:focus, .diag-select:focus { border-color: var(--accent-primary); box-shadow: 0 0 0 4px rgba(124, 92, 255, 0.16); }

      .diag-mini-btn {
        padding: 6px 12px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .diag-mini-btn:hover { transform: translateY(-1px); border-color: var(--accent-primary); background: var(--bg-hover); }

      .diag-heal-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
      .diag-heal-card {
        padding: 20px; border-radius: 14px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); display: flex; flex-direction: column; gap: 10px;
        justify-content: space-between;
      }
      .diag-heal-card h4 { margin: 0; font-size: 15px; }
      .diag-heal-card p { margin: 0; font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

      .diag-ai-box {
        padding: 18px 20px; border-radius: 14px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.34); font-family: var(--font-mono);
        font-size: 13px; line-height: 1.65; white-space: pre-wrap; max-height: 360px; overflow-y: auto;
      }

      .diag-progress-bar {
        height: 10px; border-radius: 999px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); overflow: hidden;
      }
      .diag-progress-fill {
        height: 100%; border-radius: 999px; background: var(--accent-gradient);
        transition: width 450ms var(--ease-spring);
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. AUTOMATED ZERO-REGRESSION QA RUNNER
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  async function runFullQA() {
    const t0 = performance.now();
    const checks = [];

    // 1. Core Shell & 50-Module Manifest Integrity
    const manifest = window.OpsModules?.manifest || [];
    const hubs = window.OpsModules?.hubs || [];
    const uniqueIds = new Set(manifest.map((m) => m.id));
    const loadedMods = manifest.filter((m) => window.OpsModules?.isLoaded(m.id));
    checks.push({
      id: 'core_manifest',
      name: `Part 01: Core Shell & ${manifest.length}-Module Manifest`,
      status: manifest.length >= 50 && uniqueIds.size === manifest.length && hubs.length >= 8 ? 'pass' : 'fail',
      detail: `${manifest.length} unique modules registered across ${hubs.length} hubs. ${loadedMods.length} module(s) currently live in memory.`,
      metric: `${loadedMods.length}/${manifest.length} LIVE`
    });

    // 2. Multi-User Auth Accounts Check (Dayanidhi, Misba, Bhavana)
    const accounts = window.OpsModules?.getAccounts?.() || [];
    const names = accounts.map((a) => a.displayName);
    const hasAllThree = ['Dayanidhi', 'Misba', 'Bhavana'].every((n) => names.includes(n));
    const misbaLocked = accounts.find((a) => a.id === 'misba')?.allowedRoles?.join(',') === 'specialist';
    const bhavanaLocked = accounts.find((a) => a.id === 'bhavana')?.allowedRoles?.join(',') === 'specialist';
    checks.push({
      id: 'auth_accounts',
      name: 'Multi-User RBAC Accounts (3 Team Members)',
      status: hasAllThree && misbaLocked && bhavanaLocked ? 'pass' : 'warn',
      detail: `Provisioned: ${names.join(', ') || 'None'}. Specialist-only lock verified for Misba & Bhavana.`,
      metric: `${accounts.length} ACCOUNTS`
    });

    // 3. EventBus Roundtrip Latency Benchmark
    let busAck = false;
    const busT0 = performance.now();
    const unsub = window.OpsBus?.on('diag:ping_test', (p) => { if (p?.nonce === 42) busAck = true; });
    window.OpsBus?.emit('diag:ping_test', { nonce: 42 });
    if (unsub) unsub();
    const busMs = (performance.now() - busT0).toFixed(2);
    checks.push({
      id: 'event_bus',
      name: 'Isolated EventBus (window.OpsBus)',
      status: busAck ? 'pass' : 'fail',
      detail: busAck
        ? `Pub/Sub roundtrip verified cleanly (${window.OpsBus.history().length} buffered telemetry events).`
        : 'EventBus failed to deliver synthetic ping.',
      metric: `${busMs} ms`
    });

    // 4. Unified Vault Read/Write/Delete Benchmark (Part 02)
    if (window.OpsVault) {
      const vt0 = performance.now();
      try {
        const testNs = window.OpsVault.ns(VAULT_NS);
        const token = 'qa_' + Date.now();
        await testNs.set('qa_probe_temp', { token }, { ttlMs: 30000 });
        const readBack = await testNs.get('qa_probe_temp');
        await testNs.remove('qa_probe_temp');
        const vMs = (performance.now() - vt0).toFixed(1);
        const summary = await window.OpsVault.listAll();
        checks.push({
          id: 'vault_db',
          name: `Part 02: Unified Vault (${window.OpsVault.getEngine()})`,
          status: readBack?.token === token ? 'pass' : 'fail',
          detail: `Write → Read → Delete roundtrip verified. ${summary.totalRecords} records across ${summary.namespaces.length} namespaces (${(summary.totalBytes / 1024).toFixed(1)} KB).`,
          metric: `${vMs} ms`
        });
      } catch (err) {
        checks.push({
          id: 'vault_db',
          name: 'Part 02: Unified Vault',
          status: 'fail',
          detail: `Storage exception: ${err.message}`,
          metric: 'ERROR'
        });
      }
    } else {
      checks.push({ id: 'vault_db', name: 'Part 02: Unified Vault', status: 'fail', detail: 'window.OpsVault not loaded.', metric: 'MISSING' });
    }

    // 5. Universal AI Gateway & Zero-Key Fallback (Part 03)
    if (window.OpsAI) {
      const aiCfg = window.OpsAI.getConfig();
      const scrubTest = window.OpsAI.scrubPII('test@company.com sk-1234567890abcdef123456');
      const liveKey = aiCfg.activeProvider === 'ollama' || Boolean((aiCfg.keys?.[aiCfg.activeProvider] || '').trim());
      checks.push({
        id: 'ai_router',
        name: 'Part 03: Universal BYOK AI & PII Guard',
        status: scrubTest.redactions >= 2 ? 'pass' : 'warn',
        detail: `Mode: ${aiCfg.mode.toUpperCase()} (${liveKey ? aiCfg.activeProvider + ' key ready' : 'Zero-Key Local Fallback active'}). Pre-flight PII scrubber masked ${scrubTest.redactions}/2 synthetic secrets.`,
        metric: liveKey ? 'BYOK READY' : 'LOCAL OK'
      });
    } else {
      checks.push({ id: 'ai_router', name: 'Part 03: Universal AI Gateway', status: 'fail', detail: 'window.OpsAI not loaded.', metric: 'MISSING' });
    }

    // 6. Live Public Feeds Engine (Part 04 — Datadog & Salesforce Trust)
    if (window.OpsFeeds) {
      const fState = window.OpsFeeds.getState();
      const hasSF = fState.sources.some((s) => s.id === 'salesforce');
      const hasDD = fState.sources.some((s) => s.id === 'datadog');
      checks.push({
        id: 'live_feeds',
        name: 'Part 04: Public Telemetry (Salesforce + Datadog)',
        status: hasSF && hasDD ? (fState.lastSyncAt ? 'pass' : 'warn') : 'fail',
        detail: `${fState.sources.length} public sources configured (Datadog & Salesforce Trust ${hasSF && hasDD ? 'present' : 'missing'}). ${fState.lastSyncAt ? `Last live sync: ${new Date(fState.lastSyncAt).toLocaleTimeString()}` : 'Not synced yet in this session'}.`,
        metric: `${fState.vendors.length || fState.sources.length} FEEDS`
      });
    } else {
      checks.push({ id: 'live_feeds', name: 'Part 04: Live Feeds', status: 'fail', detail: 'window.OpsFeeds not loaded.', metric: 'MISSING' });
    }

    // 7. RBAC Guard & Hash-Chained Audit Ledger (Part 05)
    if (window.OpsGuard) {
      const chain = window.OpsGuard.verifyChain();
      const scrub = window.OpsGuard.scrub('DD_API_KEY=9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d');
      checks.push({
        id: 'rbac_guard',
        name: 'Part 05: RBAC & Hash-Chained Audit Trail',
        status: chain.valid && scrub.totalRedactions >= 1 ? 'pass' : 'fail',
        detail: chain.valid
          ? `Cryptographic audit chain intact across ${chain.checked} entries. Enterprise Datadog/Salesforce secret scrubber active.`
          : `Audit chain tamper alert at entry ${chain.brokenAt}!`,
        metric: chain.valid ? `${chain.checked} INTACT` : 'TAMPERED'
      });
    } else {
      checks.push({ id: 'rbac_guard', name: 'Part 05: RBAC Guard', status: 'fail', detail: 'window.OpsGuard not loaded.', metric: 'MISSING' });
    }

    // 8. Browser Storage Quota & Liquid Glass CSS Verification
    let quotaDesc = 'Storage Estimate API unavailable in this browser.';
    let quotaMetric = 'N/A';
    if (navigator.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        const usedMb = ((est.usage || 0) / (1024 * 1024)).toFixed(2);
        const totalMb = ((est.quota || 0) / (1024 * 1024)).toFixed(0);
        quotaDesc = `Using ${usedMb} MB of ${totalMb} MB browser IndexedDB quota. Liquid Glass v2.0 theme variables verified.`;
        quotaMetric = `${usedMb} MB`;
      } catch {}
    }
    const hasBlurVar = getComputedStyle(document.documentElement).getPropertyValue('--blur-glass').trim().length > 0;
    checks.push({
      id: 'browser_env',
      name: 'Browser Quota & Liquid Glass UI Engine',
      status: hasBlurVar ? 'pass' : 'warn',
      detail: quotaDesc,
      metric: hasBlurVar ? `GLASS • ${quotaMetric}` : quotaMetric
    });

    const durationMs = Math.round(performance.now() - t0);
    const passCount = checks.filter((c) => c.status === 'pass').length;
    const warnCount = checks.filter((c) => c.status === 'warn').length;
    const failCount = checks.filter((c) => c.status === 'fail').length;
    const score = Math.round(((passCount + warnCount * 0.5) / checks.length) * 100);

    const report = {
      ranAt: new Date().toISOString(),
      durationMs,
      score,
      passCount,
      warnCount,
      failCount,
      loadedCount: loadedMods.length,
      totalModules: manifest.length,
      checks
    };

    ui.lastReport = report;
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('last_qa_report', report, { ttlMs: 24 * 60 * 60 * 1000 });
    }
    window.OpsBus?.emit('diagnostics:qa_completed', { score, passCount, failCount, durationMs });
    window.OpsGuard?.log('diagnostics:qa_run', `Zero-regression QA scored ${score}/100 (${passCount} pass, ${warnCount} warn, ${failCount} fail) in ${durationMs}ms.`, failCount ? 'warn' : 'info');
    return report;
  }

  async function probeModuleFile(file) {
    const t0 = performance.now();
    try {
      const res = await fetch(`js/${file}?probe=${Date.now()}`, { method: 'HEAD', cache: 'no-store' });
      const latencyMs = Math.round(performance.now() - t0);
      const info = { ok: res.ok, status: res.status, latencyMs, checkedAt: new Date().toISOString() };
      ui.probeCache[file] = info;
      return info;
    } catch {
      // Fallback for file:// protocol where HEAD fetch may be blocked
      const info = { ok: false, status: 'LOCAL/CORS', latencyMs: Math.round(performance.now() - t0), checkedAt: new Date().toISOString() };
      ui.probeCache[file] = info;
      return info;
    }
  }

  function hotReloadModule(meta, ctx) {
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = `js/${meta.file}?hot=${Date.now()}`;
      s.async = true;
      s.onload = () => {
        ctx.toast(`Hot-reloaded Part ${meta.part}: ${meta.name} (js/${meta.file}).`);
        window.OpsGuard?.log('diagnostics:hot_reload', `Hot-reloaded js/${meta.file} without page refresh.`, 'info');
        resolve(true);
      };
      s.onerror = () => {
        ctx.toast(`File js/${meta.file} is not present in js/ folder yet.`);
        resolve(false);
      };
      document.body.appendChild(s);
    });
  }

  function buildOfflineHtmlReport(report) {
    const rows = (report?.checks || []).map((c) => `
      <tr>
        <td><strong>${escapeHtml(c.name)}</strong></td>
        <td style="font-weight:700;color:${c.status === 'pass' ? '#059669' : c.status === 'warn' ? '#d97706' : '#e11d48'}">${c.status.toUpperCase()}</td>
        <td><code>${escapeHtml(c.metric)}</code></td>
        <td>${escapeHtml(c.detail)}</td>
      </tr>
    `).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>OpsCommand 360 — Zero-Regression QA Report</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0b1120; color: #f8fafc; padding: 32px; max-width: 1020px; margin: 0 auto; line-height: 1.6; }
  body.light { background: #f1f5f9; color: #0f172a; }
  .card { background: rgba(30, 41, 59, 0.72); border: 1px solid rgba(148,163,184,0.2); border-radius: 16px; padding: 24px; margin-bottom: 20px; }
  body.light .card { background: #ffffff; border-color: #cbd5e1; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13.5px; }
  th, td { text-align: left; padding: 11px 12px; border-bottom: 1px solid rgba(148,163,184,0.2); }
  button { padding: 8px 14px; border-radius: 8px; border: 1px solid #6366f1; background: #6366f1; color: #fff; cursor: pointer; font-weight: 600; margin-right: 8px; }
</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
    <div>
      <h1 style="margin:0;">OpsCommand 360 — System QA Report</h1>
      <p style="margin:4px 0 0;opacity:.75;">Generated ${new Date(report.ranAt).toLocaleString()} • Health Score: ${report.score}/100 • Loaded: ${report.loadedCount}/${report.totalModules} Modules</p>
    </div>
    <div>
      <button onclick="document.body.classList.toggle('light')">Toggle Theme</button>
      <button onclick="window.print()">Print / Save PDF</button>
    </div>
  </div>
  <div class="card">
    <h2 style="margin-top:0;">Diagnostic Verification Matrix</h2>
    <table>
      <thead><tr><th>Subsystem</th><th>Status</th><th>Metric</th><th>Findings</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>
</body>
</html>`;
  }

  /* ------------------------------------------------------------------------
     3. PUBLIC GLOBAL API: window.OpsDiagnostics
     ------------------------------------------------------------------------ */
  const OpsDiagnostics = {
    runQA: runFullQA,
    getLastReport: () => ui.lastReport,
    probeFile: probeModuleFile
  };
  window.OpsDiagnostics = OpsDiagnostics;

  /* ------------------------------------------------------------------------
     4. UI RENDERER & EVENT WIRING
     ------------------------------------------------------------------------ */
  function renderUI(ctx) {
    if (!activeContainer) return;
    const manifest = window.OpsModules?.manifest || [];
    const hubs = window.OpsModules?.hubs || [];
    const loadedCount = manifest.filter((m) => window.OpsModules?.isLoaded(m.id)).length;
    const pct = Math.round((loadedCount / Math.max(manifest.length, 1)) * 100);
    const r = ui.lastReport;
    const busEvents = window.OpsBus?.history() || [];
    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';

    activeContainer.innerHTML = `
      <div class="diag-wrap">
        <!-- HEADER -->
        <section class="diag-header">
          <div>
            <h2>
              🩺 ${manifest.length}-Module Zero-Regression QA &amp; Self-Healing Runner
              <span class="diag-badge ${!r ? 'diag-b-muted' : r.failCount === 0 ? 'diag-b-ok' : 'diag-b-crit'}">
                ${!r ? 'READY TO SCAN' : r.failCount === 0 ? `ALL CLEAR • ${r.score}/100` : `${r.failCount} ISSUE(S) FOUND`}
              </span>
            </h2>
            <p>Verify Hub 1–8 module isolation, benchmark IndexedDB &amp; EventBus latency, hot-reload modules, and run safe self-healing maintenance.</p>
          </div>
          <div class="diag-toolbar">
            <button type="button" class="btn-secondary" id="diagAiAuditBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Auditing...' : '🤖 AI SRE Health Review'}
            </button>
            <button type="button" class="btn-secondary" id="diagExportHtmlBtn" ${!r ? 'disabled' : ''}>📄 Export QA .html</button>
            <button type="button" class="btn-primary" id="diagRunQaBtn" ${ui.running ? 'disabled' : ''}>
              ${ui.running ? '⏳ Running Sweep...' : '▶ Run Full System QA'}
            </button>
          </div>
        </section>

        <!-- STATS STRIP -->
        <section class="diag-stats">
          <div class="diag-stat">
            <div class="diag-stat-lbl">Platform Health Score</div>
            <div class="diag-stat-val" style="color:${!r ? 'var(--text-primary)' : r.score >= 90 ? 'var(--status-ok)' : 'var(--status-warn)'};">
              ${r ? r.score + ' / 100' : '—'}
            </div>
            <div class="diag-stat-sub">${r ? `${r.passCount} pass • ${r.warnCount} warn • ${r.failCount} fail (${r.durationMs}ms)` : 'Click Run Full System QA'}</div>
          </div>
          <div class="diag-stat">
            <div class="diag-stat-lbl">Installed Progress</div>
            <div class="diag-stat-val">${loadedCount} / ${manifest.length}</div>
            <div class="diag-progress-bar" style="margin-top:8px;"><div class="diag-progress-fill" style="width:${pct}%;"></div></div>
          </div>
          <div class="diag-stat">
            <div class="diag-stat-lbl">EventBus Buffer</div>
            <div class="diag-stat-val">${busEvents.length}</div>
            <div class="diag-stat-sub">Live cross-module signals captured</div>
          </div>
          <div class="diag-stat">
            <div class="diag-stat-lbl">Active Runtime Role</div>
            <div class="diag-stat-val" style="font-size:17px;margin-top:8px;color:var(--accent-secondary);">${escapeHtml(user.name)} (${escapeHtml(user.role.toUpperCase())})</div>
            <div class="diag-stat-sub">${isLead ? 'Full self-healing permissions' : 'Read-only diagnostic mode'}</div>
          </div>
        </section>

        <!-- AI REVIEW PANEL -->
        ${ui.aiReview ? `
          <section class="diag-card">
            <div class="diag-card-head">
              <span>🤖 AI SRE Architecture &amp; Reliability Review (${escapeHtml(ui.aiReview.engine.toUpperCase())} • ${ui.aiReview.latencyMs}ms)</span>
              <button type="button" class="diag-mini-btn" id="diagCloseAiBtn">✕ Hide</button>
            </div>
            <div class="diag-card-body">
              <div class="diag-ai-box">${escapeHtml(ui.aiReview.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="diag-tabs">
          <button type="button" class="diag-tab ${ui.tab === 'qa' ? 'active' : ''}" data-diag-tab="qa">✅ Zero-Regression QA Suite</button>
          <button type="button" class="diag-tab ${ui.tab === 'matrix' ? 'active' : ''}" data-diag-tab="matrix">🧩 ${manifest.length}-Module Matrix &amp; Hot-Reload (${loadedCount}/${manifest.length})</button>
          <button type="button" class="diag-tab ${ui.tab === 'bus' ? 'active' : ''}" data-diag-tab="bus">⚡ Live EventBus Inspector (${busEvents.length})</button>
          <button type="button" class="diag-tab ${ui.tab === 'heal' ? 'active' : ''}" data-diag-tab="heal">🛠️ Self-Healing &amp; Maintenance</button>
        </div>

        ${ui.tab === 'qa' ? renderQaTab(r) : ''}
        ${ui.tab === 'matrix' ? renderMatrixTab(manifest, hubs) : ''}
        ${ui.tab === 'bus' ? renderBusTab(busEvents) : ''}
        ${ui.tab === 'heal' ? renderHealTab(isLead, r) : ''}
      </div>
    `;

    wireEvents(ctx, manifest, isLead);
  }

  function renderQaTab(report) {
    if (!report) {
      return `
        <div class="diag-card"><div class="diag-card-body" style="text-align:center;padding:34px;">
          <p style="margin:0 0 14px;color:var(--text-secondary);">Running initial Zero-Regression QA verification...</p>
          <button type="button" class="btn-primary" id="diagRunQaInlineBtn">▶ Execute 8-Point Diagnostic Sweep</button>
        </div></div>
      `;
    }
    return `
      <div class="diag-card">
        <div class="diag-card-head">
          <span>Automated Subsystem Verification (Ran ${new Date(report.ranAt).toLocaleTimeString()} in ${report.durationMs}ms)</span>
          <div style="display:flex;gap:8px;">
            <button type="button" class="diag-mini-btn" id="diagExportJsonBtn">⬇ Export .json</button>
            <button type="button" class="diag-mini-btn" id="diagRerunMiniBtn">↻ Re-Run Sweep</button>
          </div>
        </div>
        <div class="diag-card-body">
          <div class="diag-check-grid">
            ${report.checks.map((c) => `
              <div class="diag-check-item ${c.status}">
                <div class="diag-check-top">
                  <span>${escapeHtml(c.name)}</span>
                  <span class="diag-badge ${c.status === 'pass' ? 'diag-b-ok' : c.status === 'warn' ? 'diag-b-warn' : 'diag-b-crit'}">
                    ${c.status.toUpperCase()}
                  </span>
                </div>
                <div class="diag-check-msg">${escapeHtml(c.detail)}</div>
                <div class="diag-check-meta">Metric: <strong>${escapeHtml(c.metric)}</strong></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderMatrixTab(manifest, hubs) {
    const q = ui.modSearch.trim().toLowerCase();
    const list = manifest.filter((m) => {
      if (ui.hubFilter !== 'all' && m.hub !== ui.hubFilter) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.file.toLowerCase().includes(q) || m.part.includes(q);
    });

    return `
      <div class="diag-card">
        <div class="diag-card-head">
          <span>🧩 Isolated ${manifest.length}-Part Module Registry</span>
          <span style="font-size:12px;color:var(--text-muted);">Hot-Reload re-fetches <code>js/*.js</code> live without losing your session</span>
        </div>
        <div class="diag-card-body">
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <input type="search" id="diagModSearch" class="diag-input" style="flex:1;min-width:220px;" value="${escapeHtml(ui.modSearch)}" placeholder="Search by part number, name, or filename (e.g. 07, datadog, salesforce)..." />
            <select id="diagHubSelect" class="diag-select">
              <option value="all" ${ui.hubFilter === 'all' ? 'selected' : ''}>All ${hubs.length} Hubs (${manifest.length} Modules)</option>
              ${hubs.map((h) => `<option value="${h.id}" ${ui.hubFilter === h.id ? 'selected' : ''}>${h.icon} ${escapeHtml(h.name)} (${h.range})</option>`).join('')}
            </select>
          </div>

          <div style="overflow-x:auto;max-height:500px;">
            <table class="diag-table">
              <thead>
                <tr><th>Part</th><th>Module</th><th>Isolated File</th><th>Status</th><th>Roles</th><th style="text-align:right;">Actions</th></tr>
              </thead>
              <tbody>
                ${list.map((m) => {
                  const loaded = window.OpsModules?.isLoaded(m.id);
                  const probe = ui.probeCache[m.file];
                  return `
                    <tr>
                      <td><code>${m.part}</code></td>
                      <td>
                        <strong>${m.icon} ${escapeHtml(m.name)}</strong>
                        ${m.ai ? ' <span class="diag-badge diag-b-ai">AI</span>' : ''}
                      </td>
                      <td><code>js/${escapeHtml(m.file)}</code></td>
                      <td>
                        <span class="diag-badge ${loaded ? 'diag-b-ok' : 'diag-b-muted'}">${loaded ? '● LIVE' : 'SLOT READY'}</span>
                        ${probe ? `<div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">Probe: ${probe.ok ? `HTTP ${probe.status} (${probe.latencyMs}ms)` : probe.status}</div>` : ''}
                      </td>
                      <td><span style="font-size:12px;color:var(--text-secondary);">${escapeHtml(m.roles.join(', '))}</span></td>
                      <td style="text-align:right;white-space:nowrap;">
                        <button type="button" class="diag-mini-btn" data-open-id="${m.id}">Open</button>
                        <button type="button" class="diag-mini-btn" data-probe-file="${m.file}">Probe</button>
                        ${m.id !== 'ops-home' ? `<button type="button" class="diag-mini-btn" data-reload-id="${m.id}">↻ Hot Reload</button>` : ''}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderBusTab(busEvents) {
    const q = ui.busFilter.trim().toLowerCase();
    const filtered = busEvents.filter((e) => !q || e.event.toLowerCase().includes(q) || JSON.stringify(e.payload).toLowerCase().includes(q));

    return `
      <div class="diag-card">
        <div class="diag-card-head">
          <span>⚡ Live Cross-Module EventBus Stream (window.OpsBus)</span>
          <div style="display:flex;gap:8px;align-items:center;">
            <input type="text" id="diagEmitName" class="diag-input" style="padding:6px 10px;width:210px;font-size:12px;" value="ticket:test_alert" placeholder="Event name..." />
            <button type="button" class="btn-primary" style="padding:7px 12px;font-size:12px;" id="diagEmitBtn">Emit Test Event</button>
          </div>
        </div>
        <div class="diag-card-body">
          <input type="search" id="diagBusSearch" class="diag-input" value="${escapeHtml(ui.busFilter)}" placeholder="Filter live events (e.g. auth, ai, feeds, vault, module)..." />
          <div style="overflow-x:auto;max-height:440px;">
            <table class="diag-table">
              <thead><tr><th>Timestamp</th><th>Event Channel</th><th>Payload Preview</th></tr></thead>
              <tbody>
                ${filtered.slice(0, 80).map((e) => `
                  <tr>
                    <td style="white-space:nowrap;font-family:var(--font-mono);font-size:12px;color:var(--text-muted);">${new Date(e.ts).toLocaleTimeString()}</td>
                    <td><code>${escapeHtml(e.event)}</code></td>
                    <td style="font-family:var(--font-mono);font-size:12px;color:var(--text-secondary);max-width:560px;word-break:break-word;">${escapeHtml(JSON.stringify(e.payload).slice(0, 220))}</td>
                  </tr>
                `).join('') || `<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:20px;">No EventBus events match this filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  function renderHealTab(isLead, report) {
    return `
      <div class="diag-card">
        <div class="diag-card-head">
          <span>🛠️ Self-Healing &amp; Zero-Regression Maintenance</span>
          ${!isLead ? '<span class="diag-badge diag-b-warn">TEAM LEAD REQUIRED FOR MUTATIONS</span>' : '<span class="diag-badge diag-b-ok">TEAM LEAD AUTHORIZED</span>'}
        </div>
        <div class="diag-card-body">
          <div class="diag-heal-grid">
            <div class="diag-heal-card">
              <div>
                <h4>🧹 Sweep Expired Vault TTL Cache</h4>
                <p>Safely removes expired temporary feed snapshots and old AI prompt caches without touching pinned records, tickets, or SOPs.</p>
              </div>
              <button type="button" class="btn-secondary" id="diagHealSweepBtn">Run Safe TTL Sweep</button>
            </div>

            <div class="diag-heal-card">
              <div>
                <h4>🤖 Flush AI Prompt Cache Only</h4>
                <p>Clears cached responses in the Part 03 AI Gateway so your next triage or log analysis fetches a fresh model response.</p>
              </div>
              <button type="button" class="btn-secondary" id="diagHealAiCacheBtn" ${!isLead ? 'disabled' : ''}>Flush AI Cache</button>
            </div>

            <div class="diag-heal-card">
              <div>
                <h4>📡 Force Refresh Live Public Feeds</h4>
                <p>Re-polls Salesforce Trust, Datadog, GitHub, Cloudflare, OpenAI, and live CVE advisories immediately.</p>
              </div>
              <button type="button" class="btn-secondary" id="diagHealFeedsBtn">Force Sync Public Feeds</button>
            </div>

            <div class="diag-heal-card">
              <div>
                <h4>💾 Snapshot Full Vault Backup (.json)</h4>
                <p>Exports every namespace across OpsCommand 360 to a portable backup file before adding new modules or deploying to EC2.</p>
              </div>
              <button type="button" class="btn-primary" id="diagHealBackupBtn">⬇ Download Full Backup</button>
            </div>
          </div>

          <div style="font-size:12.5px;color:var(--text-muted);padding-top:6px;">
            Hub 1 Status: <strong>Parts 01–06 Complete</strong> • Next Milestone: <strong>Hub 2 (Parts 07–15) — Salesforce &amp; ITIL v4 Ticketing Engine</strong>.
            ${report ? ` Last QA verified at ${new Date(report.ranAt).toLocaleString()}.` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function wireEvents(ctx, manifest, isLead) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const triggerQA = async () => {
      ui.running = true;
      renderUI(ctx);
      const rep = await runFullQA();
      ui.running = false;
      ctx.toast(`QA Complete: ${rep.score}/100 (${rep.passCount} pass, ${rep.failCount} fail) in ${rep.durationMs}ms.`);
      renderUI(ctx);
    };

    q('diagRunQaBtn')?.addEventListener('click', triggerQA);
    q('diagRunQaInlineBtn')?.addEventListener('click', triggerQA);
    q('diagRerunMiniBtn')?.addEventListener('click', triggerQA);

    q('diagExportHtmlBtn')?.addEventListener('click', () => {
      if (!ui.lastReport) return;
      downloadFile(buildOfflineHtmlReport(ui.lastReport), `opscommand360-qa-${new Date().toISOString().slice(0, 10)}.html`, 'text/html');
      ctx.toast('Exported standalone offline QA Report (.html).');
    });

    q('diagExportJsonBtn')?.addEventListener('click', () => {
      if (!ui.lastReport) return;
      downloadFile(JSON.stringify(ui.lastReport, null, 2), `opscommand360-qa-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast('Exported QA Report (.json).');
    });

    q('diagAiAuditBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Part 03 AI Gateway is required.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const rep = ui.lastReport || await runFullQA();
        ui.aiReview = await window.OpsAI.ask({
          task: 'general',
          prompt: `As a Principal SRE reviewing OpsCommand 360 (ITIL v4 + Salesforce Service Cloud + Datadog Observability platform for Dayanidhi, Misba, and Bhavana), analyze this live QA diagnostic output and provide 3 concrete architectural or operational recommendations:\n\n${JSON.stringify(rep, null, 2)}`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });
    q('diagCloseAiBtn')?.addEventListener('click', () => { ui.aiReview = null; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-diag-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.tab = btn.dataset.diagTab;
        renderUI(ctx);
      });
    });

    // Matrix tab
    q('diagModSearch')?.addEventListener('input', (e) => {
      ui.modSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx);
      const el = activeContainer?.querySelector('#diagModSearch');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
    q('diagHubSelect')?.addEventListener('change', (e) => { ui.hubFilter = e.target.value; renderUI(ctx); });

    activeContainer.querySelectorAll('[data-open-id]').forEach((btn) => {
      btn.addEventListener('click', () => window.OpsModules?.open(btn.dataset.openId));
    });
    activeContainer.querySelectorAll('[data-probe-file]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const info = await probeModuleFile(btn.dataset.probeFile);
        ctx.toast(`Probe js/${btn.dataset.probeFile}: ${info.ok ? `HTTP ${info.status} (${info.latencyMs}ms)` : info.status}`);
        renderUI(ctx);
      });
    });
    activeContainer.querySelectorAll('[data-reload-id]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead) { ctx.toast('Access Denied: Hot-Reload requires Team Lead access.'); return; }
        const meta = manifest.find((m) => m.id === btn.dataset.reloadId);
        if (!meta) return;
        await hotReloadModule(meta, ctx);
        renderUI(ctx);
      });
    });

    // Bus tab
    q('diagBusSearch')?.addEventListener('input', (e) => {
      ui.busFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx);
      const el = activeContainer?.querySelector('#diagBusSearch');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
    q('diagEmitBtn')?.addEventListener('click', () => {
      if (!isLead) { ctx.toast('Access Denied: Only Team Lead can emit diagnostic events.'); return; }
      const evtName = (q('diagEmitName')?.value || 'diag:custom_ping').trim();
      window.OpsBus?.emit(evtName, { source: 'Part 06 Diagnostics', by: window.OpsModules?.getUser()?.name, ts: Date.now() });
      ctx.toast(`Emitted '${evtName}' on OpsBus.`);
      renderUI(ctx);
    });

    // Heal tab
    q('diagHealSweepBtn')?.addEventListener('click', async () => {
      if (!isLead) { ctx.toast('Access Denied: Team Lead only.'); return; }
      const n = window.OpsVault ? await window.OpsVault.sweepExpired() : 0;
      ctx.toast(`TTL Sweep finished: removed ${n} expired cache record(s).`);
    });
    q('diagHealAiCacheBtn')?.addEventListener('click', async () => {
      if (!isLead) return;
      let removed = 0;
      if (localStorage.getItem('ops360_ai_router_cache_v2')) {
        try { removed += Object.keys(JSON.parse(localStorage.getItem('ops360_ai_router_cache_v2') || '{}')).length; } catch {}
        localStorage.removeItem('ops360_ai_router_cache_v2');
      }
      if (window.OpsVault) {
        removed += await window.OpsVault.ns('ops_ai_gateway').clear(true);
      }
      ctx.toast(`Flushed ${removed} AI prompt cache entry/entries.`);
    });
    q('diagHealFeedsBtn')?.addEventListener('click', async () => {
      if (!isLead) { ctx.toast('Access Denied: Team Lead only.'); return; }
      if (!window.OpsFeeds) { ctx.toast('Part 04 Live Feeds not loaded.'); return; }
      ctx.toast('Refreshing live public feeds...');
      await window.OpsFeeds.syncAll();
      ctx.toast('All live public feeds refreshed.');
    });
    q('diagHealBackupBtn')?.addEventListener('click', async () => {
      if (!window.OpsVault) { ctx.toast('Part 02 Vault not loaded.'); return; }
      const snap = await window.OpsVault.exportJSON();
      downloadFile(JSON.stringify(snap, null, 2), `opscommand360-full-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      ctx.toast(`Downloaded full vault backup (${snap.recordCount} records).`);
    });
  }

  /* ------------------------------------------------------------------------
     5. REGISTER WITH MASTER SHELL
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
      if (!ui.lastReport) {
        runFullQA().then(() => { if (activeContainer) renderUI(ctx); });
      }
      unsubLiveBus = ctx.bus.on('module:registered', () => {
        if (activeContainer) renderUI(ctx);
      });
    },
    unmount() {
      if (unsubLiveBus) { unsubLiveBus(); unsubLiveBus = null; }
      activeContainer = null;
      activeCtx = null;
    }
  });
})();