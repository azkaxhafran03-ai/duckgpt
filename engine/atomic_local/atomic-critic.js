/**
 * AtomicLocal 1.0 — File 6/7: Self-Verifier & Output Quality Critic
 * Memvalidasi kelengkapan kode HTML/JS, memperbaiki tag yang belum tertutup, & menyesuaikan kedalaman jawaban.
 */

const AtomicCritic = (() => {
  'use strict';

  // Memastikan dokumen HTML utuh dan tidak terpotong agar DuckRunner selalu bisa menjalankannya
  function repairHtmlDocument(text) {
    let out = String(text || '');
    const docIdx = out.indexOf('<!DOCTYPE html>');
    if (docIdx === -1) return out;

    let htmlPart = out.slice(docIdx);
    const prefix = out.slice(0, docIdx);

    const openScripts = (htmlPart.match(/<script\b[^>]*>/gi) || []).length;
    const closeScripts = (htmlPart.match(/<\/script>/gi) || []).length;
    if (openScripts > closeScripts) {
      htmlPart += '\n</script>';
    }

    if (!/<\/body>/i.test(htmlPart)) {
      htmlPart += '\n</body>';
    }
    if (!/<\/html>/i.test(htmlPart)) {
      htmlPart += '\n</html>';
    }

    return prefix + htmlPart;
  }

  function verifyAndRefine(draftAnswer, context = {}) {
    let refined = String(draftAnswer || '').trim();
    if (!refined) {
      refined = 'Siap, ada yang mau kita bahas atau kerjakan bareng sekarang?';
    }

    // 1. Perbaiki struktur HTML jika ada kode aplikasi
    if (refined.includes('<!DOCTYPE html>')) {
      refined = repairHtmlDocument(refined);
    }

    // 2. Pangkas basa-basi berlebih jika user memilih Thinking Level: Low
    if (context.thinkingLevel === 'Low' && !refined.includes('<!DOCTYPE html>')) {
      const paragraphs = refined.split(/\n{2,}/);
      if (paragraphs.length > 2) {
        refined = paragraphs.slice(0, 2).join('\n\n');
      }
    }

    // 3. Tambahkan Jejak Kognitif pada mode Extra jika bukan pergantian sifat
    if (
      context.showReasoningTrace &&
      !refined.includes('<!DOCTYPE html>') &&
      Array.isArray(context.traceLines) &&
      context.traceLines.length > 0
    ) {
      refined = `${context.traceLines.join('\n')}\n\n${refined}`;
    }

    return refined;
  }

  return {
    verifyAndRefine,
    repairHtmlDocument
  };
})();
