/**
 * DuckGPT — Multi-Agent Swarm Orchestrator (v18)
 */
const AgentSwarm = (() => {
  'use strict';

  const ROLE_META = {
    master: { label: 'Master', desc: 'Koordinator & pembagi tugas.' },
    programming: { label: 'Programming', desc: 'Spesialis kode, game Canvas, & Firebase.' },
    research: { label: 'Research', desc: 'Spesialis riset internet & logika.' },
    interactor: { label: 'Interactor', desc: 'Komunikator operator.' }
  };

  function pickEngine(modelName) {
    if (modelName === 'Codex 1.0' && typeof CodexEngine !== 'undefined') return CodexEngine;
    if (modelName === 'AtomicLocal 1.0' && typeof AtomicLocalEngine !== 'undefined') return AtomicLocalEngine;
    if (modelName === 'ModuleLocal 1.0' && typeof ModuleLocalEngine !== 'undefined') return ModuleLocalEngine;
    if (typeof AtomicLocalEngine !== 'undefined') return AtomicLocalEngine;
    if (typeof ModuleLocalEngine !== 'undefined') return ModuleLocalEngine;
    return null;
  }

  async function runAgent(agent, prompt, ctx) {
    const engine = pickEngine(agent?.model);
    if (!engine) {
      return { model: agent?.model || 'Local', answer: `[${agent?.name || 'Agent'}] Engine tidak tersedia.` };
    }
    const agentPrompt = agent?.instruction
      ? `[Peran: ${agent.name} - ${agent.instruction}]\nPermintaan Operator: ${prompt}`
      : prompt;
    if (typeof engine.generate === 'function') {
      return await engine.generate(agentPrompt, ctx);
    }
    return { model: agent.model, answer: '' };
  }

  async function executePipeline(prompt, ctx = {}) {
    const agents = Array.isArray(ctx.agents) && ctx.agents.length ? ctx.agents : [
      { name: 'DuckMaster', role: 'master', model: 'AtomicLocal 1.0' },
      { name: 'DuckCoder', role: 'programming', model: 'Codex 1.0' },
      { name: 'DuckResearcher', role: 'research', model: 'AtomicLocal 1.0' },
      { name: 'DuckInteractor', role: 'interactor', model: 'AtomicLocal 1.0' }
    ];

    const isCoding = /\b(buat|bikin|code|kode|html|css|js|javascript|game|app|aplikasi|web|firebase|canvas)\b/i.test(prompt);
    const primaryAgent = isCoding
      ? (agents.find((a) => a.role === 'programming') || agents[0])
      : (agents.find((a) => a.role === 'research') || agents[0]);

    const res = await runAgent(primaryAgent, prompt, ctx);
    return {
      model: `Multi-Agent Swarm (${primaryAgent.name} · ${primaryAgent.model})`,
      answer: res?.answer || String(res || '')
    };
  }

  async function streamPipeline(prompt, ctx = {}, callbacks = {}) {
    if (typeof callbacks.onToken === 'function') {
      callbacks.onToken('Tim Agen sedang berkoordinasi...');
    }
    const finalRes = await executePipeline(prompt, ctx);
    if (typeof callbacks.onToken === 'function') {
      callbacks.onToken(finalRes.answer);
    }
    return finalRes;
  }

  return { ROLE_META, executePipeline, streamPipeline };
})();
