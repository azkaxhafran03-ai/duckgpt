/**
 * DuckGPT — Thinking Engine: Medium (Single-Pass Hidden Reasoning)
 * File: Thinking Engine/medium.js
 */
(function (global) {
  'use strict';

  async function run(bundle, promptText, options = {}) {
    const cfg = global.DuckModelConfigs?.[bundle.id] || {};
    const baseSampling = {
      ...(cfg.sampling || {}),
      ...(options.sampling || {})
    };

    // 1. Putaran penalaran internal (tersembunyi)
    const thinkPrompt = `<|system|>${cfg.systemPrompt || ''}\n<|user|>${promptText}\n<|think|>`;
    const thinkRes = await bundle.engine.generate(thinkPrompt, {
      ...baseSampling,
      maxNewTokens: Math.min(baseSampling.maxNewTokens || 64, 48),
      temperature: Math.max(0.2, (baseSampling.temperature || 0.7) * 0.8),
      onToken: options.onThinkToken
        ? (ev) => options.onThinkToken({ ...ev, phase: 'thinking' })
        : null
    });

    const thought = thinkRes.text.replace(/<\/?think>/g, '').trim();

    // 2. Jawaban akhir berdasarkan konteks penalaran
    const answerPrompt = `${thinkPrompt}${thought}<|/think|>\n<|assistant|>`;
    const answerRes = await bundle.engine.streamGenerate(answerPrompt, {
      ...baseSampling,
      onToken: options.onToken
        ? (ev) => options.onToken({ ...ev, phase: 'answer' })
        : null
    });

    return {
      mode: 'medium',
      text: answerRes.text.trim(),
      thinking: thought,
      meta: {
        modelId: bundle.id,
        thinkTokens: thinkRes.generatedIds.length,
        generatedTokens: answerRes.generatedIds.length
      }
    };
  }

  global.DuckThinking = global.DuckThinking || {};
  global.DuckThinking.medium = { id: 'medium', label: 'Medium', run };
})(typeof window !== 'undefined' ? window : globalThis);
