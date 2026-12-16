/**
 * DuckGPT — DuckRunner Live Code Sandbox (engine/code_runner/duck-runner.js)
 * Menjalankan kode HTML/CSS/JS langsung di dalam aplikasi dengan viewport Desktop/HP & Console Log.
 */

const DuckRunner = (() => {
  'use strict';

  let currentCode = '';
  let currentTitle = 'Live Preview';
  let viewportMode = 'desktop'; // 'desktop' | 'mobile'
  let activeTab = 'preview';      // 'preview' | 'code'

  function extractRunnableHTML(rawText) {
    const str = String(rawText || '');
    const docStart = str.indexOf('<!DOCTYPE html>');
    const htmlStart = docStart !== -1 ? docStart : str.indexOf('<html');
    const htmlEnd = str.lastIndexOf('</html>');

    if (htmlStart !== -1 && htmlEnd !== -1) {
      return str.slice(htmlStart, htmlEnd + 7);
    }
    if (str.includes('<script>') || str.includes('<style>') || str.includes('<div')) {
      return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head><body>${str}</body></html>`;
    }
    return null;
  }

  function injectConsoleBridge(htmlCode) {
    const bridgeScript = `
      <script>
        (function() {
          const sendLog = (level, args) => {
            try {
              const text = Array.from(args).map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
              window.parent.postMessage({ source: 'DuckRunnerConsole', level, text }, '*');
            } catch (_) {}
          };
          const origLog = console.log;
          const origWarn = console.warn;
          const origErr = console.error;
          console.log = function(...a) { sendLog('log', a); origLog.apply(console, a); };
          console.warn = function(...a) { sendLog('warn', a); origWarn.apply(console, a); };
          console.error = function(...a) { sendLog('error', a); origErr.apply(console, a); };
          window.addEventListener('error', (e) => sendLog('error', [e.message + ' (line ' + e.lineno + ')']));
        })();
      <\/script>
    `;
    if (htmlCode.includes('</head>')) {
      return htmlCode.replace('</head>', `${bridgeScript}\n</head>`);
    }
    return bridgeScript + htmlCode;
  }

  function ensureOverlay() {
    let overlay = document.getElementById('duckRunnerOverlay');
    if (overlay) return overlay;

    overlay = document.createElement('div');
    overlay.id = 'duckRunnerOverlay';
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 120; background: rgba(0, 0, 0, 0.82);
      display: none; align-items: center; justify-content: center; padding: 14px;
    `;

    overlay.innerHTML = `
      <div style="
        width: 100%; max-width: 1080px; height: 90vh; background: var(--bg-surface, #121216);
        border: 1px solid var(--border-strong, #32323B); border-radius: 14px;
        display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 24px 60px rgba(0,0,0,0.8);
      ">
        <div style="
          padding: 10px 16px; background: var(--bg-sidebar, #0D0D10);
          border-bottom: 1px solid var(--border, #222228);
          display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        ">
          <div style="display:flex; align-items:center; gap:8px;">
            <span style="padding:3px 9px; border-radius:999px; background:#16a34a; color:#fff; font-size:11px; font-weight:700;">LIVE RUNNER</span>
            <strong id="drTitle" style="font-size:14px;">Preview</strong>
          </div>

          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <button type="button" id="drTabPreview" class="btn btn-primary btn-sm">Preview</button>
            <button type="button" id="drTabCode" class="btn btn-secondary btn-sm">Edit Kode</button>
            <button type="button" id="drViewportBtn" class="btn btn-secondary btn-sm">Mode: Desktop</button>
            <button type="button" id="drReloadBtn" class="btn btn-secondary btn-sm">Reload</button>
            <button type="button" id="drCloseBtn" class="btn btn-danger btn-sm">Tutup</button>
          </div>
        </div>

        <div id="drPreviewWrap" style="
          flex: 1; background: #1a1a20; display: flex; align-items: center; justify-content: center;
          overflow: auto; padding: 12px;
        ">
          <iframe id="drIframe" sandbox="allow-scripts allow-modals allow-forms" style="
            width: 100%; height: 100%; border: 1px solid #2e2e38; border-radius: 10px;
            background: #ffffff; transition: width 0.2s ease;
          "></iframe>
        </div>

        <div id="drCodeWrap" class="hidden" style="flex:1; display:flex; flex-direction:column; overflow:hidden;">
          <textarea id="drCodeEditor" style="
            flex: 1; width: 100%; padding: 16px; border: none; background: #09090B; color: #FAFAFA;
            font-family: var(--font-mono, monospace); font-size: 12.5px; line-height: 1.6; resize: none; outline: none;
          "></textarea>
          <div style="padding:8px 16px; background:var(--bg-sidebar,#0D0D10); border-top:1px solid var(--border,#222228); display:flex; justify-content:flex-end;">
            <button type="button" id="drApplyCodeBtn" class="btn btn-primary btn-sm">Terapkan & Jalankan</button>
          </div>
        </div>

        <div style="
          height: 108px; background: #09090B; border-top: 1px solid var(--border, #222228);
          display: flex; flex-direction: column;
        ">
          <div style="padding: 4px 14px; font-size: 11px; color: #A1A1AA; border-bottom: 1px solid #1c1c22; display:flex; justify-content:space-between;">
            <span>Console Output</span>
            <button type="button" id="drClearConsole" style="color:#A1A1AA; font-size:11px;">Bersihkan</button>
          </div>
          <div id="drConsoleBody" style="
            flex: 1; overflow-y: auto; padding: 6px 14px; font-family: var(--font-mono, monospace);
            font-size: 11.5px; color: #d4d4d8; display: flex; flex-direction: column; gap: 3px;
          "></div>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    window.addEventListener('message', (e) => {
      if (e.data && e.data.source === 'DuckRunnerConsole') {
        appendConsole(e.data.level, e.data.text);
      }
    });

    document.getElementById('drCloseBtn').onclick = close;
    document.getElementById('drReloadBtn').onclick = () => renderFrame();
    document.getElementById('drClearConsole').onclick = () => {
      document.getElementById('drConsoleBody').innerHTML = '';
    };

    document.getElementById('drViewportBtn').onclick = () => {
      viewportMode = viewportMode === 'desktop' ? 'mobile' : 'desktop';
      const btn = document.getElementById('drViewportBtn');
      const iframe = document.getElementById('drIframe');
      btn.textContent = viewportMode === 'desktop' ? 'Mode: Desktop' : 'Mode: HP (375px)';
      iframe.style.width = viewportMode === 'desktop' ? '100%' : '375px';
    };

    document.getElementById('drTabPreview').onclick = () => switchTab('preview');
    document.getElementById('drTabCode').onclick = () => switchTab('code');

    document.getElementById('drApplyCodeBtn').onclick = () => {
      currentCode = document.getElementById('drCodeEditor').value;
      switchTab('preview');
      renderFrame();
    };

    return overlay;
  }

  function appendConsole(level, text) {
    const body = document.getElementById('drConsoleBody');
    if (!body) return;
    const row = document.createElement('div');
    const color = level === 'error' ? '#f87171' : level === 'warn' ? '#fbbf24' : '#a1a1aa';
    row.style.color = color;
    row.textContent = `[${level.toUpperCase()}] ${text}`;
    body.appendChild(row);
    body.scrollTop = body.scrollHeight;
  }

  function switchTab(tab) {
    activeTab = tab;
    const prevWrap = document.getElementById('drPreviewWrap');
    const codeWrap = document.getElementById('drCodeWrap');
    const btnPrev = document.getElementById('drTabPreview');
    const btnCode = document.getElementById('drTabCode');

    if (tab === 'preview') {
      prevWrap.classList.remove('hidden');
      codeWrap.classList.add('hidden');
      btnPrev.className = 'btn btn-primary btn-sm';
      btnCode.className = 'btn btn-secondary btn-sm';
    } else {
      prevWrap.classList.add('hidden');
      codeWrap.classList.remove('hidden');
      btnCode.className = 'btn btn-primary btn-sm';
      btnPrev.className = 'btn btn-secondary btn-sm';
      document.getElementById('drCodeEditor').value = currentCode;
    }
  }

  function renderFrame() {
    const iframe = document.getElementById('drIframe');
    const consoleBody = document.getElementById('drConsoleBody');
    if (consoleBody) consoleBody.innerHTML = '';
    appendConsole('log', 'Menjalankan kode di sandbox...');
    iframe.srcdoc = injectConsoleBridge(currentCode);
  }

  function run(rawText, title = 'DuckRunner Live Preview') {
    const extracted = extractRunnableHTML(rawText);
    if (!extracted) return false;
    currentCode = extracted;
    currentTitle = title;

    const overlay = ensureOverlay();
    document.getElementById('drTitle').textContent = currentTitle;
    overlay.style.display = 'flex';
    switchTab('preview');
    renderFrame();
    return true;
  }

  function close() {
    const overlay = document.getElementById('duckRunnerOverlay');
    if (overlay) {
      overlay.style.display = 'none';
      const iframe = document.getElementById('drIframe');
      if (iframe) iframe.srcdoc = '';
    }
  }

  return {
    extractRunnableHTML,
    run,
    close
  };
})();
