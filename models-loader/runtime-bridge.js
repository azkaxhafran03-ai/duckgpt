/**
 * DuckGPT — Runtime Bridge (Penghubung UI ke Local AI Runtime, Model Loader, & Thinking Engine)
 * File: models-loader/runtime-bridge.js
 */
(function (global) {
  'use strict';

  class RuntimeBridge {
    constructor() {
      this.activeModelId = 'modulelocal';
      this.activeThinking = 'low';
      this.initialized = false;
    }

    async init(defaultModelId = 'modulelocal') {
      this.activeModelId = defaultModelId;
      const bundle = await global.DuckModelLoader.loadModel(defaultModelId);
      const cfg = global.DuckModelConfigs?.[defaultModelId];
      if (cfg?.defaultThinking) {
        this.activeThinking = cfg.defaultThinking;
      }
      this.initialized = true;
      return bundle;
    }

    async switchModel(modelId) {
      const info = global.DuckModelRegistry?.getModelInfo(modelId);
      if (!info) {
        throw new Error(`[RuntimeBridge] Model "${modelId}" tidak ditemukan.`);
      }
      if (info.tier === 'cloud') {
        throw new Error(`[RuntimeBridge] Model cloud "${info.name}" menggunakan engine eksternal tersendiri (belum dihubungkan).`);
      }

      this.activeModelId = modelId;
      const bundle = await global.DuckModelLoader.loadModel(modelId);
      const cfg = global.DuckModelConfigs?.[modelId];
      if (cfg?.defaultThinking) {
        this.activeThinking = cfg.defaultThinking;
      }
      return bundle;
    }

    setThinking(mode) {
      if (!global.DuckThinking || !global.DuckThinking[mode]) {
        throw new Error(`[RuntimeBridge] Mode thinking "${mode}" tidak tersedia.`);
      }
      this.activeThinking = mode;
      return mode;
    }

    async ask(promptText, callbacks = {}) {
      if (!this.initialized) {
        await this.init(this.activeModelId);
      }

      const bundle = global.DuckModelLoader.getActiveModel();
      if (!bundle || bundle.info?.tier === 'cloud') {
        throw new Error('[RuntimeBridge] Tidak ada model lokal aktif.');
      }

      const thinkingMode = callbacks.thinking || this.activeThinking || 'low';
      const runner = global.DuckThinking?.[thinkingMode] || global.DuckThinking?.low;
      if (!runner) {
        throw new Error('[RuntimeBridge] Thinking Engine belum dimuat.');
      }

      return await runner.run(bundle, promptText, {
        sampling: callbacks.sampling,
        branches: callbacks.branches,
        onToken: callbacks.onToken,
        onThinkToken: callbacks.onThinkToken
      });
    }

    async trainAndSave(texts, options = {}) {
      if (!this.initialized) {
        await this.init(this.activeModelId);
      }

      const bundle = global.DuckModelLoader.getActiveModel();
      if (!bundle || !bundle.trainer) {
        throw new Error('[RuntimeBridge] Training Engine tidak tersedia untuk model aktif.');
      }

      // Opsional: latih ulang BPE tokenizer jika diminta
      if (options.trainTokenizer) {
        bundle.tokenizer.train(texts, options.targetVocabSize || 512, {
          minFreq: options.minFreq || 2,
          onProgress: options.onTokenizerProgress
        });
        bundle.engine.attachTokenizer(bundle.tokenizer);
      }

      const result = await bundle.trainer.trainEpoch(texts, {
        epochs: options.epochs || 3,
        learningRate: options.learningRate,
        onProgress: options.onProgress
      });

      await global.DuckModelLoader.saveCheckpoint(bundle.id);
      return result;
    }
  }

  global.DuckRuntimeBridge = new RuntimeBridge();
})(typeof window !== 'undefined' ? window : globalThis);
