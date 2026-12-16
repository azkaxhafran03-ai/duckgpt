/**
 * AtomicLocal 1.0 — File 2/7: Multi-Step Cognitive Task Planner
 * Memecah prompt menjadi daftar langkah eksekusi (steps) sesuai kompleksitas & thinkingLevel.
 */

const AtomicPlanner = (() => {
  'use strict';

  function classifyClause(clause, fullRaw) {
    const norm = clause.normalized;
    const raw = clause.raw;
    const ent = clause.entities;

    // 1. Ganti kepribadian AI
    const personaCmd = typeof DuckPersonality !== 'undefined' ? DuckPersonality.detectSwitchCommand(raw) : null;
    if (personaCmd) {
      return { type: 'switch_persona', payload: { personaId: personaCmd } };
    }

    // 2. Perkenalan / ganti nama user
    const renameMatch = raw.trim().replace(/[.!?]+$/, '').match(
      /(?:ganti|ubah)\s+nama(?:\s+(?:saya|aku|gw|gue|ku))?\s+(?:jadi|menjadi|ke)\s+([a-zA-Z0-9_\s]{2,32})$/i
    );
    if (renameMatch) {
      return { type: 'user_identity_set', payload: { name: renameMatch[1].trim() } };
    }

    const introMatch = raw.trim().replace(/[.!?]+$/, '').match(
      /^(?:halo|hai|hi|hello|hey|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue|ku)\s+(?:adalah\s+)?|namaku\s+(?:adalah\s+)?|panggil\s+(?:saya|aku|gw|gue)\s+|(?:saya|aku|gw|gue)\s+)([a-zA-Z0-9_\s]{2,28})$/i
    );
    if (introMatch) {
      const cand = introMatch[1].trim();
      const first = cand.split(/\s+/)[0].toLowerCase();
      const blocked = new Set([
        'mau', 'ingin', 'lagi', 'sedang', 'tanya', 'butuh', 'suka', 'bosan', 'ganti', 'ubah',
        'gabut', 'tidur', 'makan', 'main', 'siapa', 'apa', 'bingung', 'capek', 'senang', 'sedih', 'sakit'
      ]);
      if (!blocked.has(first)) {
        return { type: 'user_identity_set', payload: { name: cand } };
      }
    }

    // 3. Cek nama / memori
    if (/\b(siapa nama saya|nama saya siapa|ingat nama saya|tahu nama saya)\b/.test(norm)) {
      return { type: 'user_identity_get', payload: {} };
    }
    if (/^(ingat|catat|simpan|hafalkan|remember)\b/.test(norm)) {
      return { type: 'memory_write', payload: { fact: raw } };
    }
    if (/\b(apa yang kamu ingat|cek memori|daftar memori)\b/.test(norm)) {
      return { type: 'memory_read', payload: {} };
    }

    // 4. Pembuatan Aplikasi / Game / Simulator Interaktif
    const buildMatch = raw.match(
      /(?:membuatkan|membuat|buatkan|rancang|ciptakan|bangun|generate|create|make|build)\s+(?:sebuah\s+|suatu\s+|saya\s+|aku\s+|dong\s+|deh\s+|ya\s+|lagi\s+)*(.+)$/i
    );
    if (buildMatch && buildMatch[1]) {
      const goal = buildMatch[1]
        .replace(/\b(yang\s+serandom\s+mungkin|serandom\s+mungkin|sederhana|simpel|dong|deh|ya|bro|aja|saja)\b/gi, '')
        .replace(/[.!?]+$/, '')
        .trim();
      if (goal.length >= 2 && !/^(cerita|ide|topik|obrolan|suasana|daftar|list|kesimpulan|ringkasan)$/i.test(goal)) {
        return {
          type: 'build_app',
          payload: {
            goal,
            rawRequest: fullRaw,
            range: ent.numberRange,
            numbers: ent.numbers
          }
        };
      }
    }

    // 5. Logika, Aljabar, Konversi Satuan, Statistik, & Perbandingan
    if (ent.equation) {
      return { type: 'logic_algebra', payload: { equation: ent.equation } };
    }
    if (ent.units.length > 0 && /\b(konversi|ubah|ke|jadi|berapa)\b/.test(norm)) {
      return { type: 'logic_unit_convert', payload: { unitItem: ent.units[0], raw } };
    }
    if (/\b(rata rata|mean|median|total|jumlahkan|urutkan)\b/.test(norm) && ent.numbers.length >= 2) {
      return { type: 'logic_stats', payload: { numbers: ent.numbers, raw } };
    }
    if (/\b(mana lebih|lebih besar|lebih kecil|lebih hemat|lebih murah|bandingkan)\b/.test(norm) && ent.numbers.length >= 2) {
      return { type: 'logic_compare', payload: { numbers: ent.numbers, raw } };
    }
    if (ent.mathExpr) {
      return { type: 'logic_math', payload: { expression: ent.mathExpr } };
    }

    // 6. Pengetahuan / Analisis / Pencarian Mendalam
    const isKnowledge =
      raw.includes('?') ||
      /^(apa|siapa|kenapa|mengapa|bagaimana|kapan|dimana|di mana|berapa|sebutkan|jelaskan|top\s+\d+|rekomendasi|analisis|bedah|contoh)\b/.test(norm) ||
      /\b(terenak|terbaik|terbesar|tercepat|tertinggi|terpopuler|sejarah|fakta|perbedaan|cara kerja)\b/.test(norm);

    if (isKnowledge) {
      return {
        type: 'knowledge_query',
        payload: {
          query: raw,
          keywords: ent.keywords
        }
      };
    }

    // 7. Sapaan & Percakapan Kontekstual
    if (/^(halo|hai|hi|hello|hey|yo|p|pagi|siang|sore|malam|assalamualaikum|apa kabar|gimana kabar|bagaimana kabar|lagi apa|ngapain)([,!.\s?]*)$/i.test(norm)) {
      return { type: 'greeting', payload: {} };
    }

    return {
      type: 'contextual_dialogue',
      payload: {
        raw,
        keywords: ent.keywords
      }
    };
  }

  function createPlan(tokenPacket, options = {}) {
    const level = tokenPacket.thinkingLevel || 'Medium';
    const steps = [];

    for (const clause of tokenPacket.clauses) {
      const action = classifyClause(clause, tokenPacket.raw);
      steps.push({
        stepNumber: steps.length + 1,
        clauseText: clause.raw,
        ...action
      });
    }

    // Batasi atau perluas langkah sesuai Thinking Level
    const maxSteps = level === 'Low' ? 1 : level === 'Medium' ? 2 : 4;
    const boundedSteps = steps.slice(0, maxSteps);

    return {
      thinkingLevel: level,
      isCompound: boundedSteps.length > 1,
      activeTopic: tokenPacket.contextAnchor.topic,
      inheritedTopic: tokenPacket.contextAnchor.inherited,
      steps: boundedSteps,
      enableDeepResearch: level === 'Hard' || level === 'Extra',
      enableSelfCritic: level !== 'Low',
      showReasoningTrace: level === 'Extra'
    };
  }

  return {
    createPlan
  };
})();
