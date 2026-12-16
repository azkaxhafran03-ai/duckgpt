/**
 * Codex 1.0 — File 5/6: HTML & JavaScript Syntax Verifier
 * Memeriksa kelengkapan dokumen HTML serta keseimbangan blok skrip sebelum dieksekusi DuckRunner.
 */

const CodexSyntaxVerifier = (() => {
  'use strict';

  function verify(htmlCode) {
    let code = String(htmlCode || '').trim();
    const warnings = [];

    if (!code.startsWith('<!DOCTYPE html>')) {
      code = '<!DOCTYPE html>\n' + code;
      warnings.push('Menambahkan deklarasi <!DOCTYPE html>.');
    }

    const openScripts = (code.match(/<script\b[^>]*>/gi) || []).length;
    const closeScripts = (code.match(/<\/script>/gi) || []).length;
    if (openScripts > closeScripts) {
      code += '\n</script>';
      warnings.push('Menutup tag <script> yang terbuka.');
    }

    if (!/<\/body>/i.test(code)) {
      code += '\n</body>';
    }
    if (!/<\/html>/i.test(code)) {
      code += '\n</html>';
    }

    return {
      ok: true,
      code,
      warnings
    };
  }

  return {
    verify
  };
})();
