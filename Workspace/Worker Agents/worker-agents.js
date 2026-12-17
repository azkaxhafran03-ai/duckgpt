/**
 * DuckGPT — Workspace: Worker Agents
 * File: Workspace/Worker Agents/worker-agents.js
 */
(function (global) {
  'use strict';

  const WORKERS = {
    coder: {
      id: 'coder',
      name: 'Coder Worker',
      role: 'Menulis, memperbaiki, dan menganalisis kode.',
      preferredModel: 'codex',
      async execute(task, context = {}) {
        const prompt = `[Worker: Coder]\nTugas: ${task}\nKonteks file: ${context.fileSummary || '-'}`;
        const res = await global.DuckRuntimeBridge.ask(prompt, {
          thinking: context.thinking || 'high'
        });
        return { worker: 'coder', task, output: res.text, thinking: res.thinking || '' };
      }
    },
    analyst: {
      id: 'analyst',
      name: 'Analyst Worker',
      role: 'Meringkas, merencanakan, dan memverifikasi logika.',
      preferredModel: 'atomiclocal',
      async execute(task, context = {}) {
        const prompt = `[Worker: Analyst]\nTugas: ${task}\nKonteks: ${context.fileSummary || '-'}`;
        const res = await global.DuckRuntimeBridge.ask(prompt, {
          thinking: context.thinking || 'medium'
        });
        return { worker: 'analyst', task, output: res.text, thinking: res.thinking || '' };
      }
    }
  };

  function listWorkers() {
    return Object.values(WORKERS);
  }

  function getWorker(id) {
    return WORKERS[id] || null;
  }

  global.DuckWorkers = {
    WORKERS,
    listWorkers,
    getWorker
  };
})(typeof window !== 'undefined' ? window : globalThis);
