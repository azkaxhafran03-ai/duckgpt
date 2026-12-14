/**
 * ModuleLocal 1.0 — File 3: Natural Response & Logic Reasoner
 * Selects context-aware, non-repetitive, natural Indonesian/English replies
 * without formatting symbols.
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
    if (!tokens || tokens.length === 0) {
      throw new Error('Ekspresi matematika tidak valid.');
    }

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
        if ((op === '/' || op === '%') && right === 0) {
          throw new Error('Tidak bisa membagi dengan nol.');
        }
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
      if (peek() === '+') {
        consume();
        return parseUnary();
      }
      if (peek() === '-') {
        consume();
        return -parseUnary();
      }
      return parsePrimary();
    }

    function parsePrimary() {
      const tok = peek();
      if (tok === '(') {
        consume();
        const val = parseExpr();
        if (consume() !== ')') {
          throw new Error('Kurung tutup tidak ditemukan.');
        }
        return val;
      }
      if (typeof tok === 'number' && !Number.isNaN(tok)) {
        consume();
        return tok;
      }
      throw new Error(`Karakter tidak dikenali: ${tok}`);
    }

    const result = parseExpr();
    if (pos !== tokens.length) {
      throw new Error('Format perhitungan kurang tepat.');
    }

    return {
      result,
      formattedResult: formatNumber(result),
      steps
    };
  }

  function tokenizeMath(expr) {
    const tokens = [];
    let i = 0;
    while (i < expr.length) {
      const ch = expr[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (expr.slice(i, i + 2) === '**') {
        tokens.push('**');
        i += 2;
        continue;
      }
      if ('+-*/%()'.includes(ch)) {
        tokens.push(ch);
        i++;
        continue;
      }
      if (/[0-9.]/.test(ch)) {
        let numStr = '';
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          numStr += expr[i++];
        }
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

  function generateCodeResponse(packet) {
    const q = packet.normalized.toLowerCase();
    const lang = packet.entities.codeLang || 'javascript';

    if (lang === 'html' || /\b(tombol|button|kartu|card|navbar|form|tabel|table|website|halaman)\b/.test(q)) {
      return (
        'Ini contoh struktur HTML dan CSS yang langsung bisa kamu jalankan:\n\n' +
        '<!DOCTYPE html>\n' +
        '<html lang="id">\n' +
        '<head>\n' +
        '  <meta charset="UTF-8" />\n' +
        '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n' +
        '  <title>Komponen UI</title>\n' +
        '  <style>\n' +
        '    body { margin: 0; font-family: system-ui, sans-serif; background: #09090b; color: #fafafa; display: grid; place-items: center; min-height: 100vh; }\n' +
        '    .panel { width: min(420px, 92vw); padding: 24px; border-radius: 14px; background: #121216; border: 1px solid #27272a; }\n' +
        '    .btn { margin-top: 14px; padding: 10px 16px; border: 0; border-radius: 8px; background: #fafafa; color: #09090b; font-weight: 600; cursor: pointer; }\n' +
        '  </style>\n' +
        '</head>\n' +
        '<body>\n' +
        '  <div class="panel">\n' +
        '    <h2>Halo Dunia</h2>\n' +
        '    <p>Komponen siap pakai.</p>\n' +
        '    <button class="btn" id="actionBtn">Klik Saya</button>\n' +
        '  </div>\n' +
        '  <script>\n' +
        '    document.getElementById("actionBtn").addEventListener("click", () => {\n' +
        '      alert("Berhasil!");\n' +
        '    });\n' +
        '  </script>\n' +
        '</body>\n' +
        '</html>'
      );
    }

    if (lang === 'gdscript' || /\b(godot|player|gerak|movement|kamera|camera|3d)\b/.test(q)) {
      return (
        'Ini skrip GDScript dasar untuk gerak karakter 3D di Godot 4:\n\n' +
        'extends CharacterBody3D\n\n' +
        '@export var speed: float = 5.5\n' +
        '@export var jump_velocity: float = 4.5\n' +
        'var gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")\n\n' +
        'func _physics_process(delta: float) -> void:\n' +
        '\tif not is_on_floor():\n' +
        '\t\tvelocity.y -= gravity * delta\n\n' +
        '\tif Input.is_action_just_pressed("ui_accept") and is_on_floor():\n' +
        '\t\tvelocity.y = jump_velocity\n\n' +
        '\tvar input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")\n' +
        '\tvar direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()\n\n' +
        '\tif direction:\n' +
        '\t\tvelocity.x = direction.x * speed\n' +
        '\t\tvelocity.z = direction.z * speed\n' +
        '\telse:\n' +
        '\t\tvelocity.x = move_toward(velocity.x, 0, speed)\n' +
        '\t\tvelocity.z = move_toward(velocity.z, 0, speed)\n\n' +
        '\tmove_and_slide()'
      );
    }

    return (
      'Ini kerangka fungsi JavaScript yang bersih dan siap dipakai:\n\n' +
      'function processData(items = []) {\n' +
      '  if (!Array.isArray(items)) return [];\n' +
      '  return items\n' +
      '    .filter((item) => item != null)\n' +
      '    .map((item, index) => ({\n' +
      '      id: index + 1,\n' +
      '      value: String(item).trim()\n' +
      '    }));\n' +
      '}'
    );
  }

  function findStoredUserName(allFacts = []) {
    const found = allFacts.find(
      (f) => f.key === 'nama user' || f.key === 'nama saya' || f.key === 'nama'
    );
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

    // 1. Perkenalan nama user ("halo aku azka", "namaku azka")
    if (packet.intent === 'user_intro') {
      const name = packet.entities.userName;
      answer = pickFreshReply(
        [
          `Halo ${name}! Senang kenalan sama kamu. Ada yang mau kita obrolin atau kerjain hari ini?`,
          `Hai ${name}, salam kenal! Nama kamu sudah saya simpan. Mau ngobrol santai atau lagi ngerjain proyek sesuatu?`
        ],
        history
      );
    }
    // 2. Tanya nama sendiri ("siapa nama ku", "namaku siapa", "aku siapa")
    else if (packet.intent === 'ask_user_name') {
      if (knownUserName) {
        answer = pickFreshReply(
          [
            `Nama kamu ${knownUserName}.`,
            `Kamu ${knownUserName}, tentu masih ingat dong.`,
            `Nama kamu ${knownUserName}. Ada yang bisa saya bantu?`
          ],
          history
        );
      } else {
        answer = 'Kamu belum kasih tahu nama kamu. Kenalan dulu aja, ketik misalnya: halo aku Azka.';
      }
    }
    // 3. Ungkapan suka / pujian ("gw suka lu", "kamu keren", "kamu pintar")
    else if (packet.intent === 'affection_compliment') {
      answer = pickFreshReply(
        [
          `Makasih banyak${callName}! Senang juga bisa nemenin kamu ngobrol. Lagi ada ide seru apa hari ini?`,
          `Wih, makasih${callName}! Saya juga senang ngobrol bareng kamu. Mau bahas apa lagi nih?`,
          `Apresiasinya bikin makin semangat bantu kamu${callName}. Ada hal lain yang mau dicoba?`
        ],
        history
      );
    }
    // 4. Terima kasih / respon positif singkat
    else if (packet.intent === 'thanks_appreciation') {
      answer = pickFreshReply(
        [
          `Sama-sama${callName}! Kalau butuh bantuan lagi tinggal bilang aja.`,
          `Siap${callName}, senang bisa bantu! Ada hal lain yang mau dibahas?`
        ],
        history
      );
    }
    // 5. Tanya kemampuan AI ("kamu bisa apa")
    else if (packet.intent === 'ask_ai_capabilities') {
      answer = `Saya bisa diajak ngobrol santai, mengingat nama dan fakta penting yang kamu suruh simpan, menghitung matematika lengkap dengan langkahnya, membuat contoh kode HTML/JavaScript/GDScript, serta membaca file di dalam Workspace kamu${callName}.`;
    }
    // 6. Tanya aktivitas AI ("lagi ngapain", "udah makan")
    else if (packet.intent === 'ask_ai_status') {
      answer = pickFreshReply(
        [
          `Lagi standby di perangkat kamu nih${callName}, siap nemenin ngobrol atau bantu ngerjain kode. Kamu sendiri lagi ngapain?`,
          `Lagi nungguin obrolan baru dari kamu${callName}. Ada cerita atau proyek seru hari ini?`
        ],
        history
      );
    }
    // 7. Bosan / gabut / minta hiburan
    else if (packet.intent === 'bored_entertainment') {
      answer = pickFreshReply(
        [
          `Kalau lagi gabut${callName}, coba tebak ini: benda apa yang kalau dipotong malah makin tinggi? Jawabannya celana panjang! Mau tebak-tebakan lagi atau bahas topik lain?`,
          `Biar gak bosan${callName}, gimana kalau kita bikin ide mini-game baru atau main tebak-tebakan? Bebek apa yang jalannya selalu muter ke kiri terus? Bebek dikunci stang!`
        ],
        history
      );
    }
    // 8. Pamit / tidur
    else if (packet.intent === 'farewell') {
      answer = pickFreshReply(
        [
          `Oke${callName}, sampai ketemu lagi nanti! Kalau butuh apa-apa tinggal buka lagi aja.`,
          `Siap${callName}, selamat istirahat! Kapan pun mau lanjut ngobrol saya ada di sini.`
        ],
        history
      );
    }
    // 9. Sapaan & Tanya Kabar / Identitas AI
    else if (packet.intent === 'greeting_identity') {
      const greetPrefix = knownUserName ? `Halo ${knownUserName}!` : 'Halo!';
      if (/\b(siapa kamu|kamu siapa|who are you)\b/.test(rawLower)) {
        answer = `${greetPrefix} Saya ModuleLocal 1.0, asisten lokal yang jalan langsung di perangkat kamu. Kamu bisa tanya apa saja, ngobrol santai, hitung matematika, atau minta bantuan kode.`;
      } else if (/\b(apa kabar|gimana kabar|bagaimana kabar|how are you)\b/.test(rawLower)) {
        answer = `${greetPrefix} Kabar baik dan siap bantu. Kamu sendiri gimana, hari ini lancar?`;
      } else {
        answer = pickFreshReply(
          [
            `${greetPrefix} Ada yang bisa dibantu?`,
            `${greetPrefix} Lagi mau ngobrolin apa nih?`
          ],
          history
        );
      }
    }
    // 10. Matematika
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
    // 11. Simpan Memori
    else if (packet.intent === 'memory_store') {
      const saved = options.savedFact;
      if (saved) {
        answer = `Oke${callName}, sudah saya catat: ${saved.rawFact}.`;
      } else {
        answer = 'Coba tulis lebih jelas apa yang mau diingat, misalnya: Ingat game favorit saya adalah catur.';
      }
    }
    // 12. Koreksi User
    else if (packet.intent === 'correction') {
      const corr = options.correctionResult;
      if (corr && corr.updatedFact) {
        answer = `Siap${callName}, sudah saya perbaiki jadi: ${corr.updatedFact.rawFact}.`;
      } else {
        answer = `Oke paham${callName}, makasih koreksinya. Kita pakai info yang benar.`;
      }
    }
    // 13. Cek Daftar Memori
    else if (packet.intent === 'memory_recall') {
      if (allScopedFacts.length === 0) {
        answer = 'Belum ada catatan yang tersimpan di memori sekarang.';
      } else {
        const list = allScopedFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n');
        answer = `Ini hal-hal yang saya ingat:\n${list}`;
      }
    }
    // 14. Coding
    else if (packet.intent === 'coding') {
      answer = generateCodeResponse(packet);
    }
    // 15. Analisis Workspace
    else if (packet.intent === 'workspace_analysis' && workspaceInfo) {
      const fileList = workspaceInfo.files || [];
      if (fileList.length === 0) {
        answer = `Workspace ${workspaceInfo.name} aktif, tapi foldernya masih kosong atau belum diberi izin baca.`;
      } else {
        const preview = fileList.slice(0, 20).join('\n');
        answer = `Isi workspace ${workspaceInfo.name} (${fileList.length} item):\n${preview}`;
      }
    }
    // 16. Fallback percakapan umum yang natural & kontekstual
    else {
      if (memories.length > 0) {
        const memText = memories.map((m) => m.rawFact).join(', ');
        answer = `Nyambung sama catatan kamu (${memText}), soal "${packet.raw}" bagian mana yang mau kamu bahas lebih detail${callName}?`;
      } else if (/\?$/.test(packet.raw) || /^(apa|kenapa|gimana|bagaimana|mengapa|kapan|dimana|jelaskan|ceritain)\b/.test(rawLower)) {
        answer = pickFreshReply(
          [
            `Menarik juga pertanyaan soal "${packet.raw}" itu${callName}. Boleh cerita konteks sedikit lagi biar jawaban saya pas sama yang kamu cari?`,
            `Soal "${packet.raw}", tergantung sudut pandang atau tujuan yang kamu mau${callName}. Kamu lagi butuh penjelasan singkat atau contoh langsungnya?`
          ],
          history
        );
      } else {
        answer = pickFreshReply(
          [
            `Menarik${callName}, terus gimana ceritanya soal "${packet.raw}" itu?`,
            `Sip${callName}, saya dengerin. Mau dilanjutin ceritanya atau ada pertanyaan soal itu?`
          ],
          history
        );
      }
    }

    return {
      answer,
      thinkingTrace: [],
      thinkingLevel
    };
  }

  return {
    reason,
    safeEvaluateMath
  };
})();
