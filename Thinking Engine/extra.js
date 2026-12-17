/**
 * DuckGPT — Thinking Engine: Extra (Best-of-N Multi-Branch Verification)
 * File: Thinking Engine/extra.js
 */
(function (global) {
  'use strict';

  function scoreCandidate(text) {
    const clean = String(text || '').trim();
    if (!clean) return -1;
    const words = clean.split(/\s+/);
    const uniqueRatio = new Set(words.map((w) => w.toLowerCase())).size / Math.max(words.length, 1);
    const lengthScore = Math.min(words.length / 25, 1.0);
    return (uniqueRatio * 0.65) + (lengthScore * 0.35);
  }

  async function run(bundle, promptText, options = {}) {
    const cfg = global.DuckModelConfigs?.[bundle.id] || {};
    const baseSampling = {
      ...(cfg.sampling || {}),
      ...(options.sampling || {})
    };
    const branches = options.branches || 3;

    // 1. Hasilkan beberapa cabang penalaran (Best-of-N)
    const candidates = [];
    for (let i = 0; i < branches; i++) {
      const temp = 0.3 + i * 0.25;
      const thinkPrompt = `<|system|>${cfg.systemPrompt || ''}\n<|user|>${promptText}\n<|think|>Cabang #${i + 1}:`;
      const res = await bundle.engine.generate(thinkPrompt, {
        ...baseSampling,
        maxNewTokens: 56,
        temperature: temp
      });
      const text = res.text.replace(/<\/?think>/g, '').trim();
      candidates.push({
        branch: i + 1,
        text,
        tokens: res.generatedIds.length,
        score: scoreCandidate(text)
      });
    }

    // 2. Pilih cabang dengan skor tertinggi
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];

    if (typeof options.onThinkToken === 'function') {
      options.onThinkToken({
        phase: 'select',
        text: `Memilih cabang #${best.branch} (skor ${best.score.toFixed(2)}): ${best.text}`
      });
    }

    // 3. Generate jawaban akhir dari cabang terbaik
    const finalPrompt = `<|system|>${cfg.systemPrompt || ''}\n<|user|>${promptText}\n<|think|>${best.text}<|/think|>\n<|assistant|>`;
    const finalRes = await bundle.engine.streamGenerate(finalPrompt, {
      ...baseSampling,
      onToken: options.onToken
        ? (ev) => options.onToken({ ...ev, phase: 'answer' })
        : null
    });

    return {
      mode: 'extra',
      text: finalRes.text.trim(),
      thinking: candidates
        .map((c) => `Cabang #${c.branch} (skor ${c.score.toFixed(2)}): ${c.text}`)
        .join('\n\n'),
      meta: {
        modelId: bundle.id,
        branchesEvaluated: branches,
        selectedBranch: best.branch,
        thinkTokens: candidates.reduce((acc, c) => acc + c.tokens, 0),
        generatedTokens: finalRes.generatedIds.length
      }
    };
  }

  global.DuckThinking = global.DuckThinking || {};
  global.DuckThinking.extra = { id: 'extra', label: 'Extra', run };
})(typeof window !== 'undefined' ? window : globalThis);
