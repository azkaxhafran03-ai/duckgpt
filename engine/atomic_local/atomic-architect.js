/**
 * AtomicLocal 1.0 — File 5/7: Interactive Web & Canvas Game Architect
 * Merakit aplikasi utuh (HTML + CSS + JS + WebAudio + localStorage) siap dijalankan di DuckRunner.
 */

const AtomicArchitect = (() => {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toTitleCase(str) {
    return String(str || 'Aplikasi Interaktif')
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  // Template 1: Mini Game Canvas 2D dengan WebAudio API & Highscore localStorage
  function buildCanvasGame(title, goalLower) {
    const isDuckTheme = /\b(bebek|duck|ular|snake|tangkap|catch|hindar|dodge)\b/.test(goalLower);
    const mode = /\b(ular|snake)\b/.test(goalLower) ? 'snake' : 'catcher';

    if (mode === 'snake') {
      return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #09090b; color: #fafafa; font-family: system-ui, sans-serif;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 100vh; gap: 14px; padding: 16px;
    }
    .hud { display: flex; gap: 20px; font-weight: 700; font-size: 15px; }
    canvas { background: #121218; border: 2px solid #3f3f46; border-radius: 12px; max-width: 100%; }
    .controls { display: grid; grid-template-columns: repeat(3, 54px); gap: 6px; }
    button {
      background: #27272a; color: #fafafa; border: 1px solid #3f3f46; border-radius: 8px;
      padding: 10px; font-weight: 700; cursor: pointer;
    }
    button:active { background: #fafafa; color: #09090b; }
  </style>
</head>
<body>
  <h2>${escapeHtml(title)}</h2>
  <div class="hud">
    <span>Skor: <strong id="score">0</strong></span>
    <span>Rekor: <strong id="best">0</strong></span>
  </div>
  <canvas id="game" width="360" height="360"></canvas>
  <div class="controls">
    <div></div><button onclick="setDir(0,-1)">▲</button><div></div>
    <button onclick="setDir(-1,0)">◀</button><button onclick="resetGame()">↻</button><button onclick="setDir(1,0)">▶</button>
    <div></div><button onclick="setDir(0,1)">▼</button><div></div>
  </div>
  <script>
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const grid = 18, cells = 20;
    let snake, dir, food, score, best = Number(localStorage.getItem('atomic_snake_best') || 0);
    document.getElementById('best').textContent = best;

    function beep(freq) {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ac.createOscillator();
        osc.frequency.value = freq;
        osc.connect(ac.destination);
        osc.start();
        osc.stop(ac.currentTime + 0.07);
      } catch (_) {}
    }

    function resetGame() {
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }];
      dir = { x: 1, y: 0 };
      score = 0;
      document.getElementById('score').textContent = 0;
      spawnFood();
    }

    function spawnFood() {
      food = { x: Math.floor(Math.random() * cells), y: Math.floor(Math.random() * cells) };
    }

    function setDir(x, y) {
      if (dir.x + x === 0 && dir.y + y === 0) return;
      dir = { x, y };
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w') setDir(0, -1);
      if (e.key === 'ArrowDown' || e.key === 's') setDir(0, 1);
      if (e.key === 'ArrowLeft' || e.key === 'a') setDir(-1, 0);
      if (e.key === 'ArrowRight' || e.key === 'd') setDir(1, 0);
    });

    function tick() {
      const head = { x: (snake[0].x + dir.x + cells) % cells, y: (snake[0].y + dir.y + cells) % cells };
      if (snake.some((s) => s.x === head.x && s.y === head.y)) {
        beep(150);
        resetGame();
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        beep(520);
        document.getElementById('score').textContent = score;
        if (score > best) {
          best = score;
          localStorage.setItem('atomic_snake_best', best);
          document.getElementById('best').textContent = best;
        }
        spawnFood();
      } else {
        snake.pop();
      }

      ctx.fillStyle = '#121218';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(food.x * grid + grid / 2, food.y * grid + grid / 2, grid / 2.4, 0, Math.PI * 2);
      ctx.fill();

      snake.forEach((seg, i) => {
        ctx.fillStyle = i === 0 ? '#4ade80' : '#22c55e';
        ctx.fillRect(seg.x * grid + 1, seg.y * grid + 1, grid - 2, grid - 2);
      });
    }

    resetGame();
    setInterval(tick, 120);
  </script>
</body>
</html>`;
    }

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #0f172a; color: #f8fafc; font-family: system-ui, sans-serif;
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-height: 100vh; gap: 12px; padding: 16px;
    }
    .stats { display: flex; gap: 18px; font-size: 15px; font-weight: 700; }
    canvas { background: #1e293b; border: 2px solid #38bdf8; border-radius: 12px; max-width: 100%; touch-action: none; }
    p { font-size: 13px; color: #94a3b8; }
  </style>
</head>
<body>
  <h2>${escapeHtml(title)}</h2>
  <div class="stats">
    <span>Skor: <strong id="sc">0</strong></span>
    <span>Nyawa: <strong id="lf">3</strong></span>
    <span>Rekor: <strong id="hi">0</strong></span>
  </div>
  <canvas id="cv" width="380" height="440"></canvas>
  <p>Geser mouse/jari atau tekan tombol panah Kiri / Kanan untuk menangkap bintang emas!</p>
  <script>
    const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
    let px = 160, pw = 64, score = 0, lives = 3;
    let hi = Number(localStorage.getItem('atomic_catch_hi') || 0);
    document.getElementById('hi').textContent = hi;
    let items = [];

    function tone(f) {
      try {
        const c = new (window.AudioContext || window.webkitAudioContext)();
        const o = c.createOscillator();
        o.frequency.value = f; o.connect(c.destination); o.start(); o.stop(c.currentTime + 0.08);
      } catch (_) {}
    }

    function moveTo(clientX) {
      const rect = cv.getBoundingClientRect();
      px = Math.max(0, Math.min(cv.width - pw, clientX - rect.left - pw / 2));
    }
    cv.addEventListener('mousemove', (e) => moveTo(e.clientX));
    cv.addEventListener('touchmove', (e) => { e.preventDefault(); moveTo(e.touches[0].clientX); }, { passive: false });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') px = Math.max(0, px - 28);
      if (e.key === 'ArrowRight') px = Math.min(cv.width - pw, px + 28);
    });

    setInterval(() => {
      items.push({ x: Math.random() * (cv.width - 24) + 12, y: -15, vy: 2.6 + Math.random() * 2.2, bad: Math.random() < 0.25 });
    }, 680);

    function loop() {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, cv.width, cv.height);

      // Player
      ctx.fillStyle = '${isDuckTheme ? '#facc15' : '#38bdf8'}';
      ctx.fillRect(px, cv.height - 28, pw, 16);

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.vy;
        ctx.fillStyle = it.bad ? '#ef4444' : '#fde047';
        ctx.beginPath();
        ctx.arc(it.x, it.y, 10, 0, Math.PI * 2);
        ctx.fill();

        const hit = it.y + 10 >= cv.height - 28 && it.y - 10 <= cv.height - 12 && it.x >= px && it.x <= px + pw;
        if (hit) {
          if (it.bad) {
            lives--; tone(140);
          } else {
            score += 10; tone(600);
            if (score > hi) { hi = score; localStorage.setItem('atomic_catch_hi', hi); }
          }
          items.splice(i, 1);
          document.getElementById('sc').textContent = score;
          document.getElementById('lf').textContent = lives;
          document.getElementById('hi').textContent = hi;
          if (lives <= 0) {
            alert('Game Over! Skor akhir: ' + score);
            score = 0; lives = 3; items = [];
            document.getElementById('sc').textContent = 0;
            document.getElementById('lf').textContent = 3;
          }
        } else if (it.y > cv.height + 20) {
          items.splice(i, 1);
        }
      }
      requestAnimationFrame(loop);
    }
    loop();
  </script>
</body>
</html>`;
  }

  // Template 2: Generator Angka Acak / Gacha dengan dukungan rentang khusus (misal: 9-12)
  function buildRandomGenerator(title, range) {
    const minVal = range && Number.isFinite(range.min) ? range.min : 1;
    const maxVal = range && Number.isFinite(range.max) ? range.max : 100;

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body {
      background: #09090b; color: #fafafa; margin: 0; min-height: 100vh;
      display: flex; align-items: center; justify-content: center; padding: 20px;
    }
    .card {
      width: 100%; max-width: 420px; background: #141419; border: 1px solid #27272a;
      border-radius: 16px; padding: 24px; display: flex; flex-direction: column; gap: 16px;
    }
    .display {
      background: #09090b; border: 1px solid #3f3f46; border-radius: 12px;
      padding: 24px; text-align: center; font-size: 46px; font-weight: 800; color: #38bdf8;
    }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    label { font-size: 12px; color: #a1a1aa; display: flex; flex-direction: column; gap: 4px; }
    input {
      background: #09090b; border: 1px solid #3f3f46; border-radius: 8px;
      padding: 10px; color: #fafafa; font-size: 15px; font-weight: 600;
    }
    button {
      background: #fafafa; color: #09090b; border: none; border-radius: 10px;
      padding: 12px; font-weight: 700; font-size: 15px; cursor: pointer;
    }
    button:hover { background: #e4e4e7; }
    .hist { font-size: 12.5px; color: #a1a1aa; max-height: 90px; overflow-y: auto; }
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin:0;font-size:18px;">${escapeHtml(title)}</h2>
    <div id="out" class="display">-</div>
    <div class="row">
      <label>Minimal<input id="minInp" type="number" value="${minVal}" /></label>
      <label>Maksimal<input id="maxInp" type="number" value="${maxVal}" /></label>
    </div>
    <button onclick="roll()">Acak Angka Sekarang</button>
    <div id="hist" class="hist">Riwayat acakan: belum ada</div>
  </div>
  <script>
    const logs = [];
    function roll() {
      const a = Number(document.getElementById('minInp').value);
      const b = Number(document.getElementById('maxInp').value);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      const val = Math.floor(Math.random() * (hi - lo + 1)) + lo;
      document.getElementById('out').textContent = val;
      logs.unshift(val);
      document.getElementById('hist').textContent = 'Riwayat: ' + logs.slice(0, 12).join(', ');
    }
    roll();
  </script>
</body>
</html>`;
  }

  // Template 3: Kalkulator Lengkap (termasuk mode Diskon jika diminta)
  function buildCalculatorApp(title, goalLower, numbers = []) {
    const isDiscount = /\b(diskon|potongan|harga|belanja|kasir)\b/.test(goalLower);
    if (isDiscount) {
      const initPrice = numbers[1] || numbers[0] || 100000;
      const initDisc = numbers[0] && numbers[0] <= 100 ? numbers[0] : 15;
      return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body { background: #09090b; color: #fafafa; margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .box { width: 100%; max-width: 420px; background: #141419; border: 1px solid #27272a; border-radius: 16px; padding: 22px; display: flex; flex-direction: column; gap: 14px; }
    label { font-size: 13px; color: #a1a1aa; display: flex; flex-direction: column; gap: 5px; }
    input { background: #09090b; border: 1px solid #3f3f46; border-radius: 8px; padding: 10px; color: #fafafa; font-size: 15px; }
    .res { background: #09090b; border: 1px solid #27272a; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 6px; }
  </style>
</head>
<body>
  <div class="box">
    <h2 style="margin:0;font-size:18px;">${escapeHtml(title)}</h2>
    <label>Harga Awal (Rp)<input id="price" type="number" value="${initPrice}" oninput="calc()" /></label>
    <label>Diskon (%)<input id="disc" type="number" value="${initDisc}" oninput="calc()" /></label>
    <div class="res">
      <div>Potongan Harga: <strong id="cut" style="color:#facc15;">Rp 0</strong></div>
      <div>Harga Akhir: <strong id="final" style="color:#4ade80;font-size:20px;">Rp 0</strong></div>
    </div>
  </div>
  <script>
    function fmt(n) { return 'Rp ' + Math.round(n).toLocaleString('id-ID'); }
    function calc() {
      const p = Number(document.getElementById('price').value) || 0;
      const d = Number(document.getElementById('disc').value) || 0;
      const cut = p * (d / 100);
      document.getElementById('cut').textContent = fmt(cut);
      document.getElementById('final').textContent = fmt(Math.max(0, p - cut));
    }
    calc();
  </script>
</body>
</html>`;
    }

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body { background: #09090b; color: #fafafa; margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .calc { width: 100%; max-width: 340px; background: #141419; border: 1px solid #27272a; border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
    .scr { background: #09090b; border: 1px solid #3f3f46; border-radius: 10px; padding: 14px; text-align: right; font-size: 26px; font-weight: 700; overflow-x: auto; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    button { background: #27272a; color: #fafafa; border: none; border-radius: 10px; padding: 14px; font-size: 16px; font-weight: 700; cursor: pointer; }
    button.op { background: #3b82f6; }
    button.eq { background: #22c55e; color: #052e16; }
  </style>
</head>
<body>
  <div class="calc">
    <div style="font-size:13px;color:#a1a1aa;font-weight:600;">${escapeHtml(title)}</div>
    <div id="scr" class="scr">0</div>
    <div class="grid">
      <button onclick="clr()">C</button><button onclick="add('(')">(</button><button onclick="add(')')">)</button><button class="op" onclick="add('/')">÷</button>
      <button onclick="add('7')">7</button><button onclick="add('8')">8</button><button onclick="add('9')">9</button><button class="op" onclick="add('*')">×</button>
      <button onclick="add('4')">4</button><button onclick="add('5')">5</button><button onclick="add('6')">6</button><button class="op" onclick="add('-')">−</button>
      <button onclick="add('1')">1</button><button onclick="add('2')">2</button><button onclick="add('3')">3</button><button class="op" onclick="add('+')">+</button>
      <button onclick="add('0')">0</button><button onclick="add('.')">.</button><button onclick="back()">⌫</button><button class="eq" onclick="solve()">=</button>
    </div>
  </div>
  <script>
    let buf = '';
    const scr = document.getElementById('scr');
    function add(c) { buf += c; scr.textContent = buf; }
    function clr() { buf = ''; scr.textContent = '0'; }
    function back() { buf = buf.slice(0, -1); scr.textContent = buf || '0'; }
    function solve() {
      try {
        const safe = buf.replace(/[^0-9+\\-*/().]/g, '');
        const res = Function('"use strict";return(' + safe + ')')();
        buf = String(res);
        scr.textContent = buf;
      } catch (_) { scr.textContent = 'Error'; buf = ''; }
    }
  </script>
</body>
</html>`;
  }

  // Template 4: Todo / Catatan / Daftar Tugas dengan localStorage
  function buildTodoOrNotesApp(title) {
    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body { background: #09090b; color: #fafafa; margin: 0; min-height: 100vh; display: flex; justify-content: center; padding: 24px 16px; }
    .app { width: 100%; max-width: 480px; background: #141419; border: 1px solid #27272a; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; gap: 14px; height: fit-content; }
    .bar { display: flex; gap: 8px; }
    input { flex: 1; background: #09090b; border: 1px solid #3f3f46; border-radius: 8px; padding: 10px; color: #fafafa; }
    button { background: #fafafa; color: #09090b; border: none; border-radius: 8px; padding: 10px 14px; font-weight: 700; cursor: pointer; }
    li { list-style: none; background: #09090b; border: 1px solid #27272a; border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    li.done span { text-decoration: line-through; color: #71717a; }
    ul { padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
  </style>
</head>
<body>
  <div class="app">
    <h2 style="margin:0;font-size:18px;">${escapeHtml(title)}</h2>
    <div class="bar">
      <input id="inp" placeholder="Tulis item baru..." onkeydown="if(event.key==='Enter')addItem()" />
      <button onclick="addItem()">Tambah</button>
    </div>
    <ul id="list"></ul>
  </div>
  <script>
    const KEY = 'atomic_todo_items_v1';
    let items = JSON.parse(localStorage.getItem(KEY) || '[]');
    function save() { localStorage.setItem(KEY, JSON.stringify(items)); render(); }
    function addItem() {
      const inp = document.getElementById('inp');
      if (!inp.value.trim()) return;
      items.unshift({ text: inp.value.trim(), done: false });
      inp.value = '';
      save();
    }
    function toggle(i) { items[i].done = !items[i].done; save(); }
    function del(i) { items.splice(i, 1); save(); }
    function render() {
      document.getElementById('list').innerHTML = items.map((it, i) =>
        '<li class="' + (it.done ? 'done' : '') + '"><span style="cursor:pointer;flex:1" onclick="toggle(' + i + ')">' + it.text + '</span><button style="background:#ef4444;color:#fff;padding:4px 8px;" onclick="del(' + i + ')">Hapus</button></li>'
      ).join('');
    }
    render();
  </script>
</body>
</html>`;
  }

  // Template 5: Kanvas Gambar / Animasi / Visual Interaktif
  function buildVisualCanvasApp(title) {
    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, sans-serif; }
    body { background: #09090b; color: #fafafa; margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 16px; }
    .tools { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    canvas { background: #ffffff; border-radius: 12px; border: 2px solid #3f3f46; max-width: 100%; touch-action: none; cursor: crosshair; }
    button { background: #27272a; color: #fafafa; border: 1px solid #3f3f46; border-radius: 8px; padding: 7px 12px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <h2 style="margin:0;font-size:18px;">${escapeHtml(title)}</h2>
  <div class="tools">
    <input id="col" type="color" value="#2563eb" />
    <input id="sz" type="range" min="2" max="24" value="5" />
    <button onclick="ctx.clearRect(0,0,cv.width,cv.height)">Bersihkan Kanvas</button>
  </div>
  <canvas id="cv" width="460" height="340"></canvas>
  <script>
    const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
    let drawing = false;
    function pos(e) {
      const r = cv.getBoundingClientRect();
      const t = e.touches ? e.touches[0] : e;
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    }
    function start(e) { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); }
    function draw(e) {
      if (!drawing) return;
      e.preventDefault();
      const p = pos(e);
      ctx.strokeStyle = document.getElementById('col').value;
      ctx.lineWidth = document.getElementById('sz').value;
      ctx.lineCap = 'round';
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    function end() { drawing = false; }
    cv.addEventListener('mousedown', start); cv.addEventListener('mousemove', draw); window.addEventListener('mouseup', end);
    cv.addEventListener('touchstart', start); cv.addEventListener('touchmove', draw, { passive: false }); window.addEventListener('touchend', end);
  </script>
</body>
</html>`;
  }

  function buildApp(payload) {
    const goal = String(payload.goal || 'Aplikasi Web').trim();
    const lower = goal.toLowerCase();
    const title = toTitleCase(goal);

    let code = '';
    if (/\b(game|permainan|ular|snake|tangkap|catch|arcade)\b/.test(lower)) {
      code = buildCanvasGame(title, lower);
    } else if (/\b(acak|random|gacha|dadu|undian|angka|nomor)\b/.test(lower)) {
      code = buildRandomGenerator(title, payload.range);
    } else if (/\b(kalkulator|calculator|hitung|diskon|kasir)\b/.test(lower)) {
      code = buildCalculatorApp(title, lower, payload.numbers);
    } else if (/\b(gambar|lukis|paint|draw|kanvas|canvas|sketsa)\b/.test(lower)) {
      code = buildVisualCanvasApp(title);
    } else if (typeof LibCoding !== 'undefined' && LibCoding.synthesizeApp) {
      const fallback = LibCoding.synthesizeApp(goal, payload.rawRequest || goal);
      code = fallback.code;
    } else {
      code = buildTodoOrNotesApp(title);
    }

    return { title, code, goal };
  }

  // Modifikasi lanjutan kode HTML yang sudah dibuat (warna, judul, rentang angka)
  function modifyExistingApp(prevApp, rawRequest) {
    let code = prevApp.code;
    let title = prevApp.title;
    const lower = rawRequest.toLowerCase();

    const colorMap = {
      biru: '#1d4ed8', merah: '#b91c1c', hijau: '#15803d', kuning: '#ca8a04',
      ungu: '#6d28d9', pink: '#be185d', hitam: '#09090b', putih: '#f8fafc',
      oranye: '#c2410c', abu: '#374151', cyan: '#0e7490'
    };

    for (const [name, hex] of Object.entries(colorMap)) {
      if (lower.includes(name)) {
        const fg = hex === '#f8fafc' ? '#0f172a' : '#f8fafc';
        code = code.replace(/background\s*:\s*#[0-9a-fA-F]{3,6}/g, `background:${hex}`);
        if (code.includes('</style>')) {
          code = code.replace('</style>', `body { background: ${hex} !important; color: ${fg} !important; }\n</style>`);
        }
        break;
      }
    }

    const rangeMatch = rawRequest.match(/(-?\d+)\s*(?:sampai|hingga|sd|-|to)\s*(-?\d+)/i);
    if (rangeMatch && code.includes('id="minInp"')) {
      code = code
        .replace(/(id="minInp"[^>]*value=")-?\d+(")/, `$1${rangeMatch[1]}$2`)
        .replace(/(id="maxInp"[^>]*value=")-?\d+(")/, `$1${rangeMatch[2]}$2`);
    }

    const titleMatch = rawRequest.match(/(?:judul|title)\s+(?:jadi|menjadi|ke)?\s*["']?([^"'\n.!?]{2,40})["']?/i);
    if (titleMatch) {
      title = toTitleCase(titleMatch[1]);
      code = code.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
      code = code.replace(/<h2[^>]*>.*?<\/h2>/i, `<h2>${escapeHtml(title)}</h2>`);
    }

    return { title, code, goal: prevApp.goal };
  }

  return {
    buildApp,
    modifyExistingApp
  };
})();
