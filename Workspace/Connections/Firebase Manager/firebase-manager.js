/**
 * DuckGPT — Workspace: Firebase Manager (Cloud Firestore Edition)
 * File: Workspace/Connections/Firebase Manager/firebase-manager.js
 */
(function (global) {
  'use strict';

  const CONFIG_KEY = 'duckgpt_firebase_config';
  const FALLBACK_PREFIX = 'duckgpt_fs_';

  // Tempel firebaseConfig punyamu di sini (jangan dikirim ke chat)
  const DEFAULT_PLACEHOLDER_CONFIG = {
    apiKey: 'AIzaSyANKPpZLujmzDFokjVMsm07toqsMpH006M',
    authDomain: 'duckgpt-beec9.firebaseapp.com',
    projectId: 'duckgpt-beec9',
    storageBucket: 'duckgpt-beec9.firebasestorage.app',
    messagingSenderId: '674073189006',
    appId: '1:674073189006:web:bf665ca6bd9e9de01a47df'
  };

  class FirebaseManager {
    constructor() {
      this.config = this.loadConfig();
      this.db = null;
      this.connected = false;
    }

    loadConfig() {
      try {
        const saved = JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null');
        if (saved && typeof saved === 'object') return saved;
      } catch {
        // ignore parse error
      }
      return DEFAULT_PLACEHOLDER_CONFIG;
    }

    saveConfig(configObj) {
      if (!configObj || typeof configObj !== 'object') {
        throw new Error('[FirebaseManager] Config harus berupa objek JSON.');
      }
      this.config = configObj;
      localStorage.setItem(CONFIG_KEY, JSON.stringify(configObj));
      return this.config;
    }

    hasRealConfig() {
      return Boolean(
        this.config &&
        this.config.apiKey &&
        this.config.apiKey !== 'YOUR_API_KEY' &&
        this.config.projectId &&
        this.config.projectId !== 'YOUR_PROJECT_ID'
      );
    }

    async init() {
      if (!this.hasRealConfig()) {
        this.connected = false;
        return { ok: true, mode: 'local-fallback', message: 'firebaseConfig masih placeholder.' };
      }

      if (global.firebase && typeof global.firebase.firestore === 'function') {
        try {
          if (!global.firebase.apps?.length) {
            global.firebase.initializeApp(this.config);
          }
          this.db = global.firebase.firestore();

          // Aktifkan offline persistence (aman jika hanya 1 tab)
          try {
            await this.db.enablePersistence({ synchronizeTabs: true });
          } catch {
            // Diabaikan jika browser tidak mendukung atau multi-tab konflik
          }

          this.connected = true;
          return { ok: true, mode: 'firestore' };
        } catch (err) {
          this.connected = false;
          return { ok: false, mode: 'local-fallback', error: err.message };
        }
      }

      this.connected = false;
      return { ok: true, mode: 'local-fallback', message: 'Firebase Firestore SDK belum dimuat.' };
    }

    async saveDoc(docPath, data) {
      const payload = { ...data, updatedAt: Date.now() };
      if (this.connected && this.db) {
        await this.db.doc(docPath).set(payload, { merge: true });
        return { ok: true, mode: 'firestore', path: docPath };
      }
      localStorage.setItem(FALLBACK_PREFIX + docPath, JSON.stringify(payload));
      return { ok: true, mode: 'local-fallback', path: docPath };
    }

    async loadDoc(docPath) {
      if (this.connected && this.db) {
        const snap = await this.db.doc(docPath).get();
        return snap.exists ? snap.data() : null;
      }
      const raw = localStorage.getItem(FALLBACK_PREFIX + docPath);
      return raw ? JSON.parse(raw) : null;
    }

    async deleteDoc(docPath) {
      if (this.connected && this.db) {
        await this.db.doc(docPath).delete();
        return { ok: true, mode: 'firestore' };
      }
      localStorage.removeItem(FALLBACK_PREFIX + docPath);
      return { ok: true, mode: 'local-fallback' };
    }

    async listCollection(collectionPath, maxItems = 50) {
      if (this.connected && this.db) {
        const snap = await this.db
          .collection(collectionPath)
          .orderBy('updatedAt', 'desc')
          .limit(maxItems)
          .get();
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }

      const prefix = FALLBACK_PREFIX + collectionPath + '/';
      const items = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(prefix)) {
          const rest = k.slice(prefix.length);
          if (!rest.includes('/')) {
            try {
              items.push({ id: rest, ...JSON.parse(localStorage.getItem(k)) });
            } catch {
              // ignore corrupt item
            }
          }
        }
      }
      return items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)).slice(0, maxItems);
    }

    // Alias kompatibilitas dengan saveData / loadData lama
    async saveData(path, data) {
      return this.saveDoc(path, data);
    }

    async loadData(path) {
      return this.loadDoc(path);
    }
  }

  global.DuckFirebaseManager = new FirebaseManager();
})(typeof window !== 'undefined' ? window : globalThis);
