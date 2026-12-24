/* BrickLoop — penyimpanan (localStorage) + seluruh aturan bisnis */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});
  const U = BL.util;
  const DB_KEY = 'brickloop_db_v3';
  const SESSION_KEY = 'brickloop_session_v3';
  const GUEST_CART_KEY = 'brickloop_guest_cart_v3';

  let memory = {};
  const memStore = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null; },
    setItem: function (k, v) { memory[k] = String(v); },
    removeItem: function (k) { delete memory[k]; }
  };
  let storage;
  try {
    const t = '__bl_test__';
    window.localStorage.setItem(t, '1'); window.localStorage.removeItem(t);
    storage = window.localStorage;
  } catch (e) { storage = memStore; }

  function readJSON(key, fallback) {
    try { const raw = storage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { storage.setItem(key, JSON.stringify(value)); } catch (e) { /* kuota penuh / mode privat */ }
  }

  const S = {
    db: null,
    session: null
  };

  function save() { writeJSON(DB_KEY, S.db); }
  function load() {
    let db = readJSON(DB_KEY, null);
    if (!db || !db.version || !Array.isArray(db.users)) {
      db = BL.buildSeed(U);
      writeJSON(DB_KEY, db);
    }
    // migrasi ringan: pastikan field baru ada
    db.carts = db.carts || {};
    db.notifications = db.notifications || [];
    db.reports = db.reports || [];
    db.customSets = db.customSets || {};
    S.db = db;
    S.session = readJSON(SESSION_KEY, null);
    if (S.session && !db.users.some(function (u) { return u.id === S.session.userId; })) {
      S.session = null; writeJSON(SESSION_KEY, null);
    }
    return db;
  }
  function init() { if (!S.db) load(); return S.db; }
  function resetDemo() {
    const db = BL.buildSeed(U);
    S.db = db; S.session = null;
    writeJSON(DB_KEY, db); writeJSON(SESSION_KEY, null); writeJSON(GUEST_CART_KEY, []);
    try { window.sessionStorage.removeItem('bl_geo'); } catch (e) { /* noop */ }
    return db;
  }

  /* ---------- Auth ---------- */
  function currentUser() {
    init();
    if (!S.session) return null;
    return S.db.users.find(function (u) { return u.id === S.session.userId; }) || null;
  }
  function isAdmin() { const u = currentUser(); return !!(u && u.role === 'admin'); }
  function login(email, password) {
    init();
    const em = String(email || '').trim().toLowerCase();
    const user = S.db.users.find(function (u) { return u.email.toLowerCase() === em; });
    if (!user) return { ok: false, error: 'Email belum terdaftar. Periksa penulisan atau daftar akun baru.' };
    if (user.blocked) return { ok: false, error: 'Akun ini diblokir admin. Hubungi admin@brickloop.id untuk peninjauan.' };
    if (U.hashPassword(password, user.salt) !== user.passwordHash) return { ok: false, error: 'Kata sandi tidak cocok. Coba lagi atau atur ulang kata sandi.' };
    S.session = { userId: user.id };
    writeJSON(SESSION_KEY, S.session);
    // gabungkan keranjang tamu
    const guest = readJSON(GUEST_CART_KEY, []);
    if (guest.length) {
      const cur = S.db.carts[user.id] || [];
      guest.forEach(function (id) { if (cur.indexOf(id) < 0 && S.db.listings.some(function (l) { return l.id === id && l.status === 'active' && l.type === 'jual'; })) cur.push(id); });
      S.db.carts[user.id] = cur; save(); writeJSON(GUEST_CART_KEY, []);
    }
    return { ok: true, user: user };
  }
  function register(data) {
    init();
    const name = String(data.name || '').trim();
    const email = String(data.email || '').trim().toLowerCase();
    if (name.length < 3) return { ok: false, field: 'name', error: 'Nama minimal 3 karakter.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, field: 'email', error: 'Format email belum benar, contoh: nama@email.com.' };
    if (S.db.users.some(function (u) { return u.email.toLowerCase() === email; })) return { ok: false, field: 'email', error: 'Email ini sudah terdaftar. Silakan masuk.' };
    if (String(data.password || '').length < 8) return { ok: false, field: 'password', error: 'Kata sandi minimal 8 karakter.' };
    if (data.password !== data.password2) return { ok: false, field: 'password2', error: 'Konfirmasi kata sandi belum sama.' };
    const salt = U.makeSalt();
    const user = {
      id: U.uid('u'), name: name, email: email, salt: salt, passwordHash: U.hashPassword(data.password, salt),
      role: 'user', city: String(data.city || '').trim() || 'Denpasar', phone: String(data.phone || '').trim(), bio: '', org: '', blocked: false, createdAt: new Date().toISOString()
    };
    S.db.users.push(user); save();
    S.session = { userId: user.id }; writeJSON(SESSION_KEY, S.session);
    notify(user.id, 'info', 'Selamat datang di BrickLoop', 'Lengkapi profil dan unggah listing pertamamu. Setiap listing diperiksa admin sebelum tampil di katalog.', '#/akun');
    return { ok: true, user: user };
  }
  function logout() { S.session = null; writeJSON(SESSION_KEY, null); }
  function updateProfile(data) {
    const u = currentUser(); if (!u) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
    if (String(data.name || '').trim().length < 3) return { ok: false, field: 'name', error: 'Nama minimal 3 karakter.' };
    u.name = String(data.name).trim();
    u.city = String(data.city || '').trim() || u.city;
    u.phone = String(data.phone || '').trim();
    u.bio = String(data.bio || '').trim().slice(0, 300);
    u.org = String(data.org || '').trim().slice(0, 80);
    save(); return { ok: true };
  }
  function changePassword(oldPw, newPw) {
    const u = currentUser(); if (!u) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
    if (U.hashPassword(oldPw, u.salt) !== u.passwordHash) return { ok: false, field: 'old', error: 'Kata sandi saat ini tidak cocok.' };
    if (String(newPw || '').length < 8) return { ok: false, field: 'new', error: 'Kata sandi baru minimal 8 karakter.' };
    u.salt = U.makeSalt(); u.passwordHash = U.hashPassword(newPw, u.salt); save();
    return { ok: true };
  }

  /* ---------- Selector dasar ---------- */
  function getUser(id) { init(); return S.db.users.find(function (u) { return u.id === id; }) || null; }
  function getSet(id) {
    const catalog = BL.SETS.find(function (s) { return s.id === id; });
    if (catalog) return catalog;
    if (!S.db) init();
    return (S.db && S.db.customSets && S.db.customSets[id]) || null;
  }
  function getListing(id) { init(); return S.db.listings.find(function (l) { return l.id === id; }) || null; }
  function displayName(userId) { const u = getUser(userId); return u ? u.name : 'Pengguna'; }

  function completeness(listing) {
    const set = getSet(listing.setId);
    if (!set) return { pct: 0, claimed: 0, total: 0, missing: 0, rows: [] };
    const rows = set.parts.map(function (p) {
      const c = (listing.claims || []).find(function (x) { return x.name === p.name; });
      const qty = c ? Math.max(0, Math.min(p.qty, Number(c.qty) || 0)) : 0;
      return { name: p.name, official: p.qty, claimed: qty, missing: p.qty - qty };
    });
    const total = set.pieces;
    const missing = rows.reduce(function (a, r) { return a + r.missing; }, 0);
    const claimed = Math.max(0, total - missing);
    return { pct: total ? Math.round((claimed / total) * 1000) / 10 : 0, claimed: claimed, total: total, missing: missing, rows: rows };
  }

  function sellerStats(userId) {
    const list = S.db.reviews.filter(function (r) { return r.targetId === userId; });
    if (!list.length) return { avg: 0, count: 0 };
    const avg = list.reduce(function (a, r) { return a + r.rating; }, 0) / list.length;
    return { avg: Math.round(avg * 10) / 10, count: list.length };
  }
  function reviewsFor(userId) {
    return S.db.reviews.filter(function (r) { return r.targetId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }
  function reviewsAboutListing(listingId) {
    return S.db.reviews.filter(function (r) { return r.listingId === listingId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  function searchListings(q) {
    q = q || {};
    let list = S.db.listings.filter(function (l) { return l.status === 'active'; });
    const setOf = function (l) { return getSet(l.setId) || {}; };
    const text = String(q.q || '').trim().toLowerCase();
    if (text) {
      list = list.filter(function (l) {
        const s = setOf(l);
        return (l.title + ' ' + l.setId + ' ' + (s.number || '') + ' ' + (s.name || '') + ' ' + (s.theme || '') + ' ' + l.description).toLowerCase().indexOf(text) >= 0;
      });
    }
    if (q.theme) list = list.filter(function (l) { return setOf(l).theme === q.theme; });
    if (q.type) list = list.filter(function (l) { return l.type === q.type; });
    if (q.condition) list = list.filter(function (l) { return l.condition === q.condition; });
    if (q.age) list = list.filter(function (l) { const a = Number(setOf(l).ageMin || 0); if (q.age === 'anak') return a <= 8; if (q.age === 'remaja') return a >= 9 && a <= 15; return a >= 16; });
    if (q.min !== '' && q.min != null && !isNaN(Number(q.min))) list = list.filter(function (l) { return listingPrice(l) >= Number(q.min); });
    if (q.max !== '' && q.max != null && !isNaN(Number(q.max))) list = list.filter(function (l) { return listingPrice(l) <= Number(q.max); });
    if (q.city) list = list.filter(function (l) { return (l.city || '').toLowerCase() === String(q.city).toLowerCase(); });
    const sort = q.sort || 'terbaru';
    const priceOf = function (l) { return listingPrice(l); };
    list.sort(function (a, b) {
      if (sort === 'termurah') return priceOf(a) - priceOf(b);
      if (sort === 'termahal') return priceOf(b) - priceOf(a);
      if (sort === 'rating') { const ra = sellerStats(a.sellerId).avg, rb = sellerStats(b.sellerId).avg; return rb - ra; }
      if (sort === 'populer') return (b.views || 0) - (a.views || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
    return list;
  }
  function listingPrice(l) {
    if (l.type === 'jual') return Number(l.price) || 0;
    if (l.type === 'sewa') return Number(l.rentPerDay) || 0;
    return 0;
  }
  function activeListings(limit) {
    const list = S.db.listings.filter(function (l) { return l.status === 'active'; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
    return limit ? list.slice(0, limit) : list;
  }
  function listingsBySeller(userId) {
    return S.db.listings.filter(function (l) { return l.sellerId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }
  function publicListingsBySeller(userId) {
    return S.db.listings.filter(function (l) { return l.sellerId === userId && (l.status === 'active' || l.status === 'terjual' || l.status === 'ditukar'); })
      .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  /* ---------- Notifikasi ---------- */
  function notify(userId, kind, title, body, link) {
    init();
    S.db.notifications.unshift({ id: U.uid('n'), userId: userId, kind: kind || 'info', title: title, body: body || '', link: link || '#/', read: false, createdAt: new Date().toISOString() });
    save();
  }
  function notificationsFor(userId) {
    return S.db.notifications.filter(function (n) { return n.userId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }
  function unreadCount(userId) { return S.db.notifications.filter(function (n) { return n.userId === userId && !n.read; }).length; }
  function markRead(id) { const n = S.db.notifications.find(function (x) { return x.id === id; }); if (n) { n.read = true; save(); } }
  function markAllRead(userId) { S.db.notifications.forEach(function (n) { if (n.userId === userId) n.read = true; }); save(); }

  /* ---------- Listing ---------- */
  function saveListing(data, existingId) {
    init();
    const u = currentUser();
    if (!u) return { ok: false, error: 'Silakan masuk untuk mengunggah listing.' };
    /* Nomor & nama set diisi sendiri oleh penjual. Jika nomornya cocok dengan katalog,
       daftar kelompok balok katalog dipakai; jika tidak, dibuat set kustom dengan
       perkiraan jumlah bagian dari penjual. */
    const rawNumber = String(data.setNumber != null ? data.setNumber : '').trim();
    const rawName = String(data.setName != null ? data.setName : '').trim();
    if (!rawNumber) return { ok: false, field: 'setNumber', error: 'Isi nomor set sesuai barangmu, contoh: 75192.' };
    if (!/^[A-Za-z0-9][A-Za-z0-9 .\/-]{0,19}$/.test(rawNumber)) return { ok: false, field: 'setNumber', error: 'Nomor set 1–20 karakter dan hanya memakai huruf, angka, titik, spasi, atau tanda hubung.' };
    if (rawName.length < 2) return { ok: false, field: 'setName', error: 'Isi nama set minimal 2 karakter, contoh: Millennium Falcon.' };
    if (rawName.length > 70) return { ok: false, field: 'setName', error: 'Nama set maksimal 70 karakter.' };
    const existingForSet = existingId ? getListing(existingId) : null;
    let set = BL.SETS.find(function (s) { return s.number.toLowerCase() === rawNumber.toLowerCase(); }) || null;
    let customSet = null;
    let setId;
    if (set) {
      setId = set.id;
    } else {
      const theme = BL.CUSTOM_THEMES.indexOf(data.setTheme) >= 0 ? data.setTheme : 'Lainnya';
      const pieces = Math.round(Number(data.setPieces));
      if (!pieces || pieces < 1 || pieces > 20000) return { ok: false, field: 'setPieces', error: 'Isi perkiraan jumlah bagian set (1–20.000).' };
      const prevSet = existingForSet ? getSet(existingForSet.setId) : null;
      setId = (prevSet && prevSet.custom) ? existingForSet.setId : ('cs_' + U.uid('c'));
      const rrp = Math.round(Number(data.setRrp) || 0);
      customSet = {
        id: setId, custom: true, number: rawNumber.toUpperCase(), name: rawName, theme: theme, pieces: pieces,
        rrp: rrp > 0 ? rrp : 0, year: null, ageMin: null, traits: [],
        parts: [{ name: 'Seluruh bagian set', qty: pieces }]
      };
      set = customSet;
    }
    if (['jual', 'tukar', 'sewa', 'donasi'].indexOf(data.type) < 0) return { ok: false, field: 'type', error: 'Pilih jenis transaksi.' };
    if (!BL.CONDITIONS[data.condition]) return { ok: false, field: 'condition', error: 'Pilih kondisi set.' };
    const desc = String(data.description || '').trim();
    if (desc.length < 20) return { ok: false, field: 'description', error: 'Tulis deskripsi minimal 20 karakter agar pembeli tahu kondisi sebenarnya.' };
    const city = String(data.city || '').trim();
    if (!city) return { ok: false, field: 'city', error: 'Isi kota lokasi set berada.' };
    let price = 0, rentPerDay = 0, deposit = 0;
    if (data.type === 'jual') {
      price = Math.round(Number(data.price));
      if (!price || price < 10000) return { ok: false, field: 'price', error: 'Harga jual minimal Rp10.000.' };
      if (price > 50000000) return { ok: false, field: 'price', error: 'Harga jual maksimal Rp50.000.000.' };
    }
    if (data.type === 'sewa') {
      rentPerDay = Math.round(Number(data.rentPerDay));
      deposit = Math.round(Number(data.deposit) || 0);
      if (!rentPerDay || rentPerDay < 5000) return { ok: false, field: 'rentPerDay', error: 'Tarif sewa minimal Rp5.000 per hari.' };
      if (deposit < 0 || deposit > 50000000) return { ok: false, field: 'deposit', error: 'Deposit harus antara Rp0 dan Rp50.000.000.' };
    }
    // klaim kelengkapan
    const claims = set.parts.map(function (p) {
      let qty = data.claims && data.claims[p.name] != null ? Math.round(Number(data.claims[p.name])) : p.qty;
      if (isNaN(qty) || qty < 0) qty = 0;
      if (qty > p.qty) qty = p.qty;
      return { name: p.name, qty: qty };
    });
    const missing = claims.reduce(function (a, c, i) { return a + (set.parts[i].qty - c.qty); }, 0);
    if (data.condition === 'baru_segel' && missing > 0) {
      return { ok: false, field: 'claims', error: 'Set tersegel tidak boleh punya klaim bagian hilang. Pilih kondisi lain atau perbaiki daftar klaim.' };
    }
    const photos = Array.isArray(data.photos) ? data.photos.slice(0, 3) : [];
    if (existingId) {
      const l = getListing(existingId);
      if (!l) return { ok: false, error: 'Listing tidak ditemukan.' };
      if (l.sellerId !== u.id && u.role !== 'admin') return { ok: false, error: 'Kamu hanya bisa mengubah listing milikmu sendiri.' };
      if (['terjual', 'ditukar', 'didonasikan'].indexOf(l.status) >= 0) return { ok: false, error: 'Listing yang sudah selesai tidak bisa diubah lagi.' };
      if (l.setId !== setId && S.db.customSets && S.db.customSets[l.setId]) delete S.db.customSets[l.setId];
      if (customSet) S.db.customSets[setId] = customSet;
      Object.assign(l, { setId: setId, type: data.type, condition: data.condition, price: price, rentPerDay: rentPerDay, deposit: deposit, claims: claims, description: desc, city: city, photos: photos });
      if (l.status === 'ditolak' || l.status === 'disembunyikan') { l.status = 'menunggu'; l.rejectionReason = ''; l.hideReason = ''; }
      save();
      return { ok: true, id: l.id, updated: true, status: l.status };
    }
    if (customSet) S.db.customSets[setId] = customSet;
    const l = {
      id: U.uid('l'), code: U.code('BL-L'), setId: setId, title: '', type: data.type, sellerId: u.id,
      price: price, rentPerDay: rentPerDay, deposit: deposit, condition: data.condition, claims: claims,
      description: desc, city: city, photos: photos, status: u.role === 'admin' ? 'active' : 'menunggu',
      views: 0, createdAt: new Date().toISOString(), rejectionReason: '', hideReason: '', soldTo: '', soldAt: ''
    };
    S.db.listings.unshift(l); save();
    if (l.status === 'menunggu') {
      notify(u.id, 'admin', 'Listing menunggu verifikasi', 'Listing ' + set.name + ' sedang diperiksa admin. Kami kabari begitu tampil di katalog.', '#/akun/listing');
      S.db.users.filter(function (x) { return x.role === 'admin'; }).forEach(function (a) {
        notify(a.id, 'admin', 'Listing baru menunggu verifikasi', u.name + ' mengunggah ' + set.name + ' (' + set.number + ').', '#/admin/verifikasi');
      });
    }
    return { ok: true, id: l.id, status: l.status };
  }
  function archiveListing(id) {
    const u = currentUser(); const l = getListing(id);
    if (!u || !l) return { ok: false, error: 'Listing tidak ditemukan.' };
    if (l.sellerId !== u.id && u.role !== 'admin') return { ok: false, error: 'Kamu tidak berhak menghapus listing ini.' };
    if (['terjual', 'ditukar', 'didonasikan'].indexOf(l.status) >= 0) return { ok: false, error: 'Listing ini sudah menjadi bagian dari transaksi selesai.' };
    l.status = 'diarsipkan'; save();
    return { ok: true };
  }
  function addView(id) {
    const l = getListing(id);
    if (l && !S.session) return;
    if (l) { l.views = (l.views || 0) + 1; save(); }
  }

  /* ---------- Keranjang ---------- */
  function guestCart() { return readJSON(GUEST_CART_KEY, []).filter(function (id) { const l = getListing(id); return l && l.status === 'active' && l.type === 'jual'; }); }
  function cartIds() {
    init();
    const u = currentUser();
    const ids = u ? (S.db.carts[u.id] || []) : guestCart();
    return ids.filter(function (id) { const l = getListing(id); return l && l.status === 'active' && l.type === 'jual'; });
  }
  function cartItems() { return cartIds().map(function (id) { return getListing(id); }).filter(Boolean); }
  function cartCount() { return cartIds().length; }
  function addToCart(id) {
    const u = currentUser();
    const l = getListing(id);
    if (!l || l.status !== 'active') return { ok: false, error: 'Listing ini sudah tidak tersedia.' };
    if (l.type !== 'jual') return { ok: false, error: 'Hanya listing yang dijual yang bisa masuk keranjang.' };
    if (u && l.sellerId === u.id) return { ok: false, error: 'Ini listing milikmu sendiri. Kamu tidak bisa membelinya.' };
    if (u) {
      const cur = S.db.carts[u.id] || [];
      if (cur.indexOf(id) >= 0) return { ok: false, error: 'Set ini sudah ada di keranjang.' };
      if (cur.length && cartItems().length && cartItems()[0].sellerId !== l.sellerId) return { ok: false, error: 'Satu checkout hanya untuk satu penjual. Selesaikan keranjang sekarang atau beli terpisah.' };
      cur.push(id); S.db.carts[u.id] = cur; save();
    } else {
      const cur = guestCart();
      if (cur.indexOf(id) >= 0) return { ok: false, error: 'Set ini sudah ada di keranjang.' };
      if (cur.length && getListing(cur[0]).sellerId !== l.sellerId) return { ok: false, error: 'Satu checkout hanya untuk satu penjual. Selesaikan keranjang sekarang atau beli terpisah.' };
      cur.push(id); writeJSON(GUEST_CART_KEY, cur);
    }
    return { ok: true };
  }
  function removeFromCart(id) {
    const u = currentUser();
    if (u) { S.db.carts[u.id] = (S.db.carts[u.id] || []).filter(function (x) { return x !== id; }); save(); }
    else writeJSON(GUEST_CART_KEY, guestCart().filter(function (x) { return x !== id; }));
  }
  function clearCart() {
    const u = currentUser();
    if (u) { S.db.carts[u.id] = []; save(); } else writeJSON(GUEST_CART_KEY, []);
  }

  /* ---------- Pesanan (Beli) ---------- */
  const ORDER_STATUS = {
    menunggu_pembayaran: { label: 'Menunggu pembayaran', tone: 'warning' },
    dibayar: { label: 'Dibayar, menunggu dikirim', tone: 'info' },
    dikirim: { label: 'Dalam pengiriman', tone: 'info' },
    selesai: { label: 'Selesai', tone: 'success' },
    dibatalkan: { label: 'Dibatalkan', tone: 'neutral' }
  };
  const SWAP_STATUS = {
    menunggu: { label: 'Menunggu jawaban', tone: 'warning' },
    diterima: { label: 'Diterima, siap kirim', tone: 'info' },
    ditolak: { label: 'Ditolak', tone: 'neutral' },
    dikirim: { label: 'Kedua paket dikirim', tone: 'info' },
    selesai: { label: 'Selesai', tone: 'success' },
    dibatalkan: { label: 'Dibatalkan', tone: 'neutral' }
  };
  const RENTAL_STATUS = {
    menunggu: { label: 'Menunggu persetujuan pemilik', tone: 'warning' },
    disetujui: { label: 'Disetujui, menunggu pembayaran', tone: 'warning' },
    ditolak: { label: 'Ditolak', tone: 'neutral' },
    berjalan: { label: 'Sedang berjalan', tone: 'info' },
    pengembalian: { label: 'Menunggu konfirmasi pengembalian', tone: 'info' },
    selesai: { label: 'Selesai', tone: 'success' }
  };
  const DONATION_STATUS = {
    menunggu: { label: 'Menunggu pilihan pemilik', tone: 'warning' },
    diterima: { label: 'Diterima, siap dikirim', tone: 'info' },
    ditolak: { label: 'Tidak terpilih', tone: 'neutral' },
    dikirim: { label: 'Dalam pengiriman', tone: 'info' },
    selesai: { label: 'Selesai', tone: 'success' }
  };
  function getOrder(id) { return S.db.orders.find(function (o) { return o.id === id; }); }
  function getSwap(id) { return S.db.swaps.find(function (o) { return o.id === id; }); }
  function getRental(id) { return S.db.rentals.find(function (o) { return o.id === id; }); }
  function getDonation(id) { return S.db.donations.find(function (o) { return o.id === id; }); }

  function makeTimeline(keys) {
    return keys.map(function (s) { return { key: s.key, label: s.label, at: null, done: false }; });
  }
  function setStep(obj, key, at) {
    const t = obj.tracking.find(function (x) { return x.key === key; });
    if (t) { t.at = at || new Date().toISOString(); t.done = true; }
  }
  function createOrder(data) {
    init();
    const u = currentUser();
    if (!u) return { ok: false, error: 'Silakan masuk untuk melanjutkan checkout.' };
    const items = cartItems();
    if (!items.length) return { ok: false, error: 'Keranjang masih kosong.' };
    const sellerId = items[0].sellerId;
    if (items.some(function (l) { return l.sellerId !== sellerId; })) return { ok: false, error: 'Satu checkout hanya bisa untuk satu penjual.' };
    if (items.some(function (l) { return l.sellerId === u.id; })) return { ok: false, error: 'Kamu tidak bisa membeli listing milikmu sendiri.' };
    const name = String(data.name || '').trim();
    const phone = String(data.phone || '').trim();
    const address = String(data.address || '').trim();
    const city = String(data.city || '').trim();
    if (name.length < 3) return { ok: false, field: 'name', error: 'Nama penerima minimal 3 karakter.' };
    if (!/^[0-9+\-\s]{8,18}$/.test(phone)) return { ok: false, field: 'phone', error: 'Nomor telepon tidak valid. Contoh: 081234567890.' };
    if (address.length < 10) return { ok: false, field: 'address', error: 'Tulis alamat lengkap (jalan, nomor rumah, patokan) minimal 10 karakter.' };
    if (city.length < 3) return { ok: false, field: 'city', error: 'Isi kota tujuan.' };
    const courier = BL.COURIERS.find(function (c) { return c.id === data.courierId; });
    if (!courier) return { ok: false, field: 'courier', error: 'Pilih metode pengiriman.' };
    if (courier.id === 'pickup' && !String(data.pickupNote || '').trim()) return { ok: false, field: 'pickupNote', error: 'Tulis catatan janji temu untuk ambil sendiri.' };
    const payment = BL.PAYMENTS.find(function (p) { return p.id === data.paymentMethod; });
    if (!payment) return { ok: false, field: 'paymentMethod', error: 'Pilih metode pembayaran.' };
    const subtotal = items.reduce(function (a, l) { return a + listingPrice(l); }, 0);
    const fee = Math.round(subtotal * BL.FEE_RATE);
    const now = new Date().toISOString();
    const order = {
      id: U.uid('o'), code: U.code('BL'), buyerId: u.id, sellerId: sellerId,
      items: items.map(function (l) { return { listingId: l.id, price: listingPrice(l) }; }),
      shipping: { name: name, phone: phone, address: address, city: city, courier: courier.name, courierId: courier.id, cost: courier.cost, pickupNote: String(data.pickupNote || '').trim() },
      subtotal: subtotal, fee: fee, total: subtotal + courier.cost + fee, payment: payment.name, paymentId: payment.id,
      status: 'menunggu_pembayaran', resi: '', createdAt: now, dibuatAt: now, dibayarAt: null, dikirimAt: null, selesaiAt: null,
      tracking: makeTimeline([{ key: 'dibuat', label: 'Pesanan dibuat' }, { key: 'dibayar', label: 'Pembayaran diterima' }, { key: 'dikirim', label: 'Paket dikirim penjual' }, { key: 'selesai', label: 'Paket diterima pembeli' }])
    };
    setStep(order, 'dibuat', now);
    S.db.orders.unshift(order);
    S.db.carts[u.id] = [];
    save();
    notify(sellerId, 'payment', 'Pesanan baru menunggu pembayaran', u.name + ' membuat pesanan ' + order.code + ' (' + fmtItems(order) + ').', '#/pesanan/' + order.id);
    return { ok: true, id: order.id };
  }
  function fmtItems(order) {
    return order.items.map(function (it) { const l = getListing(it.listingId); const s = l ? getSet(l.setId) : null; return s ? s.name : 'Set'; }).join(', ');
  }
  function payOrder(id) {
    const u = currentUser(); const o = getOrder(id);
    if (!u || !o) return { ok: false, error: 'Pesanan tidak ditemukan.' };
    if (o.buyerId !== u.id) return { ok: false, error: 'Hanya pembeli yang bisa membayar pesanan ini.' };
    if (o.status !== 'menunggu_pembayaran') return { ok: false, error: 'Pesanan ini tidak sedang menunggu pembayaran.' };
    // Cegah set yang sama terjual dua kali: listing harus masih aktif saat dibayar
    const taken = o.items.some(function (it) { const l = getListing(it.listingId); return !l || l.status !== 'active'; });
    if (taken) return { ok: false, error: 'Salah satu set di pesanan ini sudah tidak tersedia (terjual atau disembunyikan admin). Batalkan pesanan ini lalu pilih set lain.' };
    const now = new Date().toISOString();
    o.status = 'dibayar'; o.dibayarAt = now; setStep(o, 'dibayar', now);
    o.items.forEach(function (it) {
      const l = getListing(it.listingId);
      if (l) { l.status = 'terjual'; l.soldTo = o.buyerId; l.soldAt = now; }
      Object.keys(S.db.carts).forEach(function (uid) { S.db.carts[uid] = (S.db.carts[uid] || []).filter(function (x) { return x !== it.listingId; }); });
    });
    save();
    notify(o.sellerId, 'payment', 'Pembayaran diterima', 'Pembayaran pesanan ' + o.code + ' sudah masuk. Kemas paket dan input nomor resi.', '#/pesanan/' + o.id);
    return { ok: true };
  }
  function cancelOrder(id) {
    const u = currentUser(); const o = getOrder(id);
    if (!u || !o) return { ok: false, error: 'Pesanan tidak ditemukan.' };
    if (o.buyerId !== u.id) return { ok: false, error: 'Hanya pembeli yang bisa membatalkan pesanan ini.' };
    if (o.status !== 'menunggu_pembayaran') return { ok: false, error: 'Pesanan yang sudah dibayar tidak bisa dibatalkan sepihak. Hubungi admin lewat laporan.' };
    o.status = 'dibatalkan'; o.selesaiAt = new Date().toISOString();
    save();
    notify(o.sellerId, 'info', 'Pesanan dibatalkan pembeli', 'Pesanan ' + o.code + ' dibatalkan sebelum dibayar.', '#/pesanan/' + o.id);
    return { ok: true };
  }
  function shipOrder(id, resi) {
    const u = currentUser(); const o = getOrder(id);
    if (!u || !o) return { ok: false, error: 'Pesanan tidak ditemukan.' };
    if (o.sellerId !== u.id && u.role !== 'admin') return { ok: false, error: 'Hanya penjual yang bisa menandai paket dikirim.' };
    if (o.status !== 'dibayar') return { ok: false, error: 'Pesanan belum dibayar atau sudah dikirim.' };
    const r = String(resi || '').trim();
    if (r.length < 6) return { ok: false, field: 'resi', error: 'Nomor resi minimal 6 karakter. Untuk ambil sendiri, tulis "AMBIL-" + tanggal.' };
    const now = new Date().toISOString();
    o.status = 'dikirim'; o.resi = r; o.dikirimAt = now; setStep(o, 'dikirim', now);
    save();
    notify(o.buyerId, 'shipping', 'Paket sedang dikirim', 'Penjual mengirim pesanan ' + o.code + ' dengan resi ' + r + '.', '#/pesanan/' + o.id);
    return { ok: true };
  }
  function receiveOrder(id) {
    const u = currentUser(); const o = getOrder(id);
    if (!u || !o) return { ok: false, error: 'Pesanan tidak ditemukan.' };
    if (o.buyerId !== u.id && u.role !== 'admin') return { ok: false, error: 'Hanya pembeli yang bisa mengonfirmasi paket diterima.' };
    if (o.status !== 'dikirim') return { ok: false, error: 'Pesanan belum dalam status pengiriman.' };
    const now = new Date().toISOString();
    o.status = 'selesai'; o.selesaiAt = now; setStep(o, 'selesai', now);
    save();
    notify(o.sellerId, 'review', 'Paket diterima pembeli', 'Pesanan ' + o.code + ' selesai. Beri ulasan untuk pembeli sekarang.', '#/ulasan');
    notify(o.buyerId, 'review', 'Bagaimana kondisi setnya?', 'Pesanan ' + o.code + ' selesai. Tulis ulasan untuk penjual agar pembeli lain terbantu.', '#/ulasan');
    return { ok: true };
  }
  function ordersFor(userId) {
    return S.db.orders.filter(function (o) { return o.buyerId === userId || o.sellerId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  /* ---------- Tukar ---------- */
  function createSwap(data) {
    init();
    const u = currentUser();
    if (!u) return { ok: false, error: 'Silakan masuk untuk mengajukan tukar.' };
    const listing = getListing(data.listingId);
    if (!listing || listing.status !== 'active' || listing.type !== 'tukar') return { ok: false, error: 'Listing tukar ini sudah tidak tersedia.' };
    if (listing.sellerId === u.id) return { ok: false, error: 'Kamu tidak bisa menukar listing milikmu sendiri.' };
    const offered = getListing(data.offeredListingId);
    if (!offered || offered.sellerId !== u.id) return { ok: false, field: 'offeredListingId', error: 'Pilih salah satu set milikmu yang akan ditukarkan.' };
    if (offered.status !== 'active') return { ok: false, field: 'offeredListingId', error: 'Set yang dipilih sudah tidak aktif.' };
    if (offered.type === 'sewa') return { ok: false, field: 'offeredListingId', error: 'Listing sewa tidak bisa dipakai untuk ditukar.' };
    const msg = String(data.message || '').trim();
    if (msg.length < 10) return { ok: false, field: 'message', error: 'Tulis pesan minimal 10 karakter: kenapa set ini cocok untuk ditukar.' };
    if (S.db.swaps.some(function (s) { return s.listingId === listing.id && s.requesterId === u.id && s.status === 'menunggu'; })) {
      return { ok: false, error: 'Kamu masih punya penawaran tukar yang menunggu jawaban untuk listing ini.' };
    }
    const now = new Date().toISOString();
    const sw = { id: U.uid('s'), listingId: listing.id, ownerId: listing.sellerId, requesterId: u.id, offeredListingId: offered.id, message: msg, status: 'menunggu', createdAt: now, updatedAt: now, ownerShipped: null, requesterShipped: null, ownerReceived: false, requesterReceived: false, timeline: [{ label: 'Penawaran tukar diajukan', at: now, done: true }] };
    S.db.swaps.unshift(sw); save();
    const setA = getSet(listing.setId), setB = getSet(offered.setId);
    notify(listing.sellerId, 'offer', 'Tawaran tukar baru', u.name + ' menawarkan ' + (setB ? setB.name : 'set') + ' untuk ' + (setA ? setA.name : 'listingmu') + '.', '#/tukar');
    return { ok: true, id: sw.id };
  }
  function respondSwap(id, accept) {
    const u = currentUser(); const sw = getSwap(id);
    if (!u || !sw) return { ok: false, error: 'Penawaran tidak ditemukan.' };
    if (sw.ownerId !== u.id) return { ok: false, error: 'Hanya pemilik listing yang bisa menjawab penawaran ini.' };
    if (sw.status !== 'menunggu') return { ok: false, error: 'Penawaran ini sudah dijawab.' };
    const now = new Date().toISOString();
    const listing = getListing(sw.listingId), offered = getListing(sw.offeredListingId);
    if (accept && (!listing || listing.status !== 'active' || !offered || offered.status !== 'active')) return { ok: false, error: 'Salah satu listing sudah tidak aktif, penawaran tidak bisa diterima.' };
    if (accept) {
      sw.status = 'diterima'; sw.updatedAt = now;
      sw.timeline.push({ label: 'Penawaran diterima. Kedua pihak menyiapkan paket', at: now, done: true });
      listing.status = 'ditukar'; offered.status = 'ditukar'; offered.soldAt = now;
      notify(sw.requesterId, 'offer', 'Tawaran tukar diterima', 'Penawaranmu untuk ' + (getSet(listing.setId) || {}).name + ' diterima. Tunggu instruksi pengiriman dari pemilik.', '#/tukar');
      // tolak penawaran lain yang masih menunggu untuk listing yang sama
      S.db.swaps.forEach(function (other) {
        if (other.id !== sw.id && other.listingId === sw.listingId && other.status === 'menunggu') {
          other.status = 'ditolak'; other.updatedAt = now; other.timeline.push({ label: 'Listing sudah ditukar dengan penawaran lain', at: now, done: true });
          notify(other.requesterId, 'offer', 'Tawaran tukar belum berhasil', 'Listing ' + (getSet(listing.setId) || {}).name + ' sudah ditukar dengan pihak lain.', '#/tukar');
        }
      });
    } else {
      sw.status = 'ditolak'; sw.updatedAt = now;
      sw.timeline.push({ label: 'Penawaran ditolak pemilik', at: now, done: true });
      notify(sw.requesterId, 'offer', 'Tawaran tukar ditolak', 'Pemilik ' + (getSet(listing.setId) || {}).name + ' belum cocok dengan set yang ditawarkan. Coba set lain.', '#/tukar');
    }
    save(); return { ok: true };
  }
  function shipSwap(id) {
    const u = currentUser(); const sw = getSwap(id);
    if (!u || !sw) return { ok: false, error: 'Transaksi tukar tidak ditemukan.' };
    if (sw.status !== 'diterima' && sw.status !== 'dikirim') return { ok: false, error: 'Transaksi tukar belum siap dikirim.' };
    const now = new Date().toISOString();
    if (u.id === sw.ownerId && !sw.ownerShipped) sw.ownerShipped = now;
    else if (u.id === sw.requesterId && !sw.requesterShipped) sw.requesterShipped = now;
    else if (u.id !== sw.ownerId && u.id !== sw.requesterId) return { ok: false, error: 'Kamu bukan bagian dari transaksi ini.' };
    sw.updatedAt = now;
    if (sw.ownerShipped && sw.requesterShipped && sw.status !== 'dikirim') {
      sw.status = 'dikirim';
      sw.timeline.push({ label: 'Kedua paket sudah dikirim', at: now, done: true });
      notify(sw.ownerId, 'shipping', 'Kedua paket tukar dikirim', 'Kamu dan mitra tukar sudah mengirim paket. Konfirmasi setelah paket diterima.', '#/tukar');
      notify(sw.requesterId, 'shipping', 'Kedua paket tukar dikirim', 'Kamu dan mitra tukar sudah mengirim paket. Konfirmasi setelah paket diterima.', '#/tukar');
    }
    save(); return { ok: true };
  }
  function receiveSwap(id) {
    const u = currentUser(); const sw = getSwap(id);
    if (!u || !sw) return { ok: false, error: 'Transaksi tukar tidak ditemukan.' };
    if (sw.status !== 'dikirim') return { ok: false, error: 'Paket belum dikirim keduanya.' };
    const now = new Date().toISOString();
    if (u.id === sw.ownerId) sw.ownerReceived = true;
    else if (u.id === sw.requesterId) sw.requesterReceived = true;
    else return { ok: false, error: 'Kamu bukan bagian dari transaksi ini.' };
    if (sw.ownerReceived && sw.requesterReceived) {
      sw.status = 'selesai'; sw.updatedAt = now;
      sw.timeline.push({ label: 'Kedua pihak mengonfirmasi paket diterima', at: now, done: true });
      notify(sw.ownerId, 'review', 'Tukar selesai', 'Tukar set sudah selesai. Beri ulasan untuk mitra tukarmu.', '#/ulasan');
      notify(sw.requesterId, 'review', 'Tukar selesai', 'Tukar set sudah selesai. Beri ulasan untuk mitra tukarmu.', '#/ulasan');
    }
    save(); return { ok: true };
  }
  function swapsFor(userId) {
    return S.db.swaps.filter(function (s) { return s.ownerId === userId || s.requesterId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  /* ---------- Sewa ---------- */
  function rentalQuote(listing, start, end) {
    const days = U.daysBetween(start, end);
    if (!start || !end || isNaN(days) || days < 1) return { ok: false, error: 'Tanggal selesai harus setelah tanggal mulai.' };
    if (days > 30) return { ok: false, error: 'Sewa maksimal 30 hari per transaksi.' };
    return { ok: true, days: days, rentTotal: days * (Number(listing.rentPerDay) || 0), deposit: Number(listing.deposit) || 0 };
  }
  function createRental(data) {
    init();
    const u = currentUser();
    if (!u) return { ok: false, error: 'Silakan masuk untuk mengajukan sewa.' };
    const listing = getListing(data.listingId);
    if (!listing || listing.status !== 'active' || listing.type !== 'sewa') return { ok: false, error: 'Listing sewa ini sudah tidak tersedia.' };
    if (listing.sellerId === u.id) return { ok: false, error: 'Kamu tidak bisa menyewa listing milikmu sendiri.' };
    const start = String(data.startDate || ''), end = String(data.endDate || '');
    if (!start || start < U.dateInput(0)) return { ok: false, field: 'startDate', error: 'Tanggal mulai tidak boleh sebelum hari ini.' };
    const q = rentalQuote(listing, start, end);
    if (!q.ok) return { ok: false, field: 'endDate', error: q.error };
    const clash = S.db.rentals.some(function (r) {
      if (r.listingId !== listing.id) return false;
      if (['menunggu', 'disetujui', 'berjalan', 'pengembalian'].indexOf(r.status) < 0) return false;
      return !(end < r.startDate || start > r.endDate);
    });
    if (clash) return { ok: false, field: 'startDate', error: 'Tanggal itu sudah dibooking atau sedang berjalan. Pilih rentang lain.' };
    const r = { id: U.uid('rn'), listingId: listing.id, ownerId: listing.sellerId, renterId: u.id, startDate: start, endDate: end, days: q.days, rentTotal: q.rentTotal, deposit: q.deposit, status: 'menunggu', createdAt: new Date().toISOString(), acceptedAt: null, paidAt: null, returnedRequestedAt: null, completedAt: null, depositReturned: false, lateDays: 0, lateFee: 0 };
    S.db.rentals.unshift(r); save();
    notify(listing.sellerId, 'offer', 'Permintaan sewa baru', u.name + ' ingin menyewa ' + (getSet(listing.setId) || {}).name + ' selama ' + q.days + ' hari (' + U.fmtDate(start) + '–' + U.fmtDate(end) + ').', '#/sewa');
    return { ok: true, id: r.id };
  }
  function respondRental(id, accept) {
    const u = currentUser(); const r = getRental(id);
    if (!u || !r) return { ok: false, error: 'Permintaan sewa tidak ditemukan.' };
    if (r.ownerId !== u.id) return { ok: false, error: 'Hanya pemilik set yang bisa menjawab permintaan ini.' };
    if (r.status !== 'menunggu') return { ok: false, error: 'Permintaan ini sudah dijawab.' };
    const now = new Date().toISOString();
    if (accept) {
      const listing = getListing(r.listingId);
      if (!listing || listing.status !== 'active') return { ok: false, error: 'Listing sudah tidak aktif.' };
      r.status = 'disetujui'; r.acceptedAt = now;
      notify(r.renterId, 'offer', 'Permintaan sewa disetujui', 'Pemilik menyetujui sewa ' + (getSet(listing.setId) || {}).name + '. Lanjutkan pembayaran agar jadwal terkunci.', '#/sewa');
    } else {
      r.status = 'ditolak'; r.updatedAt = now;
      notify(r.renterId, 'offer', 'Permintaan sewa ditolak', 'Pemilik belum bisa menyewakan set pada tanggal yang dipilih. Coba tanggal lain.', '#/sewa');
    }
    save(); return { ok: true };
  }
  function payRental(id) {
    const u = currentUser(); const r = getRental(id);
    if (!u || !r) return { ok: false, error: 'Permintaan sewa tidak ditemukan.' };
    if (r.renterId !== u.id) return { ok: false, error: 'Hanya penyewa yang bisa membayar.' };
    if (r.status !== 'disetujui') return { ok: false, error: 'Sewa belum disetujui atau sudah dibayar.' };
    const listing = getListing(r.listingId);
    if (!listing || listing.status !== 'active') return { ok: false, error: 'Listing sudah tidak tersedia.' };
    const now = new Date().toISOString();
    r.status = 'berjalan'; r.paidAt = now; listing.status = 'disewakan';
    save();
    notify(r.ownerId, 'payment', 'Sewa sudah dibayar', u.name + ' membayar sewa ' + (getSet(listing.setId) || {}).name + ' (' + r.days + ' hari) beserta deposit ' + U.fmtIDR(r.deposit) + '. Siapkan set untuk diserahkan.', '#/sewa');
    return { ok: true };
  }
  function requestReturn(id) {
    const u = currentUser(); const r = getRental(id);
    if (!u || !r) return { ok: false, error: 'Sewa tidak ditemukan.' };
    if (r.renterId !== u.id) return { ok: false, error: 'Hanya penyewa yang bisa mengajukan pengembalian.' };
    if (r.status !== 'berjalan') return { ok: false, error: 'Sewa ini tidak sedang berjalan.' };
    const today = U.dateInput(0);
    const late = Math.max(0, U.daysBetween(r.endDate, today));
    r.lateDays = late; r.lateFee = late * BL.LATE_FEE_PER_DAY;
    r.status = 'pengembalian'; r.returnedRequestedAt = new Date().toISOString();
    const listing = getListing(r.listingId);
    save();
    notify(r.ownerId, 'shipping', 'Penyewa mengajukan pengembalian', u.name + ' mengembalikan ' + (getSet(listing.setId) || {}).name + '. Periksa kelengkapan lalu konfirmasi.' + (late ? ' Terlambat ' + late + ' hari.' : ''), '#/sewa');
    return { ok: true };
  }
  function confirmReturn(id) {
    const u = currentUser(); const r = getRental(id);
    if (!u || !r) return { ok: false, error: 'Sewa tidak ditemukan.' };
    if (r.ownerId !== u.id && u.role !== 'admin') return { ok: false, error: 'Hanya pemilik set yang bisa mengonfirmasi pengembalian.' };
    if (r.status !== 'pengembalian') return { ok: false, error: 'Penyewa belum mengajukan pengembalian.' };
    const now = new Date().toISOString();
    r.status = 'selesai'; r.completedAt = now; r.depositReturned = true;
    const listing = getListing(r.listingId);
    if (listing && listing.status === 'disewakan') listing.status = 'active';
    save();
    notify(r.renterId, 'payment', 'Pengembalian dikonfirmasi', 'Deposit ' + U.fmtIDR(Math.max(0, r.deposit - (r.lateFee || 0))) + ' dikembalikan' + (r.lateFee ? ' (dipotong denda keterlambatan ' + U.fmtIDR(r.lateFee) + ')' : '') + '. Tulis ulasan untuk pemilik.', '#/ulasan');
    notify(r.ownerId, 'review', 'Sewa selesai', 'Sewa ' + (listing ? (getSet(listing.setId) || {}).name : '') + ' selesai. Tulis ulasan untuk penyewa.', '#/ulasan');
    return { ok: true };
  }
  function rentalsFor(userId) {
    return S.db.rentals.filter(function (r) { return r.ownerId === userId || r.renterId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }
  function rentalState(r) {
    const today = U.dateInput(0);
    if (r.status === 'berjalan' || r.status === 'pengembalian') {
      const left = U.daysBetween(today, r.endDate);
      if (left < 0) return { key: 'late', label: 'Terlambat ' + Math.abs(left) + ' hari', tone: 'danger' };
      if (left === 0) return { key: 'due', label: 'Jatuh tempo hari ini', tone: 'danger' };
      if (left === 1) return { key: 'soon', label: 'Jatuh tempo besok', tone: 'warning' };
      return { key: 'ok', label: 'Sisa ' + left + ' hari', tone: 'info' };
    }
    return null;
  }
  function ensureRentalReminders() {
    init();
    const today = U.dateInput(0);
    S.db.rentals.forEach(function (r) {
      if (r.status !== 'berjalan') return;
      const left = U.daysBetween(today, r.endDate);
      if (left > 1) return;
      const nid = 'n_due_' + r.id;
      if (S.db.notifications.some(function (n) { return n.id === nid; })) return;
      const listing = getListing(r.listingId);
      const msg = left < 0 ? 'Sudah terlambat ' + Math.abs(left) + ' hari. Ajukan pengembalian sekarang; denda ' + U.fmtIDR(BL.LATE_FEE_PER_DAY) + '/hari memotong deposit.' : left === 0 ? 'Jatuh tempo hari ini. Ajukan pengembalian setelah set dikembalikan.' : 'Jatuh tempo besok. Siapkan set untuk dikembalikan.';
      S.db.notifications.unshift({ id: nid, userId: r.renterId, kind: 'shipping', title: 'Pengingat pengembalian sewa', body: (listing ? (getSet(listing.setId) || {}).name : 'Set') + ': ' + msg, link: '#/sewa', read: false, createdAt: new Date().toISOString() });
      save();
    });
  }

  /* ---------- Donasi ---------- */
  function createDonationRequest(data) {
    init();
    const u = currentUser();
    if (!u) return { ok: false, error: 'Silakan masuk untuk meminta donasi.' };
    const listing = getListing(data.listingId);
    if (!listing || listing.status !== 'active' || listing.type !== 'donasi') return { ok: false, error: 'Listing donasi ini sudah tidak tersedia.' };
    if (listing.sellerId === u.id) return { ok: false, error: 'Kamu pemilik listing ini.' };
    const msg = String(data.message || '').trim();
    if (msg.length < 15) return { ok: false, field: 'message', error: 'Ceritakan minimal 15 karakter: untuk siapa set ini akan dipakai.' };
    if (S.db.donations.some(function (d) { return d.listingId === listing.id && d.recipientId === u.id && d.status === 'menunggu'; })) return { ok: false, error: 'Kamu sudah punya permintaan yang menunggu untuk listing ini.' };
    const now = new Date().toISOString();
    const d = { id: U.uid('d'), listingId: listing.id, ownerId: listing.sellerId, recipientId: u.id, recipientType: 'user', recipientName: u.name + (u.org ? ' (' + u.org + ')' : ''), message: msg, status: 'menunggu', createdAt: now, timeline: [{ label: 'Permintaan donasi dikirim', at: now, done: true }], resi: '' };
    S.db.donations.unshift(d); save();
    notify(listing.sellerId, 'offer', 'Permintaan donasi baru', u.name + ' meminta ' + (getSet(listing.setId) || {}).name + ' untuk ' + (u.org || 'kebutuhan pribadi') + '.', '#/donasi');
    return { ok: true, id: d.id };
  }
  function respondDonation(id, accept) {
    const u = currentUser(); const d = getDonation(id);
    if (!u || !d) return { ok: false, error: 'Permintaan donasi tidak ditemukan.' };
    if (d.ownerId !== u.id) return { ok: false, error: 'Hanya pemilik listing yang bisa memilih penerima.' };
    if (d.status !== 'menunggu') return { ok: false, error: 'Permintaan ini sudah diproses.' };
    const now = new Date().toISOString();
    const listing = getListing(d.listingId);
    const setName = listing ? (getSet(listing.setId) || {}).name : 'set';
    if (accept) {
      if (!listing || listing.status !== 'active') return { ok: false, error: 'Listing sudah tidak aktif.' };
      d.status = 'diterima'; d.timeline.push({ label: 'Pemilik memilih kamu sebagai penerima', at: now, done: true });
      listing.status = 'didonasikan'; listing.soldTo = d.recipientId; listing.soldAt = now;
      S.db.donations.forEach(function (other) {
        if (other.id !== d.id && other.listingId === d.listingId && other.status === 'menunggu') {
          other.status = 'ditolak'; other.timeline.push({ label: 'Penerima lain yang dipilih pemilik', at: now, done: true });
          notify(other.recipientId, 'offer', 'Permintaan donasi belum berhasil', setName + ' sudah diberikan kepada penerima lain. Masih ada set donasi lain di katalog.', '#/donasi');
        }
      });
      notify(d.recipientId, 'offer', 'Kamu dipilih sebagai penerima donasi', 'Pemilik akan mengirim ' + setName + '. Koordinasikan pengiriman lewat halaman Donasi.', '#/donasi');
    } else {
      d.status = 'ditolak'; d.timeline.push({ label: 'Belum bisa dipenuhi pemilik', at: now, done: true });
      notify(d.recipientId, 'offer', 'Permintaan donasi belum berhasil', 'Pemilik belum bisa memberikan ' + setName + ' untuk permintaanmu.', '#/donasi');
    }
    save(); return { ok: true };
  }
  function donateToInstitution(data) {
    const u = currentUser(); const listing = getListing(data.listingId);
    if (!u) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
    if (!listing || listing.sellerId !== u.id) return { ok: false, error: 'Hanya pemilik listing yang bisa menyalurkan donasi.' };
    if (listing.status !== 'active' || listing.type !== 'donasi') return { ok: false, error: 'Listing donasi ini sudah diproses.' };
    const inst = BL.INSTITUTIONS.find(function (i) { return i.id === data.institutionId; });
    if (!inst) return { ok: false, field: 'institutionId', error: 'Pilih lembaga mitra tujuan donasi.' };
    const now = new Date().toISOString();
    const d = { id: U.uid('d'), listingId: listing.id, ownerId: u.id, recipientId: inst.id, recipientType: 'lembaga', recipientName: inst.name, message: 'Disalurkan langsung ke lembaga mitra.', status: 'diterima', createdAt: now, timeline: [{ label: 'Pemilik menyalurkan donasi ke ' + inst.name, at: now, done: true }], resi: '' };
    S.db.donations.unshift(d);
    listing.status = 'didonasikan'; listing.soldTo = inst.id; listing.soldAt = now;
    S.db.donations.forEach(function (other) {
      if (other.id !== d.id && other.listingId === d.listingId && other.status === 'menunggu') {
        other.status = 'ditolak'; other.timeline.push({ label: 'Pemilik menyalurkan ke lembaga mitra', at: now, done: true });
        notify(other.recipientId, 'offer', 'Permintaan donasi belum berhasil', (getSet(listing.setId) || {}).name + ' disalurkan ke lembaga mitra. Masih ada set donasi lain di katalog.', '#/donasi');
      }
    });
    save(); return { ok: true, id: d.id };
  }
  function shipDonation(id, resi) {
    const u = currentUser(); const d = getDonation(id);
    if (!u || !d) return { ok: false, error: 'Donasi tidak ditemukan.' };
    if (d.ownerId !== u.id) return { ok: false, error: 'Hanya pemilik listing yang bisa mengirim donasi.' };
    if (d.status !== 'diterima') return { ok: false, error: 'Donasi belum siap dikirim.' };
    const r = String(resi || '').trim();
    if (r.length < 4) return { ok: false, field: 'resi', error: 'Isi nomor resi atau catatan penyerahan (minimal 4 karakter).' };
    const now = new Date().toISOString();
    d.status = 'dikirim'; d.resi = r; d.timeline.push({ label: 'Donasi dikirim/dijemput', at: now, done: true });
    save();
    if (d.recipientType === 'user') notify(d.recipientId, 'shipping', 'Donasi sedang dikirim', 'Pemilik mengirim ' + (getSet((getListing(d.listingId) || {}).setId) || {}).name + ' dengan resi ' + r + '. Konfirmasi setelah diterima.', '#/donasi');
    return { ok: true };
  }
  function receiveDonation(id) {
    const u = currentUser(); const d = getDonation(id);
    if (!u || !d) return { ok: false, error: 'Donasi tidak ditemukan.' };
    const allowed = d.recipientType === 'lembaga' ? (d.ownerId === u.id || u.role === 'admin') : (d.recipientId === u.id || u.role === 'admin');
    if (!allowed) return { ok: false, error: 'Hanya penerima yang bisa mengonfirmasi donasi diterima.' };
    if (d.status !== 'dikirim') return { ok: false, error: 'Donasi belum dalam status pengiriman.' };
    const now = new Date().toISOString();
    d.status = 'selesai'; d.timeline.push({ label: 'Penerima mengonfirmasi donasi diterima', at: now, done: true });
    save();
    notify(d.ownerId, 'review', 'Donasi sudah diterima', d.recipientName + ' mengonfirmasi ' + (getSet((getListing(d.listingId) || {}).setId) || {}).name + ' sudah diterima. Terima kasih sudah berbagi!', '#/ulasan');
    notify(d.recipientId, 'review', 'Donasi sudah diterima', 'Tulis ulasan untuk pemilik donasi agar cerita berbagi ini terlihat oleh orang lain.', '#/ulasan');
    return { ok: true };
  }
  function donationsFor(userId) {
    return S.db.donations.filter(function (d) { return d.ownerId === userId || d.recipientId === userId; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
  }

  /* ---------- Ulasan ---------- */
  function reviewableFor(userId) {
    const out = [];
    S.db.orders.forEach(function (o) {
      if (o.status !== 'selesai') return;
      if (o.buyerId === userId) out.push({ refType: 'order', refId: o.id, listingId: o.items[0].listingId, targetId: o.sellerId, role: 'Penjual', date: o.selesaiAt, title: 'Pembelian ' + o.code });
      if (o.sellerId === userId) out.push({ refType: 'order', refId: o.id, listingId: o.items[0].listingId, targetId: o.buyerId, role: 'Pembeli', date: o.selesaiAt, title: 'Penjualan ' + o.code });
    });
    S.db.swaps.forEach(function (s) {
      if (s.status !== 'selesai') return;
      const listingId = s.requesterId === userId ? s.offeredListingId : s.listingId;
      if (s.ownerId === userId) out.push({ refType: 'swap', refId: s.id, listingId: listingId, targetId: s.requesterId, role: 'Mitra tukar', date: s.updatedAt, title: 'Tukar set' });
      if (s.requesterId === userId) out.push({ refType: 'swap', refId: s.id, listingId: listingId, targetId: s.ownerId, role: 'Mitra tukar', date: s.updatedAt, title: 'Tukar set' });
    });
    S.db.rentals.forEach(function (r) {
      if (r.status !== 'selesai') return;
      if (r.ownerId === userId) out.push({ refType: 'rental', refId: r.id, listingId: r.listingId, targetId: r.renterId, role: 'Penyewa', date: r.completedAt, title: 'Sewa ' + r.days + ' hari' });
      if (r.renterId === userId) out.push({ refType: 'rental', refId: r.id, listingId: r.listingId, targetId: r.ownerId, role: 'Pemilik set', date: r.completedAt, title: 'Sewa ' + r.days + ' hari' });
    });
    S.db.donations.forEach(function (d) {
      if (d.status !== 'selesai' || d.recipientType !== 'user') return;
      const date = (d.timeline[d.timeline.length - 1] || {}).at;
      if (d.ownerId === userId) out.push({ refType: 'donation', refId: d.id, listingId: d.listingId, targetId: d.recipientId, role: 'Penerima donasi', date: date, title: 'Donasi set' });
      if (d.recipientId === userId) out.push({ refType: 'donation', refId: d.id, listingId: d.listingId, targetId: d.ownerId, role: 'Pemberi donasi', date: date, title: 'Donasi set' });
    });
    out.forEach(function (x) {
      x.done = S.db.reviews.some(function (r) { return r.refType === x.refType && r.refId === x.refId && r.authorId === userId; });
      x.targetName = displayName(x.targetId);
    });
    return out.sort(function (a, b) { return new Date(b.date || 0) - new Date(a.date || 0); });
  }
  function addReview(data) {
    const u = currentUser(); if (!u) return { ok: false, error: 'Silakan masuk terlebih dahulu.' };
    const list = reviewableFor(u.id);
    const item = list.find(function (x) { return x.refType === data.refType && x.refId === data.refId; });
    if (!item) return { ok: false, error: 'Ulasan hanya bisa ditulis oleh pihak yang bertransaksi setelah transaksi selesai.' };
    if (item.done) return { ok: false, error: 'Kamu sudah menulis ulasan untuk transaksi ini.' };
    const rating = Math.round(Number(data.rating));
    if (!(rating >= 1 && rating <= 5)) return { ok: false, field: 'rating', error: 'Pilih rating 1 sampai 5 bintang.' };
    const text = String(data.text || '').trim();
    if (text.length < 10) return { ok: false, field: 'text', error: 'Tulis ulasan minimal 10 karakter agar bermanfaat.' };
    S.db.reviews.unshift({ id: U.uid('r'), refType: item.refType, refId: item.refId, listingId: item.listingId, authorId: u.id, targetId: item.targetId, rating: rating, text: text.slice(0, 600), createdAt: new Date().toISOString() });
    save();
    notify(item.targetId, 'review', 'Ulasan baru diterima', u.name + ' memberi ' + rating + ' bintang: "' + text.slice(0, 60) + (text.length > 60 ? '…' : '') + '"', '#/profil/' + item.targetId);
    return { ok: true };
  }

  /* ---------- Laporan ---------- */
  function addReport(data) {
    init();
    const u = currentUser(); if (!u) return { ok: false, error: 'Silakan masuk untuk melaporkan listing.' };
    const l = getListing(data.listingId);
    if (!l) return { ok: false, error: 'Listing tidak ditemukan.' };
    if (l.sellerId === u.id) return { ok: false, error: 'Kamu tidak bisa melaporkan listing sendiri.' };
    if (BL.REPORT_REASONS.indexOf(data.reason) < 0) return { ok: false, field: 'reason', error: 'Pilih alasan laporan.' };
    const note = String(data.note || '').trim();
    if (data.reason === 'Lainnya' && note.length < 10) return { ok: false, field: 'note', error: 'Jelaskan alasanmu minimal 10 karakter.' };
    if (S.db.reports.some(function (r) { return r.listingId === l.id && r.reporterId === u.id && r.status === 'terbuka'; })) return { ok: false, error: 'Kamu sudah melaporkan listing ini dan laporan sedang ditinjau.' };
    S.db.reports.unshift({ id: U.uid('rp'), listingId: l.id, reporterId: u.id, reason: data.reason, note: note.slice(0, 400), status: 'terbuka', createdAt: new Date().toISOString(), action: '' });
    save();
    S.db.users.filter(function (x) { return x.role === 'admin'; }).forEach(function (a) {
      notify(a.id, 'admin', 'Laporan listing baru', l.code + ' dilaporkan: ' + data.reason + '.', '#/admin/laporan');
    });
    return { ok: true };
  }
  function resolveReport(id, action) {
    const u = currentUser();
    if (!u || u.role !== 'admin') return { ok: false, error: 'Hanya admin yang bisa menangani laporan.' };
    const rp = S.db.reports.find(function (x) { return x.id === id; });
    if (!rp || rp.status !== 'terbuka') return { ok: false, error: 'Laporan sudah ditangani.' };
    const l = getListing(rp.listingId);
    const now = new Date().toISOString();
    if (action === 'hide') {
      if (l && ['active', 'menunggu'].indexOf(l.status) >= 0) { l.status = 'disembunyikan'; l.hideReason = 'Dilaporkan: ' + rp.reason; }
      rp.status = 'ditangani'; rp.action = 'Listing disembunyikan'; rp.handledAt = now;
      if (l) notify(l.sellerId, 'admin', 'Listing disembunyikan admin', 'Listing ' + l.code + ' (' + (getSet(l.setId) || {}).name + ') disembunyikan setelah dilaporkan: ' + rp.reason + '. Perbaiki lalu ajukan ulang lewat halaman Listing saya.', '#/akun/listing');
      notify(rp.reporterId, 'admin', 'Laporan ditindaklanjuti', 'Terima kasih. Listing ' + (l ? l.code : '') + ' sudah disembunyikan.', '#/katalog');
    } else {
      rp.status = 'ditutup'; rp.action = 'Laporan diabaikan'; rp.handledAt = now;
      notify(rp.reporterId, 'admin', 'Laporan selesai ditinjau', 'Listing ' + (l ? l.code : '') + ' dinilai belum melanggar aturan. Terima kasih sudah melapor.', '#/katalog');
    }
    save(); return { ok: true };
  }

  /* ---------- Admin ---------- */
  function reviewListing(id, approve, reason) {
    const u = currentUser();
    if (!u || u.role !== 'admin') return { ok: false, error: 'Hanya admin yang bisa memverifikasi listing.' };
    const l = getListing(id);
    if (!l) return { ok: false, error: 'Listing tidak ditemukan.' };
    if (l.status !== 'menunggu') return { ok: false, error: 'Listing ini tidak sedang menunggu verifikasi.' };
    const set = getSet(l.setId) || {};
    if (approve) {
      l.status = 'active'; l.rejectionReason = '';
      notify(l.sellerId, 'admin', 'Listing disetujui', 'Listing ' + set.name + ' (' + l.code + ') sudah tampil di katalog.', '#/listing/' + l.id);
    } else {
      const r = String(reason || '').trim();
      if (r.length < 8) return { ok: false, field: 'reason', error: 'Tulis alasan penolakan minimal 8 karakter agar penjual bisa memperbaiki.' };
      l.status = 'ditolak'; l.rejectionReason = r;
      notify(l.sellerId, 'admin', 'Listing perlu diperbaiki', 'Listing ' + set.name + ' ditolak admin: ' + r + '. Perbaiki lalu kirim ulang.', '#/akun/listing');
    }
    save(); return { ok: true };
  }
  function toggleBlock(userId) {
    const u = currentUser();
    if (!u || u.role !== 'admin') return { ok: false, error: 'Hanya admin yang bisa memblokir pengguna.' };
    const target = getUser(userId);
    if (!target) return { ok: false, error: 'Pengguna tidak ditemukan.' };
    if (target.id === u.id) return { ok: false, error: 'Admin tidak bisa memblokir akunnya sendiri.' };
    if (target.role === 'admin') return { ok: false, error: 'Akun admin lain tidak bisa diblokir.' };
    target.blocked = !target.blocked;
    if (target.blocked) {
      S.db.listings.forEach(function (l) {
        if (l.sellerId === target.id && ['active', 'menunggu'].indexOf(l.status) >= 0) { l.status = 'disembunyikan'; l.hideReason = 'Akun diblokir admin'; }
      });
      S.db.notifications.unshift({ id: U.uid('n'), userId: target.id, kind: 'admin', title: 'Akun diblokir admin', body: 'Akunmu diblokir sementara dan listing aktif disembunyikan. Hubungi admin@brickloop.id.', link: '#/', read: false, createdAt: new Date().toISOString() });
    } else {
      S.db.listings.forEach(function (l) {
        if (l.sellerId === target.id && l.status === 'disembunyikan' && l.hideReason === 'Akun diblokir admin') { l.status = 'menunggu'; l.hideReason = ''; }
      });
      S.db.notifications.unshift({ id: U.uid('n'), userId: target.id, kind: 'admin', title: 'Akun diaktifkan kembali', body: 'Blokir akunmu sudah dicabut. Listing yang sebelumnya disembunyikan masuk antrean verifikasi ulang.', link: '#/akun/listing', read: false, createdAt: new Date().toISOString() });
    }
    save();
    // jika pengguna yang diblokir sedang login di perangkat ini, sesi dipertahankan tetapi aksi ditolak di UI; keluar otomatis lebih aman
    return { ok: true, blocked: target.blocked };
  }
  function pendingListings() { return S.db.listings.filter(function (l) { return l.status === 'menunggu'; }).sort(function (a, b) { return new Date(a.createdAt) - new Date(b.createdAt); }); }
  function openReports() { return S.db.reports.filter(function (r) { return r.status === 'terbuka'; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }); }

  /* ---------- Kalkulator nilai bekas (F12) ---------- */
  function estimatePrice(setId, conditionKey, completenessPct) {
    const set = getSet(setId); const cond = BL.CONDITIONS[conditionKey];
    if (!set || !cond) return null;
    const pct = Math.max(0, Math.min(100, Number(completenessPct))) / 100;
    const compFactor = conditionKey === 'baru_segel' ? 1 : (0.55 + 0.45 * pct);
    const mid = set.rrp * cond.factor * compFactor;
    const round5 = function (x) { return Math.round(x / 5000) * 5000; };
    return {
      setId: set.id, setName: set.name, condition: cond.label, pct: Math.round(pct * 100),
      low: round5(mid * 0.88), high: round5(mid * 1.12), mid: round5(mid), rrp: set.rrp,
      perPiece: Math.round((mid / set.pieces) / 10) * 10
    };
  }

  /* ---------- Ide bangun (F13) ---------- */
  function suggestIdeas(setIds) {
    const sets = (setIds || []).map(getSet).filter(Boolean);
    const traits = {};
    let totalPieces = 0;
    sets.forEach(function (s) { totalPieces += s.pieces; (s.traits || []).forEach(function (t) { traits[t] = true; }); });
    return BL.BUILD_IDEAS.map(function (idea) {
      const missingTraits = idea.traits.filter(function (t) { return !traits[t]; });
      const haveTraits = idea.traits.length - missingTraits.length;
      const traitRatio = haveTraits / idea.traits.length;
      const pieceRatio = Math.min(1, totalPieces / idea.pieces);
      const score = Math.round((traitRatio * 0.65 + pieceRatio * 0.35) * 100);
      return {
        idea: idea, score: score, missingTraits: missingTraits, missingPieces: Math.max(0, idea.pieces - totalPieces),
        canBuild: missingTraits.length === 0 && totalPieces >= idea.pieces, totalPieces: totalPieces
      };
    }).sort(function (a, b) { return b.score - a.score; });
  }

  /* ---------- Dampak (F14) ---------- */
  function weightKg(pieces) { return Math.round((pieces * 0.0016 + 0.15) * 10) / 10; }
  function impact() {
    init();
    const circ = { jual: { count: 0, pieces: 0 }, tukar: { count: 0, pieces: 0 }, sewa: { count: 0, pieces: 0 }, donasi: { count: 0, pieces: 0 } };
    const add = function (type, pieces, n) { circ[type].count += (n || 1); circ[type].pieces += pieces * (n || 1); };
    S.db.orders.forEach(function (o) {
      if (o.status !== 'selesai') return;
      o.items.forEach(function (it) { const l = getListing(it.listingId); const s = l ? getSet(l.setId) : null; if (s) add('jual', s.pieces); });
    });
    S.db.swaps.forEach(function (sw) {
      if (sw.status !== 'selesai') return;
      [sw.listingId, sw.offeredListingId].forEach(function (id) { const l = getListing(id); const s = l ? getSet(l.setId) : null; if (s) add('tukar', s.pieces); });
    });
    const seenRental = {};
    S.db.rentals.forEach(function (r) {
      if (r.status !== 'selesai' && r.status !== 'berjalan' && r.status !== 'pengembalian') return;
      const l = getListing(r.listingId); const s = l ? getSet(l.setId) : null;
      if (s && !seenRental[l.id]) { seenRental[l.id] = true; add('sewa', s.pieces); }
    });
    S.db.donations.forEach(function (d) {
      if (d.status !== 'selesai') return;
      const l = getListing(d.listingId); const s = l ? getSet(l.setId) : null; if (s) add('donasi', s.pieces);
    });
    let setsOut = 0, pieces = 0;
    Object.keys(circ).forEach(function (k) { setsOut += circ[k].count; pieces += circ[k].pieces; });
    const kg = Math.round(pieces * 0.0016 * 10) / 10;
    const co2 = Math.round(kg * 3.2 * 10) / 10;
    const activeCount = S.db.listings.filter(function (l) { return l.status === 'active'; }).length;
    return { circ: circ, sets: setsOut, pieces: pieces, kg: kg, co2: co2, activeCount: activeCount, target: 100 };
  }
  function userImpact(userId) {
    init();
    let count = 0, pieces = 0;
    S.db.orders.forEach(function (o) { if (o.status === 'selesai' && (o.buyerId === userId || o.sellerId === userId)) o.items.forEach(function (it) { const l = getListing(it.listingId); const s = l && getSet(l.setId); if (s) { count++; pieces += s.pieces; } }); });
    S.db.swaps.forEach(function (sw) { if (sw.status === 'selesai' && (sw.ownerId === userId || sw.requesterId === userId)) { [sw.listingId, sw.offeredListingId].forEach(function (id) { const l = getListing(id); const s = l && getSet(l.setId); if (s) { count++; pieces += s.pieces; } }); } });
    S.db.rentals.forEach(function (r) { if (['selesai', 'berjalan', 'pengembalian'].indexOf(r.status) >= 0 && (r.ownerId === userId || r.renterId === userId)) { const l = getListing(r.listingId); const s = l && getSet(l.setId); if (s) { count++; pieces += s.pieces; } } });
    S.db.donations.forEach(function (d) { if (d.status === 'selesai' && (d.ownerId === userId || d.recipientId === userId)) { const l = getListing(d.listingId); const s = l && getSet(l.setId); if (s) { count++; pieces += s.pieces; } } });
    return { count: count, pieces: pieces, kg: Math.round(pieces * 0.0016 * 10) / 10 };
  }

  /* ---------- Ekspor / impor data ---------- */
  function exportData() { return JSON.stringify(S.db, null, 2); }
  function importData(json) {
    try {
      const db = JSON.parse(json);
      if (!db || !Array.isArray(db.users) || !Array.isArray(db.listings)) return { ok: false, error: 'Berkas tidak dikenali sebagai data BrickLoop.' };
      db.version = 1; db.carts = db.carts || {}; db.customSets = db.customSets || {};
      S.db = db; save(); return { ok: true };
    } catch (e) { return { ok: false, error: 'Berkas bukan JSON yang valid.' }; }
  }

  BL.store = {
    init: init, resetDemo: resetDemo, raw: function () { return S.db; },
    currentUser: currentUser, isAdmin: isAdmin, login: login, register: register, logout: logout, updateProfile: updateProfile, changePassword: changePassword,
    getUser: getUser, getSet: getSet, getListing: getListing, displayName: displayName,
    completeness: completeness, sellerStats: sellerStats, reviewsFor: reviewsFor, reviewsAboutListing: reviewsAboutListing,
    searchListings: searchListings, listingPrice: listingPrice, activeListings: activeListings, listingsBySeller: listingsBySeller, publicListingsBySeller: publicListingsBySeller,
    notify: notify, notificationsFor: notificationsFor, unreadCount: unreadCount, markRead: markRead, markAllRead: markAllRead,
    saveListing: saveListing, archiveListing: archiveListing, addView: addView,
    cartIds: cartIds, cartItems: cartItems, cartCount: cartCount, addToCart: addToCart, removeFromCart: removeFromCart, clearCart: clearCart,
    ORDER_STATUS: ORDER_STATUS, SWAP_STATUS: SWAP_STATUS, RENTAL_STATUS: RENTAL_STATUS, DONATION_STATUS: DONATION_STATUS,
    getOrder: getOrder, getSwap: getSwap, getRental: getRental, getDonation: getDonation,
    createOrder: createOrder, payOrder: payOrder, cancelOrder: cancelOrder, shipOrder: shipOrder, receiveOrder: receiveOrder, ordersFor: ordersFor,
    createSwap: createSwap, respondSwap: respondSwap, shipSwap: shipSwap, receiveSwap: receiveSwap, swapsFor: swapsFor,
    rentalQuote: rentalQuote, createRental: createRental, respondRental: respondRental, payRental: payRental, requestReturn: requestReturn, confirmReturn: confirmReturn, rentalsFor: rentalsFor, rentalState: rentalState, ensureRentalReminders: ensureRentalReminders,
    createDonationRequest: createDonationRequest, respondDonation: respondDonation, donateToInstitution: donateToInstitution, shipDonation: shipDonation, receiveDonation: receiveDonation, donationsFor: donationsFor,
    reviewableFor: reviewableFor, addReview: addReview,
    addReport: addReport, resolveReport: resolveReport,
    reviewListing: reviewListing, toggleBlock: toggleBlock, pendingListings: pendingListings, openReports: openReports,
    estimatePrice: estimatePrice, suggestIdeas: suggestIdeas, impact: impact, userImpact: userImpact, weightKg: weightKg,
    exportData: exportData, importData: importData
  };
})();
