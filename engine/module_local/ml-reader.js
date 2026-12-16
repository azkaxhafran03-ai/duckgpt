/**
 * ModuleLocal 1.0 — Natural Conversational Reasoner (engine/module_local/ml-reasoner.js)
 */

const MLReasoner = (() => {
  'use strict';

  function formatName(rawName) {
    if (!rawName) return '';
    return rawName
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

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

  function buildEmpathyReply(norm, userName) {
    const call = userName ? ` ${userName}` : '';
    if (/\b(sakit|demam|pusing|batuk|pilek|flu|mual)\b/.test(norm)) {
      return `Waduh, cepet sembuh ya${call}! Jangan dipaksain begadang atau mikir berat dulu, banyakin minum air putih sama istirahat. Lagi ngerasa sakit apa emangnya?`;
    }
    if (/\b(capek|lelah|stres)\b/.test(norm)) {
      return `Istirahat dulu sebentar${call}, jangan diforsir terus. Tarik napas dulu, kalau mau cerita atau ngobrol santai biar rileks aku siap dengerin.`;
    }
    return `Lagi kurang enak mood-nya ya${call}? Santai aja, cerita aja kalau lagi pengen ngeluarin unek-unek.`;
  }

  function buildLocalKnowledgeFallback(norm, userName) {
    const call = userName ? ` ${userName}` : '';
    if (/\bmakanan\b/.test(norm)) {
      return (
        `Kalau versi paling populer dan sering masuk daftar makanan terenak dunia${call}, urutan atasnya biasanya diisi:\n` +
        `1. Rendang (Indonesia)\n` +
        `2. Nasi Goreng (Indonesia)\n` +
        `3. Sushi (Jepang)\n` +
        `4. Ramen (Jepang)\n` +
        `5. Pizza Neapolitan (Italia)\n` +
        `6. Tacos (Meksiko)\n` +
        `7. Tom Yum Goong (Thailand)\n` +
        `8. Peking Duck (Tiongkok)\n` +
        `9. Sate (Indonesia)\n` +
        `10. Croissant (Prancis)\n\n` +
        `Dari daftar itu, mana yang paling favorit buatmu?`
      );
    }
    return null;
  }

  function buildNaturalChatReply(packet, userName, history = [], webResult = null) {
    const norm = packet.normalized;
    const call = userName ? ` ${userName}` : '';

    if (webResult && webResult.found) {
      return (
        `Ini info yang saya temukan soal **${webResult.title}** (${webResult.source}):\n\n` +
        `${webResult.summary}\n\n` +
        `Ada bagian lain yang mau dikulik lagi${call}?`
      );
    }

    if (packet.domain === 'web_search') {
      const localKnowledge = buildLocalKnowledgeFallback(norm, userName);
      if (localKnowledge) return localKnowledge;
      return `Saya sudah coba cari info soal itu di internet${call}, tapi hasil ringkasannya belum ketemu. Coba sebutkan kata kunci yang lebih spesifik ya.`;
    }

    if (/\b(makasih|terima kasih|mantap|keren|bagus|hebat|pintar|asik|seru|nice)\b/.test(norm)) {
      return pickNonRepeating(
        [
          `Sama-sama${call}! Senang kalau cocok. Mau lanjut ngobrolin hal lain atau eksperimen fitur baru lagi?`,
          `Siap${call}, mantap! Ada ide seru apa lagi yang kepikiran sekarang?`
        ],
        history
      );
    }

    if (/\b(catur|chess|game|ngoding|coding|proyek|project|web|aplikasi)\b/.test(norm)) {
      return pickNonRepeating(
        [
          `Seru tuh${call}! Lagi ngulik bagian mananya nih—gameplay-nya, tampilannya, atau logika kodenya?`,
          `Kalau lagi ngerjain proyek kayak gitu${call}, bagian mana yang paling menantang menurutmu?`
        ],
        history
      );
    }

    if (/\b(mending|pilih mana|atau)\b/.test(norm)) {
      return `Kalau menurutku${call}, ambil dulu opsi yang paling ringan dan cepat jalan, baru dikembangkan pelan-pelan. Kamu sendiri lebih condong ke yang mana?`;
    }

    return pickNonRepeating(
      [
        `Iya juga ya${call}, masuk akal sih. Terus menurutmu sendiri enaknya gimana?`,
        `Paham maksudmu${call}. Terus habis ini kamu kepikiran mau ngapain?`,
        `Menarik juga sudut pandangnya${call}. Ceritain lebih detail dong, biar makin nyambung obrolannya.`
      ],
      history
    );
  }

  function reason(packet, options = {}) {
    const allFacts = options.allScopedFacts || [];
    const userFact = allFacts.find((f) => f.key === 'nama user' || f.key === 'nama saya');
    const userName = userFact ? formatName(userFact.value) : '';
    const call = userName ? ` ${userName}` : '';
    const history = options.history || [];

    const persona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.getActive() : null;

    if (packet.domain === 'switch_persona' && persona) {
      const switched = DuckPersonality.setPersona(packet.signals.switchPersona);
      return {
        answer: switched ? switched.switchedConfirm() : 'Kepribadian diperbarui.',
        nextPendingAction: null
      };
    }

    if (options.learnedAnimalResult) {
      const la = options.learnedAnimalResult;
      const base = `Sip${call}, sekarang saya sudah hafal ciri-ciri ${la.nama} (${la.ciri}). Mau bahas hewan lain atau lanjut ngobrol?`;
      return { answer: persona ? persona.styleReply(base) : base, nextPendingAction: null };
    }

    if (options.customizedAppResult) {
      const app = options.customizedAppResult;
      const base = `Oke${call}, tampilan dan pengaturan **${app.title}** sudah saya perbarui:\n\n${app.code}`;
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

      case 'empathy_chat': {
        rawAnswer = buildEmpathyReply(packet.normalized, userName);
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
        rawAnswer = `Saya ModuleLocal 1.0${call} (mode sifat aktif: **${pLabel}**). Kamu bisa ajak saya ngobrol santai, ubah sifatku kapan aja (misal: "jadi mode cool", "jadi mode chaos", "jadi mode tsundere"), minta bikinin web instan, atau cari info dari internet.`;
        break;
      }

      case 'user_intro': {
        const name = formatName(packet.signals.introName);
        rawAnswer = `Halo ${name}! Salam kenal ya, nama kamu sudah saya simpan di memori bersama. Lagi sibuk apa sekarang?`;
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
          `Kalau mau ubah warna background, judul, atau angkanya tinggal sebutkan aja, atau kalau mau lanjut ngobrol juga bebas.`;
        nextPendingAction = {
          type: 'customize_app',
          title: synthesized.title,
          goal: packet.signals.buildGoal,
          lastCode: synthesized.code,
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
