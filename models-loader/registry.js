/**
 * DuckGPT — Models Loader: Model Registry
 * File: models-loader/registry.js
 */
(function (global) {
  'use strict';

  const MODEL_REGISTRY = {
    modulelocal: {
      id: 'modulelocal',
      name: 'ModuleLocal',
      tier: 'local',
      path: 'Model Center/Local Models/modulelocal',
      description: 'Model lokal paling ringan dan cepat untuk tugas singkat.',
      defaultThinking: 'low',
      capabilities: ['chat', 'fast']
    },
    atomiclocal: {
      id: 'atomiclocal',
      name: 'AtomicLocal',
      tier: 'local',
      path: 'Model Center/Local Models/atomiclocal',
      description: 'Model lokal seimbang untuk percakapan umum dan penalaran.',
      defaultThinking: 'medium',
      capabilities: ['chat', 'reasoning']
    },
    codex: {
      id: 'codex',
      name: 'Codex',
      tier: 'local',
      path: 'Model Center/Local Models/codex',
      description: 'Model lokal khusus pemrograman, debugging, dan analisis kode.',
      defaultThinking: 'high',
      capabilities: ['code', 'reasoning', 'agent']
    },
    hyperlocal: {
      id: 'hyperlocal',
      name: 'HyperLocal',
      tier: 'local',
      path: 'Model Center/Local Models/hyperlocal',
      description: 'Model lokal berkapasitas terbesar untuk konteks panjang & analisis berat.',
      defaultThinking: 'high',
      capabilities: ['chat', 'code', 'reasoning', 'agent']
    },
    sapphire: {
      id: 'sapphire',
      name: 'Sapphire',
      tier: 'cloud',
      path: 'Model Center/Cloud Models/sapphire',
      description: 'Model cloud serbaguna berkecepatan tinggi.',
      defaultThinking: 'medium',
      capabilities: ['chat', 'code', 'reasoning', 'vision']
    },
    'quantum-duck': {
      id: 'quantum-duck',
      name: 'Quantum Duck',
      tier: 'cloud',
      path: 'Model Center/Cloud Models/quantum-duck',
      description: 'Model cloud flagship untuk penalaran kompleks dan multi-agent.',
      defaultThinking: 'extra',
      capabilities: ['chat', 'code', 'reasoning', 'agent', 'vision']
    }
  };

  function getModelInfo(modelId) {
    return MODEL_REGISTRY[modelId] || null;
  }

  function listModels(filterTier = null) {
    const all = Object.values(MODEL_REGISTRY);
    if (!filterTier) return all;
    return all.filter((m) => m.tier === filterTier);
  }

  function hasModel(modelId) {
    return Object.prototype.hasOwnProperty.call(MODEL_REGISTRY, modelId);
  }

  global.DuckModelRegistry = {
    MODEL_REGISTRY,
    getModelInfo,
    listModels,
    hasModel
  };
})(typeof window !== 'undefined' ? window : globalThis);
