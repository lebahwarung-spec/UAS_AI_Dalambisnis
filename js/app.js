/* BrickLoop — shell aplikasi, router hash, dan interaksi global */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});
  const U = BL.util, S = BL.store, C = BL.components;

  const DYNAMIC = [
    { base: '/listing', key: '/listing', title: 'Detail listing' },
    { base: '/pesanan', key: '/pesanan/:id', title: 'Detail pesanan' },
    { base: '/profil', key: '/profil', title: 'Profil penjual' }
  ];
  const TITLES = {
    '/': 'BrickLoop — Jual, tukar, sewa & donasi set LEGO bekas',
    '/katalog': 'Katalog set bekas — BrickLoop',
    '/keranjang': 'Keranjang — BrickLoop',
    '/checkout': 'Checkout — BrickLoop',
    '/pesanan': 'Pesanan saya — BrickLoop',
    '/tukar': 'Tukar set — BrickLoop',
    '/sewa': 'Sewa set — BrickLoop',
    '/donasi': 'Donasi set — BrickLoop',
    '/notifikasi': 'Notifikasi — BrickLoop',
    '/ulasan': 'Ulasan & rating — BrickLoop',
    '/masuk': 'Masuk — BrickLoop',
    '/daftar': 'Daftar akun — BrickLoop',
    '/akun': 'Akun & profil — BrickLoop',
    '/akun/listing': 'Listing saya — BrickLoop',
    '/jual': 'Unggah listing — BrickLoop',
    '/kalkulator': 'Kalkulator nilai bekas — BrickLoop',
    '/ide-bangun': 'Ide bangun — BrickLoop',
    '/dampak': 'Dashboard dampak — BrickLoop',
    '/admin': 'Panel admin — BrickLoop',
    '/admin/verifikasi': 'Verifikasi listing — BrickLoop',
    '/admin/laporan': 'Laporan listing — BrickLoop',
    '/admin/pengguna': 'Pengguna — BrickLoop'
  };
  const NAV_FOR = {
    '/katalog': 'katalog', '/listing': 'katalog', '/keranjang': 'katalog', '/checkout': 'katalog',
    '/tukar': 'tukar', '/sewa': 'sewa', '/donasi': 'donasi', '/kalkulator': 'kalkulator', '/dampak': 'dampak'
  };

  let current = { path: '/', key: '/', query: {}, params: [] };
  let slotHeader, slotFooter, viewEl, announcer;

  function normalizePath(path) {
    let p = path || '/';
    if (p.charAt(0) !== '/') p = '/' + p;
    if (p.length > 1) p = p.replace(/\/+$/, '');
    return p || '/';
  }

  function resolve(path) {
    if (BL.views[path]) return { key: path, params: [] };
    const segs = path.split('/').filter(Boolean);
    if (segs.length === 2) {
      const dyn = DYNAMIC.find(function (d) { return d.base === '/' + segs[0]; });
      if (dyn && BL.views[dyn.key]) {
        let id = segs[1];
        try { id = decodeURIComponent(id); } catch (e) { /* biarkan apa adanya */ }
        return { key: dyn.key, params: [id] };
      }
    }
    return null;
  }

  function activeNav() {
    return NAV_FOR[current.key] || '';
  }

  function refreshShell() {
    if (!slotHeader) return;
    slotHeader.innerHTML = C.header(activeNav());
    slotFooter.innerHTML = C.footer();
    // Reset status menu setelah header dibangun ulang
    const toggle = slotHeader.querySelector('#account-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
  }

  function closeMenus() {
    if (!slotHeader) return;
    const menu = slotHeader.querySelector('#account-menu');
    const toggle = slotHeader.querySelector('#account-toggle');
    if (menu && !menu.hidden) { menu.hidden = true; if (toggle) toggle.setAttribute('aria-expanded', 'false'); }
    const mnav = slotHeader.querySelector('#mobile-nav');
    const mtoggle = slotHeader.querySelector('#menu-toggle');
    if (mnav && !mnav.hidden) {
      mnav.hidden = true;
      if (mtoggle) { mtoggle.setAttribute('aria-expanded', 'false'); mtoggle.setAttribute('aria-label', 'Buka menu navigasi'); mtoggle.innerHTML = U.icon('menu', 22); }
    }
  }

  function notFoundHtml() {
    return '<div class="wrap page">' + C.emptyState(
      'Halaman tidak ditemukan',
      'Alamat yang kamu buka tidak ada di BrickLoop. Mungkin tautannya salah atau halaman sudah dipindahkan.',
      '<a class="btn btn-primary" href="#/">Kembali ke beranda</a><a class="btn btn-secondary" href="#/katalog">Lihat katalog</a>',
      'alert'
    ) + '</div>';
  }

  function titleFor(key, params) {
    if (key === '/listing' && params[0]) {
      const l = S.getListing(params[0]);
      const set = l ? S.getSet(l.setId) : null;
      if (set) return set.name + ' (' + set.number + ') — BrickLoop';
    }
    if (key === '/pesanan/:id' && params[0]) {
      const o = S.getOrder(params[0]);
      if (o) return 'Pesanan ' + o.code + ' — BrickLoop';
    }
    if (key === '/profil' && params[0]) {
      const u = S.getUser(params[0]);
      if (u) return u.name + ' — BrickLoop';
    }
    return TITLES[key] || 'BrickLoop';
  }

  function render(opts) {
    opts = opts || {};
    const parsed = U.parseHash();
    const path = normalizePath(parsed.path);
    const match = resolve(path);
    const key = match ? match.key : '';
    const ctx = { path: path, key: key, query: parsed.query || {}, params: match ? match.params : [] };
    current = ctx;

    const view = match ? BL.views[match.key] : null;
    // Bangun ulang header/footer juga saat render penuh agar badge & menu ikut segar
    if (!opts.keepShell) refreshShell();
    closeMenus();

    if (!view) {
      viewEl.innerHTML = notFoundHtml();
      document.title = 'Halaman tidak ditemukan — BrickLoop';
      if (announcer) announcer.textContent = document.title;
    } else {
      viewEl.innerHTML = view.render(ctx);
      document.title = titleFor(match.key, ctx.params);
      if (announcer) announcer.textContent = document.title;
      try {
        if (typeof view.mount === 'function') view.mount(ctx, viewEl);
      } catch (err) {
        // Tampilkan pesan ramah alih-alih halaman kosong bila terjadi galat tak terduga
        if (window.console && console.error) console.error('BrickLoop mount error', err);
        const box = document.createElement('div');
        box.className = 'wrap page';
        box.innerHTML = C.emptyState('Terjadi kendala saat memuat halaman', 'Coba muat ulang halaman ini. Data demo di perambanmu tidak terhapus.', '<button type="button" class="btn btn-primary" onclick="location.reload()">Muat ulang</button><a class="btn btn-secondary" href="#/">Ke beranda</a>', 'alert');
        viewEl.appendChild(box);
      }
    }

    if (opts.scroll === false) {
      // pertahankan posisi gulir (dipakai rerender aksi dalam halaman)
    } else {
      window.scrollTo(0, 0);
    }
    if (opts.focus) {
      try { viewEl.focus({ preventScroll: true }); } catch (e) { try { viewEl.focus(); } catch (e2) { /* noop */ } }
    }
  }

  function handleRoute() {
    render({ focus: true });
  }

  function rerender() {
    render({ scroll: false, keepShell: true });
  }

  /* ---------- Aksi global ---------- */
  function askLogout() {
    const u = S.currentUser();
    if (!u) return;
    U.confirmDialog({
      title: 'Keluar dari akun?',
      message: 'Kamu keluar sebagai ' + u.name + '. Data demo di perangkat ini tetap tersimpan dan bisa dimasuki lagi kapan saja.',
      confirmLabel: 'Keluar', cancelLabel: 'Tetap masuk'
    }).then(function (ok) {
      if (!ok) return;
      S.logout();
      U.toast('Kamu sudah keluar.');
      if (current.path === '/') { render({}); } else { U.go('/'); }
    });
  }

  function bindGlobal() {
    // Toggle menu akun & menu seluler (delegasi pada slot header agar tahan render ulang)
    slotHeader.addEventListener('click', function (e) {
      const accBtn = e.target.closest('#account-toggle');
      if (accBtn) {
        const menu = slotHeader.querySelector('#account-menu');
        if (!menu) return;
        const willOpen = menu.hidden;
        menu.hidden = !willOpen;
        accBtn.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) { const first = menu.querySelector('a, button'); if (first) first.focus(); }
        return;
      }
      const menuBtn = e.target.closest('#menu-toggle');
      if (menuBtn) {
        const mnav = slotHeader.querySelector('#mobile-nav');
        if (!mnav) return;
        const willOpen = mnav.hidden;
        mnav.hidden = !willOpen;
        menuBtn.setAttribute('aria-expanded', String(willOpen));
        menuBtn.setAttribute('aria-label', willOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi');
        menuBtn.innerHTML = U.icon(willOpen ? 'x' : 'menu', 22);
        if (willOpen) { const first = mnav.querySelector('a, button'); if (first) first.focus(); }
        return;
      }
      // klik tautan di menu akun / menu seluler → tutup
      if (e.target.closest('#account-menu a') || e.target.closest('#mobile-nav a')) closeMenus();
    });

    // Klik di luar menu → tutup
    document.addEventListener('click', function (e) {
      if (e.target.closest('.account-wrap') || e.target.closest('#menu-toggle')) return;
      closeMenus();
    });

    // Escape → tutup menu
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      const wrap = slotHeader.querySelector('.account-wrap');
      const isOpen = (wrap && slotHeader.querySelector('#account-menu') && !slotHeader.querySelector('#account-menu').hidden) ||
        (slotHeader.querySelector('#mobile-nav') && !slotHeader.querySelector('#mobile-nav').hidden);
      if (!isOpen) return;
      closeMenus();
      const acc = slotHeader.querySelector('#account-toggle');
      const mbtn = slotHeader.querySelector('#menu-toggle');
      const target = (mbtn && mbtn.offsetParent !== null) ? mbtn : acc;
      if (target) target.focus();
    });

    // Logout dari mana pun (header, halaman akun, gerbang admin)
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-action="logout"]');
      if (!btn) return;
      e.preventDefault();
      // menu akun mungkin masih terbuka; tutup dulu agar dialog bersih
      closeMenus();
      askLogout();
    });

    // Tautan lewati navigasi (bukan tautan hash agar tidak mengubah rute)
    const skip = document.getElementById('skip-link');
    if (skip) skip.addEventListener('click', function () {
      try { viewEl.focus({ preventScroll: true }); } catch (e) { viewEl.focus(); }
      const heading = viewEl.querySelector('h1');
      if (heading) { if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
    });

    // Saat hash berubah → render rute baru
    window.addEventListener('hashchange', handleRoute);

    // Kembalikan fokus dari dialog yang ditutup via keyboard tidak perlu penanganan tambahan
  }

  function boot() {
    S.init();
    try { S.ensureRentalReminders(); } catch (e) { /* noop */ }

    const app = document.getElementById('app');
    if (!app) return;
    app.innerHTML =
      '<div id="site-header-slot"></div>' +
      '<main id="main-view" tabindex="-1"></main>' +
      '<div id="site-footer-slot"></div>' +
      '<div id="route-announcer" class="sr-only" aria-live="polite" aria-atomic="true"></div>' +
      C.toastAndModalRoots();

    slotHeader = document.getElementById('site-header-slot');
    slotFooter = document.getElementById('site-footer-slot');
    viewEl = document.getElementById('main-view');
    announcer = document.getElementById('route-announcer');

    bindGlobal();
    refreshShell();

    // Normalisasi URL tanpa hash menjadi #/
    if (!location.hash) {
      try { history.replaceState(null, '', '#/'); } catch (e) { /* file:// di beberapa peramban */ }
    }
    render({ focus: false });
  }

  BL.app = { refreshShell: refreshShell, rerender: rerender, render: render, closeMenus: closeMenus, current: function () { return current; } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
