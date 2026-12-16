/**
 * ModuleLocal 1.0 — Web Researcher (engine/module_local/web-researcher.js)
 */

const MLWebSearch = (() => {
  'use strict';

  function isOnline() {
    return typeof navigator !== 'undefined' ? Boolean(navigator.onLine) : false;
  }

  function cleanQuery(rawText) {
    return String(rawText || '')
      .replace(/^(?:tolong\s+)?(?:carikan|cari|search|googling|jelaskan|sebutkan|kasih\s+tahu|apa\s+itu|siapa\s+itu|siapa|apa\s+yang\s+dimaksud\s+dengan|info\s+tentang|tentang|daftar|rekomendasi)\s+/i, '')
      .replace(/[?!.]+$/g, '')
      .trim();
  }

  async function searchWikipedia(query, lang = 'id') {
    const searchUrl =
      `https://${lang}.wikipedia.org/w/api.php?action=query&list=search` +
      `&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json&origin=*`;

    const res = await fetch(searchUrl);
    if (!res.ok) return null;
    const data = await res.json();
    const hits = data?.query?.search || [];
    if (hits.length === 0) return null;

    const topTitle = hits[0].title;
    const summaryUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`;
    const sumRes = await fetch(summaryUrl);
    if (!sumRes.ok) {
      const snippet = hits[0].snippet.replace(/<[^>]+>/g, '');
      return { title: topTitle, extract: snippet, source: `Wikipedia (${lang.toUpperCase()})` };
    }

    const sumData = await sumRes.json();
    if (!sumData.extract) return null;

    return {
      title: sumData.title || topTitle,
      extract: sumData.extract,
      source: `Wikipedia (${lang.toUpperCase()})`
    };
  }

  async function searchDuckDuckGo(query) {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.AbstractText) {
      return {
        title: data.Heading || query,
        extract: data.AbstractText,
        source: data.AbstractSource || 'DuckDuckGo'
      };
    }
    return null;
  }

  async function search(rawPrompt) {
    if (!isOnline()) {
      return { online: false, found: false, reason: 'offline' };
    }

    const query = cleanQuery(rawPrompt);
    if (!query || query.length < 2) {
      return { online: true, found: false, reason: 'empty_query' };
    }

    try {
      let result = await searchWikipedia(query, 'id');
      if (!result) result = await searchDuckDuckGo(query);
      if (!result) result = await searchWikipedia(query, 'en');

      if (result) {
        return {
          online: true,
          found: true,
          query,
          title: result.title,
          summary: result.extract,
          source: result.source
        };
      }

      return { online: true, found: false, query, reason: 'no_results' };
    } catch (err) {
      return { online: true, found: false, query, reason: err.message };
    }
  }

  return {
    isOnline,
    search,
    cleanQuery
  };
})();
