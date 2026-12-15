/**
 * ModuleLocal 1.0 — Orchestrator (engine/modulelocal/modulelocal-1.0.js)
 */

const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'ModuleLocal 1.0';
  const DELAY_MAP = { Low: 80, Medium: 180, Hard: 300, Extra: 450 };

  let pendingAction = null;
  let initialized = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function initSharedMemory() {
    await MLMemory.openMemDB();
    await MLMemory.syncAllLearnedAnimalsToLibrary();
    initialized = true;
  }

  async function generate(promptText, context = {}) {
    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';
    const history = Array.isArray(context.history) ? context.history : [];

    if (!initialized) await initSharedMemory();

    const packet = MLReader.analyze(promptText);

    // Lepas mode modifikasi aplikasi jika user ganti topik, menyapa, atau ganti sifat
    if (pendingAction && packet.domain !== 'casual_chat') {
      pendingAction = null;
    }

    let savedFact = null;
    let learnedAnimalResult = null;
    let customizedAppResult = null;
    let webSearchResult = null;

    if (pendingAction && pendingAction.type === 'learn_animal' && packet.raw.length >= 4) {
      const cleanedTraits = packet.raw
        .replace(new RegExp(`^(?:ciri\\s*(?:ciri)?\\s*)?${pendingAction.animalName}\\s*(?:itu|adalah|punya)?\\s*`, 'i'), '')
        .trim();

      learnedAnimalResult = await MLMemory.saveLearnedAnimal(
        pendingAction.animalKey,
        pendingAction.animalName,
        cleanedTraits || packet.raw
      );
      pendingAction = null;
    } else if (pendingAction && pendingAction.type === 'customize_app') {
      const hasParams = /\d+/.test(packet.raw) || /[,;\n]/.test(packet.raw) || /\b(tambah|ubah|ganti|rentang|sampai|harga|item|barang)\b/i.test(packet.raw);
      if (hasParams) {
        customizedAppResult = LibCoding.synthesizeApp(pendingAction.title, packet.raw, pendingAction);
      } else {
        pendingAction = null;
      }
    }

    if (!learnedAnimalResult && !customizedAppResult) {
      if (packet.domain === 'user_intro' && packet.signals.introName) {
        savedFact = await MLMemory.learnFact(`nama user adalah ${packet.signals.introName}`, 'global');
      } else if (packet.domain === 'memory_store') {
        savedFact = await MLMemory.learnFact(packet.raw, scope);
      }
    }

    if (
      !learnedAnimalResult &&
      !customizedAppResult &&
      packet.domain === 'web_search' &&
      typeof MLWebSearch !== 'undefined' &&
      MLWebSearch.isOnline()
    ) {
      webSearchResult = await MLWebSearch.search(packet.raw);
    }

    const globalFacts = await MLMemory.listFacts('global');
    const scopedFacts = scope === 'global' ? globalFacts : [...globalFacts, ...(await MLMemory.listFacts(scope))];

    await sleep(DELAY_MAP[thinkingLevel] || 180);

    const output = MLReasoner.reason(packet, {
      thinkingLevel,
      workspaceInfo: context.workspaceInfo || null,
      history,
      savedFact,
      allScopedFacts: scopedFacts,
      learnedAnimalResult,
      customizedAppResult,
      previousPendingAction: pendingAction,
      webSearchResult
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
