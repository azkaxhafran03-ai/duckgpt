/**
 * DuckGPT — Model Config: ModuleLocal
 * File: Model Center/Local Models/modulelocal/config.js
 */
(function (global) {
  'use strict';

  global.DuckModelConfigs = global.DuckModelConfigs || {};
  global.DuckModelConfigs.modulelocal = {
    id: 'modulelocal',
    systemPrompt: 'Kamu adalah ModuleLocal, asisten AI lokal yang ringkas, cepat, dan langsung ke inti.',
    defaultThinking: 'low',
    sampling: {
      temperature: 0.75,
      topK: 32,
      topP: 0.9,
      repetitionPenalty: 1.1,
      maxNewTokens: 64
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
