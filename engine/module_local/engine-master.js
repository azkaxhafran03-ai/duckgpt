/**
 * DuckGPT — Engine Master Bootloader
 */

const EngineMaster = (() => {
  'use strict';

  const ENGINE_VERSION = '10';
  const BASE_PATH = 'engine/';

  const MODULES = [
    'shared memory/ml-memory.js',
    'shared personality engine/duck-personality.js',
    'module_local/lib-kamus.js',
    'module_local/lib-animals.js',
    'module_local/lib-coding.js',
    'module_local/web-researcher.js',
    'module_local/ml-reader.js',
    'module_local/ml-reasoner.js',
    'module_local/modulelocal-1.0.js'
  ];

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const encodedPath = encodeURI(`${BASE_PATH}${src}`) + `?v=${ENGINE_VERSION}`;
      const script = document.createElement('script');
      script.src = encodedPath;
      script.async = false;
      script.onload = () => resolve(src);
      script.onerror = () => reject(new Error(`File tidak ditemukan di: ${BASE_PATH}${src}`));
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

  const ready = boot().catch((err) => {
    console.error('[EngineMaster]', err);
    const box = document.getElementById('pageContainer');
    if (box) {
      box.innerHTML = `<div style="padding:24px;color:#ef4444;font-family:monospace;">
        <strong>Gagal Memuat Engine:</strong><br>${err.message}
      </div>`;
    }
    throw err;
  });

  return {
    ready,
    MODULES,
    ENGINE_VERSION
  };
})();
