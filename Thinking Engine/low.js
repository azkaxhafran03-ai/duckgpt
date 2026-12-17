/**
 * DuckGPT — Thinking Engine: Low (Fast Direct Inference)
 * File: Thinking Engine/low.js
 */
(function (global) {
  'use strict';

  async function run(bundle, promptText, options = {}) {
    const cfg = global.DuckModelConfigs?.[bundle.id] || {};
    const sampling = {
      ...(cfg.sampling || {}),
      ...(options.sampling || {})
    };

    const result = await bundle.engine.streamGenerate(promptText, {
      ...sampling,
      onToken: options.onToken
        ? (ev) => options.onToken({ ...ev, phase: 'answer' })
        : null
    });

    return {
      mode: 'low',
      text: result.text.trim(),
      thinking: '',
      meta: {
        modelId: bundle.id,
        generatedTokens: result.generatedIds.length
      }
    };
  }

  global.DuckThinking = global.DuckThinking || {};
  global.DuckThinking.low = { id: 'low', label: 'Low', run };
})(typeof window !== 'undefined' ? window : globalThis);
