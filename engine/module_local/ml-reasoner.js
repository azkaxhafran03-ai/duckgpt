/**
 * ModuleLocal 1.0 — Natural Conversational Reasoner (engine/modulelocal/ml-reasoner.js)
 */

const MLReasoner = (() => {
  'use strict';

  function pickNonRepeating(list, history = []) {
    const recent = new Set(
      history
        .filter((m) => m.role === 'assistant')
        .slice(-6)
        .map((m) => String(m.content || '').trim())
    );
    const fresh = list.filter((x) => !recent.has(x.trim()));
    const pool = fresh.length > 0 ? fresh : list;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function safeEvaluateMath(rawExpr) {
    let expr = String(rawExpr || '').trim();
    expr = expr.replace(/Math\.sqrt\((\d+(?:\.\d+)?)\)/g, (_, n) => String(Math.sqrt(parseFloat(n))));
    const sanitized = expr.replace(/[^0-9+\-*/().% ]/g, '');
    const value = Function(`"use strict"; return (${sanitized});`)();
    if (!Number.isFinite(value)) throw new Error('Hasil tidak terdefinisi.');
    return Number.isInteger(value) ? value.toLocaleString('id-ID') : Number(value.toFixed(6)).toString();
  }

  function buildNaturalChatReply(packet, userName, history = [], webResult = null) {
    const raw = packet.raw;
    const norm = packet.normalized;
    const call = userName ? ` ${userName}` : '';
    const cleanTopic = raw.replace(/[?!.]+$/g, '').trim();

    if (webResult && webResult.found) {
      return (
        `Tadi saya cari soal **${webResult.title}** (${webResult.source}):\n\n` +
        `${webResult.summary}\n\n` +
        `Gimana menurutmu${call}, nyambung sama yang lagi kamu cari?`
      );
    }

    if (/\b(makasih|terima kasih|mantap|keren|bagus|hebat|pintar|asik|seru)\b/.test(norm)) {
      return pickNonRepeating(
        [
          `Sama-sama${call}! Senang kalau cocok. Mau lanjut ngobrolin hal lain atau eksperimen fitur baru lagi?`,
          `Siap${call}, gas terus! Ada ide seru apa lagi yang kepikiran?`
        ],
        history
      );
    }

    if (/\b(catur|chess|game|ngoding|coding|proyek|project|web|aplikasi)\b/.test(norm)) {
      return pickNonRepeating(
        [
          `Wah seru tuh${call}! Lagi ngulik bagian mananya nih—mekanik gameplay-nya, tampilannya, atau logika di belakangnya?`,
          `Kalau soal "${cleanTopic}", paling asik memang langsung diuji coba step by step${call}. Kamu lagi stuck di bagian tertentu atau lagi nyari ide konsep baru?`
        ],
        history
      );
    }

    if (/\b(mending|pilih mana|atau)\b/.test(norm)) {
      return (
        `Kalau dari sudut pandangku${call}, soal "${cleanTopic}" tinggal sesuaikan sama tujuanmu sekarang: ` +
        `ambil yang paling ringan dan cepat jalan dulu, baru nanti di-upgrade pelan-pelan. Kamu sendiri lebih condong ke yang mana?`
      );
    }

    if (/\b(kenapa|mengapa|gimana|bagaimana)\b/.test(norm)) {
      return (
        `Pertanyaan menarik${call}. Kalau bahas "${cleanTopic}", biasanya kuncinya ada di alur dasarnya dulu biar nggak ribet di tengah jalan. ` +
        `Kamu lagi ngalamin langsung atau sekadar kepikiran aja?`
      );
    }

    return pickNonRepeating(
      [
        `Iya juga ya${call}, soal "${cleanTopic}" emang menarik buat dibahas. Menurutmu sendiri gimana kelanjutannya?`,
        `Paham maksudmu${call}. Terus dari "${cleanTopic}" itu, kamu kepikiran mau ngapain habis ini?`,
        `Menarik sih${call}. Mau kita bahas santai dulu atau sekalian dibikinin simulasi kecilnya di sini?`
      ],
      history
    );
  }

  function reason(packet, options = {}) {
    const allFacts = options.allScopedFacts || [];
    const userFact = allFacts.find((f) => f.key === 'nama user' || f.key === 'nama saya');
    const userName = userFact ? userFact.value : '';
    const call = userName ? ` ${userName}` : '';
    const history = options.history || [];

    const persona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.getActive() : null;

    // 0. Jika user baru saja mengganti sifat AI
    if (packet.domain === 'switch_persona' && persona) {
      const switched = DuckPersonality.setPersona(packet.signals.switchPersona);
      return {
        answer: switched ? switched.switchedConfirm() : 'Kepribadian diperbarui.',
        nextPendingAction: null
      };
    }

    // 1. Jika baru saja belajar hewan baru
    if (options.learnedAnimalResult) {
      const la = options.learnedAnimalResult;
      const base = `Sip${call}, sekarang saya sudah hafal ciri-ciri ${la.nama} (${la.ciri}). Mau bahas hewan lain atau lanjut ngobrol?`;
      return { answer: persona ? persona.styleReply(base) : base, nextPendingAction: null };
    }

    // 2. Jika baru saja memperbarui aplikasi
    if (options.customizedAppResult) {
      const app = options.customizedAppResult;
      const base = `Oke${call}, ${app.title} sudah saya sesuaikan:\n\n${app.code}`;
      return {
        answer: persona ? persona.styleReply(base) : base,
        nextPendingAction: options.previousPendingAction || null
      };
    }

    let rawAnswer = '';
    let nextPendingAction = null;
    let skipPersonaWrapper = false;

    switch (packet.domain) {
      case 'greeting': {
        rawAnswer = persona ? persona.greeting(userName) : `Halo${call}! Gimana kabarnya?`;
        skipPersonaWrapper = true;
        break;
      }

      case 'bored_chat': {
        rawAnswer = persona
          ? persona.bored(userName)
          : `Lagi bosan ya${call}? Mending kita ngobrol random atau bikin proyek kecil bareng!`;
        skipPersonaWrapper = true;
        break;
      }

      case 'identity': {
        const pLabel = persona ? persona.label : 'Santai';
        rawAnswer = `Saya ModuleLocal 1.0${call} (mode sifat aktif: **${pLabel}**). Kamu bisa ajak saya ngobrol santai, ubah sifatku kapan aja (misal: "coba jadi cool", "coba jadi chaos", "coba jadi tsundere"), minta bikinin web instan, atau cari info dari internet.`;
        break;
      }

      case 'user_intro': {
        const name = packet.signals.introName;
        rawAnswer = `Halo ${name}! Salam kenal ya, nama kamu sudah saya simpan di folder memory bersama. Lagi sibuk apa sekarang?`;
        break;
      }

      case 'ask_user_name': {
        rawAnswer = userName
          ? `Nama kamu ${userName}, masih tersimpan rapi di memori kok.`
          : 'Kamu belum kenalan nih. Ketik aja namamu, misalnya: halo aku Azka.';
        break;
      }

      case 'math': {
        try {
          const res = safeEvaluateMath(packet.signals.mathExpression);
          rawAnswer = `Hasil dari ${packet.signals.mathExpression} itu **${res}**${call}.`;
        } catch (err) {
          rawAnswer = `Hitungan itu agak error nih${call}: ${err.message}`;
        }
        break;
      }

      case 'build_app': {
        const synthesized = LibCoding.synthesizeApp(packet.signals.buildGoal, packet.raw);
        rawAnswer =
          `Siap${call}, ini **${synthesized.title}** yang sudah saya rakitkan:\n\n${synthesized.code}\n\n` +
          `Kalau mau ubah angkanya atau itemnya tinggal sebutkan aja, atau kalau mau lanjut ngobrol juga bebas.`;
        nextPendingAction = {
          type: 'customize_app',
          title: synthesized.title,
          nodeIds: synthesized.nodeIds
        };
        break;
      }

      case 'animal': {
        const animal = packet.animalMatches[0];
        if (animal && animal.ciri) {
          rawAnswer = `Kalau **${animal.nama}** (${animal.jenis || 'Hewan'}), ciri khasnya: ${animal.ciri}`;
        } else if (animal) {
          rawAnswer = `Saya tahu **${animal.nama}**, tapi catatan ciri-cirinya masih kosong${call}. Menurutmu ciri khasnya kayak gimana? Nanti saya simpan.`;
          nextPendingAction = {
            type: 'learn_animal',
            animalKey: animal.key,
            animalName: animal.nama
          };
        }
        break;
      }

      case 'coding_ref': {
        const ref = packet.codingRef;
        rawAnswer = `Di **${ref.lang}**, \`${ref.name}\` dipakai untuk ${ref.fungsi.toLowerCase()}\nContoh:\n${ref.contoh}`;
        break;
      }

      case 'kamus': {
        const word = packet.normalized.split(' ').pop();
        const entry = typeof LibKamus !== 'undefined' ? LibKamus.findExactWord(word) : null;
        rawAnswer = entry
          ? `Kata **"${entry.kata}"** artinya ${entry.arti.toLowerCase()}`
          : `Kata "${word}" belum ada di kamus lokal.`;
        break;
      }

      case 'memory_store': {
        rawAnswer = options.savedFact
          ? `Oke${call}, sudah saya catat di memori: "${options.savedFact.rawFact}".`
          : 'Tulis hal yang mau saya ingat dengan jelas ya, misalnya: Ingat game favorit saya catur.';
        break;
      }

      case 'memory_recall': {
        rawAnswer = allFacts.length === 0
          ? 'Memori bersama masih kosong.'
          : `Ini yang tersimpan di memori bersama:\n${allFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n')}`;
        break;
      }

      case 'firebase_workspace': {
        const ws = options.workspaceInfo;
        rawAnswer = ws && ws.firebase && ws.firebase.apiKey
          ? `Workspace **${ws.name}** sudah terhubung ke Firebase (${ws.firebase.databaseURL}).`
          : 'Firebase di workspace ini belum disambungkan. Buka tab **Firebase** di atas untuk memasukkan API Key.';
        break;
      }

      default: {
        rawAnswer = buildNaturalChatReply(packet, userName, history, options.webSearchResult || null);
        break;
      }
    }

    const finalAnswer = !skipPersonaWrapper && persona ? persona.styleReply(rawAnswer) : rawAnswer;

    return {
      answer: finalAnswer,
      nextPendingAction
    };
  }

  return {
    reason
  };
})();
