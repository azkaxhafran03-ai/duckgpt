/**
 * ModuleLocal 1.0 — File 4: Conversational & Hybrid Online/Offline Orchestrator
 */

const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'ModuleLocal 1.0';
  const DELAY_MAP = { Low: 100, Medium: 200, Hard: 320, Extra: 480 };

  let pendingAction = null;
  let initialized = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function syncVectorSpace(scope = 'global') {
    await MLMemory.openMemDB();
    await MLMemory.syncAllLearnedAnimalsToLibrary();
    const facts = await MLMemory.listFacts(scope);
    MLReader.buildKnowledgeIndex(facts);
    initialized = true;
    return facts;
  }

  function isTopicShiftOrGreeting(packet) {
    const cancelDomains = new Set([
      'greeting',
      'identity',
      'user_intro',
      'ask_user_name',
      'build_app',
      'animal',
      'coding_ref',
      'math',
      'memory_store',
      'memory_recall',
      'firebase_workspace'
    ]);
    if (cancelDomains.has(packet.domain)) return true;
    if (/^(tidak|gak|ga|sudah|cukup|oke|sip|makasih|terima kasih|batal|ganti topik)$/i.test(packet.normalized)) {
      return true;
    }
    return false;
  }

  async function generate(promptText, context = {}) {
    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';
    const history = Array.isArray(context.history) ? context.history : [];

    const allScopedFacts = !initialized ? await syncVectorSpace(scope) : await MLMemory.listFacts(scope);
    const packet = MLReader.analyze(promptText, { extraFacts: allScopedFacts });

    // Jika pengguna menyapa ("halo") atau ganti topik, lepaskan mode modifikasi aplikasi lama
    if (pendingAction && isTopicShiftOrGreeting(packet)) {
      pendingAction = null;
    }

    let savedFact = null;
    let learnedAnimalResult = null;
    let customizedAppResult = null;
    let webSearchResult = null;

    // 1. Pembelajaran Ciri Hewan Mandiri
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
      await syncVectorSpace(scope);
    }
    // 2. Modifikasi Aplikasi yang Baru Dibuat (hanya jika pesan relevan dengan parameter aplikasi)
    else if (pendingAction && pendingAction.type === 'customize_app') {
      const hasNumbersOrList = /\d+/.test(packet.raw) || /[,;\n]/.test(packet.raw) || /\b(tambah|ubah|ganti|rentang|sampai|harga|item|barang)\b/i.test(packet.raw);
      if (hasNumbersOrList) {
        customizedAppResult = LibCoding.synthesizeApp(pendingAction.title, packet.raw, pendingAction);
      } else {
        pendingAction = null;
      }
    }

    // 3. Simpan Fakta Memori
    if (!learnedAnimalResult && !customizedAppResult) {
      if (packet.domain === 'user_intro' && packet.signals.introName) {
        savedFact = await MLMemory.learnFact(`nama user adalah ${packet.signals.introName}`, scope);
        await syncVectorSpace(scope);
      } else if (packet.domain === 'memory_store') {
        savedFact = await MLMemory.learnFact(packet.raw, scope);
        await syncVectorSpace(scope);
      }
    }

    // 4. Web Search Otomatis jika terhubung internet & pertanyaan bersifat informasi/diskusi
    if (
      !learnedAnimalResult &&
      !customizedAppResult &&
      packet.domain === 'web_or_discussion' &&
      typeof MLWebSearch !== 'undefined' &&
      MLWebSearch.isOnline()
    ) {
      webSearchResult = await MLWebSearch.search(packet.raw);
    }

    const updatedFacts = await MLMemory.listFacts(scope);
    const relevantMemories = await MLMemory.retrieveRelevant(packet.normalized, scope, 3);

    await sleep(DELAY_MAP[thinkingLevel] || 200);

    const output = MLReasoner.reason(packet, {
      thinkingLevel,
      memories: relevantMemories,
      workspaceInfo: context.workspaceInfo || null,
      history,
      savedFact,
      allScopedFacts: updatedFacts,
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
