/**
 * ModuleLocal 1.0 (Jalur B) — File 4: Vector & Compositional Orchestrator
 */

const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'ModuleLocal 1.0';
  const DELAY_MAP = { Low: 100, Medium: 200, Hard: 350, Extra: 550 };

  let pendingAction = null;
  let initialized = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function syncVectorSpace(scope = 'global') {
    await MLMemory.openMemDB();
    await MLMemory.syncAllLearnedAnimalsToLibrary();
    const facts = await MLMemory.listFacts(scope);
    MLReader.buildKnowledgeIndex(facts);
    MLReasoner.trainMarkovCorpus(facts.map((f) => f.rawFact));
    initialized = true;
    return facts;
  }

  async function generate(promptText, context = {}) {
    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';

    const allScopedFacts = !initialized ? await syncVectorSpace(scope) : await MLMemory.listFacts(scope);
    const packet = MLReader.analyze(promptText, { extraFacts: allScopedFacts });

    let savedFact = null;
    let learnedAnimalResult = null;
    let customizedAppResult = null;

    // Pembelajaran Hewan Mandiri
    if (
      pendingAction &&
      pendingAction.type === 'learn_animal' &&
      packet.raw.length >= 4 &&
      packet.domain !== 'build_app' &&
      packet.domain !== 'math'
    ) {
      const cleanedTraits = packet.raw
        .replace(new RegExp(`^(?:ciri\\s*(?:ciri)?\\s*)?${pendingAction.animalName}\\s*(?:itu|adalah|punya)?\\s*`, 'i'), '')
        .trim();

      learnedAnimalResult = await MLMemory.saveLearnedAnimal(
        pendingAction.animalKey,
        pendingAction.animalName,
        cleanedTraits || packet.raw
      );
      pendingAction = null;
      await syncVectorSpace(scope);
    }
    // Pembaruan Aplikasi Komposisional Aktif
    else if (
      pendingAction &&
      pendingAction.type === 'customize_app' &&
      packet.domain !== 'build_app' &&
      packet.domain !== 'animal' &&
      packet.domain !== 'coding_ref' &&
      !/^(tidak|gak|ga|sudah|cukup|oke|sip|makasih)$/i.test(packet.raw.trim())
    ) {
      customizedAppResult = LibCoding.synthesizeApp(pendingAction.title, packet.raw, pendingAction);
    }

    // Penyimpanan Fakta / Identitas ke Vektor Memori
    if (!learnedAnimalResult && !customizedAppResult) {
      if (packet.domain === 'user_intro' && packet.signals.introName) {
        savedFact = await MLMemory.learnFact(`nama user adalah ${packet.signals.introName}`, scope);
        await syncVectorSpace(scope);
      } else if (packet.domain === 'memory_store') {
        savedFact = await MLMemory.learnFact(packet.raw, scope);
        await syncVectorSpace(scope);
      }
    }

    const updatedFacts = await MLMemory.listFacts(scope);
    const relevantMemories = await MLMemory.retrieveRelevant(packet.normalized, scope, 3);

    await sleep(DELAY_MAP[thinkingLevel] || 200);

    const output = MLReasoner.reason(packet, {
      thinkingLevel,
      memories: relevantMemories,
      workspaceInfo: context.workspaceInfo || null,
      savedFact,
      allScopedFacts: updatedFacts,
      learnedAnimalResult,
      customizedAppResult,
      previousPendingAction: pendingAction
    });

    if (output.nextPendingAction) {
      pendingAction = output.nextPendingAction;
    }

    return {
      model: MODEL_ID,
      thinkingLevel,
      intent: packet.domain,
      answer: output.answer,
      timestamp: Date.now()
    };
  }

  async function streamGenerate(promptText, context = {}, callbacks = {}) {
    if (typeof callbacks.onStart === 'function') callbacks.onStart();
    const res = await generate(promptText, context);
    const chunks = res.answer.match(/(\S+\s*|\n)/g) || [res.answer];
    let buf = '';

    for (let i = 0; i < chunks.length; i++) {
      buf += chunks[i];
      if (typeof callbacks.onToken === 'function') callbacks.onToken(buf, res);
      await sleep(8);
    }

    if (typeof callbacks.onComplete === 'function') callbacks.onComplete(res);
    return res;
  }

  return {
    MODEL_ID,
    generate,
    streamGenerate
  };
})();
