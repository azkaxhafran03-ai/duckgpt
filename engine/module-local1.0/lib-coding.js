/**
 * ModuleLocal 1.0 (Jalur B) — Library 3: Compositional DOM & Logic Synthesizer
 */

const LibCoding = (() => {
  'use strict';

  const HTML_TAGS = [
    { tag: 'html', fungsi: 'Elemen akar pembungkus seluruh dokumen halaman web.', contoh: '<html lang="id">...</html>' },
    { tag: 'head', fungsi: 'Menyimpan metadata halaman seperti judul tab dan pengaturan layar.', contoh: '<head><title>Judul</title></head>' },
    { tag: 'body', fungsi: 'Menampung seluruh elemen visual yang tampil di layar.', contoh: '<body><h1>Halo</h1></body>' },
    { tag: 'div', fungsi: 'Wadah kotak serbaguna untuk mengelompokkan dan mengatur tata letak elemen.', contoh: '<div class="card">Isi</div>' },
    { tag: 'button', fungsi: 'Tombol interaktif untuk memicu fungsi JavaScript saat diklik.', contoh: '<button onclick="aksi()">Klik</button>' },
    { tag: 'input', fungsi: 'Kolom masukan data dari pengguna (teks, angka, email, atau sandi).', contoh: '<input type="number" value="10" />' },
    { tag: 'canvas', fungsi: 'Area gambar dinamis 2D/3D yang dirender lewat JavaScript atau Three.js.', contoh: '<canvas id="scene"></canvas>' },
    { tag: 'script', fungsi: 'Menyisipkan atau menjalankan logika JavaScript di halaman web.', contoh: '<script>console.log("Aktif");</script>' }
  ];

  const CSS_PROPS = [
    { nama: 'display', fungsi: 'Mengatur mode tata letak elemen seperti flex, grid, block, atau none.', contoh: 'display: flex;' },
    { nama: 'grid', fungsi: 'Menyusun tata letak berbasis kolom dan baris responsif.', contoh: 'display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));' },
    { nama: 'flex', fungsi: 'Menyejajarkan elemen secara horizontal atau vertikal dengan jarak rapi.', contoh: 'display: flex; gap: 12px; align-items: center;' }
  ];

  const JS_CONCEPTS = [
    { nama: 'function', fungsi: 'Membungkus blok logika agar bisa dipanggil berulang kali.', contoh: 'function hitung(a, b) { return a + b; }' },
    { nama: 'localstorage', fungsi: 'Menyimpan data aplikasi secara permanen di browser lokal.', contoh: 'localStorage.setItem("key", JSON.stringify(val));' }
  ];

  // Katalog Node Fungsional Independen (Modular Compositional Nodes)
  const FEATURE_NODES = [
    {
      id: 'crypto_rng',
      vectors: ['random', 'acak', 'generator', 'angka', 'nomor', 'undian', 'dadu', 'lotre', 'gacha'],
      build(ctx) {
        const min = ctx.numbers[0] !== undefined ? ctx.numbers[0] : 1;
        const max = ctx.numbers[1] !== undefined ? ctx.numbers[1] : 100;
        const qty = ctx.numbers[2] !== undefined ? Math.min(50, Math.max(1, ctx.numbers[2])) : 1;
        return {
          stateJS: `const rngHistory = [];`,
          html: `
            <div class="card">
              <div class="grid">
                <div><label>Minimum</label><input type="number" id="rngMin" value="${min}" /></div>
                <div><label>Maksimum</label><input type="number" id="rngMax" value="${max}" /></div>
                <div><label>Jumlah Sekali Acak</label><input type="number" id="rngQty" min="1" max="50" value="${qty}" /></div>
              </div>
              <div class="row" style="margin-top:12px;">
                <button onclick="runCryptoRNG()" style="flex:1;">Acak Sekarang</button>
                <button class="sec" onclick="copyMainDisplay()">Salin</button>
              </div>
            </div>`,
          logicJS: `
            function secureInt(lo, hi) {
              const span = hi - lo + 1;
              const limit = Math.floor(0xFFFFFFFF / span) * span;
              const buf = new Uint32Array(1);
              let x;
              do { crypto.getRandomValues(buf); x = buf[0]; } while (x >= limit);
              return lo + (x % span);
            }
            function runCryptoRNG() {
              let a = parseInt(document.getElementById("rngMin").value, 10) || 0;
              let b = parseInt(document.getElementById("rngMax").value, 10) || 100;
              const q = Math.min(50, Math.max(1, parseInt(document.getElementById("rngQty").value, 10) || 1));
              if (a > b) [a, b] = [b, a];
              const res = Array.from({ length: q }, () => secureInt(a, b)).join(", ");
              setDisplay(res);
              pushLog("Acak [" + a + ".." + b + "]: " + res);
            }`
        };
      }
    },
    {
      id: 'password_rng',
      vectors: ['password', 'sandi', 'pin', 'token', 'kode'],
      build(ctx) {
        const len = ctx.numbers[0] ? Math.min(64, Math.max(6, ctx.numbers[0])) : 16;
        return {
          stateJS: ``,
          html: `
            <div class="card">
              <label>Panjang Karakter: <strong id="pwLenLbl">${len}</strong></label>
              <input type="range" id="pwLen" min="6" max="64" value="${len}" oninput="document.getElementById('pwLenLbl').textContent=this.value" />
              <div class="row" style="margin-top:12px;">
                <button onclick="genPassword()" style="flex:1;">Buat Sandi Acak</button>
                <button class="sec" onclick="copyMainDisplay()">Salin</button>
              </div>
            </div>`,
          logicJS: `
            function genPassword() {
              const pool = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=";
              const n = parseInt(document.getElementById("pwLen").value, 10) || 16;
              const buf = new Uint32Array(n);
              crypto.getRandomValues(buf);
              let out = "";
              for (let i = 0; i < n; i++) out += pool[buf[i] % pool.length];
              setDisplay(out);
              pushLog("Sandi dibuat (" + n + " karakter)");
            }`
        };
      }
    },
    {
      id: 'catalog_cart',
      vectors: ['belanja', 'shopping', 'toko', 'jualan', 'produk', 'barang', 'kasir', 'katalog', 'warung'],
      build(ctx) {
        const items = ctx.items.length > 0
          ? ctx.items
          : [
              { nama: 'Produk Utama A', harga: 75000 },
              { nama: 'Produk Utama B', harga: 125000 },
              { nama: 'Produk Paket C', harga: 50000 }
            ];
        const cards = items
          .map(
            (p) =>
              `<div class="card"><h3>${p.nama}</h3><p class="sub" style="margin:6px 0 12px;">Rp ${p.harga.toLocaleString('id-ID')}</p>` +
              `<button style="width:100%;" onclick="addToCart('${p.nama.replace(/'/g, "\\'")}', ${p.harga})">Beli</button></div>`
          )
          .join('');
        return {
          stateJS: `let cartTotal = 0;`,
          html: `<div class="grid">${cards}</div>`,
          logicJS: `
            function addToCart(nama, harga) {
              cartTotal += harga;
              setDisplay("Total: Rp " + cartTotal.toLocaleString("id-ID"));
              pushLog(nama + " — Rp " + harga.toLocaleString("id-ID"));
            }`
        };
      }
    },
    {
      id: 'math_eval',
      vectors: ['kalkulator', 'calculator', 'hitung', 'penghitung', 'rumus', 'diskon', 'konversi'],
      build() {
        return {
          stateJS: ``,
          html: `
            <div class="card">
              <div class="row">
                <input id="mathExpr" placeholder="Ketik operasi hitung (misal: 250 * 4 + 150)" style="flex:1;" />
                <button onclick="evalMathBox()">Hitung</button>
              </div>
            </div>`,
          logicJS: `
            function evalMathBox() {
              const safe = document.getElementById("mathExpr").value.replace(/[^0-9+\\-*/().% ]/g, "");
              try {
                const v = Function("return (" + safe + ")")();
                setDisplay(v);
                pushLog(safe + " = " + v);
              } catch (_) { setDisplay("Ekspresi salah"); }
            }`
        };
      }
    },
    {
      id: 'timer_engine',
      vectors: ['timer', 'stopwatch', 'waktu', 'jam', 'detik', 'menit', 'pomodoro', 'mundur'],
      build() {
        return {
          stateJS: `let elapsedMs = 0, timerRef = null;`,
          html: `
            <div class="card row">
              <button onclick="startClock()" style="flex:1;">Mulai</button>
              <button class="sec" onclick="pauseClock()" style="flex:1;">Jeda</button>
              <button class="sec" onclick="resetClock()" style="flex:1;">Reset</button>
            </div>`,
          logicJS: `
            function startClock() {
              if (timerRef) return;
              timerRef = setInterval(() => {
                elapsedMs += 100;
                const m = String(Math.floor(elapsedMs / 60000)).padStart(2, "0");
                const s = String(Math.floor((elapsedMs % 60000) / 1000)).padStart(2, "0");
                const d = Math.floor((elapsedMs % 1000) / 100);
                setDisplay(m + ":" + s + "." + d);
              }, 100);
            }
            function pauseClock() { clearInterval(timerRef); timerRef = null; }
            function resetClock() { pauseClock(); elapsedMs = 0; setDisplay("00:00.0"); }`
        };
      }
    },
    {
      id: 'game_guess',
      vectors: ['game', 'permainan', 'tebak', 'kuis', 'quiz', 'main', 'skor'],
      build() {
        return {
          stateJS: `let secretTarget = Math.floor(Math.random() * 100) + 1, tries = 0;`,
          html: `
            <div class="card row">
              <input type="number" id="guessInp" placeholder="Tebak angka 1 - 100" style="flex:1;" />
              <button onclick="checkGuess()">Tebak</button>
            </div>`,
          logicJS: `
            function checkGuess() {
              const g = parseInt(document.getElementById("guessInp").value, 10);
              if (isNaN(g)) return;
              tries++;
              if (g === secretTarget) {
                setDisplay("BENAR (" + secretTarget + ")!");
                pushLog("Menang dalam " + tries + " percobaan!");
                secretTarget = Math.floor(Math.random() * 100) + 1;
                tries = 0;
              } else {
                setDisplay(g < secretTarget ? "Terlalu Kecil" : "Terlalu Besar");
              }
            }`
        };
      }
    },
    {
      id: 'interactive_pool',
      vectors: ['daftar', 'list', 'tugas', 'todo', 'catatan', 'pilihan', 'nama', 'spin', 'data'],
      build(ctx) {
        const seed = ctx.rawStrings.length > 0 ? ctx.rawStrings : [];
        return {
          stateJS: `const poolData = ${JSON.stringify(seed)};`,
          html: `
            <div class="card">
              <div class="row">
                <input id="poolInp" placeholder="Tambah item atau data baru..." style="flex:1;" />
                <button onclick="addPoolItem()">Tambah</button>
                <button class="sec" onclick="pickRandomPool()">Pilih Acak</button>
              </div>
            </div>`,
          logicJS: `
            function addPoolItem() {
              const v = document.getElementById("poolInp").value.trim();
              if (!v) return;
              poolData.unshift(v);
              document.getElementById("poolInp").value = "";
              setDisplay(v);
              pushLog(v);
            }
            function pickRandomPool() {
              if (poolData.length === 0) return;
              const picked = poolData[Math.floor(Math.random() * poolData.length)];
              setDisplay(picked);
            }`
        };
      }
    }
  ];

  function toTitle(str) {
    return String(str || 'Aplikasi Dinamis')
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  function extractContextFromPrompt(text) {
    const numbers = (String(text || '').match(/-?\d+/g) || []).map((n) => parseInt(n, 10));
    const parts = String(text || '').split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean);
    const items = [];
    const rawStrings = [];

    for (const p of parts) {
      const m = p.match(/^([a-zA-Z0-9\s\-_]+?)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(k|rb|ribu)?$/i);
      if (m) {
        let val = parseFloat(m[2].replace(/\./g, '').replace(',', '.'));
        if (m[3]) val *= 1000;
        items.push({ nama: toTitle(m[1]), harga: Math.round(val) });
      } else if (p.length >= 2 && p.length <= 45) {
        rawStrings.push(p);
      }
    }

    return { numbers, items, rawStrings };
  }

  // Merakit aplikasi secara komposisional dari skor vektor fitur
  function synthesizeApp(goalText, fullPrompt, activeSpec = null) {
    const title = activeSpec ? activeSpec.title : toTitle(goalText || 'Aplikasi Web Interaktif');
    const tokens = typeof MLReader !== 'undefined'
      ? MLReader.tokenize(`${goalText} ${fullPrompt}`)
      : `${goalText} ${fullPrompt}`.toLowerCase().split(/\s+/);

    const ctx = extractContextFromPrompt(fullPrompt);

    let selectedNodes = [];
    if (activeSpec && Array.isArray(activeSpec.nodeIds)) {
      selectedNodes = FEATURE_NODES.filter((n) => activeSpec.nodeIds.includes(n.id));
    } else {
      const scored = FEATURE_NODES.map((node) => {
        let score = 0;
        for (const v of node.vectors) {
          if (tokens.includes(v)) score += 2;
          else if (tokens.some((t) => t.includes(v) || v.includes(t))) score += 0.5;
        }
        return { node, score };
      })
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);

      selectedNodes = scored.length > 0
        ? scored.slice(0, 2).map((x) => x.node)
        : [FEATURE_NODES[FEATURE_NODES.length - 1]];
    }

    const builtParts = selectedNodes.map((n) => n.build(ctx));

    const htmlBody = [
      `<div class="card"><h1>${title}</h1><p class="sub">Dirakit secara komposisional oleh ModuleLocal 1.0 (${selectedNodes.map((n) => n.id).join(' + ')}).</p></div>`,
      ...builtParts.map((p) => p.html),
      `<div class="card"><div id="mainDisplay" class="big-display">Siap</div><ul id="eventLog" class="log"></ul></div>`
    ].join('\n');

    const scriptBody = [
      builtParts.map((p) => p.stateJS).join('\n'),
      `function setDisplay(val) { document.getElementById("mainDisplay").textContent = val; }`,
      `function copyMainDisplay() { navigator.clipboard.writeText(document.getElementById("mainDisplay").textContent); }`,
      `function pushLog(txt) { const ul = document.getElementById("eventLog"); const li = document.createElement("li"); li.textContent = txt; ul.prepend(li); }`,
      builtParts.map((p) => p.logicJS).join('\n')
    ].join('\n');

    const code =
      '<!DOCTYPE html>\n<html lang="id">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
      `  <title>${title}</title>\n` +
      '  <style>\n' +
      '    * { box-sizing: border-box; }\n' +
      '    body { margin: 0; font-family: system-ui, sans-serif; background: #09090b; color: #fafafa; min-height: 100vh; display: flex; justify-content: center; padding: 24px; }\n' +
      '    .app { width: 100%; max-width: 760px; display: flex; flex-direction: column; gap: 14px; }\n' +
      '    .card { background: #121216; border: 1px solid #27272a; border-radius: 14px; padding: 18px; }\n' +
      '    h1 { margin: 0 0 6px; font-size: 21px; } p.sub { margin: 0; color: #a1a1aa; font-size: 13px; }\n' +
      '    .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }\n' +
      '    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }\n' +
      '    input { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #32323b; background: #0e0e12; color: #fafafa; }\n' +
      '    label { display: block; font-size: 12px; color: #a1a1aa; margin-bottom: 4px; }\n' +
      '    button { padding: 10px 16px; border: 0; border-radius: 8px; background: #fafafa; color: #09090b; font-weight: 600; cursor: pointer; }\n' +
      '    button.sec { background: #202027; color: #fafafa; border: 1px solid #32323b; }\n' +
      '    .big-display { font-size: 34px; font-weight: 800; text-align: center; padding: 22px; background: #0e0e12; border: 1px solid #27272a; border-radius: 12px; word-break: break-all; }\n' +
      '    ul.log { list-style: none; padding: 0; margin: 12px 0 0; display: flex; flex-direction: column; gap: 6px; }\n' +
      '    ul.log li { padding: 8px 12px; background: #0e0e12; border: 1px solid #222228; border-radius: 8px; font-size: 13px; }\n' +
      '  </style>\n</head>\n<body>\n  <div class="app">\n' +
      htmlBody +
      '\n  </div>\n  <script>\n' +
      scriptBody +
      '\n  </script>\n</body>\n</html>';

    return {
      title,
      nodeIds: selectedNodes.map((n) => n.id),
      code
    };
  }

  return {
    HTML_TAGS,
    CSS_PROPS,
    JS_CONCEPTS,
    synthesizeApp
  };
})();
