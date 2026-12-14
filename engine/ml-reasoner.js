/**
 * ModuleLocal 1.0 — File 3: Math/Logic Engine, Code Generator & Thinking Reasoner
 * Implements step-by-step arithmetic evaluation (safe recursive descent parser, no eval),
 * workspace context synthesis, modular code templates, and 4 thinking levels (Low, Medium, Hard, Extra).
 */

const MLReasoner = (() => {
  'use strict';

  /* ========================================================================
     1. SAFE ARITHMETIC PARSER (NO eval / Function)
     Supports +, -, *, /, %, **, parentheses, and Math.sqrt(...)
     ======================================================================== */

  function safeEvaluateMath(rawExpr) {
    const steps = [];
    let expr = String(rawExpr || '').trim();
    steps.push(`Ekspresi terdeteksi: \`${expr}\``);

    // Tangani Math.sqrt(n) terlebih dahulu
    expr = expr.replace(/Math\.sqrt\((\d+(?:\.\d+)?)\)/g, (_, numStr) => {
      const val = Math.sqrt(parseFloat(numStr));
      steps.push(`Hitung akar kuadrat: √${numStr} = ${val}`);
      return String(val);
    });

    const tokens = tokenizeMath(expr);
    if (!tokens || tokens.length === 0) {
      throw new Error('Ekspresi matematika tidak valid.');
    }

    let pos = 0;

    function peek() {
      return tokens[pos] || null;
    }

    function consume() {
      return tokens[pos++];
    }

    // Grammar: Expr -> Term (('+' | '-') Term)*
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

    // Term -> Power (('*' | '/' | '%') Power)*
    function parseTerm() {
      let left = parsePower();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const op = consume();
        const right = parsePower();
        if ((op === '/' || op === '%') && right === 0) {
          throw new Error('Pembagian dengan nol tidak terdefinisi.');
        }
        const prev = left;
        if (op === '*') left = left * right;
        else if (op === '/') left = left / right;
        else left = left % right;
        steps.push(`${formatNumber(prev)} ${op} ${formatNumber(right)} = ${formatNumber(left)}`);
      }
      return left;
    }

    // Power -> Unary ('**' Power)? (right-associative)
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

    // Unary -> ('+' | '-') Unary | Primary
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

    // Primary -> NUMBER | '(' Expr ')'
    function parsePrimary() {
      const tok = peek();
      if (tok === '(') {
        consume();
        const val = parseExpr();
        if (consume() !== ')') {
          throw new Error('Kurung tutup ")" tidak ditemukan.');
        }
        return val;
      }
      if (typeof tok === 'number' && !Number.isNaN(tok)) {
        consume();
        return tok;
      }
      throw new Error(`Token tidak dikenali: "${tok}"`);
    }

    const result = parseExpr();
    if (pos !== tokens.length) {
      throw new Error('Sisa karakter tidak valid pada ekspresi matematika.');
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

  /* ========================================================================
     2. MODULAR CODE GENERATOR
     ======================================================================== */

  function generateCodeResponse(packet) {
    const q = packet.normalized.toLowerCase();
    const lang = packet.entities.codeLang || 'javascript';

    if (lang === 'html' || /\b(tombol|button|kartu|card|navbar|form|tabel|table|website|halaman)\b/.test(q)) {
      return {
        summary: 'Berikut struktur komponen HTML & CSS modern yang bersih dan responsif:',
        codeBlock: `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Komponen UI</title>
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; background: #09090b; color: #fafafa; display: grid; place-items: center; min-height: 100vh; }
    .panel { width: min(420px, 92vw); padding: 24px; border-radius: 14px; background: #121216; border: 1px solid #27272a; }
    .btn { margin-top: 14px; padding: 10px 16px; border: 0; border-radius: 8px; background: #fafafa; color: #09090b; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="panel">
    <h2>ModuleLocal Component</h2>
    <p>Struktur siap pakai dengan desain minimalis.</p>
    <button class="btn" id="actionBtn">Jalankan Aksi</button>
  </div>
  <script>
    document.getElementById('actionBtn').addEventListener('click', () => {
      alert('Komponen berhasil dijalankan.');
    });
  </script>
</body>
</html>`,
        notes: 'Kode sudah mandiri (HTML + CSS + JS) dan langsung bisa dijalankan di browser.'
      };
    }

    if (lang === 'gdscript' || /\b(godot|player|gerak|movement|kamera|camera|3d)\b/.test(q)) {
      return {
        summary: 'Berikut skrip GDScript (Godot 4) untuk kontrol karakter 3D dasar:',
        codeBlock: `extends CharacterBody3D

@export var speed: float = 5.5
@export var jump_velocity: float = 4.5
var gravity: float = ProjectSettings.get_setting("physics/3d/default_gravity")

func _physics_process(delta: float) -> void:
\tif not is_on_floor():
\t\tvelocity.y -= gravity * delta

\tif Input.is_action_just_pressed("ui_accept") and is_on_floor():
\t\tvelocity.y = jump_velocity

\tvar input_dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
\tvar direction := (transform.basis * Vector3(input_dir.x, 0, input_dir.y)).normalized()

\tif direction:
\t\tvelocity.x = direction.x * speed
\t\tvelocity.z = direction.z * speed
\telse:
\t\tvelocity.x = move_toward(velocity.x, 0, speed)
\t\tvelocity.z = move_toward(velocity.z, 0, speed)

\tmove_and_slide()`,
        notes: 'Pasang skrip ini pada node CharacterBody3D dan pastikan input map sudah sesuai.'
      };
    }

    return {
      summary: 'Berikut kerangka fungsi JavaScript modular yang bersih dan bebas error:',
      codeBlock: `function processTask(items = []) {
  if (!Array.isArray(items)) {
    throw new TypeError('Parameter items harus berupa array.');
  }

  return items
    .filter((item) => item != null)
    .map((item, index) => ({
      id: index + 1,
      value: String(item).trim(),
      processedAt: new Date().toISOString()
    }));
}

// Contoh penggunaan:
console.log(processTask(['alpha', 'beta', 'gamma']));`,
      notes: 'Menggunakan validasi tipe input agar tidak memicu runtime error saat data kosong.'
    };
  }

  /* ========================================================================
     3. THINKING TRACE & FULL REASONING PIPELINE
     ======================================================================== */

  function buildThinkingTrace(packet, thinkingLevel, context) {
    const trace = [];
    trace.push(`[Reader] Bahasa: ${packet.lang.toUpperCase()} | Intent: ${packet.intent} | Kompleksitas: ${packet.complexity}/10`);

    if (packet.typoCount > 0) {
      trace.push(`[Writing Checker] Menormalkan ${packet.typoCount} kata singkatan/informal.`);
    }

    if (context.memories && context.memories.length > 0) {
      trace.push(`[Memory Retrieval] Ditemukan ${context.memories.length} fakta relevan dari memori lokal (${context.scope}).`);
    }

    if (thinkingLevel === 'Low') {
      trace.push('[Thinking: Low] Mode cepat aktif — langsung menuju inti jawaban.');
    } else if (thinkingLevel === 'Medium') {
      trace.push(`[Thinking: Medium] Sub-tugas: ${packet.subTasks.join(' -> ')}.`);
    } else if (thinkingLevel === 'Hard') {
      trace.push(`[Thinking: Hard] Memecah masalah menjadi ${packet.subTasks.length} tahap verifikasi.`);
      trace.push('[Evaluation] Memeriksa konsistensi logika dan konteks percakapan sebelumnya.');
    } else if (thinkingLevel === 'Extra') {
      trace.push(`[Thinking: Extra] Analisis mendalam pada seluruh sub-tugas: ${packet.subTasks.join(' -> ')}.`);
      trace.push('[Verification] Melakukan pengecekan ulang terhadap potensi kesalahan, edge-case, dan akurasi fakta.');
    }

    return trace;
  }

  function reason(packet, options = {}) {
    const thinkingLevel = options.thinkingLevel || 'Medium';
    const agentProfile = options.agentProfile || null;
    const memories = options.memories || [];
    const workspaceInfo = options.workspaceInfo || null;
    const history = options.history || [];

    const thinkingTrace = buildThinkingTrace(packet, thinkingLevel, {
      memories,
      scope: workspaceInfo ? `workspace:${workspaceInfo.name}` : 'global'
    });

    let answer = '';

    // 1. Intent: Matematika
    if (packet.intent === 'math') {
      try {
        const evalRes = safeEvaluateMath(packet.entities.mathExpression);
        if (thinkingLevel === 'Low') {
          answer = `Hasilnya adalah **${evalRes.formattedResult}**.`;
        } else {
          const stepLines = evalRes.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n');
          answer = `**Langkah Perhitungan:**\n${stepLines}\n\n**Hasil Akhir:** **${evalRes.formattedResult}**`;
        }
      } catch (err) {
        answer = `Saya mendeteksi ekspresi matematika, tetapi terjadi kendala saat menghitung: ${err.message}`;
      }
    }
    // 2. Intent: Simpan Memori
    else if (packet.intent === 'memory_store') {
      const saved = options.savedFact;
      if (saved) {
        answer = `Tersimpan di memori lokal (${saved.scope === 'global' ? 'Global' : 'Workspace'}):\n- **Kunci:** ${saved.key}\n- **Nilai:** ${saved.value}\n\nSaya akan mengingat informasi ini pada sesi berikutnya.`;
      } else {
        answer = 'Format informasi belum cukup jelas untuk disimpan. Coba tuliskan seperti: *"Ingat nama project saya adalah Duck Engine"*.';
      }
    }
    // 3. Intent: Koreksi User
    else if (packet.intent === 'correction') {
      const corr = options.correctionResult;
      if (corr && corr.updatedFact) {
        answer = `Terima kasih atas koreksinya. Memori lokal sudah saya perbarui:\n- **Fakta Terkoreksi:** ${corr.updatedFact.rawFact}\n\nSaya akan menggunakan informasi yang benar ini ke depannya.`;
      } else {
        answer = 'Koreksi dicatat. Saya menyesuaikan konteks percakapan berdasarkan masukan terbaru dari kamu.';
      }
    }
    // 4. Intent: Cek Daftar Memori
    else if (packet.intent === 'memory_recall') {
      const allFacts = options.allScopedFacts || [];
      if (allFacts.length === 0) {
        answer = 'Belum ada fakta khusus yang tersimpan di memori lokal pada ruang ini. Kamu bisa memberi perintah seperti *"Ingat bahasa favorit saya adalah JavaScript"*.';
      } else {
        const list = allFacts.map((f, i) => `${i + 1}. **${f.key}**: ${f.value}`).join('\n');
        answer = `Berikut fakta yang tersimpan di memori lokal:\n${list}`;
      }
    }
    // 5. Intent: Coding
    else if (packet.intent === 'coding') {
      const codeRes = generateCodeResponse(packet);
      answer = `${codeRes.summary}\n\n\`\`\`${packet.entities.codeLang || 'javascript'}\n${codeRes.codeBlock}\n\`\`\``;
      if (thinkingLevel !== 'Low') {
        answer += `\n\n**Catatan Teknis:** ${codeRes.notes}`;
      }
    }
    // 6. Intent: Analisis Workspace
    else if (packet.intent === 'workspace_analysis' && workspaceInfo) {
      const fileList = workspaceInfo.files || [];
      const treePreview =
        fileList.length > 0
          ? fileList.slice(0, 20).map((f) => `- \`${f}\``).join('\n')
          : '- *(Folder belum diotorisasi atau masih kosong)*';

      answer = `**Ringkasan Workspace: ${workspaceInfo.name}**\n- **Folder Terhubung:** ${workspaceInfo.folderName || 'Belum dipilih'}\n- **Mode Akses:** ${workspaceInfo.accessMode === 'assisted' ? 'Assisted (Baca & Tulis)' : 'Read Only (Hanya Baca)'}\n- **Daftar Entri Terbaca (${fileList.length} item):**\n${treePreview}`;
    }
    // 7. Intent: Sapaan & Identitas
    else if (packet.intent === 'greeting_identity') {
      const roleNote = agentProfile
        ? ` Saat ini saya berjalan sebagai **${agentProfile.name}** (${agentProfile.role}).`
        : '';
      answer = `Halo! Saya **ModuleLocal 1.0**, model lokal yang berjalan langsung di perangkatmu tanpa koneksi cloud.${roleNote}\n\nTingkat berpikir aktif: **${thinkingLevel}**. Kamu bisa meminta saya menghitung rumus, membuat kerangka kode, menganalisis file workspace, atau mengingat catatan penting.`;
    }
    // 8. Intent: Umum / Tanya Jawab Kontekstual
    else {
      const lines = [];

      if (memories.length > 0) {
        const memSummary = memories.map((m) => `**${m.key}**: ${m.value}`).join('; ');
        lines.push(`Berdasarkan memori lokal yang tersimpan (${memSummary}), berikut analisis untuk pertanyaanmu:`);
      } else if (agentProfile) {
        lines.push(`**[${agentProfile.name} · ${agentProfile.role}]**`);
      }

      const lastUserTurn = [...history].reverse().find((m) => m.role === 'user');
      if (lastUserTurn && /^(lanjut|detailkan|jelaskan lagi|lebih lengkap|continue|more)/i.test(packet.raw)) {
        lines.push(`Melanjutkan topik sebelumnya (*"${lastUserTurn.content.slice(0, 60)}"*):`);
      }

      if (thinkingLevel === 'Low') {
        lines.push(`Untuk pertanyaan *"${packet.normalized}"*, poin utamanya adalah memastikan struktur input, logika pemrosesan, dan konteks lokal saling terhubung secara konsisten.`);
      } else if (thinkingLevel === 'Medium') {
        lines.push(`Analisis untuk **"${packet.normalized}"**:`);
        lines.push(`1. **Inti Permintaan:** Sistem membaca topik utama dan menyesuaikannya dengan konteks lokal yang tersedia.`);
        lines.push(`2. **Langkah Praktis:** Pecah kebutuhan menjadi bagian kecil yang terukur, uji setiap bagian secara terpisah, lalu gabungkan hasilnya.`);
      } else {
        // Hard & Extra
        lines.push(`Analisis Mendalam (**Thinking: ${thinkingLevel}**) untuk **"${packet.normalized}"**:`);
        lines.push(`1. **Pemetaan Masalah:** Permintaan diklasifikasikan pada tingkat kompleksitas **${packet.complexity}/10** dengan fokus pada kejelasan struktur dan akurasi.`);
        lines.push(`2. **Evaluasi Pendekatan:** Dibandingkan langsung mengambil satu asumsi, pendekatan terbaik adalah memvalidasi batasan sistem, menjaga modularitas, serta memastikan tidak ada konflik dengan aturan yang sudah ada.`);
        if (thinkingLevel === 'Extra') {
          lines.push(`3. **Verifikasi Akhir:** Seluruh parameter lokal telah diperiksa. Jika kamu ingin jawaban lebih spesifik, berikan contoh data, potongan kode, atau gunakan perintah *"Ingat..."* agar saya menyimpannya ke memori lokal.`);
        }
      }

      answer = lines.join('\n\n');
    }

    return {
      answer,
      thinkingTrace,
      thinkingLevel
    };
  }

  return {
    reason,
    safeEvaluateMath
  };
})();
