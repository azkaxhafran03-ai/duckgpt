/**
 * AtomicLocal 1.0 — File 4/7: Structured Knowledge Base & Multi-Source Deep Researcher
 * Menggabungkan ensiklopedia offline terstruktur dengan pencarian internet multi-sumber.
 */

const AtomicKnowledge = (() => {
  'use strict';

  const STRUCTURED_KB = [
    {
      keys: ['html', 'dom', 'struktur web'],
      title: 'HTML & DOM (Document Object Model)',
      summary: 'HTML menyusun kerangka halaman web memakai elemen semantik, sedangkan DOM merepresentasikan struktur tersebut sebagai pohon objek yang bisa dimanipulasi JavaScript secara real-time.',
      details: [
        'Gunakan tag semantik (`<header>`, `<main>`, `<section>`) agar struktur bersih dan mudah dikelola.',
        'Manipulasi DOM massal sebaiknya memakai `DocumentFragment` atau `innerHTML` sekali jalan agar rendering browser tetap cepat.'
      ]
    },
    {
      keys: ['javascript', 'js', 'async', 'promise', 'event loop'],
      title: 'JavaScript Modern & Asynchronous Runtime',
      summary: 'JavaScript berjalan di atas single-threaded Event Loop yang menangani operasi non-blocking lewat Promise dan sintaks `async/await`.',
      details: [
        'Gunakan `const` secara default dan `let` hanya untuk variabel yang nilainya berubah.',
        'Selalu bungkus operasi I/O (`fetch`, `IndexedDB`, `File System API`) dengan `try...catch` agar UI tidak pernah macet saat terjadi galat.'
      ]
    },
    {
      keys: ['threejs', 'three.js', 'webgl', '3d', 'shader'],
      title: 'Three.js & WebGL 3D Rendering',
      summary: 'Three.js mempermudah pembuatan grafis 3D berbasis WebGL di browser melalui arsitektur Scene, Camera, Renderer, Mesh (Geometry + Material), dan Lighting.',
      details: [
        'Gunakan `requestAnimationFrame` dengan `THREE.Clock().getDelta()` agar kecepatan animasi konsisten di semua refresh rate layar.',
        'Bersihkan `geometry.dispose()` dan `material.dispose()` saat menghapus objek agar memori GPU tidak bocor.'
      ]
    },
    {
      keys: ['firebase', 'realtime database', 'firestore', 'auth'],
      title: 'Firebase Cloud & Realtime Sync',
      summary: 'Firebase menyediakan backend siap pakai untuk autentikasi pengguna, database realtime JSON/dokumen, dan hosting aplikasi web statis maupun dinamis.',
      details: [
        'Simpan konfigurasi `apiKey` dan `databaseURL` per workspace agar tiap proyek terisolasi.',
        'Terapkan aturan keamanan (Security Rules) sebelum memublikasikan database ke publik.'
      ]
    },
    {
      keys: ['algoritma', 'big o', 'kompleksitas', 'struktur data'],
      title: 'Algoritma & Struktur Data Dasar',
      summary: 'Pemilihan struktur data menentukan kecepatan aplikasi: `Array` cepat untuk akses indeks `O(1)`, sedangkan `Set` dan `Map` cepat untuk pencarian kunci `O(1)`.',
      details: [
        'Gunakan `Set` untuk mengecek duplikasi atau daftar kata berhenti (*stopwords*) jauh lebih cepat daripada `Array.includes()`.'
      ]
    },
    {
      keys: ['makanan', 'kuliner', 'makanan terenak'],
      title: 'Daftar Kuliner Populer Dunia & Nusantara',
      summary: 'Kuliner Indonesia seperti Rendang, Nasi Goreng, dan Sate secara konsisten masuk jajaran hidangan terbaik dunia bersama Sushi, Ramen, Pizza Neapolitan, dan Tom Yum.',
      details: [
        '1. Rendang (Sumatra Barat, Indonesia)',
        '2. Nasi Goreng (Indonesia)',
        '3. Sushi & Ramen (Jepang)',
        '4. Pizza Neapolitan (Italia)',
        '5. Sate & Soto (Indonesia)'
      ]
    }
  ];

  function lookupLocalKB(queryText, keywords = []) {
    const q = String(queryText || '').toLowerCase();
    let bestEntry = null;
    let bestScore = 0;

    for (const entry of STRUCTURED_KB) {
      let score = 0;
      for (const k of entry.keys) {
        if (q.includes(k)) score += 3;
      }
      for (const kw of keywords) {
        if (entry.keys.some((k) => k.includes(kw) || kw.includes(k))) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    return bestScore >= 2 ? bestEntry : null;
  }

  async function fetchWikipediaSummary(query, lang = 'id') {
    const searchUrl =
      `https://${lang}.wikipedia.org/w/api.php?action=query&list=search` +
      `&srsearch=${encodeURIComponent(query)}&srlimit=2&format=json&origin=*`;

    const res = await fetch(searchUrl);
    if (!res.ok) return null;
    const data = await res.json();
    const hits = data?.query?.search || [];
    if (hits.length === 0) return null;

    const title = hits[0].title;
    const sumRes = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`);
    if (!sumRes.ok) return null;

    const sumData = await sumRes.json();
    if (!sumData.extract) return null;

    return {
      title: sumData.title || title,
      summary: sumData.extract,
      source: `Wikipedia (${lang.toUpperCase()})`
    };
  }

  async function investigate(queryText, keywords = [], options = {}) {
    const deepMode = Boolean(options.deepMode);
    const localHit = lookupLocalKB(queryText, keywords);

    // Cek juga library hewan atau kamus lokal jika relevan
    let animalHit = null;
    if (typeof LibAnimals !== 'undefined') {
      const matches = LibAnimals.findInText(queryText.toLowerCase(), keywords);
      if (matches.length > 0 && matches[0].ciri) {
        animalHit = matches[0];
      }
    }

    let webHit = null;
    const isOnline = typeof navigator !== 'undefined' && navigator.onLine;
    if (isOnline && options.allowWeb !== false) {
      const cleaned = typeof MLWebSearch !== 'undefined'
        ? MLWebSearch.cleanQuery(queryText)
        : queryText.replace(/^(apa itu|siapa itu|jelaskan|sebutkan|cari)\s+/i, '').replace(/[?!.]+$/g, '').trim();

      if (cleaned.length >= 2) {
        try {
          webHit = await fetchWikipediaSummary(cleaned, 'id');
          if (!webHit && deepMode) {
            webHit = await fetchWikipediaSummary(cleaned, 'en');
          }
        } catch (_) {
          webHit = null;
        }
      }
    }

    return {
      found: Boolean(localHit || animalHit || webHit),
      localHit,
      animalHit,
      webHit
    };
  }

  return {
    investigate,
    lookupLocalKB
  };
})();
