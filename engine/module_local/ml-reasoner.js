/**
 * DuckGPT — MLReasoner 1.0 (Cognitive Multi-Step Inference & Bayesian Reasoning Engine)
 * Arsitektur: Proposition Extractor -> Bayesian Belief Updater -> Multi-Hop Deductive Chain
 *             -> Trade-Off Utility Evaluator -> Counterfactual Edge-Case Simulator
 */
const MLReasoner = (() => {
  'use strict';

  const VERSION = '1.0-cognitive';

  /* =========================================================================
   * 1. CLAUSE & CAUSAL PROPOSITION EXTRACTOR
   * ========================================================================= */
  const CAUSAL_MARKERS = [
    { regex: /(.+?)\s+(?:menyebabkan|mengakibatkan|membuat|memicu|menghasilkan)\s+(.+)/i, type: 'CAUSES' },
    { regex: /(.+?)\s+(?:karena|disebabkan oleh|akibat|berkat)\s+(.+)/i, type: 'CAUSED_BY' },
    { regex: /(?:jika|kalau|apabila|bila)\s+(.+?)(?:,|\s+maka\s+|\s+akan\s+)(.+)/i, type: 'CONDITIONAL' },
    { regex: /(.+?)\s+(?:dibandingkan|versus|vs|berbeda dengan)\s+(.+)/i, type: 'CONTRAST' },
    { regex: /(.+?)\s+(?:berfungsi untuk|digunakan untuk|bertujuan)\s+(.+)/i, type: 'PURPOSE' }
  ];

  function splitClauses(text) {
    return String(text || '')
      .split(/[.!?\n;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 6);
  }

  function extractPropositions(text, sourceLabel = 'input') {
    const clauses = splitClauses(text);
    const propositions = [];

    for (const clause of clauses) {
      let matched = false;
      for (const marker of CAUSAL_MARKERS) {
        const m = clause.match(marker.regex);
        if (m && m[1] && m[2]) {
          const left = m[1].trim();
          const right = m[2].trim();
          if (marker.type === 'CAUSED_BY') {
            propositions.push({
              premise: right,
              conclusion: left,
              relation: 'CAUSES',
              weight: 0.88,
              source: sourceLabel
            });
          } else {
            propositions.push({
              premise: left,
              conclusion: right,
              relation: marker.type,
              weight: marker.type === 'CONDITIONAL' ? 0.85 : 0.82,
              source: sourceLabel
            });
          }
          matched = true;
          break;
        }
      }

      if (!matched && clause.split(/\s+/).length >= 3) {
        propositions.push({
          premise: clause,
          conclusion: null,
          relation: 'ASSERTION',
          weight: 0.65,
          source: sourceLabel
        });
      }
    }

    return propositions;
  }

  function extractEntities(text) {
    const stop = new Set([
      'yang', 'dan', 'atau', 'dengan', 'untuk', 'pada', 'dari', 'dalam',
      'adalah', 'itu', 'ini', 'jika', 'kalau', 'maka', 'akan', 'bisa',
      'dapat', 'cara', 'bagaimana', 'mengapa', 'kenapa', 'apa', 'tidak'
    ]);
    const words = String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stop.has(w));

    const freq = new Map();
    for (const w of words) {
      freq.set(w, (freq.get(w) || 0) + 1);
    }

    return [...freq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([term]) => term);
  }

  /* =========================================================================
   * 2. SEMANTIC OVERLAP & SIMILARITY SCORER
   * ========================================================================= */
  function computeLexicalAffinity(textA, textB) {
    if (typeof ModuleLocalEngine !== 'undefined' && typeof ModuleLocalEngine.embedText === 'function') {
      const vA = ModuleLocalEngine.embedText(textA);
      const vB = ModuleLocalEngine.embedText(textB);
      return Math.max(0, ModuleLocalEngine.cosineSimilarity(vA, vB));
    }

    const setA = new Set(extractEntities(textA));
    const setB = new Set(extractEntities(textB));
    if (!setA.size || !setB.size) return 0;

    let inter = 0;
    for (const item of setA) {
      if (setB.has(item)) inter++;
    }
    return inter / Math.sqrt(setA.size * setB.size);
  }

  /* =========================================================================
   * 3. BAYESIAN HYPOTHESIS & EVIDENTIAL BELIEF UPDATER
   * ========================================================================= */
  function evaluateBayesianHypotheses(promptText, activatedNodes = [], history = []) {
    const hypotheses = [];

    // Bangun kandidat hipotesis dari node semantik yang teraktivasi
    activatedNodes.forEach((item, idx) => {
      const node = item.node || item;
      const prior = Math.min(0.85, Math.max(0.2, (item.score || 0.4)));
      const directEvidence = computeLexicalAffinity(promptText, `${node.topic} ${node.content}`);

      // Hitung dukungan dari riwayat percakapan terakhir
      let historySupport = 0;
      const recentTurns = Array.isArray(history) ? history.slice(-4) : [];
      for (const turn of recentTurns) {
        historySupport += computeLexicalAffinity(turn.content || '', node.content || '') * 0.25;
      }

      // Bayes update dalam log-odds space
      const safePrior = Math.min(0.95, Math.max(0.05, prior));
      const logOddsPrior = Math.log(safePrior / (1 - safePrior));
      const likelihoodRatio = 1 + (directEvidence * 3.4) + Math.min(historySupport, 1.2);
      const posteriorOdds = Math.exp(logOddsPrior) * likelihoodRatio;
      const posterior = posteriorOdds / (1 + posteriorOdds);

      hypotheses.push({
        id: `H${idx + 1}`,
        topic: node.topic || `Hipotesis ${idx + 1}`,
        statement: node.content || '',
        source: node.source || 'KnowledgeGraph',
        posterior
      });
    });

    // Normalisasi distribusi posterior antar hipotesis
    const totalPost = hypotheses.reduce((acc, h) => acc + h.posterior, 0) || 1;
    for (const h of hypotheses) {
      h.normalizedBelief = h.posterior / totalPost;
    }

    hypotheses.sort((a, b) => b.posterior - a.posterior);
    return hypotheses;
  }

  /* =========================================================================
   * 4. MULTI-HOP DEDUCTIVE & ABDUCTIVE INFERENCE ENGINE
   * ========================================================================= */
  function buildInferenceChains(propositions) {
    const causalRules = propositions.filter((p) => p.conclusion && (p.relation === 'CAUSES' || p.relation === 'CONDITIONAL'));
    const chains = [];

    // Forward chaining 2-hop: jika (A -> B) dan (B' -> C) dengan afinitas tinggi, simpulkan (A -> B -> C)
    for (let i = 0; i < causalRules.length; i++) {
      const r1 = causalRules[i];
      for (let j = 0; j < causalRules.length; j++) {
        if (i === j) continue;
        const r2 = causalRules[j];
        const bridgeScore = computeLexicalAffinity(r1.conclusion, r2.premise);
        if (bridgeScore >= 0.32) {
          chains.push({
            step1: `${r1.premise} → ${r1.conclusion}`,
            step2: `${r2.premise} → ${r2.conclusion}`,
            deduction: `Jika **${r1.premise}**, maka melalui *${r1.conclusion}* akan berdampak pada **${r2.conclusion}**.`,
            confidence: Number(((r1.weight + r2.weight + bridgeScore) / 3).toFixed(2))
          });
        }
      }
    }

    // Jika belum ada 2-hop, bentuk rantai 1-hop dari proposisi terkuat
    if (chains.length === 0 && causalRules.length > 0) {
      const topRule = causalRules[0];
      chains.push({
        step1: `${topRule.premise} → ${topRule.conclusion}`,
        step2: null,
        deduction: `Hubungan kausal terdeteksi: **${topRule.premise}** secara langsung berimplikasi pada **${topRule.conclusion}**.`,
        confidence: Number(topRule.weight.toFixed(2))
      });
    }

    return chains.slice(0, 2);
  }

  function detectAbductiveGaps(promptText, entities, hypotheses) {
    const gaps = [];
    const lower = promptText.toLowerCase();

    // Deteksi ambiguitas batasan (constraint) pada problem solving
    if (/\b(error|gagal|bug|tidak jalan|bermasalah|lambat)\b/.test(lower) && !/\b(baris|line|kode|log|status|404|500|undefined|null)\b/.test(lower)) {
      gaps.push('Pesan error spesifik atau status eksekusi belum disertakan sehingga akar masalah masih berupa probabilitas struktural.');
    }

    if (entities.length >= 2 && hypotheses.length === 0) {
      gaps.push(`Belum ada fakta eksplisit di memori yang menghubungkan **${entities[0]}** dengan **${entities[1]}** secara langsung.`);
    }

    return gaps;
  }

  /* =========================================================================
   * 5. MULTI-CRITERIA TRADE-OFF & COUNTERFACTUAL SIMULATOR
   * ========================================================================= */
  function evaluateTradeOffs(intentPrimary, entities) {
    const subject = entities.slice(0, 2).join(' & ') || 'pendekatan yang dipilih';

    const criteriaWeights = {
      CODING_ASSIST: { performa: 0.35, modularitas: 0.35, kompleksitas: 0.30 },
      HOW_TO_PROCEDURE: { kepraktisan: 0.40, keandalan: 0.35, waktu: 0.25 },
      COMPARISON: { efisiensi: 0.35, skalabilitas: 0.35, biaya: 0.30 },
      REASONING_ANALYSIS: { akurasi: 0.45, dampak: 0.35, risiko: 0.20 }
    };

    const weights = criteriaWeights[intentPrimary];
    if (!weights) return null;

    const entries = Object.entries(weights)
      .map(([k, w]) => `${k} (${Math.round(w * 100)}%)`)
      .join(', ');

    return `Evaluasi multi-kriteria untuk **${subject}** memprioritaskan bobot: ${entries}.`;
  }

  function simulateCounterfactual(entities, intentPrimary) {
    if (!entities.length) return null;
    const anchor = entities[0];

    if (intentPrimary === 'CODING_ASSIST' || intentPrimary === 'HOW_TO_PROCEDURE') {
      return `Uji batas (*edge-case*): Jika **${anchor}** menerima input kosong, tipe data tidak sesuai, atau dipanggil sebelum inisialisasi selesai, sistem harus memiliki *guard clause* / *fallback* agar tidak menghentikan alur utama.`;
    }
    if (intentPrimary === 'REASONING_ANALYSIS') {
      return `Simulasi kontrafaktual: Apabila faktor **${anchor}** diisolasi atau dinonaktifkan, gejala lanjutan pada komponen dependen seharusnya ikut berhenti—ini bisa dijadikan titik verifikasi utama.`;
    }
    return null;
  }

  /* =========================================================================
   * 6. MAIN REASONING ENTRYPOINT
   * ========================================================================= */
  function reason(promptText, payload = {}) {
    const cleanPrompt = String(promptText || '').trim();
    if (!cleanPrompt) return '';

    const intentInfo = payload.intentInfo || { primary: 'REASONING_ANALYSIS', confidence: 0.5 };
    const activatedNodes = Array.isArray(payload.activatedNodes) ? payload.activatedNodes : [];
    const ctx = payload.ctx || {};
    const history = Array.isArray(ctx.history) ? ctx.history : [];

    // 1. Ekstrak entitas & proposisi dari prompt serta node aktif
    const entities = extractEntities(cleanPrompt);
    const propositions = [...extractPropositions(cleanPrompt, 'prompt')];

    for (const item of activatedNodes.slice(0, 3)) {
      const node = item.node || item;
      if (node.content) {
        propositions.push(...extractPropositions(node.content, node.topic || 'knowledge'));
      }
    }

    // 2. Evaluasi Bayesian Hypothesis
    const hypotheses = evaluateBayesianHypotheses(cleanPrompt, activatedNodes, history);

    // 3. Rantai Deduksi Multi-Hop
    const chains = buildInferenceChains(propositions);

    // 4. Deteksi Premis Hilang (Abductive Gap)
    const gaps = detectAbductiveGaps(cleanPrompt, entities, hypotheses);

    // 5. Evaluasi Trade-Off & Simulasi Counterfactual
    const tradeOffNote = evaluateTradeOffs(intentInfo.primary, entities);
    const counterfactualNote = simulateCounterfactual(entities, intentInfo.primary);

    // 6. Rangkai Narasi Penalaran Koheren
    const outputLines = [];

    if (hypotheses.length > 0) {
      const lead = hypotheses[0];
      const confidencePct = Math.round(lead.posterior * 100);
      outputLines.push(
        `- **Hipotesis Terkuat (${confidencePct}% keyakinan):** Fokus utama mengarah pada **${lead.topic}** *(sumber: ${lead.source})*.`
      );
      if (hypotheses.length > 1 && hypotheses[1].posterior > 0.35) {
        outputLines.push(
          `- **Hipotesis Pembanding (${Math.round(hypotheses[1].posterior * 100)}%):** Pertimbangkan juga keterkaitan dengan **${hypotheses[1].topic}**.`
        );
      }
    }

    for (const chain of chains) {
      outputLines.push(`- **Rantai Deduksi (skor ${chain.confidence}):** ${chain.deduction}`);
    }

    if (tradeOffNote) {
      outputLines.push(`- **Pertimbangan Keputusan:** ${tradeOffNote}`);
    }

    if (counterfactualNote) {
      outputLines.push(`- **Simulasi Skenario:** ${counterfactualNote}`);
    }

    for (const gap of gaps) {
      outputLines.push(`- **Catatan Premis:** ${gap}`);
    }

    return outputLines.join('\n');
  }

  return {
    VERSION,
    reason,
    extractPropositions,
    extractEntities,
    evaluateBayesianHypotheses,
    buildInferenceChains
  };
})();
