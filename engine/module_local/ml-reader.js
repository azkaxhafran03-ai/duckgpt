/**
 * ModuleLocal 1.0 — File 1/3: Semantic Frame & Multi-Signal Context Reader
 * Menggantikan klasifikasi if-else tunggal dengan ekstraksi makna, topik aktif, & sentimen.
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
    bgt: 'banget', skrg: 'sekarang', trs: 'terus', jd: 'jadi', bosen: 'bosan',
    emg: 'memang', kek: 'seperti', kayak: 'seperti', org: 'orang'
  };

  const STOPWORDS = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'dengan', 'pada',
    'adalah', 'saya', 'kamu', 'dia', 'kita', 'mereka', 'ada', 'bisa', 'akan',
    'juga', 'sudah', 'lagi', 'aja', 'saja', 'nih', 'sih', 'dong', 'deh', 'ya',
    'kok', 'kan', 'kalau', 'tapi', 'atau', 'karena', 'jadi', 'buat', 'mau', 'coba'
  ]);

  function normalizeText(text) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9<>+\-*/%^().\s-]/g, ' ')
      .trim();

    const words = clean.split(/\s+/).filter(Boolean);
    const out = [];
    for (const w of words) {
      const stripped = w.replace(/^[<>]+|[<>]+$/g, '');
      if (SLANG_MAP[stripped]) out.push(...SLANG_MAP[stripped].split(' '));
      else if (stripped) out.push(stripped);
    }
    return out;
  }

  // Ekstrak kata kunci topik dari pesan saat ini maupun riwayat chat sebelumnya
  function extractTopicKeywords(tokens) {
    return tokens.filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
  }

  function resolveActiveTopic(currentKeywords, history = [], depth = 4) {
    if (currentKeywords.length > 0) {
      return currentKeywords.slice(0, 4).join(' ');
    }
    const recentUsers = history
      .filter((m) => m.role === 'user')
      .slice(-depth)
      .reverse();

    for (const msg of recentUsers) {
      const prevTokens = normalizeText(msg.content);
      const prevKeys = extractTopicKeywords(prevTokens);
      if (prevKeys.length > 0) {
        return prevKeys.slice(0, 4).join(' ');
      }
    }
    return '';
  }

  function detectSentimentAndState(normalized) {
    if (/\b(sakit|demam|pusing|batuk|pilek|flu|mual|meriang|lemas)\b/.test(normalized)) {
      return { mood: 'sick', valence: -0.8, label: 'kurang sehat' };
    }
    if (/\b(sedih|galau|kecewa|stres|capek|lelah|badmood|pusing mikir)\b/.test(normalized)) {
      return { mood: 'down', valence: -0.6, label: 'lelah / kurang bersemangat' };
    }
    if (/\b(bosan|gabut|jenuh|sepi|nganggur)\b/.test(normalized)) {
      return { mood: 'bored', valence: -0.2, label: 'butuh hiburan / ide baru' };
    }
    if (/\b(senang|seru|asik|mantap|keren|bagus|hebat|gokil|mantul|suka|berhasil)\b/.test(normalized)) {
      return { mood: 'excited', valence: 0.8, label: 'antusias / positif' };
    }
    return { mood: 'neutral', valence: 0.1, label: 'santai' };
  }

  function extractMath(text) {
    if (/\b(angka|nomor|rentang|range|dari|generator|acak|random)\b/i.test(text)) return null;
    const expr = String(text || '')
      .toLowerCase()
      .replace(/,/g, '.')
      .replace(/\b(dikali|kali|x|×)\b/g, '*')
      .replace(/\b(dibagi|bagi|÷|:)\b/g, '/')
      .replace(/\b(ditambah|tambah)\b/g, '+')
      .replace(/\b(dikurangi|kurang)\b/g, '-')
      .replace(/\b(pangkat)\b/g, '**')
      .replace(/\^/g, '**');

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
    if (!m || !m[1]) return null;
    const goal = m[1]
      .replace(/\b(yang\s+serandom\s+mungkin|serandom\s+mungkin|sederhana|simpel|dong|deh|ya|bro|aja|saja)\b/gi, '')
      .replace(/[.!?]+$/, '')
      .trim();
    if (goal.length < 2 || /^(cerita|ide|topik|obrolan|suasana|daftar|list)$/i.test(goal)) return null;
    return goal;
  }

  function extractNameChangeOrIntro(rawText) {
    const clean = rawText.trim().replace(/[.!?]+$/, '');
    const rename = clean.match(/(?:ganti|ubah)\s+nama(?:\s+(?:saya|aku|gw|gue|ku))?\s+(?:jadi|menjadi|ke)\s+([a-zA-Z0-9_\s]{2,32})$/i);
    if (rename && rename[1]) return rename[1].trim();

    const intro = clean.match(
      /^(?:halo|hai|hi|hello|hey|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue|ku)\s+(?:adalah\s+)?|namaku\s+(?:adalah\s+)?|panggil\s+(?:saya|aku|gw|gue)\s+|(?:saya|aku|gw|gue)\s+)([a-zA-Z0-9_\s]{2,28})$/i
    );
    if (!intro) return null;
    const candidate = intro[1].trim();
    const firstWord = candidate.split(/\s+/)[0].toLowerCase();
    const stop = new Set([
      'mau', 'ingin', 'lagi', 'sedang', 'tanya', 'butuh', 'suka', 'bosan', 'ganti', 'ubah',
      'gabut', 'tidur', 'makan', 'main', 'siapa', 'apa', 'bingung', 'capek', 'senang', 'sedih', 'sakit'
    ]);
    return stop.has(firstWord) ? null : candidate;
  }

  function analyze(rawMessage, options = {}) {
    const raw = String(rawMessage || '').trim();
    const tokens = normalizeText(raw);
    const normalized = tokens.join(' ');
    const history = Array.isArray(options.history) ? options.history : [];
    const thinkingLevel = options.thinkingLevel || 'Medium';

    const historyDepth = thinkingLevel === 'Low' ? 1 : thinkingLevel === 'Medium' ? 4 : thinkingLevel === 'Hard' ? 8 : 14;
    const topicKeywords = extractTopicKeywords(tokens);
    const activeTopic = resolveActiveTopic(topicKeywords, history, historyDepth);
    const sentiment = detectSentimentAndState(normalized);

    const signals = {
      switchPersona: typeof DuckPersonality !== 'undefined' ? DuckPersonality.detectSwitchCommand(raw) : null,
      introName: extractNameChangeOrIntro(raw),
      buildGoal: extractBuildGoal(raw),
      mathExpression: extractMath(raw),
      isGreeting: /^(halo|hai|hi|hello|hey|yo|p|pagi|siang|sore|malam|assalamualaikum|apa kabar|gimana kabar|bagaimana kabar|lagi apa|ngapain)([,!.\s?]*)$/i.test(normalized),
      isIdentityAsk: /\b(siapa kamu|kamu siapa|who are you|bisa apa|fitur kamu)\b/.test(normalized),
      isNameRecall: /\b(siapa nama saya|nama saya siapa|ingat nama saya|tahu nama saya)\b/.test(normalized),
      isMemoryStore: /^(ingat|catat|simpan|hafalkan|remember)\b/.test(normalized),
      isMemoryRecall: /\b(apa yang kamu ingat|cek memori|daftar memori)\b/.test(normalized),
      isQuestion: raw.includes('?') || /^(apa|siapa|kenapa|mengapa|bagaimana|kapan|dimana|di mana|berapa|sebutkan|jelaskan|top\s+\d+|rekomendasi|bandingkan|bedanya)\b/.test(normalized),
      isAppModHint: /\b(background|latar|warna|merah|biru|hijau|kuning|hitam|putih|ungu|pink|oranye|abu|judul|teks|tombol|ukuran|font|tambah|ubah|ganti|rentang|sampai|harga|item|barang)\b/i.test(raw) || /\d+/.test(raw),
      animalMatches: typeof LibAnimals !== 'undefined' ? LibAnimals.findInText(normalized, tokens) : [],
      codingRef: typeof LibCoding !== 'undefined' && LibCoding.lookupReference ? LibCoding.lookupReference(raw, tokens) : null
    };

    // Tentukan jalur utama (bukan untuk membatasi jawaban, tapi sebagai prioritas eksekusi)
    let primaryIntent = 'dialogue';
    if (signals.switchPersona) primaryIntent = 'switch_persona';
    else if (signals.introName) primaryIntent = 'user_intro';
    else if (signals.isNameRecall) primaryIntent = 'ask_user_name';
    else if (signals.isMemoryStore) primaryIntent = 'memory_store';
    else if (signals.isMemoryRecall) primaryIntent = 'memory_recall';
    else if (signals.buildGoal) primaryIntent = 'build_app';
    else if (signals.mathExpression) primaryIntent = 'math';
    else if (signals.isGreeting) primaryIntent = 'greeting';
    else if (signals.isIdentityAsk) primaryIntent = 'identity';
    else if (signals.animalMatches.length > 0 && /\b(hewan|binatang|ciri|dinosaurus|punah|apa itu)\b/.test(normalized)) primaryIntent = 'animal';
    else if (signals.codingRef) primaryIntent = 'coding_ref';
    else if (tokens.includes('firebase') || normalized.includes('api key') || normalized.includes('database url')) primaryIntent = 'firebase_workspace';
    else if (signals.isQuestion) primaryIntent = 'knowledge_or_discussion';

    return {
      raw,
      normalized,
      tokens,
      topicKeywords,
      activeTopic,
      sentiment,
      primaryIntent,
      signals,
      thinkingLevel
    };
  }

  return {
    analyze,
    tokenize: normalizeText
  };
})();
