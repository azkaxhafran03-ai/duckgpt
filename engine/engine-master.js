/**
 * DuckGPT — Engine Master Bootloader
 */

const EngineMaster = (() => {
  'use strict';

  const ENGINE_VERSION = '6';
  const BASE_PATH = 'engine/';

  const MODULES = [
    'lib-kamus.js',
    'lib-animals.js',
    'lib-coding.js',
    'ml-websearch.js',
    'ml-reader.js',
    'ml-memory.js',
    'ml-reasoner.js',
    'modulelocal-1.0.js'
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
