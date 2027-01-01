// Tutup Buku 2026: aplikasi anggota.
var S = { auth: 'masuk', token: getToken(), st: null, view: 'login', sec: 0, qi: 0, daily: null, draft: {}, busy: false, test: null };
var $app = document.getElementById('app'), $layer = document.getElementById('layer');

function jktHour() { return Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Jakarta' }).format(new Date())) % 24; }
function toast(m) { $layer.innerHTML = '<div class="toast" role="status">' + esc(m) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $layer.innerHTML = ''; }, 2600); }
function pts(q) { return q[1] === 'c' ? 5 : 2; }
function valid(q, v) { v = (v || '').trim(); return q[1] === 'c' ? v.length >= 30 : v.length > 0; }
function done(i) { return S.st && S.st.score.sections_done.indexOf(i) >= 0; }
function unlocked() { return done(0) && done(1); }
function go(view, extra) { Object.assign(S, extra || {}, { view: view }); render(); window.scrollTo(0, 0); }

function load() {
  if (!S.token) return go('login');
  return rpc('get_state', { p_token: S.token }).then(function (st) { S.st = st; if (S.view === 'login') S.view = 'home'; render(); })
    .catch(function (e) { setToken(null); S.token = null; go('login'); toast(e.message); });
}

/* ---------- Login ---------- */
function vLogin() {
  return '<div class="scr" style="padding-top:56px;gap:20px">' +
    '<div style="width:76px;height:76px;border-radius:24px;background:#C94A28;box-shadow:0 6px 0 #8F3015;display:flex;align-items:center;justify-content:center"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFF6EA" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"/></svg></div>' +
    '<div><div class="f" style="font-size:22px;font-weight:700;color:#8E88B0"><s>2026</s> <span style="color:#C94A28">→ 2027</span></div>' +
    '<div style="margin-top:4px;font-size:14px;font-weight:800;color:#C94A28">Tahun 44S, Tahun Penyelesaian Penciptaan Baru</div>' +
    '<h1 style="margin:6px 0 8px;font-size:40px;line-height:1.05">Tutup Buku 2026</h1>' +
    '<p class="muted" style="margin:0;font-size:16px;line-height:1.5">Update tahun ini, kenalan lebih dekat, dan harapan buat 2027. Jawabanmu tersimpan otomatis, jadi bisa dicicil kapan aja sampai 15 Januari 2027.</p></div>' +
    '<div style="display:flex;background:#EDE0CF;border-radius:16px;padding:4px;gap:4px">' +
    ['masuk', 'daftar'].map(function (m) { var on = S.auth === m; return '<button class="btn" data-act="auth" data-m="' + m + '" style="flex:1;height:44px;border-radius:12px;font:800 15px Nunito,sans-serif;background:' + (on ? '#fff' : 'transparent') + ';box-shadow:' + (on ? '0 2px 0 #D8C8B3' : 'none') + '">' + (m === 'masuk' ? 'Masuk' : 'Daftar baru') + '</button>'; }).join('') + '</div>' +
    (S.auth === 'daftar' ?
    '<form id="loginForm" style="display:flex;flex-direction:column;gap:16px">' +
    '<div class="field"><label for="nm">Nama kamu</label><input id="nm" class="input" autocomplete="name" placeholder="Nama panggilan + nama belakang" required><span class="small muted">Nama ini yang nanti dipakai untuk masuk.</span></div>' +
    '<div class="field"><label for="iv">Kode masuk komsel</label><input id="iv" class="input" autocapitalize="characters" placeholder="Dari grup komsel" required></div>' +
    '<div class="field"><label for="p1">Buat PIN (4–6 angka)</label><input id="p1" class="input" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></div>' +
    '<div class="field"><label for="p2">Ulangi PIN</label><input id="p2" class="input" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required><span class="small muted">Ingat PIN-mu ya. Kalau lupa, hubungi Natasya.</span></div>' +
    '<button class="btn primary" type="submit">Daftar dan mulai</button></form>'
    :
    '<form id="loginForm" style="display:flex;flex-direction:column;gap:18px">' +
    '<div class="field"><label for="nm">Nama kamu</label><input id="nm" class="input" autocomplete="username" placeholder="Nama yang kamu pakai waktu daftar" required></div>' +
    '<div class="field"><label for="cd">PIN</label><input id="cd" class="input" type="password" inputmode="numeric" autocomplete="current-password" required>' +
    '<span class="small muted">Belum punya akun? Pilih Daftar baru di atas.</span></div>' +
    '<button class="btn primary" type="submit">Masuk</button></form>') + '</div>';
}
function doLogin(e) {
  e.preventDefault(); if (S.busy) return;
  var call;
  if (S.auth === 'daftar') {
    var p1 = document.getElementById('p1').value, p2 = document.getElementById('p2').value;
    if (!/^[0-9]{4,6}$/.test(p1)) return toast('PIN harus 4 sampai 6 angka');
    if (p1 !== p2) return toast('PIN yang diulang belum sama');
    call = rpc('register', { p_name: document.getElementById('nm').value, p_invite: document.getElementById('iv').value, p_pin: p1 });
  } else call = rpc('login', { p_name: document.getElementById('nm').value, p_code: document.getElementById('cd').value });
  S.busy = true;
  call
    .then(function (r) { S.token = r.token; setToken(r.token); S.view = 'home'; return load(); })
    .catch(function (e) { toast(e.message); }).then(function () { S.busy = false; });
}

