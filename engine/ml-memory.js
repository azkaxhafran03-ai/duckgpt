/**
 * ModuleLocal 1.0 — File 2: Memory Processor, Retrieval, Correction & Learning Engine
 * Stores user facts, corrections, and project-scoped notes in IndexedDB.
 * Strictly isolates Workspace memory from Global Chat memory.
 */

const MLMemory = (() => {
  'use strict';

  const MEM_DB_NAME = 'DuckGPT_ModuleLocal_Memory_1_0';
  const MEM_DB_VERSION = 1;
  let memDb = null;

  function openMemDB() {
    if (memDb) return Promise.resolve(memDb);

    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable for MLMemory.'));
        return;
      }

      const req = indexedDB.open(MEM_DB_NAME, MEM_DB_VERSION);

      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('facts')) {
          const store = db.createObjectStore('facts', { keyPath: 'id' });
          store.createIndex('scope', 'scope', { unique: false });
        }
        if (!db.objectStoreNames.contains('corrections')) {
          db.createObjectStore('corrections', { keyPath: 'id' });
        }
      };

      req.onsuccess = (e) => {
        memDb = e.target.result;
        resolve(memDb);
      };

      req.onerror = () => reject(req.error);
    });
  }

  async function getAllFromStore(storeName) {
    const db = await openMemDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function putToStore(storeName, record) {
    const db = await openMemDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  function extractKeyValue(text) {
    const cleaned = text
      .replace(/^(tolong\s+)?(ingat|catat|simpan|hafalkan|remember|note)(\s+bahwa|\s+kalau|\s+that)?\s*/i, '')
      .trim();

    // Pola "X adalah Y" / "X = Y" / "X itu Y"
    const kvMatch = cleaned.match(/^(.+?)\s+(?:adalah|itu|merupakan|is|are|=|:)\s+(.+)$/i);
    if (kvMatch) {
      return {
        key: kvMatch[1].trim().toLowerCase(),
        value: kvMatch[2].trim(),
        rawFact: cleaned
      };
    }

    return {
      key: cleaned.slice(0, 40).toLowerCase(),
      value: cleaned,
      rawFact: cleaned
    };
  }

  /**
   * Menyimpan fakta baru ke memori terisolasi (global atau per-workspace)
   */
  async function learnFact(rawText, scope = 'global') {
    const parsed = extractKeyValue(rawText);
    if (!parsed.rawFact) return null;

    const allFacts = await getAllFromStore('facts');
    // Cek jika key yang sama sudah ada di scope yang sama -> perbarui (update)
    const existing = allFacts.find(
      (f) => f.scope === scope && f.key === parsed.key
    );

    const record = {
      id: existing ? existing.id : `fact_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      scope,
      key: parsed.key,
      value: parsed.value,
      rawFact: parsed.rawFact,
      updatedAt: Date.now(),
      hits: existing ? (existing.hits || 0) + 1 : 1
    };

    await putToStore('facts', record);
    return record;
  }

  /**
   * Correction Engine: Mencatat koreksi user & memperbarui fakta yang keliru
   */
  async function recordCorrection(rawCorrection, previousAssistantMsg = '', scope = 'global') {
    const cleaned = rawCorrection
      .replace(/^(salah|bukan|keliru|wrong|incorrect|no)[,.\s!]*/i, '')
      .replace(/^(harusnya|seharusnya|yang benar|maksud saya|actually)[,:\s]*/i, '')
      .trim();

    const learned = await learnFact(cleaned, scope);

    const corrRecord = {
      id: `corr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      scope,
      previousOutput: previousAssistantMsg.slice(0, 200),
      correctionText: cleaned,
      timestamp: Date.now()
    };

    await putToStore('corrections', corrRecord);
    return { correction: corrRecord, updatedFact: learned };
  }

  /**
   * Memory Retrieval: Mengambil fakta relevan berdasarkan kata kunci prompt & scope aktif
   */
  async function retrieveRelevant(queryText, scope = 'global', limit = 5) {
    const allFacts = await getAllFromStore('facts');
    const scopedFacts = allFacts.filter((f) => f.scope === scope);
    if (scopedFacts.length === 0) return [];

    const queryTokens = queryText
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2);

    const scored = scopedFacts.map((fact) => {
      const hay = `${fact.key} ${fact.value} ${fact.rawFact}`.toLowerCase();
      let score = 0;
      for (const tok of queryTokens) {
        if (hay.includes(tok)) score += 2;
      }
      return { fact, score };
    });

    return scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || b.fact.updatedAt - a.fact.updatedAt)
      .slice(0, limit)
      .map((item) => item.fact);
  }

  async function listFacts(scope = 'global') {
    const allFacts = await getAllFromStore('facts');
    return allFacts
      .filter((f) => f.scope === scope)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }

  return {
    openMemDB,
    learnFact,
    recordCorrection,
    retrieveRelevant,
    listFacts
  };
})();
