/**
 * ModuleLocal 1.0 — File 3: Natural Response & Logic Reasoner
 * Produces clean, symbol-free, natural conversational output without
 * noisy formatting markers or verbose debug traces.
 */

const MLReasoner = (() => {
  'use strict';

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
    const rawLower = packet.raw.toLowerCase();

    const knownUserName = findStoredUserName(allScopedFacts) || findStoredUserName(memories);
    let answer = '';

    // 1. Perkenalan nama user ("halo aku azka")
    if (packet.intent === 'user_intro') {
      const name = packet.entities.userName;
      answer = `Halo ${name}! Senang kenalan sama kamu. Ada yang mau kita obrolin atau kerjain hari ini?`;
    }
    // 2. User menanyakan namanya sendiri
    else if (packet.intent === 'ask_user_name') {
      if (knownUserName) {
        answer = `Nama kamu ${knownUserName}.`;
      } else {
        answer = 'Kamu belum kasih tahu nama kamu. Kenalan dulu aja, tinggal ketik nama kamu.';
      }
    }
    // 3. Sapaan & Tanya Kabar / Identitas
    else if (packet.intent === 'greeting_identity') {
      const greetPrefix = knownUserName ? `Halo ${knownUserName}!` : 'Halo!';
      if (/\b(siapa kamu|kamu siapa|who are you)\b/.test(rawLower)) {
        answer = `${greetPrefix} Saya ModuleLocal 1.0, asisten lokal yang jalan langsung di perangkat kamu. Kamu bisa tanya apa saja, ngobrol santai, hitung matematika, atau minta bantuan kode.`;
      } else if (/\b(apa kabar|gimana kabar|how are you)\b/.test(rawLower)) {
        answer = `${greetPrefix} Kabar baik dan siap bantu. Kamu sendiri gimana, lagi ngerjain sesuatu?`;
      } else {
        answer = `${greetPrefix} Ada yang bisa dibantu?`;
      }
    }
    // 4. Matematika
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
    // 5. Simpan Memori
    else if (packet.intent === 'memory_store') {
      const saved = options.savedFact;
      if (saved) {
        answer = `Oke, sudah saya catat: ${saved.rawFact}.`;
      } else {
        answer = 'Coba tulis lebih jelas apa yang mau diingat, misalnya: Ingat game favorit saya adalah catur.';
      }
    }
    // 6. Koreksi User
    else if (packet.intent === 'correction') {
      const corr = options.correctionResult;
      if (corr && corr.updatedFact) {
        answer = `Siap, sudah saya perbaiki jadi: ${corr.updatedFact.rawFact}.`;
      } else {
        answer = 'Oke paham, makasih koreksinya. Kita lanjut pakai info yang benar.';
      }
    }
    // 7. Cek Daftar Memori
    else if (packet.intent === 'memory_recall') {
      if (allScopedFacts.length === 0) {
        answer = 'Belum ada catatan yang tersimpan di memori sekarang.';
      } else {
        const list = allScopedFacts.map((f, i) => `${i + 1}. ${f.rawFact}`).join('\n');
        answer = `Ini hal-hal yang saya ingat:\n${list}`;
      }
    }
    // 8. Coding
    else if (packet.intent === 'coding') {
      answer = generateCodeResponse(packet);
    }
    // 9. Analisis Workspace
    else if (packet.intent === 'workspace_analysis' && workspaceInfo) {
      const fileList = workspaceInfo.files || [];
      if (fileList.length === 0) {
        answer = `Workspace ${workspaceInfo.name} aktif, tapi foldernya masih kosong atau belum diberi izin baca.`;
      } else {
        const preview = fileList.slice(0, 20).join('\n');
        answer = `Isi workspace ${workspaceInfo.name} (${fileList.length} item):\n${preview}`;
      }
    }
    // 10. Percakapan Umum yang Nyambung
    else {
      const callName = knownUserName ? ` ${knownUserName}` : '';

      if (memories.length > 0) {
        const memText = memories.map((m) => m.rawFact).join(', ');
        answer = `Nyambung sama catatan yang kamu simpan (${memText}), maksud kamu soal "${packet.raw}" bagian mananya yang mau dibahas lebih jauh${callName}?`;
      } else if (/\?$/.test(packet.raw) || /^(apa|kenapa|gimana|bagaimana|mengapa|kapan|dimana|jelaskan|ceritain)\b/.test(rawLower)) {
        if (thinkingLevel === 'Low') {
          answer = `Singkatnya soal "${packet.raw}": itu tergantung tujuan utamanya mau dibuat simpel atau detail. Kamu lagi butuh versi cepatnya atau penjelasan lengkapnya${callName}?`;
        } else {
          answer = `Soal "${packet.raw}", intinya ada dua hal yang perlu dilihat: tujuan akhirnya dan cara paling praktis buat mencapainya. Kalau kamu kasih konteks sedikit lagi, saya bisa kasih jawaban yang langsung pas buat kebutuhan kamu${callName}.`;
        }
      } else if (/\b(makasih|terima kasih|thanks|thx|mantap|keren|oke|ok|siap|sip)\b/.test(rawLower)) {
        answer = `Sama-sama${callName}! Kalau ada hal lain yang mau dibahas atau dicoba, langsung ketik aja.`;
      } else if (/\b(bego|bodoh|goblok|tolol|jelek|gak nyambung|ganyambung)\b/.test(rawLower)) {
        answer = `Maaf kalau jawaban sebelumnya kurang nyambung${callName}. Sekarang saya sudah dibikin lebih simpel dan langsung ke intinya. Coba tes lagi aja!`;
      } else {
        answer = `Paham${callName}. Terus soal "${packet.raw}" itu, kamu mau kita apain atau lanjut ke bagian mana?`;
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
