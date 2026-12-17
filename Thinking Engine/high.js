/**
 * DuckGPT — Thinking Engine: High (Plan + Self-Check Reasoning)
 * File: Thinking Engine/high.js
 */
(function (global) {
  'use strict';

  async function run(bundle, promptText, options = {}) {
    const cfg = global.DuckModelConfigs?.[bundle.id] || {};
    const baseSampling = {
      ...(cfg.sampling || {}),
      ...(options.sampling || {})
    };

    const emitThink = (phase, text) => {
      if (typeof options.onThinkToken === 'function') {
        options.onThinkToken({ phase, text });
      }
    };

    // 1. Tahap Rencana (Planning)
    const planPrompt = `<|system|>${cfg.systemPrompt || ''}\n<|user|>${promptText}\n<|think|>Rencana langkah:`;
    const planRes = await bundle.engine.generate(planPrompt, {
      ...baseSampling,
      maxNewTokens: 56,
      temperature: 0.45
    });
    const plan = planRes.text.trim();
    emitThink('plan', plan);

    // 2. Tahap Evaluasi Diri (Self-Check)
    const checkPrompt = `${planPrompt} ${plan}\nVerifikasi logika dan potensi error:`;
    const checkRes = await bundle.engine.generate(checkPrompt, {
      ...baseSampling,
      maxNewTokens: 48,
      temperature: 0.35
    });
    const check = checkRes.text.trim();
    emitThink('check', check);

    // 3. Sintesis Jawaban Final (bersih)
    const finalPrompt = `<|system|>${cfg.systemPrompt || ''}\n<|user|>${promptText}\n<|think|>${plan}\n${check}<|/think|>\n<|assistant|>`;
    const finalRes = await bundle.engine.streamGenerate(finalPrompt, {
      ...baseSampling,
      onToken: options.onToken
        ? (ev) => options.onToken({ ...ev, phase: 'answer' })
        : null
    });

    return {
      mode: 'high',
      text: finalRes.text.trim(),
      thinking: `[Rencana]\n${plan}\n\n[Verifikasi]\n${check}`,
      meta: {
        modelId: bundle.id,
        thinkTokens: planRes.generatedIds.length + checkRes.generatedIds.length,
        generatedTokens: finalRes.generatedIds.length
      }
    };
  }

  global.DuckThinking = global.DuckThinking || {};
  global.DuckThinking.high = { id: 'high', label: 'High', run };
})(typeof window !== 'undefined' ? window : globalThis);
