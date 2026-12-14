/**
 * ModuleLocal 1.0 — File 1: Message Reader & Intent Analyzer
 * Understands natural Indonesian/English chat, self-introductions,
 * questions, math, coding, and memory commands without robotic misfires.
 */

const MLReader = (() => {
  'use strict';

  const SLANG_MAP = {
    yg: 'yang',
    dg: 'dengan',
    dgn: 'dengan',
    dr: 'dari',
    utk: 'untuk',
    gw: 'saya',
    gue: 'saya',
    aku: 'saya',
    lu: 'kamu',
    lo: 'kamu',
    gmn: 'bagaimana',
    gimana: 'bagaimana',
    knp: 'kenapa',
    brp: 'berapa',
    bkn: 'bukan',
    ga: 'tidak',
    gak: 'tidak',
    nggak: 'tidak',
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
    bgt: 'banget',
    skrg: 'sekarang',
    ntar: 'nanti',
    trs: 'terus',
    jd: 'jadi',
    emg: 'memang',
    emang: 'memang'
  };

  function detectLanguage(text) {
    const lower = text.toLowerCase();
    const idMarkers = /\b(apa|siapa|dimana|kapan|kenapa|mengapa|gimana|bagaimana|berapa|tolong|buatkan|jelaskan|hitung|saya|aku|gw|gue|kamu|lu|lo|yang|dan|untuk|dengan|dari|tidak|gak|ga|bisa|ini|itu|salah|ingat|halo|hai)\b/g;
    const enMarkers = /\b(what|who|where|when|why|how|please|create|explain|calculate|you|the|and|for|with|from|not|can|this|that|wrong|remember|hello|hi)\b/g;

    const idHits = (lower.match(idMarkers) || []).length;
    const enHits = (lower.match(enMarkers) || []).length;
    return enHits > idHits ? 'en' : 'id';
  }

  function normalizeText(rawText) {
    const cleaned = String(rawText || '').trim().replace(/\s+/g, ' ');
    const tokens = cleaned.split(' ');
    let typoCount = 0;

    const normalizedTokens = tokens.map((tok) => {
      const match = tok.match(/^([^a-zA-Z0-9]*)([a-zA-Z0-9]+)([^a-zA-Z0-9]*)$/);
      if (!match) return tok;
      const [, prefix, core, suffix] = match;
      const lowerCore = core.toLowerCase();
      if (SLANG_MAP[lowerCore]) {
        typoCount++;
        return `${prefix}${SLANG_MAP[lowerCore]}${suffix}`;
      }
      return tok;
    });

    return {
      raw: cleaned,
      normalized: normalizedTokens.join(' '),
      typoCount
    };
  }

  function extractUserNameIntro(text) {
    const cleaned = text.trim();
    const match = cleaned.match(
      /^(?:halo|hai|hi|hello|hey|p|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue)\s+(?:adalah\s+)?|(?:saya|aku|gw|gue|i'm|i\s+am|my\s+name\s+is)\s+)([a-zA-Z0-9_]{2,24})(?:[.!?\s]*)$/i
    );
    if (!match) return null;

    const candidate = match[1].trim();
    const forbidden = new Set([
      'mau', 'ingin', 'lagi', 'sedang', 'tanya', 'nanya', 'butuh', 'perlu',
      'bisa', 'gak', 'ga', 'tidak', 'suka', 'benci', 'bingung', 'bosan',
      'capek', 'lapar', 'ngantuk', 'stres', 'senang', 'sedih', 'marah',
      'disini', 'sini', 'baru', 'lama', 'cuman', 'cuma', 'hanya', 'bro'
    ]);
    if (forbidden.has(candidate.toLowerCase())) return null;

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
    const lang = detectLanguage(rawMessage);
    const norm = normalizeText(rawMessage);
    const rawLower = norm.raw.toLowerCase();

    let intent = 'general';
    const entities = {};

    // 1. Perkenalan nama ("halo aku azka", "nama saya azka")
    const introName = extractUserNameIntro(norm.raw);
    if (introName) {
      intent = 'user_intro';
      entities.userName = introName;
    }
    // 2. Tanya nama sendiri ("siapa nama aku", "aku siapa", "kamu ingat namaku")
    else if (
      /\b(siapa\s+nama\s+(?:saya|aku|gw|gue)|nama\s+(?:saya|aku|gw|gue)\s+siapa|(?:saya|aku|gw|gue)\s+siapa|ingat\s+nama\s+(?:saya|aku|ku)|who\s+am\s+i|what\s+is\s+my\s+name)\b/i.test(
        rawLower
      )
    ) {
      intent = 'ask_user_name';
    }
    // 3. Koreksi dari User
    else if (
      /^(salah|bukan|keliru|wrong|incorrect|no,)/i.test(rawLower) ||
      /\b(harusnya|seharusnya|yang benar|maksudku|maksud saya|actually)\b/i.test(rawLower)
    ) {
      intent = 'correction';
    }
    // 4. Perintah Simpan Memori
    else if (
      /^(ingat|catat|simpan|hafalkan|remember|note that|save fact)/i.test(rawLower) ||
      /\b(ingat bahwa|tolong ingat|jangan lupa)\b/i.test(rawLower)
    ) {
      intent = 'memory_store';
    }
    // 5. Cek Daftar Memori
    else if (
      /\b(apa yang kamu ingat|cek memori|daftar memori|what do you remember|memory list)\b/i.test(rawLower)
    ) {
      intent = 'memory_recall';
    }
    // 6. Matematika
    else if (extractMathExpression(rawMessage) !== null) {
      intent = 'math';
      entities.mathExpression = extractMathExpression(rawMessage);
    }
    // 7. Coding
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
    }
    // 8. Analisis Workspace / File
    else if (
      options.isWorkspace &&
      /\b(file|folder|workspace|struktur|project|proyek|isi|baca|analisis|cek file)\b/i.test(rawLower)
    ) {
      intent = 'workspace_analysis';
    }
    // 9. Sapaan & Tanya Identitas / Kabar
    else if (
      /^(halo|hai|hi|hello|hey|pagi|siang|sore|malam|p|yo|bro|tes|test|apa kabar|gimana kabar|siapa kamu|kamu siapa|who are you)\b/i.test(
        rawLower
      )
    ) {
      intent = 'greeting_identity';
    }

    return {
      lang,
      raw: norm.raw,
      normalized: norm.normalized,
      typoCount: norm.typoCount,
      intent,
      entities,
      timestamp: Date.now()
    };
  }

  return {
    analyze,
    extractMathExpression,
    normalizeText
  };
})();
