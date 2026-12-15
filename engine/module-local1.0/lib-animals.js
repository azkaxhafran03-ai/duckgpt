/**
 * ModuleLocal 1.0 — Library 2: Encyclopedia of Animals & Self-Learning Extinct Roster
 */

const LibAnimals = (() => {
  'use strict';

  // 52 Hewan populer lengkap dengan ciri-cirinya
  const KNOWN_ANIMALS = [
    { key: 'ayam', nama: 'Ayam', jenis: 'Unggas (Aves)', habitat: 'Darat / Peternakan', makanan: 'Omnivora (biji-bijian, cacing, serangga)', ciri: 'Memiliki paruh runcing, jengger merah di kepala, dua kaki bersisik dengan cakar, sayap pendek, dan berkokok atau berkotek.' },
    { key: 'bebek', nama: 'Bebek', jenis: 'Unggas Air (Aves)', habitat: 'Darat dan perairan tawar', makanan: 'Omnivora (tumbuhan air, siput, ikan kecil)', ciri: 'Memiliki paruh pipih lebar untuk menyaring makanan di lumpur, kaki berselaput untuk berenang, dan bulu berlapis minyak anti air.' },
    { key: 'angsa', nama: 'Angsa', jenis: 'Unggas Air (Aves)', habitat: 'Danau dan sungai', makanan: 'Herbivora (rumput dan tanaman air)', ciri: 'Berleher panjang melengkung, berbulu putih atau hitam bersih, paruh besar, dan kaki berselaput.' },
    { key: 'kucing', nama: 'Kucing', jenis: 'Mamalia', habitat: 'Darat / Pemukiman', makanan: 'Karnivora (ikan, daging)', ciri: 'Memiliki kumis panjang sebagai sensor, cakar tajam yang dapat ditarik masuk, penglihatan tajam di tempat gelap, dan mengeong.' },
    { key: 'anjing', nama: 'Anjing', jenis: 'Mamalia', habitat: 'Darat / Pemukiman', makanan: 'Karnivora / Omnivora', ciri: 'Memiliki indra penciuman dan pendengaran sangat tajam, gigi taring kuat, ekor yang sering dikibaskan, dan menggonggong.' },
    { key: 'harimau', nama: 'Harimau', jenis: 'Mamalia (Kucing Besar)', habitat: 'Hutan hujan dan padang rumput Asia', makanan: 'Karnivora (rusa, babi hutan)', ciri: 'Kucing terbesar di dunia dengan bulu oranye berbelang garis-garis hitam vertikal yang unik pada setiap individu.' },
    { key: 'singa', nama: 'Singa', jenis: 'Mamalia (Kucing Besar)', habitat: 'Sabana dan padang rumput Afrika', makanan: 'Karnivora (zebra, antelop)', ciri: 'Hidup berkelompok, pejantan dewasa memiliki surai bulu lebat di sekitar kepala dan leher, serta auman yang terdengar sangat jauh.' },
    { key: 'gajah', nama: 'Gajah', jenis: 'Mamalia Darat Terbesar', habitat: 'Hutan dan sabana Afrika serta Asia', makanan: 'Herbivora (rumput, daun, buah)', ciri: 'Memiliki belalai panjang serbaguna, dua gading gading panjang dari gigi seri, telinga lebar, dan kulit tebal berwarna abu-abu.' },
    { key: 'jerapah', nama: 'Jerapah', jenis: 'Mamalia', habitat: 'Sabana Afrika', makanan: 'Herbivora (daun akasia tinggi)', ciri: 'Hewan darat tertinggi dengan leher dan kaki sangat panjang, tanduk kecil tertutup kulit (ossicone), serta pola bercak cokelat di tubuhnya.' },
    { key: 'zebra', nama: 'Zebra', jenis: 'Mamalia', habitat: 'Padang rumput Afrika', makanan: 'Herbivora (rumput)', ciri: 'Mirip kuda namun seluruh tubuhnya dipenuhi pola garis belang hitam dan putih.' },
    { key: 'kuda', nama: 'Kuda', jenis: 'Mamalia', habitat: 'Padang rumput dan peternakan', makanan: 'Herbivora (rumput, jerami)', ciri: 'Memiliki empat kaki kuat berkuku tunggal untuk berlari cepat, surai rambut di leher, dan ekor berambut panjang.' },
    { key: 'sapi', nama: 'Sapi', jenis: 'Mamalia Ternak', habitat: 'Padang rumput dan peternakan', makanan: 'Herbivora (rumput)', ciri: 'Bertubuh besar, memiliki empat ruang lambung (ruminansia), sepasang tanduk melengkung, dan menghasilkan susu.' },
    { key: 'kambing', nama: 'Kambing', jenis: 'Mamalia Ternak', habitat: 'Perbukitan dan peternakan', makanan: 'Herbivora (dedaunan, rumput)', ciri: 'Memiliki janggut di dagu, sepasang tanduk kecil di kepala, ekor pendek terangkat, dan lincah memanjat tebing.' },
    { key: 'domba', nama: 'Domba', jenis: 'Mamalia Ternak', habitat: 'Padang rumput', makanan: 'Herbivora (rumput)', ciri: 'Tubuhnya ditutupi bulu wol tebal dan keriting yang dicukur untuk bahan pakaian.' },
    { key: 'kelinci', nama: 'Kelinci', jenis: 'Mamalia', habitat: 'Padang rumput dan liang tanah', makanan: 'Herbivora (wortel, sayuran, rumput)', ciri: 'Memiliki sepasang telinga panjang, gigi seri depan yang terus tumbuh, kaki belakang kuat untuk melompat, dan ekor bulat pendek.' },
    { key: 'tikus', nama: 'Tikus', jenis: 'Mamalia Pengerat', habitat: 'Liang tanah dan pemukiman', makanan: 'Omnivora', ciri: 'Bertubuh kecil, bermoncong runcing dengan kumis panjang, gigi pengerat tajam, dan ekor panjang tidak berbulu.' },
    { key: 'tupai', nama: 'Tupai', jenis: 'Mamalia', habitat: 'Pepohonan hutan', makanan: 'Omnivora (buah, serangga, biji)', ciri: 'Bertubuh lincah pemanjat pohon dengan ekor panjang berbulu lebat untuk menjaga keseimbangan saat melompat.' },
    { key: 'monyet', nama: 'Monyet', jenis: 'Primata', habitat: 'Hutan tropis', makanan: 'Omnivora (buah, daun, serangga)', ciri: 'Memiliki ekor panjang untuk keseimbangan, tangan dan kaki yang cekatan menggenggam dahan pohon, serta hidup berkelompok.' },
    { key: 'orangutan', nama: 'Orangutan', jenis: 'Kera Besar (Primata)', habitat: 'Hutan hujan Kalimantan dan Sumatra', makanan: 'Frugivora / Herbivora (buah-buahan, daun)', ciri: 'Memiliki rambut panjang berwarna cokelat kemerahan, lengan sangat panjang melebihi tinggi tubuhnya, dan tidak berekor.' },
    { key: 'gorila', nama: 'Gorila', jenis: 'Kera Besar (Primata)', habitat: 'Hutan Afrika Tengah', makanan: 'Herbivora (daun, batang, buah)', ciri: 'Primata terbesar dan terkuat dengan tubuh kekar berbulu hitam pekat dan tidak memiliki ekor.' },
    { key: 'simpanse', nama: 'Simpanse', jenis: 'Kera Besar (Primata)', habitat: 'Hutan dan sabana Afrika', makanan: 'Omnivora (buah, daun, serangga)', ciri: 'Sangat cerdas, mampu menggunakan ranting sebagai alat bantu, berbulu hitam, dan tidak berekor.' },
    { key: 'beruang', nama: 'Beruang', jenis: 'Mamalia', habitat: 'Hutan dan pegunungan', makanan: 'Omnivora (ikan, madu, buah, daging)', ciri: 'Bertubuh besar dan kekar, berbulu tebal, telinga bulat kecil, ekor sangat pendek, dan cakar besar.' },
    { key: 'panda', nama: 'Panda', jenis: 'Mamalia', habitat: 'Hutan bambu pegunungan Tiongkok', makanan: 'Herbivora (99% bambu)', ciri: 'Berbulu tebal dengan pola khas hitam di sekitar mata, telinga, dan bahu, serta putih di bagian tubuh lainnya.' },
    { key: 'serigala', nama: 'Serigala', jenis: 'Mamalia', habitat: 'Hutan, tundra, dan pegunungan', makanan: 'Karnivora', ciri: 'Berburu dalam kawanan terorganisir, berbulu tebal abu-abu atau putih, moncong panjang, dan melolong untuk berkomunikasi.' },
    { key: 'rubah', nama: 'Rubah', jenis: 'Mamalia', habitat: 'Hutan dan padang rumput', makanan: 'Omnivora (hewan kecil, buah)', ciri: 'Bertubuh ramping, telinga segitiga tegak, moncong runcing, dan ekor sangat lebat.' },
    { key: 'rusa', nama: 'Rusa', jenis: 'Mamalia', habitat: 'Hutan dan padang rumput', makanan: 'Herbivora (rumput, pucuk daun)', ciri: 'Pejantan memiliki tanduk bercabang (ranggah) yang dapat tanggal dan tumbuh kembali setiap tahun, serta kaki ramping pelari cepat.' },
    { key: 'kanguru', nama: 'Kanguru', jenis: 'Mamalia Berkantung (Marsupial)', habitat: 'Padang rumput Australia', makanan: 'Herbivora (rumput)', ciri: 'Memiliki kantung di perut betina untuk membesarkan anak, kaki belakang besar untuk melompat jauh, dan ekor berotot sebagai penopang.' },
    { key: 'koala', nama: 'Koala', jenis: 'Mamalia Berkantung (Marsupial)', habitat: 'Hutan eukaliptus Australia', makanan: 'Herbivora (daun eukaliptus)', ciri: 'Berbulu abu-abu lembut, hidung besar berwarna hitam, tidak berekor, dan tidur hingga 18-20 jam sehari di atas pohon.' },
    { key: 'buaya', nama: 'Buaya', jenis: 'Reptil', habitat: 'Sungai, rawa, dan muara', makanan: 'Karnivora (ikan, mamalia, unggas)', ciri: 'Reptil besar berkulit sisik keras berlapis pelat tulang, moncong panjang bergigi tajam, dan ekor pipih kuat untuk berenang.' },
    { key: 'ular', nama: 'Ular', jenis: 'Reptil', habitat: 'Darat, pohon, dan perairan', makanan: 'Karnivora (tikus, katak, burung)', ciri: 'Bertubuh panjang silindris tanpa kaki, bergerak melata, kulit bersisik yang berganti secara berkala, dan beberapa jenis berbisa.' },
    { key: 'komodo', nama: 'Komodo', jenis: 'Reptil (Kadal Terbesar)', habitat: 'Pulau Komodo dan sekitarnya di NTT', makanan: 'Karnivora', ciri: 'Kadal terbesar di dunia dengan kulit bersisik kasar abu-abu kecokelatan, lidah kuning bercabang, dan air liur beracun.' },
    { key: 'kura-kura', nama: 'Kura-kura', jenis: 'Reptil', habitat: 'Darat dan air tawar', makanan: 'Herbivora / Omnivora', ciri: 'Memiliki cangkang keras (karapas dan plastron) tempat menyembunyikan kepala dan keempat kakinya saat terancam.' },
    { key: 'penyu', nama: 'Penyu', jenis: 'Reptil Laut', habitat: 'Lautan tropis dan subtropis', makanan: 'Omnivora (ubur-ubur, lamun, spons)', ciri: 'Memiliki tempurung pipih aerodinamis dan keempat kaki berbentuk sirip dayung untuk berenang jarak jauh di laut.' },
    { key: 'cicak', nama: 'Cicak', jenis: 'Reptil', habitat: 'Dinding rumah dan pepohonan', makanan: 'Karnivora (nyamuk, serangga kecil)', ciri: 'Memiliki bantalan perekat halus di telapak kaki untuk merayap di dinding dan mampu memutuskan ekornya (autotomi).' },
    { key: 'katak', nama: 'Katak', jenis: 'Amfibi', habitat: 'Rawa, kolam, dan hutan lembap', makanan: 'Karnivora (serangga)', ciri: 'Hidup di dua alam, kulit licin dan lembap tanpa sisik, kaki belakang panjang berselaput untuk melompat dan berenang.' },
    { key: 'hiu', nama: 'Hiu', jenis: 'Ikan Bertulang Rawan', habitat: 'Lautan seluruh dunia', makanan: 'Karnivora (ikan, anjing laut)', ciri: 'Rangka tersusun dari tulang rawan, memiliki 5 hingga 7 celah insang di samping kepala, dan deretan gigi tajam yang terus berganti.' },
    { key: 'paus', nama: 'Paus', jenis: 'Mamalia Laut', habitat: 'Samudra', makanan: 'Karnivora (krill, plankton, ikan)', ciri: 'Hewan terbesar di bumi, bernapas menggunakan paru-paru melalui lubang sembur di atas kepala, dan melahirkan serta menyusui anaknya.' },
    { key: 'lumba-lumba', nama: 'Lumba-lumba', jenis: 'Mamalia Laut', habitat: 'Lautan dan beberapa sungai besar', makanan: 'Karnivora (ikan, cumi-cumi)', ciri: 'Mamalia laut sangat cerdas yang berkomunikasi dan bernavigasi menggunakan gelombang suara (ekolokasi).' },
    { key: 'pari', nama: 'Ikan Pari', jenis: 'Ikan Bertulang Rawan', habitat: 'Dasar laut dangkal hingga samudra', makanan: 'Karnivora (kerang, udang, ikan kecil)', ciri: 'Bertubuh pipih melebar menyerupai layang-layang dengan sirip dada menyatu di kepala dan ekor panjang menyerupai cambuk.' },
    { key: 'gurita', nama: 'Gurita', jenis: 'Moluska (Cephalopoda)', habitat: 'Terumbu karang dan dasar laut', makanan: 'Karnivora (kepiting, kerang)', ciri: 'Bertubuh lunak tanpa tulang belakang, memiliki delapan lengan dengan alat pengisap, tiga jantung, dan menyemprotkan tinta hitam saat terancam.' },
    { key: 'cumi-cumi', nama: 'Cumi-cumi', jenis: 'Moluska (Cephalopoda)', habitat: 'Lautan', makanan: 'Karnivora (ikan kecil, udang)', ciri: 'Memiliki delapan lengan dan dua tentakel panjang, sirip segitiga di ujung mantel, serta kantung tinta untuk pertahanan diri.' },
    { key: 'kepiting', nama: 'Kepiting', jenis: 'Krustasea', habitat: 'Pantai, bakau, dan dasar laut', makanan: 'Omnivora', ciri: 'Memiliki cangkang luar keras (eksoskeleton), sepuluh kaki dengan sepasang capit besar di depan, dan berjalan menyamping.' },
    { key: 'udang', nama: 'Udang', jenis: 'Krustasea', habitat: 'Laut, sungai, dan tambak', makanan: 'Omnivora (plankton, detritus)', ciri: 'Bertubuh beruas-ruas dengan kulit tipis transparan atau kemerahan, antena panjang, dan berenang mundur dengan mengibaskan ekor.' },
    { key: 'elang', nama: 'Elang', jenis: 'Burung Pemangsa (Aves)', habitat: 'Pegunungan, hutan, dan pesisir', makanan: 'Karnivora (ikan, ular, mamalia kecil)', ciri: 'Memiliki penglihatan sangat tajam dari ketinggian, paruh bengkok tajam untuk merobek daging, dan cakar kuat melengkung.' },
    { key: 'burung hantu', nama: 'Burung Hantu', jenis: 'Burung Pemangsa Nokturnal', habitat: 'Hutan dan pepohonan', makanan: 'Karnivora (tikus, serangga)', ciri: 'Aktif berburu di malam hari, wajah bulat dengan mata besar menghadap ke depan, leher dapat berputar hingga 270 derajat, dan terbang tanpa suara.' },
    { key: 'merpati', nama: 'Merpati', jenis: 'Burung (Aves)', habitat: 'Perkotaan dan hutan terbuka', makanan: 'Herbivora (biji-bijian)', ciri: 'Bertubuh gempal dengan leher pendek, mampu mengenali arah pulang dari jarak jauh, dan bersuara mendekur.' },
    { key: 'penguin', nama: 'Penguin', jenis: 'Burung Tidak Terbang (Aves)', habitat: 'Belahan bumi selatan dan Antarktika', makanan: 'Karnivora (ikan, krill, cumi)', ciri: 'Sayapnya berevolusi menjadi sirip untuk menyelam cepat di air dingin, berbulu hitam-putih rapat kedap air, dan berjalan tegak.' },
    { key: 'burung unta', nama: 'Burung Unta', jenis: 'Burung Tidak Terbang Terbesar', habitat: 'Sabana dan gurun Afrika', makanan: 'Omnivora (tumbuhan, biji, serangga)', ciri: 'Burung terbesar dan terberat di dunia, leher dan kaki panjang tidak berbulu, serta pelari darat tercepat di antara burung.' },
    { key: 'lebah', nama: 'Lebah', jenis: 'Serangga (Insekta)', habitat: 'Sarang di pepohonan dan padang bunga', makanan: 'Herbivora (nektar dan serbuk sari)', ciri: 'Hidup berkoloni dengan ratu dan pekerja, tubuh berbelang kuning-hitam, menghasilkan madu, dan memiliki sengat pertahanan.' },
    { key: 'kupu-kupu', nama: 'Kupu-kupu', jenis: 'Serangga (Insekta)', habitat: 'Taman, hutan, dan padang bunga', makanan: 'Herbivora (nektar bunga)', ciri: 'Mengalami metamorfosis sempurna dari ulat menjadi kepompong, memiliki dua pasang sayap lebar bersisik warna-warni, dan belalai pengisap nektar.' },
    { key: 'semut', nama: 'Semut', jenis: 'Serangga (Insekta)', habitat: 'Sarang tanah dan pepohonan', makanan: 'Omnivora', ciri: 'Hidup dalam koloni sosial teratur, memiliki sepasang antena siku, pinggang ramping, dan mampu mengangkat beban puluhan kali berat tubuhnya.' },
    { key: 'laba-laba', nama: 'Laba-laba', jenis: 'Arakhnida (Bukan Serangga)', habitat: 'Pepohonan, semak, dan sudut bangunan', makanan: 'Karnivora (serangga)', ciri: 'Memiliki delapan kaki (empat pasang), tubuh terbagi dua bagian tanpa antena maupun sayap, dan menghasilkan benang jaring sutra.' }
  ];

  // Hewan punah: cukup namanya saja agar AI bisa meminta diajari ciri-cirinya
  const EXTINCT_NAMES = [
    'Trex',
    'Tyrannosaurus Rex',
    'Triceratops',
    'Velociraptor',
    'Stegosaurus',
    'Brachiosaurus',
    'Spinosaurus',
    'Pterodactyl',
    'Ankylosaurus',
    'Megalodon',
    'Mammoth',
    'Dodo',
    'Smilodon',
    'Harimau Tasmania'
  ];

  const ANIMAL_REGISTRY = new Map();

  for (const a of KNOWN_ANIMALS) {
    ANIMAL_REGISTRY.set(a.key, { ...a });
  }

  for (const name of EXTINCT_NAMES) {
    const key = name.toLowerCase();
    if (!ANIMAL_REGISTRY.has(key)) {
      ANIMAL_REGISTRY.set(key, {
        key,
        nama: name,
        jenis: 'Hewan Punah / Prasejarah',
        habitat: '',
        makanan: '',
        ciri: ''
      });
    }
  }

  // Alias singkat agar "t-rex" atau "tyrannosaurus" tetap merujuk ke Trex
  function resolveKey(rawWord) {
    const clean = rawWord.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim();
    if (clean === 't-rex' || clean === 'tyrannosaurus') return 'trex';
    return clean;
  }

  function findInText(normalizedText, tokens = []) {
    const lower = normalizedText.toLowerCase();
    const results = [];
    const seen = new Set();

    // Cek kecocokan multi-kata dulu (misal "burung hantu", "burung unta", "harimau tasmania")
    for (const [key, entry] of ANIMAL_REGISTRY.entries()) {
      if (lower.includes(key) && !seen.has(entry.key)) {
        seen.add(entry.key);
        results.push(entry);
      }
    }

    // Cek per token + alias t-rex
    for (const tok of tokens) {
      const k = resolveKey(tok);
      if (ANIMAL_REGISTRY.has(k) && !seen.has(k)) {
        seen.add(k);
        results.push(ANIMAL_REGISTRY.get(k));
      }
    }

    return results;
  }

  function updateAnimalTraits(animalKey, animalName, newCiri) {
    const k = resolveKey(animalKey || animalName);
    const existing = ANIMAL_REGISTRY.get(k);
    if (existing) {
      existing.ciri = newCiri;
      ANIMAL_REGISTRY.set(k, existing);
      return existing;
    }
    const created = {
      key: k,
      nama: animalName,
      jenis: 'Hewan Terdaftar',
      habitat: '',
      makanan: '',
      ciri: newCiri
    };
    ANIMAL_REGISTRY.set(k, created);
    return created;
  }

  return {
    KNOWN_ANIMALS,
    EXTINCT_NAMES,
    findInText,
    updateAnimalTraits
  };
})();
