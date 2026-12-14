/**
 * ModuleLocal 1.0 — File 4: Master Orchestrator & Streaming Response Engine
 */

const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'ModuleLocal 1.0';

  const THINKING_DELAY_MS = {
    Low: 150,
    Medium: 300,
    Hard: 550,
    Extra: 850
  };

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function generate(promptText, context = {}) {
    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';
    const history = Array.isArray(context.history) ? context.history : [];

    const packet = MLReader.analyze(promptText, {
      isWorkspace: Boolean(context.workspaceInfo)
    });

    let savedFact = null;
    let correctionResult = null;
    let allScopedFacts = [];

    try {
      await MLMemory.openMemDB();

      if (packet.intent === 'user_intro' && packet.entities.userName) {
        savedFact = await MLMemory.learnFact(`nama user adalah ${packet.entities.userName}`, scope);
      } else if (packet.intent === 'memory_store') {
        savedFact = await MLMemory.learnFact(packet.raw, scope);
      } else if (packet.intent === 'correction') {
        const lastAssistant = [...history].reverse().find((m) => m.role === 'assistant');
        correctionResult = await MLMemory.recordCorrection(
          packet.raw,
          lastAssistant ? lastAssistant.content : '',
          scope
        );
      }

      allScopedFacts = await MLMemory.listFacts(scope);
    } catch (_) {}

    const relevantMemories = await MLMemory.retrieveRelevant(packet.normalized, scope, 4).catch(() => []);

    const delay = THINKING_DELAY_MS[thinkingLevel] || 300;
    await sleep(delay);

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
      thinkingTrace: [],
      answer: result.answer,
      timestamp: Date.now()
    };
  }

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
      await sleep(12);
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
