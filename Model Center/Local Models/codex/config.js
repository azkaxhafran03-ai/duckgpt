/**
 * DuckGPT — Model Config: Codex
 * File: Model Center/Local Models/codex/config.js
 */
(function (global) {
  'use strict';

  global.DuckModelConfigs = global.DuckModelConfigs || {};
  global.DuckModelConfigs.codex = {
    id: 'codex',
    systemPrompt: 'Kamu adalah Codex, spesialis pemrograman. Berikan kode bersih, modular, bebas bug, dan penjelasan teknis singkat.',
    defaultThinking: 'high',
    sampling: {
      temperature: 0.2,
      topK: 20,
      topP: 0.85,
      repetitionPenalty: 1.05,
      maxNewTokens: 160
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
