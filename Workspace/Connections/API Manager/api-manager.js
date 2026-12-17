/**
 * DuckGPT — Workspace: API Manager
 * File: Workspace/Connections/API Manager/api-manager.js
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'duckgpt_cloud_conn';

  class APIManager {
    constructor() {
      this.config = this.load();
    }

    load() {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      } catch {
        return {};
      }
    }

    save({ endpoint = '', apiKey = '' } = {}) {
      this.config = {
        endpoint: String(endpoint).trim(),
        apiKey: String(apiKey).trim(),
        updatedAt: Date.now()
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
      return this.config;
    }

    getConnection() {
      return { ...this.config };
    }

    hasValidKey() {
      return Boolean(this.config.apiKey && this.config.apiKey.startsWith('dg_live_'));
    }

    async testConnection() {
      if (!this.config.endpoint) {
        return { ok: false, message: 'Endpoint belum diisi.' };
      }
      if (!this.hasValidKey()) {
        return { ok: false, message: 'Format API Key harus diawali "dg_live_".' };
      }
      return {
        ok: true,
        message: `Terkonfigurasi ke ${this.config.endpoint} (key: ${this.config.apiKey.slice(0, 14)}...)`
      };
    }
  }

  global.DuckAPIManager = new APIManager();
})(typeof window !== 'undefined' ? window : globalThis);
