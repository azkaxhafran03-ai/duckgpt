/**
 * DuckGPT — Engine Master Bootloader
 */

const EngineMaster = (() => {
  'use strict';

  const ENGINE_VERSION = '18';
  const BASE_PATH = 'engine/';

  const CORE_MODULES = [
    // 1. Shared Memory & Shared Personality
    'shared memory/ml-memory.js',
    'shared personality engine/duck-personality.js',

    // 2. Live Code Runner & Multi-Agent Swarm
    'code_runner/duck-runner.js',
    'agents/agent-swarm.js',

    // 3. ModuleLocal 1.0
    'module_local/lib-kamus.js',
    'module_local/lib-animals.js',
    'module_local/lib-coding.js',
    'module_local/web-researcher.js',
    'module_local/ml-reader.js',
    'module_local/ml-reasoner.js',
    'module_local/modulelocal-1.0.js'
  ];

  const ATOMIC_MODULES = [
    'atomic_local/atomic-tokenizer.js',
    'atomic_local/atomic-planner.js',
    'atomic_local/atomic-logic.js',
    'atomic_local/atomic-knowledge.js',
    'atomic_local/atomic-architect.js',
    'atomic_local/atomic-critic.js',
    'atomic_local/atomic-local-1.0.js'
  ];

  const CODEX_MODULES = [
    'codex_1.0/codex-spec-parser.js',
    'codex_1.0/codex-ui-composer.js',
    'codex_1.0/codex-game-scaffold.js',
    'codex_1.0/codex-firebase-bridge.js',
    'codex_1.0/codex-syntax-verifier.js',
    'codex_1.0/codex-1.0.js'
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
    for (const file of CORE_MODULES) {
      try {
        await loadScript(file);
      } catch (err) {
        if (file.includes('web-researcher.js')) {
          console.warn('[EngineMaster] Modul opsional dilewati:', file);
        } else {
          throw err;
        }
      }
    }

    for (const file of ATOMIC_MODULES) {
      try {
        await loadScript(file);
      } catch (err) {
        console.warn('[EngineMaster] Modul AtomicLocal gagal dimuat:', file, err);
      }
    }

    for (const file of CODEX_MODULES) {
      try {
        await loadScript(file);
      } catch (err) {
        console.warn('[EngineMaster] Modul Codex 1.0 gagal dimuat:', file, err);
      }
    }

    window.dispatchEvent(new CustomEvent('EngineMasterReady', {
      detail: { version: ENGINE_VERSION }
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
    CORE_MODULES,
    ATOMIC_MODULES,
    CODEX_MODULES,
    ENGINE_VERSION
  };
})();
