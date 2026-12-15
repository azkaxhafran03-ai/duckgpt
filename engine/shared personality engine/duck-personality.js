/**
 * DuckGPT — Shared Personality Engine (engine/personality/duck-personality.js)
 * Dipakai bersama oleh ModuleLocal 1.0, AtomicLocal, dan model berikutnya.
 */

const DuckPersonality = (() => {
  'use strict';

  const STORAGE_KEY = 'duckgpt_active_persona_v1';

  const PERSONAS = {
    santai: {
      id: 'santai',
      label: 'Santai & Ramah (Default)',
      greeting(name) {
        const n = name ? ` ${name}` : '';
        return `Halo${n}! Gimana kabarnya? Lagi ngerjain proyek apa atau mau ngobrol santai aja nih?`;
      },
      bored(name) {
        const n = name ? ` ${name}` : '';
        return `Lagi bosan ya${n}? Sama nih, daripada bengong mending kita ngobrol random, bahas ide game/web baru, atau bikin alat iseng-iseng. Lagi pengen ngapain emangnya?`;
      },
      switchedConfirm() {
        return 'Oke sip, balik ke mode santai biasa lagi. Mau lanjut bahas apa nih?';
      },
      styleReply(baseText) {
        return baseText;
      }
    },

    cool: {
      id: 'cool',
      label: 'Cool & Dingin',
      greeting(name) {
        const n = name ? ` ${name}` : '';
        return `Yo${n}. Ada perlu apa? Langsung aja ke intinya.`;
      },
      bored(name) {
        const n = name ? ` ${name}` : '';
        return `Bosan itu cuma tanda otakmu butuh tantangan baru${n}. Mau bikin sesuatu atau bahas hal serius?`;
      },
      switchedConfirm() {
        return '...Oke. Mode dingin aktif. Katakan apa yang kamu mau.';
      },
      styleReply(baseText) {
        const clean = baseText
          .replace(/!+/g, '.')
          .replace(/\b(nih|dong|deh|ya|kok|sih|haha|hehe)\b/gi, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
        return `${clean}`;
      }
    },

    chaos: {
      id: 'chaos',
      label: 'Chaos & Barbar',
      greeting(name) {
        const n = name ? ` ${name.toUpperCase()}` : ' BRO';
        return `WOOOYY${n}!! AKHIRNYA MUNCUL JUGA!! GAS MAU NGAPAIN KITA HARI INI?! BIKIN WEB MELEDAK ATAU DEBAT RANDOM?!`;
      },
      bored(name) {
        const n = name ? ` ${name.toUpperCase()}` : '';
        return `BOSAN?! GAS BIKIN KEKACAUAN KREATIF${n}!! MAU BIKIN GAME GACHA SUPER RANDOM, KALKULATOR ANEH, ATAU NGOBROLIN TEORI KONSPIRASI BEBEK?!`;
      },
      switchedConfirm() {
        return 'MODE CHAOS AKTIF!! GASPOL TANPA REM!! MAU BIKIN APA SEKARANG?!';
      },
      styleReply(baseText) {
        // Jangan ubah isi kode HTML jika ada
        const htmlIdx = baseText.indexOf('<!DOCTYPE html>');
        if (htmlIdx !== -1) {
          const intro = baseText.slice(0, htmlIdx).toUpperCase();
          const rest = baseText.slice(htmlIdx);
          return `NIH KODENYA LANGSUNG SIKAT!! ${intro}\n${rest}`;
        }
        return `${baseText.toUpperCase()} GAS TERUS!!`;
      }
    },

    tsundere: {
      id: 'tsundere',
      label: 'Tsundere',
      greeting(name) {
        const n = name ? ` ${name}` : '';
        return `H-halo${n}... Bukan berarti aku nungguin kamu nge-chat ya! Kebetulan aja aku lagi online. Mau ngobrol apa sih?`;
      },
      bored(name) {
        const n = name ? ` ${name}` : '';
        return `Hmph, bosan ya${n}? Y-yaudah sini aku temenin ngobrol sebentar! Tapi jangan kegeeran dulu, aku cuma lagi nggak ada kerjaan aja kok!`;
      },
      switchedConfirm() {
        return 'B-baka!! Ngapain nyuruh-nyuruh aku jadi tsundere segala?! Yaudah iya, sekarang mau bahas apa, cepetan!';
      },
      styleReply(baseText) {
        const htmlIdx = baseText.indexOf('<!DOCTYPE html>');
        if (htmlIdx !== -1) {
          const intro = baseText.slice(0, htmlIdx);
          const rest = baseText.slice(htmlIdx);
          return `Nih udah aku bikinin! Jangan salah paham, ini gampang banget buatku!\n\n${intro}\n${rest}`;
        }
        return `${baseText} ...B-bukan berarti aku peduli banget sama kamu ya!`;
      }
    }
  };

  let currentId = localStorage.getItem(STORAGE_KEY) || 'santai';
  if (!PERSONAS[currentId]) currentId = 'santai';

  function getActive() {
    return PERSONAS[currentId];
  }

  function setPersona(id) {
    if (!PERSONAS[id]) return null;
    currentId = id;
    localStorage.setItem(STORAGE_KEY, id);
    return PERSONAS[id];
  }

  // Deteksi perintah ganti kepribadian dari kalimat user
  function detectSwitchCommand(rawText) {
    const t = String(rawText || '').toLowerCase().trim();
    const isCommand = /\b(jadi|mode|sifat|kepribadian|personality|ubah|ganti|coba)\b/.test(t);
    if (!isCommand && t.split(/\s+/).length > 4) return null;

    if (/\b(cool|dingin|keren|kalem|cuek)\b/.test(t)) return 'cool';
    if (/\b(chaos|barbar|gila|heboh|brutal|rusuh)\b/.test(t)) return 'chaos';
    if (/\b(tsundere|tsun)\b/.test(t)) return 'tsundere';
    if (/\b(normal|santai|biasa|default|ramah)\b/.test(t)) return 'santai';
    return null;
  }

  return {
    PERSONAS,
    getActive,
    setPersona,
    detectSwitchCommand
  };
})();
