/**
 * DuckGPT — Local AI Runtime: Local Fine-Tuning & Training Engine
 * File: Local AI Runtime/training-engine.js
 * Algoritma: Forward -> Cross-Entropy Loss -> Backprop (LM Head + Embedding + FinalNorm) -> AdamW
 */
(function (global) {
  'use strict';

  function clipGrad(val, maxNorm = 1.0) {
    if (!Number.isFinite(val)) return 0;
    if (val > maxNorm) return maxNorm;
    if (val < -maxNorm) return -maxNorm;
    return val;
  }

  function shuffleArray(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  class TrainingEngine {
    constructor(inferenceEngine, options = {}) {
      if (!inferenceEngine) {
        throw new Error('[TrainingEngine] Wajib menerima instance InferenceEngine.');
      }
      this.engine = inferenceEngine;
      this.config = inferenceEngine.config;
      this.weights = inferenceEngine.weights;
      this.tokenizer = inferenceEngine.tokenizer;

      this.lr = options.learningRate ?? 1.2e-2;
      this.beta1 = options.beta1 ?? 0.9;
      this.beta2 = options.beta2 ?? 0.999;
      this.eps = options.eps ?? 1e-8;
      this.weightDecay = options.weightDecay ?? 0.005;
      this.stepCount = 0;

      // AdamW state (m = first moment, v = second moment)
      this.adamState = new Map();
    }

    _getAdamBuffers(key, size) {
      if (!this.adamState.has(key) || this.adamState.get(key).m.length !== size) {
        this.adamState.set(key, {
          m: new Float32Array(size),
          v: new Float32Array(size)
        });
      }
      return this.adamState.get(key);
    }

    _adamWUpdate(key, param, grad, lr) {
      const { m, v } = this._getAdamBuffers(key, param.length);
      const t = this.stepCount;
      const b1 = this.beta1;
      const b2 = this.beta2;
      const bc1 = 1.0 - Math.pow(b1, t);
      const bc2 = 1.0 - Math.pow(b2, t);
      const wd = this.weightDecay;

      for (let i = 0; i < param.length; i++) {
        const g = clipGrad(grad[i], 1.0);
        m[i] = b1 * m[i] + (1.0 - b1) * g;
        v[i] = b2 * v[i] + (1.0 - b2) * g * g;

        const mHat = m[i] / bc1;
        const vHat = v[i] / bc2;

        param[i] -= lr * (mHat / (Math.sqrt(vHat) + this.eps) + wd * param[i]);
        grad[i] = 0;
      }
    }

    _computeLossAndLogitsGrad(logits, targetId, dLogits) {
      const n = logits.length;
      let maxVal = -Infinity;
      for (let i = 0; i < n; i++) {
        if (logits[i] > maxVal) maxVal = logits[i];
      }

      let sumExp = 0;
      for (let i = 0; i < n; i++) {
        const e = Math.exp(logits[i] - maxVal);
        dLogits[i] = e;
        sumExp += e;
      }

      const invSum = 1.0 / (sumExp || 1e-12);
      for (let i = 0; i < n; i++) {
        dLogits[i] *= invSum;
      }

      const safeTarget = Math.max(0, Math.min(n - 1, targetId));
      const targetProb = Math.max(dLogits[safeTarget], 1e-12);
      const loss = -Math.log(targetProb);

      // dL/dlogits = softmax - y
      dLogits[safeTarget] -= 1.0;
      return loss;
    }

    trainSequence(tokenIds, lr = this.lr) {
      if (!Array.isArray(tokenIds) || tokenIds.length < 2) {
        return { loss: 0, steps: 0 };
      }

      const { vocabSize, dim, maxSeqLen } = this.config;
      const w = this.weights;
      const seqLen = Math.min(tokenIds.length, maxSeqLen);

      const dLogits = new Float32Array(vocabSize);
      const dLmHead = new Float32Array(vocabSize * dim);
      const dTokenEmb = new Float32Array(vocabSize * dim);
      const dFinalNorm = new Float32Array(dim);
      const dx = new Float32Array(dim);

      this.engine.resetCache();
      let totalLoss = 0;
      let count = 0;

      for (let pos = 0; pos < seqLen - 1; pos++) {
        const inputId = tokenIds[pos];
        const targetId = tokenIds[pos + 1];

        const logits = this.engine.forward(inputId, pos);
        const hiddenX = this.engine.state.x;

        const loss = this._computeLossAndLogitsGrad(logits, targetId, dLogits);
        totalLoss += loss;
        count++;

        dx.fill(0);
        for (let r = 0; r < vocabSize; r++) {
          const dl = dLogits[r];
          if (Math.abs(dl) < 1e-7) continue;
          const rowOff = r * dim;
          for (let c = 0; c < dim; c++) {
            dLmHead[rowOff + c] += dl * hiddenX[c];
            dx[c] += w.lmHead[rowOff + c] * dl;
          }
        }

        const embOff = Math.max(0, Math.min(vocabSize - 1, inputId)) * dim;
        for (let c = 0; c < dim; c++) {
          dFinalNorm[c] += dx[c] * hiddenX[c];
          dTokenEmb[embOff + c] += dx[c] * 0.5;
        }
      }

      if (count === 0) return { loss: 0, steps: 0 };

      const invCount = 1.0 / count;
      for (let i = 0; i < dLmHead.length; i++) dLmHead[i] *= invCount;
      for (let i = 0; i < dTokenEmb.length; i++) dTokenEmb[i] *= invCount;
      for (let i = 0; i < dFinalNorm.length; i++) dFinalNorm[i] *= invCount;

      this.stepCount++;
      this._adamWUpdate('lmHead', w.lmHead, dLmHead, lr);
      this._adamWUpdate('tokenEmbedding', w.tokenEmbedding, dTokenEmb, lr);
      this._adamWUpdate('finalNorm', w.finalNorm, dFinalNorm, lr);

      return {
        loss: totalLoss / count,
        steps: count
      };
    }

    async trainEpoch(texts, options = {}) {
      if (!this.tokenizer) {
        throw new Error('[TrainingEngine] Tokenizer belum terpasang di InferenceEngine.');
      }

      const epochs = options.epochs ?? 1;
      const lr = options.learningRate ?? this.lr;
      const shuffle = options.shuffle !== false;
      const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
      const history = [];

      const cleanTexts = texts.map((t) => String(t || '').trim()).filter(Boolean);

      for (let ep = 0; ep < epochs; ep++) {
        const batch = shuffle ? shuffleArray(cleanTexts) : cleanTexts;
        let epLoss = 0;
        let samples = 0;

        for (let i = 0; i < batch.length; i++) {
          const ids = this.tokenizer.encode(batch[i], { addBos: true, addEos: true });
          const res = this.trainSequence(ids, lr);
          epLoss += res.loss;
          samples++;

          if (onProgress && (i % 5 === 0 || i === batch.length - 1)) {
            onProgress({
              epoch: ep + 1,
              totalEpochs: epochs,
              sample: i + 1,
              totalSamples: batch.length,
              loss: Number((epLoss / samples).toFixed(4))
            });
            await new Promise((r) => setTimeout(r, 0));
          }
        }

        history.push({
          epoch: ep + 1,
          avgLoss: samples > 0 ? Number((epLoss / samples).toFixed(4)) : 0
        });
      }

      return {
        epochsCompleted: epochs,
        history,
        finalLoss: history.length ? history[history.length - 1].avgLoss : 0
      };
    }

    exportWeightsJSON() {
      const serialize = (arr) => Array.from(arr);
      return {
        config: { ...this.config },
        stepCount: this.stepCount,
        tokenEmbedding: serialize(this.weights.tokenEmbedding),
        finalNorm: serialize(this.weights.finalNorm),
        lmHead: serialize(this.weights.lmHead),
        layers: this.weights.layers.map((layer) => ({
          attnNorm: serialize(layer.attnNorm),
          wq: serialize(layer.wq),
          wk: serialize(layer.wk),
          wv: serialize(layer.wv),
          wo: serialize(layer.wo),
          ffnNorm: serialize(layer.ffnNorm),
          w1: serialize(layer.w1),
          w2: serialize(layer.w2),
          w3: serialize(layer.w3)
        }))
      };
    }
  }

  global.DuckTrainer = {
    TrainingEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