/* ---------- Beranda ---------- */
function vHome() {
  var st = S.st, sc = st.score, h = jktHour();
  var cards = SECS.map(function (s, i) {
    var d = done(i), locked = i > 1 && !unlocked();
    var total = s.q.reduce(function (a, q) { return a + pts(q); }, 0);
    var answered = s.q.filter(function (q, qi) { return valid(q, st.answers['m' + i + '-' + qi]); }).length;
    var foot = locked ? 'Terkunci' : d ? 'Selesai' : answered ? answered + '/' + s.q.length + ' terisi' : s.req ? 'Wajib · +' + total : '+' + total + ' poin';
    return '<button class="btn sec-card" data-act="sec" data-i="' + i + '" aria-label="' + esc(s.t) + '" style="background:' + s.tint + ';border-color:' + s.edge + ';box-shadow:0 4px 0 ' + s.edge + ';opacity:' + (locked ? .62 : 1) + '">' +
      '<span class="dot" style="background:' + (d ? '#1F7A6E' : '#fff') + '">' + (d ? ICON.check : locked ? ICON.lock : (i + 1)) + '</span>' +
      '<span class="t">' + esc(s.short) + '</span><span class="ft" style="color:' + (s.req && !d && !locked ? '#8F3015' : '#5E516E') + '">' + foot + '</span></button>';
  }).join('');
  var sp = SPECIAL.map(function (s, i) {
    var kind = i === 0 ? 'refleksi' : 'syukur', open = h >= s.from && h < s.to, filled = !!st.today[kind];
    var bg = open ? (i === 0 ? '#2A1F3D' : '#F4B740') : '#EDE0CF', ink = open && i === 0 ? '#FFF6EA' : '#2A1F3D';
    return '<button class="btn sp-card" data-act="daily" data-kind="' + kind + '" style="background:' + bg + ';color:' + ink + ';box-shadow:0 5px 0 ' + (open ? (i === 0 ? '#150E20' : '#C48A16') : '#D8C8B3') + '">' +
      '<span class="chip" style="background:#FFF6EA;color:#2A1F3D;align-self:flex-start">' + (filled ? 'Sudah diisi hari ini' : open ? 'Terbuka' : 'Terkunci') + '</span>' +
      '<span class="f" style="font-size:19px;font-weight:700;line-height:1.1">' + esc(s.t) + '</span><span style="font-size:13px;line-height:1.35">' + esc(s.desc) + '</span><span style="font-size:12px;font-weight:800">' + esc(s.win) + '</span></button>';
  }).join('');
  var an = st.animal;
  return '<div class="scr">' +
    (st.open ? '' : '<div class="banner">Pengisian sudah ditutup. Terima kasih sudah ikut!</div>') +
    '<div class="hero"><div style="position:absolute;right:22px;top:64px">' + ICON.star + '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:15px;font-weight:800;color:#D9CFE6">Hai, ' + esc(st.name.split(' ')[0]) + '!</span><span class="chip" style="background:#F08A6B;color:#1E1A3A">Tutup 15 Jan 2027</span></div>' +
    '<div class="years"><s>2026</s><span aria-hidden="true">→</span><span style="color:#F4B740">2027</span></div>' +
    '<div style="margin-top:-4px;font-size:14px;font-weight:800;color:#F4B740;letter-spacing:.2px">Tahun 44S, Tahun Penyelesaian Penciptaan Baru</div>' +
    '<div><h1 style="margin:0;font-size:26px">Tutup Buku 2026</h1><p style="margin:4px 0 0;font-size:14px;line-height:1.45;color:#D9CFE6">Ceritain update kamu tahun ini, biar kita makin kenal, terus titipkan harapanmu buat 2027.</p></div>' +
    '<div class="scorebox"><div style="display:flex;justify-content:space-between;align-items:center"><div class="f" style="font-size:26px;font-weight:700">' + sc.points + '<span style="font-size:15px;color:#B9AECB"> / 100 poin</span></div>' +
    '<div class="f" style="background:#F4B740;color:#1E1A3A;border-radius:12px;padding:6px 10px;font-size:16px;font-weight:700">' + sc.kupon + ' kupon</div></div>' +
    '<div class="bar"><i style="width:' + Math.min(100, sc.points) + '%"></i></div>' +
    '<div style="font-size:12px;color:#D9CFE6">10 poin = 1 kupon · kartu selesai = +1 kupon · momen khusus = +1 kupon per hari · voucher GoPay Rp100.000 diundi</div></div></div>' +
    '<div style="display:flex;justify-content:space-between;align-items:baseline"><h2 style="margin:0;font-size:20px;font-weight:600">Buka kartumu</h2><span class="small muted" style="font-weight:700">' + sc.sections_done.length + ' / 8 selesai</span></div>' +
    '<div class="grid3">' + cards + '</div>' +
    '<button class="btn opt" data-act="mine" style="text-align:center;font-weight:800">Lihat semua jawabanku yang tersimpan</button>' +
    '<h2 style="margin:6px 0 0;font-size:20px;font-weight:600">Kamu Hewan Apa?</h2>' +
    '<button class="btn sp-card dark" data-act="test" style="box-shadow:0 5px 0 #0B0820;flex-direction:row;align-items:center;gap:14px">' +
    (an ? '<img src="' + CARD[an.main].img + '" alt="" style="width:64px;height:64px;border-radius:14px;object-fit:cover">' : '<span style="width:64px;height:64px;border-radius:14px;background:linear-gradient(135deg,#7A5A12,#FFE89A,#B8860B);flex-shrink:0"></span>') +
    '<span style="display:flex;flex-direction:column;gap:4px"><span class="f" style="font-size:19px;font-weight:700">' + (an ? 'Kamu ' + esc(A[an.main].n) : 'Buka kartu hewanmu') + '</span><span style="font-size:13px;color:#D9CFE6">' + (an ? 'Lihat lagi hasilmu atau ulang tesnya' : 'Tes seru 8 atau 20 soal, lihat sisi kuat dan cara akrab sama kamu') + '</span></span></button>' +
    '<button class="btn opt" data-act="gallery" style="text-align:center;font-weight:800">Lihat kartu hewan teman-teman</button>' +
    '<h2 style="margin:6px 0 0;font-size:20px;font-weight:600">Momen khusus</h2><div class="grid2">' + sp + '</div>' +
    '<button class="btn small muted" data-act="logout" style="background:none;margin-top:10px;text-decoration:underline">Keluar</button></div>';
}

