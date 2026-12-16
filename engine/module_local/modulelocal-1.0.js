/**
 * ModuleLocal 1.0 — File 3/3: Multi-Depth Orchestrator (engine/module_local/modulelocal-1.0.js)
 */

const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'ModuleLocal 1.0';
  const DELAY_MAP = { Low: 60, Medium: 160, Hard: 280, Extra: 420 };

  let pendingAction = null;
  let initialized = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function initSharedMemory() {
    await MLMemory.openMemDB();
    await MLMemory.syncAllLearnedAnimalsToLibrary();
    initialized = true;
  }

  function applyColorThemeToHtml(htmlCode, rawRequest) {
    const colorMap = {
      biru: '#1d4ed8',
      merah: '#b91c1c',
      hijau: '#15803d',
      kuning: '#ca8a04',
      ungu: '#6d28d9',
      pink: '#be185d',
      hitam: '#09090b',
      putih: '#f8fafc',
      oranye: '#c2410c',
      abu: '#374151'
    };

    const lower = rawRequest.toLowerCase();
    let chosenHex = null;
    for (const [indo, hex] of Object.entries(colorMap)) {
      if (lower.includes(indo)) {
        chosenHex = hex;
        break;
      }
    }
    if (!chosenHex) return null;

    const textColor = chosenHex === '#f8fafc' ? '#0f172a' : '#f8fafc';
    let updated = htmlCode.replace(/background\s*:\s*#[0-9a-fA-F]{3,6}/g, `background:${chosenHex}`);
    if (updated === htmlCode && updated.includes('</style>')) {
      updated = updated.replace(
        '</style>',
        `body { background: ${chosenHex} !important; color: ${textColor} !important; }\n</style>`
      );
    }
    return updated;
  }

  async function generate(promptText, context = {}) {
    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';
    const history = Array.isArray(context.history) ? context.history : [];

    if (!initialized) await initSharedMemory();

    // Kirim history & thinkingLevel ke MLReader agar kedalaman konteks benar-benar berubah
    const packet = MLReader.analyze(promptText, { history, thinkingLevel });

    // Lepas pendingAction jika niat utama berpindah (misal menyapa, ganti sifat, bikin app baru, dsb.)
    if (pendingAction && packet.primaryIntent !== 'dialogue' && packet.primaryIntent !== 'knowledge_or_discussion') {
      pendingAction = null;
    }

    let savedFact = null;
    let learnedAnimalResult = null;
    let customizedAppResult = null;
    let webSearchResult = null;

    // 1. Pembelajaran Ciri Hewan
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
    }
    // 2. Modifikasi Aplikasi yang Baru Saja Dibuat
    else if (pendingAction && pendingAction.type === 'customize_app') {
      if (packet.signals.isAppModHint) {
        const recolored = pendingAction.lastCode ? applyColorThemeToHtml(pendingAction.lastCode, packet.raw) : null;
        if (recolored) {
          pendingAction.lastCode = recolored;
          customizedAppResult = { title: pendingAction.title, code: recolored };
        } else {
          const rebuilt = LibCoding.synthesizeApp(pendingAction.goal || pendingAction.title, packet.raw, pendingAction);
          pendingAction.lastCode = rebuilt.code;
          customizedAppResult = rebuilt;
        }
      } else {
        pendingAction = null;
      }
    }

    // 3. Simpan Identitas / Fakta ke Shared Memory
    if (!learnedAnimalResult && !customizedAppResult) {
      if (packet.primaryIntent === 'user_intro' && packet.signals.introName) {
        savedFact = await MLMemory.learnFact(`nama user adalah ${packet.signals.introName}`, 'global');
      } else if (packet.primaryIntent === 'memory_store') {
        savedFact = await MLMemory.learnFact(packet.raw, scope);
      }
    }

    // 4. Web Search Otomatis (Aktif pada level Medium, Hard, Extra saat online)
    if (
      !learnedAnimalResult &&
      !customizedAppResult &&
      thinkingLevel !== 'Low' &&
      packet.primaryIntent === 'knowledge_or_discussion' &&
      typeof MLWebSearch !== 'undefined' &&
      MLWebSearch.isOnline()
    ) {
      webSearchResult = await MLWebSearch.search(packet.raw);
    }

    const globalFacts = await MLMemory.listFacts('global');
    const scopedFacts = scope === 'global' ? globalFacts : [...globalFacts, ...(await MLMemory.listFacts(scope))];

    await sleep(DELAY_MAP[thinkingLevel] || 160);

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
      intent: packet.primaryIntent,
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
      await sleep(7);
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
