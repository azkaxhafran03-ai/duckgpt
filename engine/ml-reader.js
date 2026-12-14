/**
 * ModuleLocal 1.0 — File 1: Message Reader, Writing Checker & Problem Analyzer
 * Normalizes informal Indonesian/English text, detects user intent,
 * extracts math/code/facts, and prepares structured task packets.
 */

const MLReader = (() => {
  'use strict';

  // Kamus normalisasi singkatan & typo umum (Indo + Eng)
  const SLANG_MAP = {
    yg: 'yang',
    dg: 'dengan',
    dgn: 'dengan',
    dr: 'dari',
    utk: 'untuk',
    u: 'kamu',
    gw: 'saya',
    gue: 'saya',
    aku: 'saya',
    lu: 'kamu',
    lo: 'kamu',
    gmn: 'bagaimana',
    gimana: 'bagaimana',
    knp: 'kenapa',
    kenapa: 'mengapa',
    brp: 'berapa',
    bkn: 'bukan',
    ga: 'tidak',
    gak: 'tidak',
    nggak: 'tidak',
    tdk: 'tidak',
    sdh: 'sudah',
    udh: 'sudah',
    blm: 'belum',
    bisa: 'dapat',
    bs: 'dapat',
    krn: 'karena',
    karna: 'karena',
    tp: 'tapi',
    tapi: 'tetapi',
    sm: 'sama',
    aja: 'saja',
    aj: 'saja',
    jg: 'juga',
    klo: 'kalau',
    kalo: 'kalau',
    dlm: 'dalam',
    tsb: 'tersebut',
    pls: 'tolong',
    plz: 'tolong',
    thx: 'terima kasih',
    makasih: 'terima kasih',
    bgt: 'sangat',
    banget: 'sangat',
    skrg: 'sekarang',
    nanti: 'nanti',
    ntar: 'nanti',
    trs: 'terus',
    jd: 'jadi',
    emg: 'memang',
    emang: 'memang',
    btw: 'ngomong-ngomong',
    idk: 'saya tidak tahu',
    imo: 'menurut saya'
  };

  function detectLanguage(text) {
    const lower = text.toLowerCase();
    const idMarkers = /\b(apa|siapa|dimana|kapan|mengapa|bagaimana|berapa|tolong|buatkan|jelaskan|hitung|saya|kamu|yang|dan|untuk|dengan|dari|tidak|bisa|ini|itu|salah|ingat)\b/g;
    const enMarkers = /\b(what|who|where|when|why|how|please|create|explain|calculate|you|the|and|for|with|from|not|can|this|that|wrong|remember)\b/g;

    const idHits = (lower.match(idMarkers) || []).length;
    const enHits = (lower.match(enMarkers) || []).length;

    if (enHits > idHits) return 'en';
    return 'id';
  }

  function normalizeText(rawText) {
    const cleaned = String(rawText || '').trim().replace(/\s+/g, ' ');
    const tokens = cleaned.split(' ');
    const corrections = [];

    const normalizedTokens = tokens.map((tok) => {
      const match = tok.match(/^([^a-zA-Z0-9]*)([a-zA-Z0-9]+)([^a-zA-Z0-9]*)$/);
      if (!match) return tok;
      const [, prefix, core, suffix] = match;
      const lowerCore = core.toLowerCase();
      if (SLANG_MAP[lowerCore]) {
        corrections.push({ from: core, to: SLANG_MAP[lowerCore] });
        return `${prefix}${SLANG_MAP[lowerCore]}${suffix}`;
      }
      return tok;
    });

    return {
      raw: cleaned,
      normalized: normalizedTokens.join(' '),
      typoCount: corrections.length,
      corrections
    };
  }

  function extractMathExpression(text) {
    // Ubah kata operator jadi simbol matematika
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

    // Cari pola ekspresi aritmatika valid (minimal 2 angka dan 1 operator)
    const mathMatch = expr.match(/(\(?\s*-?\d+(?:\.\d+)?\s*\)?(?:\s*(?:\*\*|\*|\/|\+|\-|%)\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+)/);
    if (mathMatch) {
      return mathMatch[1].replace(/\s+/g, '');
    }

    // Cek fungsi khusus seperti akar / sqrt / persen
    const sqrtMatch = expr.match(/(?:akar|sqrt)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/);
    if (sqrtMatch) {
      return `Math.sqrt(${sqrtMatch[1]})`;
    }

    const percentMatch = expr.match(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of|\*)\s*(\d+(?:\.\d+)?)/);
    if (percentMatch) {
      return `(${percentMatch[1]}/100)*${percentMatch[2]}`;
    }

    return null;
  }

  function analyze(rawMessage, options = {}) {
    const lang = detectLanguage(rawMessage);
    const norm = normalizeText(rawMessage);
    const lower = norm.normalized.toLowerCase();
    const rawLower = norm.raw.toLowerCase();

    let intent = 'general';
    const subTasks = [];
    const entities = {};

    // 1. Deteksi Koreksi dari User ("salah, harusnya...", "bukan gitu, tapi...")
    if (
      /^(salah|bukan|keliru|wrong|incorrect|no,)/i.test(rawLower) ||
      /\b(harusnya|seharusnya|yang benar|maksud saya|actually|correction)\b/i.test(rawLower)
    ) {
      intent = 'correction';
      subTasks.push('Extract corrected fact', 'Update local memory store', 'Acknowledge correction');
    }
    // 2. Deteksi Perintah Menyimpan Memori ("ingat...", "catat...", "remember...")
    else if (
      /^(ingat|catat|simpan|hafalkan|remember|note that|save fact)/i.test(rawLower) ||
      /\b(ingat bahwa|tolong ingat|jangan lupa)\b/i.test(rawLower)
    ) {
      intent = 'memory_store';
      subTasks.push('Parse key-value memory fact', 'Commit to IndexedDB memory', 'Confirm storage');
    }
    // 3. Deteksi Pertanyaan tentang Memori ("apa yang kamu ingat", "siapa nama...", "apa project...")
    else if (
      /\b(apa yang kamu ingat|cek memori|daftar memori|what do you remember|memory list)\b/i.test(rawLower)
    ) {
      intent = 'memory_recall';
      subTasks.push('Query local memory store', 'Format stored facts');
    }
    // 4. Deteksi Matematika & Perhitungan
    else if (extractMathExpression(rawMessage) !== null) {
      intent = 'math';
      entities.mathExpression = extractMathExpression(rawMessage);
      subTasks.push('Parse arithmetic tokens', 'Verify operator precedence', 'Compute exact result');
    }
    // 5. Deteksi Permintaan Kode / Programming
    else if (
      /\b(kode|code|script|html|css|javascript|js|python|gdscript|godot|three\.?js|fungsi|function|bug|error|debug|buatkan web|algoritma)\b/i.test(
        rawLower
      )
    ) {
      intent = 'coding';
      if (/\bhtml\b/i.test(rawLower)) entities.codeLang = 'html';
      else if (/\bpython\b/i.test(rawLower)) entities.codeLang = 'python';
      else if (/\bgdscript|godot\b/i.test(rawLower)) entities.codeLang = 'gdscript';
      else entities.codeLang = 'javascript';
      subTasks.push('Identify target language', 'Design modular code structure', 'Verify syntax safety');
    }
    // 6. Deteksi Analisis Workspace / File
    else if (
      options.isWorkspace &&
      /\b(file|folder|workspace|struktur|project|proyek|isi|baca|analisis|cek file)\b/i.test(rawLower)
    ) {
      intent = 'workspace_analysis';
      subTasks.push('Inspect authorized workspace context', 'Summarize file structure');
    }
    // 7. Deteksi Sapaan / Identitas Model
    else if (
      /^(halo|hai|hi|hello|pagi|siang|sore|malam|p|test|tes|siapa kamu|who are you|kamu siapa)\b/i.test(rawLower)
    ) {
      intent = 'greeting_identity';
      subTasks.push('Identify active model & thinking budget', 'Respond naturally');
    }
    // 8. Pertanyaan Pengetahuan / Analisis Umum
    else {
      intent = 'general';
      subTasks.push('Retrieve relevant context', 'Decompose topic', 'Formulate structured answer');
    }

    // Hitung kompleksitas pesan (1 - 10)
    const wordCount = norm.normalized.split(/\s+/).filter(Boolean).length;
    const complexity = Math.min(
      10,
      Math.max(1, Math.ceil(wordCount / 5) + (intent === 'coding' || intent === 'math' ? 2 : 0))
    );

    return {
      lang,
      raw: norm.raw,
      normalized: norm.normalized,
      typoCount: norm.typoCount,
      intent,
      entities,
      subTasks,
      complexity,
      timestamp: Date.now()
    };
  }

  return {
    analyze,
    extractMathExpression,
    normalizeText
  };
})();
