/**
 * ModuleLocal 1.0 — Library 1: Kamus Bahasa Indonesia (Sehari-hari hingga Serius)
 */

const LibKamus = (() => {
  'use strict';

  const ENTRIES = [
    // Sapaan & Sosial
    { kata: 'halo', kategori: 'sapaan', weight: 1.0, arti: 'Kata seru untuk menyapa atau memulai percakapan.', penggunaan: 'Halo, apa kabar hari ini?' },
    { kata: 'hai', kategori: 'sapaan', weight: 1.0, arti: 'Sapaan akrab untuk menegur seseorang.', penggunaan: 'Hai, lagi ngerjain proyek apa?' },
    { kata: 'pagi', kategori: 'sapaan', weight: 0.8, arti: 'Waktu awal hari dari matahari terbit sampai menjelang siang.', penggunaan: 'Selamat pagi, semoga harimu lancar.' },
    { kata: 'siang', kategori: 'sapaan', weight: 0.8, arti: 'Waktu pertengahan hari sekitar pukul 11.00 sampai 14.00.', penggunaan: 'Selamat siang, jangan lupa istirahat.' },
    { kata: 'sore', kategori: 'sapaan', weight: 0.8, arti: 'Waktu setelah tengah hari menjelang matahari terbenam.', penggunaan: 'Selamat sore, waktunya santai sebentar.' },
    { kata: 'malam', kategori: 'sapaan', weight: 0.8, arti: 'Waktu setelah matahari terbenam hingga fajar.', penggunaan: 'Selamat malam, mau lanjut ngoding?' },
    { kata: 'teman', kategori: 'sosial', weight: 0.7, arti: 'Orang yang dikenal baik dan sering berinteraksi bersama.', penggunaan: 'Dia teman satu kelas yang jago main catur.' },

    // Emosi, Pujian & Apresiasi
    { kata: 'suka', kategori: 'emosi', weight: 1.1, arti: 'Menaruh rasa senang atau tertarik pada sesuatu atau seseorang.', penggunaan: 'Saya suka bermain catur dan membuat game.' },
    { kata: 'senang', kategori: 'emosi', weight: 1.0, arti: 'Perasaan puas dan gembira tanpa rasa susah.', penggunaan: 'Saya senang karena kodenya berhasil jalan.' },
    { kata: 'sedih', kategori: 'emosi', weight: 1.0, arti: 'Perasaan pilu atau kecewa dalam hati.', penggunaan: 'Jangan sedih kalau program masih error, kita perbaiki pelan-pelan.' },
    { kata: 'marah', kategori: 'emosi', weight: 1.0, arti: 'Perasaan tidak senang yang kuat karena kecewa atau tersinggung.', penggunaan: 'Tarik napas dulu saat sedang marah.' },
    { kata: 'keren', kategori: 'pujian', weight: 1.1, arti: 'Tampak gagah, menarik, atau mengagumkan.', penggunaan: 'Tampilan aplikasinya sudah keren banget.' },
    { kata: 'pintar', kategori: 'pujian', weight: 1.1, arti: 'Pandai, cepat mengerti, dan cakap memecahkan masalah.', penggunaan: 'Algoritma ini bikin AI jadi lebih pintar.' },
    { kata: 'cerdas', kategori: 'pujian', weight: 1.1, arti: 'Tajam pikiran dan cepat tanggap memahami situasi.', penggunaan: 'Langkah yang cerdas untuk menghemat memori.' },
    { kata: 'hebat', kategori: 'pujian', weight: 1.1, arti: 'Luar biasa kemampuannya atau hasilnya.', penggunaan: 'Hebat, proyeknya selesai tepat waktu.' },
    { kata: 'mantap', kategori: 'pujian', weight: 1.0, arti: 'Sangat baik, kuat, dan meyakinkan.', penggunaan: 'Mantap, fiturnya langsung berfungsi.' },
    { kata: 'bagus', kategori: 'pujian', weight: 1.0, arti: 'Baik sekali dan elok hasilnya.', penggunaan: 'Desain antarmukanya terlihat bagus.' },
    { kata: 'terima', kategori: 'apresiasi', weight: 1.0, arti: 'Menyambut atau mendapatkan sesuatu yang diberikan.', penggunaan: 'Terima kasih atas bantuannya.' },
    { kata: 'kasih', kategori: 'apresiasi', weight: 1.0, arti: 'Perasaan sayang atau ungkapan syukur kepada orang lain.', penggunaan: 'Terima kasih banyak sudah membantu.' },
    { kata: 'oke', kategori: 'apresiasi', weight: 0.9, arti: 'Kata persetujuan yang berarti baik atau setuju.', penggunaan: 'Oke, kita lanjut ke langkah berikutnya.' },
    { kata: 'siap', kategori: 'apresiasi', weight: 0.9, arti: 'Sudah sedia atau bersedia menjalankan perintah.', penggunaan: 'Siap, perintah langsung dijalankan.' },

    // Ekspresi Santai & Aktivitas Harian
    { kata: 'gabut', kategori: 'ekspresi_santai', weight: 1.2, arti: 'Keadaan tidak ada kegiatan sehingga merasa bosan.', penggunaan: 'Kalau lagi gabut, enak bikin eksperimen game.' },
    { kata: 'bosan', kategori: 'ekspresi_santai', weight: 1.1, arti: 'Sudah tidak suka lagi karena terlalu sering atau tidak ada variasi.', penggunaan: 'Saya bosan kalau tampilannya polos terus.' },
    { kata: 'tidur', kategori: 'aktivitas', weight: 1.0, arti: 'Mengistirahatkan badan dan kesadaran dengan memejamkan mata.', penggunaan: 'Saya mau tidur dulu, lanjut besok.' },
    { kata: 'makan', kategori: 'aktivitas', weight: 0.9, arti: 'Memasukkan makanan ke dalam mulut untuk tenaga tubuh.', penggunaan: 'Jangan lupa makan sebelum lanjut belajar.' },
    { kata: 'belajar', kategori: 'aktivitas', weight: 0.9, arti: 'Berusaha memperoleh kepandaian atau ilmu pengetahuan baru.', penggunaan: 'AI ini bisa belajar ciri hewan dari pengguna.' },
    { kata: 'main', kategori: 'aktivitas', weight: 0.9, arti: 'Melakukan kegiatan untuk menyenangkan hati atau bermain game.', penggunaan: 'Ayo main tebak angka.' },

    // Kata Serius, Teknis & Akademik
    { kata: 'algoritma', kategori: 'teknis', weight: 1.1, arti: 'Urutan langkah logis yang sistematis untuk menyelesaikan masalah atau perhitungan.', penggunaan: 'Algoritma pencocokan kata membantu AI memahami maksud pengguna.' },
    { kata: 'database', kategori: 'teknis', weight: 1.1, arti: 'Kumpulan data terstruktur yang disimpan secara elektronik agar mudah diakses dan diperbarui.', penggunaan: 'IndexedDB dan Firebase berfungsi sebagai database.' },
    { kata: 'variabel', kategori: 'teknis', weight: 1.0, arti: 'Wadah bernama di dalam kode pemrograman untuk menyimpan nilai data.', penggunaan: 'Gunakan variabel let atau const di JavaScript.' },
    { kata: 'fungsi', kategori: 'teknis', weight: 1.0, arti: 'Blok kode mandiri yang dirancang untuk menjalankan tugas tertentu saat dipanggil.', penggunaan: 'Fungsi hitungSkor() menghitung total poin pemain.' },
    { kata: 'logika', kategori: 'serius', weight: 1.0, arti: 'Penalaran yang masuk akal dan sesuai dengan aturan berpikir yang benar.', penggunaan: 'Logika program harus diuji supaya tidak ada bug.' },
    { kata: 'analisis', kategori: 'serius', weight: 1.0, arti: 'Penyelidikan terhadap suatu peristiwa atau data untuk mengetahui keadaan sebenarnya.', penggunaan: 'Lakukan analisis terlebih dahulu sebelum mengambil keputusan.' },
    { kata: 'sistem', kategori: 'serius', weight: 1.0, arti: 'Perangkat unsur yang saling berkaitan secara teratur membentuk satu kesatuan.', penggunaan: 'Sistem memori lokal menyimpan fakta di browser.' },
    { kata: 'data', kategori: 'serius', weight: 1.0, arti: 'Keterangan atau bahan nyata yang dapat dijadikan dasar kajian dan kesimpulan.', penggunaan: 'Data pengguna tersimpan aman secara lokal.' },
    { kata: 'tujuan', kategori: 'serius', weight: 0.9, arti: 'Arah atau sasaran yang ingin dicapai dari suatu tindakan.', penggunaan: 'Tujuan utama proyek ini adalah asisten AI offline yang cerdas.' },
    { kata: 'solusi', kategori: 'serius', weight: 1.0, arti: 'Penyelesaian atau jalan keluar dari suatu permasalahan.', penggunaan: 'Menambah library kata adalah solusi agar AI tidak kaku.' },
    { kata: 'efisien', kategori: 'serius', weight: 1.0, arti: 'Tepat atau sesuai untuk mengerjakan sesuatu tanpa membuang waktu dan tenaga.', penggunaan: 'Kode yang ringan membuat aplikasi berjalan efisien di HP.' },
    { kata: 'struktur', kategori: 'serius', weight: 1.0, arti: 'Cara sesuatu disusun atau dibangun dari bagian-bagiannya.', penggunaan: 'Struktur folder proyek harus rapi.' },
    { kata: 'evolusi', kategori: 'serius', weight: 1.0, arti: 'Perubahan atau perkembangan secara berangsur-angsur menuju bentuk yang lebih kompleks.', penggunaan: 'Evolusi makhluk hidup berlangsung jutaan tahun.' },
    { kata: 'punah', kategori: 'serius', weight: 1.0, arti: 'Habis semua hingga tidak ada lagi sisanya atau lenyap dari muka bumi.', penggunaan: 'Dinosaurus seperti Trex sudah punah jutaan tahun lalu.' }
  ];

  const WORD_MAP = new Map(ENTRIES.map((e) => [e.kata, e]));

  function matchTokens(normalizedText, tokens = []) {
    const matches = [];
    const seen = new Set();
    for (const tok of tokens) {
      if (WORD_MAP.has(tok) && !seen.has(tok)) {
        seen.add(tok);
        matches.push(WORD_MAP.get(tok));
      }
    }
    return matches;
  }

  function findExactWord(word) {
    const key = String(word || '').toLowerCase().trim();
    return WORD_MAP.get(key) || null;
  }

  return {
    ENTRIES,
    matchTokens,
    findExactWord
  };
})();
