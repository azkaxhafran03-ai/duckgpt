/**
 * Codex 1.0 — File 2/6: Modern UI & CSS Design System Composer
 * Menghasilkan kerangka HTML5 semantik dan CSS responsif siap pakai.
 */

const CodexUIComposer = (() => {
  'use strict';

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function buildBaseStyles(palette) {
    return `
    :root {
      --bg: ${palette.bg};
      --surface: ${palette.surface};
      --accent: ${palette.accent};
      --secondary: ${palette.secondary};
      --text: ${palette.text};
      --border: rgba(255, 255, 255, 0.12);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: "Inter", system-ui, -apple-system, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 18px;
      line-height: 1.5;
    }
    .codex-shell {
      width: 100%;
      max-width: 540px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 22px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .codex-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      border-bottom: 1px solid var(--border);
      padding-bottom: 12px;
    }
    .codex-title { font-size: 18px; font-weight: 750; letter-spacing: -0.01em; }
    .codex-badge {
      font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 999px;
      background: rgba(255,255,255,0.08); color: var(--accent); border: 1px solid var(--border);
    }
    .btn {
      background: var(--accent); color: #09090b; border: none; border-radius: 10px;
      padding: 10px 15px; font-weight: 700; font-size: 14px; cursor: pointer; transition: transform 0.1s ease;
    }
    .btn:active { transform: scale(0.97); }
    .btn-ghost {
      background: rgba(255,255,255,0.07); color: var(--text); border: 1px solid var(--border);
    }
    input, select {
      width: 100%; padding: 10px 12px; border-radius: 10px;
      background: rgba(0,0,0,0.3); border: 1px solid var(--border);
      color: var(--text); font-size: 14px; outline: none;
    }
    input:focus { border-color: var(--accent); }
    .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .panel {
      background: rgba(0,0,0,0.24); border: 1px solid var(--border);
      border-radius: 12px; padding: 14px;
    }`;
  }

  function wrapDocument({ title, palette, extraCss = '', bodyHtml = '', scriptCode = '', headExtra = '' }) {
    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  ${headExtra}
  <style>${buildBaseStyles(palette)}
${extraCss}
  </style>
</head>
<body>
${bodyHtml}
  <script>
${scriptCode}
  </script>
</body>
</html>`;
  }

  return {
    esc,
    wrapDocument
  };
})();
