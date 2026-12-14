/**
 * ModuleLocal 1.0 — File 2: IndexedDB Persistent Memory & Self-Learning Store
 */

const MLMemory = (() => {
  'use strict';

  const DB_NAME = 'ModuleLocal_Memory_DB';
  const DB_VERSION = 2;
  let dbInstance = null;

  function openMemDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('facts')) {
          db.createObjectStore('facts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('learnedAnimals')) {
          db.createObjectStore('learnedAnimals', { keyPath: 'key' });
        }
      };
      req.onsuccess = (e) => {
        dbInstance = e.target.result;
        resolve(dbInstance);
      };
      req.onerror = () => reject(req.error);
    });
  }

  function parseFactTriple(rawText) {
    const cleaned = String(rawText || '')
      .replace(/^(?:tolong\s+)?(?:ingat(?:\s+bahwa)?|catat|simpan|hafalkan|remember)\s+/i, '')
      .replace(/[.!?]+$/, '')
      .trim();

    const adalahMatch = cleaned.match(/^(.+?)\s+(?:adalah|ialah|yaitu|=|:)\s+(.+)$/i);
    if (adalahMatch) {
      return {
        key: adalahMatch[1].toLowerCase().trim(),
        value: adalahMatch[2].trim(),
        rawFact: cleaned
      };
    }

    return {
      key: cleaned.toLowerCase().slice(0, 32),
      value: cleaned,
      rawFact: cleaned
    };
  }

  async function learnFact(rawText, scope = 'global') {
    const db = await openMemDB();
    const parsed = parseFactTriple(rawText);
    const id = `${scope}::${parsed.key}`;
    const record = {
      id,
      scope,
      key: parsed.key,
      value: parsed.value,
      rawFact: parsed.rawFact,
      updatedAt: Date.now()
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction('facts', 'readwrite');
      tx.objectStore('facts').put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function listFacts(scope = 'global') {
    const db = await openMemDB();
    return new Promise((resolve, reject) => {
      const req = db.transaction('facts', 'readonly').objectStore('facts').getAll();
      req.onsuccess = () => {
        const all = req.result || [];
        resolve(all.filter((item) => item.scope === scope || item.scope === 'global'));
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function retrieveRelevant(queryText, scope = 'global', limit = 4) {
    const facts = await listFacts(scope);
    const words = String(queryText || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    if (words.length === 0) return facts.slice(0, limit);

    return facts
      .map((f) => {
        const hay = `${f.key} ${f.value}`.toLowerCase();
        let score = 0;
        for (const w of words) {
          if (hay.includes(w)) score++;
        }
        return { fact: f, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.fact);
  }

  async function recordCorrection(correctionText, lastAssistantReply, scope = 'global') {
    const cleaned = correctionText
      .replace(/^(?:salah|bukan|keliru|yang benar|harusnya|seharusnya|maksudku|maksud saya)[,\s]*/i, '')
      .trim();
    if (!cleaned) return null;
    const updatedFact = await learnFact(cleaned, scope);
    return { updatedFact, previousReply: lastAssistantReply };
  }

  async function saveLearnedAnimal(animalKey, animalName, ciriText) {
    const db = await openMemDB();
    const record = {
      key: String(animalKey || animalName).toLowerCase(),
      nama: animalName,
      ciri: ciriText,
      updatedAt: Date.now()
    };

    if (typeof LibAnimals !== 'undefined') {
      LibAnimals.updateAnimalTraits(record.key, record.nama, record.ciri);
    }

    return new Promise((resolve, reject) => {
      const tx = db.transaction('learnedAnimals', 'readwrite');
      tx.objectStore('learnedAnimals').put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function syncAllLearnedAnimalsToLibrary() {
    if (typeof LibAnimals === 'undefined') return;
    const db = await openMemDB();
    return new Promise((resolve, reject) => {
      const req = db.transaction('learnedAnimals', 'readonly').objectStore('learnedAnimals').getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        for (const item of list) {
          LibAnimals.updateAnimalTraits(item.key, item.nama, item.ciri);
        }
        resolve(list.length);
      };
      req.onerror = () => reject(req.error);
    });
  }

  return {
    openMemDB,
    learnFact,
    listFacts,
    retrieveRelevant,
    recordCorrection,
    saveLearnedAnimal,
    syncAllLearnedAnimalsToLibrary
  };
})();
