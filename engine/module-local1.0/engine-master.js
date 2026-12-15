/**
 * DuckGPT — Engine Master Bootloader (Arsitektur 3 Folder: memory, personality, modulelocal)
 */

const EngineMaster = (() => {
  'use strict';

  const ENGINE_VERSION = '8';
  const BASE_PATH = 'engine/';

  const MODULES = [
    // Folder 1: Shared Memory
    'memory/ml-memory.js',

    // Folder 2: Shared Personality Engine
    'personality/duck-personality.js',

    // Folder 3: ModuleLocal 1.0 Core & Libraries
    'modulelocal/lib-kamus.js',
    'modulelocal/lib-animals.js',
    'modulelocal/lib-coding.js',
    'modulelocal/web-researcher.js',
    'modulelocal/ml-reader.js',
    'modulelocal/ml-reasoner.js',
    'modulelocal/modulelocal-1.0.js'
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
