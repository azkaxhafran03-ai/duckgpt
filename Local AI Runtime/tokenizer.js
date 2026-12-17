/**
 * DuckGPT — Local AI Runtime: Byte-Level BPE Tokenizer
 * File: Local AI Runtime/tokenizer.js
 */
(function (global) {
  'use strict';

  const DEFAULT_SPECIAL_TOKENS = [
    '<|pad|>',
    '<|bos|>',
    '<|eos|>',
    '<|unk|>',
    '<|system|>',
    '<|user|>',
    '<|assistant|>',
    '<|think|>',
    '<|/think|>'
  ];

  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: false });

  class BPETokenizer {
    constructor(config = {}) {
      this.specialTokens = config.specialTokens || [...DEFAULT_SPECIAL_TOKENS];
      this.vocab = new Map();       // tokenString -> id
      this.idToToken = [];          // id -> tokenString
      this.merges = [];             // [['a', 'b'], ...]
      this.mergeRanks = new Map();  // 'a\x00b' -> rank

      this._initBaseVocab();
      if (config.vocab && config.merges) {
        this.loadJSON(config);
      }
    }

    _initBaseVocab() {
      this.vocab.clear();
      this.idToToken = [];

      // 1. Special tokens di indeks paling awal
      for (const st of this.specialTokens) {
        this._addToken(st);
      }

      // 2. Base 256 byte tokens (jamin tidak pernah ada <unk> untuk UTF-8)
      for (let b = 0; b < 256; b++) {
        this._addToken(this._byteToSymbol(b));
      }
    }

    _byteToSymbol(b) {
      return `b_${b.toString(16).padStart(2, '0')}`;
    }

    _isByteSymbol(sym) {
      return sym.startsWith('b_') && sym.length === 4;
    }

    _symbolToByte(sym) {
      return parseInt(sym.slice(2), 16);
    }

    _addToken(tok) {
      if (this.vocab.has(tok)) return this.vocab.get(tok);
      const id = this.idToToken.length;
      this.vocab.set(tok, id);
      this.idToToken.push(tok);
      return id;
    }

    _pairKey(a, b) {
      return `${a}\x00${b}`;
    }

    get vocabSize() {
      return this.idToToken.length;
    }

    get specialIds() {
      const map = {};
      for (const st of this.specialTokens) {
        map[st] = this.vocab.get(st);
      }
      return map;
    }

    /**
     * Pecah teks menjadi byte symbols per chunk kata/tanda baca
     */
    _textToByteChunks(text) {
      const regex = /<\|[a-z/]+\|>|\s+|[^\s\w]+|\w+/gi;
      const parts = String(text || '').match(regex) || [];
      const chunks = [];

      for (const part of parts) {
        if (this.vocab.has(part) && this.specialTokens.includes(part)) {
          chunks.push({ isSpecial: true, token: part });
        } else {
          const bytes = encoder.encode(part);
          const symbols = Array.from(bytes, (b) => this._byteToSymbol(b));
          chunks.push({ isSpecial: false, symbols });
        }
      }
      return chunks;
    }

    /**
     * Latih BPE merges dari array teks korpus
     */
    train(texts, targetVocabSize = 512, options = {}) {
      const minFreq = options.minFreq || 2;
      const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;

      this._initBaseVocab();
      this.merges = [];
      this.mergeRanks.clear();

      // Hitung frekuensi tiap chunk kata agar training jauh lebih cepat
      const wordCounts = new Map();
      for (const text of texts) {
        const chunks = this._textToByteChunks(text);
        for (const ch of chunks) {
          if (ch.isSpecial || ch.symbols.length < 2) continue;
          const key = ch.symbols.join(' ');
          wordCounts.set(key, (wordCounts.get(key) || 0) + 1);
        }
      }

      let entries = Array.from(wordCounts.entries()).map(([k, count]) => ({
        symbols: k.split(' '),
        count
      }));

      const maxMerges = Math.max(0, targetVocabSize - this.vocabSize);

      for (let step = 0; step < maxMerges; step++) {
        const pairCounts = new Map();

        for (const entry of entries) {
          const s = entry.symbols;
          for (let i = 0; i < s.length - 1; i++) {
            const pk = this._pairKey(s[i], s[i + 1]);
            pairCounts.set(pk, (pairCounts.get(pk) || 0) + entry.count);
          }
        }

        if (pairCounts.size === 0) break;

        let bestPair = null;
        let bestCount = 0;
        for (const [pk, count] of pairCounts.entries()) {
          if (count > bestCount) {
            bestCount = count;
            bestPair = pk;
          }
        }

        if (!bestPair || bestCount < minFreq) break;

        const [a, b] = bestPair.split('\x00');
        const merged = `${a}+${b}`;

        this.merges.push([a, b]);
        this.mergeRanks.set(bestPair, step);
        this._addToken(merged);

        // Terapkan merge ke seluruh entries
        for (const entry of entries) {
          const s = entry.symbols;
          if (s.length < 2) continue;
          const next = [];
          for (let i = 0; i < s.length; i++) {
            if (i < s.length - 1 && s[i] === a && s[i + 1] === b) {
              next.push(merged);
              i++;
            } else {
              next.push(s[i]);
            }
          }
          entry.symbols = next;
        }

        if (onProgress && (step % 20 === 0 || step === maxMerges - 1)) {
          onProgress({ step: step + 1, maxMerges, vocabSize: this.vocabSize, bestCount });
        }
      }

      return {
        vocabSize: this.vocabSize,
        mergesCount: this.merges.length
      };
    }

    /**
     * Terapkan merge rules pada array simbol
     */
    _applyMerges(symbols) {
      if (this.mergeRanks.size === 0 || symbols.length < 2) return symbols;

      let work = symbols.slice();
      while (work.length >= 2) {
        let bestRank = Infinity;
        let bestIdx = -1;

        for (let i = 0; i < work.length - 1; i++) {
          const rank = this.mergeRanks.get(this._pairKey(work[i], work[i + 1]));
          if (rank !== undefined && rank < bestRank) {
            bestRank = rank;
            bestIdx = i;
          }
        }

        if (bestIdx === -1) break;

        const merged = `${work[bestIdx]}+${work[bestIdx + 1]}`;
        work.splice(bestIdx, 2, merged);
      }
      return work;
    }

    /**
     * Encode string -> array of token IDs
     */
    encode(text, options = {}) {
      const addBos = Boolean(options.addBos);
      const addEos = Boolean(options.addEos);
      const ids = [];

      if (addBos) ids.push(this.vocab.get('<|bos|>'));

      const chunks = this._textToByteChunks(text);
      for (const ch of chunks) {
        if (ch.isSpecial) {
          ids.push(this.vocab.get(ch.token));
        } else {
          const merged = this._applyMerges(ch.symbols);
          for (const sym of merged) {
            ids.push(this.vocab.has(sym) ? this.vocab.get(sym) : this.vocab.get('<|unk|>'));
          }
        }
      }

      if (addEos) ids.push(this.vocab.get('<|eos|>'));
      return ids;
    }

    /**
     * Decode array of token IDs -> string
     */
    decode(ids, options = {}) {
      const skipSpecial = options.skipSpecial !== false;
      const bytes = [];
      const outParts = [];

      const flushBytes = () => {
        if (bytes.length > 0) {
          outParts.push(decoder.decode(new Uint8Array(bytes)));
          bytes.length = 0;
        }
      };

      for (const id of ids) {
        const tok = this.idToToken[id];
        if (!tok) continue;

        if (this.specialTokens.includes(tok)) {
          if (!skipSpecial) {
            flushBytes();
            outParts.push(tok);
          }
          continue;
        }

        const atomicSymbols = tok.split('+');
        for (const sym of atomicSymbols) {
          if (this._isByteSymbol(sym)) {
            bytes.push(this._symbolToByte(sym));
          }
        }
      }

      flushBytes();
      return outParts.join('');
    }

    /**
     * Export untuk disimpan ke tokenizer.json
     */
    exportJSON() {
      const vocabObj = {};
      for (let i = 0; i < this.idToToken.length; i++) {
        vocabObj[this.idToToken[i]] = i;
      }
      return {
        type: 'duckgpt-byte-bpe',
        version: '1.0',
        specialTokens: this.specialTokens,
        vocabSize: this.vocabSize,
        vocab: vocabObj,
        merges: this.merges
      };
    }

    /**
     * Load dari isi file tokenizer.json
     */
    loadJSON(data) {
      if (!data || !data.vocab) {
        throw new Error('[BPETokenizer] Format tokenizer.json tidak valid.');
      }
      this.specialTokens = Array.isArray(data.specialTokens)
        ? [...data.specialTokens]
        : [...DEFAULT_SPECIAL_TOKENS];

      this.vocab.clear();
      const entries = Object.entries(data.vocab).sort((a, b) => a[1] - b[1]);
      this.idToToken = new Array(entries.length);

      for (const [tok, id] of entries) {
        this.vocab.set(tok, id);
        this.idToToken[id] = tok;
      }

      this.merges = Array.isArray(data.merges) ? data.merges : [];
      this.mergeRanks.clear();
      this.merges.forEach((pair, rank) => {
        if (Array.isArray(pair) && pair.length === 2) {
          this.mergeRanks.set(this._pairKey(pair[0], pair[1]), rank);
        }
      });

      return this;
    }
  }

  global.DuckTokenizer = {
    BPETokenizer,
    DEFAULT_SPECIAL_TOKENS
  };
})(typeof window !== 'undefined' ? window : globalThis);