/* ---------- Bagian pertanyaan ---------- */
function curQ() { return SECS[S.sec].q[S.qi]; }
function vSec() {
  var s = SECS[S.sec], q = curQ(), key = 'm' + S.sec + '-' + S.qi;
  var v = key in S.draft ? S.draft[key] : (S.st.answers[key] || '');
  var input;
  if (q[1] === 's') input = '<input id="ans" class="input" aria-label="Jawaban" placeholder="Tulis di sini" value="' + esc(v) + '">';
  else if (q[1] === 'd') input = '<input id="ans" type="date" class="input" aria-label="Tanggal lahir" value="' + esc(v) + '"><span class="small muted">Usia dihitung otomatis.</span>';
  else if (q[1] === 'c') input = '<textarea id="ans" class="input" aria-label="Jawaban" placeholder="Ceritain sedikit dan kasih contoh ya">' + esc(v) + '</textarea><span id="cnt" class="small" style="font-weight:700"></span>';
  else if (q[1] === 'm') { var sel = v ? v.split(', ') : []; input = '<div style="display:flex;flex-direction:column;gap:8px">' + q[2].map(function (o) { return '<button class="btn opt' + (sel.indexOf(o) >= 0 ? ' on' : '') + '" data-act="mopt" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div><span class="small muted">Ketuk lagi untuk membatalkan pilihan.</span>'; }
  else input = '<div style="display:flex;flex-direction:column;gap:8px">' + q[2].map(function (o) { return '<button class="btn opt' + (v === o ? ' on' : '') + '" data-act="opt" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div>';
  var last = S.qi === s.q.length - 1;
  return '<div class="scr"><div class="topbar"><button class="btn iconbtn" data-act="back" aria-label="Kembali">' + ICON.back + '</button>' +
    '<div style="flex:1;min-width:0"><div class="small muted" style="font-weight:800">BAGIAN ' + (S.sec + 1) + ' DARI 8</div><div class="f" style="font-size:18px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(s.t) + '</div></div>' +
    '<div style="position:relative"><div class="pill" id="pill">' + S.st.score.points + ' poin</div><div id="floatSlot"></div></div></div>' +
    '<div class="bar" style="background:#EDE0CF"><i style="width:' + Math.round((S.qi + 1) / s.q.length * 100) + '%;background:#1F7A6E"></i></div>' +
    '<div class="qcard"><div style="display:flex;justify-content:space-between"><span class="small" style="font-weight:800;color:#1F7A6E">PERTANYAAN ' + (S.qi + 1) + ' DARI ' + s.q.length + '</span><span class="small" style="font-weight:800;color:#8F3015">+' + pts(q) + ' poin</span></div>' +
    '<div class="qtext">' + esc(q[0]) + '</div>' + input +
    ((S.st.answers[key] || '').trim() ? '<span class="small" style="font-weight:800;color:#1F7A6E">✓ Tersimpan. Ubah jawabannya kalau mau, lalu tekan Lanjut.</span>' : '') + (s.note ? '<div class="note">' + esc(s.note) + '</div>' : '') + '</div>' +
    '<div style="flex:1"></div><button class="btn primary" data-act="next">' + (last ? 'Selesai' : 'Lanjut') + '</button>' +
    '<button class="btn small muted" data-act="skip" style="background:none;text-decoration:underline">Lewati dulu</button></div>';
}
function updCount() {
  var el = document.getElementById('cnt'), a = document.getElementById('ans'); if (!el || !a) return;
  var n = a.value.trim().length;
  el.textContent = n >= 30 ? 'Mantap, poin dihitung!' : n + ' / 30 karakter minimal';
  el.style.color = n >= 30 ? '#1F7A6E' : '#8F3015';
}
function saveCur() {
  var key = 'm' + S.sec + '-' + S.qi, q = curQ(), a = document.getElementById('ans');
  var v = a ? a.value : (S.draft[key] != null ? S.draft[key] : (S.st.answers[key] || ''));
  S.draft[key] = v;
  if ((S.st.answers[key] || '') === v) return Promise.resolve(0);
  var before = S.st.score.points;
  return rpc('save_answer', { p_token: S.token, p_qkey: key, p_value: v }).then(function (sc) {
    S.st.answers[key] = v; S.st.score = sc; delete S.draft[key]; return sc.points - before;
  });
}
function nextQ(skip) {
  if (S.busy) return;
  var s = SECS[S.sec], wasDone = done(S.sec), last = S.qi === s.q.length - 1;
  S.busy = true;
  var p = skip ? Promise.resolve(0) : saveCur();
  p.then(function (delta) {
    if (S.fromMine) { S.fromMine = false; go('mine'); toast('Tersimpan'); if (!wasDone && done(S.sec)) celebrate(); return; }
    if (last) {
      if (!wasDone && done(S.sec)) { go('home'); celebrate(); }
      else { go('home'); if (!done(S.sec)) toast('Tersimpan. Masih ada pertanyaan yang belum lengkap di bagian ini.'); }
    } else {
      S.qi++; render();
      if (delta > 0) { document.getElementById('floatSlot').innerHTML = '<div class="float">+' + delta + '</div>'; }
    }
  }).catch(function (e) { toast(e.message); }).then(function () { S.busy = false; });
}
function celebrate() {
  $layer.innerHTML = '<div class="overlay"><div class="modal" role="dialog" aria-label="Bagian selesai">' +
    '<div style="width:84px;height:84px;border-radius:50%;background:#F4B740;display:flex;align-items:center;justify-content:center;box-shadow:0 5px 0 #C48A16"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#2A1F3D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></div>' +
    '<div class="f" style="font-size:30px;font-weight:700">Bagian selesai!</div><div class="f" style="font-size:22px;font-weight:700;color:#C94A28">+1 kupon bonus</div>' +
    '<div class="muted" style="font-size:15px;line-height:1.5">Sekarang kamu punya ' + S.st.score.kupon + ' kupon undian. Jawabanmu sudah tersimpan.</div>' +
    '<button class="btn" data-act="closeLayer" style="margin-top:6px;height:54px;padding:0 28px;border-radius:18px;background:#1F7A6E;color:#fff;font:700 18px Fredoka,sans-serif;box-shadow:0 5px 0 #145248">Kembali ke beranda</button></div></div>';
}

/* ---------- Momen khusus ---------- */
function vDaily() {
  var i = S.daily === 'refleksi' ? 0 : 1, s = SPECIAL[i], q = s.q[S.qi], key = 'q' + S.qi;
  var v = S.draft[key] != null ? S.draft[key] : '';
  var cnt = S.st.together[S.daily] || 0, last = S.qi === s.q.length - 1;
  return '<div class="scr" style="background:' + (i === 0 ? '#EFE7F7' : '#FFF6EA') + '"><div class="topbar"><button class="btn iconbtn" data-act="back" aria-label="Kembali">' + ICON.back + '</button>' +
    '<div style="flex:1"><div class="small muted" style="font-weight:800">MOMEN KHUSUS</div><div class="f" style="font-size:18px;font-weight:700">' + esc(s.t) + '</div></div></div>' +
    '<div class="bar" style="background:#EDE0CF"><i style="width:' + Math.round((S.qi + 1) / s.q.length * 100) + '%;background:#1F7A6E"></i></div>' +
    (S.qi === 0 ? '<div class="intro"><div>' + esc(s.intro) + '</div><div style="font-weight:800;color:#F4B740;font-size:13px">' +
      (cnt ? cnt + ' teman lain juga sudah ' + (i === 0 ? 'refleksi malam ini' : 'bersyukur pagi ini') : 'Kamu yang pertama hari ini. Teman lain akan menyusul.') + '</div></div>' : '') +
    '<div class="qcard"><span class="small" style="font-weight:800;color:#1F7A6E">PERTANYAAN ' + (S.qi + 1) + ' DARI ' + s.q.length + '</span><div class="qtext">' + esc(q[0]) + '</div>' +
    (q[1] === 'c' ? '<textarea id="ans" class="input" aria-label="Jawaban" placeholder="Tulis dengan jujur, nggak perlu panjang">' + esc(v) + '</textarea>' : '<input id="ans" class="input" aria-label="Jawaban" value="' + esc(v) + '">') +
    '<div class="note">Hanya dibaca Natasya.</div></div><div style="flex:1"></div>' +
    '<button class="btn primary" data-act="dnext">' + (last ? 'Simpan' : 'Lanjut') + '</button></div>';
}
function dailyNext() {
  if (S.busy) return;
  var a = document.getElementById('ans'); S.draft['q' + S.qi] = a ? a.value : '';
  var s = SPECIAL[S.daily === 'refleksi' ? 0 : 1];
  if (S.qi < s.q.length - 1) { S.qi++; return render(); }
  var first = !S.st.today[S.daily], payload = {};
  s.q.forEach(function (q, qi) { payload[q[0]] = S.draft['q' + qi] || ''; });
  S.busy = true;
  rpc('save_daily', { p_token: S.token, p_kind: S.daily, p_answers: payload }).then(function (sc) {
    S.st.score = sc; S.st.today[S.daily] = payload; go('home');
    toast(first ? 'Tersimpan. +1 kupon untuk hari ini!' : 'Perubahanmu tersimpan.');
  }).catch(function (e) { toast(e.message); }).then(function () { S.busy = false; });
}

/* ---------- Tes hewan ---------- */
function vTest() {
  var t = S.test;
  if (t.step === 'intro') {
    return '<div class="scr dark" style="gap:18px"><div class="topbar"><button class="btn iconbtn" data-act="home" aria-label="Kembali" style="color:#FFF6EA">' + ICON.back + '</button><span class="small" style="font-weight:800;letter-spacing:2px;color:#F6D77A">TUTUP BUKU 2026</span></div>' +
      '<h1 style="margin:0;font-size:42px;line-height:1.05">Kamu Hewan Apa?</h1>' +
      '<p style="margin:0;font-size:16px;line-height:1.5;color:#D9CFE6">Jawab beberapa situasi sehari-hari, lalu buka kartu hewanmu. Di tiap soal, pilih satu atau dua jawaban: yang paling kamu banget, dan kalau ada, yang kedua.</p>' +
      (S.st.animal ? '<button class="btn" data-act="lastResult" style="background:none;color:#F6D77A;font-weight:800;text-decoration:underline">Lihat hasil terakhirku</button>' : '') +
      '<button class="btn" data-act="tstart" data-m="quick" style="text-align:left;border-radius:20px;padding:16px 18px;background:#FFF6EA;color:#1B1530;box-shadow:0 5px 0 #B9AECB"><div class="f" style="font-size:22px;font-weight:700">Intip Hewanmu</div><div style="font-size:14px;color:#4A3F5C">8 soal · kira-kira 3 menit · hewan utama</div></button>' +
      '<button class="btn" data-act="tstart" data-m="deep" style="text-align:left;border-radius:20px;padding:16px 18px;background:linear-gradient(135deg,#F6D77A,#E9A93A);color:#1B1530;box-shadow:0 5px 0 #9C7316"><div class="f" style="font-size:22px;font-weight:700">Kenali Hewanmu</div><div style="font-size:14px;color:#3B2A10">20 soal · kira-kira 8 menit · hewan utama dan jiwa kedua</div></button></div>';
  }
  if (t.step === 'q') {
    var N = t.mode === 'deep' ? Q.length : 8, q = Q[t.qi], p = t.picks[t.qi] || [];
    var opts = q[1].map(function (o, oi) {
      var r = p.indexOf(oi);
      return '<button class="btn topt' + (r >= 0 ? ' r' + r : '') + '" data-act="tpick" data-oi="' + oi + '"><span style="flex:1">' + esc(o[0]) + '</span>' +
        (r >= 0 ? '<span class="badge" style="background:' + (r === 0 ? '#F6D77A' : '#CFC6E6') + '">' + (r === 0 ? '1 · paling aku' : '2 · aku juga') + '</span>' : '') + '</button>';
    }).join('');
    return '<div class="scr dark"><div class="topbar"><button class="btn iconbtn" data-act="tback" aria-label="Kembali" style="color:#FFF6EA">' + ICON.back + '</button>' +
      '<div class="bar" style="flex:1;background:#2C2750"><i style="width:' + Math.round((t.qi + 1) / N * 100) + '%;background:#F6D77A"></i></div><span class="f" style="font-weight:700;color:#F6D77A">' + (t.qi + 1) + '/' + N + '</span></div>' +
      '<div class="f" style="font-size:24px;font-weight:600;line-height:1.25">' + esc(q[0]) + '</div>' +
      '<div style="font-size:13px;color:#CFC6E6">Ketuk sekali untuk "paling aku". Ketuk pilihan lain untuk "aku juga". Ketuk lagi untuk membatalkan.</div>' +
      '<div style="display:flex;flex-direction:column;gap:10px">' + opts + '</div><div style="flex:1"></div>' +
      '<button class="btn gold" data-act="tnext">' + (t.qi === N - 1 ? 'Buka kartuku' : 'Lanjut') + '</button></div>';
  }
  if (t.step === 'load') return '<div class="scr dark" style="align-items:center;justify-content:center;gap:22px"><div class="pulse" style="width:150px;height:210px;border-radius:16px;background:linear-gradient(135deg,#7A5A12,#FFE89A 30%,#B8860B 55%,#FFF3C4 78%,#8C6510);box-shadow:0 0 50px rgba(255,210,90,.6)"></div><div class="f" style="font-size:22px;font-weight:600">Membuka kartumu…</div></div>';
  var r = t.result, M = A[r.main], deep = t.mode === 'deep';
  var fb = ['Kena banget', 'Lumayan', 'Kurang kena'].map(function (l, i) { return '<button class="btn" data-act="tfb" data-i="' + i + '" style="flex:1;min-height:44px;border-radius:12px;border:2px solid ' + (t.fb === i ? '#9C7316' : '#E6D7C3') + ';background:' + (t.fb === i ? '#F6D77A' : '#fff') + ';font:800 13px Nunito,sans-serif;color:#1B1530">' + l + '</button>'; }).join('');
  return '<div class="scr dark"><div class="topbar"><button class="btn iconbtn" data-act="home" aria-label="Kembali ke beranda" style="color:#FFF6EA">' + ICON.back + '</button><span class="small" style="font-weight:800;letter-spacing:2px;color:#F6D77A">KARTU HEWANMU</span></div>' +
    cardHtml(r.main, t.reveal) +
    '<h2 style="margin:0;font-size:26px;line-height:1.2;text-align:center">' + (deep ? 'Kamu ' + esc(M.n) + ', dengan sedikit jiwa ' + esc(A[r.second].n) : 'Kamu ' + esc(M.n)) + '</h2>' +
    '<p style="margin:0;font-size:15px;line-height:1.6;color:#EDE6F7">' + esc(M.inti) + '</p>' +
    (deep ? '<p style="margin:0;font-size:15px;line-height:1.6;color:#F6D77A;font-weight:700">' + esc(r.bridge) + '</p><p style="margin:0;font-size:15px;line-height:1.6;color:#EDE6F7">' + esc(A[r.second].j) + '</p>' : '') +
    (r.trig.length ? '<div style="background:#2C2750;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px"><div class="f" style="font-size:17px;font-weight:600;color:#F6D77A">Dari jawabanmu</div>' + r.trig.map(function (x) { return '<p style="margin:0;font-size:15px;line-height:1.55">' + esc(x) + '</p>'; }).join('') + '</div>' : '') +
    '<div class="box" style="background:#1F3A34"><b style="color:#9FE3CC">Kekuatan</b>' + esc(M.k) + '</div>' +
    '<div class="box" style="background:#3A2434"><b style="color:#FFB3C4">Pergumulan</b>' + esc(M.g) + '</div>' +
    '<div class="box" style="background:#3A3220"><b style="color:#F6D77A">Tips akrab sama dia</b>' + esc(M.t) + '</div>' +
    '<button class="btn opt" data-act="gallery" style="text-align:center;font-weight:800">Lihat kartu hewan teman-teman</button>' +
    (deep ? '' : '<button class="btn gold" data-act="tstart" data-m="deep" style="height:auto;padding:14px;font-size:17px">Mau tahu jiwa keduamu? Coba Kenali Hewanmu</button>') +
    '<p style="margin:0;font-size:14px;line-height:1.55;color:#CFC6E6;text-align:center">Setiap hewan punya tempatnya sendiri, dan nggak ada yang lebih baik dari yang lain. Kamu dibuat unik, dan kami senang bisa kenal kamu lebih dekat.</p>' +
    '<form id="fbForm" style="background:#FFF6EA;color:#1B1530;border-radius:20px;padding:16px;display:flex;flex-direction:column;gap:10px">' +
    '<div class="f" style="font-size:18px;font-weight:700">Seberapa kena hasil ini buat kamu?</div><div style="display:flex;gap:6px">' + fb + '</div>' +
    '<label for="fb1" style="font-size:14px;font-weight:800">Bagian mana yang paling "kok tahu ya?"</label><input id="fb1" class="input" value="' + esc(t.fb1 || '') + '" placeholder="Tulis singkat">' +
    '<label for="fb2" style="font-size:14px;font-weight:800">Ada yang kurang tepat? Ceritain sedikit</label><textarea id="fb2" class="input" style="height:90px" placeholder="Boleh dikosongkan">' + esc(t.fb2 || '') + '</textarea>' +
    '<button class="btn primary" type="submit" style="height:50px;font-size:18px">Kirim feedback</button></form></div>';
}
function startTest(m) { S.test = { step: 'q', mode: m, qi: 0, picks: Q.map(function () { return []; }), fb: -1 }; render(); window.scrollTo(0, 0); }
function finishTest() {
  var t = S.test; t.step = 'load'; render();
  var r = animalResult(t.picks, t.mode === 'deep');
  rpc('save_animal', { p_token: S.token, p_mode: t.mode, p_main: r.main, p_second: r.second, p_picks: t.picks, p_feedback: {} })
    .then(function () { S.st.animal = { mode: t.mode, main: r.main, second: r.second, picks: t.picks }; })
    .catch(function (e) { toast(e.message); });
  setTimeout(function () { t.result = r; t.reveal = true; t.step = 'res'; render(); window.scrollTo(0, 0); }, 1600);
}
function sendFeedback(e) {
  e.preventDefault(); var t = S.test;
  t.fb1 = document.getElementById('fb1').value; t.fb2 = document.getElementById('fb2').value;
  var fb = { rating: ['Kena banget', 'Lumayan', 'Kurang kena'][t.fb] || '', best: t.fb1, wrong: t.fb2 };
  rpc('save_animal', { p_token: S.token, p_mode: t.mode, p_main: t.result.main, p_second: t.result.second, p_picks: t.picks, p_feedback: fb })
    .then(function () { toast('Terima kasih, feedback-mu tersimpan!'); }).catch(function (e) { toast(e.message); });
}

/* ---------- Jawabanku ---------- */
function vMine() {
  var st = S.st, out = SECS.map(function (s, si) {
    var rows = s.q.map(function (q, qi) {
      var v = (st.answers['m' + si + '-' + qi] || '').trim(), ok = valid(q, v);
      return '<button class="btn" data-act="edit" data-s="' + si + '" data-q="' + qi + '" style="text-align:left;width:100%;background:none;padding:10px 0;border-bottom:1px dashed #EDE0CF;display:flex;gap:10px;align-items:flex-start">' +
        '<span style="flex:1"><span class="small muted" style="display:block;font-weight:700">' + esc(q[0]) + '</span>' +
        '<span style="display:block;font-size:15px;line-height:1.45;margin-top:2px;color:' + (v ? '#2A1F3D' : '#B3A99A') + '">' + (v ? esc(v) : 'Belum diisi') + '</span>' +
        (v && !ok ? '<span class="small" style="color:#8F3015;font-weight:700">Tambah sedikit lagi biar poinnya dihitung (min. 30 karakter)</span>' : '') + '</span>' +
        '<span class="small" style="color:#C94A28;font-weight:800;white-space:nowrap">Ubah</span></button>';
    }).join('');
    var locked = si > 1 && !unlocked();
    return '<details class="qcard" style="padding:14px 16px"' + (si < 2 ? ' open' : '') + '><summary class="f" style="font-size:17px;font-weight:600;cursor:pointer">' + (si + 1) + '. ' + esc(s.t) + (done(si) ? ' ✓' : '') + '</summary>' +
      (locked ? '<p class="small muted">Terbuka setelah Bagian 1 dan 2 lengkap.</p>' : rows) + '</details>';
  }).join('');
  var daily = ['refleksi', 'syukur'].map(function (k, i) {
    var t = st.today[k]; if (!t) return '';
    return '<details class="qcard" style="padding:14px 16px"><summary class="f" style="font-size:17px;font-weight:600">' + esc(SPECIAL[i].t) + ' hari ini ✓</summary>' +
      Object.keys(t).map(function (q) { return '<div class="qa"><div>' + esc(q) + '</div><div>' + esc(t[q] || '-') + '</div></div>'; }).join('') + '</details>';
  }).join('');
  var an = st.animal;
  return '<div class="scr"><div class="topbar"><button class="btn iconbtn" data-act="home" aria-label="Kembali">' + ICON.back + '</button><div class="f" style="font-size:20px;font-weight:700">Jawabanku</div></div>' +
    '<p class="muted" style="margin:0;font-size:14px;line-height:1.5">Semua yang ada di sini sudah tersimpan. Ketuk pertanyaan mana saja untuk mengubah jawabannya.</p>' +
    '<div class="qcard" style="padding:14px 16px;flex-direction:row;justify-content:space-around;text-align:center">' +
    '<div><div class="f" style="font-size:26px;font-weight:700">' + st.score.points + '</div><div class="small muted" style="font-weight:700">poin</div></div>' +
    '<div><div class="f" style="font-size:26px;font-weight:700">' + st.score.sections_done.length + '/8</div><div class="small muted" style="font-weight:700">bagian</div></div>' +
    '<div><div class="f" style="font-size:26px;font-weight:700;color:#C94A28">' + st.score.kupon + '</div><div class="small muted" style="font-weight:700">kupon</div></div></div>' +
    out + daily +
    (an ? '<button class="btn qcard" data-act="lastResultHome" style="padding:14px 16px;flex-direction:row;align-items:center;gap:12px;text-align:left"><img src="' + CARD[an.main].img + '" alt="" style="width:56px;height:56px;border-radius:12px;object-fit:cover"><span><span class="f" style="display:block;font-size:17px;font-weight:600">Kartu hewanku: ' + esc(A[an.main].n) + '</span><span class="small muted">Ketuk untuk lihat hasil lengkap</span></span></button>' : '') + '</div>';
}

/* ---------- Galeri kartu teman ---------- */
function vGallery() {
  var g = S.gallery, back = '<div class="topbar"><button class="btn iconbtn" data-act="' + (g && g.pick != null ? 'gback' : 'home') + '" aria-label="Kembali" style="color:#FFF6EA">' + ICON.back + '</button><span class="small" style="font-weight:800;letter-spacing:2px;color:#F6D77A">KARTU TEMAN-TEMAN</span></div>';
  if (!g || !g.list) return '<div class="scr dark">' + back + '<p style="color:#D9CFE6">Memuat kartu…</p></div>';
  if (g.pick != null) {
    var f = g.list[g.pick], M = A[f.main];
    return '<div class="scr dark">' + back + cardHtml(f.main, true) +
      '<h2 style="margin:0;font-size:26px;text-align:center">' + esc(f.name) + (f.me ? ' (kamu)' : '') + '</h2>' +
      '<p style="margin:-8px 0 0;text-align:center;color:#F6D77A;font-weight:800">' + esc(M.n) + (f.second ? ', dengan sedikit jiwa ' + esc(A[f.second].n) : '') + '</p>' +
      '<div class="box" style="background:#1F3A34"><b style="color:#9FE3CC">Kekuatan</b>' + esc(M.k) + '</div>' +
      '<div class="box" style="background:#3A3220"><b style="color:#F6D77A">Tips akrab sama dia</b>' + esc(M.t) + '</div>' +
      (f.second ? '<div class="box" style="background:#2C2750"><b style="color:#CFC6E6">Tips akrab dari sisi ' + esc(A[f.second].n) + '-nya</b>' + esc(A[f.second].t) + '</div>' : '') + '</div>';
  }
  var tiles = g.list.map(function (f, i) {
    var d = CARD[f.main];
    return '<button class="btn" data-act="gpick" data-i="' + i + '" style="text-align:left;border-radius:18px;padding:6px;background:' + d.metal + ';box-shadow:0 0 18px ' + d.glow + '">' +
      '<span style="display:block;border-radius:13px;overflow:hidden;background:' + d.bg + '"><img src="' + d.img + '" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;display:block">' +
      '<span style="display:block;padding:8px 10px;color:#fff"><span class="f" style="display:block;font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(f.name) + (f.me ? ' (kamu)' : '') + '</span>' +
      '<span style="font-size:12px;font-weight:800;color:' + d.ink + '">' + esc(A[f.main].n) + (f.second ? ' · jiwa ' + esc(A[f.second].n) : '') + '</span></span></span></button>';
  }).join('');
  return '<div class="scr dark">' + back +
    '<h1 style="margin:0;font-size:30px">Kartu hewan teman-teman</h1><p style="margin:0;color:#D9CFE6;font-size:14px;line-height:1.5">Yang terlihat cuma nama dan hewannya. Jawaban tiap orang tetap pribadi.</p>' +
    (g.list.length ? '<div class="grid2">' + tiles + '</div>' : '<p style="color:#D9CFE6">Belum ada yang buka kartu. Jadi yang pertama, yuk!</p>') +
    '<button class="btn gold" data-act="test">' + (S.st.animal ? 'Ulang tes hewanku' : 'Buka kartu hewanku') + '</button></div>';
}

/* ---------- Render dan aksi ---------- */
function render() {
  if (S.view === 'login' || !S.st) { $app.innerHTML = vLogin(); document.getElementById('loginForm').onsubmit = doLogin; return; }
  $app.innerHTML = S.view === 'home' ? vHome() : S.view === 'sec' ? vSec() : S.view === 'daily' ? vDaily() : S.view === 'gallery' ? vGallery() : S.view === 'mine' ? vMine() : vTest();
  var a = document.getElementById('ans'); if (a && a.tagName === 'TEXTAREA' && S.view === 'sec') { a.oninput = updCount; updCount(); }
  var f = document.getElementById('fbForm'); if (f) f.onsubmit = sendFeedback;
}
$app.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act],[data-card]'); if (!b) return;
  if (b.dataset.card) { if (S.view !== 'test') return; S.test.reveal = false; render(); requestAnimationFrame(function () { S.test.reveal = true; render(); }); return; }
  var act = b.dataset.act, t = S.test;
  if (act === 'auth') { S.auth = b.dataset.m; return render(); }
  if (act === 'gallery') {
    S.gallery = { list: null, pick: null }; go('gallery');
    return rpc('animal_gallery', { p_token: S.token }).then(function (l) { S.gallery.list = l; render(); }).catch(function (e) { toast(e.message); });
  }
  if (act === 'mine') return go('mine');
  if (act === 'edit') {
    var si = +b.dataset.s;
    if (si > 1 && !unlocked()) return toast('Isi Bagian 1 dan 2 sampai lengkap dulu');
    S.fromMine = true; return go('sec', { sec: si, qi: +b.dataset.q });
  }
  if (act === 'lastResultHome') { var an0 = S.st.animal; S.test = { step: 'res', mode: an0.mode, picks: an0.picks, result: animalResult(an0.picks, an0.mode === 'deep'), reveal: true, fb: -1 }; return go('test'); }
  if (act === 'gpick') { S.gallery.pick = +b.dataset.i; render(); return window.scrollTo(0, 0); }
  if (act === 'gback') { S.gallery.pick = null; return render(); }
  if (act === 'sec') {
    var i = +b.dataset.i;
    if (i > 1 && !unlocked()) return toast('Isi Bagian 1 dan 2 sampai lengkap dulu, baru bagian lain terbuka');
    var firstEmpty = SECS[i].q.findIndex(function (q, qi) { return !valid(q, S.st.answers['m' + i + '-' + qi]); });
    go('sec', { sec: i, qi: firstEmpty < 0 ? 0 : firstEmpty });
  }
  else if (act === 'back') {
    if (S.view === 'sec') { saveCur().catch(function () {}); }
    if (S.fromMine) { S.fromMine = false; go('mine'); } else if (S.qi > 0) { S.qi--; render(); } else go('home');
  }
  else if (act === 'next') nextQ(false);
  else if (act === 'skip') nextQ(true);
  else if (act === 'mopt') {
    var k = 'm' + S.sec + '-' + S.qi, cur0 = k in S.draft ? S.draft[k] : (S.st.answers[k] || ''), q0 = curQ();
    var sel = cur0 ? cur0.split(', ') : [], j = sel.indexOf(b.dataset.v);
    if (j >= 0) sel.splice(j, 1); else sel.push(b.dataset.v);
    S.draft[k] = q0[2].filter(function (o) { return sel.indexOf(o) >= 0; }).join(', '); render();
  }
  else if (act === 'opt') { S.draft['m' + S.sec + '-' + S.qi] = b.dataset.v; render(); }
  else if (act === 'daily') {
    var kind = b.dataset.kind, s = SPECIAL[kind === 'refleksi' ? 0 : 1], h = jktHour();
    if (!(h >= s.from && h < s.to)) return toast(s.t + ' dibuka jam ' + (kind === 'refleksi' ? '20.00–24.00' : '04.00–09.00') + ' WIB');
    var today = S.st.today[kind] || {}, draft = {};
    s.q.forEach(function (q, qi) { draft['q' + qi] = today[q[0]] || ''; });
    go('daily', { daily: kind, qi: 0, draft: draft });
  }
  else if (act === 'dnext') dailyNext();
  else if (act === 'test') { S.test = { step: 'intro' }; go('test'); }
  else if (act === 'lastResult') { var an = S.st.animal; S.test = { step: 'res', mode: an.mode, picks: an.picks, result: animalResult(an.picks, an.mode === 'deep'), reveal: true, fb: -1 }; render(); }
  else if (act === 'tstart') startTest(b.dataset.m);
  else if (act === 'tpick') {
    var oi = +b.dataset.oi, p = (t.picks[t.qi] || []).slice(), r = p.indexOf(oi);
    if (r >= 0) p.splice(r, 1); else if (p.length < 2) p.push(oi); else p[1] = oi;
    t.picks[t.qi] = p; render();
  }
  else if (act === 'tnext') {
    var N = t.mode === 'deep' ? Q.length : 8;
    if (!(t.picks[t.qi] || []).length) return toast('Pilih minimal satu jawaban dulu ya');
    if (t.qi < N - 1) { t.qi++; render(); window.scrollTo(0, 0); } else finishTest();
  }
  else if (act === 'tback') { if (t.qi > 0) { t.qi--; render(); } else { S.test = { step: 'intro' }; render(); } }
  else if (act === 'tfb') { t.fb = +b.dataset.i; t.fb1 = document.getElementById('fb1').value; t.fb2 = document.getElementById('fb2').value; render(); }
  else if (act === 'home') go('home');
  else if (act === 'logout') { setToken(null); S.token = null; S.st = null; go('login'); }
});
$layer.addEventListener('click', function (e) { if (e.target.closest('[data-act="closeLayer"]')) $layer.innerHTML = ''; });
render(); load();
