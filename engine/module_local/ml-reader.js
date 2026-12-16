/**
 * ModuleLocal 1.0 — Natural Intent & Context Reader (engine/module_local/ml-reader.js)
 */

const MLReader = (() => {
  'use strict';

  const SLANG_MAP = {
    yg: 'yang', dg: 'dengan', dgn: 'dengan', dr: 'dari', utk: 'untuk',
    gw: 'saya', gue: 'saya', aku: 'saya', ku: 'saya', lu: 'kamu', lo: 'kamu',
    gmn: 'bagaimana', gimana: 'bagaimana', knp: 'kenapa', brp: 'berapa',
    ga: 'tidak', gak: 'tidak', nggak: 'tidak', gk: 'tidak', tdk: 'tidak',
    sdh: 'sudah', udh: 'sudah', blm: 'belum', bs: 'bisa', krn: 'karena',
    tp: 'tapi', sm: 'sama', aja: 'saja', jg: 'juga', klo: 'kalau', kalo: 'kalau',
    bgt: 'banget', skrg: 'sekarang', trs: 'terus', jd: 'jadi', bosen: 'bosan'
  };

  function tokenize(text) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9<>+\-*/%^().\s-]/g, ' ')
      .trim();

    const rawWords = clean.split(/\s+/).filter(Boolean);
    const tokens = [];

    for (const w of rawWords) {
      const stripped = w.replace(/^[<>]+|[<>]+$/g, '');
      if (SLANG_MAP[stripped]) {
        tokens.push(...SLANG_MAP[stripped].split(' '));
      } else if (stripped.length > 0) {
        tokens.push(stripped);
      }
    }
    return tokens;
  }

  function extractMathExpression(text) {
    // Jangan anggap rentang angka (misal: "angka 9-12" atau "dari 1-10") sebagai pengurangan
    if (/\b(angka|nomor|rentang|range|dari|generator|acak|random)\b/i.test(text)) {
      return null;
    }

    const expr = String(text || '')
      .toLowerCase()
      .replace(/,/g, '.')
      .replace(/\b(dikali|kali|x|×)\b/g, '*')
      .replace(/\b(dibagi|bagi|÷|:)\b/g, '/')
      .replace(/\b(ditambah|tambah)\b/g, '+')
      .replace(/\b(dikurangi|kurang)\b/g, '-')
      .replace(/\b(pangkat)\b/g, '**')
      .replace(/\^/g, '**')
      .replace(/\bmod\b/g, '%');

    const m = expr.match(/(\(?\s*-?\d+(?:\.\d+)?\s*\)?(?:\s*(?:\*\*|\*|\/|\+|\-|%)\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+)/);
    if (m) return m[1].replace(/\s+/g, '');

    const sqrt = expr.match(/(?:akar|sqrt)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/);
    if (sqrt) return `Math.sqrt(${sqrt[1]})`;

    const pct = expr.match(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of|\*)\s*(\d+(?:\.\d+)?)/);
    if (pct) return `(${pct[1]}/100)*${pct[2]}`;

    return null;
  }

  function extractBuildGoal(rawText) {
    const m = rawText.match(
      /(?:membuatkan|membuat|buatkan|bikinin|bikin|buat|rancang|ciptakan|bangun|generate|create|make|build)\s+(?:sebuah\s+|suatu\s+|saya\s+|aku\s+|dong\s+|deh\s+|ya\s+|lagi\s+)*(.+)$/i
    );
    if (m && m[1]) {
      const goal = m[1]
        .replace(/\b(yang\s+serandom\s+mungkin|serandom\s+mungkin|sederhana|simpel|dong|deh|ya|bro|aja|saja)\b/gi, '')
        .replace(/[.!?]+$/, '')
        .trim();
      if (goal.length >= 2 && !/^(cerita|ide|topik|obrolan|suasana|daftar|list)$/i.test(goal)) {
        return goal;
      }
    }
    return null;
  }

  function extractIntroName(rawText) {
    const clean = rawText.trim().replace(/[.!?]+$/, '');

    // Pola 1: "ganti/ubah nama saya jadi ..." atau "panggil saya ..."
    const renameMatch = clean.match(
      /(?:ganti|ubah)\s+nama(?:\s+(?:saya|aku|gw|gue|ku))?\s+(?:jadi|menjadi|ke)\s+([a-zA-Z0-9_\s]{2,32})$/i
    );
    if (renameMatch && renameMatch[1]) {
      return renameMatch[1].trim();
    }

    // Pola 2: "halo nama saya ..." / "namaku ..." / "panggil aku ..." / "aku ..."
    const introMatch = clean.match(
      /^(?:halo|hai|hi|hello|hey|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue|ku)\s+(?:adalah\s+)?|namaku\s+(?:adalah\s+)?|panggil\s+(?:saya|aku|gw|gue)\s+|(?:saya|aku|gw|gue)\s+)([a-zA-Z0-9_\s]{2,28})$/i
    );
    if (!introMatch) return null;

    const candidate = introMatch[1].trim();
    const firstWord = candidate.split(/\s+/)[0].toLowerCase();
    const stop = new Set([
      'mau', 'ingin', 'lagi', 'sedang', 'tanya', 'butuh', 'suka', 'bosan', 'ganti', 'ubah',
      'gabut', 'tidur', 'makan', 'main', 'siapa', 'apa', 'bingung', 'capek', 'senang', 'sedih', 'sakit'
    ]);
    return stop.has(firstWord) ? null : candidate;
  }

  function isAppModificationHint(rawText) {
    return /\b(background|latar|warna|merah|biru|hijau|kuning|hitam|putih|ungu|pink|oranye|abu|judul|teks|tombol|ukuran|font|tambah|ubah|ganti|rentang|sampai|harga|item|barang)\b/i.test(rawText) || /\d+/.test(rawText);
  }

  function analyze(rawMessage) {
    const raw = String(rawMessage || '').trim();
    const tokens = tokenize(raw);
    const normalized = tokens.join(' ');

    const buildGoal = extractBuildGoal(raw);
    const mathExpression = extractMathExpression(raw);
    const introName = extractIntroName(raw);
    const switchPersona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.detectSwitchCommand(raw) : null;

    const animalMatches = typeof LibAnimals !== 'undefined' ? LibAnimals.findInText(normalized, tokens) : [];
    const codingRef = typeof LibCoding !== 'undefined' && LibCoding.lookupReference ? LibCoding.lookupReference(raw, tokens) : null;

    const isGreeting = /^(halo|hai|hi|hello|hey|yo|p|pagi|siang|sore|malam|assalamualaikum|apa kabar|gimana kabar|bagaimana kabar|lagi apa|ngapain)([,!.\s?]*)$/i.test(normalized);
    const isBored = /\b(bosan|gabut|bt|jenuh|sepi|bingung mau ngapain)\b/.test(normalized);
    const isEmpathyNeed = /\b(sakit|demam|pusing|batuk|pilek|flu|mual|sedih|galau|capek|lelah|stres|badmood)\b/.test(normalized);
    const isIdentityAsk = /\b(siapa kamu|kamu siapa|who are you|bisa apa|fitur kamu)\b/.test(normalized);
    const isDictAsk = /^(arti kata|makna kata|definisi)\s+([a-zA-Z0-9-]+)$/i.test(normalized);
    const isKnowledgeQuery =
      /^(cari|carikan|search|googling|sebutkan|jelaskan|top\s+\d+|rekomendasi|daftar|apa\s+itu|siapa\s+itu|siapa|apa\s+saja|kapan|dimana|di\s+mana|sejarah|fakta)\b/i.test(normalized) ||
      /\b(terenak|terbaik|terbesar|tercepat|tertinggi|terpopuler|di dunia|di indonesia)\b/.test(normalized);

    let domain = 'casual_chat';

    if (switchPersona) {
      domain = 'switch_persona';
    } else if (introName) {
      domain = 'user_intro';
    } else if (/\b(siapa nama saya|nama saya siapa|ingat nama saya|tahu nama saya)\b/.test(normalized)) {
      domain = 'ask_user_name';
    } else if (/^(ingat|catat|simpan|hafalkan|remember)\b/.test(normalized)) {
      domain = 'memory_store';
    } else if (/\b(apa yang kamu ingat|cek memori|daftar memori)\b/.test(normalized)) {
      domain = 'memory_recall';
    } else if (buildGoal) {
      domain = 'build_app';
    } else if (mathExpression) {
      domain = 'math';
    } else if (isGreeting) {
      domain = 'greeting';
    } else if (isEmpathyNeed) {
      domain = 'empathy_chat';
    } else if (isBored) {
      domain = 'bored_chat';
    } else if (isIdentityAsk) {
      domain = 'identity';
    } else if (isDictAsk && typeof LibKamus !== 'undefined') {
      domain = 'kamus';
    } else if (animalMatches.length > 0 && /\b(hewan|binatang|ciri|dinosaurus|punah|apa itu)\b/.test(normalized)) {
      domain = 'animal';
    } else if (codingRef) {
      domain = 'coding_ref';
    } else if (tokens.includes('firebase') || normalized.includes('api key') || normalized.includes('database url')) {
      domain = 'firebase_workspace';
    } else if (isKnowledgeQuery) {
      domain = 'web_search';
    } else {
      domain = 'casual_chat';
    }

    return {
      raw,
      normalized,
      tokens,
      domain,
      isAppModHint: isAppModificationHint(raw),
      animalMatches,
      codingRef,
      signals: {
        switchPersona,
        mathExpression,
        buildGoal,
        introName
      },
      timestamp: Date.now()
    };
  }

  return {
    analyze,
    tokenize
  };
})();
