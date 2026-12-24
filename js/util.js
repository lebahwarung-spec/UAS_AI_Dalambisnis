/* BrickLoop — utilitas umum (format, keamanan, ikon, art, toast, modal) */
(function () {
  'use strict';
  const BL = (window.BL = window.BL || {});

  /* ---------- Escape ---------- */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- Format ---------- */
  const idrFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
  function fmtIDR(n) { return 'Rp' + idrFmt.format(Math.round(Number(n) || 0)); }
  function fmtNum(n) { return idrFmt.format(Number(n) || 0); }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function fmtDate(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return '-';
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function fmtDateTime(iso) {
    if (!iso) return '-';
    const d = new Date(iso);
    if (isNaN(d)) return '-';
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return fmtDate(iso) + ', ' + hh + '.' + mm;
  }
  function timeAgo(iso) {
    const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 60) return 'baru saja';
    if (s < 3600) return Math.floor(s / 60) + ' menit lalu';
    if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' hari lalu';
    return fmtDate(iso);
  }
  function addDays(base, n) {
    const d = base instanceof Date ? new Date(base.getTime()) : new Date(base);
    d.setDate(d.getDate() + n);
    return d;
  }
  function daysAgo(n) { return addDays(new Date(), -n).toISOString(); }
  function daysAhead(n) { return addDays(new Date(), n).toISOString(); }
  function dateInput(offset) { return addDays(new Date(), offset || 0).toISOString().slice(0, 10); }
  function daysBetween(a, b) {
    const d1 = new Date(a + 'T00:00:00'); const d2 = new Date(b + 'T00:00:00');
    return Math.round((d2 - d1) / 86400000);
  }

  /* ---------- ID ---------- */
  let counter = 0;
  function uid(prefix) {
    counter = (counter + 1) % 1296;
    return (prefix || 'id') + '_' + Date.now().toString(36) + counter.toString(36).padStart(2, '0') + Math.floor(Math.random() * 46656).toString(36);
  }
  function code(prefix) {
    return (prefix || 'BL') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase() + Math.floor(Math.random() * 90 + 10);
  }

  /* ---------- SHA-256 sinkron (untuk hash kata sandi demo di localStorage) ---------- */
  /* SHA-256 standar (FIPS 180-4) atas byte UTF-8. Versi ringkas sebelumnya
     memakai trik rolling yang salah (`hash[7]` menggantikan `w[i-7]`) dan
     memutasi cache, jadi digest tidak cocok dengan SHA-256 sebenarnya. */
  function sha256(input) {
    const s = String(input);
    const bytes = [];
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        const c2 = s.charCodeAt(++i);
        const cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else { bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const hi = Math.floor(bitLen / 0x100000000);
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Array(64);
    for (let off = 0; off < bytes.length; off += 64) {
      for (let i = 0; i < 16; i++) {
        w[i] = ((bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3]) >>> 0;
      }
      for (let i = 16; i < 64; i++) {
        const x = w[i - 15], y = w[i - 2];
        const s0 = (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) >>> 0;
        const s1 = (rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ (~e & g)) >>> 0;
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(function (x) { return ('00000000' + x.toString(16)).slice(-8); }).join('');
  }
  function makeSalt() { return Math.random().toString(36).slice(2, 12); }
  function hashPassword(pw, salt) { return sha256(salt + ':' + pw + ':brickloop'); }

  /* ---------- Query hash ---------- */
  function parseHash() {
    const raw = (location.hash || '#/').replace(/^#/, '');
    const qi = raw.indexOf('?');
    const path = (qi >= 0 ? raw.slice(0, qi) : raw) || '/';
    const query = {};
    if (qi >= 0) {
      new URLSearchParams(raw.slice(qi + 1)).forEach(function (v, k) { query[k] = v; });
    }
    return { path: path, query: query };
  }
  function buildHash(path, query) {
    const p = new URLSearchParams();
    Object.keys(query || {}).forEach(function (k) {
      const v = query[k];
      if (v !== '' && v != null && v !== false) p.set(k, v);
    });
    const s = p.toString();
    return '#' + path + (s ? '?' + s : '');
  }
  function go(path, query) { location.hash = buildHash(path, query).slice(1); }

  function debounce(fn, ms) {
    let t; return function () { const a = arguments; const c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  }

  /* ---------- Ikon SVG (gaya linear 24px) ---------- */
  const PATHS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2.5 3.5h2.8l2.4 11.2a1.8 1.8 0 0 0 1.8 1.4h8.7a1.8 1.8 0 0 0 1.8-1.4L21.5 7H6"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    chevronRight: '<path d="m9 5 7 7-7 7"/>',
    chevronDown: '<path d="m5 9 7 7 7-7"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.3 7.5 9.5 4.3-1.2 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    box: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
    swap: '<path d="M7 4 3 8l4 4"/><path d="M3 8h14a4 4 0 0 1 0 8h-1"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7a4 4 0 0 1-4-4"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    gift: '<rect x="3.5" y="8" width="17" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13"/><path d="M12 8C10 8 7.5 7.4 7.5 5.4A2.4 2.4 0 0 1 12 4a2.4 2.4 0 0 1 4.5 1.4C16.5 7.4 14 8 12 8Z"/>',
    wrench: '<path d="M14.7 6.3a4.5 4.5 0 0 0 5.6 5.6L21 13l-8 8-3-3 8-8"/><path d="M9.5 11.5 3 5V3h2l6.5 6.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l.8 13h9.4l.8-13"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    truck: '<path d="M2.5 6h11v10h-11zM13.5 9.5h4l3.5 3.5V16h-7.5"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/>',
    alert: '<path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4.5M12 17.2v.3"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8v.3"/>',
    logout: '<path d="M10 4H4v16h6M14 8l4 4-4 4M18 12H9"/>',
    home: '<path d="m3 11 9-8 9 8"/><path d="M5.5 9.5V20h13V9.5"/>',
    flag: '<path d="M5 21V4M5 4h11l-1.5 4L16 12H5"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="m5.5 5.5 13 13"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    arrowLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    leaf: '<path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16Z"/><path d="M4 20 14 10"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.5-4L4 9M4 5v4h4M4 13a8 8 0 0 0 14.5 4L20 15M20 19v-4h-4"/>',
    sparkle: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
    message: '<path d="M4 5h16v11H9l-5 4V5Z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    map: '<path d="M9 4 3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5 9 4Z"/><path d="M9 4v13M15 6.5v13"/>',
    locate: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
    instagram: ''
  };
  function icon(name, size, cls) {
    const p = PATHS[name] || PATHS.info;
    const s = size || 20;
    return '<svg class="icon ' + (cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
  }

  /* ---------- Art set (ilustrasi vektor pengganti foto) ---------- */
  const THEME_PALETTE = {
    'Star Wars': ['#1D2939', '#475467', '#98A2B3', '#FFC83D', '#3B4BA8', '#FFFFFF'],
    'Icons': ['#0B4F4A', '#17875A', '#8FD3B6', '#F4F6FA', '#FFC83D', '#57B7F5'],
    'Ideas': ['#1F4FE0', '#57B7F5', '#FFC83D', '#E0422E', '#FFFFFF', '#14328F'],
    'Creator': ['#E0422E', '#FFC83D', '#1F4FE0', '#17875A', '#FFFFFF', '#F4A261'],
    'Technic': ['#101828', '#1F4FE0', '#FFC83D', '#E0422E', '#98A2B3', '#FFFFFF'],
    'City': ['#1F4FE0', '#57B7F5', '#FFC83D', '#17875A', '#FFFFFF', '#F4A261'],
    'Marvel': ['#B91C1C', '#E0422E', '#1D4ED8', '#FFC83D', '#FFFFFF', '#1D2939'],
    'DC': ['#1D2939', '#FFC83D', '#475467', '#E0422E', '#F4F6FA', '#57B7F5']
  };
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function brickShape(x, y, w, h, fill, rx) {
    const studs = Math.max(1, Math.floor(w / 34));
    const sw = Math.min(20, w / studs - 8);
    let out = '<rect x="' + x + '" y="' + (y + 8) + '" width="' + w + '" height="' + (h - 8) + '" rx="' + (rx == null ? 5 : rx) + '" fill="' + fill + '"/>';
    for (let i = 0; i < studs; i++) {
      const cx = x + (w / studs) * (i + 0.5) - sw / 2;
      out += '<rect x="' + cx.toFixed(1) + '" y="' + y + '" width="' + sw.toFixed(1) + '" height="10" rx="2.5" fill="' + fill + '" opacity="0.92"/>';
    }
    return out;
  }
  function brickArt(set, opts) {
    opts = opts || {};
    const pal = THEME_PALETTE[set.theme] || THEME_PALETTE['City'];
    const seed = hashStr(String(set.number || set.id || 'brick'));
    const W = 400, H = 300, U = 48, BH = 30, GAP = 6;
    let rnd = seed;
    function next() { rnd = (Math.imul(rnd, 1664525) + 1013904223) >>> 0; return rnd / 4294967296; }
    let art = '<svg class="art-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustrasi set ' + esc(set.number + ' ' + set.name) + '">';
    art += '<rect width="' + W + '" height="' + H + '" fill="#E8EDF7"/>';
    // Bentuk latar besar
    art += '<circle cx="' + (300 + (seed % 40)) + '" cy="' + (70 + (seed % 30)) + '" r="118" fill="' + pal[0] + '" opacity="0.14"/>';
    art += '<rect x="-20" y="' + (210 + (seed % 20)) + '" width="460" height="120" fill="' + pal[0] + '" opacity="0.08" transform="rotate(-6 200 250)"/>';
    const cols = 8, rows = 6, startX = 24, startY = 8;
    for (let r = 0; r < rows; r++) {
      let c = 0;
      while (c < cols) {
        const span = Math.min(cols - c, 1 + Math.floor(next() * 3));
        const color = pal[Math.floor(next() * pal.length)];
        const x = startX + c * (U + GAP) / 1.0 * 0.86;
        const y = startY + r * (BH + 10);
        const w = span * 46 - 6;
        if (next() > 0.12) art += brickShape(x, y, w, BH, color);
        c += span;
      }
    }
    // Stiker nomor set
    const label = String(set.number || '');
    const chipW = 34 + label.length * 15;
    art += '<g transform="translate(20 242)">';
    art += '<rect x="0" y="0" width="' + chipW + '" height="38" rx="10" fill="#FFFFFF"/>';
    art += '<rect x="0" y="0" width="' + chipW + '" height="38" rx="10" fill="none" stroke="#101828" stroke-width="2"/>';
    art += '<text x="' + chipW / 2 + '" y="26" text-anchor="middle" font-family="Bricolage Grotesque, Plus Jakarta Sans, sans-serif" font-weight="800" font-size="19" fill="#101828">' + esc(label) + '</text>';
    art += '</g>';
    art += '</svg>';
    return art;
  }
  function mediaFor(listing, set) {
    if (listing && listing.photos && listing.photos.length) {
      return '<img class="art-img art-img--upload" src="' + esc(listing.photos[0]) + '" alt="Foto ' + esc((set && set.name) || listing.title || 'listing') + '" loading="lazy">';
    }
    if (set && set.photo) {
      return '<img class="art-img art-img--stock" src="' + esc(set.photo) + '" alt="Foto set ' + esc((set.name || '') + (set.number ? ' (' + set.number + ')' : '')) + '" loading="lazy">';
    }
    return brickArt(set || { number: listing && listing.setId || 'BL', name: listing && listing.title || 'BrickLoop', theme: listing && listing.theme || 'City' });
  }

  /* ---------- Lokasi & peta (rekomendasi berbasis geolocation) ---------- */
  function geoDistanceKm(a, b) {
    if (!a || !b) return Infinity;
    const R = 6371;
    const toRad = function (d) { return d * Math.PI / 180; };
    const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    const s = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  function listingCoords(listing) {
    const city = (listing && listing.city) || 'Denpasar';
    const base = (BL.CITY_COORDS && BL.CITY_COORDS[city]) || (BL.CITY_COORDS && BL.CITY_COORDS['Denpasar']) || { lat: -8.6705, lng: 115.2126 };
    const h = hashStr(String((listing && listing.id) || 'x'));
    const dLat = (((h % 401) - 200) / 200) * 0.022;
    const dLng = ((((h >>> 9) % 401) - 200) / 200) * 0.022;
    return { lat: Math.round((base.lat + dLat) * 1e5) / 1e5, lng: Math.round((base.lng + dLng) * 1e5) / 1e5 };
  }
  function formatKm(km) {
    if (km == null || !isFinite(km)) return '-';
    if (km < 1) return Math.max(10, Math.round(km * 1000 / 10) * 10) + ' m';
    return (km < 10 ? km.toFixed(1) : String(Math.round(km))).replace('.', ',') + ' km';
  }
  function nearestCityName(lat, lng) {
    let best = 'Denpasar', bestD = Infinity;
    Object.keys(BL.CITY_COORDS || {}).forEach(function (name) {
      const c = BL.CITY_COORDS[name];
      const d = geoDistanceKm({ lat: lat, lng: lng }, c);
      if (d < bestD) { bestD = d; best = name; }
    });
    return best;
  }
  function cityCoords(city) {
    return (BL.CITY_COORDS && (BL.CITY_COORDS[city] || BL.CITY_COORDS['Denpasar'])) || { lat: -8.6705, lng: 115.2126 };
  }

  /* ---------- Toast ---------- */
  function toast(message, opts) {
    opts = opts || {};
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast toast--' + (opts.type || 'success');
    el.setAttribute('role', opts.type === 'error' ? 'alert' : 'status');
    el.innerHTML = '<span class="toast-icon">' + icon(opts.type === 'error' ? 'alert' : opts.type === 'info' ? 'info' : 'check', 18) + '</span>' +
      '<span class="toast-msg">' + esc(message) + '</span>' +
      (opts.actionLabel ? '<button type="button" class="toast-action">' + esc(opts.actionLabel) + '</button>' : '') +
      '<button type="button" class="toast-close" aria-label="Tutup notifikasi">' + icon('x', 16) + '</button>';
    region.appendChild(el);
    const remove = function () { el.classList.add('is-leaving'); setTimeout(function () { el.remove(); }, 180); };
    el.querySelector('.toast-close').addEventListener('click', remove);
    if (opts.actionLabel && typeof opts.onAction === 'function') {
      el.querySelector('.toast-action').addEventListener('click', function () { opts.onAction(); remove(); });
    }
    if (opts.type !== 'error') setTimeout(remove, opts.duration || 5000);
  }

  /* ---------- Modal ---------- */
  let modalState = null;
  function openModal(cfg) {
    closeModal(true);
    const root = document.getElementById('modal-root');
    if (!root) return;
    const prevFocus = document.activeElement;
    const wrap = document.createElement('div');
    wrap.className = 'modal-backdrop';
    wrap.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
      '<div class="modal-head"><h2 class="modal-title" id="modal-title">' + esc(cfg.title || '') + '</h2>' +
      '<button type="button" class="btn-icon modal-x" aria-label="Tutup dialog">' + icon('x', 18) + '</button></div>' +
      '<div class="modal-body">' + (cfg.body || '') + '</div>' +
      '<div class="modal-foot">' + (cfg.footer || '') + '</div></div>';
    root.appendChild(wrap);
    modalState = { wrap: wrap, prevFocus: prevFocus, onClose: cfg.onClose };
    document.body.classList.add('modal-open');
    const modal = wrap.querySelector('.modal');
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap && cfg.dismissible !== false) closeModal(); });
    wrap.querySelector('.modal-x').addEventListener('click', function () { closeModal(); });
    wrap.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      if (e.key === 'Tab') {
        const f = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    const auto = modal.querySelector('[autofocus]') || modal.querySelector('.modal-foot .btn-primary, .modal-foot .btn-danger') || modal;
    setTimeout(function () { try { auto.focus(); } catch (e) { /* noop */ } }, 20);
    if (typeof cfg.onMount === 'function') cfg.onMount(wrap);
  }
  function closeModal(silent) {
    if (!modalState) return;
    const st = modalState; modalState = null;
    if (st.wrap && st.wrap.parentNode) st.wrap.parentNode.removeChild(st.wrap);
    document.body.classList.remove('modal-open');
    if (typeof st.onClose === 'function' && !silent) st.onClose();
    if (st.prevFocus && !silent && document.contains(st.prevFocus)) { try { st.prevFocus.focus(); } catch (e) { /* noop */ } }
  }
  function confirmDialog(cfg) {
    return new Promise(function (resolve) {
      let done = false;
      function finish(v) { if (done) return; done = true; closeModal(); resolve(v); }
      openModal({
        title: cfg.title,
        body: '<p class="modal-text">' + (cfg.html || esc(cfg.message || '')) + '</p>',
        footer: '<button type="button" class="btn btn-secondary" data-act="cancel">' + esc(cfg.cancelLabel || 'Batal') + '</button>' +
          '<button type="button" class="btn ' + (cfg.danger ? 'btn-danger' : 'btn-primary') + '" data-act="ok">' + esc(cfg.confirmLabel || 'Lanjutkan') + '</button>',
        dismissible: true,
        onClose: function () { if (!done) { done = true; resolve(false); } },
        onMount: function (wrap) {
          wrap.querySelector('[data-act="cancel"]').addEventListener('click', function () { finish(false); });
          wrap.querySelector('[data-act="ok"]').addEventListener('click', function () { finish(true); });
          const c = wrap.querySelector('[data-act="cancel"]'); if (c) c.focus();
        }
      });
    });
  }

  function param(name) { const r = parseHash().query; return r[name] || ''; }

  BL.util = {
    esc: esc, fmtIDR: fmtIDR, fmtNum: fmtNum, fmtDate: fmtDate, fmtDateTime: fmtDateTime, timeAgo: timeAgo,
    addDays: addDays, daysAgo: daysAgo, daysAhead: daysAhead, dateInput: dateInput, daysBetween: daysBetween,
    uid: uid, code: code, sha256: sha256, makeSalt: makeSalt, hashPassword: hashPassword,
    parseHash: parseHash, buildHash: buildHash, go: go, debounce: debounce, icon: icon,
    brickArt: brickArt, mediaFor: mediaFor, toast: toast, openModal: openModal, closeModal: closeModal,
    confirmDialog: confirmDialog, param: param, hashStr: hashStr,
    geoDistanceKm: geoDistanceKm, listingCoords: listingCoords, formatKm: formatKm, nearestCityName: nearestCityName, cityCoords: cityCoords
  };
})();
