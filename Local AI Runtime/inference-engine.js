/**
 * DuckGPT — Local AI Runtime: Autoregressive Transformer Inference Engine
 * File: Local AI Runtime/inference-engine.js
 * Arsitektur: Embedding -> [RMSNorm -> Multi-Head Causal Attention (KV-Cache) -> SwiGLU MLP] x L -> RMSNorm -> LM Head -> Sampler
 */
(function (global) {
  'use strict';

  /* =========================================================================
   * 1. TENSOR MATH HELPERS (Float32Array)
   * ========================================================================= */
  function createTensor(size, fill = 0) {
    const arr = new Float32Array(size);
    if (fill !== 0) arr.fill(fill);
    return arr;
  }

  function matVecMul(mat, vec, out, rows, cols) {
    for (let r = 0; r < rows; r++) {
      let sum = 0;
      const offset = r * cols;
      for (let c = 0; c < cols; c++) {
        sum += mat[offset + c] * vec[c];
      }
      out[r] = sum;
    }
    return out;
  }

  function rmsNorm(x, weight, out, eps = 1e-5) {
    const n = x.length;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      ss += x[i] * x[i];
    }
    ss = 1.0 / Math.sqrt(ss / n + eps);
    for (let i = 0; i < n; i++) {
      out[i] = x[i] * ss * weight[i];
    }
    return out;
  }

  function silu(x) {
    return x / (1.0 + Math.exp(-x));
  }

  function softmax(logits, start = 0, len = logits.length) {
    let maxVal = -Infinity;
    for (let i = start; i < start + len; i++) {
      if (logits[i] > maxVal) maxVal = logits[i];
    }
    let sum = 0;
    for (let i = start; i < start + len; i++) {
      const e = Math.exp(logits[i] - maxVal);
      logits[i] = e;
      sum += e;
    }
    const invSum = 1.0 / (sum || 1e-12);
    for (let i = start; i < start + len; i++) {
      logits[i] *= invSum;
    }
  }

  function randNormal(seedObj) {
    const nextRand = () => {
      seedObj.s = (Math.imul(seedObj.s, 1664525) + 1013904223) >>> 0;
      return (seedObj.s + 1) / 4294967297;
    };
    const u1 = nextRand();
    const u2 = nextRand();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  /* =========================================================================
   * 2. FILTER BYTE ASCII NORMAL (huruf, angka, spasi, tanda baca, newline)
   * ========================================================================= */
  function isAllowedByte(b) {
    return b === 0x0a || (b >= 0x20 && b <= 0x7e);
  }

  function isReadableAsciiToken(tok) {
    if (!tok || typeof tok !== 'string') return false;
    const parts = tok.split('+');
    for (const sym of parts) {
      if (!sym.startsWith('b_') || sym.length !== 4) return false;
      const byteVal = parseInt(sym.slice(2), 16);
      if (Number.isNaN(byteVal) || !isAllowedByte(byteVal)) return false;
    }
    return true;
  }

  /* =========================================================================
   * 3. MODEL WEIGHT INITIALIZER (Xavier / Scaled Normal)
   * ========================================================================= */
  function createRandomWeights(config, seed = 42) {
    const {
      vocabSize = 512,
      dim = 64,
      nLayers = 2,
      nHeads = 4,
      hiddenDim = 128,
      maxSeqLen = 256
    } = config;

    const rng = { s: seed >>> 0 };
    const initMat = (size, scale) => {
      const arr = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        arr[i] = randNormal(rng) * scale;
      }
      return arr;
    };

    const embScale = 1.0 / Math.sqrt(dim);
    const projScale = 1.0 / Math.sqrt(dim);
    const mlpScale = 1.0 / Math.sqrt(hiddenDim);

    const layers = [];
    for (let l = 0; l < nLayers; l++) {
      layers.push({
        attnNorm: createTensor(dim, 1.0),
        wq: initMat(dim * dim, projScale),
        wk: initMat(dim * dim, projScale),
        wv: initMat(dim * dim, projScale),
        wo: initMat(dim * dim, projScale),
        ffnNorm: createTensor(dim, 1.0),
        w1: initMat(hiddenDim * dim, projScale),
        w2: initMat(dim * hiddenDim, mlpScale),
        w3: initMat(hiddenDim * dim, projScale)
      });
    }

    return {
      config: { vocabSize, dim, nLayers, nHeads, hiddenDim, maxSeqLen },
      tokenEmbedding: initMat(vocabSize * dim, embScale),
      finalNorm: createTensor(dim, 1.0),
      lmHead: initMat(vocabSize * dim, projScale),
      layers
    };
  }

  /* =========================================================================
   * 4. AUTOREGRESSIVE TRANSFORMER ENGINE + KV-CACHE
   * ========================================================================= */
  class InferenceEngine {
    constructor(modelData = {}) {
      this.config = modelData.config || {
        vocabSize: 512,
        dim: 64,
        nLayers: 2,
        nHeads: 4,
        hiddenDim: 128,
        maxSeqLen: 256
      };
      this.weights = modelData.weights || createRandomWeights(this.config);
      this.tokenizer = modelData.tokenizer || null;
      this.resetCache();
    }

    attachTokenizer(tokenizer) {
      this.tokenizer = tokenizer;
      if (tokenizer && tokenizer.vocabSize !== this.config.vocabSize) {
        this.config.vocabSize = tokenizer.vocabSize;
      }
      return this;
    }

    loadWeights(weights, config = null) {
      if (config) this.config = { ...this.config, ...config };
      this.weights = weights;
      this.resetCache();
      return this;
    }

    resetCache() {
      const { nLayers, maxSeqLen, dim } = this.config;
      this.kvCache = {
        keys: Array.from({ length: nLayers }, () => new Float32Array(maxSeqLen * dim)),
        values: Array.from({ length: nLayers }, () => new Float32Array(maxSeqLen * dim)),
        length: 0
      };
      this.state = {
        x: createTensor(dim),
        xb: createTensor(dim),
        q: createTensor(dim),
        k: createTensor(dim),
        v: createTensor(dim),
        att: createTensor(maxSeqLen),
        attOut: createTensor(dim),
        hb: createTensor(this.config.hiddenDim),
        hb2: createTensor(this.config.hiddenDim),
        logits: createTensor(this.config.vocabSize)
      };
    }

    /**
     * Kumpulkan ID token yang harus diblokir:
     * - Semua special token selain <|eos|>
     * - Semua token byte non-ASCII / karakter kontrol (jika asciiOnly = true)
     */
    getBannedTokenIds(asciiOnly = true) {
      const banned = new Set();
      if (!this.tokenizer) return [];

      const specialIds = this.tokenizer.specialIds || {};
      const specialIdSet = new Set();

      for (const [tok, id] of Object.entries(specialIds)) {
        if (Number.isInteger(id)) {
          specialIdSet.add(id);
          if (tok !== '<|eos|>') {
            banned.add(id);
          }
        }
      }

      if (asciiOnly && Array.isArray(this.tokenizer.idToToken)) {
        let allowedReadableCount = 0;
        const nonAsciiIds = [];

        for (let id = 0; id < this.tokenizer.idToToken.length; id++) {
          if (specialIdSet.has(id)) continue;
          const tok = this.tokenizer.idToToken[id];
          if (isReadableAsciiToken(tok)) {
            allowedReadableCount++;
          } else {
            nonAsciiIds.push(id);
          }
        }

        // Terapkan filter hanya jika masih ada kandidat ASCII yang valid
        if (allowedReadableCount > 0) {
          for (const id of nonAsciiIds) {
            banned.add(id);
          }
        }
      }

      return Array.from(banned);
    }

    /**
     * Forward pass untuk 1 token pada posisi `pos` (menggunakan KV-Cache)
     */
    forward(tokenId, pos) {
      const { vocabSize, dim, nLayers, nHeads, hiddenDim, maxSeqLen } = this.config;
      const headDim = dim / nHeads;
      const w = this.weights;
      const s = this.state;

      if (pos >= maxSeqLen) {
        pos = maxSeqLen - 1;
      }

      const safeId = Math.max(0, Math.min(vocabSize - 1, tokenId));
      const embOffset = safeId * dim;
      for (let i = 0; i < dim; i++) {
        s.x[i] = w.tokenEmbedding[embOffset + i];
      }

      for (let l = 0; l < nLayers; l++) {
        const layer = w.layers[l];

        rmsNorm(s.x, layer.attnNorm, s.xb);
        matVecMul(layer.wq, s.xb, s.q, dim, dim);
        matVecMul(layer.wk, s.xb, s.k, dim, dim);
        matVecMul(layer.wv, s.xb, s.v, dim, dim);

        const cacheOffset = pos * dim;
        this.kvCache.keys[l].set(s.k, cacheOffset);
        this.kvCache.values[l].set(s.v, cacheOffset);

        s.attOut.fill(0);
        const scale = 1.0 / Math.sqrt(headDim);

        for (let h = 0; h < nHeads; h++) {
          const hOffset = h * headDim;

          for (let t = 0; t <= pos; t++) {
            const kBase = t * dim + hOffset;
            let score = 0;
            for (let i = 0; i < headDim; i++) {
              score += s.q[hOffset + i] * this.kvCache.keys[l][kBase + i];
            }
            s.att[t] = score * scale;
          }

          softmax(s.att, 0, pos + 1);

          for (let t = 0; t <= pos; t++) {
            const a = s.att[t];
            const vBase = t * dim + hOffset;
            for (let i = 0; i < headDim; i++) {
              s.attOut[hOffset + i] += a * this.kvCache.values[l][vBase + i];
            }
          }
        }

        matVecMul(layer.wo, s.attOut, s.xb, dim, dim);
        for (let i = 0; i < dim; i++) {
          s.x[i] += s.xb[i];
        }

        rmsNorm(s.x, layer.ffnNorm, s.xb);
        matVecMul(layer.w1, s.xb, s.hb, hiddenDim, dim);
        matVecMul(layer.w3, s.xb, s.hb2, hiddenDim, dim);

        for (let i = 0; i < hiddenDim; i++) {
          s.hb[i] = silu(s.hb[i]) * s.hb2[i];
        }

        matVecMul(layer.w2, s.hb, s.xb, dim, hiddenDim);
        for (let i = 0; i < dim; i++) {
          s.x[i] += s.xb[i];
        }
      }

      rmsNorm(s.x, w.finalNorm, s.x);
      matVecMul(w.lmHead, s.x, s.logits, vocabSize, dim);

      this.kvCache.length = pos + 1;
      return s.logits;
    }

    /**
     * Sampling Token: Ban Special & Non-ASCII -> Repetition Penalty -> Temperature -> Top-K -> Top-P
     */
    sampleNextToken(logits, generatedIds = [], options = {}) {
      const temperature = options.temperature ?? 0.8;
      const topK = options.topK ?? 40;
      const topP = options.topP ?? 0.92;
      const repetitionPenalty = options.repetitionPenalty ?? 1.12;
      const bannedIds = options.bannedIds || null;

      const scores = Float32Array.from(logits);

      if (bannedIds && bannedIds.length > 0) {
        for (const id of bannedIds) {
          if (id >= 0 && id < scores.length) {
            scores[id] = -Infinity;
          }
        }
      }

      if (repetitionPenalty > 1.0 && generatedIds.length > 0) {
        const recent = new Set(generatedIds.slice(-32));
        for (const id of recent) {
          if (id >= 0 && id < scores.length && Number.isFinite(scores[id])) {
            scores[id] = scores[id] > 0 ? scores[id] / repetitionPenalty : scores[id] * repetitionPenalty;
          }
        }
      }

      if (temperature <= 0) {
        let bestId = -1;
        let bestVal = -Infinity;
        for (let i = 0; i < scores.length; i++) {
          if (scores[i] > bestVal) {
            bestVal = scores[i];
            bestId = i;
          }
        }
        return bestId >= 0 ? bestId : 0;
      }

      const invTemp = 1.0 / temperature;
      for (let i = 0; i < scores.length; i++) {
        if (Number.isFinite(scores[i])) {
          scores[i] *= invTemp;
        }
      }

      const candidates = [];
      for (let i = 0; i < scores.length; i++) {
        if (Number.isFinite(scores[i])) {
          candidates.push({ id: i, logit: scores[i] });
        }
      }

      if (candidates.length === 0) return 0;

      candidates.sort((a, b) => b.logit - a.logit);

      const limited = candidates.slice(0, Math.max(1, Math.min(topK, candidates.length)));
      const maxLogit = limited[0].logit;
      let sumExp = 0;
      for (const c of limited) {
        c.prob = Math.exp(c.logit - maxLogit);
        sumExp += c.prob;
      }
      for (const c of limited) {
        c.prob /= sumExp || 1e-12;
      }

      let cumulative = 0;
      const nucleus = [];
      for (const c of limited) {
        nucleus.push(c);
        cumulative += c.prob;
        if (cumulative >= topP) break;
      }

      const r = Math.random() * cumulative;
      let acc = 0;
      for (const c of nucleus) {
        acc += c.prob;
        if (r <= acc) return c.id;
      }
      return nucleus[0].id;
    }

    /**
     * Autoregressive Streaming Generation
     */
    async streamGenerate(promptText, options = {}) {
      if (!this.tokenizer) {
        throw new Error('[InferenceEngine] Tokenizer belum terpasang.');
      }

      const maxNewTokens = options.maxNewTokens ?? 64;
      const minTokens = options.minTokens ?? 4;
      const asciiOnly = options.asciiOnly !== false;
      const onToken = typeof options.onToken === 'function' ? options.onToken : null;
      const specialIds = this.tokenizer.specialIds || {};
      const eosId = specialIds['<|eos|>'];
      const stopOnEos = options.stopOnEos !== false;

      const baseBannedIds = this.getBannedTokenIds(asciiOnly);

      this.resetCache();

      const promptIds = this.tokenizer.encode(promptText, { addBos: true });
      const maxPrefill = Math.min(promptIds.length, this.config.maxSeqLen - 2);
      let logits = null;

      for (let pos = 0; pos < maxPrefill; pos++) {
        logits = this.forward(promptIds[pos], pos);
      }

      const generatedIds = [];
      const startPos = maxPrefill;

      for (let step = 0; step < maxNewTokens; step++) {
        const pos = startPos + step;
        if (pos >= this.config.maxSeqLen) break;

        const stepBannedIds =
          step < minTokens && Number.isInteger(eosId)
            ? [...baseBannedIds, eosId]
            : baseBannedIds;

        const nextId = this.sampleNextToken(logits, generatedIds, {
          ...options,
          bannedIds: stepBannedIds
        });

        if (stopOnEos && step >= minTokens && nextId === eosId) break;

        generatedIds.push(nextId);

        if (onToken) {
          const piece = this.tokenizer.decode([nextId], { skipSpecial: true });
          const fullText = this.tokenizer.decode(generatedIds, { skipSpecial: true });
          onToken({ tokenId: nextId, piece, text: fullText, step: step + 1 });
          await new Promise((r) => setTimeout(r, 0));
        }

        logits = this.forward(nextId, pos);
      }

      return {
        promptIds,
        generatedIds,
        text: this.tokenizer.decode(generatedIds, { skipSpecial: true })
      };
    }

    async generate(promptText, options = {}) {
      return this.streamGenerate(promptText, options);
    }
  }

  global.DuckInference = {
    InferenceEngine,
    createRandomWeights,
    rmsNorm,
    softmax,
    silu
  };
})(typeof window !== 'undefined' ? window : globalThis);
