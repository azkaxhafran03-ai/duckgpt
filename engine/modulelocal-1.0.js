/**
 * ModuleLocal 1.0 — File 4: Master Orchestrator & Streaming Response Engine
 * Connects MLReader, MLMemory, and MLReasoner into a unified local inference pipeline
 * with realistic thinking delay and token-by-token streaming output.
 */

const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'ModuleLocal 1.0';

  const THINKING_DELAY_MS = {
    Low: 220,
    Medium: 480,
    Hard: 850,
    Extra: 1250
  };

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Menjalankan seluruh pipeline ModuleLocal 1.0 secara terstruktur
   */
  async function generate(promptText, context = {}) {
    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';
    const history = Array.isArray(context.history) ? context.history : [];

    // 1. Message Reader & Problem Analyzer
    const packet = MLReader.analyze(promptText, {
      isWorkspace: Boolean(context.workspaceInfo)
    });

    // 2. Memory Retrieval & Learning / Correction Pipeline
    let savedFact = null;
    let correctionResult = null;
    let allScopedFacts = [];

    try {
      await MLMemory.openMemDB();

      if (packet.intent === 'memory_store') {
        savedFact = await MLMemory.learnFact(packet.raw, scope);
      } else if (packet.intent === 'correction') {
        const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant');
        correctionResult = await MLMemory.recordCorrection(
          packet.raw,
          lastAssistant ? lastAssistant.content : '',
          scope
        );
      } else if (packet.intent === 'memory_recall') {
        allScopedFacts = await MLMemory.listFacts(scope);
      }
    } catch (_) {
      // Fallback aman jika IndexedDB tidak tersedia
    }

    const relevantMemories = await MLMemory.retrieveRelevant(packet.normalized, scope, 4).catch(() => []);

    // 3. Simulasi waktu pemrosesan sesuai Thinking Level
    const delay = THINKING_DELAY_MS[thinkingLevel] || 480;
    await sleep(delay);

    // 4. Reasoner & Response Synthesis
    const result = MLReasoner.reason(packet, {
      thinkingLevel,
      agentProfile: context.agentProfile || null,
      memories: relevantMemories,
      workspaceInfo: context.workspaceInfo || null,
      history,
      savedFact,
      correctionResult,
      allScopedFacts
    });

    return {
      model: MODEL_ID,
      thinkingLevel,
      intent: packet.intent,
      thinkingTrace: result.thinkingTrace,
      answer: result.answer,
      timestamp: Date.now()
    };
  }

  /**
   * Mengalirkan jawaban kata demi kata (streaming) seperti AI modern
   */
  async function streamGenerate(promptText, context = {}, callbacks = {}) {
    if (typeof callbacks.onStart === 'function') callbacks.onStart();

    const output = await generate(promptText, context);
    const chunks = output.answer.match(/(\S+\s*|\n)/g) || [output.answer];
    let assembled = '';

    for (let i = 0; i < chunks.length; i++) {
      assembled += chunks[i];
      if (typeof callbacks.onToken === 'function') {
        callbacks.onToken(assembled, output);
      }
      await sleep(14);
    }

    if (typeof callbacks.onComplete === 'function') {
      callbacks.onComplete(output);
    }

    return output;
  }

  return {
    MODEL_ID,
    generate,
    streamGenerate
  };
})();
