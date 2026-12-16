/**
 * ModuleLocal 1.0 — File 2/3: Dynamic Slot Composer & Multi-Depth Reasoner
 * Menghasilkan respons natural berdasarkan Semantic Frame, Mood, Memori, & Thinking Level.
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

  function pickFresh(options, history = []) {
    const recentAssistant = new Set(
      history
        .filter((m) => m.role === 'assistant')
        .slice(-8)
        .map((m) => String(m.content || '').trim())
    );
    const unused = options.filter((o) => !recentAssistant.has(o.trim()));
    const pool = unused.length > 0 ? unused : options;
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

  // Membangun jejak berpikir nyata khusus untuk level Hard & Extra
  function buildThinkingTrace(packet, userName, matchedMemory, webResult) {
    const lines = [
      `[Jejak Berpikir — ${packet.thinkingLevel}]`,
      `• Kondisi User: ${packet.sentiment.label} (${packet.sentiment.mood})`,
      `• Topik Terdeteksi: ${packet.activeTopic || 'obrolan bebas'}`,
      `• Niat Utama: ${packet.primaryIntent}`
    ];
    if (userName) lines.push(`• Identitas Aktif: ${userName}`);
    if (matchedMemory) lines.push(`• Memori Terkait: "${matchedMemory.rawFact}"`);
    if (webResult && webResult.found) lines.push(`• Sumber Web: ${webResult.title} (${webResult.source})`);
    return lines.join('\n');
  }

  // Merangkai obrolan dinamis dari slot (Pembuka + Isi Kontekstual + Pancingan Diskusi)
  function composeDialogue(packet, ctx) {
    const { userName, history, level, matchedMemory, webResult } = ctx;
    const call = userName ? ` ${userName}` : '';
    const mood = packet.sentiment.mood;
    const topic = packet.activeTopic;
    const norm = packet.normalized;

    // 1. Jika ada hasil pencarian web yang valid
    if (webResult && webResult.found) {
      if (level === 'Low') {
        return `**${webResult.title}**: ${webResult.summary}`;
      }
      const hook = level === 'Hard' || level === 'Extra'
        ? `\n\nDari ringkasan di atas, bagian mana yang paling relevan sama kebutuhanmu${call}—konsep dasarnya atau contoh penerapannya?`
        : `\n\nGimana menurutmu${call}, info ini sudah menjawab yang kamu cari?`;
      return `Dari **${webResult.title}** (${webResult.source}):\n\n${webResult.summary}${hook}`;
    }

    // 2. Respons berdasarkan kondisi/mood user (tanpa mengulang kalimat user mentah-mentah)
    if (mood === 'sick') {
      if (level === 'Low') return `Cepat sembuh ya${call}, jangan lupa istirahat dan minum air putih.`;
      return pickFresh([
        `Waduh, cepet sembuh ya${call}! Jangan dipaksain mikir berat atau begadang dulu. Banyakin minum air hangat sama istirahat—udah minum obat atau periksa belum?`,
        `Aduh, lagi kurang fit ya${call}? Mending rebahan dulu dan kurangi lihat layar lama-lama. Lagi ngerasa demam, pusing, atau masuk angin?`
      ], history);
    }

    if (mood === 'down') {
      if (level === 'Low') return `Istirahat dulu sebentar${call}, tarik napas pelan-pelan.`;
      return pickFresh([
        `Lagi capek atau sumpek ya${call}? Nggak apa-apa, jeda sebentar aja dari hal yang bikin pusing. Kalau mau cerita atau sekadar ngalihin pikiran dengan ngobrol ringan, aku siap nemenin.`,
        `Wajar banget ngerasa kayak gitu kalau lagi banyak pikiran${call}. Mau kita bahas pelan-pelan biar lebih ringan, atau ganti suasana ke topik santai?`
      ], history);
    }

    if (mood === 'bored') {
      if (level === 'Low') return `Lagi bosan ya${call}? Mau bikin mini game atau ngobrol random?`;
      return pickFresh([
        `Lagi gabut ya${call}? Daripada bengong, kita punya dua opsi seru: adu ide konsep game/web aneh, atau langsung bikin alat iseng-iseng di sini. Kamu lagi pengen yang mana?`,
        `Kalau lagi bosan${call}, paling ampuh biasanya bikin eksperimen kecil yang langsung kelihatan hasilnya—misalnya generator ide acak, tebak-tebakan, atau bahas topik misteri. Mau mulai dari mana?`
      ], history);
    }

    if (mood === 'excited' && packet.tokens.length <= 4) {
      return pickFresh([
        `Mantap${call}! Senang dengernya. Habis ini mau kita lanjutin ke tahap berikutnya atau eksplor ide baru lagi?`,
        `Sip${call}, ikut senang kalau cocok! Ada bagian lain yang pengen kamu tambahin atau modif lagi?`
      ], history);
    }

    // 3. Pengetahuan lokal cepat untuk pertanyaan daftar populer (jika offline / web gagal)
    if (packet.primaryIntent === 'knowledge_or_discussion' && /\bmakanan\b/.test(norm)) {
      return (
        `Kalau versi daftar makanan paling populer di dunia${call}, urutan atasnya sering ditempati:\n` +
        `1. Rendang (Indonesia)\n2. Nasi Goreng (Indonesia)\n3. Sushi (Jepang)\n4. Ramen (Jepang)\n` +
        `5. Pizza Neapolitan (Italia)\n6. Tacos (Meksiko)\n7. Tom Yum Goong (Thailand)\n8. Sate (Indonesia)\n\n` +
        `Dari daftar itu, mana yang paling sering kamu makan atau pengen coba?`
      );
    }

    // 4. Komposisi Diskusi Cerdas berdasarkan kedalaman Thinking Level
    const memoryBridge = matchedMemory
      ? ` (ngomong-ngomong, ini nyambung sama catatanmu soal "${matchedMemory.rawFact}")`
      : '';

    if (level === 'Low') {
      return topic
        ? `Siap${call}, paham soal **${topic}**. Mau langsung eksekusi atau ada detail spesifiknya?`
        : `Oke${call}, lanjut! Mau bahas ke arah mana?`;
    }

    if (level === 'Hard' || level === 'Extra') {
      const subjectLabel = topic ? `topik **${topic}**` : 'hal ini';
      return pickFresh([
        `Kalau kita bedah ${subjectLabel}${memoryBridge}${call}, ada dua sudut pandang yang menarik:\n` +
        `1. **Dari sisi praktis**: paling efektif kalau mulai dari bagian yang dampaknya paling cepat terasa dan nggak ribet di awal.\n` +
        `2. **Dari sisi pengembangan**: setelah dasarnya jalan, baru kita tambahin variasi atau logika yang lebih kompleks.\n\n` +
        `Menurutmu sendiri${call}, sekarang lebih pas fokus ke sisi praktisnya dulu atau langsung eksplor ide liar?`,

        `Menarik kalau ngomongin ${subjectLabel}${memoryBridge}${call}. Biasanya yang bikin diskusi kayak gini seru adalah nentuin batasan dan tujuan akhirnya sejak awal.\n\n` +
        `Kalau disuruh milih satu langkah konkret sekarang${call}, kamu pengen kita arahkan ke diskusi konsep atau langsung bikin prototipe/simulasinya?`
      ], history);
    }

    // Default: Medium (Natural Peer)
    if (topic) {
      return pickFresh([
        `Nyambung ke soal **${topic}**${memoryBridge}${call}, menurutku kuncinya ada di gimana cara kita bikin alurnya tetap simpel tapi kena sasaran. Kamu sendiri kepikiran ide apa dari situ?`,
        `Kalau bahas **${topic}**${call}, biasanya tiap orang punya pendekatan beda-beda. Versi kamu sendiri lebih suka yang simpel langsung jadi atau yang detail sekalian?`
      ], history);
    }

    return pickFresh([
      `Paham${call}. Terus menurutmu sendiri langkah paling seru berikutnya apa?`,
      `Iya juga ya${call}, masuk akal. Ceritain lebih lanjut dong biar aku bisa kasih tanggapan yang lebih pas.`
    ], history);
  }

  function reason(packet, options = {}) {
    const allFacts = options.allScopedFacts || [];
    const userFact = allFacts.find((f) => f.key === 'nama user' || f.key === 'nama saya');
    const userName = userFact ? formatName(userFact.value) : '';
    const call = userName ? ` ${userName}` : '';
    const history = options.history || [];
    const level = packet.thinkingLevel || 'Medium';

    // Cari memori yang relevan dengan topik aktif
    const matchedMemory = allFacts.find(
      (f) => f.key !== 'nama user' && packet.topicKeywords.some((kw) => f.rawFact.toLowerCase().includes(kw))
    ) || null;

    const persona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.getActive() : null;

    // 0. Pergantian Kepribadian
    if (packet.primaryIntent === 'switch_persona' && persona) {
      const switched = DuckPersonality.setPersona(packet.signals.switchPersona);
      return {
        answer: switched ? switched.switchedConfirm() : 'Kepribadian diperbarui.',
        nextPendingAction: null
      };
    }

    // 1. Pembelajaran Hewan Selesai
    if (options.learnedAnimalResult) {
      const la = options.learnedAnimalResult;
      const base = `Sip${call}, sekarang saya sudah hafal ciri-ciri ${la.nama} (${la.ciri}). Mau bahas hewan lain atau lanjut ngobrol?`;
      return { answer: persona ? persona.styleReply(base) : base, nextPendingAction: null };
    }

    // 2. Revisi Aplikasi Selesai
    if (options.customizedAppResult) {
      const app = options.customizedAppResult;
      const base = `Oke${call}, **${app.title}** sudah saya sesuaikan:\n\n${app.code}`;
      return {
        answer: persona ? persona.styleReply(base) : base,
        nextPendingAction: options.previousPendingAction || null
      };
    }

    let rawAnswer = '';
    let nextPendingAction = null;
    let skipPersonaWrapper = false;

    switch (packet.primaryIntent) {
      case 'greeting': {
        rawAnswer = persona ? persona.greeting(userName) : `Halo${call}! Gimana kabarnya?`;
        skipPersonaWrapper = true;
        break;
      }

      case 'identity': {
        const pLabel = persona ? persona.label : 'Santai';
        rawAnswer = `Saya ModuleLocal 1.0${call} (mode sifat: **${pLabel}**, level berpikir: **${level}**). Kamu bisa ajak diskusi santai, ganti kepribadianku lewat chat, minta bikinin web instan, atau cari info dari internet.`;
        break;
      }

      case 'user_intro': {
        const name = formatName(packet.signals.introName);
        rawAnswer = `Sip, mulai sekarang saya panggil kamu **${name}**! Sudah tersimpan di shared memory. Lagi mau bahas atau bikin apa nih?`;
        break;
      }

      case 'ask_user_name': {
        rawAnswer = userName
          ? `Nama kamu **${userName}**, masih tersimpan rapi di shared memory.`
          : 'Kamu belum kenalan nih. Ketik aja namamu, misalnya: halo aku Azka.';
        break;
      }

      case 'math': {
        try {
          const res = safeEvaluateMath(packet.signals.mathExpression);
          rawAnswer = level === 'Low'
            ? `**${res}**`
            : `Hasil dari \`${packet.signals.mathExpression}\` adalah **${res}**${call}.`;
        } catch (err) {
          rawAnswer = `Format hitungannya kurang pas nih${call}: ${err.message}`;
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
        const animal = packet.signals.animalMatches[0];
        if (animal && animal.ciri) {
          rawAnswer = `Kalau **${animal.nama}** (${animal.jenis || 'Hewan'}), ciri khasnya: ${animal.ciri}`;
        } else if (animal) {
          rawAnswer = `Saya tahu **${animal.nama}**, tapi catatan ciri-cirinya masih kosong${call}. Menurutmu ciri khasnya seperti apa? Nanti saya simpan.`;
          nextPendingAction = {
            type: 'learn_animal',
            animalKey: animal.key,
            animalName: animal.nama
          };
        }
        break;
      }

      case 'coding_ref': {
        const ref = packet.signals.codingRef;
        rawAnswer = `Di **${ref.lang}**, \`${ref.name}\` dipakai untuk ${ref.fungsi.toLowerCase()}\nContoh:\n${ref.contoh}`;
        break;
      }

      case 'memory_store': {
        rawAnswer = options.savedFact
          ? `Oke${call}, sudah saya catat di shared memory: "${options.savedFact.rawFact}".`
          : 'Tulis hal yang mau saya ingat dengan jelas ya, misalnya: Ingat game favorit saya catur.';
        break;
      }

      case 'memory_recall': {
        rawAnswer = allFacts.length === 0
          ? 'Shared memory masih kosong.'
          : `Ini catatan yang tersimpan di shared memory:\n${allFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n')}`;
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
        rawAnswer = composeDialogue(packet, {
          userName,
          history,
          level,
          matchedMemory,
          webResult: options.webSearchResult || null
        });
        if (packet.sentiment.mood === 'sick' || packet.sentiment.mood === 'down') {
          skipPersonaWrapper = true;
        }
        break;
      }
    }

    let finalAnswer = !skipPersonaWrapper && persona ? persona.styleReply(rawAnswer) : rawAnswer;

    // Jika level berpikir Extra dan bukan kode HTML, tampilkan Jejak Berpikir di bagian atas
    if (level === 'Extra' && !finalAnswer.includes('<!DOCTYPE html>') && packet.primaryIntent !== 'switch_persona') {
      const trace = buildThinkingTrace(packet, userName, matchedMemory, options.webSearchResult || null);
      finalAnswer = `${trace}\n\n${finalAnswer}`;
    }

    return {
      answer: finalAnswer,
      nextPendingAction
    };
  }

  return {
    reason
  };
})();
