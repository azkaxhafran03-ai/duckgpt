/**
 * DuckGPT — Model Config: HyperLocal
 * File: Model Center/Local Models/hyperlocal/config.js
 */
(function (global) {
  'use strict';

  global.DuckModelConfigs = global.DuckModelConfigs || {};
  global.DuckModelConfigs.hyperlocal = {
    id: 'hyperlocal',
    systemPrompt: 'Kamu adalah HyperLocal, model lokal paling mendalam untuk analisis kompleks, arsitektur sistem, dan koordinasi agen.',
    defaultThinking: 'high',
    sampling: {
      temperature: 0.55,
      topK: 48,
      topP: 0.92,
      repetitionPenalty: 1.15,
      maxNewTokens: 192
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
