/**
 * DuckGPT — Workspace: Virtual File Explorer
 * File: Workspace/File Explorer/file-explorer.js
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'duckgpt_vfs_files';

  const DEFAULT_FILES = {
    'Local AI Runtime/tokenizer.js': '// BPE Byte-Level Tokenizer',
    'Local AI Runtime/inference-engine.js': '// Transformer Inference + KV-Cache',
    'Local AI Runtime/training-engine.js': '// Cross-Entropy + Backprop + AdamW',
    'models-loader/loader.js': '// Unified Model Loader',
    'models-loader/runtime-bridge.js': '// Bridge UI <-> Local AI Runtime',
    'notes.md': '# Catatan DuckGPT\nFile ini tersimpan di virtual workspace.'
  };

  class FileExplorer {
    constructor() {
      this.files = this._load();
    }

    _load() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        return saved && typeof saved === 'object' ? saved : { ...DEFAULT_FILES };
      } catch {
        return { ...DEFAULT_FILES };
      }
    }

    _persist() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.files));
    }

    listFiles() {
      return Object.keys(this.files).sort();
    }

    readFile(path) {
      return Object.prototype.hasOwnProperty.call(this.files, path)
        ? this.files[path]
        : null;
    }

    writeFile(path, content) {
      const cleanPath = String(path || '').trim();
      if (!cleanPath) throw new Error('[FileExplorer] Path file tidak boleh kosong.');
      this.files[cleanPath] = String(content ?? '');
      this._persist();
      return { path: cleanPath, size: this.files[cleanPath].length };
    }

    deleteFile(path) {
      if (!Object.prototype.hasOwnProperty.call(this.files, path)) return false;
      delete this.files[path];
      this._persist();
      return true;
    }
  }

  global.DuckFileExplorer = new FileExplorer();
})(typeof window !== 'undefined' ? window : globalThis);
