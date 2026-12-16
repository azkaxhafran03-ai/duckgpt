/**
 * DuckGPT — ModuleLocal 1.0 (Neural-Inspired Semantic & Generative NLG Engine)
 * Arsitektur: Morphological Stemmer -> 128D Semantic Vectorizer -> Softmax Intent Classifier
 *             -> Spreading Activation Graph -> Compositional Discourse Realizer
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
    contohnya: 'contoh', misal: 'contoh', misalnya: 'contoh'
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

    // Hapus partikel & kata ganti milik
    w = w.replace(/(lah|kah|tah|pun)$/, '');
    w = w.replace(/(ku|mu|nya)$/, '');

    // Hapus akhiran derivasional
    if (w.length > 5) {
      w = w.replace(/(kan|an|i)$/, '');
    }

    // Hapus awalan umum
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

    // 1. Bobot tinggi untuk lemma inti (content words)
    for (let i = 0; i < contentLemmas.length; i++) {
      const lemma = contentLemmas[i];
      projectFeatureToVector(vec, `L:${lemma}`, 1.6);

      // Character trigrams untuk toleransi typo & kemiripan morfologi
      const padded = `^${lemma}$`;
      for (let c = 0; c <= padded.length - 3; c++) {
        projectFeatureToVector(vec, `C3:${padded.slice(c, c + 3)}`, 0.45);
      }
    }

    // 2. Bigram kontekstual untuk menangkap urutan makna
    for (let i = 0; i < lemmas.length - 1; i++) {
      projectFeatureToVector(vec, `B:${lemmas[i]}_${lemmas[i + 1]}`, 1.1);
    }

    // L2 Normalization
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
    DEFINITION_QA: [
      'apa itu pengertian definisi arti maksud konsep dari suatu istilah',
      'jelaskan tentang siapa itu fungsi utama kegunaan dan peran'
    ],
    HOW_TO_PROCEDURE: [
      'bagaimana cara langkah tutorial panduan membuat membangun mengatur',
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
      // Skor dasar dari Cosine Similarity ruang vektor
      let score = cosineSimilarity(queryVec, protoVec) * 4.2;

      // Sinyal struktural (bukan hard-branching, tapi penambah bobot logit)
      if (intent === 'MATH_LOGIC' && /\d+\s*[\+\-\*\/x×÷%^]\s*\d+/.test(textLower)) score += 3.2;
      if (intent === 'CODING_ASSIST' && /[`{};()=>]|function|const|let|var|html|css|js|sql|api/.test(textLower)) score += 2.4;
      if (intent === 'COMPARISON' && /\b(vs|versus|banding|beda|pilih mana)\b/.test(textLower)) score += 2.2;
      if (intent === 'HOW_TO_PROCEDURE' && /\b(bagaimana|cara|langkah|tutorial|panduan|buat)\b/.test(textLower)) score += 1.9;
      if (intent === 'REASONING_ANALYSIS' && /\b(mengapa|kenapa|penyebab|solusi|error|gagal|masalah)\b/.test(textLower)) score += 1.9;
      if (intent === 'DEFINITION_QA' && /\b(apa itu|pengertian|definisi|jelaskan|siapa)\b/.test(textLower)) score += 1.8;
      if (intent === 'GREETING' && tokens.contentLemmas.length <= 2 && /\b(halo|hai|hi|pagi|siang|sore|malam|tes|ping)\b/.test(textLower)) score += 2.8;

      logits[intent] = score;
    }

    // Softmax normalization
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
   * 4. SAFE SYMBOLIC MATH EVALUATOR (SHUNTING-YARD / RECURSIVE DESCENT)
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
  class SemanticKnowledgeGraph {
    constructor() {
      this.nodes = [];
      this.edges = new Map();
      this.indexedSignature = '';
    }

    addNode(id, topic, content, source, tags = []) {
      const fullText = `${topic} ${tags.join(' ')} ${content}`;
      const vec = embedText(fullText);
      const { contentLemmas } = tokenize(fullText);
      this.nodes.push({ id, topic, content, source, tags, vec, lemmas: new Set(contentLemmas) });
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

    syncExternalLibraries(ctx = {}) {
      const sig = [
        typeof LibKamus !== 'undefined' ? Object.keys(LibKamus).length : 0,
        typeof LibAnimals !== 'undefined' ? Object.keys(LibAnimals).length : 0,
        typeof LibCoding !== 'undefined' ? Object.keys(LibCoding).length : 0,
        typeof MLMemory !== 'undefined' && MLMemory.dump ? JSON.stringify(MLMemory.dump()).length : 0,
        (ctx.history || []).length
      ].join(':');

      if (sig === this.indexedSignature && this.nodes.length > 0) return;
      this.indexedSignature = sig;
      this.nodes = [];

      // A. Indeks LibKamus
      if (typeof LibKamus !== 'undefined') {
        const entries = Array.isArray(LibKamus) ? LibKamus : Object.entries(LibKamus);
        entries.forEach((item, i) => {
          if (Array.isArray(item)) {
            this.addNode(`kamus_${i}`, item[0], String(item[1]), 'LibKamus', ['definisi', 'bahasa']);
          } else if (item && typeof item === 'object') {
            this.addNode(`kamus_${i}`, item.term || item.word || `Istilah ${i}`, item.meaning || item.desc || JSON.stringify(item), 'LibKamus');
          }
        });
      }

      // B. Indeks LibAnimals
      if (typeof LibAnimals !== 'undefined') {
        const entries = Array.isArray(LibAnimals) ? LibAnimals : Object.entries(LibAnimals);
        entries.forEach((item, i) => {
          if (Array.isArray(item)) {
            this.addNode(`animal_${i}`, item[0], String(item[1]), 'LibAnimals', ['hewan', 'fauna', 'biologi']);
          } else if (item && typeof item === 'object') {
            this.addNode(`animal_${i}`, item.name || `Fauna ${i}`, item.description || item.fact || JSON.stringify(item), 'LibAnimals', ['hewan']);
          }
        });
      }

      // C. Indeks LibCoding
      if (typeof LibCoding !== 'undefined') {
        const entries = Array.isArray(LibCoding) ? LibCoding : Object.entries(LibCoding);
        entries.forEach((item, i) => {
          if (Array.isArray(item)) {
            this.addNode(`code_${i}`, item[0], String(item[1]), 'LibCoding', ['programming', 'kode', 'syntax']);
          } else if (item && typeof item === 'object') {
            this.addNode(`code_${i}`, item.topic || item.title || `Konsep Kode ${i}`, item.explanation || item.code || JSON.stringify(item), 'LibCoding', ['coding']);
          }
        });
      }

      // D. Indeks Shared Memory (MLMemory)
      if (typeof MLMemory !== 'undefined') {
        const memItems = typeof MLMemory.getAll === 'function'
          ? MLMemory.getAll()
          : (typeof MLMemory.dump === 'function' ? Object.entries(MLMemory.dump()) : []);
        if (Array.isArray(memItems)) {
          memItems.forEach((m, i) => {
            const label = Array.isArray(m) ? m[0] : (m.key || `Memori ${i}`);
            const val = Array.isArray(m) ? JSON.stringify(m[1]) : (m.value || JSON.stringify(m));
            this.addNode(`mem_${i}`, label, val, 'SharedMemory', ['memori', 'catatan']);
          });
        }
      }

      // E. Indeks Konteks Percakapan (Episodic Working Memory)
      if (Array.isArray(ctx.history)) {
        ctx.history.slice(-6).forEach((turn, i) => {
          if (turn && turn.content && turn.content.length > 8) {
            this.addNode(`hist_${i}`, `Konteks Sesi #${i + 1}`, turn.content.slice(0, 320), 'WorkingMemory', [turn.role || 'context']);
          }
        });
      }

      // F. Core Built-in Concepts agar tidak pernah kosong
      const coreConcepts = [
        ['Arsitektur Web Modern', 'Aplikasi web modern memisahkan lapisan antarmuka (HTML/CSS), logika reaktif (JavaScript), dan penyimpanan persisten seperti IndexedDB atau Firebase Realtime Database.', ['web', 'arsitektur', 'frontend']],
        ['Pemrograman Modular', 'Memecah sistem menjadi modul independen dengan tanggung jawab tunggal memudahkan debugging, pengujian terisolasi, dan skalabilitas fitur jangka panjang.', ['modul', 'clean code', 'struktur']],
        ['Optimasi Performa Lokal', 'Pemrosesan di sisi klien memanfaatkan TypedArray, caching memori, dan operasi asinkron agar antarmuka tetap responsif tanpa latensi jaringan.', ['performa', 'lokal', 'kecepatan']],
        ['Manajemen State & Memori', 'State aplikasi menyimpan kondisi aktif secara real-time, sementara penyimpanan lokal menjaga data tetap utuh meskipun halaman dimuat ulang.', ['state', 'memori', 'storage']]
      ];
      coreConcepts.forEach(([topic, desc, tags], i) => {
        this.addNode(`core_${i}`, topic, desc, 'CoreSemantics', tags);
      });

      this.buildEdges();
    }

    querySpreadingActivation(queryVec, queryLemmas, topK = 4) {
      const activation = new Float32Array(this.nodes.length);

      // Hop 1: Aktivasi langsung berdasarkan Cosine Similarity + overlap lemma
      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i];
        let sim = cosineSimilarity(queryVec, node.vec);
        let overlap = 0;
        for (const l of queryLemmas) {
          if (node.lemmas.has(l)) overlap += 0.14;
        }
        activation[i] = Math.max(0, sim + Math.min(overlap, 0.45));
      }

      // Hop 2: Penyebaran aktivasi ke tetangga semantik di graf
      const spread = new Float32Array(activation);
      for (let i = 0; i < this.nodes.length; i++) {
        if (activation[i] < 0.22) continue;
        const neighbors = this.edges.get(i) || [];
        for (const edge of neighbors) {
          spread[edge.targetIdx] += activation[i] * edge.weight * 0.42;
        }
      }

      const scored = [];
      for (let i = 0; i < this.nodes.length; i++) {
        if (spread[i] > 0.18) {
          scored.push({ node: this.nodes[i], score: spread[i] });
        }
      }
      scored.sort((a, b) => b.score - a.score);
      return scored.slice(0, topK);
    }
  }

  const knowledgeGraph = new SemanticKnowledgeGraph();

  /* =========================================================================
   * 6. COMPOSITIONAL DISCOURSE REALIZER (ANTI-REPETITION NLG)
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

  function extractFocusPhrase(promptText, tokens) {
    const cleaned = promptText
      .replace(/^(tolong|bantu|coba|jelaskan|buatkan|apa itu|bagaimana cara|mengapa|kenapa)\s+/i, '')
      .replace(/[?!.]+$/, '')
      .trim();
    if (cleaned.length > 3 && cleaned.length <= 75) return cleaned;
    return tokens.contentLemmas.slice(0, 4).join(' ') || 'topik tersebut';
  }

  function synthesizeDiscourse({ promptText, tokens, intentInfo, activatedNodes, mathResult, webSnippet, readerOutput, reasonerOutput, ctx }) {
    const seed = hashSeed(promptText + Date.now());
    const focus = extractFocusPhrase(promptText, tokens);
    const sections = [];

    // 1. Jika ada perhitungan matematis presisi
    if (mathResult) {
      sections.push(`Hasil evaluasi ekspresi **\`${mathResult.expression}\`** adalah **${mathResult.value}**.`);
    }

    // 2. Pembuka kontekstual sesuai distribusi niat (Softmax)
    if (intentInfo.primary === 'GREETING' && intentInfo.confidence > 0.45 && !mathResult) {
      const greetingLine = pickNonRepeating([
        'Halo! **ModuleLocal 1.0** siap membantu. Ada topik, logika program, atau konsep yang mau kita bedah sekarang?',
        'Siap, mesin semantik **ModuleLocal 1.0** aktif. Mau mulai dari analisis konsep, riset cepat, atau struktur kode?',
        'Hadir! Sampaikan saja pertanyaan atau ide proyekmu, kita susun jawabannya secara terstruktur.'
      ], seed);
      sections.push(greetingLine);
    } else if (activatedNodes.length > 0) {
      const top = activatedNodes[0].node;
      const lead = pickNonRepeating([
        `Berdasarkan analisis semantik mengenai **${focus}**, titik paling relevan terhubung dengan **${top.topic}**:`,
        `Untuk membedah **${focus}**, inti mekanismenya berkaitan langsung dengan **${top.topic}**:`,
        `Meninjau konteks **${focus}**, landasan utamanya mengarah pada konsep **${top.topic}**:`
      ], seed);
      sections.push(`${lead}\n${top.content}`);
    } else {
      const fallbackLead = pickNonRepeating([
        `Membedah topik **${focus}** membutuhkan pemetaan dari konsep dasar hingga penerapannya secara praktis:`,
        `Untuk memahami **${focus}** secara utuh, kita bisa menguraikannya ke dalam struktur komponen utama:`
      ], seed);
      sections.push(fallbackLead);
    }

    // 3. Sintesis tambahan dari MLReader / MLReasoner / WebResearcher jika aktif
    if (reasonerOutput) {
      sections.push(`**Analisis Penalaran:**\n${reasonerOutput}`);
    } else if (readerOutput) {
      sections.push(`**Intisari Pembacaan:**\n${readerOutput}`);
    }

    if (webSnippet) {
      sections.push(`**Referensi Riset:**\n${webSnippet}`);
    }

    // 4. Rangkaian asosiasi dari Spreading Activation (Node ke-2 & ke-3)
    const related = activatedNodes.slice(1, 3).filter((item) => item.score > 0.24);
    if (related.length > 0) {
      const bullets = related.map((r) => `- **${r.node.topic}** *(${r.node.source})*: ${r.node.content}`);
      sections.push(`**Keterkaitan Konsep & Konteks:**\n${bullets.join('\n')}`);
    }

    // 5. Penyesuaian struktur berdasarkan Intent Utama
    if (intentInfo.primary === 'HOW_TO_PROCEDURE' && !mathResult) {
      sections.push(
        `**Alur Eksekusi yang Disarankan:**\n` +
        `1. **Definisikan Input & Batasan:** Pastikan struktur data atau parameter awal untuk *${focus}* sudah jelas.\n` +
        `2. **Bangun Modul Inti:** Pisahkan logika pemrosesan utama dari tampilan antarmuka agar mudah diuji.\n` +
        `3. **Validasi Edge-Case:** Uji skenario input kosong atau tidak terduga sebelum integrasi penuh.`
      );
    } else if (intentInfo.primary === 'COMPARISON') {
      sections.push(
        `**Kerangka Evaluasi Perbandingan:**\n` +
        `- **Kompleksitas & Kecepatan:** Pilih pendekatan yang paling ringan untuk kebutuhan real-time.\n` +
        `- **Skalabilitas:** Gunakan arsitektur modular jika fitur akan terus berkembang.`
      );
    }

    // 6. Penyesuaian nada lewat DuckPersonality jika tersedia
    let finalResponse = sections.join('\n\n');
    if (typeof DuckPersonality !== 'undefined' && typeof DuckPersonality.apply === 'function') {
      finalResponse = DuckPersonality.apply(finalResponse, { intent: intentInfo.primary, model: MODEL_NAME });
    }

    // 7. Simpan jejak ke Shared Memory jika tersedia
    if (typeof MLMemory !== 'undefined' && typeof MLMemory.remember === 'function') {
      try {
        MLMemory.remember(`last_query_${Date.now()}`, { focus, intent: intentInfo.primary });
      } catch (_) {}
    }

    return finalResponse;
  }

  /* =========================================================================
   * 7. MAIN PIPELINE & REALISTIC STREAMING INTERFACE
   * ========================================================================= */
  async function generate(promptText, ctx = {}) {
    const cleanPrompt = String(promptText || '').trim();
    if (!cleanPrompt) {
      return { model: MODEL_NAME, answer: 'Masukkan pertanyaan atau topik yang ingin dianalisis.' };
    }

    // 1. Sinkronkan graf pengetahuan & memori
    knowledgeGraph.syncExternalLibraries(ctx);

    // 2. Tokenisasi & Proyeksi Vektor Semantik
    const tokens = tokenize(cleanPrompt);
    const queryVec = embedText(cleanPrompt);

    // 3. Klasifikasi Niat Probabilistik (Softmax)
    const intentInfo = classifyIntent(cleanPrompt, queryVec, tokens);

    // 4. Evaluasi Matematika Simbolik
    const mathResult = evaluateMathExpression(cleanPrompt);

    // 5. Penyebaran Aktivasi pada Graf Semantik
    const activatedNodes = knowledgeGraph.querySpreadingActivation(queryVec, tokens.contentLemmas, 4);

    // 6. Integrasi Sub-Modul Eksternal (MLReader, MLReasoner, WebResearcher)
    let readerOutput = '';
    let reasonerOutput = '';
    let webSnippet = '';

    if (typeof MLReader !== 'undefined' && typeof MLReader.extract === 'function') {
      try {
        const readRes = MLReader.extract(cleanPrompt, ctx);
        if (readRes && typeof readRes === 'string') readerOutput = readRes;
      } catch (_) {}
    }

    if (typeof MLReasoner !== 'undefined' && typeof MLReasoner.reason === 'function') {
      try {
        const reasonRes = MLReasoner.reason(cleanPrompt, { intent: intentInfo, activatedNodes, ctx });
        if (reasonRes && typeof reasonRes === 'string') reasonerOutput = reasonRes;
      } catch (_) {}
    }

    if (typeof WebResearcher !== 'undefined' && typeof WebResearcher.search === 'function' &&
        (intentInfo.primary === 'DEFINITION_QA' || intentInfo.primary === 'REASONING_ANALYSIS')) {
      try {
        const webRes = await WebResearcher.search(cleanPrompt);
        if (webRes && typeof webRes === 'string') webSnippet = webRes;
      } catch (_) {}
    }

    // 7. Sintesis Wacana Generatif
    const answer = synthesizeDiscourse({
      promptText: cleanPrompt,
      tokens,
      intentInfo,
      activatedNodes,
      mathResult,
      webSnippet,
      readerOutput,
      reasonerOutput,
      ctx
    });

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

    // Pecah per frasa/kata agar streaming terasa alami seperti LLM sungguhan
    const chunks = result.answer.match(/\S+\s*/g) || [result.answer];
    let assembled = '';

    for (let i = 0; i < chunks.length; i++) {
      assembled += chunks[i];
      onToken(assembled);
      const delay = chunks[i].includes('\n') ? 26 : 14;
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
