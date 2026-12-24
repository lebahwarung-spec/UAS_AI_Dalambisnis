/* BrickLoop — tampilan akun, unggah listing, kalkulator, ide bangun, dampak, panel admin */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});
  BL.views = BL.views || {};
  const U = BL.util, S = BL.store, C = BL.components;
  const esc = U.esc, icon = U.icon;

  function rerender() { BL.app.rerender(); }
  function requireLogin(what) { return S.currentUser() ? null : '<div class="wrap page">' + C.authGate(what) + '</div>'; }
  function nextTarget(ctx) {
    const n = String(ctx.query.next || '');
    return n && n.charAt(0) === '#' ? n : '';
  }
  function fieldErrAttr(name) { return '<p class="field-error" data-error="' + name + '" role="alert" hidden></p>'; }
  function setFormError(form, name, msg) {
    const el = form.querySelector('[data-error="' + name + '"]');
    if (el) { el.innerHTML = msg ? icon('alert', 14) + '<span>' + U.esc(msg) + '</span>' : ''; el.hidden = !msg; }
    const input = form.querySelector('[name="' + name + '"]');
    if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
  }

  /* =========================================================
     MASUK
     ========================================================= */
  BL.views['/masuk'] = {
    render: function (ctx) {
      const next = nextTarget(ctx);
      return '<div class="auth-page"><div class="wrap auth-grid">' +
        '<div class="auth-aside"><p class="sticker sticker--yellow">Masuk ke BrickLoop</p><h1>Lanjutkan putaran balokmu.</h1><p>Keranjang, tawaran tukar, jadwal sewa, dan listing tersimpan di akunmu.</p>' +
        '<ul class="auth-points"><li>' + icon('shield', 18) + ' Cek kelengkapan sebelum bayar</li><li>' + icon('swap', 18) + ' Tukar set tanpa beli baru</li><li>' + icon('gift', 18) + ' Donasikan ke sekolah dan panti</li></ul>' +
        '<div class="auth-art" aria-hidden="true">' + U.brickArt({ number: 'BL', name: 'BrickLoop', theme: 'Ideas' }) + '</div></div>' +
        '<div class="panel auth-card"><h2>Masuk dengan email</h2><p class="panel-note">Belum punya akun? <a href="' + esc(U.buildHash('/daftar', next ? { next: next } : {})) + '">Daftar gratis</a></p>' +
        '<form id="login-form" class="form-stack" novalidate>' +
        '<p class="form-banner" id="login-banner" role="alert" hidden></p>' +
        '<div class="field"><label class="label" for="lg-email">Email</label><input class="input" id="lg-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="nama@email.com" required>' + fieldErrAttr('email') + '</div>' +
        '<div class="field"><label class="label" for="lg-password">Kata sandi</label><input class="input" id="lg-password" name="password" type="password" autocomplete="current-password" placeholder="Minimal 8 karakter" required>' + fieldErrAttr('password') + '</div>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block">Masuk</button></form>' +
        '<div class="demo-accounts"><p class="demo-title">Coba cepat dengan akun demo (2 akun)</p><div class="demo-btns">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-demo="budi@example.com|demo1234">Pengguna (Penjual &amp; Pembeli)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-demo="admin@brickloop.id|admin123">Admin</button>' +
        '</div><p class="hint">Hanya dua akun demo: <strong>Pengguna</strong> (penjual &amp; pembeli) dan <strong>Admin</strong>. Tombol demo langsung mengisi email dan kata sandi. Kata sandi disimpan sebagai hash di peramban.</p></div>' +
        '</div></div></div>';
    },
    mount: function (ctx, root) {
      const form = root.querySelector('#login-form');
      const banner = root.querySelector('#login-banner');
      function submit() { form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
      // Tombol demo berada di luar <form>, jadi dicari dari root halaman
      root.querySelectorAll('[data-demo]').forEach(function (b) {
        b.addEventListener('click', function () {
          const parts = b.getAttribute('data-demo').split('|');
          form.querySelector('[name="email"]').value = parts[0];
          form.querySelector('[name="password"]').value = parts[1];
          submit();
        });
      });
      form.querySelector('[name="email"]').addEventListener('blur', function (e) {
        const v = e.target.value.trim();
        setFormError(form, 'email', v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Format email belum benar, contoh: nama@email.com.' : '');
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        banner.hidden = true; setFormError(form, 'email', ''); setFormError(form, 'password', '');
        const fd = new FormData(form); const email = String(fd.get('email') || '').trim(), password = String(fd.get('password') || '');
        let bad = false;
        if (!email) { setFormError(form, 'email', 'Email wajib diisi.'); bad = true; }
        if (!password) { setFormError(form, 'password', 'Kata sandi wajib diisi.'); bad = true; }
        if (bad) { const f = form.querySelector('[aria-invalid="true"]'); if (f) f.focus(); return; }
        const r = S.login(email, password);
        if (!r.ok) { banner.textContent = r.error; banner.hidden = false; form.querySelector('[name="password"]').focus(); return; }
        U.toast('Selamat datang kembali, ' + r.user.name.split(' ')[0] + '!');
        const next = nextTarget(ctx);
        BL.app.refreshShell();
        if (next) location.hash = next.slice(1); else U.go('/akun');
      });
    }
  };

  /* =========================================================
     DAFTAR
     ========================================================= */
  BL.views['/daftar'] = {
    render: function (ctx) {
      const next = nextTarget(ctx);
      return '<div class="auth-page"><div class="wrap auth-grid">' +
        '<div class="auth-aside"><p class="sticker sticker--yellow">Daftar gratis</p><h1>Satu akun untuk jual, tukar, sewa, dan donasi.</h1><p>Cukup email dan kata sandi. Setelah terdaftar, kamu bisa langsung mengunggah listing pertamamu.</p>' +
        '<ul class="auth-points"><li>' + icon('box', 18) + ' Unggah set dan tandai bagian yang hilang</li><li>' + icon('truck', 18) + ' Lacak pembayaran dan pengiriman</li><li>' + icon('star', 18) + ' Bangun reputasi lewat ulasan asli</li></ul>' +
        '<div class="auth-art" aria-hidden="true">' + U.brickArt({ number: 'NEW', name: 'Member baru', theme: 'Creator' }) + '</div></div>' +
        '<div class="panel auth-card"><h2>Buat akun baru</h2><p class="panel-note">Sudah punya akun? <a href="' + esc(U.buildHash('/masuk', next ? { next: next } : {})) + '">Masuk di sini</a></p>' +
        '<form id="register-form" class="form-stack" novalidate>' +
        '<p class="form-banner" id="reg-banner" role="alert" hidden></p>' +
        '<div class="field"><label class="label" for="rg-name">Nama lengkap</label><input class="input" id="rg-name" name="name" type="text" autocomplete="name" placeholder="Contoh: Sinta Wijaya" required>' + fieldErrAttr('name') + '</div>' +
        '<div class="field"><label class="label" for="rg-email">Email</label><input class="input" id="rg-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="nama@email.com" required>' + fieldErrAttr('email') + '</div>' +
        '<div class="row gap-3 form-row-2"><div class="field grow"><label class="label" for="rg-city">Kota</label><input class="input" id="rg-city" name="city" type="text" autocomplete="address-level2" value="Denpasar" required>' + fieldErrAttr('city') + '</div>' +
        '<div class="field grow"><label class="label" for="rg-phone">Nomor WhatsApp <span class="opt">opsional</span></label><input class="input" id="rg-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812xxxx"></div></div>' +
        '<div class="field"><label class="label" for="rg-password">Kata sandi</label><input class="input" id="rg-password" name="password" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter" required><p class="hint">Minimal 8 karakter. Gunakan kombinasi yang tidak dipakai di situs lain.</p>' + fieldErrAttr('password') + '</div>' +
        '<div class="field"><label class="label" for="rg-password2">Ulangi kata sandi</label><input class="input" id="rg-password2" name="password2" type="password" autocomplete="new-password" placeholder="Ketik ulang kata sandi" required>' + fieldErrAttr('password2') + '</div>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block">Daftar & mulai</button>' +
        '<p class="fine-print">' + icon('info', 14) + ' Dengan mendaftar, kamu setuju memakai platform untuk transaksi yang jujur. BrickLoop bukan situs resmi LEGO.</p></form></div></div></div>';
    },
    mount: function (ctx, root) {
      const form = root.querySelector('#register-form');
      const banner = root.querySelector('#reg-banner');
      const rules = {
        name: function (v) { return v.trim().length < 3 ? 'Nama minimal 3 karakter.' : ''; },
        email: function (v) { return !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? 'Format email belum benar, contoh: nama@email.com.' : ''; },
        city: function (v) { return v.trim().length < 3 ? 'Isi nama kota.' : ''; },
        password: function (v) { return v.length < 8 ? 'Kata sandi minimal 8 karakter.' : ''; },
        password2: function (v) { return v !== form.querySelector('[name="password"]').value ? 'Konfirmasi kata sandi belum sama.' : ''; }
      };
      let attempted = false;
      ['name', 'email', 'city', 'password', 'password2'].forEach(function (n) {
        const el = form.querySelector('[name="' + n + '"]');
        el.addEventListener('blur', function () { if (el.value) setFormError(form, n, rules[n](el.value)); });
        el.addEventListener('input', function () { if (attempted || el.getAttribute('aria-invalid') === 'true') setFormError(form, n, rules[n](el.value)); });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault(); attempted = true; banner.hidden = true;
        const fd = new FormData(form);
        const data = { name: fd.get('name'), email: fd.get('email'), city: fd.get('city'), phone: fd.get('phone'), password: fd.get('password'), password2: fd.get('password2') };
        let first = null, bad = false;
        Object.keys(rules).forEach(function (n) { const msg = rules[n](String(data[n] || '')); setFormError(form, n, msg); if (msg && !first) first = form.querySelector('[name="' + n + '"]'); if (msg) bad = true; });
        if (bad) { if (first) first.focus(); return; }
        const r = S.register(data);
        if (!r.ok) { if (r.field) { setFormError(form, r.field, r.error); const f = form.querySelector('[name="' + r.field + '"]'); if (f) f.focus(); } else { banner.textContent = r.error; banner.hidden = false; } return; }
        U.toast('Akun dibuat. Selamat datang, ' + r.user.name.split(' ')[0] + '!');
        const next = nextTarget(ctx);
        BL.app.refreshShell();
        if (next) location.hash = next.slice(1); else U.go('/akun');
      });
    }
  };

  /* =========================================================
     AKUN & PROFIL
     ========================================================= */
  BL.views['/akun'] = {
    render: function () {
      const gate = requireLogin('membuka halaman akun'); if (gate) return gate;
      const u = S.currentUser();
      const mine = S.listingsBySeller(u.id);
      const imp = S.userImpact(u.id);
      const completed = S.ordersFor(u.id).filter(function (o) { return o.status === 'selesai'; }).length + S.swapsFor(u.id).filter(function (x) { return x.status === 'selesai'; }).length + S.rentalsFor(u.id).filter(function (x) { return x.status === 'selesai'; }).length;
      return '<div class="wrap page">' +
        C.pageHead('Akun & profil', 'Kelola data kontak, keamanan, dan data demo di peramban ini.') +
        '<div class="profile-head panel"><span class="avatar avatar--xl" aria-hidden="true">' + esc(u.name.trim().charAt(0).toUpperCase()) + '</span>' +
        '<div class="profile-info"><h2>' + esc(u.name) + '</h2><p class="profile-meta">' + esc(u.email) + ' · ' + esc(u.city || 'Denpasar') + ' · ' + (u.role === 'admin' ? 'Admin' : 'Anggota') + ' · Bergabung ' + esc(U.fmtDate(u.createdAt)) + '</p></div>' +
        '<a class="btn btn-secondary" href="#/profil/' + esc(u.id) + '">Lihat profil publik</a></div>' +
        '<div class="kpi-grid kpi-grid--4">' +
        '<div class="kpi panel"><span class="kpi-label">Listing milikmu</span><strong class="kpi-value">' + mine.length + '</strong><span class="kpi-sub">' + mine.filter(function (l) { return l.status === 'active'; }).length + ' aktif di katalog</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Transaksi selesai</span><strong class="kpi-value">' + completed + '</strong><span class="kpi-sub">pesanan, tukar, sewa, donasi</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Kontribusi dampak</span><strong class="kpi-value">' + imp.count + ' set</strong><span class="kpi-sub">± ' + imp.kg.toFixed(1).replace('.', ',') + ' kg tersirkulasi</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Ulasan diterima</span><strong class="kpi-value">' + (S.sellerStats(u.id).count ? S.sellerStats(u.id).avg.toFixed(1).replace('.', ',') : '—') + '</strong><span class="kpi-sub">' + S.sellerStats(u.id).count + ' ulasan</span></div>' +
        '</div>' +
        '<div class="account-grid">' +
        '<section class="panel form-panel"><h2>Profil</h2><p class="panel-note">Nama, kota, dan organisasi tampil di profil publik serta halaman listing.</p>' +
        '<form id="profile-form" class="form-stack" novalidate>' +
        '<div class="field"><label class="label" for="ac-name">Nama lengkap</label><input class="input" id="ac-name" name="name" type="text" autocomplete="name" value="' + esc(u.name) + '" required>' + fieldErrAttr('name') + '</div>' +
        '<div class="row gap-3 form-row-2"><div class="field grow"><label class="label" for="ac-city">Kota</label><input class="input" id="ac-city" name="city" type="text" autocomplete="address-level2" value="' + esc(u.city) + '"></div>' +
        '<div class="field grow"><label class="label" for="ac-phone">Nomor WhatsApp</label><input class="input" id="ac-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(u.phone) + '"></div></div>' +
        '<div class="field"><label class="label" for="ac-org">Organisasi / komunitas <span class="opt">opsional</span></label><input class="input" id="ac-org" name="org" type="text" value="' + esc(u.org) + '" placeholder="Contoh: SD Negeri 2 Sanur"></div>' +
        '<div class="field"><label class="label" for="ac-bio">Bio singkat <span class="opt">opsional</span></label><textarea class="textarea" id="ac-bio" name="bio" rows="3" maxlength="300" placeholder="Ceritakan koleksi atau kebiasaan berbagimu di BrickLoop.">' + esc(u.bio) + '</textarea></div>' +
        '<button type="submit" class="btn btn-primary">Simpan profil</button></form></section>' +

        '<div class="account-side">' +
        '<section class="panel form-panel"><h2>Ubah kata sandi</h2>' +
        '<form id="password-form" class="form-stack" novalidate>' +
        '<div class="field"><label class="label" for="pw-old">Kata sandi saat ini</label><input class="input" id="pw-old" name="old" type="password" autocomplete="current-password" required>' + fieldErrAttr('old') + '</div>' +
        '<div class="field"><label class="label" for="pw-new">Kata sandi baru</label><input class="input" id="pw-new" name="new" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter" required>' + fieldErrAttr('new') + '</div>' +
        '<button type="submit" class="btn btn-secondary">Perbarui kata sandi</button></form></section>' +

        '<section class="panel form-panel"><h2>Data demo</h2><p class="panel-note">Semua data tersimpan di localStorage peramban ini. Ekspor untuk cadangan, atau reset ke data contoh.</p>' +
        '<div class="row gap-3 flex-wrap"><button type="button" class="btn btn-secondary btn-sm" id="btn-export">' + icon('upload', 15) + ' Ekspor JSON</button>' +
        '<label class="btn btn-secondary btn-sm" for="import-file">Impor JSON</label><input type="file" id="import-file" accept="application/json,.json" class="sr-only">' +
        '<button type="button" class="btn btn-sm btn-ghost link-btn--danger" id="btn-reset">Reset data demo</button></div>' +
        '<div class="row gap-3 flex-wrap mt-4"><button type="button" class="btn btn-ghost btn-sm" data-action="logout">' + icon('logout', 15) + ' Keluar dari akun</button></div></section>' +
        '</div></div></div>';
    },
    mount: function (ctx, root) {
      const u = S.currentUser(); if (!u) return;
      const pf = root.querySelector('#profile-form');
      pf.addEventListener('submit', function (e) {
        e.preventDefault(); const fd = new FormData(pf);
        const r = S.updateProfile({ name: fd.get('name'), city: fd.get('city'), phone: fd.get('phone'), org: fd.get('org'), bio: fd.get('bio') });
        if (!r.ok) { if (r.field) setFormError(pf, r.field, r.error); else U.toast(r.error, { type: 'error' }); return; }
        U.toast('Profil disimpan.'); BL.app.refreshShell(); rerender();
      });
      const pwf = root.querySelector('#password-form');
      pwf.addEventListener('submit', function (e) {
        e.preventDefault(); const fd = new FormData(pwf);
        setFormError(pwf, 'old', ''); setFormError(pwf, 'new', '');
        const r = S.changePassword(fd.get('old'), fd.get('new'));
        if (!r.ok) { setFormError(pwf, r.field || 'old', r.error); return; }
        U.toast('Kata sandi diperbarui.'); rerender();
      });
      root.querySelector('#btn-export').addEventListener('click', function () {
        const blob = new Blob([S.exportData()], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'brickloop-data.json'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); U.toast('Data diekspor sebagai brickloop-data.json.');
      });
      root.querySelector('#import-file').addEventListener('change', function (e) {
        const f = e.target.files && e.target.files[0]; if (!f) return;
        const reader = new FileReader();
        reader.onload = function () {
          const r = S.importData(String(reader.result));
          if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
          S.logout(); U.toast('Data diimpor. Silakan masuk kembali.'); BL.app.refreshShell(); U.go('/masuk');
        };
        reader.readAsText(f);
      });
      root.querySelector('#btn-reset').addEventListener('click', function () {
        U.confirmDialog({ title: 'Reset semua data demo?', message: 'Seluruh perubahan (listing, pesanan, ulasan, akun baru) akan dihapus dan diganti data contoh awal. Kamu akan keluar dari sesi ini. Tindakan ini tidak bisa diurungkan.', confirmLabel: 'Reset data demo', cancelLabel: 'Batal', danger: true })
          .then(function (ok) { if (!ok) return; S.resetDemo(); BL.app.refreshShell(); U.toast('Data demo dikembalikan ke kondisi awal.'); U.go('/'); });
      });
    }
  };

  /* =========================================================
     LISTING SAYA
     ========================================================= */
  const LSTATUS = {
    active: { label: 'Aktif', tone: 'success' }, menunggu: { label: 'Menunggu verifikasi', tone: 'warning' },
    ditolak: { label: 'Ditolak admin', tone: 'danger' }, disembunyikan: { label: 'Disembunyikan', tone: 'danger' },
    terjual: { label: 'Terjual', tone: 'neutral' }, ditukar: { label: 'Ditukar', tone: 'neutral' }, didonasikan: { label: 'Didonasikan', tone: 'neutral' },
    disewakan: { label: 'Sedang disewa', tone: 'info' }, diarsipkan: { label: 'Diarsipkan', tone: 'neutral' }
  };
  BL.views['/akun/listing'] = {
    render: function () {
      const gate = requireLogin('melihat listing kamu'); if (gate) return gate;
      const u = S.currentUser();
      const list = S.listingsBySeller(u.id);
      let h = '<div class="wrap page">' + C.pageHead('Listing saya', 'Pantau status verifikasi, perbaiki listing yang ditolak, atau arsipkan listing yang sudah tidak dipasang.', '<a class="btn btn-primary" href="#/jual">' + icon('plus', 17) + ' Unggah listing</a>');
      if (!list.length) {
        h += C.emptyState('Belum ada listing', 'Mulai dari satu set yang sudah tidak dirakit. Pilih nomor set, tandai bagian yang hilang, dan kirim untuk diperiksa admin.', '<a class="btn btn-primary" href="#/jual">Unggah listing pertama</a>', 'box') + '</div>';
        return h;
      }
      h += '<div class="table-wrap panel"><table class="table data"><caption class="sr-only">Daftar listing milikmu</caption><thead><tr><th scope="col">Set</th><th scope="col">Jenis</th><th scope="col" class="num">Harga</th><th scope="col">Kelengkapan</th><th scope="col">Status</th><th scope="col" class="num">Dilihat</th><th scope="col" class="th-actions">Aksi</th></tr></thead><tbody>' +
        list.map(function (l) {
          const set = C.setOf(l); const comp = S.completeness(l); const st = LSTATUS[l.status] || { label: l.status, tone: 'neutral' };
          const price = l.type === 'jual' ? U.fmtIDR(l.price) : l.type === 'sewa' ? U.fmtIDR(l.rentPerDay) + '/hari' : l.type === 'tukar' ? 'Tukar' : 'Gratis';
          const canEdit = ['active', 'menunggu', 'ditolak', 'disembunyikan'].indexOf(l.status) >= 0;
          const reason = l.rejectionReason || l.hideReason || '';
          return '<tr><td data-label="Set"><a class="table-title" href="#/listing/' + esc(l.id) + '">' + esc(set.name) + '</a><span class="table-sub">' + esc(set.number) + ' · ' + esc(l.code) + '</span></td>' +
            '<td data-label="Jenis">' + C.typePill(l.type) + '</td><td data-label="Harga" class="num">' + esc(price) + '</td>' +
            '<td data-label="Kelengkapan">' + esc(String(comp.pct).replace('.', ',')) + '%' + (comp.missing ? '<span class="table-sub text-danger">' + comp.missing + ' bagian hilang</span>' : '') + '</td>' +
            '<td data-label="Status">' + C.tonePill(st.label, st.tone) + (reason ? '<span class="table-sub">' + esc(reason) + '</span>' : '') + '</td>' +
            '<td data-label="Dilihat" class="num">' + U.fmtNum(l.views || 0) + '</td>' +
            '<td data-label="Aksi" class="td-actions">' + (canEdit ? '<a class="btn btn-secondary btn-sm" href="#/jual?edit=' + esc(l.id) + '">' + icon('edit', 14) + ' Edit</a>' : '') +
            (l.status !== 'diarsipkan' ? '<button type="button" class="btn btn-ghost btn-sm link-btn--danger" data-archive="' + esc(l.id) + '">' + icon('trash', 14) + ' Arsipkan</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="fine-print">' + icon('info', 14) + ' Listing baru dan listing yang diperbaiki masuk antrean verifikasi admin sebelum tampil lagi di katalog.</p></div>';
      return h;
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-archive]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-archive'); const l = S.getListing(id);
          U.confirmDialog({ title: 'Arsipkan listing ' + (l ? C.setOf(l).name : '') + '?', message: 'Listing turun dari katalog dan tidak bisa menerima transaksi baru. Riwayat transaksi yang sudah selesai tidak terhapus.', confirmLabel: 'Arsipkan listing', cancelLabel: 'Batal', danger: true })
            .then(function (ok) { if (!ok) return; const r = S.archiveListing(id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Listing diarsipkan.'); rerender(); });
        });
      });
    }
  };

  /* =========================================================
     UNGGAH / EDIT LISTING (F2, F3)
     ========================================================= */
  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function () { reject(new Error('read')); };
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          try {
            const max = 1000;
            let w = img.width, h = img.height;
            if (w > max || h > max) { const k = Math.min(max / w, max / h); w = Math.round(w * k); h = Math.round(h * k); }
            const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            const ctx2 = cv.getContext('2d'); ctx2.fillStyle = '#fff'; ctx2.fillRect(0, 0, w, h); ctx2.drawImage(img, 0, 0, w, h);
            resolve(cv.toDataURL('image/jpeg', 0.78));
          } catch (e) { reject(e); }
        };
        img.onerror = function () { reject(new Error('decode')); };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  BL.views['/jual'] = {
    render: function (ctx) {
      const gate = requireLogin('mengunggah listing'); if (gate) return gate;
      const u = S.currentUser();
      const editId = ctx.query.edit || '';
      let editing = null;
      if (editId) {
        editing = S.getListing(editId);
        if (!editing) return '<div class="wrap page">' + C.emptyState('Listing tidak ditemukan', 'Listing yang ingin diubah sudah tidak ada.', '<a class="btn btn-primary" href="#/akun/listing">Ke listing saya</a>', 'alert') + '</div>';
        if (editing.sellerId !== u.id && u.role !== 'admin') return '<div class="wrap page">' + C.emptyState('Kamu tidak bisa mengubah listing ini', 'Hanya pemilik listing yang bisa mengeditnya.', '<a class="btn btn-primary" href="#/akun/listing">Ke listing saya</a>', 'lock') + '</div>';
        if (['terjual', 'ditukar', 'didonasikan'].indexOf(editing.status) >= 0) return '<div class="wrap page">' + C.emptyState('Listing ini sudah selesai', 'Listing yang sudah menjadi bagian dari transaksi selesai tidak bisa diubah lagi.', '<a class="btn btn-primary" href="#/akun/listing">Ke listing saya</a>', 'box') + '</div>';
      }
      /* Nomor & nama set diisi sendiri oleh penjual/pembeli (tidak lagi memilih dari daftar tetap) */
      const initialKnown = editing ? S.getSet(editing.setId) : (ctx.query.set ? S.getSet(ctx.query.set) : null);
      const initialNumber = initialKnown ? initialKnown.number : '';
      const initialName = initialKnown ? initialKnown.name : '';
      const initialCustom = !!(initialKnown && initialKnown.custom);
      const initialTheme = initialCustom ? initialKnown.theme : 'Lainnya';
      const initialPieces = initialCustom ? initialKnown.pieces : '';
      const initialRrp = initialCustom && initialKnown.rrp ? initialKnown.rrp : '';
      const set = initialKnown || { id: '__custom__', custom: true, number: '', name: '', theme: 'Lainnya', pieces: 0, rrp: 0, year: null, ageMin: null, traits: [], parts: [] };
      const type = editing ? editing.type : (['jual', 'tukar', 'sewa', 'donasi'].indexOf(ctx.query.type) >= 0 ? ctx.query.type : 'jual');
      const condition = editing ? editing.condition : (BL.CONDITIONS[ctx.query.condition] ? ctx.query.condition : 'bekas_baik');
      const city = editing ? editing.city : (u.city || 'Denpasar');
      const rawPrice = String(ctx.query.price || '').trim();
      const price = editing ? editing.price : (/^\d{1,9}$/.test(rawPrice) ? rawPrice : '');
      const rentPerDay = editing ? editing.rentPerDay : '';
      const deposit = editing ? editing.deposit : '';
      const description = editing ? editing.description : '';
      const claimOf = function (name) { if (!editing) return null; const c = (editing.claims || []).find(function (x) { return x.name === name; }); return c ? c.qty : null; };
      const photos = editing && editing.photos ? editing.photos.slice() : [];

      let h = '<div class="wrap page">' +
        '<div class="page-head"><div><nav class="breadcrumb" aria-label="Jejak navigasi"><a href="#/akun/listing">Listing saya</a>' + icon('chevronRight', 14) + '<span aria-current="page">' + (editing ? 'Edit listing' : 'Listing baru') + '</span></nav>' +
        '<h1 class="page-title">' + (editing ? 'Edit listing ' + esc(set.name || 'set bekas') : 'Unggah listing set bekas') + '</h1><p class="page-sub">Listing akan tampil di katalog setelah disetujui admin.' + (u.role === 'admin' ? ' Sebagai admin, listingmu langsung aktif.' : '') + '</p></div></div>' +
        '<form id="listing-form" class="sell-layout" novalidate>' +
        '<div class="sell-main">' +

        '<section class="panel form-panel"><h2><span class="step-badge">1</span> Pilih set</h2>' +
        '<p class="panel-note">Tulis sendiri <strong>nomor</strong> dan <strong>nama set</strong> sesuai barang yang kamu punya. Jika nomornya dikenali dari katalog demo, daftar kelompok balok resmi otomatis dipakai; jika tidak, cukup isi perkiraan jumlah bagian.</p>' +
        '<div class="row gap-3 form-row-2">' +
        '<div class="field grow"><label class="label" for="setNumber">Nomor set <span class="req">wajib</span></label>' +
        '<input class="input" id="setNumber" name="setNumber" type="text" list="set-number-list" autocomplete="off" placeholder="Contoh: 75257 atau 75192" maxlength="20" value="' + esc(initialNumber) + '" required>' +
        '<datalist id="set-number-list">' + BL.SETS.map(function (s) { return '<option value="' + esc(s.number) + '">' + esc(s.name) + '</option>'; }).join('') + '</datalist>' +
        '<p class="hint">Saran nomor dari katalog demo (opsional) — nomor lain tetap bisa dipakai.</p>' + fieldErrAttr('setNumber') + '</div>' +
        '<div class="field grow"><label class="label" for="setName">Nama set <span class="req">wajib</span></label>' +
        '<input class="input" id="setName" name="setName" type="text" autocomplete="off" placeholder="Contoh: Millennium Falcon" maxlength="70" value="' + esc(initialName) + '" required>' + fieldErrAttr('setName') + '</div>' +
        '</div>' +
        '<div class="custom-set-fields" id="custom-set-fields"' + (initialCustom || !initialKnown ? '' : ' hidden') + '>' +
        '<div class="row gap-3 form-row-2">' +
        '<div class="field grow"><label class="label" for="setTheme">Tema / seri</label><select class="select" id="setTheme" name="setTheme">' +
        BL.CUSTOM_THEMES.map(function (t) { return '<option value="' + esc(t) + '"' + (t === initialTheme ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field grow"><label class="label" for="setPieces">Perkiraan jumlah bagian <span class="req">wajib</span></label><input class="input" id="setPieces" name="setPieces" type="number" inputmode="numeric" min="1" max="20000" step="1" placeholder="Contoh: 1200" value="' + esc(initialPieces ? String(initialPieces) : '') + '">' + fieldErrAttr('setPieces') + '</div>' +
        '</div>' +
        '<div class="field"><label class="label" for="setRrp">Harga baru acuan (Rp) <span class="opt">opsional</span></label><input class="input" id="setRrp" name="setRrp" type="text" inputmode="numeric" placeholder="Contoh: 1999000" value="' + esc(initialRrp ? String(initialRrp) : '') + '"><p class="hint">Dipakai untuk perbandingan harga di listing. Boleh dikosongkan.</p></div>' +
        '</div>' +
        '<div class="set-facts" id="set-facts">' + setFactsHtml(set) + '</div></section>' +

        '<section class="panel form-panel"><h2><span class="step-badge">2</span> Jenis transaksi</h2>' +
        '<fieldset class="type-cards"><legend class="sr-only">Pilih jenis transaksi</legend>' +
        [['jual', 'Jual', 'Tetapkan harga, pembeli bayar lewat platform.', 'cart'], ['tukar', 'Tukar', 'Minta set lain sebagai gantinya.', 'swap'], ['sewa', 'Sewa', 'Tarif harian dan deposit yang dikembalikan.', 'calendar'], ['donasi', 'Donasi', 'Berikan ke penerima pilihan atau lembaga mitra.', 'gift']].map(function (t) {
          return '<label class="type-card"><input type="radio" name="type" value="' + t[0] + '"' + (type === t[0] ? ' checked' : '') + '><span class="type-card-body">' + icon(t[3], 20) + '<strong>' + t[1] + '</strong><span>' + t[2] + '</span></span></label>';
        }).join('') + '</fieldset>' + fieldErrAttr('type') +
        '<div class="field"><label class="label" for="condition">Kondisi set</label><select class="select" id="condition" name="condition">' +
        Object.keys(BL.CONDITIONS).map(function (k) { return '<option value="' + k + '"' + (condition === k ? ' selected' : '') + '>' + esc(BL.CONDITIONS[k].label) + '</option>'; }).join('') + '</select>' + fieldErrAttr('condition') + '</div>' +
        '<div class="price-fields" id="price-fields">' +
        '<div class="field" data-for="jual"><label class="label" for="price">Harga jual (Rp)</label><input class="input" id="price" name="price" type="text" inputmode="numeric" placeholder="Contoh: 1650000" value="' + esc(price ? String(price) : '') + '"><p class="hint">' + (set.rrp ? 'Bandingkan dengan harga baru ' + esc(U.fmtIDR(set.rrp)) + '. ' : 'Bandingkan dengan harga pasar set ini. ') + 'Kalkulator nilai bekas bisa membantu.</p>' + fieldErrAttr('price') + '</div>' +
        '<div class="field" data-for="sewa"><label class="label" for="rentPerDay">Tarif sewa per hari (Rp)</label><input class="input" id="rentPerDay" name="rentPerDay" type="text" inputmode="numeric" placeholder="Contoh: 145000" value="' + esc(rentPerDay ? String(rentPerDay) : '') + '">' + fieldErrAttr('rentPerDay') + '</div>' +
        '<div class="field" data-for="sewa"><label class="label" for="deposit">Deposit (Rp)</label><input class="input" id="deposit" name="deposit" type="text" inputmode="numeric" placeholder="Contoh: 750000" value="' + esc(deposit ? String(deposit) : '') + '"><p class="hint">Dikembalikan setelah pemilik mengonfirmasi set kembali lengkap.</p>' + fieldErrAttr('deposit') + '</div>' +
        '</div></section>' +

        '<section class="panel form-panel"><h2><span class="step-badge">3</span> Cek kelengkapan set</h2>' +
        '<p class="panel-note" id="claims-note">' + (set.custom ? 'Set di luar katalog demo: isi perkiraan jumlah bagian di langkah 1, lalu turunkan klaim jika ada bagian yang hilang atau rusak.' : 'Bandingkan daftar resmi dengan kondisi setmu. Turunkan angka jika ada bagian yang hilang atau rusak — jujur sekarang mencegah sengketa nanti.') + '</p>' +
        '<div class="comp-editor-head"><span>Total klaim: <strong id="claim-total">0</strong> dari <span id="claim-official">' + U.fmtNum(set.pieces) + '</span> bagian</span><span class="chip" id="claim-chip">—</span></div>' +
        '<div class="meter meter--lg"><span id="claim-meter" style="width:0%"></span></div>' +
        '<div class="field-error" id="claims-error" role="alert" hidden></div>' +
        '<div class="table-wrap"><table class="table data claim-table"><caption class="sr-only">Klaim kelengkapan per kelompok balok</caption><thead><tr><th scope="col">Kelompok balok</th><th scope="col" class="num" id="claim-acuan-label">' + (set.custom ? 'Perkiraan' : 'Resmi') + '</th><th scope="col" class="num">Klaim kamu</th><th scope="col">Status</th></tr></thead><tbody>' +
        (set.parts.length ? set.parts.map(function (p, i) {
          const c = claimOf(p.name);
          const val = c == null ? p.qty : c;
          return '<tr data-row="' + i + '"><td data-label="Kelompok balok">' + esc(p.name) + '</td><td class="num" data-label="' + (set.custom ? 'Perkiraan' : 'Resmi') + '">' + U.fmtNum(p.qty) + '</td>' +
            '<td data-label="Klaim kamu"><input class="input input--num claim-input" type="number" inputmode="numeric" name="claim-' + i + '" data-claim="' + i + '" data-max="' + p.qty + '" min="0" max="' + p.qty + '" step="1" value="' + val + '" aria-label="Klaim ' + esc(p.name) + ' dari ' + p.qty + '"></td>' +
            '<td data-label="Status" class="claim-status">—</td></tr>';
        }).join('') : '<tr><td colspan="4" class="claim-empty">Isi nomor set (dan perkiraan jumlah bagian jika set di luar katalog) di langkah 1 untuk melihat tabel kelengkapan.</td></tr>') + '</tbody></table></div>' +
        '<p class="hint">Tidak yakin jumlah persisnya? Perkirakan yang terbaik; beri catatan di deskripsi jika ada bagian yang diragukan. Untuk kondisi "Baru, masih tersegel", semua klaim harus penuh.</p></section>' +

        '<section class="panel form-panel"><h2><span class="step-badge">4</span> Foto set</h2>' +
        '<p class="panel-note">Unggah 1–3 foto asli setmu (JPG, PNG, atau WebP, maksimal 5 MB per foto). Tanpa foto, BrickLoop memakai foto katalog jika nomor set dikenali, atau ilustrasi vektor jika tidak.</p>' +
        '<div class="upload-zone"><input type="file" id="photo-input" accept="image/jpeg,image/png,image/webp" multiple class="sr-only"><label for="photo-input" class="btn btn-secondary">' + icon('upload', 16) + ' Pilih foto</label><span class="hint" id="photo-count">' + photos.length + ' dari 3 foto dipilih</span></div>' +
        '<p class="field-error" id="photo-error" role="alert" hidden></p>' +
        '<div class="photo-grid" id="photo-grid"></div></section>' +

        '<section class="panel form-panel"><h2><span class="step-badge">5</span> Deskripsi & lokasi</h2>' +
        '<div class="field"><label class="label" for="description">Deskripsi set</label><textarea class="textarea" id="description" name="description" rows="5" maxlength="1200" placeholder="Ceritakan cara perakitan, kelengkapan kotak/instruksi, bagian yang diganti, dan apakah bisa COD.">' + esc(description) + '</textarea><p class="hint"><span id="desc-count">' + description.length + '</span>/1200 karakter · minimal 20 karakter</p>' + fieldErrAttr('description') + '</div>' +
        '<div class="field"><label class="label" for="city">Kota lokasi set</label><input class="input" id="city" name="city" type="text" autocomplete="address-level2" value="' + esc(city) + '" required>' + fieldErrAttr('city') + '</div>' +
        '</section></div>' +

        '<aside class="sell-side"><div class="panel summary-panel sell-summary"><h2>Pratinjau listing</h2><div id="listing-preview">' + listingPreviewHtml({ setId: set.id, type: type, condition: condition, price: Number(price) || 0, rentPerDay: Number(rentPerDay) || 0, deposit: Number(deposit) || 0, photos: photos, claims: null }, set) + '</div>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block" id="listing-submit">' + (editing ? 'Simpan perubahan' : 'Kirim untuk verifikasi') + '</button>' +
        '<a class="btn btn-ghost btn-block" href="#/akun/listing">Batal</a>' +
        '<p class="fine-print">' + icon('shield', 14) + ' Admin memeriksa listing baru sebelum tampil di katalog. Kamu bisa mengeditnya selama menunggu verifikasi.</p></div></aside></form></div>';
      return h;
    },
    mount: function (ctx, root) {
      const u = S.currentUser(); if (!u) return;
      const editId = ctx.query.edit || '';
      const editing = editId ? S.getListing(editId) : null;
      const form = root.querySelector('#listing-form'); if (!form) return;
      const state = {
        photos: editing && editing.photos ? editing.photos.slice() : [],
        autoName: (function () { const s = editing ? S.getSet(editing.setId) : null; return s && !s.custom ? s.name : ''; })(),
        claimKey: (function () { const s = editing ? S.getSet(editing.setId) : null; return s ? (s.custom ? 'c:' + s.pieces : 'k:' + s.id) : 'c:0'; })()
      };
      const $ = function (sel) { return root.querySelector(sel); };

      function findCatalog(number) {
        const num = String(number || '').trim().toLowerCase();
        if (!num) return null;
        return BL.SETS.find(function (s) { return s.number.toLowerCase() === num; }) || null;
      }
      /* Membaca nomor & nama set yang diketik penjual; nomor yang cocok dengan katalog
         memakai data katalog, selain itu membentuk set kustom dari isian penjual. */
      function readFormSet() {
        const numEl = form.querySelector('#setNumber');
        const nameEl = form.querySelector('#setName');
        const num = (numEl.value || '').trim();
        const name = (nameEl.value || '').trim();
        const known = findCatalog(num);
        if (known) return { set: known, known: true };
        const pieces = Math.max(0, Math.min(20000, Math.round(Number(form.querySelector('#setPieces').value) || 0)));
        const theme = form.querySelector('#setTheme').value || 'Lainnya';
        const rrp = Math.max(0, Math.min(50000000, Math.round(Number((form.querySelector('#setRrp').value || '').replace(/[^\d]/g, '')) || 0)));
        return {
          known: false,
          set: {
            id: '__custom__', custom: true, number: num || '—', name: name || 'Set baru', theme: theme,
            pieces: pieces, rrp: rrp, year: null, ageMin: null, traits: [],
            parts: pieces > 0 ? [{ name: 'Seluruh bagian set', qty: pieces }] : []
          }
        };
      }
      function currentSet() { return readFormSet().set; }

      /* Klaim */
      function bindClaimsInputs() {
        form.querySelectorAll('.claim-input').forEach(function (inp) {
          inp.addEventListener('input', updateClaims);
          inp.addEventListener('blur', function () { const max = Number(inp.getAttribute('data-max')); let v = Math.round(Number(inp.value) || 0); if (v < 0) v = 0; if (v > max) v = max; inp.value = v; updateClaims(); });
        });
      }
      function rebuildClaims(set) {
        const tbody = form.querySelector('.claim-table tbody');
        const acuan = set.custom ? 'Perkiraan' : 'Resmi';
        tbody.innerHTML = set.parts.length ? set.parts.map(function (p, i) {
          return '<tr data-row="' + i + '"><td data-label="Kelompok balok">' + U.esc(p.name) + '</td><td class="num" data-label="' + acuan + '">' + U.fmtNum(p.qty) + '</td>' +
            '<td data-label="Klaim kamu"><input class="input input--num claim-input" type="number" inputmode="numeric" name="claim-' + i + '" data-claim="' + i + '" data-max="' + p.qty + '" min="0" max="' + p.qty + '" step="1" value="' + p.qty + '" aria-label="Klaim ' + U.esc(p.name) + ' dari ' + p.qty + '"></td>' +
            '<td data-label="Status" class="claim-status"></td></tr>';
        }).join('') : '<tr><td colspan="4" class="claim-empty">Isi nomor set (dan perkiraan jumlah bagian jika set di luar katalog) di langkah 1 untuk melihat tabel kelengkapan.</td></tr>';
        const lbl = form.querySelector('#claim-acuan-label'); if (lbl) lbl.textContent = acuan;
        const note = form.querySelector('#claims-note');
        if (note) note.textContent = set.custom ? 'Set di luar katalog demo: isi perkiraan jumlah bagian di langkah 1, lalu turunkan klaim jika ada bagian yang hilang atau rusak.' : 'Bandingkan daftar resmi dengan kondisi setmu. Turunkan angka jika ada bagian yang hilang atau rusak — jujur sekarang mencegah sengketa nanti.';
        bindClaimsInputs();
        updateClaims();
      }
      function updateClaims() {
        const set = currentSet();
        const inputs = form.querySelectorAll('.claim-input');
        let claimed = 0, missing = 0;
        inputs.forEach(function (inp) {
          const max = Number(inp.getAttribute('data-max'));
          const v = Math.max(0, Math.min(max, Math.round(Number(inp.value) || 0)));
          if (String(v) !== inp.value && document.activeElement !== inp) inp.value = v;
          claimed += v; missing += max - v;
          const status = inp.closest('tr').querySelector('.claim-status');
          const pill = max - v === 0 ? '<span class="pill pill--tone-success">' + icon('check', 12) + ' Lengkap</span>' : '<span class="pill pill--tone-danger">Kurang ' + (max - v) + '</span>';
          if (status) status.innerHTML = pill;
          if (v < max) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid');
        });
        const total = set.pieces || 0;
        const pct = total ? Math.round((claimed / total) * 1000) / 10 : 0;
        $('#claim-total').textContent = U.fmtNum(claimed);
        $('#claim-official').textContent = U.fmtNum(total);
        $('#claim-meter').style.width = Math.min(100, pct) + '%';
        const chip = $('#claim-chip');
        if (!total || !inputs.length) {
          chip.className = 'chip chip--neutral';
          chip.textContent = 'Isi nomor & jumlah bagian dulu';
        } else {
          chip.className = 'chip chip--' + (missing === 0 ? 'success' : pct >= 97 ? 'info' : pct >= 90 ? 'warning' : 'danger');
          chip.textContent = missing === 0 ? 'Lengkap 100%' : String(pct).replace('.', ',') + '% lengkap · ' + missing + ' bagian hilang';
        }
        updatePreview();
      }
      bindClaimsInputs();

      /* Harga & tipe */
      function syncTypeFields() {
        const type = (form.querySelector('input[name="type"]:checked') || {}).value || 'jual';
        form.querySelectorAll('[data-for]').forEach(function (el) { el.hidden = el.getAttribute('data-for') !== type; });
        updatePreview();
      }
      form.querySelectorAll('input[name="type"]').forEach(function (r) { r.addEventListener('change', syncTypeFields); });
      form.querySelectorAll('#price, #rentPerDay, #deposit, #setRrp').forEach(function (inp) {
        inp.addEventListener('input', function () {
          inp.value = inp.value.replace(/[^\d]/g, '').slice(0, 9);
          if (inp.id === 'setRrp') syncSetFields(false); else updatePreview();
        });
      });

      /* Nomor & nama set diisi sendiri oleh penjual */
      function syncSetFields(allowRebuild) {
        const parsed = readFormSet();
        const set = parsed.set;
        const customWrap = $('#custom-set-fields');
        if (customWrap) customWrap.hidden = parsed.known;
        const facts = $('#set-facts'); if (facts) facts.innerHTML = setFactsHtml(set);
        const key = parsed.known ? 'k:' + set.id : 'c:' + set.pieces;
        if (allowRebuild && key !== state.claimKey) { state.claimKey = key; rebuildClaims(set); }
        updatePreview();
      }
      const numInput = form.querySelector('#setNumber');
      const nameInput = form.querySelector('#setName');
      numInput.addEventListener('input', function () {
        const known = findCatalog(numInput.value);
        if (known && (!nameInput.value.trim() || nameInput.value.trim() === state.autoName)) {
          nameInput.value = known.name; state.autoName = known.name;
        } else if (!known && state.autoName && nameInput.value.trim() === state.autoName) {
          // nomor tidak lagi cocok dengan katalog: kosongkan nama yang tadi terisi otomatis
          nameInput.value = ''; state.autoName = '';
        }
        syncSetFields(true);
      });
      nameInput.addEventListener('input', function () {
        if (nameInput.value.trim() !== state.autoName) state.autoName = '';
        syncSetFields(false);
      });
      const piecesInput = form.querySelector('#setPieces');
      if (piecesInput) piecesInput.addEventListener('input', function () { syncSetFields(true); });
      const themeSel = form.querySelector('#setTheme');
      if (themeSel) themeSel.addEventListener('change', function () { syncSetFields(false); });
      form.querySelector('#condition').addEventListener('change', function (e) {
        if (e.target.value === 'baru_segel') {
          form.querySelectorAll('.claim-input').forEach(function (inp) { inp.value = inp.getAttribute('data-max'); });
          updateClaims();
        }
        updatePreview();
      });

      /* Foto */
      function renderPhotos() {
        const grid = $('#photo-grid');
        grid.innerHTML = state.photos.map(function (p, i) {
          return '<div class="photo-item"><img src="' + U.esc(p) + '" alt="Foto ' + (i + 1) + '"><button type="button" class="photo-remove" data-photo-remove="' + i + '" aria-label="Hapus foto ' + (i + 1) + '">' + U.icon('x', 14) + '</button></div>';
        }).join('');
        grid.querySelectorAll('[data-photo-remove]').forEach(function (b) {
          b.addEventListener('click', function () { state.photos.splice(Number(b.getAttribute('data-photo-remove')), 1); renderPhotos(); updatePreview(); });
        });
        $('#photo-count').textContent = state.photos.length + ' dari 3 foto dipilih';
        updatePreview();
      }
      $('#photo-input').addEventListener('change', function (e) {
        const files = Array.from(e.target.files || []);
        const errEl = $('#photo-error'); errEl.hidden = true;
        if (!files.length) return;
        const remaining = 3 - state.photos.length;
        if (remaining <= 0) { errEl.textContent = 'Maksimal 3 foto. Hapus salah satu sebelum menambah.'; errEl.hidden = false; e.target.value = ''; return; }
        const chosen = files.slice(0, remaining);
        let failed = '';
        Promise.all(chosen.map(function (f) {
          if (['image/jpeg', 'image/png', 'image/webp'].indexOf(f.type) < 0) { failed = failed || ('"' + f.name + '" bukan JPG, PNG, atau WebP.'); return Promise.resolve(null); }
          if (f.size > 5 * 1024 * 1024) { failed = failed || ('"' + f.name + '" lebih dari 5 MB.'); return Promise.resolve(null); }
          return compressImage(f).then(function (dataUrl) { return { name: f.name, dataUrl: dataUrl }; }).catch(function () { failed = failed || ('"' + f.name + '" gagal dibaca sebagai gambar.'); return null; });
        })).then(function (results) {
          results.forEach(function (r) { if (r) state.photos.push(r.dataUrl); });
          state.photos = state.photos.slice(0, 3);
          if (files.length > remaining) failed = failed || ('Hanya ' + remaining + ' foto lagi yang bisa ditambahkan.');
          if (failed) { errEl.textContent = failed; errEl.hidden = false; }
          e.target.value = '';
          renderPhotos();
        });
      });

      /* Deskripsi counter & preview */
      const desc = form.querySelector('#description');
      desc.addEventListener('input', function () { $('#desc-count').textContent = desc.value.length; updatePreview(); });
      function updatePreview() {
        const parsed = readFormSet();
        const set = parsed.set;
        const type = (form.querySelector('input[name="type"]:checked') || {}).value || 'jual';
        const claims = Array.from(form.querySelectorAll('.claim-input')).map(function (inp, i) { return { name: set.parts[i] ? set.parts[i].name : 'Bagian', qty: Number(inp.value) || 0 }; });
        const preview = $('#listing-preview');
        if (preview) preview.innerHTML = listingPreviewHtml({
          setId: set.id, type: type, condition: form.querySelector('#condition').value,
          price: Number(form.querySelector('#price').value) || 0, rentPerDay: Number(form.querySelector('#rentPerDay').value) || 0, deposit: Number(form.querySelector('#deposit').value) || 0,
          photos: state.photos, claims: set.parts.length ? claims : null, description: desc.value, city: form.querySelector('#city').value
        }, set);
      }
      form.querySelector('#city').addEventListener('input', updatePreview);

      /* Submit */
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        form.querySelectorAll('[data-error]').forEach(function (el) { el.innerHTML = ''; el.hidden = true; });
        const ce = $('#claims-error'); ce.hidden = true;
        const type = (form.querySelector('input[name="type"]:checked') || {}).value || 'jual';
        const set = currentSet();
        const claims = {};
        form.querySelectorAll('.claim-input').forEach(function (inp, i) { if (set.parts[i]) claims[set.parts[i].name] = Number(inp.value) || 0; });
        const data = {
          setNumber: (form.querySelector('#setNumber').value || '').trim(),
          setName: (form.querySelector('#setName').value || '').trim(),
          setTheme: form.querySelector('#setTheme') ? form.querySelector('#setTheme').value : 'Lainnya',
          setPieces: (form.querySelector('#setPieces').value || '').replace(/[^\d]/g, ''),
          setRrp: (form.querySelector('#setRrp').value || '').replace(/[^\d]/g, ''),
          type: type, condition: form.querySelector('#condition').value,
          price: (form.querySelector('#price').value || '').replace(/[^\d]/g, ''),
          rentPerDay: (form.querySelector('#rentPerDay').value || '').replace(/[^\d]/g, ''),
          deposit: (form.querySelector('#deposit').value || '').replace(/[^\d]/g, ''),
          claims: claims, description: desc.value, city: form.querySelector('#city').value, photos: state.photos
        };
        const btn = $('#listing-submit'); btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Menyimpan…';
        setTimeout(function () {
          const r = S.saveListing(data, editing ? editing.id : null);
          btn.disabled = false; btn.removeAttribute('aria-busy'); btn.textContent = editing ? 'Simpan perubahan' : 'Kirim untuk verifikasi';
          if (!r.ok) {
            if (r.field === 'claims') { ce.textContent = r.error; ce.hidden = false; ce.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
            if (r.field) {
              setFormError(form, r.field, r.error);
              const f = form.querySelector('[name="' + r.field + '"]'); if (f) { f.focus(); f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
              return;
            }
            U.toast(r.error, { type: 'error' }); return;
          }
          BL.app.refreshShell();
          U.toast(r.status === 'menunggu' ? 'Listing terkirim dan menunggu verifikasi admin.' : (editing ? 'Perubahan listing disimpan.' : 'Listing berhasil dipublikasikan.'));
          U.go('/akun/listing');
        }, 350);
      });

      renderPhotos(); updateClaims(); syncTypeFields();
    }
  };

  function setFactsHtml(set) {
    if (!set) return '';
    const thumb = set.photo ? '<img class="set-facts-thumb" src="' + esc(set.photo) + '" alt="Foto ' + esc(set.name) + '">' : '';
    if (set.custom) {
      return thumb + '<dl class="set-facts-list"><div><dt>Nomor set</dt><dd>' + esc(set.number) + '</dd></div><div><dt>Nama set</dt><dd>' + esc(set.name) + '</dd></div><div><dt>Tema</dt><dd>' + esc(set.theme || 'Lainnya') + '</dd></div><div><dt>Perkiraan bagian</dt><dd>' + (set.pieces ? U.fmtNum(set.pieces) : '—') + '</dd></div>' + (set.rrp ? '<div><dt>Harga baru acuan</dt><dd>' + U.fmtIDR(set.rrp) + '</dd></div>' : '') + '</dl>' +
        '<p class="set-facts-note">' + (set.pieces ? 'Set di luar katalog demo — kelengkapan memakai perkiraan jumlah bagian yang kamu isi.' : 'Isi nomor & nama set. Nomor yang dikenali dari katalog demo akan memakai daftar kelompok balok resmi.') + '</p>';
    }
    return thumb + '<dl class="set-facts-list"><div><dt>Tema</dt><dd>' + esc(set.theme) + '</dd></div><div><dt>Tahun</dt><dd>' + esc(set.year) + '</dd></div><div><dt>Bagian</dt><dd>' + U.fmtNum(set.pieces) + '</dd></div><div><dt>Usia</dt><dd>' + esc(set.ageMin) + '+</dd></div><div><dt>Harga baru acuan</dt><dd>' + U.fmtIDR(set.rrp) + '</dd></div></dl>';
  }
  function listingPreviewHtml(d, set) {
    const cond = BL.CONDITIONS[d.condition] || { short: '-' };
    const comp = d.claims ? (function () {
      const total = set.pieces; const missing = set.parts.reduce(function (a, p, i) { const c = d.claims.find(function (x) { return x.name === p.name; }); return a + Math.max(0, p.qty - (c ? c.qty : 0)); }, 0);
      return { pct: total ? Math.round((total - missing) / total * 1000) / 10 : 0, missing: missing };
    })() : null;
    const price = d.type === 'jual' ? (d.price ? U.fmtIDR(d.price) : 'Harga belum diisi') : d.type === 'sewa' ? (d.rentPerDay ? U.fmtIDR(d.rentPerDay) + '/hari' : 'Tarif belum diisi') : d.type === 'tukar' ? 'Tukar set' : 'Gratis';
    return '<div class="listing-card listing-card--preview"><div class="listing-art">' + U.mediaFor({ photos: d.photos, title: set.name, setId: set.id, theme: set.theme }, set) +
      '<span class="listing-type">' + C.typePill(d.type) + '</span>' + (comp ? '<span class="listing-comp"><span class="chip chip--' + (comp.missing === 0 ? 'success' : 'info') + '">' + (comp.missing === 0 ? 'Lengkap 100%' : String(comp.pct).replace('.', ',') + '% lengkap') + '</span></span>' : '') + '</div>' +
      '<div class="listing-body"><p class="listing-kicker">' + esc(set.number) + ' / ' + esc(set.theme) + '</p><h3 class="listing-title">' + esc(set.name) + '</h3><p class="listing-sub">' + esc(cond.short) + ' · ' + esc((d.city || 'Denpasar')) + '</p><div class="listing-foot"><span class="price">' + esc(price) + '</span></div></div></div>' +
      (d.description && d.description.trim().length >= 20 ? '<p class="preview-desc">' + esc(d.description.trim().slice(0, 140)) + (d.description.trim().length > 140 ? '…' : '') + '</p>' : '');
  }

  /* =========================================================
     KALKULATOR NILAI BEKAS (F12)
     ========================================================= */
  BL.views['/kalkulator'] = {
    render: function (ctx) {
      const setId = ctx.query.set || '75257';
      const set = S.getSet(setId) || BL.SETS[0];
      const cond = BL.CONDITIONS[ctx.query.condition] ? ctx.query.condition : 'bekas_baik';
      const pct = Math.max(0, Math.min(100, Number(ctx.query.pct != null ? ctx.query.pct : 100)));
      return '<div class="wrap page">' + C.pageHead('Kalkulator nilai bekas', 'Perkirakan harga jual wajar dari nomor set, kondisi, dan persentase kelengkapan.') +
        '<div class="calc-layout">' +
        '<section class="panel form-panel"><h2>Data setmu</h2>' +
        '<div class="field"><label class="label" for="calc-set">Nomor set</label><select class="select" id="calc-set">' + BL.SETS.map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === set.id ? ' selected' : '') + '>' + esc(s.number + ' — ' + s.name + ' (' + s.theme + ')') + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label class="label" for="calc-cond">Kondisi</label><select class="select" id="calc-cond">' + Object.keys(BL.CONDITIONS).map(function (k) { return '<option value="' + k + '"' + (k === cond ? ' selected' : '') + '>' + esc(BL.CONDITIONS[k].label) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field" id="calc-pct-field"><label class="label" for="calc-pct">Kelengkapan: <output id="calc-pct-out" for="calc-pct">' + pct + '%</output></label>' +
        '<input type="range" id="calc-pct" min="0" max="100" step="1" value="' + pct + '" class="range"><p class="hint" id="calc-pct-hint"></p></div>' +
        '<div class="calc-set-note" id="calc-set-note"></div></section>' +
        '<section class="panel result-panel" id="calc-result" aria-live="polite"></section></div>' +
        '<div class="notice notice--neutral mt-6">' + icon('info', 18) + '<div><strong>Cara menghitung:</strong> harga baru acuan × faktor kondisi × faktor kelengkapan. Faktor kelengkapan = 55% + 45% × persentase bagian yang ada (set tersegel dianggap 100%). Angka ini panduan awal, bukan harga pasar resmi. Harga barang mewah/langka bisa berbeda jauh.</div></div>' +
        '</div>';
    },
    mount: function (ctx, root) {
      const setSel = root.querySelector('#calc-set'), condSel = root.querySelector('#calc-cond'), pctInput = root.querySelector('#calc-pct');
      const pctOut = root.querySelector('#calc-pct-out'), pctHint = root.querySelector('#calc-pct-hint'), pctField = root.querySelector('#calc-pct-field');
      const result = root.querySelector('#calc-result'), setNote = root.querySelector('#calc-set-note');
      function update() {
        const set = S.getSet(setSel.value); const cond = condSel.value;
        let pct = Number(pctInput.value);
        if (cond === 'baru_segel') { pctField.hidden = true; pct = 100; } else pctField.hidden = false;
        pctInput.disabled = cond === 'baru_segel';
        pctOut.textContent = Math.round(pct) + '%';
        const missing = Math.round(set.pieces * (100 - pct) / 100);
        pctHint.textContent = pct >= 100 ? 'Semua ' + U.fmtNum(set.pieces) + ' bagian diklaim ada.' : 'Setara sekitar ' + U.fmtNum(missing) + ' dari ' + U.fmtNum(set.pieces) + ' bagian hilang.';
        setNote.innerHTML = '<dl class="set-facts-list"><div><dt>Tema</dt><dd>' + U.esc(set.theme) + '</dd></div><div><dt>Bagian</dt><dd>' + U.fmtNum(set.pieces) + '</dd></div><div><dt>Usia</dt><dd>' + U.esc(set.ageMin) + '+</dd></div><div><dt>Harga baru acuan</dt><dd>' + U.fmtIDR(set.rrp) + '</dd></div></dl>';
        const e = S.estimatePrice(setSel.value, cond, pct);
        result.innerHTML = '<p class="result-kicker">Estimasi harga jual</p>' +
          '<p class="result-range">' + U.fmtIDR(e.low) + ' <span>–</span> ' + U.fmtIDR(e.high) + '</p>' +
          '<p class="result-mid">Titik tengah <strong>' + U.fmtIDR(e.mid) + '</strong> · sekitar ' + U.fmtIDR(e.perPiece) + ' per bagian</p>' +
          '<dl class="quote-list result-breakdown">' +
          '<div><dt>Harga baru acuan (' + U.esc(set.name) + ')</dt><dd>' + U.fmtIDR(e.rrp) + '</dd></div>' +
          '<div><dt>Faktor kondisi: ' + U.esc(BL.CONDITIONS[cond].short) + '</dt><dd>× ' + String(BL.CONDITIONS[cond].factor).replace('.', ',') + '</dd></div>' +
          '<div><dt>Faktor kelengkapan (' + Math.round(pct) + '%)</dt><dd>× ' + (cond === 'baru_segel' ? '1,00' : (0.55 + 0.45 * pct / 100).toFixed(2).replace('.', ',')) + '</dd></div>' +
          '<div class="quote-total"><dt>Estimasi titik tengah</dt><dd>' + U.fmtIDR(e.mid) + '</dd></div></dl>' +
          '<div class="row gap-3 flex-wrap"><a class="btn btn-primary" href="' + esc(U.buildHash('/jual', { set: set.id, condition: cond, price: e.mid })) + '">' + icon('box', 17) + ' Jual set ini dengan harga itu</a>' +
          (cond !== 'baru_segel' ? '<button type="button" class="btn btn-secondary" id="calc-edit-claims">Sesuaikan klaim kelengkapan</button>' : '') + '</div>' +
          '<p class="fine-print">Harga jual di listing tetap kamu tentukan sendiri. Pastikan klaim kelengkapan di formulir unggah sesuai dengan kondisi set.</p>';
        const editBtn = result.querySelector('#calc-edit-claims');
        if (editBtn) editBtn.addEventListener('click', function () { U.go('/jual', { set: set.id, condition: cond }); });
      }
      setSel.addEventListener('change', update); condSel.addEventListener('change', update); pctInput.addEventListener('input', update);
      update();
    }
  };

  /* =========================================================
     IDE BANGUN (F13)
     ========================================================= */
  BL.views['/ide-bangun'] = {
    render: function () {
      const u = S.currentUser();
      return '<div class="wrap page">' + C.pageHead('Ide bangun dari balok sisa', 'Pilih set yang sudah kamu miliki. BrickLoop mencocokkan bagian yang tersedia dengan ide model sederhana.') +
        '<div class="ideas-layout">' +
        '<aside class="panel form-panel"><h2>Koleksi saya</h2><p class="panel-note">Centang set yang baloknya bisa kamu pakai. Angka di bawah adalah jumlah bagian menurut daftar resmi.</p>' +
        '<div class="own-list" role="group" aria-label="Pilih set yang dimiliki">' +
        BL.SETS.map(function (s) {
          return '<label class="own-item"><input type="checkbox" name="own" value="' + esc(s.id) + '"' + (u ? '' : '') + '><span class="own-body"><strong>' + esc(s.name) + '</strong><span>' + esc(s.number) + ' · ' + esc(s.theme) + ' · ' + U.fmtNum(s.pieces) + ' bagian</span></span></label>';
        }).join('') + '</div>' +
        '<div class="row gap-2 flex-wrap mt-4"><button type="button" class="btn btn-ghost btn-sm" id="own-all">Pilih semua</button><button type="button" class="btn btn-ghost btn-sm" id="own-none">Kosongkan</button></div>' +
        '</aside>' +
        '<section class="ideas-results" id="ideas-results" aria-live="polite"></section></div></div>';
    },
    mount: function (ctx, root) {
      const results = root.querySelector('#ideas-results');
      const boxes = Array.from(root.querySelectorAll('input[name="own"]'));
      function update() {
        const ids = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
        if (!ids.length) {
          results.innerHTML = C.emptyState('Belum ada set yang dipilih', 'Centang satu atau beberapa set di sebelah kiri. Kami akan menghitung total bagian dan mencocokkan karakter baloknya dengan ide bangun.', '', 'sparkle');
          return;
        }
        const items = S.suggestIdeas(ids);
        const total = items[0].totalPieces;
        const sets = ids.map(S.getSet).filter(Boolean);
        const traits = Array.from(new Set(sets.reduce(function (a, s) { return a.concat(s.traits || []); }, [])));
        let h = '<div class="ideas-summary panel"><div><span class="kpi-label">Total bagian tersedia</span><strong class="kpi-value">' + U.fmtNum(total) + '</strong><span class="kpi-sub">dari ' + ids.length + ' set</span></div>' +
          '<div class="ideas-traits"><span class="kpi-label">Karakter balok yang terdeteksi</span><div class="trait-list">' + traits.map(function (t) { return '<span class="trait-chip">' + esc(t) + '</span>'; }).join('') + '</div></div></div>' +
          '<div class="idea-grid">' + items.map(function (x) {
            const i = x.idea;
            const tone = x.canBuild ? 'success' : x.score >= 65 ? 'info' : x.score >= 40 ? 'warning' : 'neutral';
            const status = x.canBuild ? 'Bisa dibangun sekarang' : 'Belum cukup';
            let miss = '';
            if (!x.canBuild) {
              const parts = [];
              if (x.missingPieces > 0) parts.push('kurang ' + U.fmtNum(x.missingPieces) + ' bagian');
              if (x.missingTraits.length) parts.push('butuh karakter: ' + x.missingTraits.join(', '));
              miss = '<p class="idea-missing">' + icon('info', 14) + ' ' + esc(parts.join(' · ')) + '</p>';
            }
            const needNames = { tanaman: 'tanaman/daun', rumah: 'rumah/atap', kaca: 'kaca jendela', aksesori: 'aksesori', teknis: 'teknis/gear', roda: 'roda', kendaraan: 'kendaraan', kota: 'kota', arsitektur: 'menara/arsitektur', kantor: 'kantor', minifigur: 'minifigur' };
            return '<article class="idea-card panel"><div class="idea-head"><span class="chip chip--' + tone + '">' + x.score + '% cocok</span>' + C.tonePill(status, tone) + '</div>' +
              '<h3>' + esc(i.name) + '</h3><p class="idea-desc">' + esc(i.desc) + '</p>' +
              '<dl class="idea-facts"><div><dt>Perlu</dt><dd>± ' + U.fmtNum(i.pieces) + ' bagian</dd></div><div><dt>Karakter</dt><dd>' + i.traits.map(function (t) { return esc(needNames[t] || t); }).join(', ') + '</dd></div></dl>' + miss + '</article>';
          }).join('') + '</div>';
        results.innerHTML = h;
      }
      boxes.forEach(function (b) { b.addEventListener('change', update); });
      root.querySelector('#own-all').addEventListener('click', function () { boxes.forEach(function (b) { b.checked = true; }); update(); });
      root.querySelector('#own-none').addEventListener('click', function () { boxes.forEach(function (b) { b.checked = false; }); update(); });
      update();
    }
  };

  /* =========================================================
     DASHBOARD DAMPAK (F14)
     ========================================================= */
  BL.views['/dampak'] = {
    render: function () {
      /* Dashboard dampak khusus admin */
      const gate = requireLogin('membuka dashboard dampak'); if (gate) return gate;
      const g = adminGuard(); if (g.html) return g.html;
      const all = S.impact();
      const imp = all;
      const max = Math.max.apply(null, Object.keys(imp.circ).map(function (k) { return imp.circ[k].count; }).concat([1]));
      const progress = Math.min(100, Math.round(imp.sets / imp.target * 1000) / 10);
      const decFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
      const dec1 = function (x) { return decFmt.format(Math.round(x * 10) / 10); };
      let body = adminHead('Dashboard dampak', 'Angka yang menunjukkan seberapa jauh set bekas sudah berputar di komunitas BrickLoop (data demo di peramban ini). Halaman ini khusus admin.') +
        '<div class="kpi-grid kpi-grid--4">' +
        '<div class="kpi panel"><span class="kpi-label">Set tersirkulasi</span><strong class="kpi-value">' + U.fmtNum(imp.sets) + '</strong><span class="kpi-sub">jual, tukar, sewa, donasi selesai/berjalan</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Perkiraan berat</span><strong class="kpi-value">' + dec1(imp.kg) + ' kg</strong><span class="kpi-sub">' + U.fmtNum(imp.pieces) + ' bagian balok</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Estimasi CO₂e dihindari</span><strong class="kpi-value">' + dec1(imp.co2) + ' kg</strong><span class="kpi-sub">3,2 kg CO₂e per kg plastik</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Listing aktif</span><strong class="kpi-value">' + U.fmtNum(all.activeCount) + '</strong><span class="kpi-sub">siap ditransaksikan</span></div>' +
        '</div>' +

        '<div class="impact-grid">' +
        '<section class="panel"><div class="section-row"><div><h2>Target awal</h2><p class="section-note">PRD menetapkan target 100 set tersirkulasi dalam 3 bulan pertama.</p></div><strong class="impact-progress-num">' + imp.sets + ' / ' + imp.target + '</strong></div>' +
        '<div class="meter meter--xl"><span style="width:' + progress + '%"></span></div><p class="hint">' + String(progress).replace('.', ',') + '% target tercapai. Target ini usulan awal PRD yang perlu divalidasi lewat survei.</p></section>' +
        '<section class="panel"><h2>Ringkasan data</h2><dl class="spec-grid spec-grid--compact">' +
        '<div><dt>Listing aktif</dt><dd>' + U.fmtNum(all.activeCount) + '</dd></div>' +
        '<div><dt>Total set tersirkulasi</dt><dd>' + U.fmtNum(all.sets) + ' set</dd></div>' +
        '<div><dt>Total bagian</dt><dd>' + U.fmtNum(all.pieces) + '</dd></div>' +
        '<div><dt>Estimasi CO₂e total</dt><dd>' + dec1(all.co2) + ' kg</dd></div>' +
        '</dl></section>' +
        '</div>' +

        '<section class="panel mt-6"><h2>Rincian per jenis transaksi</h2>' +
        '<div class="table-wrap"><table class="table data"><caption class="sr-only">Rincian dampak per jenis transaksi</caption><thead><tr><th scope="col">Jenis</th><th scope="col" class="num">Set</th><th scope="col" class="num">Bagian</th><th scope="col" class="num">Estimasi berat</th><th scope="col">Proporsi set</th></tr></thead><tbody>' +
        Object.keys(imp.circ).map(function (k) {
          const c = imp.circ[k]; const kg = Math.round(c.pieces * 0.0016 * 10) / 10;
          return '<tr><td data-label="Jenis">' + C.typePill(k === 'jual' ? 'jual' : k === 'tukar' ? 'tukar' : k === 'sewa' ? 'sewa' : 'donasi') + '</td>' +
            '<td data-label="Set" class="num">' + c.count + '</td><td data-label="Bagian" class="num">' + U.fmtNum(c.pieces) + '</td><td data-label="Berat" class="num">' + kg.toFixed(1).replace('.', ',') + ' kg</td>' +
            '<td data-label="Proporsi"><div class="bar-row"><div class="meter meter--bar meter--' + k + '"><span style="width:' + Math.round(c.count / max * 100) + '%"></span></div><span class="bar-num">' + (imp.sets ? Math.round(c.count / imp.sets * 100) : 0) + '%</span></div></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="fine-print">' + icon('info', 14) + ' Metodologi: setiap bagian diperkirakan 1,6 gram dan setiap set menambah 150 gram kemasan; jejak karbon plastik ABS diperkirakan 3,2 kg CO₂e per kg. Sewa dihitung sekali per set selama masa sewa. Angka ini estimasi kasar untuk demo, bukan hasil audit lingkungan.</p></section>';
      return adminShell('dampak', body);
    },
    mount: function () {}
  };

  /* =========================================================
     PANEL ADMIN (F15)
     ========================================================= */
  function adminGuard() {
    const u = S.currentUser();
    if (!u) return { html: '<div class="wrap page">' + C.authGate('membuka panel admin') + '</div>' };
    if (u.role !== 'admin') {
      return { html: '<div class="wrap page">' + C.emptyState('Halaman ini khusus admin', 'Kamu masuk sebagai ' + u.name + ' (anggota biasa). Kalau kamu admin, keluar lalu masuk dengan akun admin@brickloop.id.', '<button type="button" class="btn btn-primary" data-action="logout">Keluar & masuk sebagai admin</button>', 'lock') + '</div>' };
    }
    return { user: u };
  }
  function adminShell(active, body) {
    const pending = S.pendingListings().length, reports = S.openReports().length;
    const nav = [
      ['ringkasan', '#/admin', 'Ringkasan', 'chart', 0],
      ['verifikasi', '#/admin/verifikasi', 'Verifikasi listing', 'shield', pending],
      ['laporan', '#/admin/laporan', 'Laporan', 'flag', reports],
      ['dampak', '#/dampak', 'Dashboard dampak', 'leaf', 0],
      ['pengguna', '#/admin/pengguna', 'Pengguna', 'user', 0]
    ];
    return '<div class="wrap page"><div class="admin-shell">' +
      '<aside class="admin-side panel"><div class="admin-brand"><span class="admin-logo">' + icon('shield', 18) + '</span><div><strong>Panel admin</strong><span>BrickLoop</span></div></div>' +
      '<nav class="admin-nav" aria-label="Navigasi admin">' + nav.map(function (n) {
        return '<a class="admin-link' + (active === n[0] ? ' is-active' : '') + '" href="' + n[1] + '"' + (active === n[0] ? ' aria-current="page"' : '') + '>' + icon(n[3], 18) + '<span>' + n[2] + '</span>' + (n[4] ? '<span class="tab-count">' + n[4] + '</span>' : '') + '</a>';
      }).join('') + '</nav>' +
      '<div class="admin-side-foot"><a href="#/">' + icon('arrowLeft', 15) + ' Kembali ke situs</a></div></aside>' +
      '<div class="admin-main">' + body + '</div></div></div>';
  }

  function adminHead(title, sub) {
    return '<header class="page-head"><div><h1 class="page-title">' + esc(title) + '</h1><p class="page-sub">' + esc(sub) + '</p></div></header>';
  }

  BL.views['/admin'] = {
    render: function () {
      const g = adminGuard(); if (g.html) return g.html;
      const pending = S.pendingListings(), reports = S.openReports();
      const db = S.raw(); const imp = S.impact();
      const users = db.users;
      const totalTrans = db.orders.filter(function (o) { return o.status === 'selesai'; }).length + db.swaps.filter(function (s) { return s.status === 'selesai'; }).length + db.rentals.filter(function (r) { return r.status === 'selesai'; }).length + db.donations.filter(function (d) { return d.status === 'selesai'; }).length;
      let body = adminHead('Ringkasan', 'Kondisi platform saat ini dan hal yang menunggu tindakanmu.') +
        '<div class="kpi-grid kpi-grid--4">' +
        '<div class="kpi panel"><span class="kpi-label">Listing aktif</span><strong class="kpi-value">' + imp.activeCount + '</strong><span class="kpi-sub">tampil di katalog</span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Menunggu verifikasi</span><strong class="kpi-value' + (pending.length ? ' text-warning' : '') + '">' + pending.length + '</strong><span class="kpi-sub"><a href="#/admin/verifikasi">Tinjau listing</a></span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Laporan terbuka</span><strong class="kpi-value' + (reports.length ? ' text-danger' : '') + '">' + reports.length + '</strong><span class="kpi-sub"><a href="#/admin/laporan">Tangani laporan</a></span></div>' +
        '<div class="kpi panel"><span class="kpi-label">Pengguna terdaftar</span><strong class="kpi-value">' + users.length + '</strong><span class="kpi-sub">' + users.filter(function (x) { return x.blocked; }).length + ' diblokir · <a href="#/admin/pengguna">Kelola</a></span></div>' +
        '</div>' +
        '<div class="admin-grid">' +
        '<section class="panel"><div class="section-row"><h2>Perlu tindakan</h2><span class="muted">' + (pending.length + reports.length) + ' item</span></div>' +
        (pending.length || reports.length ? '<ul class="todo-list">' +
          pending.slice(0, 4).map(function (l) { const set = C.setOf(l); return '<li><span class="todo-ico todo-ico--warning">' + icon('shield', 16) + '</span><div><strong>Verifikasi: ' + esc(set.name) + ' (' + esc(set.number) + ')</strong><span>Diunggah ' + esc(S.displayName(l.sellerId)) + ' · ' + esc(U.timeAgo(l.createdAt)) + '</span></div><a class="btn btn-secondary btn-sm" href="#/admin/verifikasi">Tinjau</a></li>'; }).join('') +
          reports.slice(0, 4).map(function (rp) { const l = S.getListing(rp.listingId); return '<li><span class="todo-ico todo-ico--danger">' + icon('flag', 16) + '</span><div><strong>Laporan: ' + esc(l ? l.code : '-') + ' — ' + esc(rp.reason) + '</strong><span>Dilaporkan ' + esc(U.timeAgo(rp.createdAt)) + '</span></div><a class="btn btn-secondary btn-sm" href="#/admin/laporan">Tinjau</a></li>'; }).join('') +
          '</ul>' : '<div class="empty-state empty-state--compact"><div class="empty-icon">' + icon('check', 24) + '</div><h3>Tidak ada yang menunggu</h3><p>Semua listing sudah diverifikasi dan tidak ada laporan terbuka.</p></div>') +
        '</section>' +
        '<section class="panel"><h2>Aktivitas platform</h2><dl class="spec-grid">' +
        '<div><dt>Transaksi selesai</dt><dd>' + totalTrans + '</dd></div><div><dt>Set tersirkulasi</dt><dd>' + imp.sets + '</dd></div>' +
        '<div><dt>Total listing (semua status)</dt><dd>' + db.listings.length + '</dd></div><div><dt>Ulasan tertulis</dt><dd>' + db.reviews.length + '</dd></div>' +
        '<div><dt>Tawaran tukar</dt><dd>' + db.swaps.length + '</dd></div><div><dt>Sewa tercatat</dt><dd>' + db.rentals.length + '</dd></div>' +
        '<div><dt>Donasi tercatat</dt><dd>' + db.donations.length + '</dd></div><div><dt>Pesan notifikasi</dt><dd>' + db.notifications.length + '</dd></div>' +
        '</dl></section></div>';
      return adminShell('ringkasan', body);
    },
    mount: function () {}
  };

  BL.views['/admin/verifikasi'] = {
    render: function () {
      const g = adminGuard(); if (g.html) return g.html;
      const pending = S.pendingListings();
      let body = adminHead('Verifikasi listing', 'Periksa kesesuaian deskripsi, foto, harga, dan klaim kelengkapan sebelum listing tampil di katalog.');
      if (!pending.length) {
        body += C.emptyState('Semua listing sudah ditinjau', 'Tidak ada listing yang menunggu verifikasi. Listing baru dari pengguna akan muncul di sini.', '', 'check');
      } else {
        body += '<div class="verify-list">' + pending.map(function (l) {
          const set = C.setOf(l); const seller = S.getUser(l.sellerId) || { name: 'Pengguna' }; const comp = S.completeness(l);
          const missingRows = comp.rows.filter(function (r) { return r.missing > 0; });
          const price = l.type === 'jual' ? U.fmtIDR(l.price) : l.type === 'sewa' ? U.fmtIDR(l.rentPerDay) + '/hari · deposit ' + U.fmtIDR(l.deposit) : l.type === 'tukar' ? 'Tukar set' : 'Gratis';
          return '<article class="panel verify-card"><div class="verify-grid">' +
            '<a class="verify-art" href="#/listing/' + esc(l.id) + '">' + U.mediaFor(l, set) + '</a>' +
            '<div class="verify-info"><div class="verify-top">' + C.typePill(l.type) + C.tonePill('Menunggu verifikasi', 'warning') + '<span class="muted">' + esc(l.code) + '</span></div>' +
            '<h2><a href="#/listing/' + esc(l.id) + '">' + esc(set.name) + '</a> <span class="muted">(' + esc(set.number) + ')</span></h2>' +
            '<dl class="spec-grid spec-grid--compact"><div><dt>Penjual</dt><dd>' + esc(seller.name) + ' · ' + esc(l.city) + '</dd></div><div><dt>Harga</dt><dd>' + esc(price) + '</dd></div>' +
            '<div><dt>Kondisi</dt><dd>' + esc((BL.CONDITIONS[l.condition] || {}).label || l.condition) + '</dd></div><div><dt>Kelengkapan</dt><dd>' + esc(String(comp.pct).replace('.', ',')) + '%' + (comp.missing ? ' (' + comp.missing + ' bagian hilang)' : '') + '</dd></div></dl>' +
            '<p class="verify-desc">' + esc(l.description) + '</p>' +
            (missingRows.length ? '<div class="verify-missing"><strong>Klaim bagian hilang:</strong> ' + missingRows.map(function (r) { return esc(r.name) + ' kurang ' + r.missing; }).join(' · ') + '</div>' : '<div class="verify-missing verify-missing--ok">' + icon('check', 14) + ' Penjual mengklaim semua bagian lengkap.</div>') +
            '<div class="verify-actions"><button type="button" class="btn btn-primary" data-approve="' + esc(l.id) + '">' + icon('check', 17) + ' Setujui & tampilkan</button>' +
            '<button type="button" class="btn btn-secondary" data-reject="' + esc(l.id) + '">Tolak dengan alasan</button>' +
            '<a class="btn btn-ghost" href="#/listing/' + esc(l.id) + '">Lihat halaman listing</a></div>' +
            '</div></div></article>';
        }).join('') + '</div>';
      }
      return adminShell('verifikasi', body);
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-approve]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-approve'); const l = S.getListing(id); const set = l ? C.setOf(l) : {};
          U.confirmDialog({ title: 'Setujui listing ' + set.name + '?', message: 'Listing akan langsung tampil di katalog dan bisa dibeli, ditukar, disewa, atau diminta donasinya. Penjual menerima notifikasi persetujuan.', confirmLabel: 'Setujui & tampilkan', cancelLabel: 'Batal' })
            .then(function (ok) { if (!ok) return; const r = S.reviewListing(id, true); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Listing disetujui dan tampil di katalog.'); rerender(); });
        });
      });
      root.querySelectorAll('[data-reject]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-reject'); const l = S.getListing(id); const set = l ? C.setOf(l) : {};
          U.openModal({
            title: 'Tolak listing ' + set.name + '?',
            body: '<form id="reject-form" class="form-stack" novalidate><div class="field"><label class="label" for="reject-reason">Alasan penolakan <span class="req">wajib</span></label><textarea class="textarea" id="reject-reason" name="reason" rows="3" maxlength="300" placeholder="Contoh: Klaim kelengkapan tidak sesuai foto. Lengkapi foto bagian dalam kotak." autofocus></textarea><p class="hint">Alasan dikirim ke penjual agar bisa diperbaiki. Minimal 8 karakter.</p><p class="field-error" id="reject-error" role="alert" hidden></p></div></form>',
            footer: '<button type="button" class="btn btn-secondary" data-act="cancel">Batal</button><button type="submit" form="reject-form" class="btn btn-danger">Tolak listing</button>',
            onMount: function (wrap) {
              wrap.querySelector('[data-act="cancel"]').addEventListener('click', function () { U.closeModal(); });
              wrap.querySelector('#reject-form').addEventListener('submit', function (e) {
                e.preventDefault(); const reason = new FormData(e.target).get('reason');
                const r = S.reviewListing(id, false, reason); const err = wrap.querySelector('#reject-error');
                if (!r.ok) { err.textContent = r.error; err.hidden = false; const t = wrap.querySelector('#reject-reason'); if (t) t.focus(); return; }
                U.closeModal(); U.toast('Listing ditolak dan penjual diberi tahu alasannya.'); rerender();
              });
            }
          });
        });
      });
    }
  };

  BL.views['/admin/laporan'] = {
    render: function () {
      const g = adminGuard(); if (g.html) return g.html;
      const open = S.openReports();
      const done = S.raw().reports.filter(function (r) { return r.status !== 'terbuka'; }).sort(function (a, b) { return new Date(b.handledAt || b.createdAt) - new Date(a.handledAt || a.createdAt); });
      let body = adminHead('Laporan listing', 'Tinjau laporan pengguna. Listing yang terbukti bermasalah bisa disembunyikan dan penjual menerima notifikasi.');
      if (!open.length) {
        body += C.emptyState('Tidak ada laporan terbuka', 'Semua laporan sudah ditangani. Laporan baru dari pengguna akan muncul di sini.', '', 'check');
      } else {
        body += '<div class="verify-list">' + open.map(function (rp) {
          const l = S.getListing(rp.listingId); const set = l ? C.setOf(l) : null; const reporter = S.getUser(rp.reporterId) || { name: 'Pengguna' };
          return '<article class="panel verify-card"><div class="verify-grid">' +
            (l ? '<a class="verify-art" href="#/listing/' + esc(l.id) + '">' + U.mediaFor(l, set) + '</a>' : '') +
            '<div class="verify-info"><div class="verify-top">' + C.tonePill('Laporan terbuka', 'danger') + '<span class="muted">' + esc(l ? l.code + ' · ' + set.name : '') + '</span></div>' +
            '<h2>' + esc(rp.reason) + '</h2>' +
            '<p class="verify-desc">' + (rp.note ? '"' + esc(rp.note) + '"' : '<span class="muted">Pelapor tidak menulis catatan tambahan.</span>') + '</p>' +
            '<dl class="spec-grid spec-grid--compact"><div><dt>Pelapor</dt><dd>' + esc(reporter.name) + '</dd></div><div><dt>Dilaporkan</dt><dd>' + esc(U.fmtDateTime(rp.createdAt)) + '</dd></div>' +
            (l ? '<div><dt>Penjual</dt><dd>' + esc(S.displayName(l.sellerId)) + '</dd></div><div><dt>Status listing</dt><dd>' + esc((LSTATUS[l.status] || {}).label || l.status) + '</dd></div>' : '') + '</dl>' +
            '<div class="verify-actions">' +
            (l && ['active', 'menunggu'].indexOf(l.status) >= 0 ? '<button type="button" class="btn btn-danger" data-report-act="hide" data-id="' + esc(rp.id) + '">' + icon('eye', 17) + ' Sembunyikan listing & beri tahu penjual</button>' : '<span class="muted">Listing sudah tidak aktif.</span>') +
            '<button type="button" class="btn btn-secondary" data-report-act="dismiss" data-id="' + esc(rp.id) + '">Abaikan laporan</button>' +
            (l ? '<a class="btn btn-ghost" href="#/listing/' + esc(l.id) + '">Lihat listing</a>' : '') + '</div></div></div></article>';
        }).join('') + '</div>';
      }
      if (done.length) {
        body += '<section class="panel mt-6"><h2>Riwayat laporan ditangani</h2><div class="table-wrap"><table class="table data"><thead><tr><th>Listing</th><th>Alasan</th><th>Tindakan</th><th>Ditangani</th></tr></thead><tbody>' +
          done.map(function (rp) { const l = S.getListing(rp.listingId); return '<tr><td data-label="Listing">' + esc(l ? l.code + ' · ' + C.setOf(l).name : '-') + '</td><td data-label="Alasan">' + esc(rp.reason) + '</td><td data-label="Tindakan">' + esc(rp.action || '-') + '</td><td data-label="Ditangani">' + esc(U.fmtDate(rp.handledAt || rp.createdAt)) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
      }
      return adminShell('laporan', body);
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-report-act]').forEach(function (b) {
        b.addEventListener('click', function () {
          const act = b.getAttribute('data-report-act'), id = b.getAttribute('data-id');
          const rp = S.raw().reports.find(function (x) { return x.id === id; }); const l = rp ? S.getListing(rp.listingId) : null;
          if (act === 'hide') {
            U.confirmDialog({ title: 'Sembunyikan listing ' + (l ? l.code : '') + '?', message: 'Listing ' + (l ? C.setOf(l).name + ' (' + l.code + ')' : '') + ' langsung turun dari katalog dan tidak bisa ditransaksikan. Penjual menerima notifikasi berisi alasan pelaporan tanpa identitas pelapor. Laporan ditandai selesai.', confirmLabel: 'Sembunyikan listing', cancelLabel: 'Batal', danger: true })
              .then(function (ok) { if (!ok) return; const r = S.resolveReport(id, 'hide'); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Listing disembunyikan dan penjual diberi tahu.'); rerender(); });
          } else {
            U.confirmDialog({ title: 'Abaikan laporan ini?', message: 'Listing tetap tampil di katalog. Pelapor akan menerima pemberitahuan bahwa laporan sudah ditinjau.', confirmLabel: 'Abaikan laporan', cancelLabel: 'Batal' })
              .then(function (ok) { if (!ok) return; const r = S.resolveReport(id, 'dismiss'); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Laporan ditutup.'); rerender(); });
          }
        });
      });
    }
  };

  BL.views['/admin/pengguna'] = {
    render: function () {
      const g = adminGuard(); if (g.html) return g.html;
      const me = g.user; const db = S.raw();
      let body = adminHead('Pengguna', 'Blokir akun yang melanggar aturan. Saat diblokir, listing aktif pengguna disembunyikan dan ia tidak bisa masuk.');
      body += '<div class="table-wrap panel"><table class="table data"><caption class="sr-only">Daftar pengguna terdaftar</caption><thead><tr><th scope="col">Nama</th><th scope="col">Email</th><th scope="col">Peran</th><th scope="col" class="num">Listing</th><th scope="col">Bergabung</th><th scope="col">Status</th><th scope="col" class="th-actions">Aksi</th></tr></thead><tbody>' +
        db.users.map(function (u) {
          const n = db.listings.filter(function (l) { return l.sellerId === u.id; }).length;
          const isMe = u.id === me.id;
          return '<tr><td data-label="Nama"><span class="table-title">' + esc(u.name) + '</span>' + (u.org ? '<span class="table-sub">' + esc(u.org) + '</span>' : '') + '</td>' +
            '<td data-label="Email">' + esc(u.email) + '</td><td data-label="Peran">' + (u.role === 'admin' ? C.tonePill('Admin', 'info') : 'Anggota') + '</td>' +
            '<td data-label="Listing" class="num">' + n + '</td><td data-label="Bergabung">' + esc(U.fmtDate(u.createdAt)) + '</td>' +
            '<td data-label="Status">' + (u.blocked ? C.tonePill('Diblokir', 'danger') : C.tonePill('Aktif', 'success')) + '</td>' +
            '<td data-label="Aksi" class="td-actions">' + (u.role === 'admin' ? '<span class="muted">' + (isMe ? 'Akun kamu' : 'Admin') + '</span>' :
              '<button type="button" class="btn btn-sm ' + (u.blocked ? 'btn-secondary' : 'btn-ghost link-btn--danger') + '" data-block="' + esc(u.id) + '">' + icon(u.blocked ? 'check' : 'ban', 14) + (u.blocked ? ' Buka blokir' : ' Blokir akun') + '</button>') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="fine-print">' + icon('info', 14) + ' Data kontak pengguna hanya terlihat oleh admin untuk keperluan penanganan sengketa dan tidak ditampilkan di katalog publik.</p>';
      return adminShell('pengguna', body);
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-block]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-block'); const t = S.getUser(id);
          const willBlock = t && !t.blocked;
          U.confirmDialog({
            title: willBlock ? 'Blokir akun ' + t.name + '?' : 'Buka blokir akun ' + t.name + '?',
            message: willBlock ? 'Pengguna tidak bisa masuk dan semua listing aktif atau menunggu verifikasinya disembunyikan. Ia bisa membuka blokir dengan menghubungi admin. Bisa dibuka kembali kapan saja.' : 'Pengguna bisa masuk lagi. Listing yang disembunyikan karena blokir akan masuk antrean verifikasi ulang.',
            confirmLabel: willBlock ? 'Blokir akun' : 'Buka blokir', cancelLabel: 'Batal', danger: willBlock
          }).then(function (ok) { if (!ok) return; const r = S.toggleBlock(id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast(r.blocked ? 'Akun diblokir dan listingnya disembunyikan.' : 'Blokir dicabut. Listing masuk antrean verifikasi ulang.'); rerender(); });
        });
      });
    }
  };
})();
