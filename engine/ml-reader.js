/**
 * ModuleLocal 1.0 — File 1: Token-Matching & Semantic Intent Reader
 */

const MLReader = (() => {
  'use strict';

  const SLANG_NORMALIZER = {
    yg: 'yang',
    dg: 'dengan',
    dgn: 'dengan',
    dr: 'dari',
    utk: 'untuk',
    gw: 'saya',
    gue: 'saya',
    aku: 'saya',
    ku: 'saya',
    lu: 'kamu',
    lo: 'kamu',
    mu: 'kamu',
    km: 'kamu',
    gmn: 'bagaimana',
    gimana: 'bagaimana',
    knp: 'kenapa',
    brp: 'berapa',
    bkn: 'bukan',
    ga: 'tidak',
    gak: 'tidak',
    nggak: 'tidak',
    gk: 'tidak',
    tdk: 'tidak',
    sdh: 'sudah',
    udh: 'sudah',
    blm: 'belum',
    bs: 'bisa',
    krn: 'karena',
    karna: 'karena',
    tp: 'tapi',
    sm: 'sama',
    aja: 'saja',
    aj: 'saja',
    jg: 'juga',
    klo: 'kalau',
    kalo: 'kalau',
    dlm: 'dalam',
    pls: 'tolong',
    thx: 'terima kasih',
    makasih: 'terima kasih',
    mksh: 'terima kasih',
    bgt: 'banget',
    skrg: 'sekarang',
    ntar: 'nanti',
    trs: 'terus',
    jd: 'jadi',
    emg: 'memang',
    emang: 'memang',
    bosen: 'bosan',
    gabut: 'gabut',
    shoping: 'shopping',
    tuh: 'itu',
    guna: 'fungsi',
    gunanya: 'fungsi',
    kegunaan: 'fungsi'
  };

  function expandClitics(word) {
    const m = word.match(/^(nama|rumah|game|hobi|teman|umur|kelas|kota|warna|makanan|minuman|project|proyek|kode|hp|laptop)(ku|mu)$/i);
    if (m) {
      const root = m[1].toLowerCase();
      const owner = m[2].toLowerCase() === 'ku' ? 'saya' : 'kamu';
      return `${root} ${owner}`;
    }
    return word;
  }

  function tokenizeAndNormalize(rawText) {
    const cleaned = String(rawText || '').trim().replace(/\s+/g, ' ');
    const rawWords = cleaned.split(' ');
    let normalizedCount = 0;

    const expandedWords = [];
    for (const w of rawWords) {
      const strip = w.replace(/^[^a-zA-Z0-9<>-]+|[^a-zA-Z0-9<>-]+$/g, '').toLowerCase();
      if (!strip) continue;

      const clitic = expandClitics(strip);
      if (clitic !== strip) {
        normalizedCount++;
        expandedWords.push(...clitic.split(' '));
        continue;
      }

      if (SLANG_NORMALIZER[strip]) {
        normalizedCount++;
        expandedWords.push(...SLANG_NORMALIZER[strip].split(' '));
        continue;
      }

      expandedWords.push(strip);
    }

    return {
      raw: cleaned,
      normalized: expandedWords.join(' '),
      tokens: expandedWords,
      normalizedCount
    };
  }

  function extractBuildTopic(rawText) {
    const buildMatch = rawText.match(
      /(?:membuatkan|membuat|buatkan|bikinin|bikin|buat|rancang|ciptakan|bangun|generate|create|make|build)\s+(?:sebuah\s+|suatu\s+|saya\s+|aku\s+|dong\s+|deh\s+|ya\s+|lagi\s+)*(.+)$/i
    );

    if (buildMatch && buildMatch[1]) {
      let topic = buildMatch[1]
        .replace(/\b(yang\s+serandom\s+mungkin|serandom\s+mungkin|sederhana|simple|simpel|dong|deh|ya|bro|nih|aja|saja)\b/gi, '')
        .replace(/[.!?]+$/, '')
        .trim();

      if (topic.length >= 2 && !/^(kalimat|contoh\s+kalimat|pertanyaan|jawaban)$/i.test(topic)) {
        return topic;
      }
    }

    const directArtifact = rawText.match(
      /\b((?:website|web|situs|aplikasi|generator|kalkulator|pengacak|penghitung|game|permainan|kuis|timer|stopwatch|daftar|todo|to-do)\s+[a-zA-Z0-9\s-]{2,36})/i
    );
    if (directArtifact && directArtifact[1]) {
      return directArtifact[1]
        .replace(/\b(serandom\s+mungkin|sederhana|dong|deh|ya|bro)\b/gi, '')
        .trim();
    }

    return null;
  }

  function extractUserNameIntro(rawText) {
    const cleaned = rawText.trim();
    const match = cleaned.match(
      /^(?:halo|hai|hi|hello|hey|p|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue|ku)\s+(?:adalah\s+)?|namaku\s+(?:adalah\s+)?|panggil\s+(?:saya|aku|gw|gue)\s+|(?:saya|aku|gw|gue|i'm|i\s+am|my\s+name\s+is)\s+)([a-zA-Z0-9_]{2,24})(?:[.!?\s]*)$/i
    );
    if (!match) return null;

    const candidate = match[1].trim();
    const blocked = new Set([
      'mau', 'ingin', 'lagi', 'sedang', 'tanya', 'nanya', 'butuh', 'perlu',
      'bisa', 'gak', 'ga', 'tidak', 'suka', 'benci', 'bingung', 'bosan',
      'gabut', 'capek', 'lapar', 'ngantuk', 'stres', 'senang', 'sedih',
      'disini', 'sini', 'baru', 'lama', 'cuman', 'cuma', 'hanya', 'bro',
      'siapa', 'apa', 'tidur', 'makan', 'main', 'belajar'
    ]);
    if (blocked.has(candidate.toLowerCase())) return null;

    return candidate.charAt(0).toUpperCase() + candidate.slice(1);
  }

  function extractMathExpression(text) {
    let expr = text
      .toLowerCase()
      .replace(/,/g, '.')
      .replace(/\b(dikali|kali|x|×)\b/g, '*')
      .replace(/\b(dibagi|bagi|÷|:)\b/g, '/')
      .replace(/\b(ditambah|tambah)\b/g, '+')
      .replace(/\b(dikurangi|kurang)\b/g, '-')
      .replace(/\b(pangkat)\b/g, '**')
      .replace(/\^/g, '**')
      .replace(/\bmod\b/g, '%');

    const mathMatch = expr.match(/(\(?\s*-?\d+(?:\.\d+)?\s*\)?(?:\s*(?:\*\*|\*|\/|\+|\-|%)\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+)/);
    if (mathMatch) return mathMatch[1].replace(/\s+/g, '');

    const sqrtMatch = expr.match(/(?:akar|sqrt)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/);
    if (sqrtMatch) return `Math.sqrt(${sqrtMatch[1]})`;

    const percentMatch = expr.match(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of|\*)\s*(\d+(?:\.\d+)?)/);
    if (percentMatch) return `(${percentMatch[1]}/100)*${percentMatch[2]}`;

    return null;
  }

  function analyze(rawMessage, options = {}) {
    const norm = tokenizeAndNormalize(rawMessage);
    const { raw, normalized, tokens } = norm;

    const kamusMatches = typeof LibKamus !== 'undefined' ? LibKamus.matchTokens(normalized, tokens) : [];
    const animalMatches = typeof LibAnimals !== 'undefined' ? LibAnimals.findInText(normalized, tokens) : [];
    const codingTopic = typeof LibCoding !== 'undefined' ? LibCoding.searchCodingTopic(raw, tokens) : null;
    const buildTopic = extractBuildTopic(raw);

    const entities = {
      kamusMatches,
      animalMatches,
      codingTopic,
      buildTopic
    };

    const scores = {
      user_intro: 0,
      ask_user_name: 0,
      memory_store: 0,
      memory_recall: 0,
      correction: 0,
      math: 0,
      build_app: 0,
      animal_query: 0,
      coding_reference: 0,
      coding_general: 0,
      kamus_define: 0,
      firebase_workspace: 0,
      workspace_analysis: 0,
      affection_compliment: 0,
      bored_entertainment: 0,
      thanks_appreciation: 0,
      farewell: 0,
      greeting_identity: 0
    };

    const introName = extractUserNameIntro(raw);
    if (introName) {
      scores.user_intro = 2.0;
      entities.userName = introName;
    }

    if (/\b(siapa nama saya|nama saya siapa|saya siapa|ingat nama saya|tahu nama saya|who am i|what is my name)\b/.test(normalized)) {
      scores.ask_user_name = 1.9;
    }

    if (/^(ingat|catat|simpan|hafalkan|remember)\b/.test(normalized) || /\b(ingat bahwa|tolong ingat|jangan lupa)\b/.test(normalized)) {
      scores.memory_store = 1.85;
    }

    if (/\b(apa yang kamu ingat|cek memori|daftar memori|what do you remember)\b/.test(normalized)) {
      scores.memory_recall = 1.85;
    }

    if (/^(salah|bukan|keliru|wrong)\b/.test(normalized) || /\b(harusnya|seharusnya|yang benar|maksud saya)\b/.test(normalized)) {
      scores.correction = 1.8;
    }

    const mathExpr = extractMathExpression(raw);
    if (mathExpr !== null) {
      scores.math = 1.95;
      entities.mathExpression = mathExpr;
    }

    if (buildTopic) {
      scores.build_app = 1.92;
    }

    if (animalMatches.length > 0 && !buildTopic) {
      scores.animal_query = 1.75;
    }

    if (codingTopic && !buildTopic) {
      scores.coding_reference = 1.72;
    } else if (!buildTopic && tokens.some((t) => ['kode', 'code', 'script', 'html', 'css', 'javascript', 'js', 'gdscript', 'godot', 'website'].includes(t))) {
      scores.coding_general = 1.45;
    }

    const askMeaningMatch = normalized.match(/(?:arti\s+kata|arti|makna|definisi)\s+([a-zA-Z0-9-]+)/);
    if (askMeaningMatch && typeof LibKamus !== 'undefined') {
      const dictWord = LibKamus.findExactWord(askMeaningMatch[1]);
      if (dictWord) {
        scores.kamus_define = 1.68;
        entities.dictEntry = dictWord;
      }
    }

    if (tokens.includes('firebase') || tokens.includes('apikey') || normalized.includes('api key') || normalized.includes('database url')) {
      scores.firebase_workspace = 1.7;
    }

    if (options.isWorkspace && tokens.some((t) => ['file', 'folder', 'workspace', 'struktur', 'isi', 'cek'].includes(t))) {
      scores.workspace_analysis = 1.55;
    }

    for (const km of kamusMatches) {
      if (km.kategori === 'sapaan') scores.greeting_identity += 0.75 * km.weight;
      if (km.kategori === 'emosi' && km.kata === 'suka' && tokens.includes('kamu')) scores.affection_compliment += 1.65;
      if (km.kategori === 'pujian' && (tokens.includes('kamu') || tokens.length <= 3)) scores.affection_compliment += 1.4;
      if (km.kategori === 'ekspresi_santai') scores.bored_entertainment += 1.5;
      if (km.kategori === 'apresiasi') scores.thanks_appreciation += 1.5;
      if (km.kategori === 'aktivitas' && km.kata === 'tidur') scores.farewell += 1.5;
    }

    if (/\b(siapa kamu|kamu siapa|who are you|apa kabar|bagaimana kabar)\b/.test(normalized)) {
      scores.greeting_identity += 1.4;
    }

    let bestIntent = 'general';
    let highestScore = 0;

    for (const [intentName, scoreVal] of Object.entries(scores)) {
      if (scoreVal > highestScore) {
        highestScore = scoreVal;
        bestIntent = intentName;
      }
    }

    if (highestScore < 0.7) {
      bestIntent = 'general';
    }

    entities.confidence = Number(highestScore.toFixed(2));

    return {
      raw,
      normalized,
      tokens,
      intent: bestIntent,
      entities,
      timestamp: Date.now()
    };
  }

  return {
    analyze,
    tokenizeAndNormalize,
    extractMathExpression
  };
})();
