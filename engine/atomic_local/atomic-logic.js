/**
 * AtomicLocal 1.0 — File 3/7: Symbolic Algebra, Unit Converter, & Quantitative Logic Engine
 * Menyelesaikan persamaan linear, konversi satuan, statistik data, perbandingan, & aritmatika presisi.
 */

const AtomicLogic = (() => {
  'use strict';

  function formatNumber(num) {
    if (!Number.isFinite(num)) return 'Tak terdefinisi';
    if (Number.isInteger(num)) return num.toLocaleString('id-ID');
    return Number(num.toFixed(6)).toLocaleString('id-ID', { maximumFractionDigits: 6 });
  }

  // 1. Aritmatika Aman
  function evaluateMath(expression) {
    let expr = String(expression || '').trim();
    expr = expr.replace(/Math\.sqrt\((\d+(?:\.\d+)?)\)/g, (_, n) => String(Math.sqrt(parseFloat(n))));
    const sanitized = expr.replace(/[^0-9+\-*/().% ]/g, '');
    if (!sanitized) throw new Error('Ekspresi matematika kosong.');

    const result = Function(`"use strict"; return (${sanitized});`)();
    if (!Number.isFinite(result)) throw new Error('Hasil pembagian dengan nol atau tak terdefinisi.');

    return {
      expression: sanitized,
      value: result,
      formatted: formatNumber(result),
      summary: `Hasil perhitungan \`${sanitized}\` adalah **${formatNumber(result)}**.`
    };
  }

  // 2. Penyelesai Persamaan Aljabar Linear (contoh: "2x + 5 = 17", "-3y - 4 = 11", "x/2 + 3 = 8")
  function solveLinearAlgebra(equationStr) {
    const clean = String(equationStr || '').replace(/\s+/g, '');
    const sides = clean.split('=');
    if (sides.length !== 2) {
      throw new Error('Format persamaan harus memiliki satu tanda sama dengan (=).');
    }

    const varMatch = clean.match(/[a-zA-Z]/);
    if (!varMatch) throw new Error('Tidak ditemukan variabel (seperti x atau y).');
    const variable = varMatch[0];

    // Evaluasi sisi sebagai f(x) = a*x + b dengan mengambil f(0) dan f(1)
    function parseLinearSide(sideExpr) {
      const prepared = sideExpr
        .replace(new RegExp(`(\\d+(?:\\.\\d+)?)${variable}`, 'gi'), '($1*X)')
        .replace(new RegExp(`(?<![\\d.])${variable}`, 'gi'), '(1*X)');

      if (/[^0-9+\-*/().X]/.test(prepared)) {
        throw new Error('Persamaan mengandung karakter yang tidak didukung.');
      }

      const evalAt = (xVal) => {
        const code = prepared.replace(/X/g, `(${xVal})`);
        return Function(`"use strict"; return (${code});`)();
      };

      const b = evalAt(0);
      const a = evalAt(1) - b;
      return { a, b };
    }

    const left = parseLinearSide(sides[0]);
    const right = parseLinearSide(sides[1]);

    const netA = left.a - right.a;
    const netB = right.b - left.b;

    if (Math.abs(netA) < 1e-12) {
      if (Math.abs(netB) < 1e-12) {
        return {
          variable,
          solution: 'Semua bilangan real (identitas)',
          steps: [`Persamaan \`${clean}\` berlaku untuk semua nilai ${variable}.`],
          summary: `Persamaan \`${clean}\` memiliki solusi tak hingga (selalu benar untuk semua nilai **${variable}**).`
        };
      }
      throw new Error(`Persamaan \`${clean}\` tidak memiliki solusi (kontradiksi).`);
    }

    const x = netB / netA;
    const steps = [
      `Persamaan awal: \`${clean}\``,
      `Kumpulkan suku variabel di kiri & konstanta di kanan: \`${formatNumber(netA)}${variable} = ${formatNumber(netB)}\``,
      `Bagi kedua ruas dengan ${formatNumber(netA)}: \`${variable} = ${formatNumber(x)}\``
    ];

    return {
      variable,
      value: x,
      formatted: formatNumber(x),
      steps,
      summary: `Solusi dari \`${clean}\` adalah **${variable} = ${formatNumber(x)}**.\nLangkah:\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
    };
  }

  // 3. Konversi Satuan (Suhu, Panjang, Berat, Waktu, Data Digital)
  function convertUnit(unitItem, rawPrompt) {
    const val = unitItem.value;
    const from = unitItem.unit.toLowerCase();
    const text = String(rawPrompt || '').toLowerCase();

    // Deteksi unit tujuan dari teks
    const targetMatch = text.match(/\b(?:ke|jadi|dalam)\s+(celcius|celsius|fahrenheit|kelvin|km|meter|m|cm|mm|kg|gram|g|mg|jam|menit|detik|hari|gb|mb|kb|tb|byte)\b/);
    const to = targetMatch ? targetMatch[1] : null;

    // Suhu
    const tempUnits = new Set(['celcius', 'celsius', 'fahrenheit', 'kelvin']);
    if (tempUnits.has(from)) {
      const c = from.startsWith('cel') ? val : from === 'fahrenheit' ? (val - 32) * (5 / 9) : val - 273.15;
      const f = (c * 9) / 5 + 32;
      const k = c + 273.15;

      if (to === 'fahrenheit') return { summary: `${formatNumber(val)}° ${from} = **${formatNumber(f)}° Fahrenheit**.` };
      if (to === 'kelvin') return { summary: `${formatNumber(val)}° ${from} = **${formatNumber(k)} Kelvin**.` };
      if (to && to.startsWith('cel')) return { summary: `${formatNumber(val)}° ${from} = **${formatNumber(c)}° Celsius**.` };

      return {
        summary: `Konversi dari **${formatNumber(val)} ${from}**:\n• Celsius: **${formatNumber(c)} °C**\n• Fahrenheit: **${formatNumber(f)} °F**\n• Kelvin: **${formatNumber(k)} K**`
      };
    }

    // Tabel faktor pengali ke satuan dasar (meter, gram, detik, byte)
    const categories = [
      { name: 'panjang', base: 'meter', factors: { km: 1000, meter: 1, m: 1, cm: 0.01, mm: 0.001 } },
      { name: 'berat', base: 'gram', factors: { kg: 1000, gram: 1, g: 1, mg: 0.001 } },
      { name: 'waktu', base: 'detik', factors: { hari: 86400, jam: 3600, menit: 60, detik: 1 } },
      { name: 'data', base: 'byte', factors: { tb: 1024 ** 4, gb: 1024 ** 3, mb: 1024 ** 2, kb: 1024, byte: 1 } }
    ];

    for (const cat of categories) {
      if (from in cat.factors) {
        const baseVal = val * cat.factors[from];
        if (to && to in cat.factors) {
          const outVal = baseVal / cat.factors[to];
          return {
            summary: `**${formatNumber(val)} ${from}** = **${formatNumber(outVal)} ${to}**.`
          };
        }
        const rows = Object.entries(cat.factors)
          .filter(([u]) => u !== from && !(from === 'm' && u === 'meter') && !(from === 'meter' && u === 'm') && !(from === 'g' && u === 'gram') && !(from === 'gram' && u === 'g'))
          .map(([u, f]) => `• **${formatNumber(baseVal / f)} ${u}**`);
        return {
          summary: `Konversi **${formatNumber(val)} ${from}** (${cat.name}):\n${rows.join('\n')}`
        };
      }
    }

    return { summary: `Satuan \`${from}\` belum terdaftar di tabel konversi lokal.` };
  }

  // 4. Analisis Statistik Data Angka
  function analyzeStats(numbers) {
    if (!Array.isArray(numbers) || numbers.length === 0) {
      throw new Error('Tidak ada deret angka untuk dianalisis.');
    }
    const sorted = [...numbers].sort((a, b) => a - b);
    const count = sorted.length;
    const sum = sorted.reduce((acc, n) => acc + n, 0);
    const mean = sum / count;
    const mid = Math.floor(count / 2);
    const median = count % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    const min = sorted[0];
    const max = sorted[count - 1];

    return {
      count, sum, mean, median, min, max, sorted,
      summary:
        `Hasil analisis dari **${count} angka** (${sorted.map(formatNumber).join(', ')}):\n` +
        `• Total (Sum): **${formatNumber(sum)}**\n` +
        `• Rata-rata (Mean): **${formatNumber(mean)}**\n` +
        `• Nilai Tengah (Median): **${formatNumber(median)}**\n` +
        `• Terkecil / Terbesar: **${formatNumber(min)}** / **${formatNumber(max)}**`
    };
  }

  // 5. Perbandingan Kuantitatif
  function compareValues(numbers, rawPrompt) {
    const a = numbers[0];
    const b = numbers[1];
    const diff = Math.abs(a - b);
    const askSmaller = /\b(lebih kecil|lebih hemat|lebih murah|lebih sedikit|terkecil)\b/i.test(rawPrompt);

    if (a === b) {
      return { summary: `Kedua nilai sama besar (**${formatNumber(a)}**).` };
    }

    const larger = a > b ? a : b;
    const smaller = a < b ? a : b;
    const pctDiff = smaller !== 0 ? (diff / smaller) * 100 : 0;

    if (askSmaller) {
      return {
        summary: `**${formatNumber(smaller)}** lebih kecil/hemat dibandingkan **${formatNumber(larger)}** dengan selisih **${formatNumber(diff)}** (${formatNumber(pctDiff)}% lebih rendah).`
      };
    }

    return {
      summary: `**${formatNumber(larger)}** lebih besar dibandingkan **${formatNumber(smaller)}** dengan selisih **${formatNumber(diff)}** (${formatNumber(pctDiff)}% lebih tinggi).`
    };
  }

  return {
    formatNumber,
    evaluateMath,
    solveLinearAlgebra,
    convertUnit,
    analyzeStats,
    compareValues
  };
})();
