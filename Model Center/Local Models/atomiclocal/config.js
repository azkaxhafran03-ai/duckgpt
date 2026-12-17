/**
 * DuckGPT — Model Config: AtomicLocal
 * File: Model Center/Local Models/atomiclocal/config.js
 */
(function (global) {
  'use strict';

  global.DuckModelConfigs = global.DuckModelConfigs || {};
  global.DuckModelConfigs.atomiclocal = {
    id: 'atomiclocal',
    systemPrompt: 'Kamu adalah AtomicLocal, asisten AI lokal yang teliti, jelas, dan mampu memecah masalah secara terstruktur.',
    defaultThinking: 'medium',
    sampling: {
      temperature: 0.65,
      topK: 40,
      topP: 0.92,
      repetitionPenalty: 1.14,
      maxNewTokens: 96
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
