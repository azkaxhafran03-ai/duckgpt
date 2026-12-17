/**
 * DuckGPT — Workspace: Terminal Command Processor
 * File: Workspace/Terminal/terminal.js
 */
(function (global) {
  'use strict';

  class WorkspaceTerminal {
    async exec(rawCmd) {
      const input = String(rawCmd || '').trim();
      if (!input) return '';

      const [cmd, ...rest] = input.split(/\s+/);
      const argStr = rest.join(' ');

      switch (cmd.toLowerCase()) {
        case 'help':
          return [
            'Perintah tersedia:',
            '  help                 — tampilkan bantuan',
            '  status               — cek model & thinking aktif',
            '  models               — daftar semua model di Model Center',
            '  ls                   — daftar file di File Explorer',
            '  cat <file>           — baca isi file',
            '  write <file> <teks>  — buat/ubah file',
            '  rm <file>            — hapus file',
            '  api                  — cek koneksi Cloud Hub',
            '  agent <tugas>        — jalankan Master Agent',
            '  clear                — bersihkan terminal'
          ].join('\n');

        case 'status': {
          const bridge = global.DuckRuntimeBridge;
          return `Model aktif: ${bridge?.activeModelId || '-'} | Thinking: ${bridge?.activeThinking || '-'}`;
        }

        case 'models': {
          const list = global.DuckModelRegistry?.listModels() || [];
          return list.map((m) => `- ${m.id} (${m.tier}) — ${m.description}`).join('\n');
        }

        case 'ls': {
          const files = global.DuckFileExplorer?.listFiles() || [];
          return files.length ? files.join('\n') : '(kosong)';
        }

        case 'cat': {
          if (!argStr) return 'Gunakan: cat <nama-file>';
          const content = global.DuckFileExplorer?.readFile(argStr);
          return content !== null ? content : `File tidak ditemukan: ${argStr}`;
        }

        case 'write': {
          const fileName = rest[0];
          const text = rest.slice(1).join(' ');
          if (!fileName) return 'Gunakan: write <nama-file> <isi>';
          const saved = global.DuckFileExplorer?.writeFile(fileName, text);
          return `Tersimpan: ${saved.path} (${saved.size} bytes)`;
        }

        case 'rm': {
          if (!argStr) return 'Gunakan: rm <nama-file>';
          const ok = global.DuckFileExplorer?.deleteFile(argStr);
          return ok ? `Dihapus: ${argStr}` : `File tidak ditemukan: ${argStr}`;
        }

        case 'api': {
          const res = await global.DuckAPIManager?.testConnection();
          return res ? res.message : 'API Manager belum dimuat.';
        }

        case 'agent': {
          if (!argStr) return 'Gunakan: agent <tugas>';
          const res = await global.DuckAgentManager?.dispatch(argStr);
          return res ? res.summary : 'Agent Manager belum dimuat.';
        }

        case 'clear':
          return '__CLEAR__';

        default:
          return `Perintah tidak dikenal: ${cmd}. Ketik "help" untuk daftar perintah.`;
      }
    }
  }

  global.DuckTerminal = new WorkspaceTerminal();
})(typeof window !== 'undefined' ? window : globalThis);
