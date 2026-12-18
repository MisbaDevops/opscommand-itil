/* ==========================================================================
   PART 22: OpsCommand 360 — Kubernetes & Cloud Infra Capacity Watch (Hub 3)
   File: js/obs-k8s-capacity.js
   Exposes: window.OpsInfra (K8s Fleet, HPA Controller, Cloud & FinOps Engine)
   Registers: Auto-matches Part 22 manifest ID (fallback: 'obs-k8s-capacity')
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '22')?.id) ||
    'obs-k8s-capacity';
  const VAULT_NS = 'obs_k8s_capacity';

  /* ------------------------------------------------------------------------
     1. SEEDED K8S NODES, PODS, HPA POLICIES & AWS INFRA RESOURCES
     ------------------------------------------------------------------------ */
  function buildSeedNodes() {
    return [
      {
        id: 'eks-bom-node-01',
        cluster: 'prod-ap-south-1',
        instanceType: 'm6i.2xlarge',
        zone: 'ap-south-1a',
        status: 'PRESSURE',
        cordoned: false,
        cpuPct: 91,
        memPct: 86,
        diskPct: 79,
        podsRunning: 34,
        podsMax: 40,
        monthlyUsd: 282
      },
      {
        id: 'eks-bom-node-02',
        cluster: 'prod-ap-south-1',
        instanceType: 'm6i.2xlarge',
        zone: 'ap-south-1b',
        status: 'PRESSURE',
        cordoned: false,
        cpuPct: 87,
        memPct: 84,
        diskPct: 74,
        podsRunning: 32,
        podsMax: 40,
        monthlyUsd: 282
      },
      {
        id: 'eks-fra-node-01',
        cluster: 'prod-eu-central-1',
        instanceType: 'm6i.xlarge',
        zone: 'eu-central-1a',
        status: 'READY',
        cordoned: false,
        cpuPct: 68,
        memPct: 71,
        diskPct: 62,
        podsRunning: 22,
        podsMax: 30,
        monthlyUsd: 158
      },
      {
        id: 'eks-iad-node-01',
        cluster: 'prod-us-east-1',
        instanceType: 'c6i.xlarge',
        zone: 'us-east-1a',
        status: 'READY',
        cordoned: false,
        cpuPct: 44,
        memPct: 49,
        diskPct: 41,
        podsRunning: 16,
        podsMax: 30,
        monthlyUsd: 134
      }
    ];
  }

  function buildSeedPods() {
    return [
      {
        id: 'wh-disp-7f9b8c-x2k9',
        service: 'svc-webhook-dispatcher',
        cluster: 'prod-ap-south-1',
        node: 'eks-bom-node-01',
        status: 'CrashLoopBackOff',
        restarts: 6,
        cpuMilli: 940,
        cpuLimitMilli: 1000,
        memMi: 2044,
        memLimitMi: 2048,
        lastReason: 'OOMKilled (Exit 137) — HikariCP waiting queue spike on v4.12.3',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822'
      },
      {
        id: 'wh-disp-7f9b8c-m4p1',
        service: 'svc-webhook-dispatcher',
        cluster: 'prod-ap-south-1',
        node: 'eks-bom-node-02',
        status: 'Throttled',
        restarts: 2,
        cpuMilli: 965,
        cpuLimitMilli: 1000,
        memMi: 1860,
        memLimitMi: 2048,
        lastReason: 'CPU CFS throttling > 42% during webhook retry storm',
        linkedCaseId: 'SF-00491822',
        linkedCaseNumber: '00491822'
      },
      {
        id: 'sf-sync-export-9a1d',
        service: 'svc-sf-sync-bridge',
        cluster: 'prod-eu-central-1',
        node: 'eks-fra-node-01',
        status: 'OOMKilled',
        restarts: 4,
        cpuMilli: 520,
        cpuLimitMilli: 1000,
        memMi: 2048,
        memLimitMi: 2048,
        lastReason: 'Heap exhausted at 2048Mi streaming 185k-row UTF-8 CSV export',
        linkedCaseId: '',
        linkedCaseNumber: ''
      },
      {
        id: 'sso-edge-5c82f-k9q2',
        service: 'svc-sso-gateway',
        cluster: 'prod-ap-south-1',
        node: 'eks-bom-node-01',
        status: 'Running',
        restarts: 0,
        cpuMilli: 340,
        cpuLimitMilli: 800,
        memMi: 612,
        memLimitMi: 1024,
        lastReason: 'Healthy container; HTTP 401 caused by Okta NameID config',
        linkedCaseId: 'SF-00491825',
        linkedCaseNumber: '00491825'
      },
      {
        id: 'envoy-edge-ap-01',
        service: 'svc-api-edge',
        cluster: 'prod-ap-south-1',
        node: 'eks-bom-node-02',
        status: 'Running',
        restarts: 0,
        cpuMilli: 420,
        cpuLimitMilli: 1500,
        memMi: 510,
        memLimitMi: 2048,
        lastReason: 'Nominal edge ingress headroom (over-provisioned RAM)',
        linkedCaseId: '',
        linkedCaseNumber: ''
      },
      {
        id: 'bill-worker-4e7a-p3n8',
        service: 'svc-billing-stripe',
        cluster: 'prod-us-east-1',
        node: 'eks-iad-node-01',
        status: 'Running',
        restarts: 0,
        cpuMilli: 185,
        cpuLimitMilli: 1000,
        memMi: 390,
        memLimitMi: 2048,
        lastReason: 'Idle headroom candidate for FinOps right-sizing',
        linkedCaseId: 'SF-00491811',
        linkedCaseNumber: '00491811'
      }
    ];
  }

  function buildSeedHpas() {
    return [
      {
        id: 'HPA-01',
        deployment: 'svc-webhook-dispatcher',
        cluster: 'prod-ap-south-1',
        minReplicas: 4,
        currentReplicas: 8,
        maxReplicas: 8,
        targetCpuPct: 70,
        currentCpuPct: 92,
        memLimitMi: 2048,
        recommendedMemMi: 4096,
        daysToExhaust: 2,
        forecastPts: [48, 54, 61, 66, 74, 82, 91, 96, 99, 100]
      },
      {
        id: 'HPA-02',
        deployment: 'svc-sf-sync-bridge',
        cluster: 'prod-eu-central-1',
        minReplicas: 2,
        currentReplicas: 3,
        maxReplicas: 6,
        targetCpuPct: 75,
        currentCpuPct: 58,
        memLimitMi: 2048,
        recommendedMemMi: 4096,
        daysToExhaust: 6,
        forecastPts: [42, 49, 55, 62, 68, 76, 84, 89, 94, 98]
      },
      {
        id: 'HPA-03',
        deployment: 'svc-sso-gateway',
        cluster: 'prod-ap-south-1',
        minReplicas: 3,
        currentReplicas: 3,
        maxReplicas: 10,
        targetCpuPct: 70,
        currentCpuPct: 48,
        memLimitMi: 1024,
        recommendedMemMi: 1024,
        daysToExhaust: 28,
        forecastPts: [38, 40, 41, 44, 46, 48, 50, 52, 55, 58]
      },
      {
        id: 'HPA-04',
        deployment: 'svc-api-edge',
        cluster: 'prod-ap-south-1',
        minReplicas: 4,
        currentReplicas: 5,
        maxReplicas: 16,
        targetCpuPct: 65,
        currentCpuPct: 41,
        memLimitMi: 2048,
        recommendedMemMi: 1024,
        daysToExhaust: 45,
        forecastPts: [34, 36, 37, 39, 41, 42, 44, 46, 48, 50]
      },
      {
        id: 'HPA-05',
        deployment: 'svc-billing-stripe',
        cluster: 'prod-us-east-1',
        minReplicas: 2,
        currentReplicas: 2,
        maxReplicas: 6,
        targetCpuPct: 75,
        currentCpuPct: 22,
        memLimitMi: 2048,
        recommendedMemMi: 1024,
        daysToExhaust: 90,
        forecastPts: [18, 19, 20, 21, 22, 22, 23, 24, 24, 25]
      }
    ];
  }

  function buildSeedCloudResources() {
    return [
      {
        id: 'rds-pg-primary-bom',
        type: 'AWS RDS PostgreSQL 16',
        service: 'svc-postgres-primary',
        region: 'ap-south-1',
        sku: 'db.r6g.2xlarge',
        primaryMetric: 'Connections',
        usagePct: 88,
        secondaryMetric: 'Storage 812 / 1000 GB (gp3 6000 IOPS)',
        status: 'HOT',
        daysToCap: 4,
        monthlyUsd: 785,
        note: 'High lock contention from svc-webhook-dispatcher; scale max_connections or add PgBouncer.'
      },
      {
        id: 'rds-pg-replica-01',
        type: 'AWS RDS Read Replica',
        service: 'svc-postgres-primary',
        region: 'ap-south-1',
        sku: 'db.r6g.xlarge',
        primaryMetric: 'CPU / Replica Lag',
        usagePct: 48,
        secondaryMetric: 'Lag 14ms • Storage 812 / 1000 GB',
        status: 'HEALTHY',
        daysToCap: 29,
        monthlyUsd: 392,
        note: 'Route heavy CSV export queries here to relieve primary lock wait.'
      },
      {
        id: 'redis-rl-bom-01',
        type: 'AWS ElastiCache Redis 7',
        service: 'svc-api-edge',
        region: 'ap-south-1',
        sku: 'cache.r6g.large',
        primaryMetric: 'Memory Usage',
        usagePct: 64,
        secondaryMetric: 'Frag ratio 1.12 • 0 evictions/min',
        status: 'HEALTHY',
        daysToCap: 42,
        monthlyUsd: 168,
        note: 'Absorbed CloudScale Retail 429 burst cleanly.'
      },
      {
        id: 'ec2-ops-gateway-01',
        type: 'AWS EC2 Linux Host',
        service: 'svc-sf-sync-bridge',
        region: 'ap-south-1',
        sku: 't3.large (2 vCPU / 8 GiB)',
        primaryMetric: 'EBS Root Disk',
        usagePct: 83,
        secondaryMetric: '/var/log rotation needed • 66 / 80 GB',
        status: 'WARN',
        daysToCap: 9,
        monthlyUsd: 64,
        note: 'Logrotate backlog detected in /var/log/opscommand; expand EBS or prune old archives.'
      },
      {
        id: 's3-har-vault-ap',
        type: 'AWS S3 Telemetry Bucket',
        service: 'svc-api-edge',
        region: 'ap-south-1',
        sku: 'Standard + Intelligent-Tiering',
        primaryMetric: 'Lifecycle Budget',
        usagePct: 39,
        secondaryMetric: '1.42 TB stored • 30d Glacier rule active',
        status: 'HEALTHY',
        daysToCap: 120,
        monthlyUsd: 38,
        note: 'PII-scrubbed HAR & trace snapshots archived cleanly.'
      }
    ];
  }

  function buildFinopsRecs() {
    return [
      {
        id: 'FIN-01',
        workload: 'svc-webhook-dispatcher',
        kind: 'SCALE UP (RELIABILITY)',
        currentSpec: 'HPA max=8 • 1000m CPU / 2048Mi RAM',
        targetSpec: 'HPA max=14 • 1500m CPU / 4096Mi RAM',
        monthlyDeltaUsd: +195,
        impact: 'Eliminates CrashLoopBackOff OOMKilled (Exit 137) & HikariCP queue saturation during peak settlement.',
        kubectlPatch: `kubectl -n prod patch deployment svc-webhook-dispatcher --type='strategic' -p '{"spec":{"template":{"spec":{"containers":[{"name":"dispatcher","resources":{"requests":{"cpu":"800m","memory":"2048Mi"},"limits":{"cpu":"1500m","memory":"4096Mi"}}}]}}}}'\nkubectl -n prod patch hpa svc-webhook-dispatcher -p '{"spec":{"maxReplicas":14}}'`
      },
      {
        id: 'FIN-02',
        workload: 'svc-sf-sync-bridge',
        kind: 'MEMORY BUMP (OOM FIX)',
        currentSpec: '1000m CPU / 2048Mi RAM',
        targetSpec: '1000m CPU / 4096Mi RAM + Stream Chunking',
        monthlyDeltaUsd: +68,
        impact: 'Stops Exit 137 container crashes on 185k-row customer CSV exports.',
        kubectlPatch: `kubectl -n prod set resources deployment/svc-sf-sync-bridge --limits=cpu=1000m,memory=4096Mi --requests=cpu=500m,memory=2048Mi`
      },
      {
        id: 'FIN-03',
        workload: 'svc-api-edge',
        kind: 'RIGHT-SIZE (SAVINGS)',
        currentSpec: '5 pods × 1500m CPU / 2048Mi RAM (avg 25% RAM)',
        targetSpec: '5 pods × 1000m CPU / 1024Mi RAM',
        monthlyDeltaUsd: -210,
        impact: 'Reclaims 5.1 GiB unused cluster RAM in prod-ap-south-1 with zero p99 latency impact.',
        kubectlPatch: `kubectl -n prod set resources deployment/svc-api-edge --limits=cpu=1000m,memory=1024Mi --requests=cpu=500m,memory=512Mi`
      },
      {
        id: 'FIN-04',
        workload: 'svc-billing-stripe',
        kind: 'RIGHT-SIZE (SAVINGS)',
        currentSpec: '2 pods × 1000m CPU / 2048Mi RAM (avg 19% CPU)',
        targetSpec: '2 pods × 500m CPU / 1024Mi RAM (Graviton ARM64)',
        monthlyDeltaUsd: -145,
        impact: 'Cuts US-East worker spend by 38% while keeping 3x burst headroom.',
        kubectlPatch: `kubectl -n prod set resources deployment/svc-billing-stripe --limits=cpu=500m,memory=1024Mi --requests=cpu=250m,memory=512Mi`
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let nodes = buildSeedNodes();
  let pods = buildSeedPods();
  let hpas = buildSeedHpas();
  let cloudResources = buildSeedCloudResources();
  const finopsRecs = buildFinopsRecs();

  const ui = {
    tab: 'pods', // 'pods' | 'hpa' | 'cloud' | 'finops'
    clusterFilter: 'all',
    podSearch: '',
    selectedHpaId: 'HPA-01',
    selectedFinId: 'FIN-01',
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (k8s- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('k8s-styles')) return;
    const style = document.createElement('style');
    style.id = 'k8s-styles';
    style.textContent = `
      .k8s-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .k8s-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .k8s-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .k8s-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .k8s-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .k8s-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .k8s-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .k8s-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .k8s-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .k8s-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .k8s-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .k8s-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .k8s-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .k8s-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .k8s-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .k8s-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .k8s-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .k8s-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .k8s-node-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(295px, 1fr)); gap: 14px; }
      .k8s-node-box {
        padding: 16px 18px; border-radius: 15px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        display: flex; flex-direction: column; gap: 10px; flex-shrink: 0;
      }
      .k8s-node-box.st-PRESSURE { border-left-color: var(--status-crit); }
      .k8s-node-box.st-CORDONED { border-left-color: var(--status-warn); opacity: 0.85; }

      .k8s-hpa-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 15px; }
      .k8s-hpa-card {
        padding: 18px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); border-left: 4px solid var(--status-ok);
        display: flex; flex-direction: column; gap: 11px; cursor: pointer; flex-shrink: 0;
        transition: transform 180ms var(--ease-spring), border-color 150ms ease;
      }
      .k8s-hpa-card:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .k8s-hpa-card.selected { box-shadow: var(--shadow-md), 0 0 0 2px rgba(14, 165, 233, 0.30); }
      .k8s-hpa-card.at-cap { border-left-color: var(--status-crit); }

      .k8s-split { display: grid; grid-template-columns: 1.05fr 0.95fr; gap: 18px; align-items: start; }

      .k8s-bar-track { height: 7px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .k8s-bar-fill { height: 100%; border-radius: 999px; transition: width 320ms var(--ease-spring); }

      .k8s-svg { width: 100%; height: 148px; display: block; overflow: visible; }

      .k8s-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .k8s-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .k8s-table th {
        text-align: left; padding: 11px 13px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .k8s-table td { padding: 11px 13px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .k8s-table tbody tr:hover td { background: var(--bg-hover); }

      .k8s-input, .k8s-select {
        width: 100%; padding: 8px 12px; border-radius: 10px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .k8s-input:focus, .k8s-select:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .k8s-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.6; white-space: pre-wrap; word-break: break-word;
        max-height: 300px; overflow-y: auto;
      }

      .k8s-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .k8s-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .k8s-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .k8s-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .k8s-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .k8s-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .k8s-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .k8s-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .k8s-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .k8s-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      @media (max-width: 960px) {
        .k8s-split { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .k8s-wrap { gap: 14px; }
        .k8s-header { padding: 16px; }
        .k8s-header h2 { font-size: 17px; }
        .k8s-toolbar { width: 100%; }
        .k8s-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .k8s-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .k8s-stat { padding: 13px 14px; }
        .k8s-stat-val { font-size: 20px; }
        .k8s-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .k8s-tabs::-webkit-scrollbar { display: none; }
        .k8s-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .k8s-node-grid, .k8s-hpa-grid { grid-template-columns: 1fr; }
        .k8s-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. PERSISTENCE, FORECAST SVG & GLOBAL API: window.OpsInfra
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function barColor(pct) {
    if (pct >= 85) return 'var(--status-crit)';
    if (pct >= 70) return 'var(--status-warn)';
    return 'var(--status-ok)';
  }

  function buildForecastSvg(hpa) {
    const pts = hpa?.forecastPts || [40, 50, 60];
    const w = 520;
    const h = 142;
    const padT = 14;
    const padB = 20;
    const plotH = h - padT - padB;
    const isUrgent = hpa.daysToExhaust <= 7;
    const col = isUrgent ? '#f43f5e' : hpa.daysToExhaust <= 21 ? '#f59e0b' : '#10b981';

    const coords = pts.map((v, i) => {
      const x = pts.length > 1 ? (i / (pts.length - 1)) * w : w / 2;
      const y = padT + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    });

    const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x},${y}`).join(' ');
    const areaD = `${lineD} L${w},${padT + plotH} L0,${padT + plotH} Z`;
    const capY = Number((padT + plotH - 0.85 * plotH).toFixed(1));
    const last = coords[coords.length - 1] || [w, padT];
    const gid = 'k8sG_' + Math.random().toString(36).slice(2, 7);

    return `
      <svg class="k8s-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${col}" stop-opacity="0.34" />
            <stop offset="100%" stop-color="${col}" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        <line x1="0" y1="${capY}" x2="${w}" y2="${capY}" stroke="#f43f5e" stroke-opacity="0.7" stroke-dasharray="5 4" />
        <text x="6" y="${capY - 4}" fill="#f43f5e" font-size="10" font-family="monospace" font-weight="700">85% Saturation Ceiling</text>
        <line x1="0" y1="${padT + plotH}" x2="${w}" y2="${padT + plotH}" stroke="currentColor" stroke-opacity="0.16" />
        <path d="${areaD}" fill="url(#${gid})" />
        <path d="${lineD}" fill="none" stroke="${col}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${last[0]}" cy="${last[1]}" r="4.5" fill="${col}" stroke="#ffffff" stroke-width="1.7" />
      </svg>
    `;
  }

  function buildHpaYaml(hpa) {
    return `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: ${hpa.deployment}-hpa
  namespace: prod
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ${hpa.deployment}
  minReplicas: ${hpa.minReplicas}
  maxReplicas: ${hpa.maxReplicas}
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: ${hpa.targetCpuPct}`;
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('k8s_state_v1');
        if (saved && Array.isArray(saved.nodes) && saved.nodes.length) {
          nodes = saved.nodes;
          pods = saved.pods || pods;
          hpas = saved.hpas || hpas;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('k8s_state_v1', { nodes, pods, hpas }, { pinned: true });
    }
    window.OpsBus?.emit('obs:infra_updated', {
      hotNodes: nodes.filter((n) => n.cpuPct >= 85 || n.memPct >= 85).length,
      unhealthyPods: pods.filter((p) => p.status !== 'Running').length
    });
  }

  function ensureTicketsEngine() {
    if (window.OpsTickets) return Promise.resolve(true);
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'js/itil-ticket-queue.js';
      s.async = true;
      s.onload = () => resolve(Boolean(window.OpsTickets));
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

  const OpsInfra = {
    async ready() { await hydrate(); return { nodes, pods, hpas, cloudResources }; },
    listNodes: () => nodes.slice(),
    listPods: () => pods.slice(),
    listHpas: () => hpas.slice(),
    listCloud: () => cloudResources.slice()
  };
  window.OpsInfra = OpsInfra;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const hotNodes = nodes.filter((n) => n.cpuPct >= 85 || n.memPct >= 85 || n.diskPct >= 85).length;
    const crashingPods = pods.filter((p) => p.status === 'CrashLoopBackOff' || p.status === 'OOMKilled').length;
    const atCapHpas = hpas.filter((h) => h.currentReplicas >= h.maxReplicas).length;
    const totalMonthlyUsd =
      nodes.reduce((a, b) => a + b.monthlyUsd, 0) +
      cloudResources.reduce((a, b) => a + b.monthlyUsd, 0);
    const grossSavings = finopsRecs.filter((r) => r.monthlyDeltaUsd < 0).reduce((a, b) => a + Math.abs(b.monthlyDeltaUsd), 0);

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isReadOnly = window.OpsGuard ? !window.OpsGuard.can('ticket:edit') : user.role === 'exec';

    activeContainer.innerHTML = `
      <div class="k8s-wrap">
        <!-- HEADER -->
        <section class="k8s-header">
          <div>
            <h2>
              ☸️ Kubernetes &amp; Cloud Infra Capacity Watch
              <span class="k8s-badge ${crashingPods || hotNodes ? 'k8s-b-crit' : 'k8s-b-ok'}">
                ${crashingPods ? `🚨 ${crashingPods} OOM / CRASHING POD(S)` : hotNodes ? `⚠️ ${hotNodes} HOT NODE(S)` : '✓ FLEET CAPACITY NOMINAL'}
              </span>
            </h2>
            <p>Live EKS cluster node saturation, OOMKilled pod remediation, HPA autoscaling ceilings, AWS RDS/EC2 capacity, and FinOps right-sizing YAML.</p>
          </div>
          <div class="k8s-toolbar">
            <button type="button" class="btn-secondary" id="k8sSyncDdBtn">🔄 Sync Part 16 Signals</button>
            <button type="button" class="btn-secondary" id="k8sExportCsvBtn">⬇ Export Capacity .csv</button>
            <button type="button" class="btn-primary" id="k8sAiBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Forecasting...' : '🤖 AI Capacity &amp; FinOps Brief'}
            </button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="k8s-stats">
          <div class="k8s-stat">
            <div class="k8s-stat-lbl">K8s Nodes Under Pressure</div>
            <div class="k8s-stat-val" style="color:${hotNodes ? 'var(--status-crit)' : 'var(--status-ok)'};">${hotNodes} / ${nodes.length}</div>
            <div class="k8s-stat-sub">Threshold: ≥ 85% CPU, Mem, or Disk</div>
          </div>
          <div class="k8s-stat">
            <div class="k8s-stat-lbl">Unhealthy / OOM Pods</div>
            <div class="k8s-stat-val" style="color:${crashingPods ? 'var(--status-crit)' : 'var(--status-ok)'};">${crashingPods}</div>
            <div class="k8s-stat-sub">${pods.reduce((a, b) => a + b.restarts, 0)} total restarts • ${atCapHpas} HPA at max cap</div>
          </div>
          <div class="k8s-stat">
            <div class="k8s-stat-lbl">Nearest Capacity Ceiling</div>
            <div class="k8s-stat-val" style="color:var(--status-warn);">${(() => {
              const horizonDays = [...hpas.map((h) => Number(h.daysToExhaust)), ...cloudResources.map((c) => Number(c.daysToCap))].filter((n) => Number.isFinite(n));
              return horizonDays.length ? `${Math.min(...horizonDays)} days` : 'N/A';
            })()}</div>
            <div class="k8s-stat-sub">svc-webhook-dispatcher HPA &amp; RDS conn</div>
          </div>
          <div class="k8s-stat">
            <div class="k8s-stat-lbl">Monthly Cloud Run-Rate</div>
            <div class="k8s-stat-val" style="color:var(--accent-primary);">$${totalMonthlyUsd.toLocaleString()}</div>
            <div class="k8s-stat-sub">Up to <strong>$${grossSavings}/mo</strong> right-size savings</div>
          </div>
        </section>

        <!-- AI CAPACITY BRIEF -->
        ${ui.aiBrief ? `
          <section class="k8s-card">
            <div class="k8s-card-head">
              <span>🤖 AI SRE Capacity Forecast &amp; FinOps Recommendation <span class="k8s-badge k8s-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="k8s-mini-btn" id="k8sCopyAiBtn">📋 Copy</button>
                <button type="button" class="k8s-mini-btn" id="k8sCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="k8s-card-body">
              <div class="k8s-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="k8s-tabs">
          <button type="button" class="k8s-tab ${ui.tab === 'pods' ? 'active' : ''}" data-k8s-tab="pods">☸️ Nodes &amp; Pods (${pods.length})</button>
          <button type="button" class="k8s-tab ${ui.tab === 'hpa' ? 'active' : ''}" data-k8s-tab="hpa">📈 HPA &amp; Forecast (${atCapHpas} At Cap)</button>
          <button type="button" class="k8s-tab ${ui.tab === 'cloud' ? 'active' : ''}" data-k8s-tab="cloud">☁️ AWS EC2 / RDS / Disk (${cloudResources.length})</button>
          <button type="button" class="k8s-tab ${ui.tab === 'finops' ? 'active' : ''}" data-k8s-tab="finops">💰 FinOps &amp; kubectl YAML</button>
        </div>

        ${ui.tab === 'pods' ? renderPodsTab(isReadOnly) : ''}
        ${ui.tab === 'hpa' ? renderHpaTab(isReadOnly) : ''}
        ${ui.tab === 'cloud' ? renderCloudTab() : ''}
        ${ui.tab === 'finops' ? renderFinopsTab() : ''}
      </div>
    `;

    wireEvents(ctx, user, isReadOnly);
  }

  function renderPodsTab(isReadOnly) {
    const clusters = ['all', 'prod-ap-south-1', 'prod-eu-central-1', 'prod-us-east-1'];
    const visNodes = nodes.filter((n) => ui.clusterFilter === 'all' || n.cluster === ui.clusterFilter);
    const q = ui.podSearch.trim().toLowerCase();
    const visPods = pods.filter((p) => {
      if (ui.clusterFilter !== 'all' && p.cluster !== ui.clusterFilter) return false;
      if (!q) return true;
      return `${p.id} ${p.service} ${p.status} ${p.node} ${p.lastReason}`.toLowerCase().includes(q);
    });

    return `
      <!-- CLUSTER NODES -->
      <section class="k8s-card">
        <div class="k8s-card-head">
          <span>🖥️ EKS Worker Node Fleet (${visNodes.length})</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${clusters.map((cl) => `
              <button type="button" class="k8s-mini-btn" data-cl-filter="${cl}"
                style="${ui.clusterFilter === cl ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}">
                ${cl === 'all' ? 'All Clusters' : cl}
              </button>
            `).join('')}
            <button type="button" class="k8s-mini-btn" id="k8sResetBtn">↺ Reset</button>
          </div>
        </div>
        <div class="k8s-card-body">
          <div class="k8s-node-grid">
            ${visNodes.map((n) => {
              const effSt = n.cordoned ? 'CORDONED' : (n.cpuPct >= 85 || n.memPct >= 85 ? 'PRESSURE' : 'READY');
              const bCls = effSt === 'PRESSURE' ? 'k8s-b-crit' : effSt === 'CORDONED' ? 'k8s-b-warn' : 'k8s-b-ok';
              return `
                <div class="k8s-node-box st-${effSt}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <strong style="font-family:var(--font-mono);font-size:13px;">${escapeHtml(n.id)}</strong>
                    <span class="k8s-badge ${bCls}">${effSt}</span>
                  </div>
                  <div style="font-size:11.5px;color:var(--text-muted);">
                    ${escapeHtml(n.cluster)} &bull; <code>${escapeHtml(n.instanceType)}</code> &bull; ${n.podsRunning}/${n.podsMax} pods
                  </div>
                  ${[['CPU', n.cpuPct], ['Memory', n.memPct], ['Disk', n.diskPct]].map(([lbl, pct]) => `
                    <div>
                      <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
                        <span style="color:var(--text-secondary);">${lbl}</span>
                        <strong style="font-family:var(--font-mono);">${pct}%</strong>
                      </div>
                      <div class="k8s-bar-track"><div class="k8s-bar-fill" style="width:${pct}%;background:${barColor(pct)};"></div></div>
                    </div>
                  `).join('')}
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-top:4px;">
                    <span style="font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);">$${n.monthlyUsd}/mo</span>
                    ${!isReadOnly ? `
                      <button type="button" class="k8s-mini-btn" style="padding:4px 9px;font-size:11px;" data-cordon-node="${escapeHtml(n.id)}">
                        ${n.cordoned ? '▶ Uncordon Node' : '🚧 Cordon Node'}
                      </button>
                    ` : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- POD WORKLOAD TABLE -->
      <section class="k8s-card">
        <div class="k8s-card-head">
          <span>📦 Pod Health &amp; OOM Diagnostics (${visPods.length})</span>
          <input type="search" id="k8sPodSearch" class="k8s-input" style="width:auto;min-width:240px;padding:6px 11px;font-size:12px;" value="${escapeHtml(ui.podSearch)}" placeholder="Filter pod, service, OOMKilled..." />
        </div>
        <div class="k8s-card-body">
          <div class="k8s-table-wrap">
            <table class="k8s-table">
              <thead>
                <tr><th>Pod &amp; Service</th><th>Status &amp; Restarts</th><th>CPU / Limit</th><th>Memory / Limit</th><th>Diagnostic Signal</th><th style="text-align:right;">Actions</th></tr>
              </thead>
              <tbody>
                ${visPods.map((p) => {
                  const cpuPct = Math.min(100, Math.round((p.cpuMilli / p.cpuLimitMilli) * 100));
                  const memPct = Math.min(100, Math.round((p.memMi / p.memLimitMi) * 100));
                  const stCls = p.status === 'Running' ? 'k8s-b-ok' : p.status === 'Throttled' ? 'k8s-b-warn' : 'k8s-b-crit';
                  return `
                    <tr>
                      <td style="white-space:nowrap;">
                        <strong style="font-family:var(--font-mono);font-size:12px;">${escapeHtml(p.id)}</strong><br/>
                        <span style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(p.service)}</span>
                        <span style="font-size:10.5px;color:var(--text-muted);"> • ${escapeHtml(p.node)}</span>
                      </td>
                      <td style="white-space:nowrap;">
                        <span class="k8s-badge ${stCls}">${escapeHtml(p.status)}</span><br/>
                        <span style="font-size:11px;color:${p.restarts ? 'var(--status-crit)' : 'var(--text-muted)'};font-family:var(--font-mono);">${p.restarts} restart(s)</span>
                      </td>
                      <td style="min-width:110px;font-family:var(--font-mono);font-size:11.5px;">
                        ${p.cpuMilli}m / ${p.cpuLimitMilli}m
                        <div class="k8s-bar-track" style="margin-top:4px;"><div class="k8s-bar-fill" style="width:${cpuPct}%;background:${barColor(cpuPct)};"></div></div>
                      </td>
                      <td style="min-width:120px;font-family:var(--font-mono);font-size:11.5px;">
                        ${p.memMi} / ${p.memLimitMi}Mi
                        <div class="k8s-bar-track" style="margin-top:4px;"><div class="k8s-bar-fill" style="width:${memPct}%;background:${barColor(memPct)};"></div></div>
                      </td>
                      <td style="font-size:12px;color:var(--text-secondary);max-width:260px;">${escapeHtml(p.lastReason)}</td>
                      <td style="text-align:right;white-space:nowrap;">
                        ${!isReadOnly ? `<button type="button" class="k8s-mini-btn" style="padding:4px 8px;font-size:11px;" data-restart-pod="${escapeHtml(p.id)}" title="Simulate rolling pod restart">↻ Restart</button>` : ''}
                        ${p.linkedCaseId ? `<button type="button" class="k8s-mini-btn" style="padding:4px 8px;font-size:11px;" data-open-case="${escapeHtml(p.linkedCaseId)}">🔎 #${escapeHtml(p.linkedCaseNumber)}</button>` : ''}
                        ${!isReadOnly && p.status !== 'Running' ? `<button type="button" class="btn-primary" style="padding:4px 9px;font-size:11px;" data-spawn-pod-case="${escapeHtml(p.id)}">🎫 Case</button>` : ''}
                      </td>
                    </tr>
                  `;
                }).join('') || `<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">No pods match your filter.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderHpaTab(isReadOnly) {
    const selHpa = hpas.find((h) => h.id === ui.selectedHpaId) || hpas[0];
    return `
      <!-- FOCUSED FORECAST & LIVE YAML -->
      ${selHpa ? `
        <section class="k8s-card">
          <div class="k8s-card-head">
            <span>
              📈 30-Day Saturation Forecast — <strong>${escapeHtml(selHpa.deployment)}</strong>
              <span class="k8s-badge ${selHpa.currentReplicas >= selHpa.maxReplicas ? 'k8s-b-crit' : 'k8s-b-ok'}" style="margin-left:6px;">
                ${selHpa.currentReplicas >= selHpa.maxReplicas ? 'AT MAX CAP' : `${selHpa.currentReplicas}/${selHpa.maxReplicas} REPLICAS`}
              </span>
            </span>
            <button type="button" class="k8s-mini-btn" id="k8sCopyHpaYamlBtn">📋 Copy HPA YAML</button>
          </div>
          <div class="k8s-card-body">
            <div class="k8s-split">
              <div>
                ${buildForecastSvg(selHpa)}
                <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-muted);font-family:var(--font-mono);margin-top:6px;">
                  <span>Today (${selHpa.currentCpuPct}% CPU)</span>
                  <span>Projected Exhaustion: <strong style="color:${selHpa.daysToExhaust <= 7 ? 'var(--status-crit)' : 'var(--status-ok)'};">${selHpa.daysToExhaust} day(s)</strong></span>
                  <span>+30 Days</span>
                </div>
              </div>
              <div class="k8s-code-box" style="max-height:190px;">${escapeHtml(buildHpaYaml(selHpa))}</div>
            </div>
          </div>
        </section>
      ` : ''}

      <!-- HPA DEPLOYMENT CARDS -->
      <div class="k8s-hpa-grid">
        ${hpas.map((h) => {
          const atCap = h.currentReplicas >= h.maxReplicas;
          const isSel = selHpa && h.id === selHpa.id;
          return `
            <article class="k8s-hpa-card ${atCap ? 'at-cap' : ''} ${isSel ? 'selected' : ''}" data-pick-hpa="${escapeHtml(h.id)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div>
                  <strong style="font-size:14.5px;">${escapeHtml(h.deployment)}</strong>
                  <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(h.cluster)} • Target CPU ${h.targetCpuPct}%</div>
                </div>
                <span class="k8s-badge ${atCap ? 'k8s-b-crit' : 'k8s-b-ok'}">${atCap ? 'AT MAX CAP' : 'AUTOSCALING'}</span>
              </div>

              <div>
                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                  <span>Replicas: <strong>${h.currentReplicas}</strong> (min ${h.minReplicas} / max ${h.maxReplicas})</span>
                  <span style="font-family:var(--font-mono);color:${h.currentCpuPct >= 80 ? 'var(--status-crit)' : 'var(--text-secondary)'};">CPU ${h.currentCpuPct}%</span>
                </div>
                <div class="k8s-bar-track"><div class="k8s-bar-fill" style="width:${Math.round((h.currentReplicas / Math.max(1, h.maxReplicas)) * 100)}%;background:${atCap ? 'var(--status-crit)' : 'var(--accent-primary)'};"></div></div>
              </div>

              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--border-subtle);">
                <span style="font-size:11.5px;color:var(--text-muted);">Max Ceiling:</span>
                <input type="number" min="2" max="40" class="k8s-input" style="width:78px;padding:5px 8px;" data-hpa-max-inp="${escapeHtml(h.id)}" value="${h.maxReplicas}" ${isReadOnly ? 'readonly' : ''} />
                <button type="button" class="k8s-mini-btn" data-save-hpa="${escapeHtml(h.id)}" ${isReadOnly ? 'disabled' : ''}>💾 Update Ceiling</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderCloudTab() {
    return `
      <section class="k8s-card">
        <div class="k8s-card-head">
          <span>☁️ AWS Compute, RDS Database, Redis &amp; EBS Capacity Matrix</span>
          <div style="display:flex;gap:6px;">
            <button type="button" class="k8s-mini-btn" id="k8sJumpDdBtn">🐶 Open Part 16 Signals</button>
            <button type="button" class="k8s-mini-btn" id="k8sJumpApmBtn">🔥 Open Part 18 APM</button>
          </div>
        </div>
        <div class="k8s-card-body">
          <div class="k8s-table-wrap">
            <table class="k8s-table">
              <thead>
                <tr><th>Resource &amp; SKU</th><th>Status</th><th>Primary Saturation</th><th>Secondary Telemetry</th><th>Days to Cap</th><th>Spend</th></tr>
              </thead>
              <tbody>
                ${cloudResources.map((r) => {
                  const stCls = r.status === 'HOT' ? 'k8s-b-crit' : r.status === 'WARN' ? 'k8s-b-warn' : 'k8s-b-ok';
                  return `
                    <tr>
                      <td>
                        <strong style="font-family:var(--font-mono);">${escapeHtml(r.id)}</strong><br/>
                        <span style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(r.type)}</span>
                        <span style="font-size:11px;color:var(--text-muted);"> • ${escapeHtml(r.sku)}</span>
                      </td>
                      <td><span class="k8s-badge ${stCls}">${escapeHtml(r.status)}</span></td>
                      <td style="min-width:150px;">
                        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px;">
                          <span>${escapeHtml(r.primaryMetric)}</span><strong style="font-family:var(--font-mono);">${r.usagePct}%</strong>
                        </div>
                        <div class="k8s-bar-track"><div class="k8s-bar-fill" style="width:${r.usagePct}%;background:${barColor(r.usagePct)};"></div></div>
                      </td>
                      <td style="font-size:12px;color:var(--text-secondary);max-width:270px;">
                        <div>${escapeHtml(r.secondaryMetric)}</div>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(r.note)}</div>
                      </td>
                      <td style="font-family:var(--font-mono);font-weight:700;color:${r.daysToCap <= 10 ? 'var(--status-crit)' : 'var(--text-primary)'};">${r.daysToCap}d</td>
                      <td style="font-family:var(--font-mono);white-space:nowrap;">$${r.monthlyUsd}/mo</td>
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

  function renderFinopsTab() {
    const sel = finopsRecs.find((r) => r.id === ui.selectedFinId) || finopsRecs[0];
    const netDelta = finopsRecs.reduce((a, b) => a + b.monthlyDeltaUsd, 0);

    return `
      <div class="k8s-split">
        <section class="k8s-card">
          <div class="k8s-card-head">
            <span>💰 FinOps Right-Sizing &amp; OOM Hardening Queue</span>
            <span class="k8s-badge ${netDelta <= 0 ? 'k8s-b-ok' : 'k8s-b-warn'}">
              Net Monthly Impact: ${netDelta <= 0 ? `-$${Math.abs(netDelta)}/mo` : `+$${netDelta}/mo`}
            </span>
          </div>
          <div class="k8s-card-body" style="gap:10px;">
            ${finopsRecs.map((r) => {
              const isSaving = r.monthlyDeltaUsd < 0;
              const isSel = sel && sel.id === r.id;
              return `
                <div style="padding:13px 15px;border-radius:13px;background:var(--bg-elevated);border:1px solid ${isSel ? 'var(--accent-primary)' : 'var(--border-subtle)'};cursor:pointer;display:flex;flex-direction:column;gap:6px;" data-pick-fin="${escapeHtml(r.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
                    <div style="display:flex;gap:6px;align-items:center;">
                      <strong>${escapeHtml(r.workload)}</strong>
                      <span class="k8s-badge ${isSaving ? 'k8s-b-ok' : 'k8s-b-crit'}">${escapeHtml(r.kind)}</span>
                    </div>
                    <strong style="font-family:var(--font-mono);color:${isSaving ? 'var(--status-ok)' : 'var(--status-warn)'};">
                      ${isSaving ? `-$${Math.abs(r.monthlyDeltaUsd)}/mo` : `+$${r.monthlyDeltaUsd}/mo`}
                    </strong>
                  </div>
                  <div style="font-family:var(--font-mono);font-size:11.5px;color:var(--text-muted);">
                    ${escapeHtml(r.currentSpec)} → <strong style="color:var(--text-primary);">${escapeHtml(r.targetSpec)}</strong>
                  </div>
                  <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(r.impact)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="k8s-card">
          <div class="k8s-card-head">
            <span>⌨️ Ready-to-Run <code>kubectl</code> Patch — ${escapeHtml(sel?.workload || '')}</span>
            <button type="button" class="k8s-mini-btn" id="k8sCopyPatchBtn">📋 Copy Command</button>
          </div>
          <div class="k8s-card-body">
            <p style="margin:0;font-size:12.5px;color:var(--text-secondary);">
              Verify in staging or attach directly to an L3 Jira/Change ticket before running against production EKS clusters.
            </p>
            <div class="k8s-code-box" style="min-height:210px;">${escapeHtml(sel?.kubectlPatch || '')}</div>
          </div>
        </section>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, user, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    const canTune = window.OpsGuard ? window.OpsGuard.can('datadog:tune_alerts') : user.role === 'lead';

    // Sub-tabs
    activeContainer.querySelectorAll('[data-k8s-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.k8sTab; renderUI(ctx); });
    });

    // Header Actions
    q('k8sSyncDdBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Sync K8s Saturation from Datadog'))) return;
      const ddSvcs = window.OpsDatadog?.listServices?.() || [];
      if (!ddSvcs.length) {
        ctx.toast('Open Part 16 Datadog Golden Signals first to sync live saturation.');
        return;
      }
      const wh = ddSvcs.find((s) => s.id === 'svc-webhook-dispatcher');
      if (wh) {
        const satArr = wh.series?.saturation;
        const rawSat = Array.isArray(satArr) && satArr.length ? Number(satArr[satArr.length - 1]) : NaN;
        if (!Number.isFinite(rawSat)) {
          ctx.toast('Part 16 Datadog saturation signal is unavailable (non-numeric).', 3200);
          return;
        }
        const sat = Math.max(0, Math.round(rawSat));
        const bom01 = nodes.find((n) => n.id === 'eks-bom-node-01');
        if (bom01) bom01.cpuPct = Math.min(99, sat);
        const h1 = hpas.find((h) => h.id === 'HPA-01');
        if (h1) h1.currentCpuPct = Math.min(99, sat);
      }
      await persist();
      ctx.toast('Synced live node & HPA saturation metrics from Part 16 Datadog.');
      renderUI(ctx);
    });

    q('k8sExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Type,ID,Cluster/Region,Service,Status,Primary Usage,Monthly USD\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = [
        ...nodes.map((n) => ['K8s Node', n.id, n.cluster, n.instanceType, n.cordoned ? 'CORDONED' : n.status, `CPU ${n.cpuPct}% / Mem ${n.memPct}%`, n.monthlyUsd]),
        ...cloudResources.map((c) => [c.type, c.id, c.region, c.service, c.status, `${c.primaryMetric} ${c.usagePct}%`, c.monthlyUsd])
      ].map((r) => r.map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-k8s-capacity-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast('Exported K8s & AWS infra capacity report (.csv).');
    });

    q('k8sAiBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const podLines = pods.filter((p) => p.status !== 'Running').map((p) => `${p.id} [${p.status}, ${p.restarts} restarts] ${p.memMi}/${p.memLimitMi}Mi — ${p.lastReason}`).join('\n');
        const hpaLines = hpas.map((h) => `${h.deployment}: ${h.currentReplicas}/${h.maxReplicas} pods, CPU ${h.currentCpuPct}%, exhaust in ${h.daysToExhaust}d`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'log_analysis',
          prompt: `Act as a Staff Cloud Infrastructure & FinOps Engineer advising Team Lead Dayanidhi.\n\nUNHEALTHY PODS:\n${podLines || 'None'}\n\nHPA HEADROOM:\n${hpaLines}\n\nProvide: (1) Immediate Stabilization Plan (OOMKilled & HPA ceilings), (2) RDS Primary Connection Relief Step, and (3) Net-Zero-Cost FinOps Tradeoff Summary.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('k8sCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI Capacity & FinOps Brief.');
    });
    q('k8sCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Nodes & Pods Tab
    activeContainer.querySelectorAll('[data-cl-filter]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.clusterFilter = btn.dataset.clFilter; renderUI(ctx); });
    });

    q('k8sResetBtn')?.addEventListener('click', async () => {
      if (!canTune || (window.OpsGuard && !window.OpsGuard.guardAction('datadog:tune_alerts', 'Restore Demo K8s Capacity State'))) return;
      nodes = buildSeedNodes();
      pods = buildSeedPods();
      hpas = buildSeedHpas();
      await persist();
      ctx.toast('Restored default K8s cluster & HPA telemetry.');
      renderUI(ctx);
    });

    q('k8sPodSearch')?.addEventListener('input', (e) => {
      ui.podSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#k8sPodSearch');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });

    activeContainer.querySelectorAll('[data-cordon-node]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Cordon/Uncordon K8s Node'))) return;
        const n = nodes.find((x) => x.id === btn.dataset.cordonNode);
        if (!n) return;
        n.cordoned = !n.cordoned;
        await persist();
        window.OpsGuard?.log('infra:node_cordon', `${user.name} ${n.cordoned ? 'cordoned' : 'uncordoned'} K8s node ${n.id} (${n.cluster}).`, 'warn');
        ctx.toast(`${n.cordoned ? 'Cordoned' : 'Uncordoned'} node ${n.id} (logged to Audit Trail).`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-restart-pod]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Rolling Restart K8s Pod'))) return;
        const p = pods.find((x) => x.id === btn.dataset.restartPod);
        if (!p) return;
        p.status = 'Running';
        p.cpuMilli = Math.round(p.cpuLimitMilli * 0.45);
        p.memMi = Math.round(p.memLimitMi * 0.52);
        p.lastReason = `Rolling restart executed by ${user.name} at ${new Date().toLocaleTimeString()}`;
        await persist();
        window.OpsGuard?.log('infra:pod_restarted', `Triggered rolling restart on pod ${p.id} (${p.service}).`, 'info');
        ctx.toast(`Executed rolling restart on ${p.id} → Running.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-open-case]').forEach((btn) => {
      btn.addEventListener('click', () => {
        localStorage.setItem('ops360_active_case_id', btn.dataset.openCase);
        window.OpsBus?.emit('ticket:select_for_studio', { id: btn.dataset.openCase });
        window.OpsModules?.open('itil-ticket-studio');
      });
    });

    activeContainer.querySelectorAll('[data-spawn-pod-case]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Spawn Case from OOM/Crashing Pod'))) return;
        const p = pods.find((x) => x.id === btn.dataset.spawnPodCase);
        if (!p) return;
        const ok = await ensureTicketsEngine();
        if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
        const created = await window.OpsTickets.create({
          itilType: 'Incident',
          subject: `[K8S ${p.status}] ${p.service} Pod ${p.id} (${p.restarts} restarts)`,
          description: `Spawned from Part 22 K8s & Cloud Capacity Watch.\nCluster: ${p.cluster} • Node: ${p.node}\nMemory: ${p.memMi}/${p.memLimitMi}Mi • CPU: ${p.cpuMilli}/${p.cpuLimitMilli}m\nDiagnostic: ${p.lastReason}`,
          accountName: 'Global Platform Fleet',
          contactName: user.name,
          priority: p.status === 'CrashLoopBackOff' || p.status === 'OOMKilled' ? 'P1' : 'P2',
          status: 'Working',
          queue: 'L3 Engineering Bridge',
          owner: user.name,
          cmdbCi: p.service,
          origin: 'K8s Capacity Watch',
          tags: ['k8s-oom', 'capacity', p.service]
        });
        p.linkedCaseId = created.id;
        p.linkedCaseNumber = created.caseNumber;
        await persist();
        window.OpsGuard?.log('infra:case_spawned', `Spawned Salesforce Case #${created.caseNumber} for K8s pod ${p.id}.`, 'warn');
        ctx.toast(`Spawned Salesforce Case #${created.caseNumber} for ${p.id}!`);
        renderUI(ctx);
      });
    });

    // HPA Tab
    activeContainer.querySelectorAll('[data-pick-hpa]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('input')) return;
        ui.selectedHpaId = card.dataset.pickHpa;
        renderUI(ctx);
      });
    });

    q('k8sCopyHpaYamlBtn')?.addEventListener('click', () => {
      const selHpa = hpas.find((h) => h.id === ui.selectedHpaId) || hpas[0];
      if (!selHpa) return;
      navigator.clipboard?.writeText(buildHpaYaml(selHpa));
      ctx.toast(`Copied HPA v2 YAML for ${selHpa.deployment}.`);
    });

    activeContainer.querySelectorAll('[data-save-hpa]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:edit', 'Update HPA Max Replicas'))) return;
        const id = btn.dataset.saveHpa;
        const h = hpas.find((x) => x.id === id);
        const inp = activeContainer.querySelector(`[data-hpa-max-inp="${id}"]`);
        if (!h || !inp) return;
        const nextMax = Math.max(h.minReplicas, Math.min(40, Number(inp.value || h.maxReplicas)));
        h.maxReplicas = nextMax;
        if (nextMax > h.currentReplicas) {
          h.daysToExhaust = Math.max(h.daysToExhaust, 18);
        }
        await persist();
        window.OpsGuard?.log('infra:hpa_updated', `Updated HPA maxReplicas for ${h.deployment} to ${nextMax}.`, 'info');
        ctx.toast(`Updated ${h.deployment} HPA maxReplicas → ${nextMax} (saved to OpsVault).`);
        renderUI(ctx);
      });
    });

    // Cloud Tab Jumps
    q('k8sJumpDdBtn')?.addEventListener('click', () => {
      const ddId = window.OpsModules?.manifest?.find((m) => String(m.part) === '16')?.id || 'obs-datadog-dash';
      window.OpsModules?.open(ddId);
    });
    q('k8sJumpApmBtn')?.addEventListener('click', () => {
      const apmId = window.OpsModules?.manifest?.find((m) => String(m.part) === '18')?.id || 'obs-apm-traces';
      window.OpsModules?.open(apmId);
    });

    // FinOps Tab
    activeContainer.querySelectorAll('[data-pick-fin]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedFinId = el.dataset.pickFin; renderUI(ctx); });
    });

    q('k8sCopyPatchBtn')?.addEventListener('click', () => {
      const sel = finopsRecs.find((r) => r.id === ui.selectedFinId) || finopsRecs[0];
      if (!sel) return;
      navigator.clipboard?.writeText(sel.kubectlPatch);
      ctx.toast(`Copied kubectl patch command for ${sel.workload}.`);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (AUTO-MATCHED PART 22 MANIFEST ID)
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      activeCtx = ctx;
      renderUI(ctx);
    },
    unmount() {
      activeContainer = null;
      activeCtx = null;
    }
  });
})();