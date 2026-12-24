/* BrickLoop — tampilan transaksi: keranjang, checkout, pesanan, tukar, sewa, donasi, notifikasi, ulasan */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});
  BL.views = BL.views || {};
  const U = BL.util, S = BL.store, C = BL.components;
  const esc = U.esc, icon = U.icon;

  function rerender() { BL.app.rerender(); }
  function requireLogin(what) { return S.currentUser() ? null : '<div class="wrap page">' + C.authGate(what) + '</div>'; }
  function notFound(title, text, href, label) {
    return '<div class="wrap page">' + C.emptyState(title, text, '<a class="btn btn-primary" href="' + href + '">' + label + '</a>', 'alert') + '</div>';
  }
  function miniListing(l, extra) {
    if (!l) return '';
    const set = C.setOf(l);
    return '<a class="mini-listing" href="#/listing/' + esc(l.id) + '"><span class="mini-listing-art">' + U.mediaFor(l, set) + '</span><span class="mini-listing-body"><span class="mini-listing-kicker">' + esc(set.number) + '</span><strong>' + esc(set.name) + '</strong>' + (extra ? '<span class="mini-listing-sub">' + esc(extra) + '</span>' : '') + '</span></a>';
  }
  function orderItems(o) {
    return o.items.map(function (it) {
      const l = S.getListing(it.listingId); const set = l ? C.setOf(l) : null;
      if (!l || !set) return '';
      return '<div class="order-item">' + miniListing(l, (BL.CONDITIONS[l.condition] || {}).label || '') + '<span class="price">' + esc(U.fmtIDR(it.price)) + '</span></div>';
    }).join('');
  }
  function orderParty(o) {
    const u = S.currentUser();
    return u && o.buyerId === u.id
      ? { role: 'Pembeli', me: 'Pembeli', other: S.getUser(o.sellerId), otherLabel: 'Penjual' }
      : { role: 'Penjual', me: 'Penjual', other: S.getUser(o.buyerId), otherLabel: 'Pembeli' };
  }

  /* =========================================================
     KERANJANG
     ========================================================= */
  BL.views['/keranjang'] = {
    render: function () {
      const items = S.cartItems();
      if (!items.length) {
        return '<div class="wrap page">' + C.pageHead('Keranjang', 'Set yang kamu incar sebelum checkout.') +
          C.emptyState('Keranjangmu masih kosong', 'Belum ada set yang ditambahkan. Lihat katalog dan temukan set yang kelengkapannya sudah dicek.', '<a class="btn btn-primary" href="#/katalog?type=jual">Lihat listing dijual</a>', 'cart') + '</div>';
      }
      const seller = S.getUser(items[0].sellerId);
      const subtotal = items.reduce(function (a, l) { return a + S.listingPrice(l); }, 0);
      const fee = Math.round(subtotal * BL.FEE_RATE);
      const u = S.currentUser();
      let h = '<div class="wrap page">' + C.pageHead('Keranjang', items.length + ' set dari ' + (seller ? seller.name : 'penjual') + '. Satu checkout untuk satu penjual.') +
        '<div class="cart-layout">' +
        '<section class="panel cart-panel" aria-label="Isi keranjang">' +
        items.map(function (l) {
          const set = C.setOf(l); const comp = S.completeness(l);
          return '<div class="cart-row">' +
            '<a class="cart-art" href="#/listing/' + esc(l.id) + '" aria-label="Lihat ' + esc(set.name) + '">' + U.mediaFor(l, set) + '</a>' +
            '<div class="cart-info"><p class="listing-kicker">' + esc(set.number) + ' / ' + esc(set.theme) + '</p>' +
            '<h2><a href="#/listing/' + esc(l.id) + '">' + esc(set.name) + '</a></h2>' +
            '<p class="cart-sub">' + esc((BL.CONDITIONS[l.condition] || {}).label || '') + ' · ' + esc(String(comp.pct).replace('.', ',')) + '% lengkap' + (comp.missing ? ' (' + comp.missing + ' bagian hilang)' : '') + '</p>' +
            '<button type="button" class="link-btn link-btn--danger" data-remove="' + esc(l.id) + '">' + icon('trash', 14) + ' Hapus dari keranjang</button></div>' +
            '<div class="cart-price"><span class="price">' + esc(U.fmtIDR(S.listingPrice(l))) + '</span></div></div>';
        }).join('') +
        '</section>' +
        '<aside class="panel summary-panel"><h2>Ringkasan</h2>' +
        '<dl class="quote-list"><div><dt>Subtotal (' + items.length + ' set)</dt><dd>' + esc(U.fmtIDR(subtotal)) + '</dd></div>' +
        '<div><dt>Komisi layanan (5%)</dt><dd>' + esc(U.fmtIDR(fee)) + '</dd></div>' +
        '<div><dt>Ongkos kirim</dt><dd>Dipilih saat checkout</dd></div>' +
        '<div class="quote-total"><dt>Perkiraan total</dt><dd>' + esc(U.fmtIDR(subtotal + fee)) + '</dd></div></dl>' +
        '<a class="btn btn-primary btn-lg btn-block" href="' + (u ? '#/checkout' : '#/masuk?next=' + encodeURIComponent('#/checkout')) + '">' + (u ? 'Lanjut ke checkout' : 'Masuk untuk checkout') + '</a>' +
        '<a class="btn btn-ghost btn-block" href="#/katalog">Tambah set lain</a>' +
        '<p class="fine-print">' + icon('shield', 14) + ' Pembayaran dan pengiriman diproses di dalam platform agar status pesanan tercatat.</p>' +
        '</aside></div></div>';
      return h;
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-remove]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-remove');
          const l = S.getListing(id);
          S.removeFromCart(id);
          U.toast('Dihapus dari keranjang.', { actionLabel: 'Urungkan', onAction: function () { S.addToCart(id); rerender(); }, duration: 7000 });
          BL.app.refreshShell(); rerender();
        });
      });
    }
  };

  /* =========================================================
     CHECKOUT
     ========================================================= */
  BL.views['/checkout'] = {
    render: function () {
      const gate = requireLogin('melanjutkan checkout'); if (gate) return gate;
      const u = S.currentUser();
      const items = S.cartItems();
      if (!items.length) {
        return '<div class="wrap page">' + C.pageHead('Checkout', '') + C.emptyState('Tidak ada yang bisa di-checkout', 'Keranjangmu kosong atau set sudah terjual lebih dulu. Pilih set lain di katalog.', '<a class="btn btn-primary" href="#/katalog?type=jual">Kembali ke katalog</a>', 'cart') + '</div>';
      }
      const seller = S.getUser(items[0].sellerId);
      let h = '<div class="wrap page">' + C.pageHead('Checkout', 'Lengkapi alamat dan pilih pengiriman. Pembayaran dilakukan di halaman pesanan setelah ini.') +
        '<form id="checkout-form" class="checkout-layout" novalidate>' +
        '<div class="checkout-main">' +
        '<section class="panel form-panel"><h2>1. Alamat penerima</h2>' +
        '<p class="panel-note">Alamat dan nomor telepon hanya dibagikan kepada penjual setelah kamu membayar.</p>' +
        '<div class="form-grid">' +
        field('ck-name', 'Nama penerima', '<input class="input" id="ck-name" name="name" type="text" autocomplete="name" value="' + esc(u.name) + '" required>') +
        field('ck-phone', 'Nomor telepon / WhatsApp', '<input class="input" id="ck-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" value="' + esc(u.phone || '') + '" placeholder="081234567890" required>') +
        '</div>' +
        field('ck-address', 'Alamat lengkap', '<textarea class="textarea" id="ck-address" name="address" rows="3" autocomplete="street-address" placeholder="Jalan, nomor rumah, banjar/RT, patokan" required></textarea>') +
        field('ck-city', 'Kota / kabupaten', '<input class="input" id="ck-city" name="city" type="text" autocomplete="address-level2" value="' + esc(u.city || 'Denpasar') + '" required>') +
        '</section>' +

        '<section class="panel form-panel"><h2>2. Metode pengiriman</h2>' +
        '<fieldset class="choice-list" id="ck-couriers"><legend class="sr-only">Pilih kurir</legend>' +
        BL.COURIERS.map(function (c, i) {
          return '<label class="choice"><input type="radio" name="courierId" value="' + c.id + '"' + (i === 1 ? ' checked' : '') + '>' +
            '<span class="choice-body"><span class="choice-title">' + esc(c.name) + '</span><span class="choice-sub">Estimasi ' + esc(c.eta) + '</span></span>' +
            '<span class="choice-cost">' + (c.cost ? esc(U.fmtIDR(c.cost)) : 'Gratis') + '</span></label>';
        }).join('') + '</fieldset>' +
        '<div class="field" id="pickup-note-wrap" hidden><label class="label" for="ck-pickup">Catatan janji temu ambil sendiri</label><input class="input" id="ck-pickup" name="pickupNote" type="text" placeholder="Contoh: Sabtu pagi di Renon, depan minimarket" maxlength="120"></div>' +
        '</section>' +

        '<section class="panel form-panel"><h2>3. Metode pembayaran</h2>' +
        '<fieldset class="choice-list" id="ck-payments"><legend class="sr-only">Pilih pembayaran</legend>' +
        BL.PAYMENTS.map(function (p, i) {
          return '<label class="choice"><input type="radio" name="paymentMethod" value="' + p.id + '"' + (i === 0 ? ' checked' : '') + '>' +
            '<span class="choice-body"><span class="choice-title">' + esc(p.name) + '</span><span class="choice-sub">' + esc(p.note) + '</span></span></label>';
        }).join('') + '</fieldset>' +
        '<p class="fine-print">' + icon('lock', 14) + ' Ini aplikasi demo: tidak ada uang sungguhan yang ditagih. Status pembayaran disimulasikan agar alur pesanan bisa dicoba.</p>' +
        '</section>' +
        '</div>' +

        '<aside class="panel summary-panel checkout-summary"><h2>Ringkasan pesanan</h2>' +
        '<p class="summary-seller">Penjual: <strong>' + esc(seller ? seller.name : '-') + '</strong></p>' +
        '<div class="summary-items">' + items.map(function (l) { const set = C.setOf(l); return '<div class="summary-item"><span>' + esc(set.name) + ' <small>(' + esc(set.number) + ')</small></span><span class="num">' + esc(U.fmtIDR(l.price)) + '</span></div>'; }).join('') + '</div>' +
        '<dl class="quote-list" id="ck-summary"></dl>' +
        '<button type="submit" class="btn btn-primary btn-lg btn-block" id="ck-submit">Buat pesanan</button>' +
        '<a class="btn btn-ghost btn-block" href="#/keranjang">Kembali ke keranjang</a>' +
        '<p class="fine-print">Komisi layanan contoh 5% dipakai untuk simulasi model bisnis (belum final di PRD).</p>' +
        '</aside></form></div>';
      return h;
    },
    mount: function (ctx, root) {
      const form = root.querySelector('#checkout-form'); if (!form) return;
      const items = S.cartItems();
      const subtotal = items.reduce(function (a, l) { return a + S.listingPrice(l); }, 0);
      const fee = Math.round(subtotal * BL.FEE_RATE);
      const summary = root.querySelector('#ck-summary');
      const pickupWrap = root.querySelector('#pickup-note-wrap');
      function currentCourier() {
        const checked = form.querySelector('input[name="courierId"]:checked');
        return BL.COURIERS.find(function (c) { return c.id === (checked ? checked.value : ''); }) || BL.COURIERS[0];
      }
      function updateSummary() {
        const c = currentCourier();
        summary.innerHTML = '<div><dt>Subtotal</dt><dd>' + U.fmtIDR(subtotal) + '</dd></div>' +
          '<div><dt>Ongkos kirim (' + U.esc(c.name) + ')</dt><dd>' + (c.cost ? U.fmtIDR(c.cost) : 'Gratis') + '</dd></div>' +
          '<div><dt>Komisi layanan (5%)</dt><dd>' + U.fmtIDR(fee) + '</dd></div>' +
          '<div class="quote-total"><dt>Total bayar</dt><dd>' + U.fmtIDR(subtotal + c.cost + fee) + '</dd></div>';
        pickupWrap.hidden = c.id !== 'pickup';
      }
      form.querySelectorAll('input[name="courierId"]').forEach(function (r) { r.addEventListener('change', updateSummary); });
      updateSummary();

      function setError(name, msg) {
        const el = form.querySelector('[data-error="' + name + '"]');
        const input = form.querySelector('[name="' + name + '"]');
        if (el) { el.innerHTML = msg ? icon('alert', 14) + '<span>' + U.esc(msg) + '</span>' : ''; el.hidden = !msg; }
        if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
      }
      function clearErrors() { form.querySelectorAll('[data-error]').forEach(function (e) { e.innerHTML = ''; e.hidden = true; }); form.querySelectorAll('[aria-invalid]').forEach(function (e) { e.removeAttribute('aria-invalid'); }); }
      form.addEventListener('submit', function (e) {
        e.preventDefault(); clearErrors();
        const fd = new FormData(form);
        const data = { name: fd.get('name'), phone: fd.get('phone'), address: fd.get('address'), city: fd.get('city'), courierId: fd.get('courierId'), pickupNote: fd.get('pickupNote'), paymentMethod: fd.get('paymentMethod') };
        const r = S.createOrder(data);
        if (!r.ok) {
          if (r.field) {
            setError(r.field, r.error);
            const map = { name: 'ck-name', phone: 'ck-phone', address: 'ck-address', city: 'ck-city', pickupNote: 'ck-pickup', courierId: 'ck-couriers', paymentMethod: 'ck-payments' };
            const f = form.querySelector('#' + (map[r.field] || r.field)) || form.querySelector('[name="' + r.field + '"]');
            if (f && f.focus) f.focus();
          } else U.toast(r.error, { type: 'error' });
          return;
        }
        BL.app.refreshShell();
        U.toast('Pesanan dibuat. Selesaikan pembayaran untuk meneruskan ke penjual.');
        U.go('/pesanan/' + r.id);
      });
      // validasi saat blur
      ['name', 'phone', 'address', 'city'].forEach(function (n) {
        const el = form.querySelector('[name="' + n + '"]'); if (!el) return;
        el.addEventListener('blur', function () {
          if (!el.value.trim()) { setError(n, 'Bagian ini wajib diisi.'); return; }
          if (n === 'phone' && !/^[0-9+\-\s]{8,18}$/.test(el.value.trim())) { setError(n, 'Nomor telepon tidak valid. Contoh: 081234567890.'); return; }
          if (n === 'address' && el.value.trim().length < 10) { setError(n, 'Tulis alamat lebih lengkap (minimal 10 karakter).'); return; }
          setError(n, '');
        });
      });
    }
  };

  function field(id, label, control, opts) {
    opts = opts || {};
    return '<div class="field' + (opts.cls || '') + '"><label class="label" for="' + id + '">' + label + (opts.optional ? ' <span class="opt">opsional</span>' : '') + '</label>' + control +
      (opts.hint ? '<p class="hint">' + opts.hint + '</p>' : '') + '<p class="field-error" data-error="' + (opts.errKey || id.replace(/^ck-|^f-|^l-|^sw-|^rn-/, '')) + '" role="alert" hidden></p></div>';
  }

  /* =========================================================
     DAFTAR PESANAN
     ========================================================= */
  BL.views['/pesanan'] = {
    render: function (ctx) {
      const gate = requireLogin('melihat pesanan'); if (gate) return gate;
      const u = S.currentUser();
      const peran = ctx.query.peran || '';
      let list = S.ordersFor(u.id);
      const allCount = list.length;
      if (peran === 'pembeli') list = list.filter(function (o) { return o.buyerId === u.id; });
      if (peran === 'penjual') list = list.filter(function (o) { return o.sellerId === u.id; });
      const tabs = [['', 'Semua', allCount], ['pembeli', 'Saya pembeli', S.ordersFor(u.id).filter(function (o) { return o.buyerId === u.id; }).length], ['penjual', 'Saya penjual', S.ordersFor(u.id).filter(function (o) { return o.sellerId === u.id; }).length]];
      let h = '<div class="wrap page">' + C.pageHead('Pesanan', 'Semua pembelian dan penjualanmu, lengkap dengan status bayar dan resi.', '<a class="btn btn-secondary" href="#/katalog?type=jual">Cari set lain</a>') +
        '<div class="tabs" role="tablist" aria-label="Filter pesanan">' + tabs.map(function (t) {
          return '<a class="tab' + (peran === t[0] ? ' is-active' : '') + '" role="tab" aria-selected="' + (peran === t[0]) + '" href="' + esc(U.buildHash('/pesanan', t[0] ? { peran: t[0] } : {})) + '">' + t[1] + ' <span class="tab-count">' + t[2] + '</span></a>';
        }).join('') + '</div>';
      if (!list.length) {
        h += peran ? C.emptyState('Tidak ada pesanan di filter ini', 'Coba lihat tab lain atau kembali ke semua pesanan.', '<a class="btn btn-primary" href="#/pesanan">Lihat semua pesanan</a>', 'truck')
          : C.emptyState('Belum ada pesanan', 'Kalau kamu membeli set dari katalog, pesanan akan muncul di sini dengan status pembayaran dan resi. Kamu juga bisa menjual set pertamamu.', '<a class="btn btn-primary" href="#/katalog?type=jual">Mulai belanja</a><a class="btn btn-secondary" href="#/jual">Jual set</a>', 'truck');
      } else {
        h += '<div class="order-list">' + list.map(function (o) {
          const p = orderParty(o); const status = S.ORDER_STATUS[o.status];
          const names = o.items.map(function (it) { const l = S.getListing(it.listingId); return l ? C.setOf(l).name : 'Set'; }).join(', ');
          return '<a class="order-card panel" href="#/pesanan/' + esc(o.id) + '">' +
            '<div class="order-card-main"><div class="order-card-top"><span class="order-code">' + esc(o.code) + '</span>' + C.tonePill(status.label, status.tone) + '</div>' +
            '<h2>' + esc(names) + '</h2>' +
            '<p class="order-card-meta">' + esc(p.me) + ' · ' + esc(p.otherLabel) + ': ' + esc(p.other ? p.other.name : '-') + ' · ' + esc(U.fmtDate(o.createdAt)) + '</p></div>' +
            '<div class="order-card-side"><strong class="price">' + esc(U.fmtIDR(o.total)) + '</strong><span class="link-more">Detail ' + icon('arrowRight', 15) + '</span></div></a>';
        }).join('') + '</div>';
      }
      return h + '</div>';
    },
    mount: function () {}
  };

  /* =========================================================
     DETAIL PESANAN
     ========================================================= */
  function vaNumber(o) {
    const digits = String(U.hashStr(o.code)).padEnd(12, '0').slice(0, 12);
    return '8808 ' + digits.slice(0, 4) + ' ' + digits.slice(4, 8) + ' ' + digits.slice(8, 12);
  }

  BL.views['/pesanan/:id'] = {
    render: function (ctx) {
      if (!S.currentUser()) return '<div class="wrap page">' + C.authGate('membuka detail pesanan') + '</div>';
      const u = S.currentUser();
      const o = S.getOrder(ctx.params[0]);
      if (!o) return notFound('Pesanan tidak ditemukan', 'Periksa kembali tautan pesananmu di halaman Pesanan.', '#/pesanan', 'Ke daftar pesanan');
      const isBuyer = o.buyerId === u.id, isSeller = o.sellerId === u.id, isAdmin = u.role === 'admin';
      if (!isBuyer && !isSeller && !isAdmin) return notFound('Kamu tidak punya akses ke pesanan ini', 'Pesanan hanya bisa dilihat oleh pembeli, penjual, dan admin.', '#/pesanan', 'Ke pesanan saya');
      const p = orderParty(o); const status = S.ORDER_STATUS[o.status];
      const buyer = S.getUser(o.buyerId), seller = S.getUser(o.sellerId);
      const reviewed = S.raw().reviews.some(function (r) { return r.refType === 'order' && r.refId === o.id && r.authorId === u.id; });

      let actions = '';
      if (o.status === 'menunggu_pembayaran') {
        if (isBuyer) {
          const pay = BL.PAYMENTS.find(function (x) { return x.id === o.paymentId; }) || BL.PAYMENTS[0];
          actions = '<div class="paybox"><h3>Instruksi pembayaran</h3><p class="pay-method">' + esc(pay.name) + '</p>' +
            (o.paymentId === 'va' ? '<p class="pay-label">Nomor Virtual Account</p><p class="pay-number">' + esc(vaNumber(o)) + '</p>' : o.paymentId === 'qris' ? '<div class="qr-mock" aria-hidden="true">' + icon('grid', 72) + '</div><p class="pay-label">Pindai kode QR di aplikasi pembayaran</p>' : '<p class="pay-label">Nomor HP terdaftar</p><p class="pay-number">' + esc(buyer.phone || '0812••••••••') + '</p>') +
            '<p class="pay-label">Jumlah transfer</p><p class="pay-number">' + esc(U.fmtIDR(o.total)) + '</p>' +
            '<p class="fine-print">Batas pembayaran sebelum pesanan dibatalkan otomatis: 24 jam. Mode demo: klik tombol di bawah untuk mensimulasikan pembayaran berhasil.</p>' +
            '<button type="button" class="btn btn-primary btn-lg btn-block" id="btn-pay">' + icon('check', 18) + ' Saya sudah bayar ' + esc(U.fmtIDR(o.total)) + '</button>' +
            '<button type="button" class="btn btn-ghost btn-block link-btn--danger" id="btn-cancel-order">Batalkan pesanan</button></div>';
        } else {
          actions = '<div class="notice notice--warning">' + icon('clock', 18) + '<div><strong>Menunggu pembayaran pembeli.</strong> Pesanan akan masuk daftar kirim setelah pembeli membayar.</div></div>';
        }
      } else if (o.status === 'dibayar') {
        if (isSeller || isAdmin) {
          actions = '<div class="action-block"><h3>Kirim paket</h3><p class="panel-note">Kemas set sesuai kondisi yang dijanjikan, lalu masukkan nomor resi. Pembeli akan mendapat notifikasi.</p>' +
            '<form id="ship-form" class="form-stack" novalidate><div class="field"><label class="label" for="ship-resi">Nomor resi / bukti serah</label>' +
            '<input class="input" id="ship-resi" name="resi" type="text" autocomplete="off" placeholder="Contoh: JNE0192837465" maxlength="40" required>' +
            '<p class="hint">Ambil sendiri? Tulis "AMBIL-" diikuti tanggal, contoh AMBIL-2026-12-22.</p><p class="field-error" id="ship-error" role="alert" hidden></p></div>' +
            '<button type="submit" class="btn btn-primary btn-lg btn-block">' + icon('truck', 18) + ' Tandai paket sudah dikirim</button></form></div>';
        } else {
          actions = '<div class="notice notice--info">' + icon('clock', 18) + '<div><strong>Pembayaran diterima.</strong> Penjual sedang menyiapkan paketmu. Resi akan muncul di halaman ini setelah dikirim.</div></div>';
        }
      } else if (o.status === 'dikirim') {
        if (isBuyer || isAdmin) {
          actions = '<div class="action-block"><h3>Paket dalam perjalanan</h3><p class="panel-note">Resi: <strong>' + esc(o.resi) + '</strong> via ' + esc(o.shipping.courier) + '. Setelah paket tiba dan kamu sudah mengecek isinya, konfirmasi agar penjual menerima dananya.</p>' +
            '<button type="button" class="btn btn-primary btn-lg btn-block" id="btn-receive">' + icon('check', 18) + ' Paket sudah diterima</button></div>';
        } else {
          actions = '<div class="notice notice--info">' + icon('truck', 18) + '<div><strong>Paket sedang dikirim.</strong> Resi ' + esc(o.resi) + '. Menunggu pembeli mengonfirmasi penerimaan.</div></div>';
        }
      } else if (o.status === 'selesai') {
        if (!reviewed) {
          actions = '<div class="action-block"><h3>Transaksi selesai</h3><p class="panel-note">' + (isBuyer ? 'Bagaimana kondisi set dari penjual? Ulasanmu membantu pembeli lain.' : 'Terima kasih sudah mengirim dengan baik. Beri ulasan untuk pembeli.') + '</p>' +
            '<a class="btn btn-primary btn-block" href="#/ulasan">' + icon('star', 17) + ' Tulis ulasan</a></div>';
        } else {
          actions = '<div class="notice notice--success">' + icon('check', 18) + '<div><strong>Selesai.</strong> Kamu sudah menulis ulasan untuk transaksi ini. Terima kasih!</div></div>';
        }
      } else if (o.status === 'dibatalkan') {
        actions = '<div class="notice notice--neutral">' + icon('info', 18) + '<div><strong>Pesanan dibatalkan.</strong> Tidak ada pembayaran yang ditarik. Set kembali tersedia di katalog.</div></div>';
      }

      let h = '<div class="wrap page">' +
        '<nav class="breadcrumb" aria-label="Jejak navigasi"><a href="#/pesanan">Pesanan</a>' + icon('chevronRight', 14) + '<span aria-current="page">' + esc(o.code) + '</span></nav>' +
        '<div class="page-head"><div><h1 class="page-title">Pesanan ' + esc(o.code) + '</h1><p class="page-sub">Dibuat ' + esc(U.fmtDateTime(o.createdAt)) + ' · Kamu ' + esc(p.role.toLowerCase()) + ' dalam transaksi ini</p></div><div class="page-actions">' + C.tonePill(status.label, status.tone) + '</div></div>' +
        '<div class="order-layout">' +
        '<div class="order-main">' +
        '<section class="panel"><h2>Status pengiriman</h2>' + C.timeline(o.tracking) +
        (o.status === 'dikirim' || o.status === 'selesai' ? '<p class="resi-line">' + icon('truck', 16) + ' Resi <strong>' + esc(o.resi) + '</strong> · ' + esc(o.shipping.courier) + (o.shipping.pickupNote ? ' · ' + esc(o.shipping.pickupNote) : '') + '</p>' : '') +
        '</section>' +
        '<section class="panel"><h2>Set dalam pesanan</h2>' + orderItems(o) + '</section>' +
        '<section class="panel"><h2>Alamat & pengiriman</h2><dl class="spec-grid">' +
        '<div><dt>Penerima</dt><dd>' + esc(o.shipping.name) + '</dd></div><div><dt>Telepon</dt><dd>' + esc(o.shipping.phone) + '</dd></div>' +
        '<div class="spec-wide"><dt>Alamat</dt><dd>' + esc(o.shipping.address) + ', ' + esc(o.shipping.city) + '</dd></div>' +
        '<div><dt>Kurir</dt><dd>' + esc(o.shipping.courier) + '</dd></div><div><dt>Pembayaran</dt><dd>' + esc(o.payment) + '</dd></div>' +
        '</dl><p class="fine-print">' + icon('lock', 14) + ' Data kontak dan alamat ini hanya ditampilkan kepada pihak yang bertransaksi dan admin.</p></section>' +
        '</div>' +
        '<aside class="order-side">' +
        '<div class="panel action-panel">' + actions + '</div>' +
        '<div class="panel summary-panel"><h2>Rincian biaya</h2><dl class="quote-list">' +
        '<div><dt>Subtotal barang</dt><dd>' + esc(U.fmtIDR(o.subtotal)) + '</dd></div>' +
        '<div><dt>Ongkos kirim</dt><dd>' + (o.shipping.cost ? esc(U.fmtIDR(o.shipping.cost)) : 'Gratis') + '</dd></div>' +
        '<div><dt>Komisi layanan (5%)</dt><dd>' + esc(U.fmtIDR(o.fee)) + '</dd></div>' +
        '<div class="quote-total"><dt>Total</dt><dd>' + esc(U.fmtIDR(o.total)) + '</dd></div></dl>' +
        '<p class="summary-participants"><span>Penjual: <a href="#/profil/' + esc(seller ? seller.id : '') + '">' + esc(seller ? seller.name : '-') + '</a></span><span>Pembeli: <a href="#/profil/' + esc(buyer ? buyer.id : '') + '">' + esc(buyer ? buyer.name : '-') + '</a></span></p>' +
        '</div></aside></div></div>';
      return h;
    },
    mount: function (ctx, root) {
      const o = S.getOrder(ctx.params[0]); if (!o) return;
      const payBtn = root.querySelector('#btn-pay');
      if (payBtn) payBtn.addEventListener('click', function () {
        payBtn.disabled = true; payBtn.setAttribute('aria-busy', 'true'); payBtn.textContent = 'Memproses pembayaran…';
        setTimeout(function () {
          const r = S.payOrder(o.id);
          if (!r.ok) { U.toast(r.error, { type: 'error' }); payBtn.disabled = false; payBtn.removeAttribute('aria-busy'); return; }
          BL.app.refreshShell(); U.toast('Pembayaran berhasil (simulasi). Penjual sudah diberi tahu.'); rerender();
        }, 650);
      });
      const cancelBtn = root.querySelector('#btn-cancel-order');
      if (cancelBtn) cancelBtn.addEventListener('click', function () {
        U.confirmDialog({ title: 'Batalkan pesanan ' + o.code + '?', message: 'Pesanan belum dibayar, jadi tidak ada dana yang ditarik. Set akan dilepas dari keranjangmu dan tetap tersedia untuk pembeli lain.', confirmLabel: 'Batalkan pesanan', cancelLabel: 'Pertahankan pesanan', danger: true })
          .then(function (ok) { if (!ok) return; const r = S.cancelOrder(o.id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Pesanan dibatalkan.'); rerender(); });
      });
      const shipForm = root.querySelector('#ship-form');
      if (shipForm) shipForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const fd = new FormData(shipForm); const err = root.querySelector('#ship-error');
        const r = S.shipOrder(o.id, fd.get('resi'));
        if (!r.ok) { if (err) { err.textContent = r.error; err.hidden = false; } const inp = shipForm.querySelector('[name="resi"]'); if (inp) inp.focus(); return; }
        U.toast('Paket ditandai dikirim. Pembeli menerima nomor resi.'); rerender();
      });
      const receiveBtn = root.querySelector('#btn-receive');
      if (receiveBtn) receiveBtn.addEventListener('click', function () {
        U.confirmDialog({ title: 'Konfirmasi paket sudah diterima?', message: 'Setelah dikonfirmasi, pesanan selesai dan dana diteruskan ke penjual. Pastikan isi paket sudah kamu periksa sesuai daftar kelengkapan.', confirmLabel: 'Ya, paket sudah diterima', cancelLabel: 'Belum, masih saya periksa' })
          .then(function (ok) { if (!ok) return; const r = S.receiveOrder(o.id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Pesanan selesai. Jangan lupa beri ulasan.'); rerender(); });
      });
    }
  };

  /* =========================================================
     TUKAR
     ========================================================= */
  BL.views['/tukar'] = {
    render: function () {
      const gate = requireLogin('melihat transaksi tukar'); if (gate) return gate;
      const u = S.currentUser();
      /* Hanya sebagai pemilik listing: tawaran masuk untuk listing milik pengguna */
      const incoming = S.swapsFor(u.id).filter(function (s) { return s.ownerId === u.id; });
      let h = '<div class="wrap page">' + C.pageHead('Tukar set', 'Tawaran masuk untuk listing tukarmu. Terima atau tolak, lalu saling kirim setelah disetujui.');
      if (!incoming.length) {
        h += C.emptyState('Belum ada tawaran tukar masuk', 'Saat orang lain menawarkan setnya untuk listing tukarmu, tawarannya muncul di sini untuk kamu terima atau tolak.', '<a class="btn btn-primary" href="#/jual?type=tukar">Unggah listing tukar</a>', 'swap');
      } else {
        h += '<div class="tx-list">' + incoming.map(function (sw) { return swapCard(sw, u); }).join('') + '</div>';
      }
      return h + '</div>';
    },
    mount: function (ctx, root) {
      const u = S.currentUser(); if (!u) return;
      root.querySelectorAll('[data-swap-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const act = btn.getAttribute('data-swap-act'); const id = btn.getAttribute('data-id');
          if (act === 'accept' || act === 'reject') {
            U.confirmDialog({
              title: act === 'accept' ? 'Terima tawaran tukar ini?' : 'Tolak tawaran tukar ini?',
              message: act === 'accept' ? 'Jika diterima, kedua listing ditandai "ditukar" dan turun dari katalog. Kalian lalu saling mengirim set dan menandai paket diterima.' : 'Penawaran ditutup dan listingmu tetap tampil di katalog. Pengaju akan diberi tahu.',
              confirmLabel: act === 'accept' ? 'Terima tawaran' : 'Tolak tawaran', cancelLabel: 'Kembali', danger: act === 'reject'
            }).then(function (ok) {
              if (!ok) return; const r = S.respondSwap(id, act === 'accept');
              if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
              U.toast(act === 'accept' ? 'Tawaran diterima. Koordinasikan pengiriman di halaman ini.' : 'Tawaran ditolak.'); BL.app.refreshShell(); rerender();
            });
          } else if (act === 'ship') {
            const r = S.shipSwap(id);
            if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
            U.toast('Tandai paketmu sudah dikirim.'); rerender();
          } else if (act === 'receive') {
            const r = S.receiveSwap(id);
            if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
            U.toast('Paket diterima dicatat.'); rerender();
          }
        });
      });
    }
  };

  function swapCard(sw, u) {
    const isOwner = sw.ownerId === u.id;
    const status = S.SWAP_STATUS[sw.status] || { label: sw.status, tone: 'neutral' };
    const theirs = S.getListing(isOwner ? sw.offeredListingId : sw.listingId); // set lawan
    const mine = S.getListing(isOwner ? sw.listingId : sw.offeredListingId);
    const other = S.getUser(isOwner ? sw.requesterId : sw.ownerId);
    const myShipped = isOwner ? sw.ownerShipped : sw.requesterShipped;
    const otherShipped = isOwner ? sw.requesterShipped : sw.ownerShipped;
    const myReceived = isOwner ? sw.ownerReceived : sw.requesterReceived;
    const myReview = S.raw().reviews.some(function (r) { return r.refType === 'swap' && r.refId === sw.id && r.authorId === u.id; });
    let actions = '';
    if (isOwner && sw.status === 'menunggu') {
      actions = '<button type="button" class="btn btn-primary" data-swap-act="accept" data-id="' + esc(sw.id) + '">' + icon('check', 17) + ' Terima tawaran</button>' +
        '<button type="button" class="btn btn-secondary" data-swap-act="reject" data-id="' + esc(sw.id) + '">Tolak</button>';
    } else if (sw.status === 'diterima' || sw.status === 'dikirim') {
      if (!myShipped) actions += '<button type="button" class="btn btn-primary" data-swap-act="ship" data-id="' + esc(sw.id) + '">' + icon('truck', 17) + ' Saya sudah mengirim paket</button>';
      else actions += '<span class="done-chip">' + icon('check', 14) + ' Kamu sudah mengirim paket</span>';
      if (sw.status === 'dikirim') {
        if (!myReceived) actions += '<button type="button" class="btn ' + (myShipped ? 'btn-primary' : 'btn-secondary') + '" data-swap-act="receive" data-id="' + esc(sw.id) + '">' + icon('box', 17) + ' Paket dari mitra sudah diterima</button>';
        else actions += '<span class="done-chip">' + icon('check', 14) + ' Kamu sudah konfirmasi terima</span>';
      } else {
        actions += '<span class="waiting-chip">' + icon('clock', 14) + (otherShipped ? ' Mitra sudah mengirim. Menunggu paketmu.' : ' Menunggu kedua pihak mengirim paket') + '</span>';
      }
    } else if (sw.status === 'selesai') {
      actions = myReview ? '<span class="done-chip">' + icon('check', 14) + ' Ulasan sudah ditulis</span>' : '<a class="btn btn-primary" href="#/ulasan">' + icon('star', 17) + ' Tulis ulasan</a>';
    }
    return '<article class="tx-card panel">' +
      '<header class="tx-head"><div><span class="tx-code">Tukar ' + esc(sw.id.slice(-4).toUpperCase()) + '</span><p class="tx-meta">Dengan <a href="#/profil/' + esc(other ? other.id : '') + '">' + esc(other ? other.name : 'Pengguna') + '</a> · ' + esc(U.fmtDate(sw.createdAt)) + '</p></div>' + C.tonePill(status.label, status.tone) + '</header>' +
      '<div class="swap-pair">' +
      '<div class="swap-side"><span class="swap-label">' + (isOwner ? 'Listingmu' : 'Diincar') + '</span>' + miniListing(mine) + '</div>' +
      '<span class="swap-arrows" aria-hidden="true">' + icon('swap', 22) + '</span>' +
      '<div class="swap-side"><span class="swap-label">' + (isOwner ? 'Ditawarkan mitra' : 'Kamu tawarkan') + '</span>' + miniListing(theirs) + '</div>' +
      '</div>' +
      (sw.message ? '<blockquote class="tx-message">"' + esc(sw.message) + '"</blockquote>' : '') +
      '<div class="tx-timeline">' + C.timeline(sw.timeline) + '</div>' +
      (actions ? '<div class="tx-actions">' + actions + '</div>' : '') +
      '</article>';
  }

  /* =========================================================
     SEWA
     ========================================================= */
  BL.views['/sewa'] = {
    render: function () {
      S.ensureRentalReminders();
      const gate = requireLogin('melihat transaksi sewa'); if (gate) return gate;
      const u = S.currentUser();
      /* Hanya sebagai pemilik set: permintaan sewa & pengembalian untuk listing milik pengguna */
      const asOwner = S.rentalsFor(u.id).filter(function (r) { return r.ownerId === u.id; });
      let h = '<div class="wrap page">' + C.pageHead('Sewa set', 'Permintaan sewa dan pengembalian untuk set milikmu. Setujui permintaan, lalu konfirmasi saat set kembali lengkap.');
      if (!asOwner.length) {
        h += C.emptyState('Belum ada sewa sebagai pemilik', 'Punya set besar yang jarang dirakit? Tawarkan dengan tarif harian dan deposit.', '<a class="btn btn-primary" href="#/jual?type=sewa">Unggah listing sewa</a>', 'calendar');
      } else {
        h += '<div class="tx-list">' + asOwner.map(function (r) { return rentalCard(r, u, 'pemilik'); }).join('') + '</div>';
      }
      return h + '</div>';
    },
    mount: function (ctx, root) {
      const u = S.currentUser(); if (!u) return;
      root.querySelectorAll('[data-rent-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const act = btn.getAttribute('data-rent-act'), id = btn.getAttribute('data-id');
          if (act === 'accept' || act === 'reject') {
            U.confirmDialog({
              title: act === 'accept' ? 'Setujui permintaan sewa?' : 'Tolak permintaan sewa?',
              message: act === 'accept' ? 'Penyewa akan diminta membayar sewa dan deposit. Set ditandai sedang disewa setelah pembayaran.' : 'Penyewa akan diberi tahu bahwa jadwal ini belum bisa dipenuhi. Set tetap tampil di katalog.',
              confirmLabel: act === 'accept' ? 'Setujui sewa' : 'Tolak permintaan', cancelLabel: 'Kembali', danger: act === 'reject'
            }).then(function (ok) {
              if (!ok) return; const r = S.respondRental(id, act === 'accept');
              if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
              U.toast(act === 'accept' ? 'Permintaan sewa disetujui.' : 'Permintaan sewa ditolak.'); BL.app.refreshShell(); rerender();
            });
          } else if (act === 'pay') {
            const r = S.payRental(id);
            if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
            U.toast('Pembayaran sewa berhasil (simulasi). Deposit ditahan platform.'); BL.app.refreshShell(); rerender();
          } else if (act === 'return') {
            const rn = S.getRental(id);
            const st = S.rentalState(rn);
            const lateMsg = st && st.key === 'late' ? ' Pengembalian terlambat ' + Math.abs(U.daysBetween(U.dateInput(0), rn.endDate)) + ' hari: denda ' + U.fmtIDR(BL.LATE_FEE_PER_DAY) + '/hari akan dipotong dari deposit.' : '';
            U.confirmDialog({ title: 'Ajukan pengembalian set?', message: 'Pastikan set sudah dikemas dan diserahkan/dikirim ke pemilik. Pemilik akan memeriksa kelengkapan lalu mengonfirmasi.' + lateMsg, confirmLabel: 'Ajukan pengembalian', cancelLabel: 'Belum' })
              .then(function (ok) { if (!ok) return; const r = S.requestReturn(id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Pengajuan pengembalian dikirim ke pemilik.'); rerender(); });
          } else if (act === 'confirm') {
            const rn = S.getRental(id);
            const refund = Math.max(0, rn.deposit - (rn.lateFee || 0));
            U.confirmDialog({ title: 'Konfirmasi set sudah kembali?', message: 'Pastikan set sudah kamu terima dan periksa sesuai daftar kelengkapan. Deposit ' + U.fmtIDR(refund) + ' akan dikembalikan ke penyewa' + (rn.lateFee ? ' setelah dipotong denda keterlambatan ' + U.fmtIDR(rn.lateFee) : '') + '.', confirmLabel: 'Konfirmasi pengembalian', cancelLabel: 'Belum' })
              .then(function (ok) { if (!ok) return; const r = S.confirmReturn(id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Pengembalian dikonfirmasi. Deposit dikembalikan ke penyewa.'); rerender(); });
          }
        });
      });
    }
  };

  function rentalCard(r, u, tab) {
    const isOwner = tab === 'pemilik';
    const l = S.getListing(r.listingId); const set = l ? C.setOf(l) : { name: 'Set', number: '' };
    const status = S.RENTAL_STATUS[r.status] || { label: r.status, tone: 'neutral' };
    const other = S.getUser(isOwner ? r.renterId : r.ownerId);
    const state = S.rentalState(r);
    const myReview = S.raw().reviews.some(function (x) { return x.refType === 'rental' && x.refId === r.id && x.authorId === u.id; });
    let actions = '';
    if (r.status === 'menunggu') {
      actions = isOwner
        ? '<button type="button" class="btn btn-primary" data-rent-act="accept" data-id="' + esc(r.id) + '">' + icon('check', 17) + ' Setujui sewa</button><button type="button" class="btn btn-secondary" data-rent-act="reject" data-id="' + esc(r.id) + '">Tolak</button>'
        : '<span class="waiting-chip">' + icon('clock', 14) + ' Menunggu pemilik menjawab permintaanmu</span>';
    } else if (r.status === 'disetujui') {
      actions = !isOwner
        ? '<button type="button" class="btn btn-primary btn-lg" data-rent-act="pay" data-id="' + esc(r.id) + '">' + icon('lock', 17) + ' Bayar ' + esc(U.fmtIDR(r.rentTotal + r.deposit)) + '</button><span class="waiting-chip">' + icon('info', 14) + ' Pembayaran disimulasikan, tanpa uang sungguhan</span>'
        : '<span class="waiting-chip">' + icon('clock', 14) + ' Menunggu penyewa membayar sewa dan deposit</span>';
    } else if (r.status === 'berjalan') {
      actions = isOwner
        ? '<span class="waiting-chip">' + icon('clock', 14) + ' Menunggu penyewa mengajukan pengembalian</span>'
        : '<button type="button" class="btn btn-primary" data-rent-act="return" data-id="' + esc(r.id) + '">' + icon('refresh', 17) + ' Ajukan pengembalian</button>';
    } else if (r.status === 'pengembalian') {
      actions = isOwner
        ? '<button type="button" class="btn btn-primary" data-rent-act="confirm" data-id="' + esc(r.id) + '">' + icon('check', 17) + ' Konfirmasi set sudah kembali</button>'
        : '<span class="waiting-chip">' + icon('clock', 14) + ' Menunggu pemilik memeriksa dan mengonfirmasi</span>';
    } else if (r.status === 'selesai') {
      actions = myReview ? '<span class="done-chip">' + icon('check', 14) + ' Ulasan sudah ditulis</span>' : '<a class="btn btn-primary" href="#/ulasan">' + icon('star', 17) + ' Tulis ulasan</a>';
    } else if (r.status === 'ditolak') {
      actions = '<span class="waiting-chip">' + icon('info', 14) + ' Permintaan ditolak. Coba pilih tanggal lain di listing.</span>';
    }
    return '<article class="tx-card panel">' +
      '<header class="tx-head"><div><span class="tx-code">Sewa ' + esc(r.id.slice(-4).toUpperCase()) + '</span><p class="tx-meta">' + (isOwner ? 'Penyewa: ' : 'Pemilik: ') + '<a href="#/profil/' + esc(other ? other.id : '') + '">' + esc(other ? other.name : 'Pengguna') + '</a> · Diajukan ' + esc(U.fmtDate(r.createdAt)) + '</p></div>' +
      '<div class="tx-pills">' + (state ? C.tonePill(state.label, state.tone) : '') + C.tonePill(status.label, status.tone) + '</div></header>' +
      '<div class="rental-body">' + miniListing(l) +
      '<dl class="rental-facts">' +
      '<div><dt>Tanggal sewa</dt><dd>' + esc(U.fmtDate(r.startDate + 'T00:00:00')) + ' – ' + esc(U.fmtDate(r.endDate + 'T00:00:00')) + ' (' + r.days + ' hari)</dd></div>' +
      '<div><dt>Biaya sewa</dt><dd>' + esc(U.fmtIDR(r.rentTotal)) + '</dd></div>' +
      '<div><dt>Deposit</dt><dd>' + esc(U.fmtIDR(r.deposit)) + (r.status === 'selesai' ? ' · dikembalikan' : ' · ditahan platform') + '</dd></div>' +
      (r.lateFee ? '<div><dt>Denda keterlambatan (' + r.lateDays + ' hari)</dt><dd class="text-danger">− ' + esc(U.fmtIDR(r.lateFee)) + '</dd></div>' : '') +
      '<div class="rental-total"><dt>Total dibayar penyewa</dt><dd>' + esc(U.fmtIDR(r.rentTotal + r.deposit)) + '</dd></div>' +
      '</dl></div>' +
      (actions ? '<div class="tx-actions">' + actions + '</div>' : '') + '</article>';
  }

  /* =========================================================
     DONASI
     ========================================================= */
  BL.views['/donasi'] = {
    render: function (ctx) {
      const gate = requireLogin('melihat permintaan donasi'); if (gate) return gate;
      const u = S.currentUser();
      const tab = ctx.query.tab === 'penerima' ? 'penerima' : 'pemberi';
      const all = S.raw().donations;
      const mineAsOwner = all.filter(function (d) { return d.ownerId === u.id; });
      const mineAsRecipient = all.filter(function (d) { return d.recipientId === u.id && d.recipientType === 'user'; });
      const myDonationListings = S.listingsBySeller(u.id).filter(function (l) { return l.type === 'donasi'; });
      let h = '<div class="wrap page">' + C.pageHead('Donasi', 'Pemilik memilih penerima dari permintaan yang masuk, atau menyalurkan langsung ke lembaga mitra.', '<a class="btn btn-primary" href="#/katalog?type=donasi">' + icon('gift', 17) + ' Lihat listing donasi</a>') +
        '<div class="tabs" role="tablist" aria-label="Jenis donasi">' +
        '<a class="tab' + (tab === 'pemberi' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'pemberi') + '" href="#/donasi?tab=pemberi">Sebagai pemberi <span class="tab-count">' + myDonationListings.length + '</span></a>' +
        '<a class="tab' + (tab === 'penerima' ? ' is-active' : '') + '" role="tab" aria-selected="' + (tab === 'penerima') + '" href="#/donasi?tab=penerima">Permintaan saya <span class="tab-count">' + mineAsRecipient.length + '</span></a></div>';

      if (tab === 'pemberi') {
        if (!myDonationListings.length) {
          h += C.emptyState('Kamu belum punya listing donasi', 'Punya set yang sudah jarang dimainkan? Donasikan ke sekolah, panti, atau komunitas anak lewat BrickLoop.', '<a class="btn btn-primary" href="#/jual?type=donasi">Unggah listing donasi</a>', 'gift');
        } else {
          h += '<div class="tx-list">' + myDonationListings.map(function (l) {
            const set = C.setOf(l);
            const reqs = all.filter(function (d) { return d.listingId === l.id; }).sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); });
            const title = l.status === 'active' ? 'Aktif · ' + reqs.filter(function (d) { return d.status === 'menunggu'; }).length + ' permintaan menunggu' : l.status === 'didonasikan' ? 'Sudah ada penerima' : l.status === 'menunggu' ? 'Menunggu verifikasi admin' : l.status === 'disembunyikan' ? 'Disembunyikan admin' : l.status;
            let rows = '';
            if (l.status === 'active' && !reqs.some(function (d) { return d.status === 'menunggu'; })) {
              rows += '<div class="notice notice--neutral notice--sm">' + icon('info', 16) + '<span>Belum ada permintaan masuk. Kamu bisa menunggu, atau menyalurkan langsung ke lembaga mitra di bawah.</span></div>';
            }
            const pending = reqs.filter(function (d) { return d.status === 'menunggu'; });
            if (pending.length) {
              rows += '<div class="req-list"><h3>Permintaan masuk</h3>' + pending.map(function (d) {
                return '<div class="req-card"><div class="req-head"><span class="avatar avatar--sm" aria-hidden="true">' + esc(d.recipientName.charAt(0).toUpperCase()) + '</span><div><strong>' + esc(d.recipientName) + '</strong><span>' + esc(U.timeAgo(d.createdAt)) + '</span></div></div>' +
                  '<p class="req-msg">"' + esc(d.message) + '"</p>' +
                  '<div class="req-actions"><button type="button" class="btn btn-primary btn-sm" data-don-act="pick" data-id="' + esc(d.id) + '">' + icon('check', 15) + ' Pilih sebagai penerima</button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-don-act="pass" data-id="' + esc(d.id) + '">Belum cocok</button></div></div>';
              }).join('') + '</div>';
            }
            if (l.status === 'active') {
              rows += '<details class="inst-details"><summary>' + icon('gift', 16) + ' Atau salurkan langsung ke lembaga mitra</summary>' +
                '<form class="inst-form form-stack" data-don-inst="' + esc(l.id) + '" novalidate><div class="field"><label class="label" for="inst-' + esc(l.id) + '">Pilih lembaga</label>' +
                '<select class="select" id="inst-' + esc(l.id) + '" name="institutionId">' + BL.INSTITUTIONS.map(function (i) { return '<option value="' + i.id + '">' + esc(i.name + ' — ' + i.need) + '</option>'; }).join('') + '</select></div>' +
                '<button type="submit" class="btn btn-secondary">Salurkan ke lembaga ini</button></form></details>';
            }
            const activeDon = reqs.filter(function (d) { return ['diterima', 'dikirim', 'selesai'].indexOf(d.status) >= 0; });
            if (activeDon.length) {
              rows += '<div class="req-list"><h3>Penerima terpilih</h3>' + activeDon.map(function (d) {
                const st = S.DONATION_STATUS[d.status];
                let acts = '';
                if (d.status === 'diterima' && (d.ownerId === u.id)) {
                  acts = '<form class="ship-don-form" data-ship-don="' + esc(d.id) + '" novalidate><div class="field"><label class="label" for="don-resi-' + esc(d.id) + '">Nomor resi / catatan penyerahan</label><input class="input" id="don-resi-' + esc(d.id) + '" name="resi" type="text" placeholder="Contoh: JNE0192837465 atau DIJEMPUT-22/12" maxlength="60"><p class="field-error" role="alert" hidden></p></div><button type="submit" class="btn btn-primary">' + icon('truck', 16) + ' Tandai donasi dikirim</button></form>';
                } else if (d.status === 'dikirim' && d.recipientType === 'lembaga') {
                  acts = '<button type="button" class="btn btn-primary" data-don-act="received" data-id="' + esc(d.id) + '">' + icon('check', 16) + ' Tandai sudah diterima lembaga</button>';
                } else if (d.status === 'dikirim') {
                  acts = '<span class="waiting-chip">' + icon('truck', 14) + ' Resi ' + esc(d.resi) + '. Menunggu penerima mengonfirmasi.</span>';
                } else if (d.status === 'selesai') {
                  const revDone = S.raw().reviews.some(function (x) { return x.refType === 'donation' && x.refId === d.id && x.authorId === u.id; });
                  acts = d.recipientType === 'user' && !revDone ? '<a class="btn btn-primary" href="#/ulasan">' + icon('star', 16) + ' Tulis ulasan</a>' : '<span class="done-chip">' + icon('check', 14) + ' Donasi selesai. Terima kasih!</span>';
                }
                return '<div class="req-card req-card--chosen"><div class="req-head"><span class="avatar avatar--sm" aria-hidden="true">' + esc(d.recipientName.charAt(0).toUpperCase()) + '</span><div><strong>' + esc(d.recipientName) + '</strong><span>' + (d.recipientType === 'lembaga' ? 'Lembaga mitra' : 'Penerima terpilih') + ' · ' + esc(U.timeAgo(d.createdAt)) + '</span></div>' + C.tonePill(st.label, st.tone) + '</div>' +
                  (d.recipientType === 'user' ? '<p class="req-msg">"' + esc(d.message) + '"</p>' : '') + acts + '</div>';
              }).join('') + '</div>';
            }
            return '<article class="tx-card panel"><header class="tx-head"><div><span class="tx-code">Donasi ' + esc(l.code) + '</span><p class="tx-meta">' + esc(title) + '</p></div>' + C.typePill('donasi') + '</header><div class="rental-body">' + miniListing(l, S.completeness(l).pct + '% lengkap · ' + l.city) + '</div>' + rows + '</article>';
          }).join('') + '</div>';
        }
      } else {
        if (!mineAsRecipient.length) {
          h += C.emptyState('Kamu belum meminta donasi', 'Buka listing donasi, ceritakan untuk siapa set akan dipakai, lalu tunggu pemilik memilih penerima.', '<a class="btn btn-primary" href="#/katalog?type=donasi">Lihat listing donasi</a>', 'gift');
        } else {
          h += '<div class="tx-list">' + mineAsRecipient.map(function (d) {
            const l = S.getListing(d.listingId); const st = S.DONATION_STATUS[d.status];
            const revDone = S.raw().reviews.some(function (x) { return x.refType === 'donation' && x.refId === d.id && x.authorId === u.id; });
            let acts = '';
            if (d.status === 'dikirim') acts = '<button type="button" class="btn btn-primary" data-don-act="received" data-id="' + esc(d.id) + '">' + icon('check', 17) + ' Konfirmasi donasi sudah diterima</button>';
            else if (d.status === 'diterima' || d.status === 'menunggu') acts = '<span class="waiting-chip">' + icon('clock', 14) + (d.status === 'menunggu' ? ' Menunggu pemilik memilih penerima' : ' Kamu dipilih! Menunggu pemilik mengirim set') + '</span>';
            else if (d.status === 'selesai') acts = revDone ? '<span class="done-chip">' + icon('check', 14) + ' Ulasan sudah ditulis</span>' : '<a class="btn btn-primary" href="#/ulasan">' + icon('star', 17) + ' Tulis ulasan untuk pemberi donasi</a>';
            return '<article class="tx-card panel"><header class="tx-head"><div><span class="tx-code">Permintaan donasi</span><p class="tx-meta">Dari listing ' + esc(l ? C.setOf(l).name : 'set') + ' · ' + esc(U.timeAgo(d.createdAt)) + '</p></div>' + C.tonePill(st.label, st.tone) + '</header>' +
              miniListing(l) + '<blockquote class="tx-message">"' + esc(d.message) + '"</blockquote>' + C.timeline(d.timeline) +
              (d.resi ? '<p class="resi-line">' + icon('truck', 15) + ' Resi/penyerahan: <strong>' + esc(d.resi) + '</strong></p>' : '') +
              (acts ? '<div class="tx-actions">' + acts + '</div>' : '') + '</article>';
          }).join('') + '</div>';
        }
      }
      return h + '</div>';
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-don-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const act = btn.getAttribute('data-don-act'), id = btn.getAttribute('data-id');
          if (act === 'pick' || act === 'pass') {
            U.confirmDialog({
              title: act === 'pick' ? 'Pilih penerima ini?' : 'Tandai permintaan ini belum cocok?',
              message: act === 'pick' ? 'Permintaan lain untuk listing ini otomatis ditutup dan listing ditandai sudah ada penerima. Kamu lalu mengatur pengiriman.' : 'Pemohon akan diberi tahu bahwa permintaannya belum bisa dipenuhi. Listing tetap terbuka untuk permintaan lain.',
              confirmLabel: act === 'pick' ? 'Pilih penerima' : 'Tutup permintaan', cancelLabel: 'Kembali', danger: act === 'pass'
            }).then(function (ok) {
              if (!ok) return; const r = S.respondDonation(id, act === 'pick');
              if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
              U.toast(act === 'pick' ? 'Penerima dipilih. Atur pengiriman di halaman ini.' : 'Permintaan ditutup.'); BL.app.refreshShell(); rerender();
            });
          } else if (act === 'received') {
            U.confirmDialog({ title: 'Konfirmasi donasi sudah diterima?', message: 'Donasi akan ditandai selesai dan pemberi donasi mendapat notifikasi.', confirmLabel: 'Ya, sudah diterima', cancelLabel: 'Belum' })
              .then(function (ok) { if (!ok) return; const r = S.receiveDonation(id); if (!r.ok) { U.toast(r.error, { type: 'error' }); return; } U.toast('Donasi selesai. Terima kasih!'); rerender(); });
          }
        });
      });
      root.querySelectorAll('[data-don-inst]').forEach(function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault(); const fd = new FormData(form);
          const r = S.donateToInstitution({ listingId: form.getAttribute('data-don-inst'), institutionId: fd.get('institutionId') });
          if (!r.ok) { U.toast(r.error, { type: 'error' }); return; }
          U.toast('Donasi disalurkan ke lembaga mitra. Lanjutkan pengiriman.'); BL.app.refreshShell(); rerender();
        });
      });
      root.querySelectorAll('[data-ship-don]').forEach(function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault(); const fd = new FormData(form);
          const r = S.shipDonation(form.getAttribute('data-ship-don'), fd.get('resi'));
          const err = form.querySelector('.field-error');
          if (!r.ok) { if (err) { err.textContent = r.error; err.hidden = false; } const i = form.querySelector('input'); if (i) i.focus(); return; }
          U.toast('Donasi ditandai dikirim.'); rerender();
        });
      });
    }
  };

  /* =========================================================
     NOTIFIKASI
     ========================================================= */
  BL.views['/notifikasi'] = {
    render: function () {
      const gate = requireLogin('melihat notifikasi'); if (gate) return gate;
      const u = S.currentUser();
      const list = S.notificationsFor(u.id);
      const unread = S.unreadCount(u.id);
      const KIND = { offer: 'swap', payment: 'cart', shipping: 'truck', review: 'star', admin: 'shield', info: 'info' };
      let h = '<div class="wrap page page--narrow">' + C.pageHead('Notifikasi', unread ? unread + ' notifikasi belum dibaca.' : 'Semua notifikasi sudah dibaca.', unread ? '<button type="button" class="btn btn-secondary" id="read-all">' + icon('check', 16) + ' Tandai semua dibaca</button>' : '') +
        '<p class="page-note">' + icon('mail', 15) + ' Di versi produksi, notifikasi penting juga dikirim ke email terdaftar. Di demo ini semuanya tampil di sini.</p>';
      if (!list.length) {
        h += C.emptyState('Belum ada notifikasi', 'Kabar tentang tawaran tukar, pembayaran, pengiriman, dan verifikasi listing akan muncul di sini.', '<a class="btn btn-primary" href="#/katalog">Jelajahi katalog</a>', 'bell');
      } else {
        h += '<div class="notif-list panel">' + list.map(function (n) {
          return '<a class="notif-item' + (n.read ? '' : ' is-unread') + '" href="' + esc(n.link || '#/') + '" data-notif="' + esc(n.id) + '">' +
            '<span class="notif-icon notif-icon--' + esc(n.kind) + '">' + icon(KIND[n.kind] || 'info', 18) + '</span>' +
            '<span class="notif-body"><span class="notif-title">' + esc(n.title) + (n.read ? '' : '<span class="sr-only"> (belum dibaca)</span>') + '</span><span class="notif-text">' + esc(n.body) + '</span><span class="notif-time">' + esc(U.timeAgo(n.createdAt)) + ' · ' + esc(U.fmtDateTime(n.createdAt)) + '</span></span>' +
            (n.read ? '' : '<span class="unread-dot" aria-hidden="true"></span>') + '</a>';
        }).join('') + '</div>';
      }
      return h + '</div>';
    },
    mount: function (ctx, root) {
      const u = S.currentUser(); if (!u) return;
      const all = root.querySelector('#read-all');
      if (all) all.addEventListener('click', function () { S.markAllRead(u.id); BL.app.refreshShell(); rerender(); });
      root.querySelectorAll('[data-notif]').forEach(function (a) {
        a.addEventListener('click', function () { S.markRead(a.getAttribute('data-notif')); BL.app.refreshShell(); });
      });
    }
  };

  /* =========================================================
     ULASAN & RATING (F9)
     ========================================================= */
  BL.views['/ulasan'] = {
    render: function () {
      const gate = requireLogin('menulis ulasan'); if (gate) return gate;
      const u = S.currentUser();
      const items = S.reviewableFor(u.id);
      const pending = items.filter(function (x) { return !x.done; });
      const done = items.filter(function (x) { return x.done; });
      let h = '<div class="wrap page page--narrow">' + C.pageHead('Ulasan & rating', 'Ulasan hanya terbuka untuk pihak yang bertransaksi, setelah status transaksi selesai.') +
        '<section><h2 class="block-title">Menunggu ulasanmu ' + (pending.length ? '<span class="tab-count">' + pending.length + '</span>' : '') + '</h2>';
      if (!pending.length) {
        h += items.length
          ? C.emptyState('Semua transaksi sudah kamu ulas', 'Terima kasih! Ulasan yang jujur membantu keluarga lain memilih set dengan tenang.', '<a class="btn btn-secondary" href="#/katalog">Lihat katalog</a>', 'check')
          : C.emptyState('Belum ada transaksi selesai', 'Selesaikan pembelian, tukar, sewa, atau donasi terlebih dahulu. Setelah itu formulir ulasan muncul di sini.', '<a class="btn btn-primary" href="#/katalog">Mulai dari katalog</a>', 'star');
      } else {
        h += pending.map(function (x) {
          const l = S.getListing(x.listingId); const set = l ? C.setOf(l) : null;
          const name = 'rating-' + x.refType + '-' + x.refId;
          return '<form class="panel review-form" data-review="' + esc(x.refType) + '|' + esc(x.refId) + '" novalidate>' +
            '<div class="review-form-head"><div><span class="listing-kicker">' + esc(x.title) + (set ? ' · ' + esc(set.name + ' (' + set.number + ')') : '') + '</span>' +
            '<h3>Nilai ' + esc(x.role.toLowerCase()) + ': ' + esc(x.targetName) + '</h3><p class="tx-meta">Selesai ' + esc(U.fmtDate(x.date)) + '</p></div></div>' +
            '<fieldset class="star-input"><legend class="label">Rating <span class="req">wajib</span></legend><div class="star-options">' +
            [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" id="' + name + '-' + n + '" name="rating" value="' + n + '"><label for="' + name + '-' + n + '" title="' + n + ' bintang">' + icon('star', 26) + '<span class="sr-only">' + n + ' bintang</span></label>'; }).join('') +
            '</div><p class="field-error" data-error="rating" role="alert" hidden></p></fieldset>' +
            '<div class="field"><label class="label" for="txt-' + esc(x.refType) + '-' + esc(x.refId) + '">Ulasanmu</label>' +
            '<textarea class="textarea" id="txt-' + esc(x.refType) + '-' + esc(x.refId) + '" name="text" rows="3" maxlength="600" placeholder="Ceritakan kondisi set, kelengkapan, kecepatan kirim, dan komunikasi." required></textarea>' +
            '<p class="field-error" data-error="text" role="alert" hidden></p></div>' +
            '<button type="submit" class="btn btn-primary">' + icon('star', 17) + ' Kirim ulasan</button></form>';
        }).join('');
      }
      h += '</section>';
      h += '<section class="mt-8"><h2 class="block-title">Ulasan yang sudah kamu tulis</h2>';
      if (!done.length) {
        h += '<p class="muted">Belum ada ulasan yang kamu tulis.</p>';
      } else {
        h += '<div class="review-list">' + done.map(function (x) {
          const r = S.raw().reviews.find(function (rv) { return rv.refType === x.refType && rv.refId === x.refId && rv.authorId === u.id; });
          if (!r) return '';
          return '<article class="review-card panel"><div class="review-head"><span class="avatar avatar--sm" aria-hidden="true">' + esc(u.name.charAt(0).toUpperCase()) + '</span><div><strong>Untuk ' + esc(x.targetName) + ' (' + esc(x.role.toLowerCase()) + ')</strong><span>' + esc(x.title) + ' · ' + esc(U.fmtDate(r.createdAt)) + '</span></div></div><div class="review-stars">' + C.stars(r.rating, 14) + '</div><p class="review-text">' + esc(r.text) + '</p></article>';
        }).join('') + '</div>';
      }
      h += '</section></div>';
      return h;
    },
    mount: function (ctx, root) {
      root.querySelectorAll('[data-review]').forEach(function (form) {
        const ref = form.getAttribute('data-review').split('|');
        function setErr(fieldName, msg) {
          const el = form.querySelector('[data-error="' + fieldName + '"]');
          if (el) { el.innerHTML = msg ? icon('alert', 14) + '<span>' + U.esc(msg) + '</span>' : ''; el.hidden = !msg; }
        }
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          const fd = new FormData(form);
          const rating = fd.get('rating'); const text = fd.get('text');
          setErr('rating', ''); setErr('text', '');
          const missingText = String(text || '').trim().length < 10;
          if (!rating || missingText) {
            if (!rating) setErr('rating', 'Pilih rating 1 sampai 5 bintang.');
            if (missingText) setErr('text', 'Tulis ulasan minimal 10 karakter agar bermanfaat.');
            const focusEl = !rating ? form.querySelector('input[type="radio"]') : form.querySelector('textarea[name="text"]');
            if (focusEl) focusEl.focus();
            return;
          }
          const r = S.addReview({ refType: ref[0], refId: ref[1], rating: rating, text: text });
          if (!r.ok) { if (r.field) setErr(r.field, r.error); else U.toast(r.error, { type: 'error' }); return; }
          U.toast('Ulasan terkirim. Terima kasih sudah berbagi pengalaman!'); BL.app.refreshShell(); rerender();
        });
      });
    }
  };
})();
