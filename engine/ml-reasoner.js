/**
 * ModuleLocal 1.0 (Jalur B) — File 3: Statistical Markov Chain & Vector Reasoner
 */

const MLReasoner = (() => {
  'use strict';

  const markovTransitions = new Map();
  const markovStarters = [];
  let markovTrained = false;

  // Latih rantai Markov dari korpus Kamus, Hewan, dan Memori
  function trainMarkovCorpus(extraSentences = []) {
    markovTransitions.clear();
    markovStarters.length = 0;

    const corpusSentences = [
      'Saya siap membantu merakit aplikasi web atau menjawab pertanyaan seputar pengetahuan.',
      'Kamu bisa meminta pembuatan generator angka acak, kalkulator, atau toko belanja.',
      'Setiap fakta baru dan ciri hewan yang kamu ajarkan akan tersimpan di memori lokal.',
      'Silakan sebutkan parameter atau data tambahan yang ingin kamu masukkan ke sistem.',
      'Informasi tersebut sudah saya catat dan siap digunakan kapan saja.',
      ...extraSentences
    ];

    if (typeof LibKamus !== 'undefined') {
      for (const e of LibKamus.ENTRIES) {
        corpusSentences.push(e.arti);
        corpusSentences.push(e.penggunaan);
      }
    }

    for (const sentence of corpusSentences) {
      const words = String(sentence || '').trim().split(/\s+/).filter(Boolean);
      if (words.length < 3) continue;
      markovStarters.push(words[0]);

      for (let i = 0; i < words.length - 1; i++) {
        const curr = words[i].toLowerCase();
        const next = words[i + 1];
        if (!markovTransitions.has(curr)) markovTransitions.set(curr, []);
        markovTransitions.get(curr).push(next);
      }
    }

    markovTrained = true;
  }

  // Menghasilkan kalimat organik berdasarkan kata pemicu (seed)
  function generateMarkovSentence(seedWords = [], maxWords = 18) {
    if (!markovTrained) trainMarkovCorpus();

    let current = null;
    for (const s of seedWords) {
      const k = String(s || '').toLowerCase();
      if (markovTransitions.has(k)) {
        current = s.charAt(0).toUpperCase() + s.slice(1);
        break;
      }
    }

    if (!current) {
      current = markovStarters[Math.floor(Math.random() * markovStarters.length)] || 'Siap';
    }

    const result = [current];
    for (let i = 0; i < maxWords - 1; i++) {
      const key = current.toLowerCase().replace(/[.,!?]+$/, '');
      const candidates = markovTransitions.get(key);
      if (!candidates || candidates.length === 0) break;

      const nextWord = candidates[Math.floor(Math.random() * candidates.length)];
      result.push(nextWord);
      current = nextWord;
      if (/[.!?]$/.test(nextWord) && result.length >= 6) break;
    }

    let text = result.join(' ');
    if (!/[.!?]$/.test(text)) text += '.';
    return text;
  }

  function safeEvaluateMath(rawExpr) {
    const steps = [];
    let expr = String(rawExpr || '').trim();
    expr = expr.replace(/Math\.sqrt\((\d+(?:\.\d+)?)\)/g, (_, n) => {
      const v = Math.sqrt(parseFloat(n));
      steps.push(`akar(${n}) = ${v}`);
      return String(v);
    });

    const sanitized = expr.replace(/[^0-9+\-*/().% ]/g, '');
    const value = Function(`"use strict"; return (${sanitized});`)();
    if (!Number.isFinite(value)) throw new Error('Hasil tidak terdefinisi.');
    return {
      formatted: Number.isInteger(value) ? value.toLocaleString('id-ID') : Number(value.toFixed(6)).toString(),
      steps
    };
  }

  function reason(packet, options = {}) {
    const allFacts = options.allScopedFacts || [];
    const userFact = allFacts.find((f) => f.key === 'nama user' || f.key === 'nama saya');
    const userName = userFact ? userFact.value : '';
    const prefix = userName ? `${userName}, ` : '';

    let answer = '';
    let nextPendingAction = null;

    // 1. Jika sedang menyelesaikan pembelajaran hewan baru
    if (options.learnedAnimalResult) {
      const la = options.learnedAnimalResult;
      answer = `${prefix}data ciri-ciri ${la.nama} (${la.ciri}) telah dipelajari ke vektor pengetahuan lokal.`;
      return { answer, nextPendingAction: null };
    }

    // 2. Jika sedang memodifikasi aplikasi aktif secara iteratif
    if (options.customizedAppResult) {
      const app = options.customizedAppResult;
      answer = `${prefix}komponen ${app.title} telah dirakit ulang dengan parameter barumu:\n\n${app.code}`;
      return { answer, nextPendingAction: options.previousPendingAction || null };
    }

    // 3. Pemrosesan berbasis domain hasil kemiripan vektor tertinggi
    switch (packet.domain) {
      case 'user_intro': {
        const name = packet.signals.introName;
        answer = `Halo ${name}! Identitasmu sudah tersimpan di memori vektor lokal. ${generateMarkovSentence(['saya', 'kamu'], 14)}`;
        break;
      }

      case 'ask_user_name': {
        answer = userName
          ? `Berdasarkan memori lokal, nama kamu adalah ${userName}.`
          : 'Belum ada data namamu di memori. Sebutkan saja namamu untuk menyimpannya.';
        break;
      }

      case 'math': {
        try {
          const res = safeEvaluateMath(packet.signals.mathExpression);
          answer = `${prefix}hasil perhitungan ${packet.signals.mathExpression} adalah ${res.formatted}.`;
        } catch (err) {
          answer = `Ekspresi matematika tidak dapat dievaluasi: ${err.message}`;
        }
        break;
      }

      case 'build_app': {
        const synthesized = LibCoding.synthesizeApp(packet.signals.buildGoal, packet.raw);
        answer = `${prefix}berikut kode aplikasi ${synthesized.title} yang dirakit dari modul [${synthesized.nodeIds.join(', ')}]:\n\n${synthesized.code}\n\nSebutkan parameter tambahan (rentang angka, daftar item, atau harga) jika ingin langsung memodifikasinya.`;
        nextPendingAction = {
          type: 'customize_app',
          title: synthesized.title,
          nodeIds: synthesized.nodeIds
        };
        break;
      }

      case 'animal': {
        const animal = packet.topMatch.payload;
        if (animal && animal.ciri) {
          answer = [
            `Entitas Hewan: ${animal.nama}`,
            animal.jenis ? `Klasifikasi: ${animal.jenis}` : null,
            animal.habitat ? `Habitat: ${animal.habitat}` : null,
            `Karakteristik: ${animal.ciri}`
          ].filter(Boolean).join('\n');
        } else if (animal) {
          answer = `Entitas ${animal.nama} terdaftar di indeks hewan punah, namun vektor ciri-cirinya masih kosong. Tuliskan ciri-cirinya agar saya pelajari.`;
          nextPendingAction = {
            type: 'learn_animal',
            animalKey: animal.key,
            animalName: animal.nama
          };
        }
        break;
      }

      case 'coding_ref': {
        const ref = packet.topMatch.payload;
        answer = `[${ref.lang}] ${ref.name}\nFungsi: ${ref.fungsi}\nSintaks: ${ref.contoh}`;
        break;
      }

      case 'kamus': {
        const entry = packet.topMatch.payload;
        answer = `Lema "${entry.kata}" (${entry.kategori}): ${entry.arti}\nContoh: ${entry.penggunaan}`;
        break;
      }

      case 'memory_store': {
        answer = options.savedFact
          ? `${prefix}fakta "${options.savedFact.rawFact}" berhasil diindeks ke memori.`
          : 'Tuliskan fakta dengan format: Ingat [subjek] adalah [nilai].';
        break;
      }

      case 'memory_recall': {
        answer = allFacts.length === 0
          ? 'Memori vektor masih kosong.'
          : `Fakta terindeks saat ini:\n${allFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n')}`;
        break;
      }

      case 'memory_fact': {
        const fact = packet.topMatch.payload;
        answer = `${prefix}berdasarkan catatan memori yang paling relevan: ${fact.rawFact}.`;
        break;
      }

      case 'firebase_workspace': {
        const ws = options.workspaceInfo;
        if (ws && ws.firebase && ws.firebase.apiKey && ws.firebase.databaseURL) {
          answer = `Koneksi Firebase aktif untuk ${ws.name}:\nDatabase URL: ${ws.firebase.databaseURL}\nAPI Key: ${ws.firebase.apiKey}`;
        } else {
          answer = 'Konfigurasi Firebase belum diisi. Buka tab Firebase di Workspace untuk menghubungkan API Key dan Database URL.';
        }
        break;
      }

      default: {
        // Sintesis generatif Markov + konteks memori terdekat
        const memHint = (options.memories || []).map((m) => m.rawFact).join('; ');
        const generated = generateMarkovSentence(packet.tokens, 16);
        answer = memHint
          ? `${prefix}${generated} (Konteks terkait: ${memHint})`
          : `${prefix}${generated}`;
        break;
      }
    }

    return {
      answer,
      nextPendingAction
    };
  }

  return {
    trainMarkovCorpus,
    generateMarkovSentence,
    reason
  };
})();
