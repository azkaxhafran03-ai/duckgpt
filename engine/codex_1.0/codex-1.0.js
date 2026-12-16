/**
 * Codex 1.0 — File 6/6: Master Programming & App Synthesis Orchestrator
 * Spesialis pembuatan aplikasi web, game Canvas, 3D interaktif, studio audio, & modul Firebase.
 */

const CodexEngine = (() => {
  'use strict';

  const MODEL_ID = 'Codex 1.0';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function buildAudioSynthPad(spec) {
    return CodexUIComposer.wrapDocument({
      title: spec.title,
      palette: spec.palette,
      extraCss: `
        .keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
        .key {
          padding: 26px 8px; border-radius: 12px; font-weight: 800; font-size: 15px;
          background: rgba(255,255,255,0.08); border: 1px solid var(--border); color: var(--text); cursor: pointer;
        }
        .key:active { background: var(--accent); color: #09090b; }
      `,
      bodyHtml: `
        <div class="codex-shell">
          <div class="codex-header">
            <span class="codex-title">${CodexUIComposer.esc(spec.title)}</span>
            <span class="codex-badge">WebAudio Synth</span>
          </div>
          <div class="keys">
            <button class="key" onclick="play(261.63)">DO (C4)</button>
            <button class="key" onclick="play(293.66)">RE (D4)</button>
            <button class="key" onclick="play(329.63)">MI (E4)</button>
            <button class="key" onclick="play(349.23)">FA (F4)</button>
            <button class="key" onclick="play(392.00)">SOL (G4)</button>
            <button class="key" onclick="play(440.00)">LA (A4)</button>
            <button class="key" onclick="play(493.88)">SI (B4)</button>
            <button class="key" onclick="play(523.25)">DO (C5)</button>
          </div>
        </div>
      `,
      scriptCode: `
        function play(freq) {
          const ac = new (window.AudioContext || window.webkitAudioContext)();
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.25, ac.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.45);
          osc.connect(gain); gain.connect(ac.destination);
          osc.start(); osc.stop(ac.currentTime + 0.45);
        }
      `
    });
  }

  function buildPomodoroTimer(spec) {
    return CodexUIComposer.wrapDocument({
      title: spec.title,
      palette: spec.palette,
      extraCss: `
        .clock { font-size: 54px; font-weight: 800; text-align: center; color: var(--accent); padding: 16px 0; font-variant-numeric: tabular-nums; }
      `,
      bodyHtml: `
        <div class="codex-shell" style="max-width:400px;">
          <div class="codex-header">
            <span class="codex-title">${CodexUIComposer.esc(spec.title)}</span>
            <span class="codex-badge">Focus Timer</span>
          </div>
          <div id="clock" class="clock">25:00</div>
          <div class="grid-2">
            <button class="btn" onclick="start()">Mulai</button>
            <button class="btn btn-ghost" onclick="reset()">Reset 25m</button>
          </div>
        </div>
      `,
      scriptCode: `
        let sec = 25 * 60, timer = null;
        function render() {
          const m = String(Math.floor(sec / 60)).padStart(2, '0');
          const s = String(sec % 60).padStart(2, '0');
          document.getElementById('clock').textContent = m + ':' + s;
        }
        function start() {
          if (timer) return;
          timer = setInterval(() => {
            if (sec > 0) { sec--; render(); }
            else { clearInterval(timer); timer = null; alert('Waktu selesai!'); }
          }, 1000);
        }
        function reset() { clearInterval(timer); timer = null; sec = 25 * 60; render(); }
      `
    });
  }

  function buildCrudDashboard(spec) {
    const storageAdapter = CodexFirebaseBridge.generateStorageAdapter(
      spec.firebaseConfig,
      'codex_items_' + spec.title.toLowerCase().replace(/[^a-z0-9]/g, '_')
    );

    return CodexUIComposer.wrapDocument({
      title: spec.title,
      palette: spec.palette,
      extraCss: `
        .item-row {
          display: flex; justify-content: space-between; align-items: center; gap: 10px;
          padding: 10px 12px; border-radius: 10px; background: rgba(0,0,0,0.28); border: 1px solid var(--border);
        }
      `,
      bodyHtml: `
        <div class="codex-shell">
          <div class="codex-header">
            <span class="codex-title">${CodexUIComposer.esc(spec.title)}</span>
            <span class="codex-badge">${spec.useFirebase ? 'Firebase Sync' : 'Local Storage'}</span>
          </div>
          <div style="display:flex;gap:8px;">
            <input id="inp" placeholder="Tambahkan entri baru..." onkeydown="if(event.key==='Enter')add()" />
            <button class="btn" onclick="add()">Simpan</button>
          </div>
          <div id="list" style="display:flex;flex-direction:column;gap:8px;"></div>
        </div>
      `,
      scriptCode: `
        ${storageAdapter}
        let items = [];
        async function init() {
          items = await loadRecords();
          render();
        }
        async function add() {
          const inp = document.getElementById('inp');
          if (!inp.value.trim()) return;
          items.unshift({ id: Date.now(), text: inp.value.trim(), time: new Date().toLocaleTimeString() });
          inp.value = '';
          render();
          await saveRecords(items);
        }
        async function remove(id) {
          items = items.filter((x) => x.id !== id);
          render();
          await saveRecords(items);
        }
        function render() {
          document.getElementById('list').innerHTML = items.length === 0
            ? '<div style="opacity:0.6;font-size:13px;">Belum ada data tersimpan.</div>'
            : items.map((it) =>
                '<div class="item-row"><div><strong>' + it.text + '</strong><div style="font-size:11px;opacity:0.65;">' + it.time + '</div></div>' +
                '<button class="btn btn-ghost" style="padding:5px 10px;font-size:12px;" onclick="remove(' + it.id + ')">Hapus</button></div>'
              ).join('');
        }
        init();
      `
    });
  }

  async function generate(promptText, context = {}) {
    const spec = CodexSpecParser.parse(promptText, context);
    await sleep(160);

    let rawHtml = '';
    if (spec.category === '3d_scene') {
      rawHtml = CodexGameScaffold.build3DInteractiveScene(spec);
    } else if (spec.subType === 'space_shooter') {
      rawHtml = CodexGameScaffold.buildSpaceShooter(spec);
    } else if (spec.subType === 'flappy_runner') {
      rawHtml = CodexGameScaffold.buildFlappyRunner(spec);
    } else if (spec.category === 'game_2d' && typeof AtomicArchitect !== 'undefined') {
      rawHtml = AtomicArchitect.buildApp({ goal: spec.title, rawRequest: spec.raw, range: spec.range }).code;
    } else if (spec.subType === 'synth_pad') {
      rawHtml = buildAudioSynthPad(spec);
    } else if (spec.subType === 'pomodoro_timer') {
      rawHtml = buildPomodoroTimer(spec);
    } else if ((spec.subType === 'rng_gacha' || spec.subType === 'smart_calculator') && typeof AtomicArchitect !== 'undefined') {
      rawHtml = AtomicArchitect.buildApp({ goal: spec.title, rawRequest: spec.raw, range: spec.range }).code;
    } else {
      rawHtml = buildCrudDashboard(spec);
    }

    const verified = CodexSyntaxVerifier.verify(rawHtml);

    const answer =
      `[Codex 1.0 · Build Complete]\n` +
      `• Proyek: **${spec.title}** (${spec.category} / ${spec.subType})\n` +
      `• Penyimpanan: ${spec.useFirebase ? 'Terhubung ke Firebase Workspace' : 'LocalStorage Browser'}\n\n` +
      `${verified.code}\n\n` +
      `Klik tombol **▶ Jalankan Kode** di bawah untuk membuka hasil build di **DuckRunner**.`;

    return {
      model: MODEL_ID,
      title: spec.title,
      code: verified.code,
      answer,
      timestamp: Date.now()
    };
  }

  async function streamGenerate(promptText, context = {}, callbacks = {}) {
    if (typeof callbacks.onStart === 'function') callbacks.onStart();
    const res = await generate(promptText, context);
    const chunks = res.answer.match(/(\S+\s*|\n)/g) || [res.answer];
    let buf = '';

    for (let i = 0; i < chunks.length; i++) {
      buf += chunks[i];
      if (typeof callbacks.onToken === 'function') callbacks.onToken(buf, res);
      await sleep(5);
    }

    if (typeof callbacks.onComplete === 'function') callbacks.onComplete(res);
    return res;
  }

  return {
    MODEL_ID,
    generate,
    streamGenerate
  };
})();
