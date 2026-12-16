/**
 * Codex 1.0 — File 4/6: Workspace Firebase & Persistent Storage Bridge
 * Menghasilkan layer penyimpanan data yang otomatis terhubung ke Firebase Realtime Database workspace jika tersedia.
 */

const CodexFirebaseBridge = (() => {
  'use strict';

  function generateStorageAdapter(firebaseConfig, storageKey = 'codex_app_records') {
    const dbUrl = (firebaseConfig?.databaseURL || '').replace(/\/+$/, '');
    const apiKey = firebaseConfig?.apiKey || '';
    const hasCloud = Boolean(dbUrl && dbUrl.startsWith('http'));

    if (hasCloud) {
      return `
        const DB_URL = "${dbUrl}/codex_apps/${storageKey}.json${apiKey ? `?auth=${apiKey}` : ''}";
        async function loadRecords() {
          try {
            const res = await fetch(DB_URL);
            const data = await res.json();
            return Array.isArray(data) ? data : (data ? Object.values(data) : []);
          } catch (_) {
            return JSON.parse(localStorage.getItem("${storageKey}") || "[]");
          }
        }
        async function saveRecords(list) {
          localStorage.setItem("${storageKey}", JSON.stringify(list));
          try {
            await fetch(DB_URL, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(list)
            });
          } catch (_) {}
        }
      `;
    }

    return `
      async function loadRecords() {
        return JSON.parse(localStorage.getItem("${storageKey}") || "[]");
      }
      async function saveRecords(list) {
        localStorage.setItem("${storageKey}", JSON.stringify(list));
      }
    `;
  }

  return {
    generateStorageAdapter
  };
})();
