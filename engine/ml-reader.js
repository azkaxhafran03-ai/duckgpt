/**
 * ModuleLocal 1.0 (Jalur B) — File 1: TF-IDF Vectorizer & Cosine Similarity Reader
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
    shoping: 'shopping', guna: 'fungsi', gunanya: 'fungsi', kegunaan: 'fungsi'
  };

  let knowledgeCorpus = [];
  let idfWeights = new Map();
  let corpusBuilt = false;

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

  function computeTF(tokens) {
    const tf = new Map();
    const len = tokens.length || 1;
    for (const t of tokens) {
      tf.set(t, (tf.get(t) || 0) + 1 / len);
    }
    return tf;
  }

  function toTFIDFVector(tokens) {
    const tf = computeTF(tokens);
    const vec = new Map();
    let normSq = 0;

    for (const [term, tfVal] of tf.entries()) {
      const idf = idfWeights.get(term) || 1.2;
      const w = tfVal * idf;
      vec.set(term, w);
      normSq += w * w;
    }

    return { vec, norm: Math.sqrt(normSq) || 1 };
  }

  function cosineSimilarity(vecObjA, vecObjB) {
    let dot = 0;
    const [smaller, larger] =
      vecObjA.vec.size < vecObjB.vec.size ? [vecObjA.vec, vecObjB.vec] : [vecObjB.vec, vecObjA.vec];

    for (const [term, valA] of smaller.entries()) {
      const valB = larger.get(term);
      if (valB !== undefined) dot += valA * valB;
    }
    return dot / (vecObjA.norm * vecObjB.norm);
  }

  function buildKnowledgeIndex(extraFacts = []) {
    const docs = [];

    // 1. Prototipe Intent & Aksi Sistem
    const intentPrototypes = [
      { type: 'build_app', text: 'buatkan bikin buat rancang bangun website web aplikasi generator random acak kalkulator toko belanja game timer daftar', payload: null },
      { type: 'math', text: 'hitung berapa hasil tambah kurang kali bagi pangkat akar persen matematika angka', payload: null },
      { type: 'memory_store', text: 'ingat catat simpan hafalkan fakta data informasi penting', payload: null },
      { type: 'memory_recall', text: 'apa yang kamu ingat cek memori daftar catatan fakta tersimpan', payload: null },
      { type: 'user_intro', text: 'halo hai nama saya adalah aku panggil perkenalkan', payload: null },
      { type: 'ask_user_name', text: 'siapa nama saya tahu nama saya ingat nama saya', payload: null },
      { type: 'firebase_workspace', text: 'firebase api key database url hubungkan koneksi workspace realtime', payload: null },
      { type: 'social_chat', text: 'halo hai apa kabar siapa kamu gabut bosan suka keren pintar terima kasih tidur', payload: null }
    ];

    for (const p of intentPrototypes) {
      docs.push({ type: p.type, text: p.text, tokens: tokenize(p.text), payload: p.payload });
    }

    // 2. Indeks Kamus Bahasa Indonesia
    if (typeof LibKamus !== 'undefined') {
      for (const entry of LibKamus.ENTRIES) {
        const docText = `${entry.kata} ${entry.kategori} ${entry.arti} ${entry.penggunaan}`;
        docs.push({ type: 'kamus', text: docText, tokens: tokenize(docText), payload: entry });
      }
    }

    // 3. Indeks Hewan & Hewan Punah
    if (typeof LibAnimals !== 'undefined') {
      const seenKeys = new Set();
      for (const a of LibAnimals.KNOWN_ANIMALS) {
        seenKeys.add(a.key);
        const docText = `hewan binatang ciri ciri ${a.nama} ${a.jenis} ${a.habitat} ${a.makanan} ${a.ciri}`;
        docs.push({ type: 'animal', text: docText, tokens: tokenize(docText), payload: a });
      }
      for (const extName of LibAnimals.EXTINCT_NAMES) {
        const k = extName.toLowerCase();
        if (!seenKeys.has(k)) {
          const foundList = LibAnimals.findInText(k, [k]);
          const obj = foundList[0] || { key: k, nama: extName, jenis: 'Hewan Punah', ciri: '' };
          const docText = `hewan punah dinosaurus prasejarah ciri ciri ${obj.nama} ${obj.ciri || ''}`;
          docs.push({ type: 'animal', text: docText, tokens: tokenize(docText), payload: obj });
        }
      }
    }

    // 4. Indeks Coding Library
    if (typeof LibCoding !== 'undefined') {
      for (const t of LibCoding.HTML_TAGS) {
        const docText = `html tag elemen <${t.tag}> ${t.tag} fungsi kegunaan ${t.fungsi}`;
        docs.push({ type: 'coding_ref', text: docText, tokens: tokenize(docText), payload: { lang: 'HTML', name: `<${t.tag}>`, fungsi: t.fungsi, contoh: t.contoh } });
      }
      for (const c of LibCoding.CSS_PROPS) {
        const docText = `css properti style ${c.nama} fungsi kegunaan ${c.fungsi}`;
        docs.push({ type: 'coding_ref', text: docText, tokens: tokenize(docText), payload: { lang: 'CSS', name: c.nama, fungsi: c.fungsi, contoh: c.contoh } });
      }
      for (const j of LibCoding.JS_CONCEPTS) {
        const docText = `javascript js kode ${j.nama} fungsi kegunaan ${j.fungsi}`;
        docs.push({ type: 'coding_ref', text: docText, tokens: tokenize(docText), payload: { lang: 'JavaScript', name: j.nama, fungsi: j.fungsi, contoh: j.contoh } });
      }
    }

    // 5. Indeks Memori Pengguna
    for (const f of extraFacts) {
      const docText = `memori fakta ${f.key} ${f.value} ${f.rawFact}`;
      docs.push({ type: 'memory_fact', text: docText, tokens: tokenize(docText), payload: f });
    }

    // Hitung Inverse Document Frequency (IDF)
    const df = new Map();
    const N = docs.length || 1;
    for (const d of docs) {
      const uniqueTerms = new Set(d.tokens);
      for (const term of uniqueTerms) {
        df.set(term, (df.get(term) || 0) + 1);
      }
    }

    idfWeights = new Map();
    for (const [term, count] of df.entries()) {
      idfWeights.set(term, Math.log((N + 1) / (count + 1)) + 1);
    }

    knowledgeCorpus = docs.map((d) => ({
      ...d,
      vector: toTFIDFVector(d.tokens)
    }));

    corpusBuilt = true;
  }

  function extractMathExpression(text) {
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
      return m[1]
        .replace(/\b(yang\s+serandom\s+mungkin|serandom\s+mungkin|sederhana|simpel|dong|deh|ya|bro|aja|saja)\b/gi, '')
        .replace(/[.!?]+$/, '')
        .trim();
    }
    return null;
  }

  function extractIntroName(rawText) {
    const m = rawText.trim().match(
      /^(?:halo|hai|hi|hello|hey|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue|ku)\s+(?:adalah\s+)?|namaku\s+(?:adalah\s+)?|panggil\s+(?:saya|aku)\s+|(?:saya|aku|gw|gue)\s+)([a-zA-Z0-9_]{2,24})(?:[.!?\s]*)$/i
    );
    if (!m) return null;
    const candidate = m[1].trim();
    const stop = new Set(['mau', 'ingin', 'lagi', 'sedang', 'tanya', 'butuh', 'suka', 'bosan', 'gabut', 'tidur', 'makan', 'main', 'siapa', 'apa']);
    return stop.has(candidate.toLowerCase()) ? null : candidate.charAt(0).toUpperCase() + candidate.slice(1);
  }

  function analyze(rawMessage, options = {}) {
    if (!corpusBuilt || options.forceReindex) {
      buildKnowledgeIndex(options.extraFacts || []);
    }

    const raw = String(rawMessage || '').trim();
    const tokens = tokenize(raw);
    const normalized = tokens.join(' ');
    const queryVec = toTFIDFVector(tokens);

    // Peringkat seluruh korpus berdasarkan Cosine Similarity
    const rankedMatches = knowledgeCorpus
      .map((doc) => ({
        type: doc.type,
        score: cosineSimilarity(queryVec, doc.vector),
        payload: doc.payload,
        text: doc.text
      }))
      .filter((item) => item.score > 0.08)
      .sort((a, b) => b.score - a.score);

    const topMatch = rankedMatches[0] || { type: 'social_chat', score: 0, payload: null };

    // Sinyal terstruktur (matematika, nama, target aplikasi)
    const mathExpression = extractMathExpression(raw);
    const buildGoal = extractBuildGoal(raw);
    const introName = extractIntroName(raw);

    let resolvedDomain = topMatch.type;
    if (introName) resolvedDomain = 'user_intro';
    else if (mathExpression) resolvedDomain = 'math';
    else if (buildGoal) resolvedDomain = 'build_app';

    return {
      raw,
      normalized,
      tokens,
      domain: resolvedDomain,
      rankedMatches: rankedMatches.slice(0, 5),
      topMatch,
      signals: {
        mathExpression,
        buildGoal,
        introName
      },
      timestamp: Date.now()
    };
  }

  return {
    buildKnowledgeIndex,
    analyze,
    tokenize
  };
})();
