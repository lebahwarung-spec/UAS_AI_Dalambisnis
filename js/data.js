/* BrickLoop — katalog set, konstanta, dan data demo awal */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});

  BL.FEE_RATE = 0.05;
  BL.LATE_FEE_PER_DAY = 25000;

  BL.CONDITIONS = {
    baru_segel: { label: 'Baru, masih tersegel', short: 'Tersegel', factor: 1.15 },
    seperti_baru: { label: 'Seperti baru (pernah dirakit)', short: 'Seperti baru', factor: 0.85 },
    bekas_baik: { label: 'Bekas, kondisi baik', short: 'Bekas baik', factor: 0.68 },
    ada_kekurangan: { label: 'Ada bagian hilang / perlu perbaikan', short: 'Ada kekurangan', factor: 0.42 }
  };

  BL.TYPES = {
    jual: { label: 'Dijual', plural: 'Jual', icon: 'cart' },
    tukar: { label: 'Ditukar', plural: 'Tukar', icon: 'swap' },
    sewa: { label: 'Disewakan', plural: 'Sewa', icon: 'calendar' },
    donasi: { label: 'Donasi', plural: 'Donasi', icon: 'gift' }
  };

  BL.THEMES = ['Star Wars', 'Icons', 'Ideas', 'Creator', 'Technic', 'City', 'Marvel', 'DC'];
  BL.CUSTOM_THEMES = BL.THEMES.concat(['Friends', 'Lainnya']);

  /* Koordinat pusat kota (dipakai rekomendasi berbasis lokasi & peta) */
  BL.CITY_COORDS = {
    'Denpasar': { lat: -8.6705, lng: 115.2126 },
    'Sanur': { lat: -8.6900, lng: 115.2600 },
    'Kuta': { lat: -8.7230, lng: 115.1710 },
    'Badung': { lat: -8.5810, lng: 115.1770 },
    'Gianyar': { lat: -8.5440, lng: 115.3260 },
    'Ubud': { lat: -8.5069, lng: 115.2625 },
    'Tabanan': { lat: -8.5390, lng: 115.1250 },
    'Singaraja': { lat: -8.1120, lng: 115.0880 }
  };

  BL.COURIERS = [
    { id: 'jne-reg', name: 'JNE Reguler', eta: '2–4 hari', cost: 20000 },
    { id: 'jnt', name: 'J&T Express', eta: '2–4 hari', cost: 18000 },
    { id: 'sicepat', name: 'SiCepat BEST', eta: '1–2 hari', cost: 26000 },
    { id: 'pickup', name: 'Ambil sendiri di Denpasar', eta: 'Sesuai kesepakatan', cost: 0 }
  ];

  BL.PAYMENTS = [
    { id: 'va', name: 'Transfer Virtual Account', note: 'BCA / Mandiri / BNI — simulasi' },
    { id: 'ewallet', name: 'E-wallet', note: 'GoPay / OVO / DANA — simulasi' },
    { id: 'qris', name: 'QRIS', note: 'Pindai kode — simulasi' }
  ];

  BL.REPORT_REASONS = [
    'Barang tidak sesuai deskripsi',
    'Dugaan penipuan atau permintaan di luar platform',
    'Barang palsu atau bukan set asli',
    'Foto atau konten tidak pantas',
    'Lainnya'
  ];

  BL.INSTITUTIONS = [
    { id: 'panti-sejahtera', name: 'Panti Asuhan Sejahtera Denpasar', city: 'Denpasar', need: 'Mainan edukasi untuk 40 anak usia 5–12 tahun' },
    { id: 'sd-sanur', name: 'SD Negeri 2 Sanur', city: 'Denpasar', need: 'Alat peraga dan klub balok kreatif' },
    { id: 'perpus-blahbatuh', name: 'Perpustakaan Desa Blahbatuh', city: 'Gianyar', need: 'Pojok bermain untuk anak-anak desa' },
    { id: 'komunitas-gianyar', name: 'Komunitas Mainan Edukasi Gianyar', city: 'Gianyar', need: 'Pinjaman set untuk kegiatan mingguan' }
  ];

  BL.BUILD_IDEAS = [
    { id: 'rumah-pohon', name: 'Rumah Pohon Mini', desc: 'Rumah kecil di atas dahan dengan tangga dan jembatan gantung.', pieces: 350, traits: ['tanaman', 'rumah'] },
    { id: 'kendaraan-antariksa', name: 'Kendaraan Antariksa', desc: 'Pesawat penjelajah dengan kokpit kaca dan lengan robot.', pieces: 300, traits: ['kaca', 'aksesori'] },
    { id: 'mobil-balap', name: 'Mobil Balap Teknis', desc: 'Mobil berlapis panel dengan gardan, roda besar, dan sayap belakang.', pieces: 450, traits: ['teknis', 'roda', 'kendaraan'] },
    { id: 'kota-pelabuhan', name: 'Kota Pelabuhan', desc: 'Dermaga, kios, dan kendaraan pengangkut barang.', pieces: 600, traits: ['kota', 'kaca', 'kendaraan'] },
    { id: 'kantor-pos', name: 'Kantor Pos Mini', desc: 'Loket, rak paket, dan petugas yang siap melayani.', pieces: 250, traits: ['rumah', 'aksesori', 'minifigur'] },
    { id: 'menara-jam', name: 'Menara Jam', desc: 'Menara tinggi dengan jendela kaca dan puncak runcing.', pieces: 500, traits: ['arsitektur', 'kaca'] },
    { id: 'taman-kupu', name: 'Taman Kupu-kupu', desc: 'Kebun penuh daun dan bunga dengan kupu-kupu warna-warni.', pieces: 200, traits: ['tanaman', 'aksesori'] },
    { id: 'truk-pemadam', name: 'Truk Pemadam Kebakaran', desc: 'Truk panjang dengan tangga, selang, dan lampu berkedip.', pieces: 320, traits: ['roda', 'kendaraan', 'kaca'] }
  ];

  function parts(list) {
    return list.map(function (p) { return { name: p[0], qty: p[1] }; });
  }

  BL.SETS = [
    {
      id: '75257', number: '75257', name: 'Millennium Falcon', theme: 'Star Wars', year: 2019, ageMin: 9, pieces: 1353, rrp: 2199000, photo: 'assets/sets/75257.jpg',
      traits: ['kaca', 'minifigur', 'aksesori', 'kendaraan'],
      parts: parts([['Balok 2x4', 110], ['Balok 1x2', 210], ['Balok 1x4', 96], ['Balok 2x2', 122], ['Pelat 2x4', 170], ['Pelat 1x2', 190], ['Pelat 1x4', 85], ['Pelat 1x6', 52], ['Balok miring 2x2', 68], ['Kaca transparan', 46], ['Panel & kerucut', 74], ['Minifigur & aksesori', 130]])
    },
    {
      id: '10281', number: '10281', name: 'Bonsai Tree', theme: 'Icons', year: 2021, ageMin: 18, pieces: 878, rrp: 799000, photo: 'assets/sets/10281.jpg',
      traits: ['tanaman', 'aksesori', 'kaca'],
      parts: parts([['Balok 1x2', 180], ['Balok 1x1', 120], ['Balok 2x2', 90], ['Pelat 1x2', 110], ['Pelat 1x4', 60], ['Pelat bulat 1x1', 140], ['Daun & bunga', 82], ['Pot & alas', 46], ['Aksesori kerikil', 50]])
    },
    {
      id: '21318', number: '21318', name: 'Tree House', theme: 'Ideas', year: 2019, ageMin: 16, pieces: 3036, rrp: 3499000, photo: 'assets/sets/21318.jpg',
      traits: ['tanaman', 'kaca', 'minifigur', 'aksesori', 'rumah'],
      parts: parts([['Balok 2x4', 300], ['Balok 1x2', 520], ['Balok 1x4', 210], ['Balok 2x2', 280], ['Pelat 2x4', 320], ['Pelat 1x2', 380], ['Pelat 1x4', 180], ['Pelat 1x6', 120], ['Balok miring 2x2', 150], ['Daun & ranting', 330], ['Kaca transparan', 66], ['Minifigur & aksesori', 180]])
    },
    {
      id: '31139', number: '31139', name: 'Cozy House', theme: 'Creator', year: 2023, ageMin: 8, pieces: 808, rrp: 899000, photo: 'assets/sets/31139.jpg',
      traits: ['rumah', 'tanaman', 'minifigur', 'aksesori'],
      parts: parts([['Balok 2x4', 90], ['Balok 1x2', 160], ['Balok 1x4', 70], ['Balok 2x2', 80], ['Pelat 2x4', 70], ['Pelat 1x2', 120], ['Pelat 1x4', 44], ['Balok miring 2x2', 34], ['Kaca transparan', 24], ['Atap & cerobong', 30], ['Aksesori & furnitur', 62], ['Minifigur & hewan', 24]])
    },
    {
      id: '42115', number: '42115', name: 'Lamborghini Sián FKP 37', theme: 'Technic', year: 2020, ageMin: 18, pieces: 3696, rrp: 5999000, photo: 'assets/sets/42115.jpg',
      traits: ['teknis', 'roda', 'kendaraan'],
      parts: parts([['Pin & konektor', 780], ['Beam 1x2', 420], ['Beam 1x4', 260], ['Beam 1x6', 180], ['Beam 1x9', 120], ['Panel bodi', 240], ['Roda & ban', 60], ['Gear & gardan', 310], ['Pelat & lantai', 520], ['Mesin & piston', 290], ['Interior & setir', 210], ['Stiker & aksesori', 126], ['Sasis & rangka', 180]])
    },
    {
      id: '60380', number: '60380', name: 'Downtown', theme: 'City', year: 2023, ageMin: 8, pieces: 2010, rrp: 2999000, photo: 'assets/sets/60380.jpg',
      traits: ['kota', 'kaca', 'minifigur', 'aksesori', 'rumah'],
      parts: parts([['Balok 2x4', 210], ['Balok 1x2', 380], ['Balok 1x4', 150], ['Balok 2x2', 190], ['Pelat 2x4', 190], ['Pelat 1x2', 240], ['Pelat 1x4', 120], ['Pelat 1x6', 80], ['Balok miring 2x2', 100], ['Kaca transparan', 90], ['Panel & pintu', 80], ['Atap & tangga', 60], ['Minifigur & aksesori', 120]])
    },
    {
      id: '21327', number: '21327', name: 'Typewriter', theme: 'Ideas', year: 2021, ageMin: 18, pieces: 2079, rrp: 2499000, photo: 'assets/sets/21327.jpg',
      traits: ['teknis', 'aksesori', 'kantor'],
      parts: parts([['Balok 1x1', 300], ['Balok 1x2', 420], ['Balok 2x2', 160], ['Pelat 1x1', 240], ['Pelat 1x2', 260], ['Pelat 1x4', 90], ['Pelat bulat 1x1', 130], ['Gear & tuas', 110], ['Kertas & rol', 60], ['Tombol & aksesori', 145], ['Bingkai & casing', 164]])
    },
    {
      id: '10307', number: '10307', name: 'Eiffel Tower', theme: 'Icons', year: 2022, ageMin: 18, pieces: 10001, rrp: 10999000, photo: 'assets/sets/10307.jpg',
      traits: ['arsitektur', 'kota', 'aksesori'],
      parts: parts([['Balok 1x2', 1900], ['Balok 1x4', 820], ['Balok 2x4', 700], ['Balok 2x2', 640], ['Pelat 1x2', 1500], ['Pelat 1x4', 760], ['Pelat 2x4', 540], ['Pelat 1x6', 420], ['Pelat 1x8', 280], ['Pelat 2x8', 200], ['Balok miring 2x2', 380], ['Tiang & menara', 520], ['Panel & tangga', 340], ['Puncak & aksesori', 441], ['Alas & lanskap', 560]])
    },
    {
      id: '76178', number: '76178', name: 'Daily Bugle', theme: 'Marvel', year: 2021, ageMin: 18, pieces: 3772, rrp: 4799000, photo: 'assets/sets/76178.jpg',
      traits: ['kota', 'kaca', 'minifigur', 'aksesori'],
      parts: parts([['Balok 2x4', 380], ['Balok 1x2', 700], ['Balok 1x4', 260], ['Balok 2x2', 330], ['Pelat 2x4', 340], ['Pelat 1x2', 430], ['Pelat 1x4', 190], ['Pelat 1x6', 120], ['Balok miring 2x2', 130], ['Kaca transparan', 190], ['Panel & pintu', 110], ['Minifigur & aksesori', 322], ['Tanda & dekorasi', 270]])
    },
    {
      id: '60197', number: '60197', name: 'Passenger Train', theme: 'City', year: 2018, ageMin: 6, pieces: 677, rrp: 1699000, photo: 'assets/sets/60197.jpg',
      traits: ['roda', 'kendaraan', 'teknis', 'minifigur'],
      parts: parts([['Balok 1x2', 130], ['Balok 1x4', 40], ['Balok 2x4', 50], ['Pelat 1x2', 90], ['Pelat 2x4', 60], ['Pelat 1x6', 40], ['Kaca transparan', 50], ['Roda & bogie', 42], ['Rel & aksesori', 70], ['Interior & kursi', 45], ['Minifigur & aksesori', 60]])
    },
    {
      id: '76240', number: '76240', name: 'Batmobile Tumbler', theme: 'DC', year: 2021, ageMin: 18, pieces: 2049, rrp: 3999000, photo: 'assets/sets/76240.jpg',
      traits: ['teknis', 'roda', 'kendaraan', 'kaca'],
      parts: parts([['Balok 2x4', 180], ['Balok 1x2', 300], ['Balok 1x4', 110], ['Balok 2x2', 150], ['Pelat 2x4', 200], ['Pelat 1x2', 260], ['Pelat 1x4', 120], ['Pelat 1x6', 70], ['Balok miring 2x2', 130], ['Kaca transparan', 40], ['Roda & ban', 62], ['Panel bodi', 140], ['Interior & aksesori', 147], ['Stiker & dekorasi', 140]])
    },
    {
      id: '21338', number: '21338', name: 'A-Frame Cabin', theme: 'Ideas', year: 2023, ageMin: 18, pieces: 2082, rrp: 2799000, photo: 'assets/sets/21338.jpg',
      traits: ['rumah', 'tanaman', 'aksesori', 'minifigur'],
      parts: parts([['Balok 2x4', 160], ['Balok 1x2', 330], ['Balok 1x4', 130], ['Balok 2x2', 150], ['Pelat 2x4', 180], ['Pelat 1x2', 230], ['Pelat 1x4', 110], ['Pelat 1x6', 70], ['Balok miring 2x2', 160], ['Kaca transparan', 50], ['Kayu & atap', 180], ['Daun & tanaman', 132], ['Furnitur & aksesori', 150], ['Minifigur & hewan', 50]])
    }
  ];

  /* ---------- Seed builder ---------- */
  BL.buildSeed = function (U) {
    const now = new Date();
    const day = function (n) { return U.daysAgo(n); };
    const ahead = function (n) { return U.daysAhead(n); };

    function mkUser(id, name, email, password, role, city, phone, bio, org) {
      const salt = U.makeSalt();
      return {
        id: id, name: name, email: email, salt: salt, passwordHash: U.hashPassword(password, salt),
        role: role || 'user', city: city || 'Denpasar', phone: phone || '', bio: bio || '', org: org || '',
        blocked: false, createdAt: day(60)
      };
    }

    const users = [
      mkUser('u_admin', 'Raka Pratama', 'admin@brickloop.id', 'admin123', 'admin', 'Denpasar', '081200000001', 'Admin komunitas BrickLoop.', 'BrickLoop'),
      mkUser('u_sinta', 'Sinta Wijaya', 'sinta@example.com', 'demo1234', 'user', 'Denpasar', '081236781122', 'Ibu dua anak di Renon. Rajin merapikan kotak mainan tiap semester.', ''),
      mkUser('u_budi', 'Budi Santoso', 'budi@example.com', 'demo1234', 'user', 'Denpasar', '081338990044', 'Hobis set Technic dan City. Suka menukar set untuk variasi rak.', ''),
      mkUser('u_ayu', 'Ayu Lestari', 'ayu@example.com', 'demo1234', 'user', 'Denpasar', '081917552210', 'Kolektor set Icons dan Ideas. Menyewakan beberapa set besar.', ''),
      mkUser('u_guru', 'Made Rai', 'guru@example.com', 'demo1234', 'user', 'Denpasar', '081246100255', 'Guru di SD Negeri 2 Sanur, mengelola klub balok kreatif.', 'SD Negeri 2 Sanur')
    ];

    /* Daftar klaim kelengkapan: salin daftar resmi lalu kurangi beberapa kelompok */
    function claimsFor(setId, reduce) {
      const set = BL.SETS.find(function (s) { return s.id === setId; });
      return set.parts.map(function (p) {
        let qty = p.qty;
        if (reduce && reduce[p.name] != null) qty = reduce[p.name];
        return { name: p.name, qty: qty };
      });
    }

    let lc = 0;
    function mkListing(o) {
      lc += 10;
      return {
        id: o.id || ('l' + lc),
        code: 'BL-L' + (1000 + lc),
        setId: o.setId, title: o.title || '', type: o.type,
        sellerId: o.sellerId, price: o.price || 0, rentPerDay: o.rentPerDay || 0, deposit: o.deposit || 0,
        condition: o.condition, claims: claimsFor(o.setId, o.reduce || {}),
        description: o.description || '', city: o.city || 'Denpasar', photos: o.photos || [],
        status: o.status || 'active', views: o.views || (24 + (lc * 7) % 90), createdAt: o.createdAt || day(1),
        rejectionReason: o.rejectionReason || '', hideReason: o.hideReason || '', soldTo: o.soldTo || '', soldAt: o.soldAt || ''
      };
    }

    const listings = [
      mkListing({ id: 'l_falcon', setId: '75257', type: 'jual', sellerId: 'u_sinta', price: 1650000, condition: 'bekas_baik',
        reduce: { 'Kaca transparan': 42, 'Minifigur & aksesori': 128 }, createdAt: day(2), views: 132,
        description: 'Dirakit sekali lalu dipajang di lemari kaca, jadi tidak banyak bermain. Semua minifigur lengkap dengan senjata dan kapsulnya. Kaca kokpit ada 4 yang hilang, sudah diganti kaca bening polos. Bisa COD di Renon atau kirim kurir.' }),
      mkListing({ id: 'l_bonsai', setId: '10281', type: 'jual', sellerId: 'u_ayu', price: 520000, condition: 'seperti_baru',
        createdAt: day(3), views: 98,
        description: 'Versi hijau klasik. Sudah dibongkar rapi dan dimasukkan ke kantong zip per kelompok balok. Instruksi buku ada, kotak luar sedikit lecet.' }),
      mkListing({ id: 'l_cozy', setId: '31139', type: 'tukar', sellerId: 'u_budi', condition: 'bekas_baik',
        reduce: { 'Kaca transparan': 20 }, createdAt: day(1), views: 74,
        description: 'Mau ditukar dengan set City atau Ideas apa saja yang ukurannya kira-kira setara. Cozy House bisa jadi 3 model; instruksi model utama saja yang tersimpan. Ada 4 kaca jendela yang hilang.' }),
      mkListing({ id: 'l_cabin', setId: '21338', type: 'tukar', sellerId: 'u_sinta', condition: 'seperti_baru',
        createdAt: day(5), views: 156,
        description: 'A-Frame Cabin lengkap 100%. Ditukar dengan set Ideas lain (idealnya Tree House atau Typewriter) atau Technic besar. Bisa tambah uang tunai kalau nilainya berbeda.' }),
      mkListing({ id: 'l_sian', setId: '42115', type: 'sewa', sellerId: 'u_ayu', rentPerDay: 145000, deposit: 750000, condition: 'seperti_baru',
        createdAt: day(4), views: 210,
        description: 'Set sewa untuk pajangan pameran atau proyek foto. Sudah dihitung ulang lengkap 3.696 bagian. Harap kembalikan dalam keadaan dirakit atau dibongkar rapi per kantong. Deposit dikembalikan setelah pemilik memeriksa.' }),
      mkListing({ id: 'l_eiffel', setId: '10307', type: 'sewa', sellerId: 'u_budi', rentPerDay: 190000, deposit: 1000000, condition: 'bekas_baik',
        reduce: { 'Panel & tangga': 332, 'Puncak & aksesori': 436 }, createdAt: day(6), views: 188,
        description: 'Eiffel Tower setinggi 149 cm, cocok untuk dekorasi kafe atau acara sekolah. Ada 13 bagian kecil yang tidak ditemukan saat pengecekan akhir. Pengiriman wajib pakai kargo kayu atau ambil sendiri di Denpasar.' }),
      mkListing({ id: 'l_train', setId: '60197', type: 'donasi', sellerId: 'u_ayu', condition: 'bekas_baik',
        reduce: { 'Rel & aksesori': 60, 'Minifigur & aksesori': 56 }, createdAt: day(2), views: 121,
        description: 'DONASI untuk sekolah, panti, atau komunitas anak. Kereta sudah tidak punya remote dan relnya kurang 10 potong, tapi gerbong dan figurnya masih bisa dimainkan. Diutamakan yang bisa ambil sendiri di Denpasar.' }),
      mkListing({ id: 'l_typewriter', setId: '21327', type: 'jual', sellerId: 'u_sinta', price: 1850000, condition: 'seperti_baru',
        createdAt: day(7), views: 143,
        description: 'Typewriter lengkap dengan kotak dan buku instruksi. Tombol-tombol sudah dicek berfungsi. Dijual karena mau ganti koleksi.' }),
      mkListing({ id: 'l_bugle', setId: '76178', type: 'jual', sellerId: 'u_budi', price: 3150000, condition: 'bekas_baik',
        reduce: { 'Kaca transparan': 180, 'Minifigur & aksesori': 310 }, createdAt: day(8), views: 167,
        description: 'Daily Bugle hampir lengkap. Kurang 10 kaca jendela dan 12 aksesori kecil (daftar lengkap ada di tabel kelengkapan). Semua minifigur utama ada.' }),
      mkListing({ id: 'l_downtown_tukar', setId: '60380', type: 'tukar', sellerId: 'u_ayu', condition: 'seperti_baru',
        reduce: { 'Kaca transparan': 88 }, createdAt: day(3), views: 89,
        description: 'Downtown lengkap 2.008 dari 2.010 bagian. Ingin tukar dengan set Icons atau Ideas. Kondisi mulus, tidak ada stiker terkelupas.' }),
      mkListing({ id: 'l_tumbler', setId: '76240', type: 'jual', sellerId: 'u_sinta', price: 2450000, condition: 'ada_kekurangan',
        reduce: { 'Panel bodi': 100, 'Stiker & dekorasi': 90, 'Kaca transparan': 30, 'Roda & ban': 60, 'Interior & aksesori': 100 }, createdAt: day(4), views: 112,
        description: 'Batmobile Tumbler dijual murah karena beberapa panel bodi dan stiker sudah terpakai untuk proyek lain. Rangka utama, mesin, dan 4 ban masih lengkap. Cocok untuk yang mau custom atau spare part.' }),
      mkListing({ id: 'l_bonsai_donasi', setId: '31139', type: 'donasi', sellerId: 'u_budi', condition: 'bekas_baik',
        reduce: { 'Minifigur & hewan': 20 }, createdAt: day(9), views: 77,
        description: 'Disumbangkan untuk panti atau perpustakaan. Cozy House kurang beberapa aksesori kecil dan 4 figur/hewan, tapi balok utamanya lengkap.' }),
      /* Riwayat terjual (untuk ulasan & dampak) */
      mkListing({ id: 'l_sold_bonsai', setId: '10281', type: 'jual', sellerId: 'u_ayu', price: 540000, condition: 'seperti_baru', status: 'terjual', createdAt: day(21), soldTo: 'u_budi', soldAt: day(19), description: 'Bonsai Tree terjual.' }),
      mkListing({ id: 'l_sold_cozy', setId: '31139', type: 'jual', sellerId: 'u_sinta', price: 720000, condition: 'seperti_baru', status: 'terjual', createdAt: day(27), soldTo: 'u_ayu', soldAt: day(25), description: 'Cozy House terjual.' }),
      mkListing({ id: 'l_sold_type', setId: '21327', type: 'jual', sellerId: 'u_budi', price: 1700000, condition: 'seperti_baru', status: 'terjual', createdAt: day(32), soldTo: 'u_sinta', soldAt: day(30), description: 'Typewriter terjual.' }),
      /* Menunggu verifikasi admin */
      mkListing({ id: 'l_pending_falcon', setId: '75257', type: 'jual', sellerId: 'u_ayu', price: 1900000, condition: 'seperti_baru', status: 'menunggu', createdAt: day(0.2), views: 3,
        description: 'Falcon lengkap dengan kotak dan instruksi. Baru selesai dihitung ulang, semua bagian ada.' }),
      mkListing({ id: 'l_pending_sian', setId: '42115', type: 'jual', sellerId: 'u_budi', price: 4500000, condition: 'seperti_baru', status: 'menunggu', createdAt: day(0.1), views: 1,
        description: 'Lamborghini Sián lengkap dengan kotak. Dijual karena pindah kota.' }),
      /* Sedang dilaporkan */
      mkListing({ id: 'l_reported', setId: '60380', type: 'jual', sellerId: 'u_sinta', price: 2100000, condition: 'bekas_baik', createdAt: day(6), views: 64,
        description: 'Downtown lengkap sesuai daftar. Kondisi mulus, siap kirim.' }),
      mkListing({ id: 'l_hidden', setId: '31139', type: 'jual', sellerId: 'u_ayu', price: 650000, condition: 'bekas_baik', status: 'disembunyikan', createdAt: day(12), views: 41,
        hideReason: 'Dilaporkan: foto tidak sesuai dengan barang yang dikirim.', description: 'Cozy House.' })
    ];

    /* ---------- Transaksi demo yang sudah selesai ---------- */
    const fee = function (n) { return Math.round(n * BL.FEE_RATE); };
    function timeline(order) {
      const steps = [
        { key: 'dibuat', label: 'Pesanan dibuat' },
        { key: 'dibayar', label: 'Pembayaran diterima' },
        { key: 'dikirim', label: 'Paket dikirim penjual' },
        { key: 'selesai', label: 'Paket diterima pembeli' }
      ];
      return steps.map(function (s) {
        return { key: s.key, label: s.label, at: order[s.key + 'At'] || null, done: !!order[s.key + 'At'] };
      });
    }
    const orders = [
      { id: 'o_seed1', code: 'BL-7K2A91', buyerId: 'u_budi', sellerId: 'u_ayu', items: [{ listingId: 'l_sold_bonsai', price: 540000 }],
        shipping: { name: 'Budi Santoso', phone: '081338990044', address: 'Jl. Tukad Badung No. 12, Renon', city: 'Denpasar', courier: 'J&T Express', courierId: 'jnt', cost: 18000 },
        subtotal: 540000, fee: fee(540000), total: 540000 + 18000 + fee(540000), payment: 'Transfer Virtual Account', status: 'selesai', resi: 'JT8834120091',
        createdAt: day(21), dibuatAt: day(21), dibayarAt: day(21), dikirimAt: day(20), selesaiAt: day(19) },
      { id: 'o_seed2', code: 'BL-4M8C55', buyerId: 'u_ayu', sellerId: 'u_sinta', items: [{ listingId: 'l_sold_cozy', price: 720000 }],
        shipping: { name: 'Ayu Lestari', phone: '081917552210', address: 'Jl. Hayam Wuruk No. 88, Denpasar', city: 'Denpasar', courier: 'JNE Reguler', courierId: 'jne-reg', cost: 20000 },
        subtotal: 720000, fee: fee(720000), total: 720000 + 20000 + fee(720000), payment: 'E-wallet', status: 'selesai', resi: 'JNE0192837465',
        createdAt: day(27), dibuatAt: day(27), dibayarAt: day(27), dikirimAt: day(26), selesaiAt: day(25) },
      { id: 'o_seed3', code: 'BL-9Q3D27', buyerId: 'u_sinta', sellerId: 'u_budi', items: [{ listingId: 'l_sold_type', price: 1700000 }],
        shipping: { name: 'Sinta Wijaya', phone: '081236781122', address: 'Jl. Raya Sesetan Gg. Melati No. 5', city: 'Denpasar', courier: 'SiCepat BEST', courierId: 'sicepat', cost: 26000 },
        subtotal: 1700000, fee: fee(1700000), total: 1700000 + 26000 + fee(1700000), payment: 'Transfer Virtual Account', status: 'selesai', resi: 'SC0099887766',
        createdAt: day(32), dibuatAt: day(32), dibayarAt: day(32), dikirimAt: day(31), selesaiAt: day(30) }
    ];
    orders.forEach(function (o) { o.tracking = timeline(o); });

    const reviews = [
      { id: 'r_seed1', refType: 'order', refId: 'o_seed1', listingId: 'l_sold_bonsai', authorId: 'u_budi', targetId: 'u_ayu', rating: 5,
        text: 'Bonsainya datang lengkap sesuai daftar balok dan dikemas rapi per kantong zip. Penjual responsif saat ditanya.', createdAt: day(18) },
      { id: 'r_seed2', refType: 'order', refId: 'o_seed2', listingId: 'l_sold_cozy', authorId: 'u_ayu', targetId: 'u_sinta', rating: 4,
        text: 'Set sesuai deskripsi dan pengiriman cepat. Buku instruksi sedikit terlipat, tapi masih terbaca.', createdAt: day(24) },
      { id: 'r_seed3', refType: 'order', refId: 'o_seed3', listingId: 'l_sold_type', authorId: 'u_sinta', targetId: 'u_budi', rating: 5,
        text: 'Typewriter-nya mulus banget, dikemas dengan bubble wrap tebal. Terima kasih!', createdAt: day(29) },
      { id: 'r_seed4', refType: 'order', refId: 'o_seed2', listingId: 'l_sold_cozy', authorId: 'u_sinta', targetId: 'u_ayu', rating: 5,
        text: 'Pembayaran cepat dan komunikasi enak. Recommended.', createdAt: day(24) }
    ];

    /* Tawaran tukar (sisi pemilik listing — akun demo Budi punya tawaran masuk) */
    const swaps = [
      { id: 's_seed1', listingId: 'l_cozy', ownerId: 'u_budi', requesterId: 'u_ayu', offeredListingId: 'l_downtown_tukar', message: 'Halo Pak Budi, saya tukar Downtown (2.010 bagian) dengan Cozy House. Saya siap tambah biaya kirim dari sisi saya.',
        status: 'menunggu', createdAt: day(1), updatedAt: day(1), ownerShipped: null, requesterShipped: null, ownerReceived: false, requesterReceived: false, timeline: [{ label: 'Penawaran tukar diajukan', at: day(1), done: true }] },
      { id: 's_seed2', listingId: 'l_cozy', ownerId: 'u_budi', requesterId: 'u_sinta', offeredListingId: 'l_cabin', message: 'Halo Pak Budi, saya tukar A-Frame Cabin lengkap 100% dengan Cozy House.',
        status: 'ditolak', createdAt: day(2), updatedAt: day(1.5), ownerShipped: null, requesterShipped: null, ownerReceived: false, requesterReceived: false, timeline: [{ label: 'Penawaran tukar diajukan', at: day(2), done: true }, { label: 'Penawaran ditolak pemilik', at: day(1.5), done: true }] }
    ];

    const startRent = U.dateInput(-1);
    const endRent = U.dateInput(4);
    const rentDays = U.daysBetween(startRent, endRent);
    const retStart = U.dateInput(-4);
    const retEnd = U.dateInput(-1);
    const retDays = U.daysBetween(retStart, retEnd);
    const rentals = [
      { id: 'rn_seed1', listingId: 'l_sian', ownerId: 'u_ayu', renterId: 'u_budi', startDate: startRent, endDate: endRent, days: rentDays,
        rentTotal: rentDays * 145000, deposit: 750000, status: 'berjalan', createdAt: day(2), acceptedAt: day(2), paidAt: day(1),
        returnedRequestedAt: null, completedAt: null, depositReturned: false, lateDays: 0, lateFee: 0 },
      { id: 'rn_seed2', listingId: 'l_eiffel', ownerId: 'u_budi', renterId: 'u_sinta', startDate: retStart, endDate: retEnd, days: retDays,
        rentTotal: retDays * 190000, deposit: 1000000, status: 'pengembalian', createdAt: day(6), acceptedAt: day(6), paidAt: day(5),
        returnedRequestedAt: day(0.2), completedAt: null, depositReturned: false, lateDays: 0, lateFee: 0 },
      { id: 'rn_seed3', listingId: 'l_eiffel', ownerId: 'u_budi', renterId: 'u_ayu', startDate: U.dateInput(4), endDate: U.dateInput(7), days: 3,
        rentTotal: 3 * 190000, deposit: 1000000, status: 'menunggu', createdAt: day(0.5), acceptedAt: null, paidAt: null,
        returnedRequestedAt: null, completedAt: null, depositReturned: false, lateDays: 0, lateFee: 0 }
    ];

    const donations = [
      { id: 'd_seed1', listingId: 'l_train', ownerId: 'u_ayu', recipientId: 'u_sinta', recipientType: 'user', recipientName: 'Sinta Wijaya',
        message: 'Untuk klub balok mingguan di RT kami, sekitar 15 anak usia 7–10 tahun. Saya bisa ambil sendiri di Denpasar.', status: 'menunggu', createdAt: day(1), timeline: [{ label: 'Permintaan donasi dikirim', at: day(1), done: true }] },
      { id: 'd_seed2', listingId: 'l_train', ownerId: 'u_ayu', recipientId: 'u_guru', recipientType: 'user', recipientName: 'Made Rai (SD Negeri 2 Sanur)',
        message: 'Kami ingin memakainya untuk klub balok kreatif kelas 4 dan 5. Sekolah kami bersedia menjemput.', status: 'menunggu', createdAt: day(0.8), timeline: [{ label: 'Permintaan donasi dikirim', at: day(0.8), done: true }] }
    ];

    const reports = [
      { id: 'rp_seed1', listingId: 'l_reported', reporterId: 'u_budi', reason: 'Barang tidak sesuai deskripsi',
        note: 'Di deskripsi tertulis lengkap, tetapi salah satu foto memperlihatkan panel yang retak.', status: 'terbuka', createdAt: day(1), action: '' }
    ];

    const notifications = [
      { id: 'n_seed1', userId: 'u_budi', kind: 'offer', title: 'Tawaran tukar baru', body: 'Ayu Lestari mengajukan tukar untuk listing Cozy House dengan Downtown.', link: '#/tukar', read: false, createdAt: day(1) },
      { id: 'n_seed2', userId: 'u_ayu', kind: 'offer', title: 'Permintaan donasi baru', body: 'Made Rai (SD Negeri 2 Sanur) meminta set Passenger Train untuk klub balok kreatif.', link: '#/donasi', read: false, createdAt: day(0.8) },
      { id: 'n_seed3', userId: 'u_budi', kind: 'shipping', title: 'Pengembalian sewa menunggu konfirmasi', body: 'Sinta Wijaya mengajukan pengembalian Eiffel Tower. Periksa kelengkapan lalu konfirmasi.', link: '#/sewa', read: false, createdAt: day(0.2) },
      { id: 'n_seed4', userId: 'u_admin', kind: 'admin', title: '2 listing menunggu verifikasi', body: 'Falcon dan Lamborghini Sián perlu diperiksa sebelum tampil di katalog.', link: '#/admin', read: false, createdAt: day(0.2) }
    ];

    return {
      version: 1, users: users, listings: listings, orders: orders, swaps: swaps, rentals: rentals, donations: donations,
      reviews: reviews, reports: reports, notifications: notifications, carts: {}, customSets: {},
      meta: { createdAt: now.toISOString(), seededRentalStart: startRent, seededRentalEnd: endRent }
    };
  };
})();
