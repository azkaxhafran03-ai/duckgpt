/**
 * DuckGPT — Models Loader: Manifest & Weights Validator
 * File: models-loader/validator.js
 */
(function (global) {
  'use strict';

  function validateManifest(manifest, expectedId = null) {
    const errors = [];
    if (!manifest || typeof manifest !== 'object') {
      return { valid: false, errors: ['Manifest kosong atau bukan objek JSON.'] };
    }
    if (!manifest.id) errors.push('Field "id" wajib ada.');
    if (expectedId && manifest.id !== expectedId) {
      errors.push(`ID manifest ("${manifest.id}") tidak cocok dengan "${expectedId}".`);
    }
    if (!manifest.name) errors.push('Field "name" wajib ada.');
    if (!manifest.architecture || typeof manifest.architecture !== 'object') {
      errors.push('Field "architecture" wajib berupa objek.');
    } else {
      const requiredNums = ['vocabSize', 'dim', 'nLayers', 'nHeads', 'hiddenDim', 'maxSeqLen'];
      for (const k of requiredNums) {
        if (typeof manifest.architecture[k] !== 'number' || manifest.architecture[k] <= 0) {
          errors.push(`architecture.${k} harus berupa angka positif.`);
        }
      }
      if (manifest.architecture.dim % manifest.architecture.nHeads !== 0) {
        errors.push('architecture.dim harus habis dibagi architecture.nHeads.');
      }
    }
    return { valid: errors.length === 0, errors };
  }

  function validateTokenizerData(tokData) {
    if (!tokData || typeof tokData !== 'object') {
      return { valid: false, errors: ['Data tokenizer kosong.'] };
    }
    if (!tokData.vocab || typeof tokData.vocab !== 'object') {
      return { valid: false, errors: ['Field "vocab" tidak ditemukan di tokenizer.json.'] };
    }
    if (!Array.isArray(tokData.merges)) {
      return { valid: false, errors: ['Field "merges" harus berupa array.'] };
    }
    return { valid: true, errors: [] };
  }

  function validateWeights(weights, arch) {
    const errors = [];
    if (!weights || typeof weights !== 'object') {
      return { valid: false, errors: ['Objek bobot kosong.'] };
    }
    const expectedEmb = arch.vocabSize * arch.dim;
    if (!weights.tokenEmbedding || weights.tokenEmbedding.length !== expectedEmb) {
      errors.push(`tokenEmbedding panjangnya harus ${expectedEmb}.`);
    }
    if (!weights.lmHead || weights.lmHead.length !== expectedEmb) {
      errors.push(`lmHead panjangnya harus ${expectedEmb}.`);
    }
    if (!Array.isArray(weights.layers) || weights.layers.length !== arch.nLayers) {
      errors.push(`Jumlah layer harus ${arch.nLayers}.`);
    }
    return { valid: errors.length === 0, errors };
  }

  global.DuckModelValidator = {
    validateManifest,
    validateTokenizerData,
    validateWeights
  };
})(typeof window !== 'undefined' ? window : globalThis);
