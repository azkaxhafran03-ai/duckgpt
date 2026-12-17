/**
 * DuckGPT — Workspace: Agent Manager
 * File: Workspace/Agent Manager/agent-manager.js
 */
(function (global) {
  'use strict';

  class AgentManager {
    constructor() {
      this.logs = [];
    }

    getLogs() {
      return this.logs.slice(-50);
    }

    _record(entry) {
      this.logs.push({ time: new Date().toLocaleTimeString('id-ID'), ...entry });
      if (this.logs.length > 50) this.logs.shift();
    }

    async dispatch(goal, options = {}) {
      this._record({ type: 'dispatch', goal });
      const res = await global.DuckMasterAgent.run(goal, options);
      this._record({ type: 'complete', goal, steps: res.steps });
      return res;
    }

    async runWorker(workerId, task, context = {}) {
      const worker = global.DuckWorkers?.getWorker(workerId);
      if (!worker) throw new Error(`[AgentManager] Worker "${workerId}" tidak ditemukan.`);
      this._record({ type: 'worker', worker: workerId, task });
      return await worker.execute(task, context);
    }
  }

  global.DuckAgentManager = new AgentManager();
})(typeof window !== 'undefined' ? window : globalThis);
