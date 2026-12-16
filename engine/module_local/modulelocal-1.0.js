/**
 * DuckGPT — ModuleLocal 1.0 (Neural-Inspired Semantic & Direct Generative NLG Engine)
 * Arsitektur: Morphological Stemmer -> 128D Semantic Vectorizer -> Softmax Intent Classifier
 *             -> Silent Cognitive Reasoner & Reader -> Spreading Activation Graph -> Direct NLG
 */
const ModuleLocalEngine = (() => {
  'use strict';

  const MODEL_NAME = 'ModuleLocal 1.0';
  const VECTOR_DIM = 128;

  /* =========================================================================
   * 1. INDONESIAN MORPHOLOGICAL NORMALIZER & STEMMER
   * ========================================================================= */
  const SLANG_LEXICON = {
    gak: 'tidak', nggak: 'tidak', ga: 'tidak', gk: 'tidak', kagak: 'tidak',
    gimana: 'bagaimana', gmn: 'bagaimana', gmna: 'bagaimana',
    bikin: 'buat', bikinin: 'buat', ngebuat: 'buat',
    yg: 'yang', dgn: 'dengan', utk: 'untuk', u: 'untuk',
    aja: 'saja', aj: 'saja', doang: 'saja',
    kalo: 'kalau', klo: 'kalau', kl: 'kalau',
    bgt: 'sangat', banget: 'sangat', beneran: 'sungguh',
    tau: 'tahu', tw: 'tahu', ngerti: 'paham',
    pake: 'pakai', makai: 'pakai', dipake: 'pakai',
    udh: 'sudah', udah: 'sudah', sdah: 'sudah',
    blm: 'belum', blom: 'belum',
    knp: 'mengapa', kenapa: 'mengapa', ngapain: 'mengapa',
    apaan: 'apa', ap: 'apa',
    trs: 'terus', trus: 'terus',
    jd: 'jadi', jdi: 'jadi',
    krn: 'karena', karna: 'karena', soalnya: 'karena',
    tp: 'tapi', tpi: 'tetapi',
    emg: 'memang', emang: 'memang',
    bs: 'bisa', dpt: 'dapat',
    dr: 'dari', drpd: 'daripada',
    sm: 'sama', ama: 'sama',
    org: 'orang', orng: 'orang',
    skrg: 'sekarang', skg: 'sekarang',
    bsk: 'besok', kmrn: 'kemarin',
    tolong: 'bantu', bantuin: 'bantu', plis: 'bantu',
    jelasin: 'jelaskan', terangin: 'jelaskan', maksudnya: 'maksud',
    bedanya: 'beda', perbedaannya: 'beda', bandingin: 'banding',
    hitungin: 'hitung', berapakah: 'berapa', brp: 'berapa',
    contohnya: 'contoh', misal: 'contoh', misalnya: 'contoh',
    terenak: 'enak', terbaik: 'baik', terpopuler: 'populer', tercepat: 'cepat'
  };

  const STOPWORDS = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'pada', 'dengan',
    'adalah', 'atau', 'juga', 'dalam', 'akan', 'ada', 'bisa', 'saya', 'aku',
    'kamu', 'lu', 'lo', 'gua', 'gw', 'bro', 'wok', 'dong', 'sih', 'nih', 'deh',
    'kok', 'ya', 'yah', 'kah', 'lah', 'pun', 'sebagai', 'oleh', 'secara', 'bagi'
  ]);

  function stemIndonesianWord(word) {
    let w = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w.length <= 3) return w;
    if (SLANG_LEXICON[w]) w = SLANG_LEXICON[w];

    w = w.replace(/(lah|kah|tah|pun)$/, '');
    w = w.replace(/(ku|mu|nya)$/, '');

    if (w.length > 5) {
      w = w.replace(/(kan|an|i)$/, '');
    }

    if (w.length > 5) {
      if (/^(meng|meny)/.test(w)) w = w.replace(/^(meng|meny)/, '');
      else if (/^(mem|men|mer)/.test(w)) w = w.replace(/^(mem|men|mer)/, '');
      else if (/^(peng|peny)/.test(w)) w = w.replace(/^(peng|peny)/, '');
      else if (/^(pem|pen|per)/.test(w)) w = w.replace(/^(pem|pen|per)/, '');
      else if (/^(ber|ter|di|ke|se)/.test(w)) w = w.replace(/^(ber|ter|di|ke|se)/, '');
    }

    return w.length >= 2 ? w : word;
  }

  function tokenize(text) {
    const rawTokens = String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s+\-*/^().=]/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);

    const normalized = [];
    const lemmas = [];
    const contentLemmas = [];

    for (const tok of rawTokens) {
      const mapped = SLANG_LEXICON[tok] || tok;
      const lemma = stemIndonesianWord(mapped);
      normalized.push(mapped);
      lemmas.push(lemma);
      if (!STOPWORDS.has(mapped) && !STOPWORDS.has(lemma) && lemma.length > 1) {
        contentLemmas.push(lemma);
      }
    }

    return { rawTokens, normalized, lemmas, contentLemmas };
  }

  /* =========================================================================
   * 2. 128-DIMENSIONAL DISTRIBUTIONAL SEMANTIC VECTORIZER
   * ========================================================================= */
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function projectFeatureToVector(vec, feature, weight) {
    let seed = hashSeed(feature);
    for (let k = 0; k < 6; k++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const idx = seed & (VECTOR_DIM - 1);
      const sign = (seed & 0x80000000) ? -1 : 1;
      vec[idx] += sign * weight;
    }
  }

  function embedText(text) {
    const vec = new Float32Array(VECTOR_DIM);
    const { lemmas, contentLemmas } = tokenize(text);

    for (let i = 0; i < contentLemmas.length; i++) {
      const lemma = contentLemmas[i];
      projectFeatureToVector(vec, `L:${lemma}`, 1.6);

      const padded = `^${lemma}$`;
      for (let c = 0; c <= padded.length - 3; c++) {
        projectFeatureToVector(vec, `C3:${padded.slice(c, c + 3)}`, 0.45);
      }
    }

    for (let i = 0; i < lemmas.length - 1; i++) {
      projectFeatureToVector(vec, `B:${lemmas[i]}_${lemmas[i + 1]}`, 1.1);
    }

    let norm = 0;
    for (let i = 0; i < VECTOR_DIM; i++) norm += vec[i] * vec[i];
    norm = Math.sqrt(norm) || 1;
    for (let i = 0; i < VECTOR_DIM; i++) vec[i] /= norm;

    return vec;
  }

  function cosineSimilarity(vecA, vecB) {
    let dot = 0;
    for (let i = 0; i < VECTOR_DIM; i++) {
      dot += vecA[i] * vecB[i];
    }
    return dot;
  }

  /* =========================================================================
   * 3. PROBABILISTIC SOFTMAX INTENT & DIALOGUE ACT CLASSIFIER
   * ========================================================================= */
  const INTENT_PROTOTYPES = {
    GREETING: [
      'halo hai selamat pagi siang sore malam apa kabar bro',
      'tes ping cek apakah kamu aktif siap membantu'
    ],
    LIST_RANKING: [
      'top daftar rekomendasi urutan peringkat makanan minuman film game buku tempat wisata terbaik terenak terpopuler',
      'sebutkan berikan macam jenis contoh terbaik pilihan populer di dunia indonesia'
    ],
    DEFINITION_QA: [
      'apa itu pengertian definisi arti maksud konsep dari suatu istilah',
      'jelaskan tentang siapa itu fungsi utama kegunaan dan peran'
    ],
    HOW_TO_PROCEDURE: [
      'bagaimana cara langkah tutorial panduan membuat membangun mengatur memasak',
      'proses tahapan strategi tips agar berhasil melakukan sesuatu'
    ],
    REASONING_ANALYSIS: [
      'mengapa kenapa penyebab alasan dampak akibat analisis masalah error gagal',
      'faktor yang mempengaruhi solusi mengatasi kendala bug'
    ],
    COMPARISON: [
      'perbedaan beda perbandingan kelebihan kekurangan antara dua hal vs lebih baik mana',
      'kapan sebaiknya memilih salah satu dibandingkan yang lain'
    ],
    CODING_ASSIST: [
      'kode program script fungsi algoritma javascript html css python api database',
      'debug sintaks variabel array object class asynchronous promise'
    ],
    MATH_LOGIC: [
      'hitung berapa hasil jumlah kali bagi tambah kurang persen rata rata rumus',
      'kalkulasi angka matematika logika probabilitas statistik'
    ],
    MEMORY_RECALL: [
      'ingat catatan memori sebelumnya tadi apa yang sudah kita bahas simpan',
      'riwayat konteks proyek workspace nama pengguna preferensi'
    ]
  };

  const PROTOTYPE_VECTORS = {};
  for (const [intent, samples] of Object.entries(INTENT_PROTOTYPES)) {
    const acc = new Float32Array(VECTOR_DIM);
    for (const s of samples) {
      const v = embedText(s);
      for (let i = 0; i < VECTOR_DIM; i++) acc[i] += v[i];
    }
    let n = 0;
    for (let i = 0; i < VECTOR_DIM; i++) n += acc[i] * acc[i];
    n = Math.sqrt(n) || 1;
    for (let i = 0; i < VECTOR_DIM; i++) acc[i] /= n;
    PROTOTYPE_VECTORS[intent] = acc;
  }

  function classifyIntent(promptText, queryVec, tokens) {
    const logits = {};
    const textLower = promptText.toLowerCase();

    for (const [intent, protoVec] of Object.entries(PROTOTYPE_VECTORS)) {
      let score = cosineSimilarity(queryVec, protoVec) * 4.2;

      if (intent === 'LIST_RANKING' && /\b(top\s*\d+|daftar|rekomendasi|peringkat|terbaik|terenak|terpopuler|sebutkan\s*\d+)\b/.test(textLower)) score += 3.1;
      if (intent === 'MATH_LOGIC' && /\d+\s*[\+\-\*\/x×÷%^]\s*\d+/.test(textLower)) score += 3.2;
      if (intent === 'CODING_ASSIST' && /[`{};()=>]|function|const|let|var|html|css|js|sql|api/.test(textLower)) score += 2.6;
      if (intent === 'COMPARISON' && /\b(vs|versus|banding|beda|perbedaan|pilih mana)\b/.test(textLower)) score += 2.4;
      if (intent === 'HOW_TO_PROCEDURE' && /\b(bagaimana|cara|langkah|tutorial|panduan|buat)\b/.test(textLower)) score += 2.1;
      if (intent === 'REASONING_ANALYSIS' && /\b(mengapa|kenapa|penyebab|solusi|error|gagal|masalah|analisis)\b/.test(textLower)) score += 2.1;
      if (intent === 'DEFINITION_QA' && /\b(apa itu|pengertian|definisi|jelaskan|siapa)\b/.test(textLower)) score += 1.9;
      if (intent === 'GREETING' && tokens.contentLemmas.length <= 2 && /\b(halo|hai|hi|pagi|siang|sore|malam|tes|ping)\b/.test(textLower)) score += 2.9;

      logits[intent] = score;
    }

    const maxLogit = Math.max(...Object.values(logits));
    let sumExp = 0;
    const probs = {};
    for (const [k, v] of Object.entries(logits)) {
      const e = Math.exp(v - maxLogit);
      probs[k] = e;
      sumExp += e;
    }
    for (const k of Object.keys(probs)) {
      probs[k] /= sumExp;
    }

    const ranked = Object.entries(probs).sort((a, b) => b[1] - a[1]);
    return {
      primary: ranked[0][0],
      confidence: ranked[0][1],
      secondary: ranked[1][0],
      distribution: probs
    };
  }

  /* =========================================================================
   * 4. SAFE SYMBOLIC MATH EVALUATOR
   * ========================================================================= */
  function evaluateMathExpression(text) {
    const cleaned = text
      .toLowerCase()
      .replace(/(\d+)\s*%/g, '($1/100)')
      .replace(/[x×]/g, '*')
      .replace(/[÷:]/g, '/')
      .replace(/\^/g, '**');

    const exprMatch = cleaned.match(/[\d().]+(?:\s*(?:\*\*|[\+\-\*\/])\s*[\d().]+)+/);
    if (!exprMatch) return null;

    const expr = exprMatch[0].trim();
    if (!/^[\d\s+\-*/().]+$/.test(expr)) return null;

    try {
      const val = Function(`"use strict"; return (${expr});`)();
      if (typeof val === 'number' && Number.isFinite(val)) {
        return {
          expression: expr,
          value: Number.isInteger(val) ? val : Number(val.toFixed(6))
        };
      }
    } catch (_) {
      return null;
    }
    return null;
  }

  /* =========================================================================
   * 5. ASSOCIATIVE KNOWLEDGE GRAPH & SPREADING ACTIVATION
   * ========================================================================= */
  const BUILTIN_DOMAIN_KNOWLEDGE = [
    {
      topic: 'Top Makanan Terenak Dunia & Nusantara',
      tags: ['makanan', 'kuliner', 'terenak', 'terbaik', 'top', 'masakan', 'hidangan', 'lezat'],
      content: 'Daftar kuliner paling diakui kelezatannya secara global dan Nusantara.',
      items: [
        '**Rendang (Indonesia)** — Daging sapi yang dimasak perlahan dengan santan dan rempah-rempah kaya hingga meresap dan karamelisasi.',
        '**Nasi Goreng (Indonesia)** — Nasi tumis berbumbu bawang, kecap manis, dan terasi dengan aroma *smoky* khas wajan panas.',
        '**Sate Ayam / Kambing (Indonesia)** — Potongan daging tusuk panggang arang dengan bumbu kacang gurih atau kecap pedas.',
        '**Ramen (Jepang)** — Mi gandum kenyal dalam kaldu kaya umami (*tonkotsu*, *shoyu*, atau *miso*) dengan *chashu* dan telur setengah matang.',
        '**Sushi (Jepang)** — Nasi cuka pulen berpadu ikan segar berkualitas tinggi (*salmon*, *tuna*, *otoro*) yang seimbang rasanya.',
        '**Pizza Neapolitan (Italia)** — Adonan tipis bertepi empuk dipanggang cepat dengan saus tomat San Marzano, mozzarella segar, dan daun basil.',
        '**Tacos (Meksiko)** — Tortila jagung hangat berisi daging berbumbu, bawang cincang, ketumbar segar, perasan jeruk nipis, dan salsa.',
        '**Pad Thai (Thailand)** — Kwetiau tumis dengan perpaduan rasa asam asam jawa, manis gula aren, gurih kecap ikan, dan taburan kacang.',
        '**Dim Sum (Tiongkok)** — Aneka hidangan kukus dan goreng berukuran gigitan seperti *siomay*, *hakau*, dan *xiaolongbao* berisi kaldu.',
        '**Croissant (Prancis)** — Pastri berlapis mentega dengan tekstur luar renyah bersisik dan bagian dalam lembut beraroma harum.',
        '**Beef Steak / Wagyu (Internasional)** — Potongan daging sapi ber-*marbling* tinggi yang dipanggang sempurna hingga *juicy* dan lembut di mulut.',
        '**Gelato (Italia)** — Es krim artisan padat lembut dengan intensitas rasa cokelat, pistachio, atau buah segar yang lebih pekat.'
      ]
    },
    {
      topic: 'Top Minuman Populer & Menyegarkan',
      tags: ['minuman', 'kopi', 'teh', 'jus', 'segar', 'enak', 'top'],
      content: 'Pilihan minuman favorit dari racikan klasik hingga modern.',
      items: [
        '**Es Kopi Susu Gula Aren** — Perpaduan espresso pekat, susu creamy, dan manis karamel gula aren.',
        '**Matcha Latte** — Bubuk teh hijau Jepang grade seremonial yang dikocok dengan susu hangat atau dingin.',
        '**Thai Tea** — Teh hitam pekat beraroma rempah dengan susu kental manis dan es batu.',
        '**Es Cendol / Dawet** — Minuman tradisional santan gurih, gula merah cair, dan bulir pandan kenyal.',
        '**Cold Brew Coffee** — Kopi seduh dingin 12–18 jam dengan tingkat keasaman rendah dan rasa cokelat halus.',
        '**Jus Alpukat Cokelat** — Jus alpukat kental lembut dengan lapisan susu cokelat.',
        '**Teh Tarik** — Teh susu berbusa lembut khas Asia Tenggara dengan rasa manis seimbang.',
        '**Lemonade / Es Jeruk Nipis Madu** — Perasan jeruk segar dengan madu alami yang menyegarkan.',
        '**Hot Chocolate** — Cokelat leleh pekat dengan susu hangat.',
        '**Air Kelapa Muda** — Elektrolit alami yang ringan, manis tipis, dan menghidrasi tubuh.'
      ]
    },
    {
      topic: 'Arsitektur Aplikasi Web Modern',
      tags: ['web', 'arsitektur', 'frontend', 'backend', 'html', 'css', 'javascript', 'aplikasi'],
      content: 'Aplikasi web modern memisahkan lapisan antarmuka (HTML/CSS), logika reaktif (JavaScript), dan penyimpanan persisten seperti IndexedDB atau Firebase Realtime Database.'
    },
    {
      topic: 'Prinsip Pemrograman Modular & Clean Code',
      tags: ['modul', 'clean code', 'struktur', 'kode', 'programming', 'software', 'refactoring'],
      content: 'Memecah sistem menjadi modul independen dengan tanggung jawab tunggal memudahkan debugging, pengujian terisolasi, dan skalabilitas fitur jangka panjang.'
    },
    {
      topic: 'Kecerdasan Buatan & Pemrosesan Bahasa Alami (NLP)',
      tags: ['ai', 'kecerdasan buatan', 'nlp', 'machine learning', 'vektor', 'llm', 'algoritma'],
      content: 'Sistem NLP modern mengubah teks menjadi representasi vektor berdimensi tinggi untuk mengukur kemiripan semantik, mengklasifikasikan niat, dan menyusun respons kontekstual.'
    }
  ];

  class SemanticKnowledgeGraph {
    constructor() {
      this.nodes = [];
      this.edges = new Map();
      this.indexedSignature = '';
    }

    addNode(id, topic, content, source, tags = [], items = null, priorityBoost = 1.0) {
      const fullText = `${topic} ${tags.join(' ')} ${content}`;
      const vec = embedText(fullText);
      const { contentLemmas } = tokenize(fullText);
      this.nodes.push({
        id,
        topic,
        content,
        source,
        tags,
        items,
        priorityBoost,
        vec,
        lemmas: new Set(contentLemmas)
      });
    }

    buildEdges() {
      this.edges.clear();
      for (let i = 0; i < this.nodes.length; i++) {
        const a = this.nodes[i];
        const neighbors = [];
        for (let j = 0; j < this.nodes.length; j++) {
          if (i === j) continue;
          const b = this.nodes[j];
          const sim = cosineSimilarity(a.vec, b.vec);
          if (sim > 0.28) {
            neighbors.push({ targetIdx: j, weight: sim });
          }
        }
        neighbors.sort((x, y) => y.weight - x.weight);
        this.edges.set(i, neighbors.slice(0, 4));
      }
    }

    syncExternalLibraries(ctx = {}, currentPrompt = '') {
      const historyWithoutCurrent = Array.isArray(ctx.history)
        ? ctx.history.filter((t) => t && t.content && t.content.trim().toLowerCase() !== currentPrompt.trim().toLowerCase())
        : [];

      const sig = [
        typeof LibKamus !== 'undefined' ? Object.keys(LibKamus).length : 0,
        typeof LibAnimals !== 'undefined' ? Object.keys(LibAnimals).length : 0,
        typeof LibCoding !== 'undefined' ? Object.keys(LibCoding).length : 0,
        typeof MLMemory !== 'undefined' && MLMemory.dump ? JSON.stringify(MLMemory.dump()).length : 0,
        historyWithoutCurrent.length
      ].join(':');

      if (sig === this.indexedSignature && this.nodes.length > 0) return;
      this.indexedSignature = sig;
      this.nodes = [];

      // A. Built-in Domain Knowledge
      BUILTIN_DOMAIN_KNOWLEDGE.forEach((entry, i) => {
        this.addNode(`domain_${i}`, entry.topic, entry.content, 'KnowledgeBase', entry.tags, entry.items || null, 1.15);
      });

      // B. LibKamus
      if (typeof LibKamus !== 'undefined') {
        const entries = Array.isArray(LibKamus) ? LibKamus : Object.entries(LibKamus);
        entries.forEach((item, i) => {
          if (Array.isArray(item)) {
            this.addNode(`kamus_${i}`, item[0], String(item[1]), 'LibKamus', ['definisi', 'bahasa'], null, 1.1);
          } else if (item && typeof item === 'object') {
            this.addNode(`kamus_${i}`, item.term || item.word || `Istilah ${i}`, item.meaning || item.desc || JSON.stringify(item), 'LibKamus', [], null, 1.1);
          }
        });
      }

      // C. LibAnimals
      if (typeof LibAnimals !== 'undefined') {
        const entries = Array.isArray(LibAnimals) ? LibAnimals : Object.entries(LibAnimals);
        entries.forEach((item, i) => {
          if (Array.isArray(item)) {
            this.addNode(`animal_${i}`, item[0], String(item[1]), 'LibAnimals', ['hewan', 'fauna', 'biologi'], null, 1.1);
          } else if (item && typeof item === 'object') {
            this.addNode(`animal_${i}`, item.name || `Fauna ${i}`, item.description || item.fact || JSON.stringify(item), 'LibAnimals', ['hewan'], null, 1.1);
          }
        });
      }

      // D. LibCoding
      if (typeof LibCoding !== 'undefined') {
        const entries = Array.isArray(LibCoding) ? LibCoding : Object.entries(LibCoding);
        entries.forEach((item, i) => {
          if (Array.isArray(item)) {
            this.addNode(`code_${i}`, item[0], String(item[1]), 'LibCoding', ['programming', 'kode', 'syntax'], null, 1.1);
          } else if (item && typeof item === 'object') {
            this.addNode(`code_${i}`, item.topic || item.title || `Konsep Kode ${i}`, item.explanation || item.code || JSON.stringify(item), 'LibCoding', ['coding'], null, 1.1);
          }
        });
      }

      // E. Shared Memory (MLMemory)
      if (typeof MLMemory !== 'undefined') {
        const memItems = typeof MLMemory.getAll === 'function'
          ? MLMemory.getAll()
          : (typeof MLMemory.dump === 'function' ? Object.entries(MLMemory.dump()) : []);
        if (Array.isArray(memItems)) {
          memItems.forEach((m, i) => {
            const label = Array.isArray(m) ? m[0] : (m.key || `Memori ${i}`);
            if (String(label).startsWith('last_query_')) return;
            const val = Array.isArray(m) ? JSON.stringify(m[1]) : (m.value || JSON.stringify(m));
            this.addNode(`mem_${i}`, label, val, 'SharedMemory', ['memori', 'catatan'], null, 0.9);
          });
        }
      }

      // F. Konteks Percakapan Sebelumnya (tanpa prompt aktif saat ini agar tidak self-echo)
      historyWithoutCurrent.slice(-5).forEach((turn, i) => {
        if (turn && turn.content && turn.content.length > 8) {
          this.addNode(`hist_${i}`, `Percakapan Sebelumnya`, turn.content.slice(0, 320), 'WorkingMemory', [turn.role || 'context'], null, 0.55);
        }
      });

      this.buildEdges();
    }

    querySpreadingActivation(queryVec, queryLemmas, topK = 4) {
      const activation = new Float32Array(this.nodes.length);

      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i];
        const sim = cosineSimilarity(queryVec, node.vec);
        let overlap = 0;
        for (const l of queryLemmas) {
          if (node.lemmas.has(l)) overlap += 0.16;
        }
        activation[i] = Math.max(0, (sim + Math.min(overlap, 0.48)) * node.priorityBoost);
      }

      const spread = new Float32Array(activation);
      for (let i = 0; i < this.nodes.length; i++) {
        if (activation[i] < 0.22) continue;
        const neighbors = this.edges.get(i) || [];
        for (const edge of neighbors) {
          spread[edge.targetIdx] += activation[i] * edge.weight * 0.35;
        }
      }

      const scored = [];
      for (let i = 0; i < this.nodes.length; i++) {
        if (spread[i] > 0.20) {
          scored.push({ node: this.nodes[i], score: spread[i] });
        }
      }
      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, topK);
    }
  }

  const knowledgeGraph = new SemanticKnowledgeGraph();

  /* =========================================================================
   * 6. DIRECT COMPOSITIONAL DISCOURSE REALIZER (SILENT REASONING)
   * ========================================================================= */
  const recentOpeners = [];

  function pickNonRepeating(candidates, seedVal) {
    const filtered = candidates.filter((c) => !recentOpeners.includes(c));
    const pool = filtered.length ? filtered : candidates;
    const chosen = pool[Math.abs(seedVal) % pool.length];
    recentOpeners.push(chosen);
    if (recentOpeners.length > 4) recentOpeners.shift();
    return chosen;
  }

  function extractRequestedCount(promptText, defaultCount = 10) {
    const m = promptText.match(/\b(?:top|sebutkan|berikan|daftar)?\s*(\d{1,2})\b/i);
    if (m && m[1]) {
      const num = parseInt(m[1], 10);
      if (num >= 1 && num <= 25) return num;
    }
    return defaultCount;
  }

  function extractFocusPhrase(promptText, tokens) {
    const cleaned = promptText
      .replace(/^(tolong|bantu|coba|jelaskan|buatkan|sebutkan|berikan|apa itu|bagaimana cara|mengapa|kenapa)\s+/i, '')
      .replace(/[?!.]+$/, '')
      .trim();
    if (cleaned.length > 2 && cleaned.length <= 75) return cleaned;
    return tokens.contentLemmas.slice(0, 4).join(' ') || 'topik tersebut';
  }

  function synthesizeDirectAnswer({ promptText, tokens, intentInfo, activatedNodes, mathResult, webResult, silentInsights }) {
    const seed = hashSeed(promptText + Date.now());
    const focus = extractFocusPhrase(promptText, tokens);
    const wantsExplicitAnalysis = /\b(tampilkan analisis|proses berpikir|jelaskan analisisnya|reasoning|detail analisis)\b/i.test(promptText);
    const sections = [];

    // 1. Evaluasi Matematika Presisi
    if (mathResult) {
      sections.push(`Hasil dari **\`${mathResult.expression}\`** adalah **${mathResult.value}**.`);
    }

    // 2. Sapaan Singkat & Natural
    if (intentInfo.primary === 'GREETING' && intentInfo.confidence > 0.45 && !mathResult) {
      return pickNonRepeating([
        'Halo! Ada yang bisa aku bantu hari ini?',
        'Hai! Mau bahas apa sekarang? Langsung tanya saja.',
        'Siap, **ModuleLocal 1.0** aktif. Mau cari info, bikin daftar, atau bedah kode?'
      ], seed);
    }

    // 3. Mode Daftar / Peringkat (misal: "top 12 makanan terenak")
    if (intentInfo.primary === 'LIST_RANKING') {
      const requestedCount = extractRequestedCount(promptText, 10);
      const listNode = activatedNodes.find((a) => Array.isArray(a.node.items) && a.node.items.length > 0);

      if (listNode) {
        const items = listNode.node.items.slice(0, requestedCount);
        const numbered = items.map((item, idx) => `${idx + 1}. ${item}`).join('\n');
        sections.push(`Berikut **${items.length} ${focus}** pilihan terbaik:\n\n${numbered}`);
        return sections.join('\n\n');
      }

      if (webResult && Array.isArray(webResult.passages) && webResult.passages.length > 0) {
        const webItems = webResult.passages
          .map((p, idx) => `${idx + 1}. **${p.title}** — ${p.text}`)
          .join('\n');
        sections.push(`Berikut poin utama terkait **${focus}**:\n\n${webItems}`);
        return sections.join('\n\n');
      }
    }

    // 4. Jawaban Langsung dari Pengetahuan Teraktivasi atau Hasil Riset Web
    const primaryKnowledge = activatedNodes.find((a) => a.node.source !== 'WorkingMemory');
    if (primaryKnowledge) {
      const top = primaryKnowledge.node;
      if (Array.isArray(top.items) && top.items.length > 0) {
        const count = extractRequestedCount(promptText, top.items.length);
        const numbered = top.items.slice(0, count).map((it, i) => `${i + 1}. ${it}`).join('\n');
        sections.push(`**${top.topic}:**\n\n${numbered}`);
      } else {
        sections.push(`**${top.topic}:** ${top.content}`);
      }

      // Tambahkan poin pendukung relevan jika ada (tanpa bocor metadata internal)
      const secondary = activatedNodes
        .filter((a) => a !== primaryKnowledge && a.node.source !== 'WorkingMemory' && a.score > 0.28)
        .slice(0, 2);

      if (secondary.length > 0) {
        const extraBullets = secondary.map((s) => `- **${s.node.topic}:** ${s.node.content}`).join('\n');
        sections.push(extraBullets);
      }
    } else if (webResult && Array.isArray(webResult.passages) && webResult.passages.length > 0) {
      const lead = webResult.passages[0];
      sections.push(`**${lead.title}:** ${lead.text}`);
      if (webResult.passages.length > 1) {
        const more = webResult.passages.slice(1).map((p) => `- **${p.title}:** ${p.text}`).join('\n');
        sections.push(more);
      }
    } else if (!mathResult) {
      // Gunakan konteks bacaan / rujukan jika user menempelkan teks atau merujuk chat sebelumnya
      if (silentInsights.readerSummary) {
        sections.push(silentInsights.readerSummary);
      } else {
        sections.push(
          `Untuk **${focus}**, belum ada data spesifik di memori lokal saat ini. Coba sebutkan detail atau konteks tambahan agar jawabannya lebih akurat.`
        );
      }
    }

    // 5. Hanya tampilkan jejak penalaran jika user SECARA EKSPLISIT memintanya
    if (wantsExplicitAnalysis && silentInsights.reasonerTrace) {
      sections.push(`**Rincian Analisis:**\n${silentInsights.reasonerTrace}`);
    }

    return sections.join('\n\n');
  }

  /* =========================================================================
   * 7. MAIN PIPELINE & REALISTIC STREAMING INTERFACE
   * ========================================================================= */
  async function generate(promptText, ctx = {}) {
    const cleanPrompt = String(promptText || '').trim();
    if (!cleanPrompt) {
      return { model: MODEL_NAME, answer: 'Silakan tulis pertanyaan atau topik yang ingin kamu bahas.' };
    }

    // 1. Sinkronkan graf pengetahuan (tanpa self-echo prompt aktif)
    knowledgeGraph.syncExternalLibraries(ctx, cleanPrompt);

    // 2. Tokenisasi & Proyeksi Vektor Semantik
    const tokens = tokenize(cleanPrompt);
    const queryVec = embedText(cleanPrompt);

    // 3. Klasifikasi Niat Probabilistik (Softmax)
    const intentInfo = classifyIntent(cleanPrompt, queryVec, tokens);

    // 4. Evaluasi Matematika Simbolik
    const mathResult = evaluateMathExpression(cleanPrompt);

    // 5. Penyebaran Aktivasi pada Graf Semantik
    const activatedNodes = knowledgeGraph.querySpreadingActivation(queryVec, tokens.contentLemmas, 4);

    // 6. Jalankan MLReader & MLReasoner secara DIAM-DIAM sebagai pemandu internal
    const silentInsights = {
      readerSummary: '',
      reasonerTrace: ''
    };

    if (typeof MLReader !== 'undefined' && typeof MLReader.extract === 'function') {
      try {
        const readRes = MLReader.extract(cleanPrompt, ctx);
        if (readRes && typeof readRes === 'string') {
          silentInsights.readerSummary = readRes;
        }
      } catch (_) {}
    }

    if (typeof MLReasoner !== 'undefined' && typeof MLReasoner.reason === 'function') {
      try {
        const reasonRes = MLReasoner.reason(cleanPrompt, { intentInfo, activatedNodes, ctx });
        if (reasonRes && typeof reasonRes === 'string') {
          silentInsights.reasonerTrace = reasonRes;
        }
      } catch (_) {}
    }

    // 7. Riset Web Otomatis jika pengetahuan lokal belum cukup kuat
    let webResult = null;
    const topLocalScore = activatedNodes.length > 0 ? activatedNodes[0].score : 0;
    const needsWebLookup = topLocalScore < 0.48 && intentInfo.primary !== 'GREETING' && !mathResult;

    if (needsWebLookup && typeof WebResearcher !== 'undefined') {
      try {
        if (typeof WebResearcher.searchStructured === 'function') {
          webResult = await WebResearcher.searchStructured(cleanPrompt);
        } else if (typeof WebResearcher.search === 'function') {
          const textRes = await WebResearcher.search(cleanPrompt);
          if (textRes) webResult = { passages: [{ title: 'Hasil Riset', text: textRes }] };
        }
      } catch (_) {}
    }

    // 8. Sintesis Jawaban Langsung ke Inti
    let answer = synthesizeDirectAnswer({
      promptText: cleanPrompt,
      tokens,
      intentInfo,
      activatedNodes,
      mathResult,
      webResult,
      silentInsights
    });

    if (typeof DuckPersonality !== 'undefined' && typeof DuckPersonality.apply === 'function') {
      answer = DuckPersonality.apply(answer, { intent: intentInfo.primary, model: MODEL_NAME });
    }

    return {
      model: MODEL_NAME,
      answer,
      meta: {
        intent: intentInfo.primary,
        confidence: Number(intentInfo.confidence.toFixed(3)),
        activatedCount: activatedNodes.length
      }
    };
  }

  async function streamGenerate(promptText, ctx = {}, callbacks = {}) {
    const result = await generate(promptText, ctx);
    const onToken = callbacks && typeof callbacks.onToken === 'function' ? callbacks.onToken : null;

    if (!onToken) return result;

    const chunks = result.answer.match(/\S+\s*/g) || [result.answer];
    let assembled = '';

    for (let i = 0; i < chunks.length; i++) {
      assembled += chunks[i];
      onToken(assembled);
      const delay = chunks[i].includes('\n') ? 22 : 12;
      await new Promise((r) => setTimeout(r, delay));
    }

    return result;
  }

  return {
    MODEL_NAME,
    generate,
    streamGenerate,
    embedText,
    cosineSimilarity,
    tokenize
  };
})();
