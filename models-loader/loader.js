/**
 * DuckGPT — Models Loader: Unified Model Loader
 * File: models-loader/loader.js
 */
(function (global) {
  'use strict';

  function hydrateWeights(raw) {
    if (!raw) return null;
    const toF32 = (v) => (v instanceof Float32Array ? v : new Float32Array(v));
    return {
      config: { ...raw.config },
      tokenEmbedding: toF32(raw.tokenEmbedding),
      finalNorm: toF32(raw.finalNorm),
      lmHead: toF32(raw.lmHead),
      layers: raw.layers.map((layer) => ({
        attnNorm: toF32(layer.attnNorm),
        wq: toF32(layer.wq),
        wk: toF32(layer.wk),
        wv: toF32(layer.wv),
        wo: toF32(layer.wo),
        ffnNorm: toF32(layer.ffnNorm),
        w1: toF32(layer.w1),
        w2: toF32(layer.w2),
        w3: toF32(layer.w3)
      }))
    };
  }

  class ModelLoader {
    constructor() {
      this.loadedModels = new Map(); // modelId -> { info, manifest, tokenizer, engine, trainer }
      this.activeModelId = null;
    }

    async _fetchJSON(url) {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      }
    }

    async loadModel(modelId, options = {}) {
      const registry = global.DuckModelRegistry;
      const validator = global.DuckModelValidator;
      const cacheDB = global.DuckCacheDB;
      const TokenizerMod = global.DuckTokenizer;
      const InferenceMod = global.DuckInference;
      const TrainerMod = global.DuckTrainer;

      if (!registry || !registry.hasModel(modelId)) {
        throw new Error(`[ModelLoader] Model "${modelId}" tidak terdaftar di registry.`);
      }

      // Gunakan instance yang sudah aktif di memori jika tidak diminta reload
      if (!options.forceReload && this.loadedModels.has(modelId)) {
        this.activeModelId = modelId;
        return this.loadedModels.get(modelId);
      }

      const info = registry.getModelInfo(modelId);

      // Cloud model ditangani adapter terpisah
      if (info.tier === 'cloud') {
        const bundle = { info, tier: 'cloud', ready: true };
        this.loadedModels.set(modelId, bundle);
        this.activeModelId = modelId;
        return bundle;
      }

      // 1. Cek cache IndexedDB
      let cached = null;
      if (!options.skipCache && cacheDB) {
        try {
          cached = await cacheDB.getModelCache(modelId);
        } catch {
          cached = null;
        }
      }

      // 2. Muat manifest.json
      const manifest = (await this._fetchJSON(`${info.path}/manifest.json`)) || cached?.manifest;
      if (manifest && validator) {
        const mCheck = validator.validateManifest(manifest, modelId);
        if (!mCheck.valid) {
          throw new Error(`[ModelLoader] Manifest invalid untuk ${modelId}: ${mCheck.errors.join('; ')}`);
        }
      }

      const arch = manifest?.architecture || options.architecture || {
        vocabSize: 265,
        dim: 64,
        nLayers: 2,
        nHeads: 4,
        hiddenDim: 128,
        maxSeqLen: 128
      };

      // 3. Muat tokenizer
      const tokenizer = new TokenizerMod.BPETokenizer();
      const diskTok = await this._fetchJSON(`${info.path}/tokenizer.json`);
      const tokData = diskTok || cached?.tokenizer || null;
      if (tokData && (!validator || validator.validateTokenizerData(tokData).valid)) {
        tokenizer.loadJSON(tokData);
      }

      // Pastikan vocabSize selaras dengan tokenizer aktif
      arch.vocabSize = tokenizer.vocabSize;

      // 4. Muat bobot dari weights/ atau IndexedDB cache; fallback ke inisialisasi baru
      let weights = null;
      const diskWeights = manifest?.weightsFile
        ? await this._fetchJSON(`${info.path}/weights/${manifest.weightsFile}`)
        : null;

      const rawWeights = diskWeights || cached?.weights || null;
      if (rawWeights) {
        const candidate = hydrateWeights(rawWeights);
        if (!validator || validator.validateWeights(candidate, arch).valid) {
          weights = candidate;
        }
      }

      if (!weights) {
        weights = InferenceMod.createRandomWeights(arch, manifest?.seed || 42);
      }

      // 5. Bangun InferenceEngine & TrainingEngine bersama
      const engine = new InferenceMod.InferenceEngine({ config: arch, weights, tokenizer });
      const trainer = TrainerMod ? new TrainerMod.TrainingEngine(engine, manifest?.training || {}) : null;

      const bundle = {
        id: modelId,
        info,
        manifest: manifest || { id: modelId, name: info.name, architecture: arch },
        tokenizer,
        engine,
        trainer,
        source: diskWeights ? 'disk' : cached?.weights ? 'indexeddb' : 'initialized'
      };

      this.loadedModels.set(modelId, bundle);
      this.activeModelId = modelId;
      return bundle;
    }

    async saveCheckpoint(modelId = this.activeModelId) {
      const bundle = this.loadedModels.get(modelId);
      if (!bundle || bundle.info.tier === 'cloud' || !bundle.trainer) {
        throw new Error(`[ModelLoader] Tidak ada model lokal aktif untuk disimpan.`);
      }
      await global.DuckCacheDB.saveModelCache(modelId, {
        manifest: bundle.manifest,
        tokenizer: bundle.tokenizer.exportJSON(),
        weights: bundle.trainer.exportWeightsJSON()
      });
      return true;
    }

    getActiveModel() {
      return this.activeModelId ? this.loadedModels.get(this.activeModelId) || null : null;
    }
  }

  global.DuckModelLoader = new ModelLoader();
})(typeof window !== 'undefined' ? window : globalThis);
