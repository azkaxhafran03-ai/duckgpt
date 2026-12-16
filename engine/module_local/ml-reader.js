/**
 * DuckGPT — MLReader 1.0 (Neural-Inspired Contextual Reader & TextRank Summarizer)
 * Arsitektur: Structural/Code Parser -> RAKE Key-Phrase Scorer -> TextRank Graph Summarizer
 *             -> Contextual Coreference Resolver
 */
const MLReader = (() => {
  'use strict';

  const VERSION = '1.0-textrank';

  const READER_STOPWORDS = new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'untuk', 'pada', 'dengan',
    'adalah', 'atau', 'juga', 'dalam', 'akan', 'ada', 'bisa', 'saya', 'aku',
    'kamu', 'dia', 'mereka', 'kita', 'kami', 'tidak', 'bukan', 'sudah', 'telah',
    'sedang', 'harus', 'dapat', 'secara', 'oleh', 'sebagai', 'karena', 'jika',
    'maka', 'namun', 'tetapi', 'agar', 'supaya', 'yaitu', 'yakni', 'serta',
    'bahwa', 'hal', 'cara', 'saat', 'ketika', 'lebih', 'sangat', 'hanya', 'bro'
  ]);

  /* =========================================================================
   * 1. STRUCTURAL, CODE & DIAGNOSTIC LOG PARSER
   * ========================================================================= */
  function parseCodeBlocks(text) {
    const raw = String(text || '');
    const blocks = [];
    const fenceRegex = /```([a-zA-Z0-9_-]*)\s*([\s\S]*?)```/g;
    let match;

    while ((match = fenceRegex.exec(raw)) !== null) {
      const lang = (match[1] || 'plaintext').toLowerCase();
      const code = (match[2] || '').trim();
      if (code) {
        blocks.push({
          language: lang,
          code,
          lineCount: code.split('\n').length
        });
      }
    }

    const strippedText = raw.replace(fenceRegex, ' ').replace(/\s+/g, ' ').trim();
    return { blocks, strippedText };
  }

  function extractDiagnostics(text) {
    const raw = String(text || '');
    const diagnostics = {
      files: [],
      symbols: [],
      errors: []
    };

    // Deteksi path file (misal: engine/module_local/ml-reader.js atau index.html)
    const fileMatches = raw.match(/\b[\w./-]+\.(?:js|ts|jsx|tsx|html|css|json|py|php|sql|md)\b/gi);
    if (fileMatches) {
      diagnostics.files = [...new Set(fileMatches)].slice(0, 6);
    }

    // Deteksi simbol teknis (camelCase, PascalCase, atau CONSTANT_CASE)
    const symbolMatches = raw.match(/\b(?:[a-z]+[A-Z][a-zA-Z0-9]*|[A-Z][a-zA-Z0-9]{2,}|[A-Z]{2,}_[A-Z0-9_]+)\b/g);
    if (symbolMatches) {
      diagnostics.symbols = [...new Set(symbolMatches)].slice(0, 8);
    }

    // Deteksi baris error / status HTTP
    const lines = raw.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (/\b(error|exception|uncaught|failed|404|500|403|undefined|null|syntaxerror|typeerror|referenceerror)\b/i.test(trimmed) && trimmed.length <= 180) {
        diagnostics.errors.push(trimmed);
      }
    }
    diagnostics.errors = [...new Set(diagnostics.errors)].slice(0, 3);

    return diagnostics;
  }

  /* =========================================================================
   * 2. RAKE-INSPIRED KEY-PHRASE EXTRACTOR
   * ========================================================================= */
  function extractKeyPhrases(text, topK = 5) {
    const clean = String(text || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s.,!?;:\n-]/gu, ' ');

    // Pecah menjadi kandidat frasa yang dibatasi tanda baca atau stopword
    const rawClauses = clean.split(/[.,!?;:\n]+/);
    const candidatePhrases = [];

    for (const clause of rawClauses) {
      const words = clause.trim().split(/\s+/).filter(Boolean);
      let currentPhrase = [];

      for (const w of words) {
        if (READER_STOPWORDS.has(w) || w.length < 2) {
          if (currentPhrase.length > 0) {
            candidatePhrases.push(currentPhrase);
            currentPhrase = [];
          }
        } else {
          currentPhrase.push(w);
        }
      }
      if (currentPhrase.length > 0) {
        candidatePhrases.push(currentPhrase);
      }
    }

    // Hitung frekuensi (freq) dan derajat ko-okurensi (degree) tiap kata
    const wordFreq = new Map();
    const wordDegree = new Map();

    for (const phrase of candidatePhrases) {
      const deg = phrase.length;
      for (const w of phrase) {
        wordFreq.set(w, (wordFreq.get(w) || 0) + 1);
        wordDegree.set(w, (wordDegree.get(w) || 0) + deg);
      }
    }

    const scoredPhrases = new Map();
    for (const phrase of candidatePhrases) {
      if (phrase.length > 5) continue;
      const joined = phrase.join(' ');
      if (joined.length < 3) continue;

      let score = 0;
      for (const w of phrase) {
        score += (wordDegree.get(w) || 1) / (wordFreq.get(w) || 1);
      }
      scoredPhrases.set(joined, Math.max(scoredPhrases.get(joined) || 0, score));
    }

    return [...scoredPhrases.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, topK)
      .map(([phrase]) => phrase);
  }

  /* =========================================================================
   * 3. TEXTRANK GRAPH EXTRACTIVE SUMMARIZER
   * ========================================================================= */
  function splitSentences(text) {
    return String(text || '')
      .replace(/\s+/g, ' ')
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.split(/\s+/).length >= 4);
  }

  function sentenceSimilarity(sentA, sentB) {
    if (typeof ModuleLocalEngine !== 'undefined' && typeof ModuleLocalEngine.embedText === 'function') {
      const vA = ModuleLocalEngine.embedText(sentA);
      const vB = ModuleLocalEngine.embedText(sentB);
      return Math.max(0, ModuleLocalEngine.cosineSimilarity(vA, vB));
    }

    const tokA = new Set(sentA.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !READER_STOPWORDS.has(w)));
    const tokB = new Set(sentB.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !READER_STOPWORDS.has(w)));
    if (!tokA.size || !tokB.size) return 0;

    let overlap = 0;
    for (const t of tokA) {
      if (tokB.has(t)) overlap++;
    }
    return overlap / (Math.log(tokA.size + 1) + Math.log(tokB.size + 1) + 1);
  }

  function summarizeTextRank(text, maxSentences = 3) {
    const sentences = splitSentences(text);
    const n = sentences.length;
    if (n === 0) return [];
    if (n <= maxSentences) return sentences;

    // Bangun matriks afinitas antar kalimat
    const matrix = Array.from({ length: n }, () => new Float32Array(n));
    const rowSums = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const sim = sentenceSimilarity(sentences[i], sentences[j]);
        if (sim > 0.12) {
          matrix[i][j] = sim;
          matrix[j][i] = sim;
          rowSums[i] += sim;
          rowSums[j] += sim;
        }
      }
    }

    // Power Iteration (Damped PageRank)
    const damping = 0.85;
    let scores = new Float32Array(n).fill(1 / n);

    for (let iter = 0; iter < 14; iter++) {
      const nextScores = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        let rankSum = 0;
        for (let j = 0; j < n; j++) {
          if (i !== j && rowSums[j] > 0) {
            rankSum += (matrix[j][i] / rowSums[j]) * scores[j];
          }
        }
        // Beri sedikit prioritas posisi untuk kalimat pembuka wacana
        const positionBoost = i === 0 ? 0.04 : 0;
        nextScores[i] = ((1 - damping) / n) + (damping * rankSum) + positionBoost;
      }
      scores = nextScores;
    }

    // Ambil kalimat skor tertinggi, lalu urutkan kembali sesuai alur bacaan asli
    const rankedIndices = scores
      .map((score, idx) => ({ score, idx }))
      .sort((a, b) => b.score - a.score)
      .slice(0, maxSentences)
      .map((item) => item.idx)
      .sort((a, b) => a - b);

    return rankedIndices.map((idx) => sentences[idx]);
  }

  /* =========================================================================
   * 4. CONTEXTUAL COREFERENCE RESOLVER (WORKING MEMORY TRACKER)
   * ========================================================================= */
  function resolveCoreference(promptText, history = []) {
    if (!Array.isArray(history) || history.length === 0) return null;

    const hasDeicticRef = /\b(tadi|sebelumnya|di atas|barusan|tersebut|itu|ini|lanjut|lanjutkan|ubah|perbaiki|revisi|tambahi|kurangi)\b/i.test(promptText);
    if (!hasDeicticRef && promptText.split(/\s+/).length > 7) return null;

    // Cari giliran percakapan terakhir yang punya substansi konten
    const candidates = history.slice(-6).reverse();
    let bestTurn = null;
    let bestScore = -1;

    for (let i = 0; i < candidates.length; i++) {
      const turn = candidates[i];
      if (!turn || !turn.content || turn.content.length < 10) continue;

      const recencyWeight = 1 - (i * 0.14);
      const semanticAffinity = sentenceSimilarity(promptText, turn.content);
      const total = (recencyWeight * 0.55) + (semanticAffinity * 0.45);

      if (total > bestScore) {
        bestScore = total;
        bestTurn = turn;
      }
    }

    if (!bestTurn || bestScore < 0.25) return null;

    const { blocks, strippedText } = parseCodeBlocks(bestTurn.content);
    const snippet = strippedText.slice(0, 160) + (strippedText.length > 160 ? '...' : '');
    const artifactNote = blocks.length > 0 ? ` (memuat ${blocks.length} blok kode ${blocks[0].language})` : '';

    return {
      role: bestTurn.role || 'context',
      summary: `${snippet}${artifactNote}`,
      confidence: Number(bestScore.toFixed(2))
    };
  }

  /* =========================================================================
   * 5. MAIN READER EXTRACTION ENTRYPOINT
   * ========================================================================= */
  function extract(promptText, ctx = {}) {
    const cleanPrompt = String(promptText || '').trim();
    if (!cleanPrompt) return '';

    const { blocks, strippedText } = parseCodeBlocks(cleanPrompt);
    const diagnostics = extractDiagnostics(cleanPrompt);
    const history = Array.isArray(ctx.history) ? ctx.history : [];
    const coref = resolveCoreference(cleanPrompt, history);

    const isExplicitReadRequest = /\b(ringkas|rangkum|baca|intisari|poin penting|ekstrak|kesimpulan|pahami teks)\b/i.test(cleanPrompt);
    const isLongPassage = strippedText.length >= 200 && splitSentences(strippedText).length >= 3;
    const hasRichTechnicalPayload = blocks.length > 0 || diagnostics.errors.length > 0 || diagnostics.files.length >= 2;

    // Jika pertanyaan pendek mandiri tanpa konteks panjang/kode/rujukan, kembalikan string kosong
    if (!isExplicitReadRequest && !isLongPassage && !hasRichTechnicalPayload && !coref) {
      return '';
    }

    const lines = [];

    // 1. Resolusi Rujukan Konteks Percakapan
    if (coref) {
      lines.push(`- **Konteks Terkait Sebelumnya:** Mengacu pada giliran *${coref.role}* — "${coref.summary}"`);
    }

    // 2. Ringkasan Ekstraktif TextRank jika input berupa paragraf panjang / dokumen
    if (isLongPassage || isExplicitReadRequest) {
      const summarySentences = summarizeTextRank(strippedText, 3);
      if (summarySentences.length > 0) {
        lines.push(`- **Kalimat Kunci (TextRank):** ${summarySentences.join(' ')}`);
      }
    }

    // 3. Frasa Kunci Semantik (RAKE)
    const keyPhrases = extractKeyPhrases(strippedText, 4);
    if (keyPhrases.length > 0 && (isLongPassage || isExplicitReadRequest || hasRichTechnicalPayload)) {
      lines.push(`- **Entitas & Frasa Inti:** ${keyPhrases.map((p) => `\`${p}\``).join(', ')}`);
    }

    // 4. Struktur Blok Kode & Diagnostik Error
    if (blocks.length > 0) {
      const blockDesc = blocks.map((b) => `${b.language.toUpperCase()} (${b.lineCount} baris)`).join(', ');
      lines.push(`- **Struktur Kode Terdeteksi:** ${blockDesc}`);
    }

    if (diagnostics.files.length > 0) {
      lines.push(`- **File Terreferensi:** ${diagnostics.files.map((f) => `\`${f}\``).join(', ')}`);
    }

    if (diagnostics.errors.length > 0) {
      lines.push(`- **Jejak Diagnostik / Error:** \`${diagnostics.errors[0]}\``);
    }

    return lines.join('\n');
  }

  return {
    VERSION,
    extract,
    summarizeTextRank,
    extractKeyPhrases,
    parseCodeBlocks,
    extractDiagnostics,
    resolveCoreference
  };
})();
