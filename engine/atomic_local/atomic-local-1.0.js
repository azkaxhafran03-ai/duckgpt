/**
 * AtomicLocal 1.0 — File 7/7: Master Multi-Pass Cognitive Orchestrator
 * Mengorkestrasi Tokenizer -> Planner -> Logic / Knowledge / Architect -> Critic -> Shared Personality.
 */

const AtomicLocalEngine = (() => {
  'use strict';

  const MODEL_ID = 'AtomicLocal 1.0';
  const DELAY_MAP = { Low: 70, Medium: 170, Hard: 300, Extra: 440 };

  let pendingApp = null;
  let initialized = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function formatName(rawName) {
    if (!rawName) return '';
    return rawName
      .trim()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }

  async function ensureMemoryReady() {
    if (initialized) return;
    if (typeof MLMemory !== 'undefined') {
      await MLMemory.openMemDB();
      await MLMemory.syncAllLearnedAnimalsToLibrary();
    }
    initialized = true;
  }

  function composeContextualDialogue(tokenPacket, plan, userName, allFacts, history) {
    const call = userName ? ` ${userName}` : '';
    const norm = tokenPacket.normalized;
    const topic = plan.activeTopic;
    const level = plan.thinkingLevel;

    // Empati kondisi fisik / emosi
    if (/\b(sakit|demam|pusing|batuk|pilek|flu|mual|meriang)\b/.test(norm)) {
      return `Waduh, cepet sembuh ya${call}! Kurangi dulu lihat layar lama-lama, banyakin minum air hangat sama istirahat. Lagi ngerasa sakit apa emangnya?`;
    }
    if (/\b(sedih|galau|capek|lelah|stres|badmood)\b/.test(norm)) {
      return `Istirahat dulu sebentar${call}, jangan dipaksain. Kalau mau cerita atau sekadar ngobrol ringan biar pikiran lebih rileks, aku siap nemenin.`;
    }
    if (/\b(bosan|gabut|jenuh|sepi)\b/.test(norm)) {
      return `Lagi gabut ya${call}? Kita bisa langsung bikin mini-game (misal: *"buatkan game ular"*), main tebak angka, atau diskusi ide proyek baru. Mau yang mana?`;
    }

    // Kaitkan dengan memori tersimpan jika ada kata kunci yang cocok
    const relatedFact = allFacts.find(
      (f) => f.key !== 'nama user' && tokenPacket.entities.keywords.some((kw) => f.rawFact.toLowerCase().includes(kw))
    );
    const memHint = relatedFact ? ` (nyambung sama catatanmu soal "${relatedFact.rawFact}")` : '';

    if (level === 'Low') {
      return topic
        ? `Paham soal **${topic}**${call}. Mau langsung dieksekusi atau ada detail spesifiknya?`
        : `Siap${call}, lanjut! Mau bahas ke arah mana?`;
    }

    if (level === 'Hard' || level === 'Extra') {
      const subject = topic ? `topik **${topic}**` : 'hal ini';
      return (
        `Kalau kita bedah ${subject}${memHint}${call}, pendekatan terbaiknya bisa dibagi jadi dua tahap:\n` +
        `1. **Fondasi Inti**: pastikan alur utama dan variabel pentingnya jelas dulu supaya nggak bingung di tengah jalan.\n` +
        `2. **Eksplorasi & Uji Coba**: setelah dasarnya kuat, langsung kita tes dengan skenario nyata atau prototipe interaktif.\n\n` +
        `Menurutmu${call}, sekarang lebih pas kita matangkan konsepnya dulu atau langsung bangun versinya di sini?`
      );
    }

    if (topic) {
      return `Nyambung ke soal **${topic}**${memHint}${call}, bagian mana yang paling pengen kamu fokusin dulu sekarang?`;
    }

    const recent = new Set(history.filter((m) => m.role === 'assistant').slice(-4).map((m) => m.content));
    const replies = [
      `Paham${call}. Terus menurutmu sendiri langkah paling menarik berikutnya apa?`,
      `Iya juga ya${call}, masuk akal. Ceritain detailnya dong biar bisa kita kulik bareng.`
    ];
    return replies.find((r) => !recent.has(r)) || replies[0];
  }

  async function executeStep(step, ctx) {
    const { tokenPacket, plan, userName, allFacts, scope, history } = ctx;
    const call = userName ? ` ${userName}` : '';

    switch (step.type) {
      case 'switch_persona': {
        if (typeof DuckPersonality !== 'undefined') {
          const p = DuckPersonality.setPersona(step.payload.personaId);
          return { text: p ? p.switchedConfirm() : 'Kepribadian diperbarui.', skipPersona: true };
        }
        return { text: 'Modul kepribadian tidak ditemukan.' };
      }

      case 'user_identity_set': {
        const cleanName = formatName(step.payload.name);
        if (typeof MLMemory !== 'undefined') {
          await MLMemory.learnFact(`nama user adalah ${cleanName}`, 'global');
        }
        return { text: `Sip, mulai sekarang saya panggil kamu **${cleanName}**! Sudah tersimpan di shared memory.` };
      }

      case 'user_identity_get': {
        return {
          text: userName
            ? `Nama kamu **${userName}**, tersimpan rapi di shared memory.`
            : 'Kamu belum kenalan nih. Sebutkan aja namamu, misalnya: halo aku Azka.'
        };
      }

      case 'memory_write': {
        if (typeof MLMemory !== 'undefined') {
          const saved = await MLMemory.learnFact(step.payload.fact, scope);
          return {
            text: saved
              ? `Oke${call}, sudah saya simpan di shared memory: "${saved.rawFact}".`
              : 'Tulis fakta yang mau disimpan dengan jelas ya.'
          };
        }
        return { text: 'Memori lokal belum siap.' };
      }

      case 'memory_read': {
        return {
          text: allFacts.length === 0
            ? 'Shared memory masih kosong.'
            : `Catatan di shared memory:\n${allFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n')}`
        };
      }

      case 'build_app': {
        const built = AtomicArchitect.buildApp(step.payload);
        pendingApp = built;
        return {
          text:
            `Siap${call}, ini **${built.title}** yang sudah saya rakitkan:\n\n${built.code}\n\n` +
            `Klik tombol **▶ Jalankan Kode** di bawah untuk langsung mencobanya di DuckRunner, atau sebutkan kalau mau ubah warna/judul/rentangnya.`
        };
      }

      case 'logic_math': {
        try {
          const res = AtomicLogic.evaluateMath(step.payload.expression);
          return { text: res.summary };
        } catch (err) {
          return { text: `Perhitungan gagal: ${err.message}` };
        }
      }

      case 'logic_algebra': {
        try {
          const res = AtomicLogic.solveLinearAlgebra(step.payload.equation);
          return { text: res.summary };
        } catch (err) {
          return { text: `Persamaan aljabar belum bisa diselesaikan: ${err.message}` };
        }
      }

      case 'logic_unit_convert': {
        const res = AtomicLogic.convertUnit(step.payload.unitItem, step.payload.raw);
        return { text: res.summary };
      }

      case 'logic_stats': {
        try {
          const res = AtomicLogic.analyzeStats(step.payload.numbers);
          return { text: res.summary };
        } catch (err) {
          return { text: err.message };
        }
      }

      case 'logic_compare': {
        const res = AtomicLogic.compareValues(step.payload.numbers, step.payload.raw);
        return { text: res.summary };
      }

      case 'knowledge_query': {
        const research = await AtomicKnowledge.investigate(step.payload.query, step.payload.keywords, {
          deepMode: plan.enableDeepResearch,
          allowWeb: plan.thinkingLevel !== 'Low'
        });

        if (research.webHit) {
          return {
            text: `Berdasarkan **${research.webHit.title}** (${research.webHit.source}):\n\n${research.webHit.summary}`
          };
        }
        if (research.localHit) {
          const details = plan.thinkingLevel === 'Low'
            ? ''
            : `\n${research.localHit.details.map((d) => `• ${d}`).join('\n')}`;
          return {
            text: `**${research.localHit.title}**\n${research.localHit.summary}${details}`
          };
        }
        if (research.animalHit) {
          return {
            text: `**${research.animalHit.nama}** (${research.animalHit.jenis || 'Hewan'}): ${research.animalHit.ciri}`
          };
        }
        return {
          text: composeContextualDialogue(tokenPacket, plan, userName, allFacts, history)
        };
      }

      case 'greeting': {
        const persona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.getActive() : null;
        return {
          text: persona ? persona.greeting(userName) : `Halo${call}! Ada yang bisa AtomicLocal bantu?`,
          skipPersona: true
        };
      }

      default: {
        return {
          text: composeContextualDialogue(tokenPacket, plan, userName, allFacts, history)
        };
      }
    }
  }

  async function generate(promptText, context = {}) {
    await ensureMemoryReady();

    const scope = context.workspaceInfo ? `ws_${context.workspaceInfo.id}` : 'global';
    const thinkingLevel = context.thinkingLevel || 'Medium';
    const history = Array.isArray(context.history) ? context.history : [];

    // Pass 1: Tokenisasi & Ekstraksi Entitas Majemuk
    const tokenPacket = AtomicTokenizer.analyze(promptText, { history, thinkingLevel });

    // Pass 2: Perencanaan Langkah (DAG Task Planner)
    const plan = AtomicPlanner.createPlan(tokenPacket);

    const globalFacts = typeof MLMemory !== 'undefined' ? await MLMemory.listFacts('global') : [];
    const scopedFacts = scope === 'global' || typeof MLMemory === 'undefined'
      ? globalFacts
      : [...globalFacts, ...(await MLMemory.listFacts(scope))];

    const userFact = scopedFacts.find((f) => f.key === 'nama user' || f.key === 'nama saya');
    const userName = userFact ? formatName(userFact.value) : '';

    await sleep(DELAY_MAP[thinkingLevel] || 170);

    // Cek apakah user sedang memodifikasi aplikasi terakhir di DuckRunner
    const isModHint = /\b(background|latar|warna|biru|merah|hijau|kuning|ungu|pink|hitam|putih|oranye|abu|judul|title|rentang|sampai)\b/i.test(promptText);
    if (pendingApp && isModHint && plan.steps.every((s) => s.type === 'contextual_dialogue')) {
      const updated = AtomicArchitect.modifyExistingApp(pendingApp, promptText);
      pendingApp = updated;
      const persona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.getActive() : null;
      const baseAns = `Oke${userName ? ` ${userName}` : ''}, **${updated.title}** sudah saya perbarui:\n\n${updated.code}\n\nKlik **▶ Jalankan Kode** untuk melihat hasilnya.`;
      const styled = persona ? persona.styleReply(baseAns) : baseAns;
      return {
        model: MODEL_ID,
        thinkingLevel,
        intent: 'modify_app',
        answer: AtomicCritic.verifyAndRefine(styled, { thinkingLevel }),
        timestamp: Date.now()
      };
    }

    // Jika user ganti topik eksplisit, lepaskan konteks edit aplikasi lama
    if (plan.steps.some((s) => s.type !== 'contextual_dialogue')) {
      pendingApp = null;
    }

    // Pass 3: Eksekusi Berurutan Setiap Langkah Rencana
    const outputs = [];
    let skipPersona = false;

    for (const step of plan.steps) {
      const res = await executeStep(step, {
        tokenPacket,
        plan,
        userName,
        allFacts: scopedFacts,
        scope,
        history
      });
      if (res.skipPersona) skipPersona = true;
      if (res.text) outputs.push(res.text);
    }

    let combinedDraft = outputs.join('\n\n');

    // Pass 4: Bungkus dengan Shared Personality Engine
    const persona = typeof DuckPersonality !== 'undefined' ? DuckPersonality.getActive() : null;
    if (!skipPersona && persona) {
      combinedDraft = persona.styleReply(combinedDraft);
    }

    // Pass 5: Self-Critic & Verification Pass
    const traceLines = [
      `[AtomicLocal Cognitive Trace — ${thinkingLevel}]`,
      `• Rencana Eksekusi: ${plan.steps.map((s) => `${s.stepNumber}. ${s.type}`).join(' → ')}`,
      `• Topik Konteks: ${plan.activeTopic || 'bebas'}${plan.inheritedTopic ? ' (diwarisi dari riwayat)' : ''}`,
      `• Memori Aktif: ${scopedFacts.length} fakta tersimpan`
    ];

    const finalAnswer = AtomicCritic.verifyAndRefine(combinedDraft, {
      thinkingLevel,
      showReasoningTrace: plan.showReasoningTrace,
      traceLines
    });

    return {
      model: MODEL_ID,
      thinkingLevel,
      intent: plan.steps.map((s) => s.type).join('+'),
      answer: finalAnswer,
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
      await sleep(6);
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
