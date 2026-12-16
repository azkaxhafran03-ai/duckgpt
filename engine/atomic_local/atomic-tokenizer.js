/**
 * AtomicLocal 1.0 — File 1/7: Multi-Clause Tokenizer & Entity Extractor
 * Memecah kalimat majemuk, mengoreksi slang/typo umum, & mengekstrak entitas terstruktur.
 */

const AtomicTokenizer = (() => {
  'use strict';

  const SLANG_DICT = {
    yg: 'yang', dg: 'dengan', dgn: 'dengan', dr: 'dari', utk: 'untuk', u: 'untuk',
    gw: 'saya', gue: 'saya', aku: 'saya', ku: 'saya', lu: 'kamu', lo: 'kamu',
    gmn: 'bagaimana', gimana: 'bagaimana', knp: 'kenapa', brp: 'berapa',
    ga: 'tidak', gak: 'tidak', nggak: 'tidak', gk: 'tidak', tdk: 'tidak',
    sdh: 'sudah', udh: 'sudah', blm: 'belum', bs: 'bisa', krn: 'karena',
    tp: 'tapi', sm: 'sama', aja: 'saja', jg: 'juga', klo: 'kalau', kalo: 'kalau',
    bgt: 'banget', skrg: 'sekarang', trs: 'terus', jd: 'jadi', bosen: 'bosan',
    emg: 'memang', kek: 'seperti', kayak: 'seperti', org: 'orang', dpt: 'dapat',
    bikin: 'buat', bikinin: 'buatkan', buatin: 'buatkan', itung: 'hitung',
    itungin: 'hitungkan', jelasin: 'jelaskan', bandingin: 'bandingkan',
    ubahin: 'ubahkan', gantiin: 'gantikan', kasih: 'beri', tau: 'tahu'
  };

  const STOPWORDS = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'dengan', 'pada',
    'adalah', 'saya', 'kamu', 'dia', 'kita', 'mereka', 'ada', 'bisa', 'akan',
    'juga', 'sudah', 'lagi', 'saja', 'nih', 'sih', 'dong', 'deh', 'ya', 'kok',
    'kan', 'kalau', 'tapi', 'atau', 'karena', 'jadi', 'mau', 'coba', 'tolong',
    'lalu', 'kemudian', 'sekalian', 'terus', 'setelah'
  ]);

  function normalizeString(raw) {
    const cleaned = String(raw || '')
      .toLowerCase()
      .replace(/[“”"]/g, '"')
      .replace(/[‘’']/g, "'")
      .replace(/[^\w\s<>+\-*/%^=().,:?°]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const words = cleaned.split(' ').filter(Boolean);
    const normalizedWords = [];

    for (const w of words) {
      const bare = w.replace(/^[.,:?!]+|[.,:?!]+$/g, '');
      if (SLANG_DICT[bare]) {
        normalizedWords.push(...SLANG_DICT[bare].split(' '));
      } else if (bare) {
        normalizedWords.push(bare);
      }
    }
    return normalizedWords;
  }

  // Memecah perintah majemuk menjadi beberapa klausa berurutan
  // Contoh: "Hitung 15% dari 240000 lalu buatkan kalkulator diskonnya" -> 2 klausa
  function splitClauses(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return [];

    // Jangan pecah jika di dalam tanda kutip atau ekspresi matematika murni
    const parts = text
      .split(/\s*(?:\b(?:lalu|kemudian|habis\s+itu|setelah\s+itu|terus|sekalian|dan\s+juga|serta)\b|;|\n+)\s*/i)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    return parts.length > 0 ? parts : [text];
  }

  // Ekstraksi entitas terstruktur: angka, mata uang, satuan, persamaan, daftar item, & warna
  function extractEntities(rawText, tokens) {
    const raw = String(rawText || '');

    // 1. Angka & Format Ribuan Indonesia (misal 240.000 -> 240000)
    const rawNumbers = [];
    const numMatches = raw.match(/(?:-?\d{1,3}(?:\.\d{3})+|-?\d+(?:,\d+)?)/g) || [];
    for (const nStr of numMatches) {
      const cleanNum = nStr.includes('.') && !nStr.includes(',')
        ? parseFloat(nStr.replace(/\./g, ''))
        : parseFloat(nStr.replace(/\./g, '').replace(',', '.'));
      if (!Number.isNaN(cleanNum)) rawNumbers.push(cleanNum);
    }

    // 2. Satuan (suhu, panjang, berat, waktu, data digital)
    const unitMatches = [];
    const unitRegex = /(-?\d+(?:[.,]\d+)?)\s*(celcius|celsius|fahrenheit|kelvin|km|meter|m|cm|mm|kg|gram|g|mg|jam|menit|detik|hari|gb|mb|kb|tb|byte)\b/gi;
    let uMatch;
    while ((uMatch = unitRegex.exec(raw)) !== null) {
      unitMatches.push({
        value: parseFloat(uMatch[1].replace(',', '.')),
        unit: uMatch[2].toLowerCase()
      });
    }

    // 3. Persamaan Aljabar (misal: "2x + 5 = 17" atau "3x - 4 = 11")
    const algebraMatch = raw.match(/([+-]?\s*\d*\s*[a-zA-Z]\s*(?:[+-]\s*\d+(?:\.\d+)?)?\s*=\s*[+-]?\s*\d+(?:\.\d+)?)/);
    const equation = algebraMatch ? algebraMatch[1].replace(/\s+/g, '') : null;

    // 4. Ekspresi Aritmatika / Persentase
    let mathExpr = null;
    if (!/\b(angka|nomor|rentang|range|generator|acak|random)\b/i.test(raw)) {
      const normExpr = raw
        .toLowerCase()
        .replace(/(\d{1,3})(?:\.(\d{3}))+/g, (_, a, b) => a + b)
        .replace(/,/g, '.')
        .replace(/\b(dikali|kali|x|×)\b/g, '*')
        .replace(/\b(dibagi|bagi|÷|:)\b/g, '/')
        .replace(/\b(ditambah|tambah)\b/g, '+')
        .replace(/\b(dikurangi|kurang)\b/g, '-')
        .replace(/\b(pangkat)\b/g, '**')
        .replace(/\^/g, '**');

      const pct = normExpr.match(/(\d+(?:\.\d+)?)\s*%\s*(?:dari|of|\*)\s*(\d+(?:\.\d+)?)/);
      const sqrt = normExpr.match(/(?:akar|sqrt)\s*\(?\s*(\d+(?:\.\d+)?)\s*\)?/);
      const arith = normExpr.match(/(\(?\s*-?\d+(?:\.\d+)?\s*\)?(?:\s*(?:\*\*|\*|\/|\+|\-|%)\s*\(?\s*-?\d+(?:\.\d+)?\s*\)?)+)/);

      if (pct) mathExpr = `(${pct[1]}/100)*${pct[2]}`;
      else if (sqrt) mathExpr = `Math.sqrt(${sqrt[1]})`;
      else if (arith && !equation) mathExpr = arith[1].replace(/\s+/g, '');
    }

    // 5. Rentang Angka (misal: "1 sampai 100" atau "9-12")
    let numberRange = null;
    const rangeMatch = raw.match(/(-?\d+)\s*(?:sampai|hingga|sd|s\/d|-|to)\s*(-?\d+)/i);
    if (rangeMatch && !mathExpr && !equation) {
      numberRange = {
        min: parseInt(rangeMatch[1], 10),
        max: parseInt(rangeMatch[2], 10)
      };
    }

    // 6. Kata Kunci Inti
    const keywords = tokens.filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));

    return {
      numbers: rawNumbers,
      units: unitMatches,
      equation,
      mathExpr,
      numberRange,
      keywords
    };
  }

  // Resolusi referensi konteks dari riwayat chat (jika user memakai kata ganti: "itu", "tadi", "lanjutkan")
  function resolveContextAnchor(tokens, keywords, history = [], maxLookback = 6) {
    const hasPronounRef = tokens.some((t) =>
      ['itu', 'tadi', 'tersebut', 'sebelumnya', 'lanjutkan', 'lanjut', 'ubah', 'ganti', 'modif'].includes(t)
    );

    if (keywords.length > 0 && !hasPronounRef) {
      return { topic: keywords.slice(0, 5).join(' '), inherited: false };
    }

    const recentMsgs = history.slice(-maxLookback).reverse();
    for (const m of recentMsgs) {
      if (m.role !== 'user') continue;
      const prevTokens = normalizeString(m.content);
      const prevKeys = prevTokens.filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
      if (prevKeys.length > 0) {
        const merged = Array.from(new Set([...prevKeys.slice(0, 4), ...keywords.slice(0, 3)]));
        return { topic: merged.join(' '), inherited: true };
      }
    }

    return { topic: keywords.join(' '), inherited: false };
  }

  function analyze(rawPrompt, options = {}) {
    const raw = String(rawPrompt || '').trim();
    const history = Array.isArray(options.history) ? options.history : [];
    const thinkingLevel = options.thinkingLevel || 'Medium';
    const lookback = thinkingLevel === 'Low' ? 2 : thinkingLevel === 'Medium' ? 6 : thinkingLevel === 'Hard' ? 12 : 20;

    const clauses = splitClauses(raw);
    const parsedClauses = clauses.map((clauseText, idx) => {
      const tokens = normalizeString(clauseText);
      const entities = extractEntities(clauseText, tokens);
      return {
        index: idx,
        raw: clauseText,
        tokens,
        normalized: tokens.join(' '),
        entities
      };
    });

    const fullTokens = normalizeString(raw);
    const fullEntities = extractEntities(raw, fullTokens);
    const contextAnchor = resolveContextAnchor(fullTokens, fullEntities.keywords, history, lookback);

    return {
      raw,
      normalized: fullTokens.join(' '),
      tokens: fullTokens,
      clauses: parsedClauses,
      entities: fullEntities,
      contextAnchor,
      thinkingLevel
    };
  }

  return {
    analyze,
    normalizeString
  };
})();
