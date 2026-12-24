/* BrickLoop — tampilan: beranda, katalog, detail listing, profil publik */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});
  BL.views = BL.views || {};
  const U = BL.util, S = BL.store, C = BL.components;
  const esc = U.esc, icon = U.icon;

  /* =========================================================
     BERANDA (marketing surface)
     ========================================================= */
  function heroLoopSvg() {
    const colors = ['#1F4FE0', '#E0422E', '#FFC83D', '#17875A', '#57B7F5', '#101828', '#1F4FE0', '#E0422E', '#FFC83D', '#17875A'];
    let s = '<svg class="loop-svg" viewBox="0 0 520 520" role="presentation" aria-hidden="true">';
    s += '<circle cx="260" cy="260" r="176" fill="none" stroke="#101828" stroke-width="2" stroke-dasharray="4 10" opacity="0.25"/>';
    for (let i = 0; i < 10; i++) {
      const ang = i * 36;
      const col = colors[i];
      const dark = col === '#101828' || col === '#1F4FE0' || col === '#E0422E' || col === '#17875A';
      s += '<g transform="rotate(' + ang + ' 260 260) translate(206 22)">';
      s += '<rect x="0" y="0" width="108" height="42" rx="10" fill="' + col + '" stroke="#101828" stroke-width="2.5"/>';
      s += '<rect x="16" y="-8" width="26" height="10" rx="3.5" fill="' + col + '" stroke="#101828" stroke-width="2.5"/>';
      s += '<rect x="66" y="-8" width="26" height="10" rx="3.5" fill="' + col + '" stroke="#101828" stroke-width="2.5"/>';
      s += '</g>';
    }
    s += '<circle cx="260" cy="260" r="122" fill="#FFFFFF" stroke="#101828" stroke-width="2.5"/>';
    s += '<text x="260" y="238" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="54" fill="#101828">Brick</text>';
    s += '<text x="260" y="294" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="54" fill="#1F4FE0">Loop</text>';
    s += '<text x="260" y="326" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="600" font-size="13" fill="#475467">jual · tukar · sewa · donasi</text>';
    s += '</svg>';
    return s;
  }

  BL.views['/'] = {
    render: function () {
      const active = S.activeListings();
      const featured = active.slice().sort(function (a, b) { return (b.views || 0) - (a.views || 0); }).slice(0, 4);
      const imp = S.impact();
      const allReviews = S.reviewsFor ? S.raw().reviews : [];
      const avg = allReviews.length ? allReviews.reduce(function (a, r) { return a + r.rating; }, 0) / allReviews.length : 0;
      const sample = S.getListing('l_falcon');
      const sampleComp = sample ? S.completeness(sample) : null;
      const sampleRows = sampleComp ? sampleComp.rows.filter(function (r) { return r.missing > 0; }) : [];

      let h = '';
      /* HERO */
      h += '<section class="hero"><div class="wrap hero-grid">' +
        '<div class="hero-copy">' +
        '<h1 class="hero-title">Baloknya sama.<br><span class="hl hl--blue">Ceritanya</span> <span class="hl hl--red">baru.</span></h1>' +
        '<p class="hero-lead">Jual, tukar, sewa, atau donasikan set LEGO bekas keluargamu. Setiap listing menunjukkan daftar balok resmi dan bagian yang hilang sebelum kamu membayar.</p>' +
        '<div class="hero-cta"><a class="btn btn-primary btn-lg" href="#/katalog">Jelajahi katalog</a><a class="btn btn-secondary btn-lg" href="#/jual">Jual set bekasmu</a></div>' +
        '<ul class="hero-proof">' +
        '<li><span class="proof-ico">' + icon('shield', 20) + '</span><div><strong>Cek kelengkapan</strong><span>Daftar balok resmi dibanding klaim penjual</span></div></li>' +
        '<li><span class="proof-ico">' + icon('lock', 20) + '</span><div><strong>Bayar lewat platform</strong><span>Status bayar dan resi tercatat di pesanan</span></div></li>' +
        '<li><span class="proof-ico">' + icon('star', 20) + '</span><div><strong>Ulasan asli</strong><span>Hanya dari pihak yang bertransaksi</span></div></li>' +
        '</ul></div>' +
        '<div class="hero-art">' +
        '<div class="hero-loop">' + heroLoopSvg() + '</div>' +
        '<div class="float-card float-card--comp"><div class="float-head"><span class="mini-art" style="background:#1D2939;color:#FFC83D">75257</span><div><strong>Millennium Falcon</strong><span>Klaim penjual</span></div></div>' +
        '<div class="meter"><span style="width:99.6%"></span></div><p class="float-meta"><strong>99,6% lengkap</strong><span>6 dari 1.353 bagian hilang</span></p></div>' +
        '<div class="float-card float-card--offer"><span class="float-check">' + icon('check', 16) + '</span><div><strong>Tawaran tukar diterima</strong><span>A-Frame Cabin ⇄ Cozy House</span></div></div>' +
        '<div class="sticker sticker--red sticker--float">Tanpa logo resmi. Tetap rapi.</div>' +
        '</div>' +
        '</div></section>';

      /* STATS STRIP */
      h += '<section class="stats-strip" aria-label="Ringkasan komunitas"><div class="wrap stats-grid">' +
        '<div class="stat"><span class="stat-value">' + U.fmtNum(active.length) + '</span><span class="stat-label">listing aktif</span></div>' +
        '<div class="stat"><span class="stat-value">' + U.fmtNum(imp.sets) + '</span><span class="stat-label">set sudah berputar</span></div>' +
        '<div class="stat"><span class="stat-value">' + U.fmtNum(imp.kg) + ' kg</span><span class="stat-label">perkiraan balok tersirkulasi</span></div>' +
        '<div class="stat"><span class="stat-value">' + (avg ? avg.toFixed(1).replace('.', ',') + ' / 5' : '—') + '</span><span class="stat-label">rata-rata ulasan</span></div>' +
        '</div></section>';

      /* CARA KERJA */
      h += '<section class="section"><div class="wrap">' +
        '<div class="section-head"><h2 class="section-title">Dari kotak debu ke rak berikutnya</h2><p class="section-lead">Empat langkah yang sama untuk semua jenis transaksi.</p></div>' +
        '<ol class="steps">' +
        '<li class="step"><span class="step-num">1</span><h3>Unggah set dan cek daftar balok</h3><p>Pilih nomor set, tandai kelompok balok yang hilang, lalu unggah foto asli setmu.</p></li>' +
        '<li class="step"><span class="step-num">2</span><h3>Admin memeriksa listing</h3><p>Listing baru tampil di katalog setelah lolos verifikasi. Laporan pengguna ditangani di panel admin.</p></li>' +
        '<li class="step"><span class="step-num">3</span><h3>Transaksi lewat platform</h3><p>Beli, ajukan tukar, sewa dengan deposit, atau minta donasi. Pembayaran dan resi tercatat di halaman pesanan.</p></li>' +
        '<li class="step"><span class="step-num">4</span><h3>Konfirmasi dan beri ulasan</h3><p>Setelah paket diterima atau set dikembalikan, kedua pihak bisa saling menilai.</p></li>' +
        '</ol></div></section>';

      /* EMPAT JALUR */
      h += '<section class="section section--tint"><div class="wrap">' +
        '<div class="section-head"><h2 class="section-title">Empat jalan untuk set bekasmu</h2><p class="section-lead">Pilih yang paling masuk akal untuk kotak yang sudah menumpuk.</p></div>' +
        '<div class="lanes">' +
        '<a class="lane lane--jual" href="#/katalog?type=jual"><span class="lane-tag">Jual</span><h3>Ubah jadi dana set berikutnya</h3><p>Pasang harga, tunjukkan kelengkapan, pembeli membayar lewat platform dan melacak resi.</p><span class="lane-link">Lihat listing dijual ' + icon('arrowRight', 18) + '</span></a>' +
        '<a class="lane lane--tukar" href="#/katalog?type=tukar"><span class="lane-tag">Tukar</span><h3>Ganti variasi tanpa beli baru</h3><p>Ajukan set milikmu sebagai penawaran. Pemilik listing menerima atau menolak, lalu kalian saling kirim.</p><span class="lane-link">Lihat listing tukar ' + icon('arrowRight', 18) + '</span></a>' +
        '<a class="lane lane--sewa" href="#/katalog?type=sewa"><span class="lane-tag">Sewa</span><h3>Pinjam untuk pameran atau proyek</h3><p>Pilih tanggal, bayar sewa dan deposit. Pengingat pengembalian muncul menjelang jatuh tempo.</p><span class="lane-link">Lihat listing sewa ' + icon('arrowRight', 18) + '</span></a>' +
        '<a class="lane lane--donasi" href="#/katalog?type=donasi"><span class="lane-tag">Donasi</span><h3>Berikan ke sekolah atau panti</h3><p>Pilih penerima dari permintaan masuk, atau salurkan langsung ke lembaga mitra di Denpasar dan Gianyar.</p><span class="lane-link">Lihat listing donasi ' + icon('arrowRight', 18) + '</span></a>' +
        '</div></div></section>';

      /* SET BARU MASUK */
      h += '<section class="section"><div class="wrap">' +
        '<div class="section-head section-head--row"><div><h2 class="section-title">Lagi ramai dilihat</h2><p class="section-lead">Listing aktif dengan kunjungan terbanyak minggu ini.</p></div><a class="link-more" href="#/katalog">Semua listing ' + icon('arrowRight', 16) + '</a></div>' +
        '<div class="listing-grid">' + featured.map(function (l) { return C.listingCard(l); }).join('') + '</div>' +
        '</div></section>';

      /* CEK KELENGKAPAN */
      if (sample && sampleComp) {
        h += '<section class="section section--tint"><div class="wrap split">' +
          '<div class="split-copy"><p class="sticker sticker--blue">Cek kelengkapan set</p>' +
          '<h2 class="section-title">Tahu apa yang hilang sebelum bayar</h2>' +
          '<p class="section-lead">Setiap nomor set punya daftar kelompok balok. Penjual mengklaim jumlah yang masih ada, dan BrickLoop menampilkan selisihnya di halaman listing.</p>' +
          '<ul class="check-list">' +
          '<li>' + icon('check', 18) + '<span>Ringkasan resmi per kelompok balok, bukan klaim "lengkap" tanpa bukti.</span></li>' +
          '<li>' + icon('check', 18) + '<span>Baris yang kurang ditandai jelas beserta jumlahnya.</span></li>' +
          '<li>' + icon('check', 18) + '<span>Persentase kelengkapan muncul di kartu katalog.</span></li>' +
          '</ul><a class="btn btn-secondary" href="#/listing/' + esc(sample.id) + '">Lihat contoh di listing Falcon</a></div>' +
          '<div class="demo-panel panel"><div class="demo-panel-head"><div><strong>' + esc(sample.setId) + ' · Millennium Falcon</strong><span>Diklaim ' + esc(sampleComp.claimed) + ' dari ' + esc(sampleComp.total) + ' bagian</span></div><span class="chip chip--info">' + esc(String(sampleComp.pct).replace('.', ',')) + '% lengkap</span></div>' +
          '<table class="mini-table"><thead><tr><th>Kelompok</th><th class="num">Resmi</th><th class="num">Klaim</th><th>Status</th></tr></thead><tbody>' +
          sampleComp.rows.slice(0, 5).map(function (r) {
            return '<tr><td>' + esc(r.name) + '</td><td class="num">' + r.official + '</td><td class="num">' + r.claimed + '</td><td>' + (r.missing ? '<span class="pill pill--tone-danger">Kurang ' + r.missing + '</span>' : '<span class="pill pill--tone-success">Lengkap</span>') + '</td></tr>';
          }).join('') +
          (sampleRows.length ? '<tr class="mini-more"><td colspan="4">+' + (sampleComp.rows.length - 5) + ' kelompok lain, termasuk ' + sampleRows.length + ' kelompok yang kurang</td></tr>' : '') +
          '</tbody></table></div></div></section>';
      }

      /* CTA */
      h += '<section class="section section--cta"><div class="wrap"><div class="cta-band">' +
        '<div><h2>Ada set yang sudah lama tidak dirakit?</h2><p>Mulai dari satu listing. Admin bantu periksa, pembeli datang dari komunitas sekitar.</p></div>' +
        '<div class="row gap-3 flex-wrap"><a class="btn btn-dark btn-lg" href="#/jual">Unggah listing</a><a class="btn btn-outline-dark btn-lg" href="#/kalkulator">Cek nilai bekasnya</a></div>' +
        '</div></div></section>';
      return h;
    },
    mount: function () { /* statis */ }
  };

  /* =========================================================
     KATALOG (F4) — tanpa bar filter; tautan ?type= dari beranda/footer tetap didukung
     ========================================================= */
  const PER_PAGE = 9;

  BL.views['/katalog'] = {
    render: function (ctx) {
      const q = ctx.query;
      const clean = { q: q.q || '', type: q.type || '', theme: q.theme || '', condition: q.condition || '', age: q.age || '', min: q.min || '', max: q.max || '', city: q.city || '', sort: q.sort || 'terbaru' };
      const all = S.searchListings(clean);
      const total = all.length;
      const pages = Math.max(1, Math.ceil(total / PER_PAGE));
      const page = Math.min(pages, Math.max(1, parseInt(q.page, 10) || 1));
      const rows = all.slice((page - 1) * PER_PAGE, page * PER_PAGE);
      let h = '<div class="wrap page">' + C.pageHead('Katalog set bekas', 'Semua set LEGO bekas yang sudah lolos verifikasi admin.') +
        '<div class="catalog-main">' +
        '<p class="result-count" role="status">' + (total ? 'Menampilkan ' + ((page - 1) * PER_PAGE + 1) + '–' + Math.min(total, page * PER_PAGE) + ' dari ' + total + ' listing' : 'Belum ada listing') + '</p>';
      h += rows.length
        ? '<div class="listing-grid">' + rows.map(function (l) { return C.listingCard(l); }).join('') + '</div>' + pager(page, pages, clean)
        : C.emptyState('Belum ada listing di katalog', 'Listing baru muncul setelah lolos verifikasi admin. Jadilah yang pertama mengunggah set bekasmu.', '<a class="btn btn-primary" href="#/jual">Unggah listing pertama</a>', 'box');
      return h + '</div></div>';
    },
    mount: function () { /* tidak ada bar filter */ }
  };

  function pager(page, pages, q) {
    if (pages <= 1) return '';
    let h = '<nav class="pager" aria-label="Halaman katalog">';
    const mk = function (p, label, opts) {
      opts = opts || {};
      const href = U.buildHash('/katalog', Object.assign({}, q, { page: p > 1 ? p : '' }));
      return '<a class="pager-btn' + (opts.cls || '') + '" href="' + esc(href) + '"' + (opts.current ? ' aria-current="page"' : '') + (opts.disabled ? ' aria-disabled="true" tabindex="-1"' : '') + '>' + label + '</a>';
    };
    h += mk(page - 1, icon('arrowLeft', 16) + '<span>Sebelumnya</span>', { cls: ' pager-prev', disabled: page <= 1 });
    for (let i = 1; i <= pages; i++) h += mk(i, String(i), { cls: ' pager-num' + (i === page ? ' is-current' : ''), current: i === page });
    h += mk(page + 1, '<span>Berikutnya</span>' + icon('arrowRight', 16), { cls: ' pager-next', disabled: page >= pages });
    h += '</nav>';
    return h;
  }

  /* =========================================================
     REKOMENDASI BERBASIS LOKASI PENGGUNA (geolocation + peta)
     ========================================================= */
  function readSavedGeo() {
    try {
      const raw = sessionStorage.getItem('bl_geo');
      const g = raw ? JSON.parse(raw) : null;
      if (g && isFinite(g.lat) && isFinite(g.lng)) return { lat: Number(g.lat), lng: Number(g.lng) };
    } catch (e) { /* noop */ }
    return null;
  }
  function geoContext(u) {
    const saved = readSavedGeo();
    if (saved) return { loc: saved, source: 'gps' };
    const city = (u && u.city) || 'Denpasar';
    const c = U.cityCoords(city);
    return { loc: { lat: c.lat, lng: c.lng }, source: u ? 'profile' : 'default', city: city };
  }
  function mapEmbedUrl(loc) {
    const dLat = 0.028, dLng = 0.04;
    return 'https://www.openstreetmap.org/export/embed.html?bbox=' + (loc.lng - dLng).toFixed(5) + ',' + (loc.lat - dLat).toFixed(5) + ',' + (loc.lng + dLng).toFixed(5) + ',' + (loc.lat + dLat).toFixed(5) + '&layer=mapnik&marker=' + loc.lat + ',' + loc.lng;
  }
  function nearbyInnerHtml(current, loc, source) {
    const items = S.activeListings().filter(function (x) { return x.id !== current.id; }).map(function (x) {
      return { listing: x, km: U.geoDistanceKm(loc, U.listingCoords(x)) };
    }).sort(function (a, b) { return a.km - b.km; }).slice(0, 3);
    const city = U.nearestCityName(loc.lat, loc.lng);
    const srcLabel = source === 'gps' ? 'Lokasi dari peta (GPS perangkatmu)' : source === 'profile' ? 'Perkiraan dari kota profilmu' : 'Perkiraan dari lokasi komunitas';
    const locText = srcLabel + ' · sekitar ' + city + ' · ' + loc.lat.toFixed(4).replace('.', ',') + ', ' + loc.lng.toFixed(4).replace('.', ',');
    const cards = items.map(function (it) { return C.listingCard(it.listing, { distanceText: U.formatKm(it.km) + ' dari lokasimu' }); }).join('');
    return {
      locText: locText,
      map: '<iframe class="nearby-map-frame" title="Peta lokasi kamu dan sekitarnya" src="' + esc(mapEmbedUrl(loc)) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>',
      cards: cards,
      gmaps: 'https://www.google.com/maps/search/?api=1&query=' + loc.lat + ',' + loc.lng
    };
  }
  function nearbySectionHtml(l, set, u) {
    const g = geoContext(u);
    const d = nearbyInnerHtml(l, g.loc, g.source);
    return '<section class="section section--tint nearby-section" id="nearby"><div class="wrap">' +
      '<div class="nearby-head"><div><p class="sticker sticker--blue">Rekomendasi lokasi</p><h2 class="section-title">Set terdekat di sekitarmu</h2>' +
      '<p class="nearby-loc" id="nearby-loc">' + icon('pin', 14) + '<span>' + esc(d.locText) + '</span></p></div>' +
      '<div class="nearby-actions"><button type="button" class="btn btn-secondary btn-sm" id="geo-refresh">' + icon('locate', 16) + ' Perbarui lokasi dari peta</button>' +
      '<a class="btn btn-ghost btn-sm" id="nearby-gmaps" href="' + esc(d.gmaps) + '" target="_blank" rel="noopener">Buka di Google Maps</a></div></div>' +
      '<div class="nearby-grid">' +
      '<div class="nearby-map panel" id="nearby-map">' + d.map + '</div>' +
      '<div class="nearby-side"><p class="nearby-note" id="nearby-note" hidden></p><div class="nearby-list" id="nearby-list">' + d.cards + '</div></div>' +
      '</div></div></section>';
  }

  /* =========================================================
     DETAIL LISTING (F5, F3, F6, F7, F8, F10, lapor)
     ========================================================= */
  BL.views['/listing'] = {
    render: function (ctx) {
      const id = (ctx.params && ctx.params[0]) || ctx.query.id || '';
      const l = S.getListing(id);
      if (!l) {
        return '<div class="wrap page">' + C.emptyState('Listing tidak ditemukan', 'Tautan mungkin salah atau listing sudah dihapus pemiliknya.', '<a class="btn btn-primary" href="#/katalog">Kembali ke katalog</a>', 'alert') + '</div>';
      }
      if (l.status !== 'active' && l.status !== 'terjual' && l.status !== 'ditukar' && l.status !== 'didonasikan' && l.status !== 'disewakan') {
        // Listing non-publik
        const u = S.currentUser();
        if (!(u && (u.id === l.sellerId || u.role === 'admin'))) {
          return '<div class="wrap page">' + C.emptyState('Listing ini sedang tidak tersedia', 'Listing mungkin sedang ditinjau, disembunyikan, atau sudah diarsipkan.', '<a class="btn btn-primary" href="#/katalog">Cari set lain</a>', 'eye') + '</div>';
        }
      }
      const set = C.setOf(l);
      const comp = S.completeness(l);
      const seller = S.getUser(l.sellerId) || { name: 'Penjual', city: 'Denpasar' };
      const st = S.sellerStats(l.sellerId);
      const u = S.currentUser();
      const isOwner = !!(u && u.id === l.sellerId);
      const priceLabel = l.type === 'jual' ? U.fmtIDR(l.price) : l.type === 'sewa' ? U.fmtIDR(l.rentPerDay) : l.type === 'tukar' ? 'Tukar set' : 'Gratis';
      const priceSuffix = l.type === 'sewa' ? '<small>/hari</small>' : '';
      const statusLabel = { terjual: 'sudah terjual', ditukar: 'sudah ditukar', didonasikan: 'sudah disalurkan', disewakan: 'sedang disewa', menunggu: 'menunggu verifikasi', ditolak: 'ditolak', disembunyikan: 'disembunyikan', diarsipkan: 'diarsipkan' }[l.status] || l.status;
      const unavailable = l.status !== 'active';
      let h = '';

      if (unavailable) {
        h += '<div class="wrap page"><div class="notice notice--' + (isOwner ? 'info' : 'neutral') + '">' + icon('info', 18) + '<div><strong>Listing ini ' + esc(statusLabel) + '.</strong> ' +
          (isOwner ? (l.hideReason ? 'Alasan: ' + esc(l.hideReason) + '.' : l.rejectionReason ? 'Alasan penolakan: ' + esc(l.rejectionReason) + '.' : 'Kamu masih bisa melihat detail dan riwayatnya di sini.') : 'Kamu tidak bisa lagi membeli, menukar, menyewa, atau memintanya. Lihat set lain yang masih aktif.') +
          (isOwner ? ' <a href="#/akun/listing">Kelola listing saya</a>' : ' <a href="#/katalog">Kembali ke katalog</a>') + '</div></div>';
      }

      h += '<div class="wrap page detail-layout">' +
        '<div class="detail-main">' +
        '<nav class="breadcrumb" aria-label="Jejak navigasi"><a href="#/katalog">Katalog</a>' + icon('chevronRight', 14) + '<a href="#/katalog?theme=' + encodeURIComponent(set.theme) + '">' + esc(set.theme) + '</a>' + icon('chevronRight', 14) + '<span aria-current="page">' + esc(set.name) + '</span></nav>' +
        '<div class="detail-title-row">' + C.typePill(l.type) + C.completenessChip(l) + '</div>' +
        '<h1 class="detail-title">' + esc(set.name) + '</h1>' +
        '<p class="detail-meta"><span>' + icon('box', 15) + ' ' + esc(set.number) + '</span><span>' + icon('pin', 15) + ' ' + esc(l.city) + '</span><span>' + icon('clock', 15) + ' Diunggah ' + esc(U.timeAgo(l.createdAt)) + '</span><span>' + icon('eye', 15) + ' ' + (l.views || 0) + ' dilihat</span></p>' +

        '<div class="gallery" id="gallery">' +
        '<div class="gallery-main" id="gallery-main">' + U.mediaFor(l, set) + '</div>' +
        (l.photos && l.photos.length > 1 ? '<div class="gallery-thumbs" role="tablist" aria-label="Foto listing">' + l.photos.map(function (p, i) { return '<button type="button" class="gallery-thumb' + (i === 0 ? ' is-active' : '') + '" data-photo="' + i + '" aria-label="Tampilkan foto ' + (i + 1) + '"><img src="' + esc(p) + '" alt=""></button>'; }).join('') + '</div>' : '') +
        '</div>' +

        '<section class="detail-section"><h2>Deskripsi dari penjual</h2><p class="prose">' + esc(l.description).replace(/\n/g, '<br>') + '</p></section>' +

        '<section class="detail-section" id="kelengkapan"><div class="section-row"><div><h2>Cek kelengkapan set</h2><p class="section-note">' + (set.custom ? 'Perkiraan bagian untuk nomor set ' + esc(set.number) + ' (diisi penjual) dibandingkan dengan klaim penjual.' : 'Daftar kelompok balok untuk nomor set ' + esc(set.number) + ' dibandingkan dengan klaim penjual.') + '</p></div><span class="chip chip--' + (comp.missing === 0 ? 'success' : comp.pct >= 97 ? 'info' : 'warning') + '">' + esc(String(comp.pct).replace('.', ',')) + '% lengkap</span></div>' +
        '<div class="comp-summary panel">' +
        '<div class="comp-meter"><div class="meter meter--lg"><span style="width:' + Math.min(100, comp.pct) + '%"></span></div><div class="comp-stats"><div><strong>' + U.fmtNum(comp.claimed) + '</strong><span>bagian diklaim ada</span></div><div><strong>' + U.fmtNum(comp.total) + '</strong><span>' + (set.custom ? 'bagian menurut perkiraan penjual' : 'bagian menurut daftar resmi') + '</span></div><div><strong class="' + (comp.missing ? 'text-danger' : 'text-success') + '">' + U.fmtNum(comp.missing) + '</strong><span>bagian hilang</span></div></div></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="table data comp-table"><caption class="sr-only">Perbandingan daftar balok acuan dan klaim penjual</caption><thead><tr><th scope="col">Kelompok balok</th><th scope="col" class="num">' + (set.custom ? 'Perkiraan' : 'Daftar resmi') + '</th><th scope="col" class="num">Klaim penjual</th><th scope="col">Status</th></tr></thead><tbody>' +
        comp.rows.map(function (r) {
          const status = r.missing === 0 ? '<span class="pill pill--tone-success">' + icon('check', 12) + ' Lengkap</span>' : '<span class="pill pill--tone-danger">Kurang ' + r.missing + '</span>';
          return '<tr' + (r.missing ? ' class="row-missing"' : '') + '><td data-label="Kelompok balok">' + esc(r.name) + '</td><td class="num" data-label="' + (set.custom ? 'Perkiraan' : 'Daftar resmi') + '">' + U.fmtNum(r.official) + '</td><td class="num" data-label="Klaim penjual">' + U.fmtNum(r.claimed) + '</td><td data-label="Status">' + status + '</td></tr>';
        }).join('') +
        '</tbody><tfoot><tr><td data-label="Total">Total</td><td class="num" data-label="' + (set.custom ? 'Perkiraan' : 'Daftar resmi') + '">' + U.fmtNum(set.pieces) + '</td><td class="num" data-label="Klaim penjual">' + U.fmtNum(comp.claimed) + '</td><td data-label="Status">' + (comp.missing === 0 ? 'Lengkap' : 'Kurang ' + U.fmtNum(comp.missing)) + '</td></tr></tfoot></table></div>' +
        '<p class="fine-print">' + icon('info', 14) + (set.custom ? ' Set ini di luar katalog demo: nomor, nama, dan perkiraan jumlah bagian diisi sendiri oleh penjual. Klaim kelengkapan belum diverifikasi fisik oleh BrickLoop.' : ' Daftar resmi adalah ringkasan kelompok balok untuk nomor set ' + esc(set.number) + ' (data demo, bukan katalog resmi LEGO Group). Klaim penjual diisi saat mengunggah dan belum diverifikasi fisik oleh BrickLoop.') + '</p>' +
        '</section>' +

        '<section class="detail-section"><h2>Spesifikasi set</h2><dl class="spec-grid">' +
        '<div><dt>Nomor set</dt><dd>' + esc(set.number) + '</dd></div>' +
        '<div><dt>Nama set</dt><dd>' + esc(set.name) + '</dd></div>' +
        '<div><dt>Tema</dt><dd>' + esc(set.theme || 'Lainnya') + '</dd></div>' +
        (set.year ? '<div><dt>Tahun rilis</dt><dd>' + esc(set.year) + '</dd></div>' : '') +
        '<div><dt>' + (set.custom ? 'Perkiraan bagian' : 'Jumlah bagian') + '</dt><dd>' + U.fmtNum(set.pieces) + '</dd></div>' +
        (set.ageMin ? '<div><dt>Usia minimal</dt><dd>' + esc(set.ageMin) + '+ tahun</dd></div>' : '') +
        '<div><dt>Kondisi</dt><dd>' + esc((BL.CONDITIONS[l.condition] || {}).label || l.condition) + '</dd></div>' +
        (set.rrp ? '<div><dt>Harga baru (acuan)</dt><dd>' + U.fmtIDR(set.rrp) + '</dd></div>' : '') +
        '<div><dt>Berat perkiraan</dt><dd>' + S.weightKg(set.pieces).toFixed(1).replace('.', ',') + ' kg</dd></div>' +
        (set.custom ? '<div class="spec-wide"><dt>Sumber data set</dt><dd>Diisi penjual — nomor &amp; nama set di luar katalog demo</dd></div>' : '') +
        '</dl></section>' +

        '<section class="detail-section"><div class="seller-card panel">' +
        '<span class="avatar avatar--lg" aria-hidden="true">' + esc(seller.name.trim().charAt(0).toUpperCase()) + '</span>' +
        '<div class="seller-info"><h2 class="seller-name"><a href="#/profil/' + esc(seller.id) + '">' + esc(seller.name) + '</a></h2>' +
        '<p class="seller-meta">' + esc(seller.city || 'Denpasar') + (seller.org ? ' · ' + esc(seller.org) : '') + ' · Bergabung ' + esc(U.fmtDate(seller.createdAt)) + '</p>' +
        '<div class="seller-rating">' + C.stars(st.avg, 16) + '<span>' + (st.count ? '<strong>' + st.avg.toFixed(1).replace('.', ',') + '</strong> dari ' + st.count + ' ulasan' : 'Belum ada ulasan') + '</span></div>' +
        '</div><a class="btn btn-secondary btn-sm" href="#/profil/' + esc(seller.id) + '">Lihat profil</a></div></section>' +
        '</div>' +

        /* PANEL AKSI */
        '<aside class="detail-side" aria-label="Panel transaksi">' +
        '<div class="buybox panel">' +
        '<p class="buybox-kicker">' + esc((BL.TYPES[l.type] || {}).label || '') + '</p>' +
        '<p class="buybox-price">' + esc(priceLabel) + priceSuffix + '</p>' +
        (l.type === 'jual' ? '<p class="buybox-note">Harga belum termasuk ongkir dan komisi layanan 5%.</p>' : '') +
        (l.type === 'tukar' ? '<p class="buybox-note">Nilai harga baru set ini ' + U.fmtIDR(set.rrp) + '. Tukar dilakukan tanpa pembayaran harga barang.</p>' : '') +
        (l.type === 'sewa' ? '<p class="buybox-note">Deposit dikembalikan setelah set kembali lengkap.</p>' : '') +
        (l.type === 'donasi' ? '<p class="buybox-note">Gratis. Penerima menanggung atau menyepakati pengiriman dengan pemberi donasi.</p>' : '') +
        '<dl class="buybox-facts"><div><dt>Kondisi</dt><dd>' + esc((BL.CONDITIONS[l.condition] || {}).short || l.condition) + '</dd></div><div><dt>Kelengkapan</dt><dd>' + esc(String(comp.pct).replace('.', ',')) + '%</dd></div><div><dt>Lokasi</dt><dd>' + esc(l.city) + '</dd></div></dl>' +
        '<div id="buybox-action">' + buyboxAction(l, u, isOwner, comp) + '</div>' +
        '<div class="buybox-links">' +
        (u && !isOwner ? '<button type="button" class="link-btn" id="open-report">' + icon('flag', 14) + ' Laporkan listing ini</button>' : '') +
        (!u ? '<a class="link-btn" href="#/masuk?next=' + encodeURIComponent(location.hash) + '">' + icon('flag', 14) + ' Masuk untuk melaporkan listing</a>' : '') +
        '</div></div>' +
        '<div class="trust-note panel"><h3>' + icon('shield', 17) + ' Aman bertransaksi</h3><ul><li>Bayar dan catat pengiriman di dalam platform.</li><li>Kontak dan alamat hanya dibagikan ke pihak yang bertransaksi.</li><li>Ulasan hanya bisa ditulis setelah transaksi selesai.</li></ul></div>' +
        '</aside></div>';

      /* rekomendasi berbasis lokasi pengguna (geolocation + peta) */
      if (S.activeListings().some(function (x) { return x.id !== l.id; })) h += nearbySectionHtml(l, set, u);
      return h;
    },
    mount: function (ctx, root) {
      const id = (ctx.params && ctx.params[0]) || ctx.query.id || '';
      const l = S.getListing(id);
      if (!l) return;
      const u = S.currentUser();
      const isOwner = !!(u && u.id === l.sellerId);
      if (!isOwner && l.status === 'active') { try { S.addView(id); } catch (e) { /* noop */ } }

      /* galeri */
      const thumbs = root.querySelectorAll('.gallery-thumb');
      thumbs.forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = Number(btn.getAttribute('data-photo'));
          const main = root.querySelector('#gallery-main');
          if (main && l.photos && l.photos[idx]) {
            main.innerHTML = '<img class="art-img" src="' + U.esc(l.photos[idx]) + '" alt="Foto ' + U.esc(l.title || 'listing') + '">';
            thumbs.forEach(function (t) { t.classList.toggle('is-active', t === btn); });
          }
        });
      });

      function refreshAction() { const box = root.querySelector('#buybox-action'); if (box) box.innerHTML = buyboxAction(S.getListing(id), S.currentUser(), isOwner, S.completeness(S.getListing(id))); bindAction(); }

      function bindAction() {
        const box = root.querySelector('#buybox-action'); if (!box) return;
        const addBtn = box.querySelector('#btn-add-cart');
        const buyBtn = box.querySelector('#btn-buy-now');
        if (addBtn) addBtn.addEventListener('click', function () {
          if (!S.currentUser()) { U.go('/masuk', { next: location.hash }); return; }
          const r = S.addToCart(id);
          if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
          U.toast('Ditambahkan ke keranjang.');
          BL.app.refreshShell();
          refreshAction();
        });
        if (buyBtn) buyBtn.addEventListener('click', function () {
          if (!S.currentUser()) { U.go('/masuk', { next: location.hash }); return; }
          const inCart = S.cartIds().indexOf(id) >= 0;
          if (!inCart) { const r = S.addToCart(id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } }
          U.go('/checkout');
        });
        /* Tukar */
        const swapForm = box.querySelector('#swap-form');
        if (swapForm) swapForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const fd = new FormData(swapForm);
          const r = S.createSwap({ listingId: id, offeredListingId: fd.get('offeredListingId'), message: fd.get('message') });
          if (!r.ok) {
            const fe = box.querySelector('#swap-error');
            if (fe) { fe.textContent = r.error; fe.hidden = false; }
            const f = r.field && swapForm.querySelector('[name="' + r.field + '"]'); if (f) f.focus();
            return;
          }
          U.toast('Penawaran tukar terkirim. Kami kabari saat pemilik menjawab.');
          U.go('/tukar');
        });
        /* Sewa */
        const rentForm = box.querySelector('#rent-form');
        if (rentForm) {
          const startEl = rentForm.querySelector('[name="startDate"]'), endEl = rentForm.querySelector('[name="endDate"]');
          const quoteEl = box.querySelector('#rent-quote'), errEl = box.querySelector('#rent-error');
          function updateQuote() {
            const q = S.rentalQuote(l, startEl.value, endEl.value);
            if (!q.ok) { quoteEl.innerHTML = '<p class="quote-empty">' + U.esc(q.error) + '</p>'; return; }
            quoteEl.innerHTML = '<dl class="quote-list"><div><dt>Sewa ' + q.days + ' hari × ' + U.fmtIDR(l.rentPerDay) + '</dt><dd>' + U.fmtIDR(q.rentTotal) + '</dd></div><div><dt>Deposit (dikembalikan)</dt><dd>' + U.fmtIDR(q.deposit) + '</dd></div><div class="quote-total"><dt>Dibayar saat mulai</dt><dd>' + U.fmtIDR(q.rentTotal + q.deposit) + '</dd></div></dl>';
          }
          startEl.addEventListener('change', function () { if (endEl.value && endEl.value <= startEl.value) { const d = new Date(startEl.value + 'T00:00:00'); d.setDate(d.getDate() + 1); endEl.value = d.toISOString().slice(0, 10); } updateQuote(); if (errEl) errEl.hidden = true; });
          endEl.addEventListener('change', function () { updateQuote(); if (errEl) errEl.hidden = true; });
          updateQuote();
          rentForm.addEventListener('submit', function (e) {
            e.preventDefault();
            const fd = new FormData(rentForm);
            const r = S.createRental({ listingId: id, startDate: fd.get('startDate'), endDate: fd.get('endDate') });
            if (!r.ok) { if (errEl) { errEl.textContent = r.error; errEl.hidden = false; } const f = r.field && rentForm.querySelector('[name="' + r.field + '"]'); if (f) f.focus(); return; }
            U.toast('Permintaan sewa dikirim. Tunggu persetujuan pemilik.');
            U.go('/sewa');
          });
        }
        /* Donasi */
        const donForm = box.querySelector('#donation-form');
        if (donForm) donForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const fd = new FormData(donForm);
          const r = S.createDonationRequest({ listingId: id, message: fd.get('message') });
          const errEl = box.querySelector('#donation-error');
          if (!r.ok) { if (errEl) { errEl.textContent = r.error; errEl.hidden = false; } const f = r.field && donForm.querySelector('[name="' + r.field + '"]'); if (f) f.focus(); return; }
          U.toast('Permintaan donasi terkirim ke pemilik.');
          U.go('/donasi');
        });
        const instForm = box.querySelector('#institution-form');
        if (instForm) instForm.addEventListener('submit', function (e) {
          e.preventDefault();
          const fd = new FormData(instForm);
          const r = S.donateToInstitution({ listingId: id, institutionId: fd.get('institutionId') });
          if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
          U.toast('Donasi disalurkan ke lembaga mitra. Lanjutkan pengiriman di halaman Donasi.');
          U.go('/donasi');
        });
      }
      bindAction();

      /* laporan */
      const reportBtn = root.querySelector('#open-report');
      if (reportBtn) reportBtn.addEventListener('click', function () {
        U.openModal({
          title: 'Laporkan listing ' + (S.getSet(l.setId) || {}).name,
          body: '<form id="report-form" class="form-stack" novalidate>' +
            '<div class="field"><label class="label" for="rp-reason">Alasan laporan <span class="req">wajib</span></label><select class="select" id="rp-reason" name="reason">' + BL.REPORT_REASONS.map(function (r) { return '<option>' + esc(r) + '</option>'; }).join('') + '</select></div>' +
            '<div class="field"><label class="label" for="rp-note">Ceritakan detailnya <span class="opt">opsional, wajib untuk "Lainnya"</span></label><textarea class="textarea" id="rp-note" name="note" rows="4" maxlength="400" placeholder="Contoh: foto ke-2 menunjukkan panel retak, padahal deskripsi bilang lengkap."></textarea></div>' +
            '<p class="field-error" id="rp-error" role="alert" hidden></p>' +
            '<p class="hint">Admin akan meninjau laporan. Penjual diberi tahu jika listing disembunyikan, tanpa melihat identitas pelapor.</p></form>',
          footer: '<button type="button" class="btn btn-secondary" data-act="cancel">Batal</button><button type="submit" form="report-form" class="btn btn-danger">Kirim laporan</button>',
          onMount: function (wrap) {
            wrap.querySelector('[data-act="cancel"]').addEventListener('click', function () { U.closeModal(); });
            wrap.querySelector('#report-form').addEventListener('submit', function (e) {
              e.preventDefault();
              const fd = new FormData(e.target);
              const r = S.addReport({ listingId: id, reason: fd.get('reason'), note: fd.get('note') });
              const err = wrap.querySelector('#rp-error');
              if (!r.ok) { err.textContent = r.error; err.hidden = false; return; }
              U.closeModal(); U.toast('Laporan terkirim. Admin akan meninjaunya.');
            });
          }
        });
      });

      /* rekomendasi berbasis lokasi pengguna (peta/geolocation) */
      const nearSec = root.querySelector('#nearby');
      if (nearSec) {
        const locEl = root.querySelector('#nearby-loc');
        const mapEl = root.querySelector('#nearby-map');
        const listEl = root.querySelector('#nearby-list');
        const noteEl = root.querySelector('#nearby-note');
        const gmapsEl = root.querySelector('#nearby-gmaps');
        const refreshBtn = root.querySelector('#geo-refresh');
        const fallback = geoContext(S.currentUser());
        const fallbackLabel = fallback.source === 'profile' ? 'kota profilmu (' + fallback.city + ')' : 'lokasi komunitas (Denpasar)';
        function paint(loc, source, note) {
          const d = nearbyInnerHtml(l, loc, source);
          if (!locEl || !mapEl || !listEl) return;
          locEl.innerHTML = icon('pin', 14) + '<span>' + esc(d.locText) + '</span>';
          mapEl.innerHTML = d.map;
          listEl.innerHTML = d.cards;
          if (gmapsEl) gmapsEl.href = d.gmaps;
          if (noteEl) {
            if (note) { noteEl.innerHTML = icon('info', 14) + '<span>' + esc(note) + '</span>'; noteEl.hidden = false; }
            else { noteEl.hidden = true; noteEl.innerHTML = ''; }
          }
        }
        function requestGeo(manual) {
          if (!navigator.geolocation) { paint(fallback.loc, fallback.source, 'Peramban ini tidak mendukung geolokasi, jadi rekomendasi memakai ' + fallbackLabel + '.'); return; }
          if (manual && locEl) locEl.innerHTML = icon('locate', 14) + '<span>Mencari lokasi kamu dari peta…</span>';
          navigator.geolocation.getCurrentPosition(function (pos) {
            const loc = { lat: Math.round(pos.coords.latitude * 1e5) / 1e5, lng: Math.round(pos.coords.longitude * 1e5) / 1e5 };
            try { sessionStorage.setItem('bl_geo', JSON.stringify(loc)); } catch (e) { /* noop */ }
            paint(loc, 'gps', '');
          }, function (err) {
            const denied = err && (err.code === 1 || /denied|ditolak|permission/i.test(err.message || ''));
            paint(fallback.loc, fallback.source, (denied ? 'Izin lokasi ditolak. Aktifkan izin lokasi di peramban lalu tekan "Perbarui lokasi dari peta"; sementara ini rekomendasi memakai ' + fallbackLabel + '.' : 'Lokasi GPS belum tersedia. Rekomendasi sementara memakai ' + fallbackLabel + '.'));
          }, { enableHighAccuracy: false, timeout: 9000, maximumAge: 300000 });
        }
        if (refreshBtn) refreshBtn.addEventListener('click', function () { requestGeo(true); });
        const savedGeo = readSavedGeo();
        if (savedGeo) paint(savedGeo, 'gps', ''); else requestGeo(false);
      }
    }
  };

  function buyboxAction(l, u, isOwner, comp) {
    if (l.status !== 'active') {
      return '<div class="notice notice--neutral notice--sm">' + icon('info', 16) + '<span>Transaksi ditutup karena listing tidak aktif.</span></div>';
    }
    if (isOwner) {
      return '<div class="owner-box"><p><strong>Ini listingmu.</strong> ' + (l.status === 'active' ? 'Pantau pesanan, tawaran, atau perbarui detailnya.' : '') + '</p>' +
        '<a class="btn btn-primary btn-block" href="#/akun/listing?edit=' + encodeURIComponent(l.id) + '">' + icon('edit', 16) + ' Edit listing</a>' +
        '<a class="btn btn-secondary btn-block" href="#/akun/listing">Kelola listing saya</a></div>';
    }
    if (l.type === 'jual') {
      const inCart = S.cartCount() && S.cartIds().indexOf(l.id) >= 0;
      return '<button type="button" class="btn btn-primary btn-lg btn-block" id="btn-buy-now">Beli sekarang</button>' +
        '<button type="button" class="btn btn-secondary btn-block" id="btn-add-cart">' + icon(inCart ? 'check' : 'cart', 17) + (inCart ? ' Sudah di keranjang' : ' Tambah ke keranjang') + '</button>';
    }
    if (l.type === 'tukar') {
      if (!u) return '<a class="btn btn-primary btn-lg btn-block" href="#/masuk?next=' + encodeURIComponent(location.hash) + '">Masuk untuk menukar</a><p class="buybox-note">Kamu perlu punya minimal satu listing aktif untuk dijadikan penawaran.</p>';
      const existing = S.raw().swaps.find(function (s) { return s.listingId === l.id && s.requesterId === u.id && s.status === 'menunggu'; });
      if (existing) {
        const offered = S.getListing(existing.offeredListingId);
        return '<div class="notice notice--info notice--sm">' + icon('clock', 16) + '<span>Penawaranmu dengan ' + esc((S.getSet(offered ? offered.setId : '') || {}).name || 'set') + ' sedang menunggu jawaban pemilik.</span></div><a class="btn btn-secondary btn-block" href="#/tukar">Lihat status penawaran</a>';
      }
      const mine = S.listingsBySeller(u.id).filter(function (x) { return x.status === 'active' && x.type !== 'sewa'; });
      if (!mine.length) {
        return '<div class="notice notice--neutral notice--sm">' + icon('info', 16) + '<span>Kamu belum punya listing aktif untuk ditukarkan. Unggah set yang ingin kamu lepas dulu.</span></div><a class="btn btn-primary btn-block" href="#/jual?type=tukar">Unggah set untuk ditukar</a>';
      }
      return '<form id="swap-form" class="form-stack" novalidate>' +
        '<div class="field"><label class="label" for="sw-offer">Set milikmu yang ditawarkan</label><select class="select" id="sw-offer" name="offeredListingId" required>' +
        mine.map(function (x) { const xs = C.setOf(x); return '<option value="' + esc(x.id) + '">' + esc(xs.name + ' (' + xs.number + ') · ' + S.completeness(x).pct + '% lengkap') + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label class="label" for="sw-msg">Pesan untuk pemilik</label><textarea class="textarea" id="sw-msg" name="message" rows="3" maxlength="400" placeholder="Ceritakan kondisi setmu dan kenapa cocok untuk ditukar." required></textarea></div>' +
        '<p class="field-error" id="swap-error" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block">' + icon('swap', 18) + ' Ajukan tukar</button>' +
        '<p class="buybox-note">Pemilik bisa menerima atau menolak. Jika diterima, kalian saling mengirim set dan menandai paket diterima.</p></form>';
    }
    if (l.type === 'sewa') {
      if (!u) return '<a class="btn btn-primary btn-lg btn-block" href="#/masuk?next=' + encodeURIComponent(location.hash) + '">Masuk untuk menyewa</a>';
      const activeRental = S.raw().rentals.find(function (r) { return r.listingId === l.id && ['menunggu', 'disetujui', 'berjalan', 'pengembalian'].indexOf(r.status) >= 0; });
      const minePending = activeRental && activeRental.renterId === u.id;
      let extra = '';
      if (activeRental) {
        extra = '<div class="notice notice--' + (minePending ? 'info' : 'warning') + ' notice--sm">' + icon('calendar', 16) + '<span>' + (minePending ? 'Kamu sudah punya permintaan sewa untuk set ini. Lihat statusnya di halaman Sewa.' : 'Set ini sedang dibooking atau disewa sampai ' + U.fmtDate(activeRental.endDate) + '. Kamu tetap bisa mengajukan untuk tanggal setelahnya.') + '</span></div>';
      }
      return extra + '<form id="rent-form" class="form-stack" novalidate>' +
        '<div class="row gap-3"><div class="field grow"><label class="label" for="rn-start">Tanggal mulai</label><input class="input" id="rn-start" name="startDate" type="date" min="' + U.dateInput(0) + '" value="' + U.dateInput(0) + '" required></div>' +
        '<div class="field grow"><label class="label" for="rn-end">Tanggal selesai</label><input class="input" id="rn-end" name="endDate" type="date" min="' + U.dateInput(1) + '" value="' + U.dateInput(3) + '" required></div></div>' +
        '<div class="quote-box" id="rent-quote"></div>' +
        '<p class="field-error" id="rent-error" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block">' + icon('calendar', 18) + ' Ajukan sewa</button>' +
        '<p class="buybox-note">Maksimal 30 hari per transaksi. Denda keterlambatan ' + U.fmtIDR(BL.LATE_FEE_PER_DAY) + '/hari dipotong dari deposit.</p></form>';
    }
    if (l.type === 'donasi') {
      if (!u) return '<a class="btn btn-primary btn-lg btn-block" href="#/masuk?next=' + encodeURIComponent(location.hash) + '">Masuk untuk meminta donasi</a>';
      const mine = S.raw().donations.find(function (d) { return d.listingId === l.id && d.recipientId === u.id && d.status === 'menunggu'; });
      if (mine) return '<div class="notice notice--info notice--sm">' + icon('clock', 16) + '<span>Permintaanmu sedang menunggu pilihan pemilik.</span></div><a class="btn btn-secondary btn-block" href="#/donasi">Lihat permintaan saya</a>';
      return '<form id="donation-form" class="form-stack" novalidate>' +
        '<div class="field"><label class="label" for="dn-msg">Ceritakan untuk siapa set ini</label><textarea class="textarea" id="dn-msg" name="message" rows="4" maxlength="400" placeholder="Contoh: Untuk klub balok 15 anak di lingkungan kami. Saya bisa menjemput di Denpasar." required></textarea>' +
        '<p class="hint">Pemilik memilih satu penerima dari semua permintaan yang masuk.</p></div>' +
        '<p class="field-error" id="donation-error" role="alert" hidden></p>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block">' + icon('gift', 18) + ' Ajukan permintaan donasi</button></form>';
    }
    return '';
  }

  /* =========================================================
     PROFIL PUBLIK PENJUAL
     ========================================================= */
  BL.views['/profil'] = {
    render: function (ctx) {
      const id = (ctx.params && ctx.params[0]) || '';
      const user = S.getUser(id);
      if (!user) return '<div class="wrap page">' + C.emptyState('Pengguna tidak ditemukan', 'Profil yang kamu cari tidak tersedia.', '<a class="btn btn-primary" href="#/katalog">Kembali ke katalog</a>', 'user') + '</div>';
      const st = S.sellerStats(user.id);
      const listings = S.publicListingsBySeller(user.id);
      const reviews = S.reviewsFor(user.id);
      const u = S.currentUser();
      const dist = [5, 4, 3, 2, 1].map(function (n) { return { n: n, c: reviews.filter(function (r) { return r.rating === n; }).length }; });

      let h = '<div class="wrap page">' +
        '<div class="profile-head panel">' +
        '<span class="avatar avatar--xl" aria-hidden="true">' + esc(user.name.trim().charAt(0).toUpperCase()) + '</span>' +
        '<div class="profile-info"><h1>' + esc(user.name) + '</h1>' +
        '<p class="profile-meta">' + icon('pin', 15) + ' ' + esc(user.city || 'Denpasar') + (user.org ? ' · ' + esc(user.org) : '') + ' · ' + icon('clock', 15) + ' Bergabung ' + esc(U.fmtDate(user.createdAt)) + '</p>' +
        (user.bio ? '<p class="profile-bio">' + esc(user.bio) + '</p>' : '') +
        '<div class="seller-rating">' + C.stars(st.avg, 18) + '<span>' + (st.count ? '<strong>' + st.avg.toFixed(1).replace('.', ',') + '</strong> · ' + st.count + ' ulasan dari transaksi selesai' : 'Belum ada ulasan') + '</span></div>' +
        '</div>' +
        (u && u.id === user.id ? '<a class="btn btn-secondary" href="#/akun">Edit profil</a>' : '') +
        '</div>' +

        '<div class="profile-grid">' +
        '<section><div class="section-row"><h2>Listing (' + listings.filter(function (l) { return l.status === 'active'; }).length + ' aktif)</h2></div>' +
        (listings.length ? '<div class="listing-grid listing-grid--2">' + listings.map(function (l) { return C.listingCard(l); }).join('') + '</div>'
          : C.emptyState('Belum ada listing publik', esc(user.name) + ' belum memiliki listing aktif atau riwayat yang bisa ditampilkan.', '', 'box')) +
        '</section>' +

        '<aside><div class="panel reviews-panel"><h2>Ulasan (' + reviews.length + ')</h2>' +
        (reviews.length ? '<div class="rating-bars">' + dist.map(function (d) { return '<div class="rating-bar"><span>' + d.n + ' ' + icon('star', 12) + '</span><div class="meter"><span style="width:' + (reviews.length ? Math.round(d.c / reviews.length * 100) : 0) + '%"></span></div><span class="num">' + d.c + '</span></div>'; }).join('') + '</div>' : '') +
        (reviews.length ? reviews.map(reviewCard).join('') : '<p class="muted">Ulasan muncul setelah ada transaksi yang selesai. BrickLoop hanya menampilkan ulasan dari pembeli, penukar, penyewa, atau penerima donasi yang sah.</p>') +
        '</div></aside></div></div>';
      return h;
    },
    mount: function () {}
  };

  function reviewCard(r) {
    const author = S.getUser(r.authorId) || { name: 'Pengguna' };
    const l = S.getListing(r.listingId);
    const s = l ? S.getSet(l.setId) : null;
    return '<article class="review-card"><div class="review-head"><span class="avatar avatar--sm" aria-hidden="true">' + esc(author.name.charAt(0).toUpperCase()) + '</span><div><strong>' + esc(author.name) + '</strong><span>' + esc(U.fmtDate(r.createdAt)) + (s ? ' · ' + esc(s.name) : '') + '</span></div></div>' +
      '<div class="review-stars">' + C.stars(r.rating, 14) + '</div><p class="review-text">' + esc(r.text) + '</p></article>';
  }
  BL.components.reviewCard = reviewCard;
})();
