/**
 * ModuleLocal 1.0 — File 1: Message Reader & Intent Scoring Engine
 * Uses Indonesian/English clitic normalization, Levenshtein typo tolerance,
 * and weighted n-gram/keyword scoring to understand everyday conversation.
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
    gabut: 'bosan',
    ngapain: 'sedang apa',
    apaan: 'apa',
    siap: 'siapa'
  };

  // Kamus topik percakapan sehari-hari untuk algoritma scoring
  const INTENT_DATASET = [
    {
      intent: 'ask_user_name',
      weight: 1.25,
      phrases: [
        'siapa nama saya',
        'nama saya siapa',
        'saya siapa',
        'ingat nama saya',
        'tahu nama saya',
        'kenal saya tidak',
        'who am i',
        'what is my name'
      ],
      keywords: ['siapa', 'nama', 'ingat', 'kenal', 'saya']
    },
    {
      intent: 'affection_compliment',
      weight: 1.15,
      phrases: [
        'saya suka kamu',
        'suka sama kamu',
        'sayang kamu',
        'kamu keren',
        'kamu pintar',
        'kamu cerdas',
        'kamu hebat',
        'kamu asik',
        'kamu baik',
        'kamu membantu banget',
        'i like you',
        'you are smart',
        'you are cool'
      ],
      keywords: ['suka', 'sayang', 'keren', 'pintar', 'cerdas', 'hebat', 'asik', 'mantap', 'bagus', 'kamu']
    },
    {
      intent: 'thanks_appreciation',
      weight: 1.1,
      phrases: [
        'terima kasih',
        'makasih ya',
        'makasih bro',
        'thanks bro',
        'thank you',
        'sip mantap',
        'oke siap'
      ],
      keywords: ['terima', 'kasih', 'thanks', 'mantap', 'oke', 'siap']
    },
    {
      intent: 'ask_ai_capabilities',
      weight: 1.15,
      phrases: [
        'kamu bisa apa',
        'bisa bantu apa',
        'fitur kamu apa',
        'apa kelebihan kamu',
        'cara pakai kamu',
        'what can you do'
      ],
      keywords: ['bisa', 'bantu', 'fitur', 'fungsi', 'kegunaan', 'kamu']
    },
    {
      intent: 'ask_ai_status',
      weight: 1.1,
      phrases: [
        'sedang apa',
        'lagi ngapain',
        'kamu lagi apa',
        'sudah makan',
        'kamu capek',
        'kamu tidur',
        'what are you doing'
      ],
      keywords: ['sedang', 'lagi', 'makan', 'capek', 'tidur', 'sibuk', 'kamu']
    },
    {
      intent: 'bored_entertainment',
      weight: 1.1,
      phrases: [
        'saya bosan',
        'lagi bosan',
        'kasih tebak tebakan',
        'tebak tebakan',
        'cerita lucu',
        'kasih jokes',
        'hibur saya',
        'i am bored',
        'tell me a joke'
      ],
      keywords: ['bosan', 'gabut', 'tebakan', 'lucu', 'jokes', 'hibur', 'canda']
    },
    {
      intent: 'farewell',
      weight: 1.1,
      phrases: [
        'sampai jumpa',
        'dadah',
        'bye bye',
        'saya tidur dulu',
        'mau tidur',
        'off dulu',
        'pamit dulu',
        'good night',
        'goodbye'
      ],
      keywords: ['dadah', 'bye', 'jumpa', 'pamit', 'tidur']
    },
    {
      intent: 'greeting_identity',
      weight: 1.05,
      phrases: [
        'halo',
        'hai',
        'apa kabar',
        'bagaimana kabar',
        'siapa kamu',
        'kamu siapa',
        'selamat pagi',
        'selamat siang',
        'selamat sore',
        'selamat malam',
        'hello',
        'how are you',
        'who are you'
      ],
      keywords: ['halo', 'hai', 'hello', 'kabar', 'pagi', 'siang', 'sore', 'malam', 'siapa', 'kamu']
    }
  ];

  function detectLanguage(text) {
    const lower = text.toLowerCase();
    const idMarkers = /\b(apa|siapa|dimana|kapan|kenapa|mengapa|gimana|bagaimana|berapa|tolong|buatkan|jelaskan|hitung|saya|aku|gw|gue|kamu|lu|lo|yang|dan|untuk|dengan|dari|tidak|gak|ga|bisa|ini|itu|salah|ingat|halo|hai|suka|nama)\b/g;
    const enMarkers = /\b(what|who|where|when|why|how|please|create|explain|calculate|you|the|and|for|with|from|not|can|this|that|wrong|remember|hello|hi|like|name)\b/g;

    const idHits = (lower.match(idMarkers) || []).length;
    const enHits = (lower.match(enMarkers) || []).length;
    return enHits > idHits ? 'en' : 'id';
  }

  function expandClitics(word) {
    // Pisahkan imbuhan kepemilikan -ku / -mu pada kata benda umum
    const cliticMatch = word.match(/^(nama|rumah|game|hobi|teman|umur|kelas|kota|warna|makanan|minuman|project|proyek|kode|hp|laptop)(ku|mu)$/i);
    if (cliticMatch) {
      const root = cliticMatch[1].toLowerCase();
      const owner = cliticMatch[2].toLowerCase() === 'ku' ? 'saya' : 'kamu';
      return `${root} ${owner}`;
    }
    return word;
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

      const expanded = expandClitics(lowerCore);
      if (expanded !== lowerCore) {
        typoCount++;
        return `${prefix}${expanded}${suffix}`;
      }

      if (SLANG_MAP[lowerCore]) {
        typoCount++;
        return `${prefix}${SLANG_MAP[lowerCore]}${suffix}`;
      }
      return `${prefix}${lowerCore}${suffix}`;
    });

    const normalized = normalizedTokens
      .join(' ')
      .replace(/[?!.,]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return {
      raw: cleaned,
      normalized,
      typoCount
    };
  }

  // Algoritma Levenshtein Distance untuk toleransi salah ketik
  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;

    const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i]);
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        const cost = b[i - 1] === a[j - 1] ? 0 : 1;
        matrix[i][j] = Math.min(
          matrix[i - 1][j] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j - 1] + cost
        );
      }
    }
    return matrix[b.length][a.length];
  }

  function wordSimilarity(w1, w2) {
    if (w1 === w2) return 1;
    const maxLen = Math.max(w1.length, w2.length);
    if (maxLen < 4) return 0;
    const dist = levenshtein(w1, w2);
    return dist <= 1 ? 0.85 : 0;
  }

  // Algoritma Pembobotan Intent (Phrase + Keyword + Fuzzy Similarity)
  function scoreConversationalIntent(normalizedText) {
    const inputWords = normalizedText.split(' ').filter(Boolean);
    if (inputWords.length === 0) return { intent: 'general', score: 0 };

    let bestIntent = 'general';
    let bestScore = 0;

    for (const entry of INTENT_DATASET) {
      let phraseScore = 0;

      for (const phrase of entry.phrases) {
        if (normalizedText === phrase) {
          phraseScore = Math.max(phraseScore, 1.0);
        } else if (normalizedText.includes(phrase)) {
          phraseScore = Math.max(phraseScore, 0.85);
        } else {
          const pWords = phrase.split(' ');
          let matched = 0;
          for (const pw of pWords) {
            let bestWordMatch = 0;
            for (const iw of inputWords) {
              bestWordMatch = Math.max(bestWordMatch, wordSimilarity(pw, iw));
            }
            matched += bestWordMatch;
          }
          const coverage = matched / pWords.length;
          if (coverage >= 0.65) {
            phraseScore = Math.max(phraseScore, coverage * 0.8);
          }
        }
      }

      let keywordHits = 0;
      for (const kw of entry.keywords) {
        for (const iw of inputWords) {
          if (wordSimilarity(kw, iw) >= 0.85) {
            keywordHits++;
            break;
          }
        }
      }
      const keywordRatio = entry.keywords.length > 0 ? keywordHits / entry.keywords.length : 0;

      const totalScore = (phraseScore * 0.72 + keywordRatio * 0.28) * entry.weight;

      if (totalScore > bestScore) {
        bestScore = totalScore;
        bestIntent = entry.intent;
      }
    }

    // Ambang batas kepercayaan minimal 0.42 agar tidak salah tebak
    if (bestScore < 0.42) {
      return { intent: 'general', score: bestScore };
    }

    return { intent: bestIntent, score: Number(bestScore.toFixed(3)) };
  }

  function extractUserNameIntro(rawText) {
    const cleaned = rawText.trim();
    const match = cleaned.match(
      /^(?:halo|hai|hi|hello|hey|p|pagi|siang|sore|malam)?[,\s!]*(?:nama\s+(?:saya|aku|gw|gue|ku)\s+(?:adalah\s+)?|namaku\s+(?:adalah\s+)?|panggil\s+(?:saya|aku|gw|gue)\s+|(?:saya|aku|gw|gue|i'm|i\s+am|my\s+name\s+is)\s+)([a-zA-Z0-9_]{2,24})(?:[.!?\s]*)$/i
    );
    if (!match) return null;

    const candidate = match[1].trim();
    const forbidden = new Set([
      'mau', 'ingin', 'lagi', 'sedang', 'tanya', 'nanya', 'butuh', 'perlu',
      'bisa', 'gak', 'ga', 'tidak', 'suka', 'benci', 'bingung', 'bosan',
      'capek', 'lapar', 'ngantuk', 'stres', 'senang', 'sedih', 'marah',
      'disini', 'sini', 'baru', 'lama', 'cuman', 'cuma', 'hanya', 'bro',
      'siapa', 'apa', 'gabut', 'tidur', 'makan', 'main', 'belajar'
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
    const normLower = norm.normalized.toLowerCase();

    let intent = 'general';
    const entities = {};

    // 1. Perkenalan nama ("halo aku azka", "namaku azka", "panggil aku azka")
    const introName = extractUserNameIntro(norm.raw);
    if (introName) {
      intent = 'user_intro';
      entities.userName = introName;
    }
    // 2. Koreksi dari User
    else if (
      /^(salah|bukan|keliru|wrong|incorrect|no,)/i.test(rawLower) ||
      /\b(harusnya|seharusnya|yang benar|maksudku|maksud saya|actually)\b/i.test(rawLower)
    ) {
      intent = 'correction';
    }
    // 3. Perintah Simpan Memori
    else if (
      /^(ingat|catat|simpan|hafalkan|remember|note that|save fact)/i.test(rawLower) ||
      /\b(ingat bahwa|tolong ingat|jangan lupa)\b/i.test(rawLower)
    ) {
      intent = 'memory_store';
    }
    // 4. Cek Daftar Memori
    else if (
      /\b(apa yang kamu ingat|cek memori|daftar memori|what do you remember|memory list)\b/i.test(rawLower)
    ) {
      intent = 'memory_recall';
    }
    // 5. Matematika
    else if (extractMathExpression(rawMessage) !== null) {
      intent = 'math';
      entities.mathExpression = extractMathExpression(rawMessage);
    }
    // 6. Coding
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
    // 7. Analisis Workspace / File
    else if (
      options.isWorkspace &&
      /\b(file|folder|workspace|struktur|project|proyek|isi|baca|analisis|cek file)\b/i.test(rawLower)
    ) {
      intent = 'workspace_analysis';
    }
    // 8. Algoritma Scoring untuk Percakapan Sehari-hari
    else {
      const scored = scoreConversationalIntent(normLower);
      intent = scored.intent;
      entities.confidence = scored.score;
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
    normalizeText,
    scoreConversationalIntent
  };
})();
