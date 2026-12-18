/* ==========================================================================
   PART 02: OpsCommand 360 — Unified IndexedDB Vault & GitHub Gist Cloud Sync
   File: js/itil-vault-db.js
   Exposes: window.OpsVault (Global namespaced persistence API for Parts 03–50)
   Registers: OpsModules.register('itil-vault-db', ...)
   ========================================================================== */
(function () {
  'use strict';

  const MODULE_ID = 'itil-vault-db';
  const DB_NAME = 'OpsCommand360_Vault_v1';
  const DB_VERSION = 1;
  const STORE_NAME = 'records';
  const LS_FALLBACK_PREFIX = 'ops360_vdb_rec::';
  const GIST_CFG_KEY = 'ops360_gist_sync_cfg_v1';
  const DELETED_UIDS_KEY = 'ops360_vdb_deleted_v1';
  const GIST_FILENAME = 'opscommand360-vault-sync.json';

  function loadDeletedMap() {
    try { return JSON.parse(localStorage.getItem(DELETED_UIDS_KEY) || '{}') || {}; } catch { return {}; }
  }
  function markDeletedUid(uid) {
    try {
      const m = loadDeletedMap();
      m[uid] = Date.now();
      localStorage.setItem(DELETED_UIDS_KEY, JSON.stringify(m));
    } catch {}
  }
  function unmarkDeletedUid(uid) {
    try {
      const m = loadDeletedMap();
      if (uid in m) { delete m[uid]; localStorage.setItem(DELETED_UIDS_KEY, JSON.stringify(m)); }
    } catch {}
  }

  /* ------------------------------------------------------------------------
     1. SCOPED MODULE CSS (vdb- prefix for complete isolation)
     ------------------------------------------------------------------------ */
  function injectStyles() {
    if (document.getElementById('vdb-styles')) return;
    const style = document.createElement('style');
    style.id = 'vdb-styles';
    style.textContent = `
      .vdb-wrap { display: flex; flex-direction: column; gap: 18px; max-width: 1220px; margin: 0 auto; }
      .vdb-header {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 14px;
        padding: 18px 20px; border-radius: var(--radius-lg); background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .vdb-header h2 { margin: 0 0 4px; font-size: 19px; display: flex; align-items: center; gap: 8px; }
      .vdb-header p { margin: 0; font-size: 12.5px; color: var(--text-secondary); }
      .vdb-toolbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }

      .vdb-stats {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 12px;
      }
      .vdb-stat {
        padding: 14px 16px; border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
      }
      .vdb-stat-lbl { font-size: 11px; text-transform: uppercase; font-weight: 700; color: var(--text-muted); }
      .vdb-stat-val { font-size: 22px; font-weight: 800; margin: 3px 0; font-family: var(--font-mono); }
      .vdb-stat-sub { font-size: 11.5px; color: var(--text-secondary); }

      .vdb-card {
        border-radius: var(--radius-md); background: var(--bg-surface);
        border: 1px solid var(--border-subtle); overflow: hidden;
      }
      .vdb-card-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 13px 16px; background: var(--bg-elevated); border-bottom: 1px solid var(--border-subtle);
      }
      .vdb-card-title { font-weight: 700; font-size: 13.5px; display: flex; align-items: center; gap: 8px; }
      .vdb-card-body { padding: 16px; }

      .vdb-gist-grid {
        display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center;
      }
      @media (max-width: 720px) { .vdb-gist-grid { grid-template-columns: 1fr; } }
      .vdb-input, .vdb-select, .vdb-textarea {
        width: 100%; padding: 9px 11px; border-radius: var(--radius-sm);
        border: 1px solid var(--border-strong); background: var(--bg-root);
        color: var(--text-primary); font-size: 13px; outline: none; font-family: var(--font-sans);
      }
      .vdb-textarea { font-family: var(--font-mono); font-size: 12px; min-height: 150px; resize: vertical; }
      .vdb-input:focus, .vdb-textarea:focus { border-color: var(--accent-primary); }

      .vdb-gist-meta {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-subtle);
        font-size: 12px; color: var(--text-secondary);
      }

      .vdb-search-row { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 12px; }
      .vdb-search-row input { flex: 1; min-width: 220px; }

      .vdb-ns-list { display: flex; flex-direction: column; gap: 10px; }
      .vdb-ns-item {
        border: 1px solid var(--border-subtle); border-radius: var(--radius-md);
        background: var(--bg-surface); overflow: hidden;
      }
      .vdb-ns-head {
        width: 100%; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
        padding: 12px 15px; background: var(--bg-elevated); border: none; color: var(--text-primary);
        cursor: pointer; text-align: left;
      }
      .vdb-ns-head:hover { background: var(--bg-hover); }
      .vdb-ns-left { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 13.5px; }
      .vdb-ns-meta { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: var(--text-secondary); }
      .vdb-ns-body { padding: 12px 15px; border-top: 1px solid var(--border-subtle); }

      .vdb-rec-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .vdb-rec-table th {
        text-align: left; font-size: 11px; text-transform: uppercase; color: var(--text-muted);
        padding: 7px 8px; border-bottom: 1px solid var(--border-subtle);
      }
      .vdb-rec-table td {
        padding: 8px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle;
      }
      .vdb-rec-table tr:last-child td { border-bottom: none; }
      .vdb-actions-cell { display: flex; flex-wrap: wrap; gap: 5px; justify-content: flex-end; }

      .vdb-mini-btn {
        padding: 4px 8px; border-radius: 5px; border: 1px solid var(--border-strong);
        background: var(--bg-elevated); color: var(--text-primary); font-size: 11px;
        font-weight: 600; cursor: pointer;
      }
      .vdb-mini-btn:hover { border-color: var(--accent-primary); background: var(--bg-hover); }
      .vdb-mini-btn.danger:hover { border-color: var(--status-crit); color: var(--status-crit); }
      .vdb-mini-btn.pinned { border-color: var(--status-warn); color: var(--status-warn); background: rgba(245, 158, 11, 0.12); }

      .vdb-badge {
        display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px;
        font-size: 11px; font-weight: 700; font-family: var(--font-mono);
      }
      .vdb-badge-ok { background: rgba(16, 185, 129, 0.15); color: var(--status-ok); }
      .vdb-badge-warn { background: rgba(245, 158, 11, 0.16); color: var(--status-warn); }
      .vdb-badge-info { background: rgba(56, 189, 248, 0.16); color: var(--status-info); }
      .vdb-badge-muted { background: rgba(148, 163, 184, 0.14); color: var(--text-secondary); }

      .vdb-modal-box {
        width: 100%; max-width: 640px; background: var(--bg-surface);
        border: 1px solid var(--border-strong); border-radius: var(--radius-lg);
        box-shadow: var(--shadow-lg); overflow: hidden;
      }
      .vdb-modal-foot {
        display: flex; justify-content: flex-end; gap: 8px; padding: 12px 16px;
        background: var(--bg-elevated); border-top: 1px solid var(--border-subtle);
      }
      .vdb-form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 10px; }
      @media (max-width: 600px) { .vdb-form-row { grid-template-columns: 1fr; } }
    `;
    document.head.appendChild(style);
  }

  /* ------------------------------------------------------------------------
     2. INDEXEDDB + LOCALSTORAGE FALLBACK ENGINE
     ------------------------------------------------------------------------ */
  let dbInstance = null;
  let dbInitPromise = null;
  let storageEngine = 'IndexedDB';

  function calcBytes(obj) {
    try {
      return new Blob([JSON.stringify(obj)]).size;
    } catch {
      return JSON.stringify(obj || '').length;
    }
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function openDB() {
    if (dbInitPromise) return dbInitPromise;
    dbInitPromise = new Promise((resolve) => {
      if (!window.indexedDB) {
        storageEngine = 'LocalStorage';
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'uid' });
            store.createIndex('ns', 'ns', { unique: false });
            store.createIndex('updatedAt', 'updatedAt', { unique: false });
          }
        };
        req.onsuccess = (e) => {
          dbInstance = e.target.result;
          dbInstance.onversionchange = () => { dbInstance?.close(); dbInstance = null; dbInitPromise = null; };
          dbInstance.onclose = () => { dbInstance = null; dbInitPromise = null; };
          storageEngine = 'IndexedDB';
          resolve(dbInstance);
        };
        req.onblocked = () => {
          storageEngine = 'LocalStorage';
          dbInitPromise = null;
          resolve(null);
        };
        req.onerror = () => {
          storageEngine = 'LocalStorage';
          dbInitPromise = null;
          resolve(null);
        };
      } catch {
        storageEngine = 'LocalStorage';
        dbInitPromise = null;
        resolve(null);
      }
    });
    return dbInitPromise;
  }

  async function idbGet(uid) {
    const db = await openDB();
    if (!db) {
      try {
        const raw = localStorage.getItem(LS_FALLBACK_PREFIX + uid);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(uid);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(record) {
    const db = await openDB();
    if (!db) {
      localStorage.setItem(LS_FALLBACK_PREFIX + record.uid, JSON.stringify(record));
      return record;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbDelete(uid) {
    const db = await openDB();
    if (!db) {
      localStorage.removeItem(LS_FALLBACK_PREFIX + uid);
      return true;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(uid);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbGetAll() {
    const db = await openDB();
    if (!db) {
      const list = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LS_FALLBACK_PREFIX)) {
          try { list.push(JSON.parse(localStorage.getItem(k))); } catch {}
        }
      }
      return list;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  /* ------------------------------------------------------------------------
     3. GITHUB GIST PRIVATE CLOUD SYNC ENGINE
     ------------------------------------------------------------------------ */
  function loadGistCfg() {
    try {
      return JSON.parse(localStorage.getItem(GIST_CFG_KEY)) || {
        token: '',
        gistId: '',
        autoSync: false,
        lastSyncAt: null,
        lastStatus: 'Local Only'
      };
    } catch {
      return { token: '', gistId: '', autoSync: false, lastSyncAt: null, lastStatus: 'Local Only' };
    }
  }

  function saveGistCfg(patch) {
    const next = { ...loadGistCfg(), ...patch };
    localStorage.setItem(GIST_CFG_KEY, JSON.stringify(next));
    return next;
  }

  async function gistHeaders(token) {
    return {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  async function findOrCreateGist(token) {
    const headers = await gistHeaders(token);
    // 1. Search existing user gists for opscommand360-vault-sync.json
    const listRes = await fetch('https://api.github.com/gists?per_page=100', { headers });
    if (!listRes.ok) throw new Error(`GitHub auth failed (${listRes.status}). Check token 'gist' scope.`);
    const gists = await listRes.json();
    const existing = gists.find((g) => g.files && g.files[GIST_FILENAME]);
    if (existing) return existing.id;

    // 2. Create new private Gist
    const snapshot = await OpsVault.exportJSON();
    const createRes = await fetch('https://api.github.com/gists', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        description: 'OpsCommand 360 (Dayanidhi) — Private Cross-Device ITIL Vault Sync',
        public: false,
        files: {
          [GIST_FILENAME]: { content: JSON.stringify(snapshot, null, 2) }
        }
      })
    });
    if (!createRes.ok) throw new Error(`Could not create private Gist (${createRes.status}).`);
    const created = await createRes.json();
    return created.id;
  }

  let autoSyncTimer = null;
  function scheduleAutoSync() {
    const cfg = loadGistCfg();
    if (!cfg.token || !cfg.gistId || !cfg.autoSync) return;
    if (autoSyncTimer) clearTimeout(autoSyncTimer);
    autoSyncTimer = setTimeout(() => {
      OpsVault.gistSync('merge').catch(() => {});
    }, 3500);
  }

  /* ------------------------------------------------------------------------
     4. PUBLIC GLOBAL API: window.OpsVault
     ------------------------------------------------------------------------ */
  const OpsVault = {
    getEngine: () => storageEngine,
    getGistConfig: loadGistCfg,

    async init() {
      await openDB();
      // Seed initial Dayanidhi workspace metadata if vault is completely empty
      const all = await idbGetAll();
      if (all.length === 0) {
        await this.ns('ops_profile').set('owner_profile', {
          name: 'Dayanidhi',
          role: 'Product Support Specialist & Team Lead',
          timezone: 'Asia/Kolkata',
          slaTargets: { P0: '15m', P1: '30m', P2: '4h', P3: '24h' },
          initializedAt: new Date().toISOString()
        }, { pinned: true });

        await this.ns('ops_notes').set('shift_handover_pin', {
          title: 'Dayanidhi Shift Checklist',
          checklist: [
            'Review open P0/P1 queue & SLA timers',
            'Check Datadog p95 latency & 5xx spike alerts',
            'Audit L3 Engineering escalations & pending CAB changes'
          ]
        }, { pinned: true });
      }
      return storageEngine;
    },

    ns(namespace) {
      const cleanNs = String(namespace || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
      return {
        async get(key, fallback = null) {
          const rec = await idbGet(`${cleanNs}::${key}`);
          if (!rec) return fallback;
          if (rec.expiresAt && rec.expiresAt < Date.now()) {
            await idbDelete(rec.uid);
            return fallback;
          }
          return rec.value;
        },
        async getRecord(key) {
          return idbGet(`${cleanNs}::${key}`);
        },
        async set(key, value, opts = {}) {
          const uid = `${cleanNs}::${key}`;
          const prev = await idbGet(uid);
          const now = Date.now();
          const record = {
            uid,
            ns: cleanNs,
            key: String(key),
            value,
            pinned: opts.pinned !== undefined ? !!opts.pinned : (prev ? !!prev.pinned : false),
            expiresAt: opts.ttlMs ? now + Number(opts.ttlMs) : (opts.expiresAt || null),
            createdAt: prev ? prev.createdAt : now,
            updatedAt: now,
            sizeBytes: calcBytes(value)
          };
          unmarkDeletedUid(uid);
          await idbPut(record);
          window.OpsBus?.emit('vault:changed', { action: 'set', ns: cleanNs, key });
          scheduleAutoSync();
          return record;
        },
        async remove(key) {
          const uid = `${cleanNs}::${key}`;
          markDeletedUid(uid);
          await idbDelete(uid);
          window.OpsBus?.emit('vault:changed', { action: 'remove', ns: cleanNs, key });
          scheduleAutoSync();
        },
        async list() {
          const all = await idbGetAll();
          const now = Date.now();
          return all
            .filter((r) => r.ns === cleanNs && (!r.expiresAt || r.expiresAt >= now))
            .sort((a, b) => b.updatedAt - a.updatedAt);
        },
        async clear(keepPinned = true) {
          const items = await this.list();
          let removed = 0;
          for (const r of items) {
            if (keepPinned && r.pinned) continue;
            await idbDelete(r.uid);
            removed++;
          }
          window.OpsBus?.emit('vault:changed', { action: 'clear', ns: cleanNs, removed });
          scheduleAutoSync();
          return removed;
        }
      };
    },

    async listAll() {
      const records = await idbGetAll();
      records.sort((a, b) => b.updatedAt - a.updatedAt);
      const grouped = {};
      let totalBytes = 0;
      let pinnedCount = 0;
      let expiredCount = 0;
      const now = Date.now();

      for (const r of records) {
        if (!grouped[r.ns]) grouped[r.ns] = { ns: r.ns, items: [], bytes: 0, pinned: 0 };
        grouped[r.ns].items.push(r);
        grouped[r.ns].bytes += r.sizeBytes || 0;
        if (r.pinned) { grouped[r.ns].pinned++; pinnedCount++; }
        if (r.expiresAt && r.expiresAt < now) expiredCount++;
        totalBytes += r.sizeBytes || 0;
      }

      return {
        records,
        namespaces: Object.values(grouped).sort((a, b) => a.ns.localeCompare(b.ns)),
        totalRecords: records.length,
        totalBytes,
        pinnedCount,
        expiredCount
      };
    },

    async togglePin(uid) {
      const rec = await idbGet(uid);
      if (!rec) return null;
      rec.pinned = !rec.pinned;
      rec.updatedAt = Date.now();
      await idbPut(rec);
      window.OpsBus?.emit('vault:changed', { action: 'pin', uid, pinned: rec.pinned });
      scheduleAutoSync();
      return rec;
    },

    async deleteUid(uid) {
      markDeletedUid(uid);
      await idbDelete(uid);
      window.OpsBus?.emit('vault:changed', { action: 'delete', uid });
      scheduleAutoSync();
    },

    async sweepExpired() {
      const all = await idbGetAll();
      const now = Date.now();
      let count = 0;
      for (const r of all) {
        if (r.expiresAt && r.expiresAt < now) {
          await idbDelete(r.uid);
          count++;
        }
      }
      window.OpsBus?.emit('vault:changed', { action: 'sweep', count });
      return count;
    },

    async wipeUnpinned(targetNs = null) {
      const all = await idbGetAll();
      let count = 0;
      for (const r of all) {
        if (targetNs && r.ns !== targetNs) continue;
        if (r.pinned) continue;
        markDeletedUid(r.uid);
        await idbDelete(r.uid);
        count++;
      }
      window.OpsBus?.emit('vault:changed', { action: 'wipe_unpinned', targetNs, count });
      scheduleAutoSync();
      return count;
    },

    async exportJSON(filterNs = null) {
      const all = await idbGetAll();
      const now = Date.now();
      const filtered = all.filter((r) => (!filterNs || r.ns === filterNs) && (!r.expiresAt || r.expiresAt >= now));
      return {
        schema: 'opscommand360-vault-v1',
        owner: 'Dayanidhi',
        exportedAt: new Date().toISOString(),
        recordCount: filtered.length,
        records: filtered
      };
    },

    async mergeJSON(payload) {
      if (!payload || !Array.isArray(payload.records)) {
        throw new Error('Invalid OpsCommand 360 vault sync JSON format.');
      }
      const deletedMap = loadDeletedMap();
      let added = 0, updated = 0, skipped = 0;
      for (const incoming of payload.records) {
        if (!incoming || !incoming.uid || !incoming.ns || !incoming.key) { skipped++; continue; }
        const delAt = deletedMap[incoming.uid] || 0;
        if (delAt > (incoming.updatedAt || 0)) { skipped++; continue; }
        const existing = await idbGet(incoming.uid);
        if (!existing) {
          await idbPut({ ...incoming, sizeBytes: incoming.sizeBytes || calcBytes(incoming.value) });
          added++;
        } else if ((incoming.updatedAt || 0) > (existing.updatedAt || 0)) {
          await idbPut({ ...incoming, sizeBytes: incoming.sizeBytes || calcBytes(incoming.value) });
          updated++;
        } else {
          skipped++;
        }
      }
      window.OpsBus?.emit('vault:merged', { added, updated, skipped });
      return { added, updated, skipped };
    },

    async gistConnect(token) {
      const cleanToken = (token || '').trim();
      if (!cleanToken) throw new Error('Please paste a GitHub Personal Access Token with gist scope.');
      saveGistCfg({ lastStatus: 'Connecting...' });
      const gistId = await findOrCreateGist(cleanToken);
      saveGistCfg({ token: cleanToken, gistId, autoSync: true, lastStatus: 'Connected' });
      return this.gistSync('merge');
    },

    async gistSync(mode = 'merge') {
      const cfg = loadGistCfg();
      if (!cfg.token || !cfg.gistId) throw new Error('GitHub Gist is not connected.');
      const headers = await gistHeaders(cfg.token);
      saveGistCfg({ lastStatus: 'Syncing...' });

      let mergeStats = { added: 0, updated: 0, skipped: 0 };

      try {
        // Pull remote & merge unless force-pushing
        if (mode === 'merge' || mode === 'pull') {
          const getRes = await fetch(`https://api.github.com/gists/${cfg.gistId}`, { headers });
          if (!getRes.ok) throw new Error(`Failed reading Gist (${getRes.status}).`);
          const gistData = await getRes.json();
          const fileObj = gistData.files && gistData.files[GIST_FILENAME];
          if (fileObj) {
            let content = fileObj.content;
            if (fileObj.truncated && fileObj.raw_url) {
              const rawRes = await fetch(fileObj.raw_url);
              if (!rawRes.ok) throw new Error(`Failed reading Gist raw payload (${rawRes.status}).`);
              content = await rawRes.text();
            }
            if (content) {
              mergeStats = await this.mergeJSON(JSON.parse(content));
            }
          }
        }

        // Push merged snapshot back to Gist
        if (mode === 'merge' || mode === 'push') {
          const snapshot = await this.exportJSON();
          const patchRes = await fetch(`https://api.github.com/gists/${cfg.gistId}`, {
            method: 'PATCH',
            headers,
            body: JSON.stringify({
              files: {
                [GIST_FILENAME]: { content: JSON.stringify(snapshot, null, 2) }
              }
            })
          });
          if (!patchRes.ok) throw new Error(`Failed updating Gist (${patchRes.status}).`);
        }

        const syncedAt = new Date().toISOString();
        saveGistCfg({ lastSyncAt: syncedAt, lastStatus: 'Synced' });
        window.OpsBus?.emit('vault:gist_synced', { mode, syncedAt, mergeStats });
        return { syncedAt, mergeStats, gistId: cfg.gistId };
      } catch (err) {
        saveGistCfg({ lastStatus: `Error: ${err.message}`.slice(0, 60) });
        throw err;
      }
    },

    gistDisconnect() {
      localStorage.removeItem(GIST_CFG_KEY);
      window.OpsBus?.emit('vault:gist_disconnected', {});
    }
  };

  window.OpsVault = OpsVault;
  OpsVault.init().catch((err) => console.warn('OpsVault init warning:', err));

  /* ------------------------------------------------------------------------
     5. MODULE UI (MOUNT / UNMOUNT)
     ------------------------------------------------------------------------ */
  let activeContainer = null;
  let unsubBus = null;
  const uiState = {
    expandedNs: new Set(['ops_profile', 'ops_notes']),
    search: '',
    modalRecord: null,
    isNewModal: false
  };

  function downloadJsonFile(dataObj, filename) {
    const blob = new Blob([JSON.stringify(dataObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function renderUI(ctx) {
    if (!activeContainer) return;
    await OpsVault.init();
    const summary = await OpsVault.listAll();
    const gist = OpsVault.getGistConfig();
    const q = uiState.search.trim().toLowerCase();

    const filteredNs = summary.namespaces.filter((nsObj) => {
      if (!q) return true;
      if (nsObj.ns.toLowerCase().includes(q)) return true;
      return nsObj.items.some((r) => r.key.toLowerCase().includes(q) || JSON.stringify(r.value).toLowerCase().includes(q));
    });

    const syncBadgeClass = gist.gistId ? 'vdb-badge-ok' : 'vdb-badge-muted';
    const syncLabel = gist.gistId
      ? `${gist.lastStatus || 'Connected'}${gist.lastSyncAt ? ' • ' + new Date(gist.lastSyncAt).toLocaleTimeString() : ''}`
      : 'Local Only';

    const canEdit = window.OpsGuard ? window.OpsGuard.can('ticket:edit') : (window.OpsModules?.getUser?.()?.role !== 'exec');
    const canWipe = window.OpsGuard ? window.OpsGuard.can('vault:wipe_unpinned') : (window.OpsModules?.getUser?.()?.role === 'lead');

    activeContainer.innerHTML = `
      <div class="vdb-wrap">
        <!-- HEADER -->
        <section class="vdb-header">
          <div>
            <h2>💾 Unified Vault &amp; Cloud Sync <span class="vdb-badge vdb-badge-info">${OpsVault.getEngine()}</span></h2>
            <p>Isolated local database powering all OpsCommand modules with non-destructive JSON merge &amp; Private GitHub Gist sync.</p>
          </div>
          <div class="vdb-toolbar">
            <button type="button" class="btn-primary" id="vdbNewRecBtn" ${!canEdit ? 'disabled' : ''}>+ New Record</button>
            <button type="button" class="btn-secondary" id="vdbExportBtn">⬇ Export Sync (.json)</button>
            <button type="button" class="btn-secondary" id="vdbImportBtn" ${!canEdit ? 'disabled' : ''}>⬆ Merge Sync (.json)</button>
            <input type="file" id="vdbFileInput" accept=".json,application/json" hidden />
            <button type="button" class="btn-secondary" id="vdbSweepBtn" ${!canEdit ? 'disabled' : ''}>🧹 Sweep Expired (${summary.expiredCount})</button>
            <button type="button" class="btn-secondary" id="vdbWipeBtn" ${!canWipe ? 'disabled' : ''}>🗑️ Wipe Unpinned</button>
          </div>
        </section>

        <!-- STATS STRIP -->
        <section class="vdb-stats">
          <div class="vdb-stat">
            <div class="vdb-stat-lbl">Namespaces</div>
            <div class="vdb-stat-val">${summary.namespaces.length}</div>
            <div class="vdb-stat-sub">Isolated module buckets</div>
          </div>
          <div class="vdb-stat">
            <div class="vdb-stat-lbl">Stored Records</div>
            <div class="vdb-stat-val">${summary.totalRecords}</div>
            <div class="vdb-stat-sub">${summary.pinnedCount} pinned • ${summary.expiredCount} expired</div>
          </div>
          <div class="vdb-stat">
            <div class="vdb-stat-lbl">Vault Footprint</div>
            <div class="vdb-stat-val">${formatBytes(summary.totalBytes)}</div>
            <div class="vdb-stat-sub">Zero-latency local persistence</div>
          </div>
          <div class="vdb-stat">
            <div class="vdb-stat-lbl">Cloud Sync</div>
            <div class="vdb-stat-val" style="font-size:15px;margin-top:8px;">
              <span class="vdb-badge ${syncBadgeClass}">${escapeHtml(syncLabel)}</span>
            </div>
            <div class="vdb-stat-sub">${gist.gistId ? 'Gist: ' + escapeHtml(gist.gistId.slice(0, 12)) + '…' : 'Connect GitHub Gist below'}</div>
          </div>
        </section>

        <!-- PRIVATE GITHUB GIST CROSS-DEVICE SYNC -->
        <section class="vdb-card">
          <div class="vdb-card-head">
            <div class="vdb-card-title">☁️ Private GitHub Gist Auto-Sync (Cross-Device)</div>
            <span class="vdb-badge ${syncBadgeClass}">${gist.gistId ? 'LINKED' : 'DISCONNECTED'}</span>
          </div>
          <div class="vdb-card-body">
            ${!gist.gistId ? `
              <p style="margin:0 0 10px;font-size:12.5px;color:var(--text-secondary);">
                Paste a <code>gist</code>-scoped GitHub Personal Access Token to auto-create or locate your private
                <code>${GIST_FILENAME}</code>. Paste the same token on your phone or work laptop to merge tickets, SOPs, and notes automatically.
              </p>
              <div class="vdb-gist-grid">
                <input type="password" id="vdbGistToken" class="vdb-input" placeholder="ghp_... or github_pat_... (stored locally only, never exported)" />
                <button type="button" class="btn-primary" id="vdbGistConnectBtn">Connect &amp; Auto-Sync</button>
              </div>
            ` : `
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
                <div style="font-size:12.5px;">
                  <strong>Private Gist ID:</strong> <code>${escapeHtml(gist.gistId)}</code>
                  <span style="color:var(--text-muted);margin-left:8px;">File: <code>${GIST_FILENAME}</code></span>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  <button type="button" class="btn-primary" id="vdbGistMergeBtn">↻ Pull &amp; Merge Now</button>
                  <button type="button" class="btn-secondary" id="vdbGistPushBtn">⬆ Force Push Local</button>
                  <button type="button" class="btn-secondary" id="vdbGistDisconnectBtn">✕ Disconnect</button>
                </div>
              </div>
              <div class="vdb-gist-meta">
                <label class="checkbox-inline">
                  <input type="checkbox" id="vdbGistAutoToggle" ${gist.autoSync ? 'checked' : ''} />
                  <span>Auto-sync changes to private Gist (3.5s debounce)</span>
                </label>
                <span>Last sync: <strong>${gist.lastSyncAt ? new Date(gist.lastSyncAt).toLocaleString() : 'Never'}</strong></span>
              </div>
            `}
          </div>
        </section>

        <!-- NAMESPACE ACCORDIONS -->
        <section class="vdb-card">
          <div class="vdb-card-head">
            <div class="vdb-card-title">🗂️ Storage Namespace Explorer</div>
            <span style="font-size:11.5px;color:var(--text-muted);">API: <code>window.OpsVault.ns('name').set(k, v)</code></span>
          </div>
          <div class="vdb-card-body">
            <div class="vdb-search-row">
              <input type="search" id="vdbSearchInput" class="vdb-input" value="${escapeHtml(uiState.search)}" placeholder="Filter namespaces, record keys, or JSON payloads..." />
              <button type="button" class="btn-secondary" id="vdbExpandAllBtn">Expand All</button>
              <button type="button" class="btn-secondary" id="vdbCollapseAllBtn">Collapse All</button>
            </div>

            <div class="vdb-ns-list">
              ${filteredNs.length === 0 ? `
                <div style="padding:26px;text-align:center;color:var(--text-muted);">No matching vault records found.</div>
              ` : filteredNs.map((nsObj) => {
                const isOpen = uiState.expandedNs.has(nsObj.ns) || !!q;
                return `
                  <div class="vdb-ns-item">
                    <button type="button" class="vdb-ns-head" data-toggle-ns="${escapeHtml(nsObj.ns)}">
                      <span class="vdb-ns-left">
                        <span>${isOpen ? '▾' : '▸'}</span>
                        <code>${escapeHtml(nsObj.ns)}</code>
                        <span class="vdb-badge vdb-badge-muted">${nsObj.items.length} items</span>
                        ${nsObj.pinned ? `<span class="vdb-badge vdb-badge-warn">📌 ${nsObj.pinned}</span>` : ''}
                      </span>
                      <span class="vdb-ns-meta">
                        <span>${formatBytes(nsObj.bytes)}</span>
                      </span>
                    </button>
                    ${isOpen ? `
                      <div class="vdb-ns-body">
                        <div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;">
                          <button type="button" class="vdb-mini-btn" data-export-ns="${escapeHtml(nsObj.ns)}">⬇ Export Namespace</button>
                          <button type="button" class="vdb-mini-btn danger" data-clear-ns="${escapeHtml(nsObj.ns)}">🧹 Clear Unpinned</button>
                        </div>
                        <div style="overflow-x:auto;">
                          <table class="vdb-rec-table">
                            <thead>
                              <tr>
                                <th>Key</th>
                                <th>Size</th>
                                <th>Updated</th>
                                <th>Status</th>
                                <th style="text-align:right;">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              ${nsObj.items.map((r) => {
                                const isExpired = r.expiresAt && r.expiresAt < Date.now();
                                return `
                                  <tr>
                                    <td><code>${escapeHtml(r.key)}</code></td>
                                    <td>${formatBytes(r.sizeBytes || 0)}</td>
                                    <td style="color:var(--text-secondary);">${new Date(r.updatedAt).toLocaleString()}</td>
                                    <td>
                                      ${r.pinned ? '<span class="vdb-badge vdb-badge-warn">PINNED</span>' : '<span class="vdb-badge vdb-badge-muted">TEMP</span>'}
                                      ${isExpired ? '<span class="vdb-badge" style="background:rgba(239,68,68,.18);color:var(--status-crit);">EXPIRED</span>' : ''}
                                      ${r.expiresAt && !isExpired ? `<span class="vdb-badge vdb-badge-info">TTL</span>` : ''}
                                    </td>
                                    <td>
                                      <div class="vdb-actions-cell">
                                        <button type="button" class="vdb-mini-btn ${r.pinned ? 'pinned' : ''}" data-pin-uid="${escapeHtml(r.uid)}" title="Pin/Unpin Record">${r.pinned ? '📌 Pinned' : 'Pin'}</button>
                                        <button type="button" class="vdb-mini-btn" data-inspect-uid="${escapeHtml(r.uid)}">Inspect / Edit</button>
                                        <button type="button" class="vdb-mini-btn danger" data-del-uid="${escapeHtml(r.uid)}">Delete</button>
                                      </div>
                                    </td>
                                  </tr>
                                `;
                              }).join('')}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </section>
      </div>

      <!-- INSPECT / CREATE RECORD MODAL -->
      <div id="vdbModal" class="modal-backdrop" ${uiState.modalRecord || uiState.isNewModal ? '' : 'hidden'}>
        <div class="vdb-modal-box">
          <div class="vdb-card-head">
            <div class="vdb-card-title">${uiState.isNewModal ? '+ Create Vault Record' : '🔍 Inspect & Edit JSON Record'}</div>
            <button type="button" class="icon-btn" id="vdbModalClose">✕</button>
          </div>
          <div class="vdb-card-body">
            <div class="vdb-form-row">
              <div>
                <label style="font-size:11.5px;color:var(--text-secondary);display:block;margin-bottom:4px;">Namespace</label>
                <input type="text" id="vdbEditNs" class="vdb-input" value="${escapeHtml(uiState.modalRecord?.ns || 'ops_notes')}" ${uiState.isNewModal ? '' : 'readonly'} />
              </div>
              <div>
                <label style="font-size:11.5px;color:var(--text-secondary);display:block;margin-bottom:4px;">Record Key</label>
                <input type="text" id="vdbEditKey" class="vdb-input" value="${escapeHtml(uiState.modalRecord?.key || '')}" placeholder="e.g. p1_runbook_draft" ${uiState.isNewModal ? '' : 'readonly'} />
              </div>
            </div>
            <div style="margin-bottom:10px;">
              <label style="font-size:11.5px;color:var(--text-secondary);display:block;margin-bottom:4px;">JSON Value</label>
              <textarea id="vdbEditJson" class="vdb-textarea">${escapeHtml(uiState.modalRecord ? JSON.stringify(uiState.modalRecord.value, null, 2) : '{\n  "note": "Custom ITIL artifact"\n}')}</textarea>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
              <label class="checkbox-inline" style="font-size:12.5px;">
                <input type="checkbox" id="vdbEditPinned" ${uiState.modalRecord?.pinned ? 'checked' : ''} />
                <span>Pin record (protects from Wipe Unpinned)</span>
              </label>
              <div style="display:flex;align-items:center;gap:6px;font-size:12px;">
                <span style="color:var(--text-muted);">TTL (mins, 0=keep/never):</span>
                <input type="number" id="vdbEditTtl" class="vdb-input" style="width:86px;padding:5px 8px;" value="${uiState.modalRecord?.expiresAt ? Math.max(1, Math.round((uiState.modalRecord.expiresAt - Date.now()) / 60000)) : 0}" min="0" />
              </div>
            </div>
            <div id="vdbEditError" class="auth-error" style="margin-top:10px;" hidden></div>
          </div>
          <div class="vdb-modal-foot">
            <button type="button" class="btn-secondary" id="vdbModalCancel">Cancel</button>
            <button type="button" class="btn-primary" id="vdbModalSave">Save to Vault</button>
          </div>
        </div>
      </div>
    `;

    wireUIEvents(ctx, summary);
  }

  function wireUIEvents(ctx, summary) {
    const q = (id) => activeContainer.querySelector(`#${id}`);
    const requireEdit = (label) => (window.OpsGuard ? window.OpsGuard.guardAction('ticket:edit', label) : window.OpsModules?.getUser?.()?.role !== 'exec');
    const requireWipe = (label) => (window.OpsGuard ? window.OpsGuard.guardAction('vault:wipe_unpinned', label) : window.OpsModules?.getUser?.()?.role === 'lead');

    // Top Actions
    q('vdbNewRecBtn')?.addEventListener('click', () => {
      if (!requireEdit('Create Vault Record')) return;
      uiState.isNewModal = true;
      uiState.modalRecord = null;
      renderUI(ctx);
    });

    q('vdbExportBtn')?.addEventListener('click', async () => {
      const snap = await OpsVault.exportJSON();
      const stamp = new Date().toISOString().slice(0, 10);
      downloadJsonFile(snap, `opscommand360-vault-${stamp}.json`);
      ctx.toast(`Exported ${snap.recordCount} vault records (.json).`);
    });

    q('vdbImportBtn')?.addEventListener('click', () => {
      if (!requireEdit('Merge Vault JSON')) return;
      q('vdbFileInput')?.click();
    });
    q('vdbFileInput')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !requireEdit('Merge Vault JSON')) return;
      try {
        const text = await file.text();
        const stats = await OpsVault.mergeJSON(JSON.parse(text));
        ctx.toast(`Merge complete: +${stats.added} added, ${stats.updated} updated, ${stats.skipped} kept local.`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Merge failed: ${err.message}`);
      }
    });

    q('vdbSweepBtn')?.addEventListener('click', async () => {
      if (!requireEdit('Sweep Expired Vault Records')) return;
      const n = await OpsVault.sweepExpired();
      ctx.toast(n ? `Swept ${n} expired cache record(s).` : 'No expired records to sweep.');
      renderUI(ctx);
    });

    q('vdbWipeBtn')?.addEventListener('click', async () => {
      if (!requireWipe('Wipe Unpinned Vault Records')) return;
      if (!confirm('Delete all unpinned records across every namespace? Pinned items stay safe.')) return;
      const n = await OpsVault.wipeUnpinned();
      ctx.toast(`Wiped ${n} unpinned record(s).`);
      renderUI(ctx);
    });

    // GitHub Gist Sync Actions
    q('vdbGistConnectBtn')?.addEventListener('click', async () => {
      if (!requireEdit('Connect GitHub Gist Sync')) return;
      const tok = q('vdbGistToken')?.value;
      try {
        ctx.toast('Connecting to GitHub Gist...');
        const res = await OpsVault.gistConnect(tok);
        ctx.toast(`Private Gist synced (+${res.mergeStats.added} added, ${res.mergeStats.updated} updated).`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Gist Error: ${err.message}`, 4500);
      }
    });

    q('vdbGistMergeBtn')?.addEventListener('click', async () => {
      if (!requireEdit('Pull & Merge GitHub Gist')) return;
      try {
        ctx.toast('Syncing with Private Gist...');
        const res = await OpsVault.gistSync('merge');
        ctx.toast(`Synced! +${res.mergeStats.added} added, ${res.mergeStats.updated} updated.`);
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Sync failed: ${err.message}`, 4500);
      }
    });

    q('vdbGistPushBtn')?.addEventListener('click', async () => {
      if (!requireWipe('Force Push Local Vault to Gist')) return;
      try {
        await OpsVault.gistSync('push');
        ctx.toast('Local vault snapshot pushed to Private Gist.');
        renderUI(ctx);
      } catch (err) {
        ctx.toast(`Push failed: ${err.message}`, 4500);
      }
    });

    q('vdbGistDisconnectBtn')?.addEventListener('click', () => {
      if (!requireEdit('Disconnect GitHub Gist')) return;
      OpsVault.gistDisconnect();
      ctx.toast('Disconnected GitHub Gist sync (local data kept intact).');
      renderUI(ctx);
    });

    q('vdbGistAutoToggle')?.addEventListener('change', (e) => {
      if (!requireEdit('Toggle GitHub Gist Auto-Sync')) { e.target.checked = !e.target.checked; return; }
      saveGistCfg({ autoSync: e.target.checked });
      ctx.toast(`Gist Auto-Sync ${e.target.checked ? 'enabled' : 'disabled'}.`);
    });

    // Search & Accordion Controls
    const searchEl = q('vdbSearchInput');
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        uiState.search = e.target.value;
        const pos = e.target.selectionStart;
        renderUI(ctx).then(() => {
          const nextEl = activeContainer?.querySelector('#vdbSearchInput');
          if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
        });
      });
    }

    q('vdbExpandAllBtn')?.addEventListener('click', () => {
      summary.namespaces.forEach((n) => uiState.expandedNs.add(n.ns));
      renderUI(ctx);
    });
    q('vdbCollapseAllBtn')?.addEventListener('click', () => {
      uiState.expandedNs.clear();
      renderUI(ctx);
    });

    activeContainer.querySelectorAll('[data-toggle-ns]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ns = btn.dataset.toggleNs;
        if (uiState.expandedNs.has(ns)) uiState.expandedNs.delete(ns);
        else uiState.expandedNs.add(ns);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-export-ns]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ns = btn.dataset.exportNs;
        const snap = await OpsVault.exportJSON(ns);
        downloadJsonFile(snap, `ops360-${ns}.json`);
        ctx.toast(`Exported namespace '${ns}' (${snap.recordCount} items).`);
      });
    });

    activeContainer.querySelectorAll('[data-clear-ns]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!requireWipe(`Clear Unpinned Namespace '${btn.dataset.clearNs}'`)) return;
        const ns = btn.dataset.clearNs;
        const n = await OpsVault.wipeUnpinned(ns);
        ctx.toast(`Cleared ${n} unpinned item(s) in '${ns}'.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-pin-uid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!requireEdit('Toggle Vault Pin')) return;
        const rec = await OpsVault.togglePin(btn.dataset.pinUid);
        if (rec) ctx.toast(`${rec.pinned ? 'Pinned' : 'Unpinned'} '${rec.key}'.`);
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-inspect-uid]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = summary.records.find((r) => r.uid === btn.dataset.inspectUid);
        if (!rec) return;
        uiState.isNewModal = false;
        uiState.modalRecord = rec;
        renderUI(ctx);
      });
    });

    activeContainer.querySelectorAll('[data-del-uid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!requireWipe('Delete Vault Record')) return;
        await OpsVault.deleteUid(btn.dataset.delUid);
        ctx.toast('Record deleted from vault.');
        renderUI(ctx);
      });
    });

    // Modal Actions
    const closeModal = () => {
      uiState.modalRecord = null;
      uiState.isNewModal = false;
      renderUI(ctx);
    };
    q('vdbModalClose')?.addEventListener('click', closeModal);
    q('vdbModalCancel')?.addEventListener('click', closeModal);

    q('vdbModalSave')?.addEventListener('click', async () => {
      if (!requireEdit('Save Vault Record')) return;
      const ns = q('vdbEditNs').value.trim();
      const key = q('vdbEditKey').value.trim();
      const rawJson = q('vdbEditJson').value;
      const pinned = q('vdbEditPinned').checked;
      const ttlMins = Number(q('vdbEditTtl').value || 0);
      const errBox = q('vdbEditError');

      if (!ns || !key) {
        errBox.textContent = 'Namespace and Record Key are required.';
        errBox.hidden = false;
        return;
      }
      let parsed;
      try {
        parsed = JSON.parse(rawJson);
      } catch (err) {
        errBox.textContent = `Invalid JSON: ${err.message}`;
        errBox.hidden = false;
        return;
      }

      await OpsVault.ns(ns).set(key, parsed, {
        pinned,
        ttlMs: ttlMins > 0 ? ttlMins * 60 * 1000 : null
      });
      uiState.expandedNs.add(ns);
      ctx.toast(`Saved '${ns}::${key}' to vault.`);
      closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     6. REGISTER WITH MASTER SHELL
     ------------------------------------------------------------------------ */
  window.OpsModules?.register(MODULE_ID, {
    mount(container, ctx) {
      injectStyles();
      activeContainer = container;
      renderUI(ctx);
      unsubBus = ctx.bus.on('vault:gist_synced', () => renderUI(ctx));
    },
    unmount() {
      if (unsubBus) { unsubBus(); unsubBus = null; }
      activeContainer = null;
    }
  });
})();