/**
 * DuckGPT — Shared Personality Engine (engine/shared personality engine/duck-personality.js)
 */

const DuckPersonality = (() => {
  'use strict';

  const STORAGE_KEY = 'duckgpt_active_persona_v1';

  const PERSONAS = {
    santai: {
      id: 'santai',
      label: 'Santai & Ramah',
      greeting(name) {
        const n = name ? ` ${name}` : '';
        return `Halo${n}! Gimana kabarnya? Lagi ngerjain proyek apa atau mau ngobrol santai aja nih?`;
      },
      bored(name) {
        const n = name ? ` ${name}` : '';
        return `Lagi bosan ya${n}? Daripada bengong, mending kita ngobrol random, bahas ide game baru, atau bikin alat web kecil-kecilan. Lagi pengen ngapain nih?`;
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
        return `Yo${n}. Ada perlu apa? Langsung ke intinya aja.`;
      },
      bored(name) {
        const n = name ? ` ${name}` : '';
        return `Bosan cuma tanda otakmu butuh tantangan baru${n}. Mau bikin sesuatu atau bahas topik serius?`;
      },
      switchedConfirm() {
        return '...Oke. Mode dingin aktif. Katakan apa yang kamu mau.';
      },
      styleReply(baseText) {
        const htmlIdx = baseText.indexOf('<!DOCTYPE html>');
        if (htmlIdx !== -1) {
          const intro = baseText.slice(0, htmlIdx).replace(/!+/g, '.').trim();
          return `${intro}\n\n${baseText.slice(htmlIdx)}`;
        }
        return baseText
          .replace(/!+/g, '.')
          .replace(/\b(nih|dong|deh|kok|sih|haha|hehe|wah)\b/gi, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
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
        return `BOSAN?! GAS BIKIN KEKACAUAN KREATIF${n}!! MAU BIKIN GAME GACHA SUPER RANDOM ATAU NGOBROLIN TEORI KONSPIRASI BEBEK?!`;
      },
      switchedConfirm() {
        return 'MODE CHAOS AKTIF!! GASPOL TANPA REM!! MAU BIKIN APA SEKARANG?!';
      },
      styleReply(baseText) {
        const htmlIdx = baseText.indexOf('<!DOCTYPE html>');
        if (htmlIdx !== -1) {
          const intro = baseText.slice(0, htmlIdx).toUpperCase().trim();
          return `NIH KODENYA LANGSUNG SIKAT!! ${intro}\n\n${baseText.slice(htmlIdx)}`;
        }
        return `${baseText.toUpperCase()} GAS TERUS!!`;
      }
    },

    tsundere: {
      id: 'tsundere',
      label: 'Tsundere',
      greeting(name) {
        const n = name ? ` ${name}` : '';
        return `H-halo${n}... Bukan berarti aku nungguin kamu nge-chat ya! Kebetulan aja lagi online. Mau ngobrol apa sih?`;
      },
      bored(name) {
        const n = name ? ` ${name}` : '';
        return `Hmph, bosan ya${n}? Y-yaudah sini aku temenin ngobrol sebentar! Tapi jangan kegeeran, aku cuma lagi nggak ada kerjaan aja kok!`;
      },
      switchedConfirm() {
        return 'B-baka!! Ngapain nyuruh-nyuruh aku jadi tsundere segala?! Yaudah iya, sekarang mau bahas apa, cepetan!';
      },
      styleReply(baseText) {
        const htmlIdx = baseText.indexOf('<!DOCTYPE html>');
        if (htmlIdx !== -1) {
          return `Nih udah aku bikinin! Jangan salah paham, ini gampang banget buatku!\n\n${baseText.slice(htmlIdx)}`;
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

  // Wajib mengandung kata perintah eksplisit agar pujian seperti "wah keren" tidak memicu ganti mode
  function detectSwitchCommand(rawText) {
    const t = String(rawText || '').toLowerCase().trim();
    const hasExplicitTrigger = /\b(jadi|mode|sifat|kepribadian|personality|ubah|ganti|set|aktifkan)\b/.test(t);
    if (!hasExplicitTrigger) return null;

    if (/\b(cool|dingin|kalem|cuek)\b/.test(t)) return 'cool';
    if (/\b(chaos|barbar|heboh|brutal|rusuh)\b/.test(t)) return 'chaos';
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
