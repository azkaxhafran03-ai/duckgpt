/**
 * DuckGPT — WebResearcher 1.0 (Hybrid BM25 + Semantic Vector Retrieval & Synthesis)
 * Arsitektur: Query Reformulator -> Parallel CORS Fetchers (Wiki ID/EN + DDG)
 *             -> Hybrid BM25 + 128D Cosine Re-Ranker -> MMR Diversity Selector -> Semantic Cache
 */
const WebResearcher = (() => {
  'use strict';

  const VERSION = '1.0-hybrid-ir';
  const CACHE_KEY = 'duckgpt_web_semantic_cache_v1';
  const MAX_CACHE_ENTRIES = 60;
  const FETCH_TIMEOUT_MS = 4500;

  /* =========================================================================
   * 1. PERSISTENT SEMANTIC CACHE
   * ========================================================================= */
  function loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveCache(entries) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(entries.slice(0, MAX_CACHE_ENTRIES)));
    } catch (_) {}
  }

  function computeSemanticSim(textA, textB) {
    if (typeof ModuleLocalEngine !== 'undefined' && typeof ModuleLocalEngine.embedText === 'function') {
      const vA = ModuleLocalEngine.embedText(textA);
      const vB = ModuleLocalEngine.embedText(textB);
      return Math.max(0, ModuleLocalEngine.cosineSimilarity(vA, vB));
    }

    const tokA = new Set(String(textA || '').toLowerCase().split(/\W+/).filter((w) => w.length > 2));
    const tokB = new Set(String(textB || '').toLowerCase().split(/\W+/).filter((w) => w.length > 2));
    if (!tokA.size || !tokB.size) return 0;

    let inter = 0;
    for (const w of tokA) {
      if (tokB.has(w)) inter++;
    }
    return inter / Math.sqrt(tokA.size * tokB.size);
  }

  function lookupSemanticCache(query, threshold = 0.68) {
    const cache = loadCache();
    let best = null;
    let bestScore = threshold;

    for (const item of cache) {
      const sim = computeSemanticSim(query, item.query);
      if (sim > bestScore) {
        bestScore = sim;
        best = item;
      }
    }
    return best;
  }

  function storeInSemanticCache(query, passages, summary) {
    const cache = loadCache().filter((c) => c.query.toLowerCase() !== query.toLowerCase());
    cache.unshift({
      query,
      passages,
      summary,
      timestamp: Date.now()
    });
    saveCache(cache);
  }

  /* =========================================================================
   * 2. QUERY REFORMULATION & KEY-TERM EXTRACTION
   * ========================================================================= */
  function reformulateQuery(rawPrompt) {
    let cleaned = String(rawPrompt || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/^(tolong|bantu|coba|carikan|cari|jelaskan|apa itu|siapa itu|bagaimana cara|mengapa|kenapa|pengertian|definisi|info tentang|fakta tentang)\s+/i, '')
      .replace(/[?!.]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    let keyTerms = [];
    if (typeof MLReader !== 'undefined' && typeof MLReader.extractKeyPhrases === 'function') {
      keyTerms = MLReader.extractKeyPhrases(cleaned, 4);
    } else if (typeof ModuleLocalEngine !== 'undefined' && typeof ModuleLocalEngine.tokenize === 'function') {
      keyTerms = ModuleLocalEngine.tokenize(cleaned).contentLemmas.slice(0, 5);
    } else {
      keyTerms = cleaned.toLowerCase().split(/\s+/).filter((w) => w.length > 2).slice(0, 5);
    }

    const searchPhrase = cleaned.length <= 64 ? cleaned : keyTerms.slice(0, 4).join(' ');
    return {
      original: rawPrompt,
      searchPhrase: searchPhrase || cleaned,
      keyTerms
    };
  }

  /* =========================================================================
   * 3. PARALLEL LIVE CORS FETCHERS (WIKIPEDIA ID/EN + DUCKDUCKGO)
   * ========================================================================= */
  async function fetchWithTimeout(url, timeoutMs = FETCH_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchWikipediaPassages(searchPhrase, lang = 'id') {
    const encoded = encodeURIComponent(searchPhrase);
    const searchUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&srlimit=3&format=json&origin=*`;
    const searchData = await fetchWithTimeout(searchUrl);
    const hits = searchData?.query?.search;
    if (!Array.isArray(hits) || hits.length === 0) return [];

    const titles = hits.map((h) => h.title).join('|');
    const extractUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&titles=${encodeURIComponent(titles)}&format=json&origin=*`;
    const extractData = await fetchWithTimeout(extractUrl);
    const pages = extractData?.query?.pages;
    if (!pages) return [];

    const results = [];
    for (const page of Object.values(pages)) {
      if (!page || !page.extract) continue;
      const cleanExtract = page.extract.replace(/\s+/g, ' ').trim();
      if (cleanExtract.length < 30) continue;

      // Pecah menjadi paragraf/pasangan kalimat kandidat
      const sentences = cleanExtract.split(/(?<=[.!?])\s+/);
      const chunk = sentences.slice(0, 3).join(' ');
      results.push({
        title: page.title,
        text: chunk,
        source: `Wikipedia (${lang.toUpperCase()})`
      });
    }
    return results;
  }

  async function fetchDuckDuckGoPassages(searchPhrase) {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(searchPhrase)}&format=json&no_html=1&skip_disambig=1`;
    const data = await fetchWithTimeout(url);
    if (!data) return [];

    const results = [];
    if (data.AbstractText && data.AbstractText.length > 25) {
      results.push({
        title: data.Heading || searchPhrase,
        text: data.AbstractText.trim(),
        source: data.AbstractSource ? `DDG · ${data.AbstractSource}` : 'DuckDuckGo Knowledge'
      });
    }

    if (Array.isArray(data.RelatedTopics)) {
      for (const topic of data.RelatedTopics.slice(0, 3)) {
        if (topic && typeof topic.Text === 'string' && topic.Text.length > 25) {
          results.push({
            title: (topic.Text.split(' - ')[0] || searchPhrase).slice(0, 60),
            text: topic.Text.trim(),
            source: 'DuckDuckGo Topic'
          });
        }
      }
    }

    return results;
  }

  /* =========================================================================
   * 4. HYBRID BM25 + SEMANTIC VECTOR RE-RANKER & MMR SELECTOR
   * ========================================================================= */
  function computeBM25Score(queryTerms, docText, avgDocLen = 45) {
    const docTokens = String(docText || '').toLowerCase().split(/\W+/).filter(Boolean);
    const docLen = docTokens.length || 1;
    const tfMap = new Map();
    for (const t of docTokens) {
      tfMap.set(t, (tfMap.get(t) || 0) + 1);
    }

    const k1 = 1.5;
    const b = 0.75;
    let score = 0;

    for (const qTerm of queryTerms) {
      const subTerms = qTerm.toLowerCase().split(/\s+/);
      for (const term of subTerms) {
        const tf = tfMap.get(term) || 0;
        if (tf === 0) continue;
        const numerator = tf * (k1 + 1);
        const denominator = tf + k1 * (1 - b + b * (docLen / avgDocLen));
        score += numerator / denominator;
      }
    }

    return Math.min(score / Math.max(queryTerms.length, 1), 2.5) / 2.5;
  }

  function rankAndSelectMMR(query, keyTerms, candidates, topK = 3, lambda = 0.72) {
    if (!candidates.length) return [];

    const avgLen = candidates.reduce((acc, c) => acc + c.text.split(/\s+/).length, 0) / candidates.length;

    // 1. Hitung Hybrid Relevance Score (60% Semantic Vector + 40% BM25)
    const scored = candidates.map((cand) => {
      const semScore = computeSemanticSim(query, `${cand.title} ${cand.text}`);
      const bm25Score = computeBM25Score(keyTerms, `${cand.title} ${cand.text}`, avgLen);
      const relevance = (semScore * 0.6) + (bm25Score * 0.4);
      return { ...cand, relevance };
    }).filter((c) => c.relevance > 0.14);

    scored.sort((a, b) => b.relevance - a.relevance);
    if (scored.length <= 1) return scored;

    // 2. Maximal Marginal Relevance (MMR) untuk mencegah pengulangan fakta antar sumber
    const selected = [scored[0]];
    const remaining = scored.slice(1);

    while (selected.length < topK && remaining.length > 0) {
      let bestIdx = 0;
      let bestMMR = -Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const cand = remaining[i];
        let maxSimToSelected = 0;
        for (const sel of selected) {
          const red = computeSemanticSim(cand.text, sel.text);
          if (red > maxSimToSelected) maxSimToSelected = red;
        }
        const mmrScore = (lambda * cand.relevance) - ((1 - lambda) * maxSimToSelected);
        if (mmrScore > bestMMR) {
          bestMMR = mmrScore;
          bestIdx = i;
        }
      }

      selected.push(remaining[bestIdx]);
      remaining.splice(bestIdx, 1);
    }

    return selected;
  }

  /* =========================================================================
   * 5. PUBLIC RESEARCH API (STRUCTURED & TEXT SYNTHESIS)
   * ========================================================================= */
  async function searchStructured(promptText, options = {}) {
    const queryInfo = reformulateQuery(promptText);
    if (!queryInfo.searchPhrase) {
      return { query: '', passages: [], summary: '', fromCache: false };
    }

    // Cek Semantic Cache terlebih dahulu
    if (!options.bypassCache) {
      const cached = lookupSemanticCache(queryInfo.searchPhrase, 0.72);
      if (cached) {
        return {
          query: queryInfo.searchPhrase,
          passages: cached.passages,
          summary: cached.summary,
          fromCache: true
        };
      }
    }

    // Ambil kandidat dari 3 sumber secara paralel
    const [wikiId, wikiEn, ddg] = await Promise.all([
      fetchWikipediaPassages(queryInfo.searchPhrase, 'id'),
      fetchWikipediaPassages(queryInfo.searchPhrase, 'en'),
      fetchDuckDuckGoPassages(queryInfo.searchPhrase)
    ]);

    const allCandidates = [...wikiId, ...wikiEn, ...ddg];
    const topPassages = rankAndSelectMMR(queryInfo.searchPhrase, queryInfo.keyTerms, allCandidates, 3);

    if (topPassages.length === 0) {
      return { query: queryInfo.searchPhrase, passages: [], summary: '', fromCache: false };
    }

    const summary = topPassages
      .map((p) => `- **${p.title}** *(${p.source} · relevansi ${Math.round(p.relevance * 100)}%)*: ${p.text}`)
      .join('\n');

    storeInSemanticCache(queryInfo.searchPhrase, topPassages, summary);

    // Sinkronkan juga ke MLMemory jika aktif
    if (typeof MLMemory !== 'undefined' && typeof MLMemory.remember === 'function') {
      try {
        MLMemory.remember(`research_${queryInfo.searchPhrase.slice(0, 24)}`, topPassages[0].text);
      } catch (_) {}
    }

    return {
      query: queryInfo.searchPhrase,
      passages: topPassages,
      summary,
      fromCache: false
    };
  }

  async function search(promptText, options = {}) {
    const res = await searchStructured(promptText, options);
    return res.summary || '';
  }

  return {
    VERSION,
    search,
    searchStructured,
    reformulateQuery,
    lookupSemanticCache
  };
})();
