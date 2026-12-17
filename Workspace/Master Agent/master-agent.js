/**
 * DuckGPT — Workspace: Master Agent
 * File: Workspace/Master Agent/master-agent.js
 */
(function (global) {
  'use strict';

  class MasterAgent {
    plan(goal) {
      const lower = String(goal || '').toLowerCase();
      const tasks = [];

      if (/kode|code|script|bug|error|fungsi|js|html/.test(lower)) {
        tasks.push({ worker: 'coder', task: `Kerjakan tugas kode berikut: ${goal}` });
        tasks.push({ worker: 'analyst', task: `Periksa ulang alur dan potensi error dari solusi: ${goal}` });
      } else {
        tasks.push({ worker: 'analyst', task: `Analisis dan susun jawaban terstruktur untuk: ${goal}` });
      }
      return tasks;
    }

    async run(goal, options = {}) {
      const onStep = typeof options.onStep === 'function' ? options.onStep : null;
      const tasks = this.plan(goal);
      const files = global.DuckFileExplorer ? global.DuckFileExplorer.listFiles().join(', ') : '-';
      const results = [];

      for (let i = 0; i < tasks.length; i++) {
        const step = tasks[i];
        const worker = global.DuckWorkers?.getWorker(step.worker);
        if (!worker) continue;

        if (onStep) {
          onStep({ phase: 'start', step: i + 1, total: tasks.length, worker: worker.name, task: step.task });
        }

        const res = await worker.execute(step.task, {
          fileSummary: files,
          thinking: options.thinking
        });
        results.push(res);

        if (onStep) {
          onStep({ phase: 'done', step: i + 1, total: tasks.length, worker: worker.name, result: res });
        }
      }

      return {
        goal,
        steps: tasks.length,
        results,
        summary: results.map((r) => `[${r.worker.toUpperCase()}]\n${r.output}`).join('\n\n')
      };
    }
  }

  global.DuckMasterAgent = new MasterAgent();
})(typeof window !== 'undefined' ? window : globalThis);
