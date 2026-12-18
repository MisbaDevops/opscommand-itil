/* ==========================================================================
   PART 32: OpsCommand 360 — IT Asset & License Lifecycle Tracker (Hub 5)
   File: js/itil-itam-lifecycle.js
   Exposes: window.OpsITAM (SaaS Licenses, Hardware Custody, Renewals & FinOps)
   Registers: OpsModules.register('itil-itam-lifecycle', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID =
    (window.OpsModules?.manifest?.find((m) => String(m.part) === '32')?.id) ||
    'itil-itam-lifecycle';
  const VAULT_NS = 'itil_itam_lifecycle';

  const HW_STATES = ['In Stock', 'Assigned', 'In Repair', 'Retiring', 'Disposed'];
  const RENEWAL_DECISIONS = ['Under Review', 'Renew Approved', 'Downsize / Negotiate', 'Cancel Before Lock'];
  const LICENSE_CATEGORIES = ['Ticketing & CRM', 'Observability & SRE', 'Identity & Security', 'DevOps & Eng', 'Comms & AI'];

  /* ------------------------------------------------------------------------
     1. SEEDED SAAS LICENSES & CORPORATE HARDWARE INVENTORY (DEC 2026)
     ------------------------------------------------------------------------ */
  function buildSeedLicenses() {
    const now = Date.now();
    const day = 86400 * 1000;
    return [
      {
        id: 'LIC-101',
        vendor: 'Salesforce',
        product: 'Service Cloud Enterprise + Omni-Channel',
        category: 'Ticketing & CRM',
        linkedCi: 'svc-sf-sync-bridge',
        purchasedSeats: 35,
        assignedSeats: 34,
        active30dSeats: 29,
        unitMonthlyUsd: 165,
        renewalDate: new Date(now + 24 * day).toISOString(),
        noticeDays: 30,
        autoRenew: true,
        decision: 'Downsize / Negotiate',
        owner: 'Dayanidhi',
        contractRef: 'SFDC-ENT-2026-881',
        reclaimedTotal: 0,
        notes: '5 assigned seats have zero logins in >45 days (former contractors). Reclaim before Jan true-up.'
      },
      {
        id: 'LIC-102',
        vendor: 'Datadog',
        product: 'Infrastructure Pro + APM + Log Management',
        category: 'Observability & SRE',
        linkedCi: 'svc-api-edge',
        purchasedSeats: 40,
        assignedSeats: 42,
        active30dSeats: 42,
        unitMonthlyUsd: 88,
        renewalDate: new Date(now + 41 * day).toISOString(),
        noticeDays: 30,
        autoRenew: true,
        decision: 'Under Review',
        owner: 'Dayanidhi',
        contractRef: 'DD-PRO-2026-412',
        reclaimedTotal: 0,
        notes: 'OVER-ALLOCATED (+2 host/APM seats above committed bundle). Trigger true-up or right-size idle edge pods via Part 22.'
      },
      {
        id: 'LIC-103',
        vendor: 'Okta',
        product: 'Workforce Identity Cloud + Lifecycle SCIM',
        category: 'Identity & Security',
        linkedCi: 'svc-sso-gateway',
        purchasedSeats: 120,
        assignedSeats: 112,
        active30dSeats: 108,
        unitMonthlyUsd: 14,
        renewalDate: new Date(now + 78 * day).toISOString(),
        noticeDays: 45,
        autoRenew: false,
        decision: 'Renew Approved',
        owner: 'Bhavana',
        contractRef: 'OKTA-WIC-2026-190',
        reclaimedTotal: 0,
        notes: 'Healthy 90% active utilization; critical Tier-0 SSO dependency.'
      },
      {
        id: 'LIC-104',
        vendor: 'PagerDuty',
        product: 'Incident Response Business + AIOps Add-On',
        category: 'Observability & SRE',
        linkedCi: 'svc-webhook-dispatcher',
        purchasedSeats: 25,
        assignedSeats: 24,
        active30dSeats: 16,
        unitMonthlyUsd: 49,
        renewalDate: new Date(now + 18 * day).toISOString(),
        noticeDays: 30,
        autoRenew: true,
        decision: 'Under Review',
        owner: 'Misba',
        contractRef: 'PD-BIZ-2026-774',
        reclaimedTotal: 0,
        notes: '8 observer seats can drop to free stakeholder tier; auto-renew opt-out window is inside 30d!'
      },
      {
        id: 'LIC-105',
        vendor: 'Atlassian',
        product: 'Jira Software + Confluence Premium',
        category: 'DevOps & Eng',
        linkedCi: 'svc-sf-sync-bridge',
        purchasedSeats: 60,
        assignedSeats: 56,
        active30dSeats: 48,
        unitMonthlyUsd: 21,
        renewalDate: new Date(now + 112 * day).toISOString(),
        noticeDays: 30,
        autoRenew: false,
        decision: 'Under Review',
        owner: 'Misba',
        contractRef: 'ATL-PRM-2026-305',
        reclaimedTotal: 0,
        notes: '8 inactive Confluence-only accounts eligible for reclamation.'
      },
      {
        id: 'LIC-106',
        vendor: 'GitHub',
        product: 'GitHub Enterprise Cloud + Advanced Security',
        category: 'DevOps & Eng',
        linkedCi: 'eks-prod-ap-south-1',
        purchasedSeats: 30,
        assignedSeats: 28,
        active30dSeats: 27,
        unitMonthlyUsd: 70,
        renewalDate: new Date(now + 145 * day).toISOString(),
        noticeDays: 60,
        autoRenew: false,
        decision: 'Renew Approved',
        owner: 'Dayanidhi',
        contractRef: 'GHE-ADV-2026-519',
        reclaimedTotal: 0,
        notes: 'Powers CI/CD Deploy Radar (Part 23) and SBOM CVE workflows (Part 29).'
      },
      {
        id: 'LIC-107',
        vendor: 'Zoom / AI Suite',
        product: 'War Room Bridge Pro + AI Support Copilot',
        category: 'Comms & AI',
        linkedCi: 'ec2-ops-gateway-01',
        purchasedSeats: 30,
        assignedSeats: 26,
        active30dSeats: 19,
        unitMonthlyUsd: 38,
        renewalDate: new Date(now + 33 * day).toISOString(),
        noticeDays: 30,
        autoRenew: true,
        decision: 'Downsize / Negotiate',
        owner: 'Bhavana',
        contractRef: 'ZM-AI-2026-628',
        reclaimedTotal: 0,
        notes: '7 idle copilot add-on seats unused for 30+ days; reclaim $3,192/yr.'
      }
    ];
  }

  function buildSeedHardware() {
    const now = Date.now();
    const day = 86400 * 1000;
    return [
      {
        id: 'AST-4001',
        assetTag: 'CAI-BLR-MBP-019',
        name: 'MacBook Pro 16" M3 Pro (36GB / 1TB)',
        type: 'Laptop',
        serial: 'C02ZM4K8MD6R',
        custodian: 'Dayanidhi',
        location: 'Bengaluru HQ — Support Pod A',
        status: 'Assigned',
        linkedCi: 'svc-webhook-dispatcher',
        purchaseUsd: 2899,
        warrantyEnd: new Date(now + 410 * day).toISOString(),
        encrypted: true,
        edrActive: true,
        osVersion: 'macOS 15.2',
        notes: 'Primary MIM Incident Commander workstation + YubiKey 5C NFC enrolled.'
      },
      {
        id: 'AST-4002',
        assetTag: 'CAI-BLR-MBP-024',
        name: 'MacBook Pro 14" M3 Pro (32GB / 1TB)',
        type: 'Laptop',
        serial: 'C02ZN9R1Q7LP',
        custodian: 'Misba',
        location: 'Bengaluru — Remote / Electronic City',
        status: 'Assigned',
        linkedCi: 'svc-api-edge',
        purchaseUsd: 2499,
        warrantyEnd: new Date(now + 520 * day).toISOString(),
        encrypted: true,
        edrActive: true,
        osVersion: 'macOS 15.2',
        notes: 'DevTools profiling, AWS EC2 deployment & Salesforce L2/L3 bridge workstation.'
      },
      {
        id: 'AST-4003',
        assetTag: 'CAI-BLR-LTP-031',
        name: 'Dell XPS 15 9530 (32GB / 1TB)',
        type: 'Laptop',
        serial: 'DLX9530-88412A',
        custodian: 'Bhavana',
        location: 'Bengaluru HQ — Support Pod B',
        status: 'Assigned',
        linkedCi: 'svc-sso-gateway',
        purchaseUsd: 2150,
        warrantyEnd: new Date(now + 28 * day).toISOString(),
        encrypted: true,
        edrActive: true,
        osVersion: 'Windows 11 Pro 24H2',
        notes: 'Apple/Dell ProSupport warranty expires within 30 days — schedule extension or refresh.'
      },
      {
        id: 'AST-4004',
        assetTag: 'CAI-SEC-YBK-008',
        name: 'YubiKey 5C NFC Enterprise Pack (3x Keys)',
        type: 'Security Key',
        serial: 'YBK-5C-2026-08',
        custodian: 'Dayanidhi',
        location: 'Bengaluru Vault — FIDO2 Pool',
        status: 'Assigned',
        linkedCi: 'svc-sso-gateway',
        purchaseUsd: 210,
        warrantyEnd: new Date(now + 690 * day).toISOString(),
        encrypted: true,
        edrActive: true,
        osVersion: 'Firmware 5.7',
        notes: 'Hardware FIDO2 MFA keys for AWS Prod Root, Okta Admin & Production CAB approvals.'
      },
      {
        id: 'AST-4005',
        assetTag: 'CAI-LAB-LTP-004',
        name: 'ThinkPad X1 Carbon Gen 9 (Java 8 Legacy Test)',
        type: 'Test Device',
        serial: 'PF3A91C2-TP9',
        custodian: 'IT Stock Pool',
        location: 'Bengaluru Lab Rack 02',
        status: 'Retiring',
        linkedCi: 'ec2-ops-gateway-01',
        purchaseUsd: 1680,
        warrantyEnd: new Date(now - 45 * day).toISOString(),
        encrypted: false,
        edrActive: true,
        osVersion: 'Windows 10 LTSC',
        notes: 'OUT OF WARRANTY & Disk Encryption Disabled! Used for Heritage Bancorp Java 8 TLS repro — wipe and retire.'
      },
      {
        id: 'AST-4006',
        assetTag: 'CAI-BLR-MBP-039',
        name: 'MacBook Pro 14" M4 (24GB / 512GB) — Spare',
        type: 'Laptop',
        serial: 'C02ZP2W9M4SP',
        custodian: 'IT Stock Pool',
        location: 'Bengaluru IT Cage',
        status: 'In Stock',
        linkedCi: '',
        purchaseUsd: 1999,
        warrantyEnd: new Date(now + 980 * day).toISOString(),
        encrypted: true,
        edrActive: true,
        osVersion: 'macOS 15.2',
        notes: 'Hot-swap loaner ready for instant checkout during hardware repair.'
      }
    ];
  }

  // Hoisted state (zero TDZ risk)
  let activeContainer = null;
  let activeCtx = null;
  let hydrated = false;
  let licenses = buildSeedLicenses();
  let hardware = buildSeedHardware();

  const ui = {
    tab: 'licenses', // 'licenses' | 'hardware' | 'renewals' | 'finops'
    search: '',
    catFilter: 'all',
    hwStateFilter: 'all',
    selectedLicId: 'LIC-101',
    selectedHwId: 'AST-4001',
    showNewModal: false,
    modalKind: 'license', // 'license' | 'hardware'
    aiBusy: false,
    aiBrief: null
  };

  /* ------------------------------------------------------------------------
     2. SCOPED LIQUID-GLASS & MOBILE-FIRST CSS (itam- prefix)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('itam-styles')) return;
    const style = document.createElement('style');
    style.id = 'itam-styles';
    style.textContent = `
      .itam-wrap { display: flex; flex-direction: column; gap: 20px; max-width: 1420px; margin: 0 auto; }

      .itam-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px;
        padding: 22px 26px; border-radius: var(--radius-lg); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
      }
      .itam-header h2 { margin: 0 0 5px; font-size: 21px; font-weight: 800; display: flex; align-items: center; gap: 9px; flex-wrap: wrap; }
      .itam-header p { margin: 0; font-size: 13.5px; color: var(--text-secondary); }
      .itam-toolbar { display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }

      .itam-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(195px, 1fr)); gap: 14px; }
      .itam-stat {
        padding: 16px 20px; border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); border: 1px solid var(--border-subtle);
        box-shadow: var(--shadow-sm), var(--glass-rim); flex-shrink: 0; height: auto;
        transition: transform var(--dur-med) var(--ease-spring), border-color var(--dur-fast);
      }
      .itam-stat:hover { transform: translateY(-3px); border-color: var(--accent-primary); }
      .itam-stat-lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 700; color: var(--text-muted); }
      .itam-stat-val { font-family: var(--font-display); font-size: 25px; font-weight: 800; margin: 5px 0 3px; }
      .itam-stat-sub { font-size: 12px; color: var(--text-secondary); }

      .itam-tabs {
        display: inline-flex; flex-wrap: wrap; gap: 6px; padding: 6px; border-radius: 14px;
        border: 1px solid var(--border-subtle); background: var(--bg-glass);
        backdrop-filter: blur(16px); box-shadow: var(--shadow-sm), var(--glass-rim); align-self: flex-start;
      }
      .itam-tab {
        padding: 9px 16px; border-radius: 10px; border: 1px solid transparent; background: transparent;
        color: var(--text-secondary); font-size: 13px; font-weight: 600; cursor: pointer;
        transition: all var(--dur-fast) var(--ease-spring);
      }
      .itam-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
      .itam-tab.active { background: var(--accent-gradient); color: #fff; box-shadow: var(--accent-glow); }

      .itam-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        backdrop-filter: var(--blur-glass); -webkit-backdrop-filter: var(--blur-glass);
        border: 1px solid var(--border-subtle); box-shadow: var(--shadow-md), var(--glass-rim);
        overflow: hidden; flex-shrink: 0; height: auto;
      }
      .itam-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 14px 20px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
        font-family: var(--font-display); font-size: 14px; font-weight: 700;
      }
      .itam-card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 15px; }

      .itam-workbench { display: grid; grid-template-columns: 365px minmax(0, 1fr); gap: 18px; align-items: start; }
      .itam-split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: start; }
      .itam-form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .itam-card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(370px, 1fr)); gap: 14px; }

      .itam-item {
        padding: 13px 15px; border-radius: 13px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle); border-left: 4px solid var(--status-ok);
        cursor: pointer; display: flex; flex-direction: column; gap: 6px;
        transition: transform 170ms var(--ease-spring), border-color 150ms ease, background 150ms ease;
      }
      .itam-item:hover { transform: translateY(-2px); border-color: var(--accent-primary); }
      .itam-item.active { background: rgba(14, 165, 233, 0.14); border-color: var(--accent-primary); }
      .itam-item.st-over { border-left-color: var(--status-crit); }
      .itam-item.st-waste { border-left-color: var(--status-warn); }

      .itam-kv-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; }
      .itam-kv-box {
        padding: 10px 12px; border-radius: 12px; background: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
      }
      .itam-kv-box small { display: block; font-size: 10px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); margin-bottom: 3px; }
      .itam-kv-box strong { font-family: var(--font-display); font-size: 17px; font-weight: 800; }

      .itam-bar-row { display: flex; flex-direction: column; gap: 6px; padding: 11px 13px; border-radius: 11px; background: var(--bg-elevated); border: 1px solid var(--border-subtle); }
      .itam-bar-track { height: 8px; border-radius: 999px; background: var(--bg-input); overflow: hidden; }
      .itam-bar-fill { height: 100%; border-radius: 999px; transition: width 350ms var(--ease-spring); }

      .itam-table-wrap { overflow-x: auto; border: 1px solid var(--border-subtle); border-radius: 12px; }
      .itam-table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 12.5px; }
      .itam-table th {
        text-align: left; padding: 10px 12px; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.05em;
        color: var(--text-muted); background: var(--bg-elevated); border-bottom: 1px solid var(--border-strong);
        white-space: nowrap;
      }
      .itam-table td { padding: 10px 12px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
      .itam-table tbody tr:hover td { background: var(--bg-hover); }

      .itam-input, .itam-select, .itam-textarea {
        width: 100%; padding: 9px 13px; border-radius: 11px; border: 1px solid var(--border-strong);
        background: var(--bg-input); color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .itam-textarea { min-height: 76px; resize: vertical; line-height: 1.5; }
      .itam-input:focus, .itam-select:focus, .itam-textarea:focus {
        border-color: var(--accent-primary); box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.18);
      }

      .itam-code-box {
        padding: 13px 15px; border-radius: 12px; background: var(--bg-input);
        border: 1px solid rgba(124, 92, 255, 0.30); font-family: var(--font-mono);
        font-size: 12px; line-height: 1.62; white-space: pre-wrap; word-break: break-word;
        max-height: 310px; overflow-y: auto;
      }

      .itam-badge {
        display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono); white-space: nowrap;
      }
      .itam-b-ok { background: rgba(16, 185, 129, 0.18); color: var(--status-ok); }
      .itam-b-warn { background: rgba(245, 158, 11, 0.2); color: var(--status-warn); }
      .itam-b-crit { background: rgba(244, 63, 94, 0.22); color: var(--status-crit); }
      .itam-b-info { background: rgba(56, 189, 248, 0.18); color: var(--status-info); }
      .itam-b-ai { background: rgba(124, 92, 255, 0.18); color: var(--accent-primary); }
      .itam-b-muted { background: rgba(148, 163, 184, 0.18); color: var(--text-secondary); }

      .itam-mini-btn {
        padding: 6px 11px; border-radius: 8px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 12px; font-weight: 600;
        cursor: pointer; transition: all var(--dur-fast) var(--ease-spring);
      }
      .itam-mini-btn:hover:not(:disabled) { border-color: var(--accent-primary); background: var(--bg-hover); transform: translateY(-1px); }
      .itam-mini-btn:disabled { opacity: 0.5; cursor: not-allowed; }

      .itam-modal-box {
        width: 100%; max-width: 640px; background: var(--bg-glass-strong);
        backdrop-filter: var(--blur-heavy); border: 1px solid var(--border-strong);
        border-radius: 20px; box-shadow: var(--shadow-lg), var(--glass-rim); overflow: hidden;
        animation: modalSpring 260ms var(--ease-spring);
      }

      @media (max-width: 1020px) {
        .itam-workbench { grid-template-columns: 1fr; }
      }
      @media (max-width: 900px) {
        .itam-wrap { gap: 14px; }
        .itam-header { padding: 16px; }
        .itam-header h2 { font-size: 17px; }
        .itam-toolbar { width: 100%; }
        .itam-toolbar > * { flex: 1 1 auto; justify-content: center; }
        .itam-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
        .itam-stat { padding: 13px 14px; }
        .itam-stat-val { font-size: 20px; }
        .itam-tabs { display: flex; flex-wrap: nowrap; overflow-x: auto; width: 100%; scrollbar-width: none; }
        .itam-tabs::-webkit-scrollbar { display: none; }
        .itam-tab { flex-shrink: 0; white-space: nowrap; padding: 8px 13px; font-size: 12.5px; }
        .itam-split, .itam-form-grid, .itam-card-grid { grid-template-columns: 1fr; }
        .itam-card-body { padding: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     3. LICENSE & HARDWARE METRICS ENGINE + VAULT PERSISTENCE
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getTeamNames() {
    const accs = (window.OpsModules?.getAccounts?.() || []).map((a) => a?.displayName || a?.name).filter(Boolean);
    return accs.length ? accs : ['Dayanidhi', 'Misba', 'Bhavana'];
  }

  function daysUntil(iso) {
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return 999;
    return Math.ceil((t - Date.now()) / 86400000);
  }

  function analyzeLicense(lic) {
    const idleSeats = Math.max(0, Number(lic.assignedSeats || 0) - Number(lic.active30dSeats || 0));
    const overAllocated = Math.max(0, Number(lic.assignedSeats || 0) - Number(lic.purchasedSeats || 0));
    const utilPct = lic.purchasedSeats ? Math.min(125, Math.round((lic.active30dSeats / lic.purchasedSeats) * 100)) : 0;
    const monthlySpend = Number(lic.purchasedSeats || 0) * Number(lic.unitMonthlyUsd || 0);
    const annualSpend = monthlySpend * 12;
    const reclaimableAnnualUsd = idleSeats * Number(lic.unitMonthlyUsd || 0) * 12;
    const realizedAnnualUsd = Number(lic.reclaimedTotal || 0) * Number(lic.unitMonthlyUsd || 0) * 12;
    const daysToRenew = daysUntil(lic.renewalDate);
    const optOutUrgent = lic.autoRenew && daysToRenew <= Number(lic.noticeDays || 30) + 10;

    let health = 'OPTIMAL';
    if (overAllocated > 0) health = 'OVER-ALLOCATED';
    else if (idleSeats >= 4 || utilPct < 75) health = 'UNDERUTILIZED';

    return { idleSeats, overAllocated, utilPct, monthlySpend, annualSpend, reclaimableAnnualUsd, realizedAnnualUsd, daysToRenew, optOutUrgent, health };
  }

  function computeFleetSummary() {
    const licStats = licenses.map((l) => ({ lic: l, m: analyzeLicense(l) }));
    const annualSaasUsd = licStats.reduce((a, x) => a + x.m.annualSpend, 0);
    const reclaimableUsd = licStats.reduce((a, x) => a + x.m.reclaimableAnnualUsd, 0);
    const realizedSavingsUsd = licStats.reduce((a, x) => a + x.m.realizedAnnualUsd, 0);
    const totalIdleSeats = licStats.reduce((a, x) => a + x.m.idleSeats, 0);
    const overAllocCount = licStats.filter((x) => x.m.overAllocated > 0).length;
    const renewalsSoon = licStats.filter((x) => x.m.daysToRenew <= 45).length;

    const hwRiskCount = hardware.filter((h) => !h.encrypted || !h.edrActive || daysUntil(h.warrantyEnd) <= 30).length;
    const hwCapexUsd = hardware.reduce((a, h) => a + Number(h.purchaseUsd || 0), 0);

    return { licStats, annualSaasUsd, reclaimableUsd, realizedSavingsUsd, totalIdleSeats, overAllocCount, renewalsSoon, hwRiskCount, hwCapexUsd };
  }

  async function hydrate() {
    if (hydrated) return;
    hydrated = true;
    if (window.OpsVault) {
      try {
        const saved = await window.OpsVault.ns(VAULT_NS).get('itam_state_v1');
        if (saved && Array.isArray(saved.licenses) && saved.licenses.length) {
          licenses = saved.licenses;
          hardware = Array.isArray(saved.hardware) ? saved.hardware : hardware;
        }
      } catch {}
    }
  }

  async function persist() {
    if (window.OpsVault) {
      await window.OpsVault.ns(VAULT_NS).set('itam_state_v1', { licenses, hardware }, { pinned: true });
    }
    const sum = computeFleetSummary();
    window.OpsBus?.emit('itam:updated', {
      annualSaasUsd: sum.annualSaasUsd,
      reclaimableUsd: sum.reclaimableUsd,
      hwRiskCount: sum.hwRiskCount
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

  const OpsITAM = {
    async ready() { await hydrate(); return { licenses: licenses.slice(), hardware: hardware.slice() }; },
    listLicenses: () => licenses.map((l) => ({ ...l, metrics: analyzeLicense(l) })),
    listHardware: () => hardware.slice(),
    getSummary: computeFleetSummary
  };
  window.OpsITAM = OpsITAM;

  /* ------------------------------------------------------------------------
     4. UI RENDERER
     ------------------------------------------------------------------------ */
  async function renderUI(ctx) {
    if (!activeContainer) return;
    await hydrate();
    if (!activeContainer) return;

    const team = getTeamNames();
    const sum = computeFleetSummary();
    const q = ui.search.trim().toLowerCase();

    const visLicenses = licenses.filter((l) => {
      if (ui.catFilter !== 'all' && l.category !== ui.catFilter) return false;
      if (!q) return true;
      return `${l.id} ${l.vendor} ${l.product} ${l.owner} ${l.linkedCi} ${l.contractRef}`.toLowerCase().includes(q);
    });
    let activeLic = licenses.find((l) => l.id === ui.selectedLicId) || visLicenses[0] || licenses[0];
    if (activeLic) ui.selectedLicId = activeLic.id;

    const visHardware = hardware.filter((h) => {
      if (ui.hwStateFilter !== 'all' && h.status !== ui.hwStateFilter) return false;
      if (!q) return true;
      return `${h.id} ${h.assetTag} ${h.name} ${h.custodian} ${h.serial} ${h.location}`.toLowerCase().includes(q);
    });
    let activeHw = hardware.find((h) => h.id === ui.selectedHwId) || visHardware[0] || hardware[0];
    if (activeHw) ui.selectedHwId = activeHw.id;

    const user = window.OpsModules?.getUser() || { name: 'Dayanidhi', role: 'lead' };
    const isLead = user.role === 'lead';
    const isReadOnly = !isLead || (window.OpsGuard && !window.OpsGuard.can('ticket:bulk_actions'));

    activeContainer.innerHTML = `
      <div class="itam-wrap">
        <!-- HEADER -->
        <section class="itam-header">
          <div>
            <h2>
              💼 IT Asset &amp; License Lifecycle Tracker (ITAM)
              <span class="itam-badge itam-b-info">HUB 5 • 3/4 LIVE</span>
              <span class="itam-badge ${sum.overAllocCount || sum.hwRiskCount ? 'itam-b-warn' : 'itam-b-ok'}">
                ${sum.overAllocCount ? `⚠️ ${sum.overAllocCount} TRUE-UP GAP` : '✓ LICENSE COMPLIANT'}
              </span>
            </h2>
            <p>Manage SaaS seat utilization, reclaim zombie licenses, govern 90-day contract renewals, and audit corporate hardware custody &amp; MDM compliance.</p>
          </div>
          <div class="itam-toolbar">
            <button type="button" class="btn-secondary" id="itamExportCsvBtn">⬇ Export ITAM .csv</button>
            <button type="button" class="btn-secondary" id="itamAiOptBtn" ${ui.aiBusy ? 'disabled' : ''}>
              ${ui.aiBusy ? '⏳ Optimizing Spend...' : '🤖 AI License &amp; Renewal Strategy'}
            </button>
            <button type="button" class="btn-primary" id="itamNewBtn" ${isReadOnly ? 'disabled' : ''}>+ Register Asset / License</button>
          </div>
        </section>

        <!-- KPI STRIP -->
        <section class="itam-stats">
          <div class="itam-stat">
            <div class="itam-stat-lbl">Annual SaaS Commitment</div>
            <div class="itam-stat-val" style="color:var(--accent-primary);">$${sum.annualSaasUsd.toLocaleString()}</div>
            <div class="itam-stat-sub">${licenses.length} enterprise contracts tracked</div>
          </div>
          <div class="itam-stat">
            <div class="itam-stat-lbl">Reclaimable SaaS Waste</div>
            <div class="itam-stat-val" style="color:${sum.reclaimableUsd ? 'var(--status-warn)' : 'var(--status-ok)'};">$${sum.reclaimableUsd.toLocaleString()}/yr</div>
            <div class="itam-stat-sub">${sum.totalIdleSeats} idle seat(s) • $${sum.realizedSavingsUsd.toLocaleString()}/yr saved</div>
          </div>
          <div class="itam-stat">
            <div class="itam-stat-lbl">Renewals Due ≤ 45 Days</div>
            <div class="itam-stat-val" style="color:${sum.renewalsSoon ? 'var(--status-crit)' : 'var(--status-ok)'};">${sum.renewalsSoon}</div>
            <div class="itam-stat-sub">${sum.overAllocCount} over-allocated true-up risk(s)</div>
          </div>
          <div class="itam-stat">
            <div class="itam-stat-lbl">Hardware Custody &amp; Risk</div>
            <div class="itam-stat-val" style="color:${sum.hwRiskCount ? 'var(--status-warn)' : 'var(--status-ok)'};">${hardware.length} assets</div>
            <div class="itam-stat-sub">${sum.hwRiskCount} warranty/encryption alert(s) • $${sum.hwCapexUsd.toLocaleString()}</div>
          </div>
        </section>

        <!-- AI SPEND & NEGOTIATION BRIEF -->
        ${ui.aiBrief ? `
          <section class="itam-card">
            <div class="itam-card-head">
              <span>🤖 AI ITAM FinOps &amp; Vendor Negotiation Brief <span class="itam-badge itam-b-ai" style="margin-left:6px;">${escapeHtml(ui.aiBrief.engine.toUpperCase())} • ${ui.aiBrief.latencyMs}ms</span></span>
              <div style="display:flex;gap:6px;">
                <button type="button" class="itam-mini-btn" id="itamCopyAiBtn">📋 Copy</button>
                <button type="button" class="itam-mini-btn" id="itamCloseAiBtn">✕ Hide</button>
              </div>
            </div>
            <div class="itam-card-body">
              <div class="itam-code-box">${escapeHtml(ui.aiBrief.text)}</div>
            </div>
          </section>
        ` : ''}

        <!-- SUB-TABS -->
        <div class="itam-tabs">
          <button type="button" class="itam-tab ${ui.tab === 'licenses' ? 'active' : ''}" data-itam-tab="licenses">🔑 SaaS Licenses (${licenses.length})</button>
          <button type="button" class="itam-tab ${ui.tab === 'hardware' ? 'active' : ''}" data-itam-tab="hardware">💻 Hardware Custody (${hardware.length})</button>
          <button type="button" class="itam-tab ${ui.tab === 'renewals' ? 'active' : ''}" data-itam-tab="renewals">📆 Renewal Radar (${sum.renewalsSoon} Soon)</button>
          <button type="button" class="itam-tab ${ui.tab === 'finops' ? 'active' : ''}" data-itam-tab="finops">💰 FinOps &amp; Compliance</button>
        </div>

        ${ui.tab === 'licenses' ? renderLicensesTab(visLicenses, activeLic, team, isReadOnly) : ''}
        ${ui.tab === 'hardware' ? renderHardwareTab(visHardware, activeHw, team, isReadOnly) : ''}
        ${ui.tab === 'renewals' ? renderRenewalsTab(sum, isLead, isReadOnly) : ''}
        ${ui.tab === 'finops' ? renderFinopsTab(sum) : ''}
      </div>

      ${ui.showNewModal ? renderNewAssetModal(team) : ''}
    `;

    wireEvents(ctx, activeLic, activeHw, sum, team, user, isLead, isReadOnly);
  }

  function renderLicensesTab(visLicenses, activeLic, team, isReadOnly) {
    const m = activeLic ? analyzeLicense(activeLic) : null;
    return `
      <div class="itam-workbench">
        <!-- LEFT: SAAS SUBSCRIPTION LIST -->
        <aside class="itam-card">
          <div class="itam-card-head">
            <span>🔑 Enterprise SaaS Stack (${visLicenses.length})</span>
            <button type="button" class="itam-mini-btn" id="itamResetBtn" title="Restore demo ITAM">↺</button>
          </div>
          <div class="itam-card-body" style="gap:10px;">
            <input type="search" id="itamSearchInp" class="itam-input" value="${escapeHtml(ui.search)}" placeholder="Search vendor, product, CI, owner..." />
            <select id="itamCatSel" class="itam-select" style="padding:7px 10px;font-size:12px;">
              <option value="all">All Categories (${licenses.length})</option>
              ${LICENSE_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${ui.catFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>

            <div style="display:flex;flex-direction:column;gap:8px;max-height:600px;overflow-y:auto;">
              ${visLicenses.map((l) => {
                const lm = analyzeLicense(l);
                const rowCls = lm.overAllocated > 0 ? 'st-over' : lm.idleSeats >= 4 ? 'st-waste' : '';
                const bCls = lm.overAllocated > 0 ? 'itam-b-crit' : lm.idleSeats >= 4 ? 'itam-b-warn' : 'itam-b-ok';
                return `
                  <div class="itam-item ${rowCls} ${activeLic && l.id === activeLic.id ? 'active' : ''}" data-pick-lic="${escapeHtml(l.id)}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
                      <strong style="font-size:13px;">${escapeHtml(l.vendor)}</strong>
                      <span class="itam-badge ${bCls}" style="font-size:10px;padding:2px 7px;">${escapeHtml(lm.health)}</span>
                    </div>
                    <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(l.product)}</div>
                    <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;font-family:var(--font-mono);">
                      <span>${l.active30dSeats}/${l.purchasedSeats} active</span>
                      <span>$${lm.annualSpend.toLocaleString()}/yr</span>
                    </div>
                  </div>
                `;
              }).join('') || `<div style="text-align:center;padding:22px;color:var(--text-muted);font-size:12.5px;">No licenses match filter.</div>`}
            </div>
          </div>
        </aside>

        <!-- RIGHT: LICENSE SEAT & RECLAMATION WORKBENCH -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeLic && m ? `
            <section class="itam-card">
              <div class="itam-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeLic.id)} — ${escapeHtml(activeLic.vendor)}</span>
                  <span class="itam-badge ${m.overAllocated > 0 ? 'itam-b-crit' : m.idleSeats >= 4 ? 'itam-b-warn' : 'itam-b-ok'}">${escapeHtml(m.health)}</span>
                  ${m.optOutUrgent ? '<span class="itam-badge itam-b-crit">⏰ AUTO-RENEW LOCK SOON</span>' : ''}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${activeLic.linkedCi ? `<button type="button" class="itam-mini-btn" id="itamJumpCmdbBtn">🗄️ CI: ${escapeHtml(activeLic.linkedCi)}</button>` : ''}
                  <button type="button" class="itam-mini-btn" id="itamJumpCatBtn">📋 Part 12 Catalog</button>
                </div>
              </div>
              <div class="itam-card-body">
                <div>
                  <h3 style="margin:0 0 4px;font-size:17px;">${escapeHtml(activeLic.product)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);display:flex;flex-wrap:wrap;gap:10px;">
                    <span>Contract: <code>${escapeHtml(activeLic.contractRef)}</code></span>
                    <span>• Owner: <strong>${escapeHtml(activeLic.owner)}</strong></span>
                    <span>• Rate: <strong>$${activeLic.unitMonthlyUsd}/seat/mo</strong></span>
                    <span>• Renewal: <strong>${new Date(activeLic.renewalDate).toLocaleDateString()} (${m.daysToRenew}d)</strong></span>
                  </div>
                </div>

                <!-- Seat Utilization Metrics -->
                <div class="itam-kv-grid">
                  <div class="itam-kv-box"><small>Purchased Seats</small><strong>${activeLic.purchasedSeats}</strong></div>
                  <div class="itam-kv-box"><small>Assigned Seats</small><strong style="color:${m.overAllocated > 0 ? 'var(--status-crit)' : 'var(--text-primary)'};">${activeLic.assignedSeats}${m.overAllocated > 0 ? ` (+${m.overAllocated})` : ''}</strong></div>
                  <div class="itam-kv-box"><small>Active (30d)</small><strong style="color:var(--status-ok);">${activeLic.active30dSeats} (${m.utilPct}%)</strong></div>
                  <div class="itam-kv-box"><small>Idle / Zombie Seats</small><strong style="color:${m.idleSeats > 0 ? 'var(--status-warn)' : 'var(--status-ok)'};">${m.idleSeats}</strong></div>
                  <div class="itam-kv-box"><small>Reclaimable / Yr</small><strong style="color:var(--status-ok);">$${m.reclaimableAnnualUsd.toLocaleString()}</strong></div>
                </div>

                <!-- Visual Seat Bar -->
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
                    <span>Active Seat Utilization vs. Committed Tier</span>
                    <strong style="font-family:var(--font-mono);">${m.utilPct}%</strong>
                  </div>
                  <div class="itam-bar-track">
                    <div class="itam-bar-fill" style="width:${Math.min(100, m.utilPct)}%;background:${m.overAllocated > 0 ? 'var(--status-crit)' : m.utilPct < 75 ? 'var(--status-warn)' : 'var(--status-ok)'};"></div>
                  </div>
                </div>

                <div style="padding:11px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;color:var(--text-secondary);line-height:1.5;">
                  <strong>📝 Audit Note:</strong> ${escapeHtml(activeLic.notes)}
                </div>

                <!-- Editable Seat Controls -->
                <div class="itam-form-grid">
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Committed Seats</label>
                    <input type="number" min="1" id="itamEdPurch" class="itam-input" value="${activeLic.purchasedSeats}" ${isReadOnly ? 'readonly' : ''} />
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Renewal Decision</label>
                    <select id="itamEdDec" class="itam-select" ${isReadOnly ? 'disabled' : ''}>
                      ${RENEWAL_DECISIONS.map((d) => `<option value="${escapeHtml(d)}" ${activeLic.decision === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <!-- Action Bar -->
                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  <div style="display:flex;gap:7px;flex-wrap:wrap;">
                    ${m.idleSeats > 0 && !isReadOnly ? `
                      <button type="button" class="btn-primary" style="padding:7px 14px;font-size:12px;" id="itamReclaimBtn">
                        ♻️ Reclaim ${m.idleSeats} Idle Seat(s) (Save $${m.reclaimableAnnualUsd.toLocaleString()}/yr)
                      </button>
                    ` : ''}
                    <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="itamSpawnLicCaseBtn" ${isReadOnly ? 'disabled' : ''}>
                      🎫 Spawn ${m.overAllocated > 0 ? 'True-Up' : 'Renewal'} Case
                    </button>
                  </div>
                  <button type="button" class="itam-mini-btn" id="itamSaveLicBtn" ${isReadOnly ? 'disabled' : ''}>💾 Save Contract</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderHardwareTab(visHardware, activeHw, team, isReadOnly) {
    const wDays = activeHw ? daysUntil(activeHw.warrantyEnd) : 0;
    return `
      <div class="itam-workbench">
        <!-- LEFT: HARDWARE LIST -->
        <aside class="itam-card">
          <div class="itam-card-head">
            <span>💻 Hardware &amp; Devices (${visHardware.length})</span>
            <select id="itamHwStFilter" class="itam-select" style="width:auto;padding:5px 9px;font-size:11.5px;">
              <option value="all">All States</option>
              ${HW_STATES.map((st) => `<option value="${escapeHtml(st)}" ${ui.hwStateFilter === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
            </select>
          </div>
          <div class="itam-card-body" style="gap:9px;">
            ${visHardware.map((h) => {
              const wd = daysUntil(h.warrantyEnd);
              const hasRisk = !h.encrypted || !h.edrActive || wd <= 30;
              return `
                <div class="itam-item ${hasRisk ? 'st-over' : ''} ${activeHw && h.id === activeHw.id ? 'active' : ''}" data-pick-hw="${escapeHtml(h.id)}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:5px;flex-wrap:wrap;">
                    <strong style="font-family:var(--font-mono);font-size:11.5px;">${escapeHtml(h.assetTag)}</strong>
                    <span class="itam-badge ${h.status === 'Assigned' ? 'itam-b-ok' : h.status === 'In Stock' ? 'itam-b-info' : 'itam-b-warn'}" style="font-size:10px;padding:2px 7px;">${escapeHtml(h.status)}</span>
                  </div>
                  <strong style="font-size:12.5px;">${escapeHtml(h.name)}</strong>
                  <div style="font-size:11px;color:var(--text-muted);display:flex;justify-content:space-between;">
                    <span>👤 ${escapeHtml(h.custodian)}</span>
                    <span style="color:${!h.encrypted ? 'var(--status-crit)' : wd <= 30 ? 'var(--status-warn)' : 'var(--status-ok)'};">
                      ${!h.encrypted ? '🔓 Unencrypted' : wd <= 0 ? 'Warranty Expired' : `${wd}d warranty`}
                    </span>
                  </div>
                </div>
              `;
            }).join('') || `<div style="text-align:center;padding:22px;color:var(--text-muted);">No hardware assets match filter.</div>`}
          </div>
        </aside>

        <!-- RIGHT: HARDWARE CUSTODY & COMPLIANCE INSPECTOR -->
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0;">
          ${activeHw ? `
            <section class="itam-card">
              <div class="itam-card-head">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span>${escapeHtml(activeHw.assetTag)} — ${escapeHtml(activeHw.type)}</span>
                  <span class="itam-badge ${activeHw.encrypted ? 'itam-b-ok' : 'itam-b-crit'}">${activeHw.encrypted ? '🔒 Disk Encrypted' : '🔓 UNENCRYPTED'}</span>
                  <span class="itam-badge ${activeHw.edrActive ? 'itam-b-ok' : 'itam-b-crit'}">${activeHw.edrActive ? '🛡️ EDR Active' : '⚠️ EDR Missing'}</span>
                </div>
                <span class="itam-badge ${wDays <= 30 ? 'itam-b-crit' : 'itam-b-info'}">
                  ${wDays <= 0 ? 'Warranty Expired' : `Warranty: ${wDays}d left`}
                </span>
              </div>
              <div class="itam-card-body">
                <div>
                  <h3 style="margin:0 0 5px;font-size:17px;">${escapeHtml(activeHw.name)}</h3>
                  <div style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono);display:flex;flex-wrap:wrap;gap:10px;">
                    <span>S/N: <strong>${escapeHtml(activeHw.serial)}</strong></span>
                    <span>• OS: ${escapeHtml(activeHw.osVersion)}</span>
                    <span>• Value: $${activeHw.purchaseUsd.toLocaleString()}</span>
                    <span>• Location: ${escapeHtml(activeHw.location)}</span>
                  </div>
                </div>

                <div class="itam-form-grid">
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Assigned Custodian</label>
                    <select id="itamHwCustSel" class="itam-select" ${isReadOnly ? 'disabled' : ''}>
                      <option value="IT Stock Pool" ${activeHw.custodian === 'IT Stock Pool' ? 'selected' : ''}>IT Stock Pool</option>
                      ${team.map((t) => `<option value="${escapeHtml(t)}" ${activeHw.custodian === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:4px;">Lifecycle State</label>
                    <select id="itamHwStateSel" class="itam-select" ${isReadOnly ? 'disabled' : ''}>
                      ${HW_STATES.map((st) => `<option value="${escapeHtml(st)}" ${activeHw.status === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <div style="display:flex;gap:16px;flex-wrap:wrap;">
                  <label class="checkbox-inline" style="font-size:12.5px;">
                    <input type="checkbox" id="itamHwEncChk" ${activeHw.encrypted ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                    <span>🔒 FileVault / BitLocker Full-Disk Encryption Verified</span>
                  </label>
                  <label class="checkbox-inline" style="font-size:12.5px;">
                    <input type="checkbox" id="itamHwEdrChk" ${activeHw.edrActive ? 'checked' : ''} ${isReadOnly ? 'disabled' : ''} />
                    <span>🛡️ Endpoint Security EDR Agent Reporting</span>
                  </label>
                </div>

                <div style="padding:11px 14px;border-radius:12px;background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:12.5px;color:var(--text-secondary);">
                  <strong>📝 Custody Note:</strong> ${escapeHtml(activeHw.notes)}
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);">
                  <button type="button" class="btn-secondary" style="padding:7px 12px;font-size:12px;" id="itamSpawnHwCaseBtn" ${isReadOnly ? 'disabled' : ''}>🎫 Spawn Refresh / IT Ticket</button>
                  <button type="button" class="btn-primary" id="itamSaveHwBtn" ${isReadOnly ? 'disabled' : ''}>💾 Update Asset Custody</button>
                </div>
              </div>
            </section>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderRenewalsTab(sum, isLead, isReadOnly) {
    const sorted = sum.licStats.slice().sort((a, b) => a.m.daysToRenew - b.m.daysToRenew);
    return `
      <section class="itam-card">
        <div class="itam-card-head">
          <span>📆 Contract Renewal Radar &amp; Auto-Renew Opt-Out Deadlines</span>
          <span class="itam-badge itam-b-info">Sorted by Urgency</span>
        </div>
        <div class="itam-card-body">
          <div class="itam-table-wrap">
            <table class="itam-table">
              <thead>
                <tr><th>Vendor &amp; Product</th><th>Renewal Date</th><th>Auto-Renew</th><th>Annual Value</th><th>Idle Waste</th><th>Decision</th><th style="text-align:right;">Lead Gate</th></tr>
              </thead>
              <tbody>
                ${sorted.map(({ lic, m }) => `
                  <tr>
                    <td>
                      <strong>${escapeHtml(lic.vendor)}</strong> — ${escapeHtml(lic.product)}<br/>
                      <span style="font-size:11px;color:var(--text-muted);">Owner: ${escapeHtml(lic.owner)} • ${escapeHtml(lic.contractRef)}</span>
                    </td>
                    <td style="white-space:nowrap;font-family:var(--font-mono);">
                      <strong>${new Date(lic.renewalDate).toLocaleDateString()}</strong><br/>
                      <span class="itam-badge ${m.daysToRenew <= 30 ? 'itam-b-crit' : m.daysToRenew <= 60 ? 'itam-b-warn' : 'itam-b-ok'}" style="font-size:10px;padding:1px 6px;">${m.daysToRenew}d left</span>
                    </td>
                    <td>
                      <span class="itam-badge ${m.optOutUrgent ? 'itam-b-crit' : lic.autoRenew ? 'itam-b-warn' : 'itam-b-ok'}">
                        ${lic.autoRenew ? `AUTO (${lic.noticeDays}d lock)` : 'MANUAL'}
                      </span>
                    </td>
                    <td style="font-family:var(--font-mono);font-weight:700;">$${m.annualSpend.toLocaleString()}</td>
                    <td style="font-family:var(--font-mono);color:${m.reclaimableAnnualUsd ? 'var(--status-warn)' : 'var(--status-ok)'};">$${m.reclaimableAnnualUsd.toLocaleString()}</td>
                    <td><span class="itam-badge ${lic.decision === 'Renew Approved' ? 'itam-b-ok' : lic.decision.includes('Cancel') ? 'itam-b-crit' : 'itam-b-warn'}">${escapeHtml(lic.decision)}</span></td>
                    <td style="text-align:right;white-space:nowrap;">
                      ${isLead && !isReadOnly ? `
                        <button type="button" class="itam-mini-btn" style="padding:4px 8px;font-size:11px;" data-ren-dec="${escapeHtml(lic.id)}" data-ren-val="Renew Approved">✓ Approve</button>
                        <button type="button" class="itam-mini-btn" style="padding:4px 8px;font-size:11px;" data-ren-dec="${escapeHtml(lic.id)}" data-ren-val="Downsize / Negotiate">📉 Downsize</button>
                      ` : `<span style="font-size:11px;color:var(--text-muted);">Lead Review</span>`}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    `;
  }

  function renderFinopsTab(sum) {
    const byCat = LICENSE_CATEGORIES.map((cat) => {
      const list = sum.licStats.filter((x) => x.lic.category === cat);
      const spend = list.reduce((a, x) => a + x.m.annualSpend, 0);
      const waste = list.reduce((a, x) => a + x.m.reclaimableAnnualUsd, 0);
      return { cat, spend, waste, count: list.length };
    }).filter((c) => c.count > 0).sort((a, b) => b.spend - a.spend);
    const maxSpend = Math.max(1, ...byCat.map((c) => c.spend));

    const complianceFlags = [
      ...sum.licStats.filter((x) => x.m.overAllocated > 0).map((x) => ({ sev: 'crit', text: `${x.lic.vendor} (${x.lic.product}) is over-allocated by +${x.m.overAllocated} seat(s) — audit true-up penalty risk.` })),
      ...sum.licStats.filter((x) => x.m.optOutUrgent).map((x) => ({ sev: 'warn', text: `${x.lic.vendor} auto-renews in ${x.m.daysToRenew}d (${x.lic.noticeDays}d notice clause) — submit downsize notice immediately.` })),
      ...hardware.filter((h) => !h.encrypted || !h.edrActive).map((h) => ({ sev: 'crit', text: `Hardware ${h.assetTag} (${h.name}) fails MDM security baseline (${!h.encrypted ? 'Unencrypted Disk' : 'EDR Offline'}).` })),
      ...hardware.filter((h) => daysUntil(h.warrantyEnd) <= 30 && h.status !== 'Disposed').map((h) => ({ sev: 'warn', text: `Hardware ${h.assetTag} (${h.custodian}) warranty ${daysUntil(h.warrantyEnd) <= 0 ? 'EXPIRED' : `expires in ${daysUntil(h.warrantyEnd)}d`}.` }))
    ];

    return `
      <div class="itam-split">
        <section class="itam-card">
          <div class="itam-card-head">
            <span>💰 Annual SaaS Spend by Portfolio Category</span>
            <span class="itam-badge itam-b-ok">$${sum.annualSaasUsd.toLocaleString()}/yr</span>
          </div>
          <div class="itam-card-body">
            ${byCat.map((c) => {
              const pct = Math.max(8, Math.round((c.spend / maxSpend) * 100));
              return `
                <div class="itam-bar-row">
                  <div style="display:flex;justify-content:space-between;font-size:12.5px;gap:8px;flex-wrap:wrap;">
                    <strong>${escapeHtml(c.cat)} (${c.count})</strong>
                    <span style="font-family:var(--font-mono);"><strong>$${c.spend.toLocaleString()}/yr</strong> ${c.waste ? `<span style="color:var(--status-warn);">($${c.waste.toLocaleString()} idle)</span>` : ''}</span>
                  </div>
                  <div class="itam-bar-track"><div class="itam-bar-fill" style="width:${pct}%;background:var(--accent-gradient);"></div></div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <section class="itam-card">
          <div class="itam-card-head">
            <span>🛡️ ITAM Security &amp; Audit Compliance Radar (${complianceFlags.length})</span>
            <span class="itam-badge ${complianceFlags.length ? 'itam-b-warn' : 'itam-b-ok'}">${complianceFlags.length ? 'ACTION NEEDED' : 'AUDIT CLEAN'}</span>
          </div>
          <div class="itam-card-body">
            ${complianceFlags.length ? complianceFlags.map((f) => `
              <div style="padding:11px 13px;border-radius:11px;background:${f.sev === 'crit' ? 'rgba(244,63,94,0.12)' : 'rgba(245,158,11,0.12)'};border:1px solid ${f.sev === 'crit' ? 'rgba(244,63,94,0.38)' : 'rgba(245,158,11,0.38)'};font-size:12.5px;">
                <strong>${f.sev === 'crit' ? '🚨 CRITICAL:' : '⚠️ WARN:'}</strong> ${escapeHtml(f.text)}
              </div>
            `).join('') : `<div style="text-align:center;padding:24px;color:var(--status-ok);font-weight:700;">✓ All SaaS tiers and hardware endpoints pass ITAM audit compliance!</div>`}
          </div>
        </section>
      </div>
    `;
  }

  function renderNewAssetModal(team) {
    const isLic = ui.modalKind === 'license';
    return `
      <div class="modal-backdrop" id="itamModalBackdrop">
        <div class="itam-modal-box">
          <div class="itam-card-head">
            <span>+ Register ${isLic ? 'SaaS License Subscription' : 'Corporate Hardware Asset'}</span>
            <button type="button" class="icon-btn" id="itamCloseModalBtn">✕</button>
          </div>
          <div style="padding:18px 22px;display:flex;flex-direction:column;gap:12px;max-height:74vh;overflow-y:auto;">
            <div style="display:flex;gap:8px;">
              <button type="button" class="itam-mini-btn" style="flex:1;${isLic ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-mod-kind="license">🔑 SaaS License</button>
              <button type="button" class="itam-mini-btn" style="flex:1;${!isLic ? 'border-color:var(--accent-primary);background:rgba(14,165,233,0.18);' : ''}" data-mod-kind="hardware">💻 Hardware Asset</button>
            </div>

            ${isLic ? `
              <div class="itam-form-grid">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Vendor *</label>
                  <input type="text" id="itamNLVendor" class="itam-input" placeholder="e.g. Cloudflare / Slack" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Category</label>
                  <select id="itamNLCat" class="itam-select">
                    ${LICENSE_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Product / Plan Name *</label>
                <input type="text" id="itamNLProd" class="itam-input" placeholder="e.g. Enterprise Grid + Security Add-On" />
              </div>
              <div class="itam-form-grid">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Purchased Seats</label>
                  <input type="number" id="itamNLPurch" class="itam-input" value="25" min="1" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Monthly Cost / Seat ($)</label>
                  <input type="number" id="itamNLCost" class="itam-input" value="35" min="0" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Owner</label>
                  <select id="itamNLOwner" class="itam-select">
                    ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Renewal Date</label>
                  <input type="date" id="itamNLRen" class="itam-input" value="2027-03-15" />
                </div>
              </div>
            ` : `
              <div class="itam-form-grid">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Asset Tag *</label>
                  <input type="text" id="itamNHTag" class="itam-input" style="font-family:var(--font-mono);" placeholder="CAI-BLR-MBP-045" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Device Type</label>
                  <select id="itamNHType" class="itam-select">
                    <option value="Laptop">Laptop</option>
                    <option value="Security Key">Security Key</option>
                    <option value="Monitor / Dock">Monitor / Dock</option>
                    <option value="Test Device">Test Device</option>
                  </select>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Model &amp; Spec *</label>
                <input type="text" id="itamNHName" class="itam-input" placeholder="e.g. MacBook Pro 14 M4 Pro (32GB)" />
              </div>
              <div class="itam-form-grid">
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Serial Number *</label>
                  <input type="text" id="itamNHSer" class="itam-input" style="font-family:var(--font-mono);" placeholder="C02..." />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:var(--text-secondary);margin-bottom:4px;">Custodian</label>
                  <select id="itamNHCust" class="itam-select">
                    <option value="IT Stock Pool">IT Stock Pool</option>
                    ${team.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}
                  </select>
                </div>
              </div>
            `}
          </div>
          <div style="padding:14px 22px;background:var(--bg-elevated);border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn-secondary" id="itamCancelModalBtn">Cancel</button>
            <button type="button" class="btn-primary" id="itamSaveNewBtn">Register Record</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. EVENT WIRING
     ------------------------------------------------------------------------ */
  function wireEvents(ctx, activeLic, activeHw, sum, team, user, isLead, isReadOnly) {
    const q = (id) => activeContainer.querySelector(`#${id}`);

    // Sub-tabs
    activeContainer.querySelectorAll('[data-itam-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.dataset.itamTab; renderUI(ctx); });
    });

    // Header Actions
    q('itamNewBtn')?.addEventListener('click', () => { if (!isReadOnly) { ui.showNewModal = true; renderUI(ctx); } });

    q('itamExportCsvBtn')?.addEventListener('click', () => {
      const head = 'Kind,ID,Name,Category/Type,Status/Decision,Owner/Custodian,Annual or CapEx USD,Notes\n';
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = [
        ...licenses.map((l) => ['SaaS License', l.id, `${l.vendor} — ${l.product}`, l.category, l.decision, l.owner, analyzeLicense(l).annualSpend, l.notes]),
        ...hardware.map((h) => ['Hardware', h.assetTag, h.name, h.type, h.status, h.custodian, h.purchaseUsd, h.notes])
      ].map((r) => r.map(esc).join(',')).join('\n');
      downloadFile(head + rows, `ops360-itam-ledger-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
      ctx.toast('Exported full ITAM license & hardware audit ledger (.csv).');
    });

    q('itamAiOptBtn')?.addEventListener('click', async () => {
      if (!window.OpsAI) { ctx.toast('Load Part 03 AI Gateway first.'); return; }
      ui.aiBusy = true;
      renderUI(ctx);
      try {
        const licLines = sum.licStats.map(({ lic, m }) =>
          `${lic.vendor} ${lic.product}: ${lic.active30dSeats}/${lic.purchasedSeats} active (${m.idleSeats} idle, over=${m.overAllocated}), $${m.annualSpend}/yr, renews in ${m.daysToRenew}d`
        ).join('\n');
        const hwIssues = hardware.filter((h) => !h.encrypted || daysUntil(h.warrantyEnd) <= 30).map((h) => `${h.assetTag} (${h.name}): encrypted=${h.encrypted}, warranty=${daysUntil(h.warrantyEnd)}d`).join('\n');
        ui.aiBrief = await window.OpsAI.ask({
          task: 'handover',
          prompt: `Act as an ITAM & SaaS FinOps Director advising Team Lead Dayanidhi.\n\nSAAS PORTFOLIO ($${sum.annualSaasUsd.toLocaleString()}/yr | $${sum.reclaimableUsd.toLocaleString()}/yr reclaimable):\n${licLines}\n\nHARDWARE ALERTS:\n${hwIssues || 'None'}\n\nProvide: (1) Top 3 Immediate Seat-Reclamation & Negotiation Moves before auto-renew lock, (2) Datadog True-Up Mitigation Strategy, and (3) Endpoint Security Remediation Priority.`
        });
      } finally {
        ui.aiBusy = false;
        renderUI(ctx);
      }
    });

    q('itamCopyAiBtn')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(ui.aiBrief?.text || '');
      ctx.toast('Copied AI ITAM Strategy Brief.');
    });
    q('itamCloseAiBtn')?.addEventListener('click', () => { ui.aiBrief = null; renderUI(ctx); });

    // Licenses Tab
    q('itamSearchInp')?.addEventListener('input', (e) => {
      ui.search = e.target.value;
      const pos = e.target.selectionStart;
      renderUI(ctx).then(() => {
        const el = activeContainer?.querySelector('#itamSearchInp');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      });
    });
    q('itamCatSel')?.addEventListener('change', (e) => { ui.catFilter = e.target.value; renderUI(ctx); });

    q('itamResetBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Restore Default ITAM Inventory'))) return;
      licenses = buildSeedLicenses();
      hardware = buildSeedHardware();
      ui.selectedLicId = licenses[0].id;
      ui.selectedHwId = hardware[0].id;
      await persist();
      ctx.toast('Restored default ITAM inventory.');
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-pick-lic]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedLicId = el.dataset.pickLic; renderUI(ctx); });
    });

    q('itamJumpCmdbBtn')?.addEventListener('click', () => window.OpsModules?.open('itil-cmdb-explorer'));
    q('itamJumpCatBtn')?.addEventListener('click', () => {
      const id = window.OpsModules?.manifest?.find((m) => String(m.part) === '12')?.id || 'itil-service-catalog';
      window.OpsModules?.open(id);
    });

    q('itamReclaimBtn')?.addEventListener('click', async () => {
      if (!activeLic || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Reclaim Idle SaaS Seats'))) return;
      const m = analyzeLicense(activeLic);
      if (m.idleSeats <= 0) return;
      const savedYr = m.reclaimableAnnualUsd;
      activeLic.reclaimedTotal = Number(activeLic.reclaimedTotal || 0) + m.idleSeats;
      activeLic.assignedSeats = activeLic.active30dSeats;
      activeLic.purchasedSeats = Math.max(activeLic.active30dSeats, activeLic.purchasedSeats - m.idleSeats);
      activeLic.notes = `Reclaimed ${m.idleSeats} idle seat(s) by ${user.name} on ${new Date().toLocaleDateString()} (saved $${savedYr.toLocaleString()}/yr).`;
      await persist();
      window.OpsGuard?.log('itam:seats_reclaimed', `Reclaimed ${m.idleSeats} idle ${activeLic.vendor} seat(s) — saved $${savedYr.toLocaleString()}/yr.`, 'info');
      ctx.toast(`♻️ Reclaimed ${m.idleSeats} ${activeLic.vendor} seat(s) — saved $${savedYr.toLocaleString()}/yr!`);
      renderUI(ctx);
    });

    q('itamSaveLicBtn')?.addEventListener('click', async () => {
      if (!activeLic || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Update SaaS License Settings'))) return;
      activeLic.purchasedSeats = Math.max(1, Number(q('itamEdPurch')?.value || activeLic.purchasedSeats));
      activeLic.decision = q('itamEdDec')?.value || activeLic.decision;
      await persist();
      window.OpsGuard?.log('itam:license_updated', `Updated ${activeLic.vendor} (${activeLic.id}) seats=${activeLic.purchasedSeats}, decision=${activeLic.decision}.`, 'info');
      ctx.toast(`Saved contract settings for ${activeLic.vendor}.`);
      renderUI(ctx);
    });

    q('itamSpawnLicCaseBtn')?.addEventListener('click', async () => {
      if (!activeLic || isReadOnly) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const m = analyzeLicense(activeLic);
      const created = await window.OpsTickets.create({
        itilType: 'Service Request',
        subject: `[ITAM ${activeLic.id}] ${activeLic.vendor} ${m.overAllocated > 0 ? 'Seat True-Up' : 'Contract Renewal'} (${activeLic.contractRef})`,
        description: `Spawned from Part 32 ITAM Lifecycle Tracker.\nProduct: ${activeLic.product}\nSeats: ${activeLic.active30dSeats} active / ${activeLic.assignedSeats} assigned / ${activeLic.purchasedSeats} purchased\nAnnual Spend: $${m.annualSpend.toLocaleString()} | Renews in ${m.daysToRenew}d`,
        accountName: 'Internal IT Procurement',
        contactName: activeLic.owner,
        priority: m.overAllocated > 0 || m.optOutUrgent ? 'P1' : 'P2',
        status: 'Working',
        queue: 'Billing & Licensing',
        owner: activeLic.owner,
        cmdbCi: activeLic.linkedCi || 'svc-api-edge',
        origin: 'ITAM Lifecycle Tracker',
        tags: ['itam', 'license', activeLic.vendor.toLowerCase()]
      });
      ctx.toast(`🎫 Spawned Salesforce ITAM Case #${created.caseNumber} for ${activeLic.vendor}!`);
    });

    // Hardware Tab
    q('itamHwStFilter')?.addEventListener('change', (e) => { ui.hwStateFilter = e.target.value; renderUI(ctx); });
    activeContainer.querySelectorAll('[data-pick-hw]').forEach((el) => {
      el.addEventListener('click', () => { ui.selectedHwId = el.dataset.pickHw; renderUI(ctx); });
    });

    q('itamSaveHwBtn')?.addEventListener('click', async () => {
      if (!activeHw || isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Update Hardware Custody'))) return;
      activeHw.custodian = q('itamHwCustSel')?.value || activeHw.custodian;
      activeHw.status = q('itamHwStateSel')?.value || activeHw.status;
      activeHw.encrypted = Boolean(q('itamHwEncChk')?.checked);
      activeHw.edrActive = Boolean(q('itamHwEdrChk')?.checked);
      await persist();
      window.OpsGuard?.log('itam:hardware_updated', `Updated hardware ${activeHw.assetTag} -> ${activeHw.status} (${activeHw.custodian}, encrypted=${activeHw.encrypted}).`, 'info');
      ctx.toast(`Updated custody & compliance for ${activeHw.assetTag}!`);
      renderUI(ctx);
    });

    q('itamSpawnHwCaseBtn')?.addEventListener('click', async () => {
      if (!activeHw || isReadOnly) return;
      const ok = await ensureTicketsEngine();
      if (!ok || !window.OpsTickets) { ctx.toast('Part 07 Queue not available.'); return; }
      const created = await window.OpsTickets.create({
        itilType: 'Service Request',
        subject: `[ITAM HW] ${activeHw.assetTag} (${activeHw.name}) — Custody / Compliance Action`,
        description: `Hardware Asset: ${activeHw.name} (S/N ${activeHw.serial})\nCustodian: ${activeHw.custodian}\nState: ${activeHw.status} | Encrypted: ${activeHw.encrypted} | EDR: ${activeHw.edrActive}\nNotes: ${activeHw.notes}`,
        accountName: 'Internal Corporate IT',
        contactName: activeHw.custodian,
        priority: !activeHw.encrypted ? 'P1' : 'P2',
        status: 'Working',
        queue: 'L2 Product Support',
        owner: user.name,
        cmdbCi: activeHw.linkedCi || 'ec2-ops-gateway-01',
        origin: 'ITAM Hardware Registry',
        tags: ['itam-hardware', activeHw.type.toLowerCase()]
      });
      ctx.toast(`🎫 Spawned IT Hardware Case #${created.caseNumber} for ${activeHw.assetTag}!`);
    });

    // Renewals Tab Decisions
    activeContainer.querySelectorAll('[data-ren-dec]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!isLead || isReadOnly) return;
        const l = licenses.find((x) => x.id === btn.dataset.renDec);
        if (!l) return;
        l.decision = btn.dataset.renVal;
        await persist();
        window.OpsGuard?.log('itam:renewal_decision', `${user.name} set renewal decision for ${l.vendor} (${l.id}) -> ${l.decision}.`, 'info');
        ctx.toast(`Set ${l.vendor} renewal decision → ${l.decision}.`);
        renderUI(ctx);
      });
    });

    // New Asset / License Modal
    const closeMod = () => { ui.showNewModal = false; renderUI(ctx); };
    q('itamCloseModalBtn')?.addEventListener('click', closeMod);
    q('itamCancelModalBtn')?.addEventListener('click', closeMod);
    q('itamModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'itamModalBackdrop') closeMod(); });
    activeContainer.querySelectorAll('[data-mod-kind]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.modalKind = btn.dataset.modKind; renderUI(ctx); });
    });

    q('itamSaveNewBtn')?.addEventListener('click', async () => {
      if (isReadOnly || (window.OpsGuard && !window.OpsGuard.guardAction('ticket:bulk_actions', 'Add ITAM License or Hardware Asset'))) return;
      if (ui.modalKind === 'license') {
        const vendor = (q('itamNLVendor')?.value || '').trim();
        const product = (q('itamNLProd')?.value || '').trim();
        if (!vendor || !product) { ctx.toast('Vendor and Product Name are required.'); return; }
        const renStr = (q('itamNLRen')?.value || '2027-03-15').trim();
        const renDt = new Date(renStr);
        if (Number.isNaN(renDt.getTime())) { ctx.toast('Enter a valid renewal date (YYYY-MM-DD).'); return; }
        const purch = Math.max(1, Number(q('itamNLPurch')?.value || 10));
        const created = {
          id: 'LIC-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
          vendor,
          product,
          category: q('itamNLCat')?.value || LICENSE_CATEGORIES[0],
          linkedCi: '',
          purchasedSeats: purch,
          assignedSeats: purch,
          active30dSeats: Math.max(1, Math.round(purch * 0.85)),
          unitMonthlyUsd: Math.max(0, Number(q('itamNLCost')?.value || 25)),
          renewalDate: renDt.toISOString(),
          noticeDays: 30,
          autoRenew: false,
          decision: 'Under Review',
          owner: q('itamNLOwner')?.value || user.name,
          contractRef: `${vendor.slice(0, 4).toUpperCase()}-2026-${Math.floor(100 + Math.random() * 899)}`,
          reclaimedTotal: 0,
          notes: `Registered by ${user.name} via Part 32 ITAM Tracker.`
        };
        licenses.unshift(created);
        ui.selectedLicId = created.id;
        ui.tab = 'licenses';
        await persist();
        window.OpsGuard?.log('itam:license_added', `Registered SaaS subscription ${created.id}: ${created.vendor} ${created.product}.`, 'info');
        ctx.toast(`Registered SaaS license ${created.id} (${created.vendor})!`);
      } else {
        const tag = (q('itamNHTag')?.value || '').trim().toUpperCase();
        const name = (q('itamNHName')?.value || '').trim();
        const serial = (q('itamNHSer')?.value || '').trim();
        if (!tag || !name || !serial) { ctx.toast('Asset Tag, Model, and Serial Number are required.'); return; }
        const cust = q('itamNHCust')?.value || 'IT Stock Pool';
        const created = {
          id: 'AST-' + Date.now().toString(36).toUpperCase().slice(-4) + '-' + Math.floor(10 + Math.random() * 89),
          assetTag: tag,
          name,
          type: q('itamNHType')?.value || 'Laptop',
          serial,
          custodian: cust,
          location: 'Bengaluru HQ',
          status: cust === 'IT Stock Pool' ? 'In Stock' : 'Assigned',
          linkedCi: '',
          purchaseUsd: 2100,
          warrantyEnd: new Date(Date.now() + 730 * 86400000).toISOString(),
          encrypted: true,
          edrActive: true,
          osVersion: 'Current Baseline',
          notes: `Registered by ${user.name} via Part 32 ITAM Tracker.`
        };
        hardware.unshift(created);
        ui.selectedHwId = created.id;
        ui.tab = 'hardware';
        await persist();
        window.OpsGuard?.log('itam:hardware_added', `Registered hardware asset ${created.assetTag} (${created.name}).`, 'info');
        ctx.toast(`Registered hardware asset ${created.assetTag}!`);
      }
      ui.showNewModal = false;
      renderUI(ctx);
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL (EXACT PART 32 MANIFEST ID)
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