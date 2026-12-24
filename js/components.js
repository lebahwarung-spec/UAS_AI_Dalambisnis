/* BrickLoop — komponen tampilan bersama (header, footer, kartu listing, pil, dsb.) */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});
  const U = BL.util;
  const S = BL.store;
  const esc = U.esc, icon = U.icon;

  function logo() {
    return '<a class="logo" href="#/" aria-label="BrickLoop — beranda">' +
      '<svg class="logo-mark" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">' +
      '<rect x="3" y="9" width="14" height="12" rx="3" fill="#1F4FE0"/><rect x="7" y="5" width="6" height="5" rx="1.5" fill="#1F4FE0"/>' +
      '<rect x="15" y="14" width="15" height="12" rx="3" fill="#FFC83D"/><rect x="19" y="10" width="6" height="5" rx="1.5" fill="#FFC83D"/>' +
      '<path d="M9 26c5 4 13 3 17-2" fill="none" stroke="#E0422E" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path d="m24 21 2.6 3.2-3.8 1.2" fill="none" stroke="#E0422E" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg><span class="logo-word">Brick<span>Loop</span></span></a>';
  }

  function typePill(type) {
    return '<span class="pill pill--' + esc(type) + '">' + esc((BL.TYPES[type] || {}).label || type) + '</span>';
  }
  function tonePill(label, tone) {
    return '<span class="pill pill--tone-' + esc(tone || 'neutral') + '">' + esc(label) + '</span>';
  }
  function stars(rating, size) {
    const r = Math.round(Number(rating) || 0);
    let h = '<span class="stars" role="img" aria-label="Rating ' + (Number(rating) || 0).toFixed(1).replace('.', ',') + ' dari 5">';
    for (let i = 1; i <= 5; i++) h += icon('star', size || 14, i <= r ? 'star-on' : 'star-off');
    return h + '</span>';
  }
  function completenessChip(listing) {
    const c = S.completeness(listing);
    const tone = c.missing === 0 ? 'success' : c.pct >= 97 ? 'info' : c.pct >= 90 ? 'warning' : 'danger';
    const label = c.missing === 0 ? 'Lengkap 100%' : U.fmtNum(c.pct).replace(',', ',') + '% lengkap';
    return '<span class="chip chip--' + tone + '">' + (c.missing === 0 ? icon('check', 13) : icon('alert', 13)) + esc(label) + '</span>';
  }
  function setOf(listing) { return S.getSet(listing.setId) || { number: listing.setId, name: '', theme: '', pieces: 0, ageMin: 0 }; }

  function listingCard(l, opts) {
    opts = opts || {};
    const set = setOf(l);
    const seller = S.getUser(l.sellerId) || { name: 'Penjual' };
    const st = S.sellerStats(l.sellerId);
    const priceHtml = l.type === 'jual'
      ? '<span class="price">' + esc(U.fmtIDR(l.price)) + '</span>'
      : l.type === 'sewa'
        ? '<span class="price">' + esc(U.fmtIDR(l.rentPerDay)) + '<small>/hari</small></span>'
        : l.type === 'tukar' ? '<span class="price price--text">Tukar set</span>' : '<span class="price price--free">Gratis</span>';
    const sub = l.type === 'tukar' ? 'Nilai baru ' + U.fmtIDR(set.rrp || 0)
      : l.type === 'donasi' ? 'Donasi untuk sekolah, panti, atau komunitas'
        : l.type === 'sewa' ? 'Deposit ' + U.fmtIDR(l.deposit) : BL.CONDITIONS[l.condition] ? BL.CONDITIONS[l.condition].short : l.condition;
    const distHtml = opts.distanceText ? '<p class="listing-dist">' + icon('pin', 13) + '<span>' + esc(opts.distanceText) + '</span></p>' : '';
    return '<article class="listing-card">' +
      '<a class="listing-art" href="#/listing/' + esc(l.id) + '" aria-label="Lihat ' + esc(set.name) + '">' +
      U.mediaFor(l, set) +
      '<span class="listing-type">' + typePill(l.type) + '</span>' +
      '<span class="listing-comp">' + completenessChip(l) + '</span>' +
      '</a>' +
      '<div class="listing-body">' +
      '<p class="listing-kicker">' + esc(set.number) + ' <span aria-hidden="true">/</span> ' + esc(set.theme) + '</p>' +
      '<h3 class="listing-title"><a href="#/listing/' + esc(l.id) + '">' + esc(set.name) + '</a></h3>' +
      '<p class="listing-sub">' + esc(sub) + '</p>' + distHtml +
      '<div class="listing-foot"><div>' + priceHtml + '</div>' +
      '<div class="listing-seller"><span>' + esc(seller.name.split(' ')[0]) + '</span>' +
      (st.count ? stars(st.avg, 12) + '<span class="listing-rating">' + st.avg.toFixed(1).replace('.', ',') + '</span>' : '<span class="listing-rating">Baru</span>') +
      '</div></div>' +
      '</div></article>';
  }

  function emptyState(title, text, actionHtml, iconName) {
    return '<div class="empty-state">' +
      '<div class="empty-icon">' + icon(iconName || 'box', 28) + '</div>' +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(text) + '</p>' +
      (actionHtml ? '<div class="empty-action">' + actionHtml + '</div>' : '') +
      '</div>';
  }

  function fieldError(id, msg) {
    return msg ? '<p class="field-error" id="' + esc(id) + '" role="alert">' + icon('alert', 14) + '<span>' + esc(msg) + '</span></p>' : '';
  }

  function pageHead(title, sub, actions) {
    return '<header class="page-head"><div><h1 class="page-title">' + esc(title) + '</h1>' + (sub ? '<p class="page-sub">' + esc(sub) + '</p>' : '') + '</div>' + (actions ? '<div class="page-actions">' + actions + '</div>' : '') + '</header>';
  }

  function authGate(what) {
    return '<div class="auth-gate panel">' +
      '<div class="auth-gate-icon">' + icon('lock', 24) + '</div>' +
      '<h2>Masuk untuk ' + esc(what) + '</h2>' +
      '<p>Akun dipakai untuk menyimpan keranjang, transaksi, dan ulasanmu. Belum punya akun? Daftar gratis dalam satu menit.</p>' +
      '<div class="row gap-3 flex-wrap"><a class="btn btn-primary" href="#/masuk?next=' + encodeURIComponent(location.hash || '#/') + '">Masuk</a>' +
      '<a class="btn btn-secondary" href="#/daftar?next=' + encodeURIComponent(location.hash || '#/') + '">Daftar akun</a></div>' +
      '<div class="demo-hint"><strong>Akun demo:</strong> Pengguna (penjual & pembeli) — budi@example.com / demo1234 · Admin — admin@brickloop.id / admin123</div>' +
      '</div>';
  }

  function navItems(isAdmin) {
    const items = [
      { href: '#/katalog', label: 'Katalog', key: 'katalog' },
      { href: '#/tukar', label: 'Tukar', key: 'tukar' },
      { href: '#/sewa', label: 'Sewa', key: 'sewa' },
      { href: '#/donasi', label: 'Donasi', key: 'donasi' },
      { href: '#/kalkulator', label: 'Kalkulator', key: 'kalkulator' }
    ];
    /* Dashboard dampak khusus admin */
    if (isAdmin) items.push({ href: '#/dampak', label: 'Dampak', key: 'dampak' });
    return items;
  }

  function header(activeKey) {
    const u = S.currentUser();
    const isAdmin = !!(u && u.role === 'admin');
    const unread = u ? S.unreadCount(u.id) : 0;
    const cartN = S.cartCount();
    const nav = navItems(isAdmin).map(function (n) {
      return '<a class="nav-link' + (activeKey === n.key ? ' is-active' : '') + '" href="' + n.href + '"' + (activeKey === n.key ? ' aria-current="page"' : '') + '>' + esc(n.label) + '</a>';
    }).join('');
    const userMenu = u ? (
      '<div class="account-wrap">' +
      '<button type="button" class="account-btn" id="account-toggle" aria-expanded="false" aria-haspopup="true" aria-controls="account-menu">' +
      '<span class="avatar" aria-hidden="true">' + esc(u.name.trim().charAt(0).toUpperCase()) + '</span>' +
      '<span class="account-name">' + esc(u.name.split(' ')[0]) + '</span>' + icon('chevronDown', 16) + '</button>' +
      '<div class="account-menu panel" id="account-menu" hidden>' +
      '<div class="account-menu-head"><strong>' + esc(u.name) + '</strong><span>' + esc(u.email) + '</span></div>' +
      '<a href="#/akun">' + icon('user', 16) + 'Akun & profil</a>' +
      '<a href="#/akun/listing">' + icon('box', 16) + 'Listing saya</a>' +
      '<a href="#/pesanan">' + icon('truck', 16) + 'Pesanan</a>' +
      '<a href="#/tukar">' + icon('swap', 16) + 'Tukar</a>' +
      '<a href="#/sewa">' + icon('calendar', 16) + 'Sewa</a>' +
      '<a href="#/donasi">' + icon('gift', 16) + 'Donasi</a>' +
      '<a href="#/ulasan">' + icon('star', 16) + 'Ulasan</a>' +
      '<a href="#/ide-bangun">' + icon('sparkle', 16) + 'Ide bangun</a>' +
      (isAdmin ? '<a href="#/dampak">' + icon('leaf', 16) + 'Dashboard dampak</a><a href="#/admin">' + icon('shield', 16) + 'Panel admin</a>' : '') +
      '<button type="button" data-action="logout">' + icon('logout', 16) + 'Keluar</button>' +
      '</div></div>'
    ) : (
      '<a class="btn btn-ghost btn-sm" href="#/masuk">Masuk</a>'
    );
    const mobile = navItems(isAdmin).map(function (n) {
      return '<a class="mobile-link' + (activeKey === n.key ? ' is-active' : '') + '" href="' + n.href + '">' + esc(n.label) + '</a>';
    }).join('') +
      '<a class="mobile-link" href="#/ide-bangun">Ide bangun</a>' +
      '<a class="mobile-link" href="#/jual">Jual set</a>' +
      (!u ? '<a class="mobile-link" href="#/masuk">Masuk</a><a class="mobile-link" href="#/daftar">Daftar</a>' :
        '<a class="mobile-link" href="#/akun">Akun & profil</a><a class="mobile-link" href="#/akun/listing">Listing saya</a><a class="mobile-link" href="#/pesanan">Pesanan</a><a class="mobile-link" href="#/ulasan">Ulasan</a>' +
        (isAdmin ? '<a class="mobile-link" href="#/admin">Panel admin</a>' : '') +
        '<button type="button" class="mobile-link mobile-logout" data-action="logout">Keluar</button>');

    return '<header class="site-header" id="site-header">' +
      '<div class="wrap header-inner">' +
      logo() +
      '<nav class="nav-main" aria-label="Navigasi utama">' + nav + '</nav>' +
      '<div class="header-actions">' +
      '<a class="header-icon" href="#/katalog" aria-label="Cari set di katalog">' + icon('search', 20) + '</a>' +
      '<a class="header-icon" href="#/keranjang" aria-label="Keranjang, ' + cartN + ' item">' + icon('cart', 20) + (cartN ? '<span class="count-badge">' + cartN + '</span>' : '') + '</a>' +
      (u ? '<a class="header-icon" href="#/notifikasi" aria-label="Notifikasi, ' + unread + ' belum dibaca">' + icon('bell', 20) + (unread ? '<span class="count-badge">' + (unread > 9 ? '9+' : unread) + '</span>' : '') + '</a>' : '') +
      userMenu +
      '<a class="btn btn-primary btn-sm header-cta" href="#/jual">Jual set</a>' +
      '<button type="button" class="btn-icon menu-toggle" id="menu-toggle" aria-expanded="false" aria-controls="mobile-nav" aria-label="Buka menu navigasi">' + icon('menu', 22) + '</button>' +
      '</div></div>' +
      '<nav class="mobile-nav" id="mobile-nav" aria-label="Navigasi seluler" hidden>' + mobile + '</nav>' +
      '</header>';
  }

  function footer() {
    const u = S.currentUser();
    const isAdmin = !!(u && u.role === 'admin');
    return '<footer class="site-footer">' +
      '<div class="wrap footer-grid">' +
      '<div class="footer-brand">' + logo() +
      '<p class="footer-tagline">Balok yang berhenti dimainkan tetap punya cerita berikutnya. Jual, tukar, sewa, atau donasikan set bekas dengan status kelengkapan yang jujur.</p>' +
      '<p class="footer-note">Lokasi awal komunitas: Denpasar, Bali.</p></div>' +
      '<div class="footer-col"><h2>Jelajahi</h2><a href="#/katalog">Semua katalog</a><a href="#/katalog?type=jual">Dijual</a><a href="#/katalog?type=tukar">Ditukar</a><a href="#/katalog?type=sewa">Disewakan</a><a href="#/katalog?type=donasi">Donasi</a></div>' +
      '<div class="footer-col"><h2>Alat</h2><a href="#/kalkulator">Kalkulator nilai bekas</a><a href="#/ide-bangun">Ide bangun dari balok sisa</a>' + (isAdmin ? '<a href="#/dampak">Dashboard dampak</a>' : '') + '<a href="#/jual">Unggah listing</a></div>' +
      '<div class="footer-col"><h2>Akun</h2><a href="#/masuk">Masuk</a><a href="#/daftar">Daftar</a><a href="#/pesanan">Pesanan & pengiriman</a><a href="#/ulasan">Ulasan saya</a><a href="#/akun">Pengaturan akun</a></div>' +
      '</div>' +
      '<div class="wrap footer-legal">' +
      '<p class="footer-copy">© 2026 BrickLoop · Data demo tersimpan di peramban perangkat ini.</p>' +
      '</div></footer>';
  }

  function timeline(items) {
    return '<ol class="timeline">' + items.map(function (t) {
      return '<li class="timeline-item' + (t.done ? ' is-done' : '') + '"><span class="timeline-dot" aria-hidden="true">' + (t.done ? icon('check', 13) : '') + '</span>' +
        '<div><p class="timeline-label">' + esc(t.label) + '</p>' + (t.at ? '<p class="timeline-time">' + esc(U.fmtDateTime(t.at)) + '</p>' : '<p class="timeline-time">Menunggu</p>') + '</div></li>';
    }).join('') + '</ol>';
  }

  function toastAndModalRoots() {
    return '<div id="toast-region" class="toast-region" aria-live="polite" aria-atomic="false"></div><div id="modal-root"></div>';
  }

  BL.components = {
    logo: logo, typePill: typePill, tonePill: tonePill, stars: stars, completenessChip: completenessChip,
    listingCard: listingCard, emptyState: emptyState, fieldError: fieldError, pageHead: pageHead,
    authGate: authGate, header: header, footer: footer, timeline: timeline, toastAndModalRoots: toastAndModalRoots, setOf: setOf,
    navItems: navItems
  };
})();
