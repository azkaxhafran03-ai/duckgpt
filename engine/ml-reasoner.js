/**
 * ModuleLocal 1.0 — File 3: Natural Response & Compositional App Reasoner
 */

const MLReasoner = (() => {
  'use strict';

  function pickFreshReply(candidates, history = []) {
    if (!Array.isArray(candidates) || candidates.length === 0) return '';
    if (candidates.length === 1) return candidates[0];

    const recentAssistantTexts = new Set(
      history
        .filter((m) => m.role === 'assistant')
        .slice(-5)
        .map((m) => String(m.content || '').trim())
    );

    const unused = candidates.filter((c) => !recentAssistantTexts.has(c.trim()));
    const pool = unused.length > 0 ? unused : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function safeEvaluateMath(rawExpr) {
    const steps = [];
    let expr = String(rawExpr || '').trim();

    expr = expr.replace(/Math\.sqrt\((\d+(?:\.\d+)?)\)/g, (_, numStr) => {
      const val = Math.sqrt(parseFloat(numStr));
      steps.push(`akar dari ${numStr} = ${val}`);
      return String(val);
    });

    const tokens = tokenizeMath(expr);
    if (!tokens || tokens.length === 0) throw new Error('Ekspresi matematika tidak valid.');

    let pos = 0;
    const peek = () => tokens[pos] || null;
    const consume = () => tokens[pos++];

    function parseExpr() {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = consume();
        const right = parseTerm();
        const prev = left;
        left = op === '+' ? left + right : left - right;
        steps.push(`${formatNumber(prev)} ${op} ${formatNumber(right)} = ${formatNumber(left)}`);
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const op = consume();
        const right = parsePower();
        if ((op === '/' || op === '%') && right === 0) throw new Error('Tidak bisa membagi dengan nol.');
        const prev = left;
        if (op === '*') left = left * right;
        else if (op === '/') left = left / right;
        else left = left % right;
        steps.push(`${formatNumber(prev)} ${op} ${formatNumber(right)} = ${formatNumber(left)}`);
      }
      return left;
    }

    function parsePower() {
      const base = parseUnary();
      if (peek() === '**') {
        consume();
        const exp = parsePower();
        const res = Math.pow(base, exp);
        steps.push(`${formatNumber(base)} ^ ${formatNumber(exp)} = ${formatNumber(res)}`);
        return res;
      }
      return base;
    }

    function parseUnary() {
      if (peek() === '+') { consume(); return parseUnary(); }
      if (peek() === '-') { consume(); return -parseUnary(); }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (tok === '(') {
        consume();
        const val = parseExpr();
        if (consume() !== ')') throw new Error('Kurung tutup tidak ditemukan.');
        return val;
      }
      if (typeof tok === 'number' && !Number.isNaN(tok)) {
        consume();
        return tok;
      }
      throw new Error(`Karakter tidak dikenali: ${tok}`);
    }

    const result = parseExpr();
    if (pos !== tokens.length) throw new Error('Format perhitungan kurang tepat.');

    return { result, formattedResult: formatNumber(result), steps };
  }

  function tokenizeMath(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (expr.slice(i, i + 2) === '**') { tokens.push('**'); i += 2; continue; }
      if ('+-*/%()'.includes(ch)) { tokens.push(ch); i++; continue; }
      if (/[0-9.]/.test(ch)) {
        let numStr = '';
        while (i < expr.length && /[0-9.]/.test(expr[i])) numStr += expr[i++];
        const parsed = parseFloat(numStr);
        if (Number.isNaN(parsed)) return null;
        tokens.push(parsed);
        continue;
      }
      return null;
    }
    return tokens;
  }

  function formatNumber(n) {
    if (!Number.isFinite(n)) return String(n);
    if (Number.isInteger(n)) return n.toLocaleString('id-ID');
    return Number(n.toFixed(6)).toString();
  }

  function findStoredUserName(allFacts = []) {
    const found = allFacts.find((f) => f.key === 'nama user' || f.key === 'nama saya' || f.key === 'nama');
    return found ? found.value : null;
  }

  function reason(packet, options = {}) {
    const thinkingLevel = options.thinkingLevel || 'Medium';
    const memories = options.memories || [];
    const allScopedFacts = options.allScopedFacts || [];
    const workspaceInfo = options.workspaceInfo || null;
    const history = options.history || [];
    const rawLower = packet.raw.toLowerCase();

    const knownUserName = findStoredUserName(allScopedFacts) || findStoredUserName(memories);
    const callName = knownUserName ? ` ${knownUserName}` : '';
    let answer = '';
    let nextPendingAction = null;

    if (options.learnedAnimalResult) {
      const la = options.learnedAnimalResult;
      answer = `Terima kasih${callName}! Ciri-ciri ${la.nama} sudah saya pelajari dan simpan ke library:\n${la.ciri}\n\nSekarang kalau kamu tanya tentang ${la.nama} lagi, saya sudah tahu.`;
    }
    else if (options.customizedAppResult) {
      const app = options.customizedAppResult;
      answer = `Siap${callName}, ${app.title} sudah saya perbarui sesuai permintaanmu:\n\n${app.code}\n\nKalau masih ada yang mau diubah lagi, tinggal bilang saja.`;
    }
    else if (packet.intent === 'user_intro') {
      const name = packet.entities.userName;
      answer = pickFreshReply(
        [
          `Halo ${name}! Senang kenalan sama kamu. Nama kamu sudah saya simpan. Ada yang mau kita kerjain hari ini?`,
          `Hai ${name}, salam kenal! Sekarang saya sudah ingat nama kamu. Mau bahas atau bikin apa nih?`
        ],
        history
      );
    }
    else if (packet.intent === 'ask_user_name') {
      answer = knownUserName
        ? `Nama kamu ${knownUserName}.`
        : 'Kamu belum kasih tahu nama kamu. Kenalan dulu aja, tinggal ketik misalnya: halo aku Azka.';
    }
    else if (packet.intent === 'build_app' && typeof LibCoding !== 'undefined') {
      const built = LibCoding.analyzeAndBuildApp(packet.entities.buildTopic, packet.raw);
      answer = `Siap${callName}, ${built.title} sudah saya buatkan di bawah ini:\n\n${built.code}\n\n${built.followUpQuestion}`;
      nextPendingAction = {
        type: 'customize_app',
        archetype: built.archetype,
        subType: built.subType,
        title: built.title
      };
    }
    else if (packet.intent === 'animal_query' && packet.entities.animalMatches.length > 0) {
      const animal = packet.entities.animalMatches[0];
      if (animal.ciri) {
        answer = [
          `Hewan: ${animal.nama}`,
          animal.jenis ? `Jenis: ${animal.jenis}` : null,
          animal.habitat ? `Habitat: ${animal.habitat}` : null,
          animal.makanan ? `Makanan: ${animal.makanan}` : null,
          `Ciri-ciri: ${animal.ciri}`
        ]
          .filter(Boolean)
          .join('\n');
      } else {
        answer = `Di library ku hewan ${animal.nama} itu sudah ada, tapi ciri-cirinya belum ada. Mungkin kamu bisa kasih tahu ciri-cirinya?`;
        nextPendingAction = {
          type: 'learn_animal',
          animalKey: animal.key,
          animalName: animal.nama
        };
      }
    }
    else if (packet.intent === 'coding_reference' && packet.entities.codingTopic) {
      const topic = packet.entities.codingTopic;
      answer = `Di ${topic.lang}, ${topic.name} berfungsi untuk:\n${topic.fungsi}\n\nContoh penggunaannya:\n${topic.contoh}`;
    }
    else if (packet.intent === 'kamus_define' && packet.entities.dictEntry) {
      const d = packet.entities.dictEntry;
      answer = `Kata "${d.kata}" artinya: ${d.arti}\n\nContoh penggunaan:\n${d.penggunaan}`;
    }
    else if (packet.intent === 'firebase_workspace') {
      if (workspaceInfo && workspaceInfo.firebase && workspaceInfo.firebase.apiKey && workspaceInfo.firebase.databaseURL) {
        const fb = workspaceInfo.firebase;
        answer =
          `Workspace ${workspaceInfo.name} sudah terhubung ke Firebase.\n` +
          `Database URL: ${fb.databaseURL}\n\n` +
          `import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";\n` +
          `import { getDatabase, ref, set, get } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";\n\n` +
          `const firebaseConfig = {\n` +
          `  apiKey: "${fb.apiKey}",\n` +
          `  databaseURL: "${fb.databaseURL}"\n` +
          `};\n\n` +
          `const app = initializeApp(firebaseConfig);\n` +
          `const db = getDatabase(app);`;
      } else {
        answer = 'Untuk menghubungkan project ke Firebase, buka tab Firebase di dalam Workspace kamu lalu masukkan API Key dan Database URL.';
      }
    }
    else if (packet.intent === 'affection_compliment') {
      answer = `Makasih banyak${callName}! Senang bisa nemenin kamu. Mau kita bikin atau bahas apa sekarang?`;
    }
    else if (packet.intent === 'bored_entertainment') {
      answer = `Kalau lagi gabut${callName}, coba minta saya buatkan generator angka acak, mini game suit, atau ajarin saya ciri-ciri hewan purba seperti Trex!`;
    }
    else if (packet.intent === 'thanks_appreciation') {
      answer = `Sama-sama${callName}! Kalau ada hal lain yang mau dibuat atau ditanyakan, langsung ketik saja.`;
    }
    else if (packet.intent === 'farewell') {
      answer = `Siap${callName}, selamat istirahat! Sampai ketemu lagi nanti.`;
    }
    else if (packet.intent === 'greeting_identity') {
      const greet = knownUserName ? `Halo ${knownUserName}!` : 'Halo!';
      if (/\b(siapa kamu|kamu siapa|who are you)\b/.test(rawLower)) {
        answer = `${greet} Saya ModuleLocal 1.0 yang dilengkapi Kamus Bahasa Indonesia, Library Hewan dengan fitur belajar mandiri, serta pembuat kode web otomatis.`;
      } else if (/\b(apa kabar|gimana kabar|bagaimana kabar)\b/.test(rawLower)) {
        answer = `${greet} Kabar baik dan siap bantu. Kamu sendiri gimana hari ini?`;
      } else {
        answer = `${greet} Ada yang bisa dibantu?`;
      }
    }
    else if (packet.intent === 'math') {
      try {
        const evalRes = safeEvaluateMath(packet.entities.mathExpression);
        if (thinkingLevel === 'Low' || evalRes.steps.length <= 1) {
          answer = `Hasilnya ${evalRes.formattedResult}.`;
        } else {
          const stepLines = evalRes.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
          answer = `Langkah hitungnya:\n${stepLines}\n\nJadi hasil akhirnya ${evalRes.formattedResult}.`;
        }
      } catch (err) {
        answer = `Hitungan itu belum bisa diproses: ${err.message}`;
      }
    }
    else if (packet.intent === 'memory_store') {
      const saved = options.savedFact;
      answer = saved
        ? `Oke${callName}, sudah saya catat: ${saved.rawFact}.`
        : 'Tulis informasi yang mau diingat dengan jelas, misalnya: Ingat game favorit saya adalah catur.';
    }
    else if (packet.intent === 'correction') {
      const corr = options.correctionResult;
      answer = corr && corr.updatedFact
        ? `Siap${callName}, sudah saya perbaiki jadi: ${corr.updatedFact.rawFact}.`
        : `Oke paham${callName}, makasih koreksinya.`;
    }
    else if (packet.intent === 'memory_recall') {
      if (allScopedFacts.length === 0) {
        answer = 'Belum ada catatan fakta yang tersimpan di memori.';
      } else {
        const list = allScopedFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n');
        answer = `Ini hal-hal yang saya ingat:\n${list}`;
      }
    }
    else if (packet.intent === 'coding_general') {
      answer = `Kamu bisa minta saya buatkan apa saja${callName}—misalnya "buatkan generator angka random dari 9 sampai 1000", "buatkan kalkulator", "buatkan website belanja"—atau tanya kegunaan tag HTML seperti <button>.`;
    }
    else if (packet.intent === 'workspace_analysis' && workspaceInfo) {
      const fileList = workspaceInfo.files || [];
      answer = fileList.length === 0
        ? `Workspace ${workspaceInfo.name} aktif, tapi foldernya masih kosong atau belum diberi izin baca.`
        : `Isi workspace ${workspaceInfo.name} (${fileList.length} item):\n${fileList.slice(0, 20).join('\n')}`;
    }
    else {
      if (memories.length > 0) {
        const memText = memories.map((m) => m.rawFact).join(', ');
        answer = `Nyambung sama catatan kamu (${memText}), bagian mana dari "${packet.raw}" yang mau kamu kerjakan${callName}?`;
      } else {
        answer = pickFreshReply(
          [
            `Paham${callName}. Kalau mau saya buatkan sesuatu, tinggal sebutkan saja (contoh: buatkan generator angka, kalkulator, atau website toko), atau tanya ciri hewan dan tag HTML.`,
            `Sip${callName}, jelaskan sedikit lebih spesifik apa yang ingin kamu buat atau tanyakan supaya langsung saya eksekusi.`
          ],
          history
        );
      }
    }

    return {
      answer,
      nextPendingAction,
      thinkingTrace: [],
      thinkingLevel
    };
  }

  return {
    reason,
    safeEvaluateMath
  };
})();
