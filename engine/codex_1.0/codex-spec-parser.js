/**
 * Codex 1.0 — File 1/6: Software & Game Specification Parser
 * Mengekstrak arsitektur aplikasi, genre game, skema warna, fitur, & target integrasi.
 */

const CodexSpecParser = (() => {
  'use strict';

  const THEME_PALETTES = {
    cyber: { bg: '#050816', surface: '#0f172a', accent: '#38bdf8', secondary: '#818cf8', text: '#f8fafc' },
    emerald: { bg: '#04130d', surface: '#0b2419', accent: '#10b981', secondary: '#34d399', text: '#ecfdf5' },
    crimson: { bg: '#140508', surface: '#240b11', accent: '#f43f5e', secondary: '#fb7185', text: '#fff1f2' },
    amber: { bg: '#140e04', surface: '#261b08', accent: '#f59e0b', secondary: '#fbbf24', text: '#fffbeb' },
    duck: { bg: '#09090b', surface: '#141419', accent: '#facc15', secondary: '#38bdf8', text: '#fafafa' },
    light: { bg: '#f8fafc', surface: '#ffffff', accent: '#2563eb', secondary: '#0f172a', text: '#0f172a' }
  };

  function extractTitle(raw) {
    const quoted = raw.match(/(?:berjudul|judul|title|nama)\s*["']([^"']{2,45})["']/i);
    if (quoted) return quoted[1].trim();

    const cleaned = raw
      .replace(/^(?:tolong\s+|coba\s+)?(?:buatkan|buatin|bikinin|bikin|buat|rancang|ciptakan|bangun|create|make|build)\s+(?:sebuah\s+|suatu\s+|aplikasi\s+|web\s+|program\s+)?/i, '')
      .replace(/\b(dengan\s+firebase|pakai\s+firebase|yang\s+keren|lengkap|interaktif|dong|deh|ya|aja|saja)\b/gi, '')
      .replace(/[.!?]+$/g, '')
      .trim();

    if (!cleaned || cleaned.length < 2) return 'Codex App 1.0';
    return cleaned
      .split(/\s+/)
      .slice(0, 6)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  function detectTheme(lower) {
    if (/\b(bebek|duck|kuning)\b/.test(lower)) return THEME_PALETTES.duck;
    if (/\b(hijau|emerald|matrix|hutan)\b/.test(lower)) return THEME_PALETTES.emerald;
    if (/\b(merah|horor|horror|crimson|darah)\b/.test(lower)) return THEME_PALETTES.crimson;
    if (/\b(emas|gold|oranye|amber)\b/.test(lower)) return THEME_PALETTES.amber;
    if (/\b(putih|terang|light)\b/.test(lower)) return THEME_PALETTES.light;
    return THEME_PALETTES.cyber;
  }

  function parse(promptText, context = {}) {
    const raw = String(promptText || '').trim();
    const lower = raw.toLowerCase();
    const title = extractTitle(raw);
    const palette = detectTheme(lower);

    // Ekstrak rentang angka jika ada (misal: "1 sampai 50" atau "10-99")
    const rangeMatch = raw.match(/(-?\d+)\s*(?:sampai|hingga|sd|-|to)\s*(-?\d+)/i);
    const range = rangeMatch
      ? { min: parseInt(rangeMatch[1], 10), max: parseInt(rangeMatch[2], 10) }
      : null;

    // Deteksi kategori utama aplikasi
    let category = 'utility_dashboard';
    let subType = 'crud_manager';

    if (/\b(3d|three\.?js|kubus|cube|planet|ruang\s+angkasa|fps)\b/.test(lower)) {
      category = '3d_scene';
      subType = 'three_orbit';
    } else if (/\b(tembak|shooter|pesawat|space|invader|laser)\b/.test(lower)) {
      category = 'game_2d';
      subType = 'space_shooter';
    } else if (/\b(lompat|flappy|burung|bird|bebek\s+terbang|rintangan)\b/.test(lower)) {
      category = 'game_2d';
      subType = 'flappy_runner';
    } else if (/\b(ular|snake|cacing)\b/.test(lower)) {
      category = 'game_2d';
      subType = 'snake_arena';
    } else if (/\b(game|permainan|arcade|tangkap|catch|hindar|dodge)\b/.test(lower)) {
      category = 'game_2d';
      subType = 'arcade_catcher';
    } else if (/\b(piano|synth|musik|nada|beat|drum|suara)\b/.test(lower)) {
      category = 'audio_studio';
      subType = 'synth_pad';
    } else if (/\b(timer|stopwatch|pomodoro|jam|hitung\s+mundur)\b/.test(lower)) {
      category = 'utility_dashboard';
      subType = 'pomodoro_timer';
    } else if (/\b(acak|random|gacha|dadu|undian|spin|roda)\b/.test(lower)) {
      category = 'utility_dashboard';
      subType = 'rng_gacha';
    } else if (/\b(kalkulator|calculator|diskon|kasir|pos|belanja)\b/.test(lower)) {
      category = 'utility_dashboard';
      subType = 'smart_calculator';
    } else if (/\b(gambar|lukis|paint|draw|kanvas|canvas|pixel)\b/.test(lower)) {
      category = 'creative_tool';
      subType = 'pixel_canvas';
    }

    const useFirebase =
      Boolean(context.workspaceInfo?.firebase?.databaseURL) ||
      /\b(firebase|realtime|cloud|online\s+db|database)\b/.test(lower);

    return {
      raw,
      title,
      category,
      subType,
      palette,
      range,
      useFirebase,
      firebaseConfig: context.workspaceInfo?.firebase || null
    };
  }

  return {
    parse
  };
})();
