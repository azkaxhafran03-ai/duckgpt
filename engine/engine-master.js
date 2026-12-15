/**
 * DuckGPT — Engine Master Bootloader
 * Satu pintu pemuat untuk seluruh modul & library di folder engine/
 */

const EngineMaster = (() => {
  'use strict';

  // Ubah angka versi ini sekali saja saat update kode agar browser selalu ambil versi terbaru
  const ENGINE_VERSION = '5';
  const BASE_PATH = 'engine/';

  // Cukup daftarkan semua file JS di folder engine/ di sini (urutan dari library dasar ke orchestrator)
  const MODULES = [
    'lib-kamus.js',
    'lib-animals.js',
    'lib-coding.js',
    'ml-reader.js',
    'ml-memory.js',
    'ml-reasoner.js',
    'modulelocal-1.0.js'
    // Nanti kalau ada file baru, tinggal tambah di bawah ini, misal:
    // 'lib-matematika.js',
  ];

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `${BASE_PATH}${src}?v=${ENGINE_VERSION}`;
      script.async = false;
      script.onload = () => resolve(src);
      script.onerror = () => reject(new Error(`Gagal memuat modul: ${src}`));
      document.head.appendChild(script);
    });
  }

  async function boot() {
    for (const file of MODULES) {
      await loadScript(file);
    }
    window.dispatchEvent(new CustomEvent('EngineMasterReady', {
      detail: { version: ENGINE_VERSION, modules: MODULES }
    }));
  }

  const ready = boot();

  return {
    ready,
    MODULES,
    ENGINE_VERSION
  };
})();
