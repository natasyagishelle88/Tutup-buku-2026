// Halaman admin: daftar anggota, jawaban, kupon, undian, tambah anggota.
var $app = document.getElementById('app'), $layer = document.getElementById('layer');
var token = getToken(), rows = [], winner = null;
function toast(m) { $layer.innerHTML = '<div class="toast" role="status">' + esc(m) + '</div>'; clearTimeout(toast.t); toast.t = setTimeout(function () { $layer.innerHTML = ''; }, 2600); }

// Sinyal kepemimpinan dari jawaban tes hewan (indeks soal, indeks pilihan, label)
var LEAD = [[3, 0, 'Berani ambil keputusan'], [3, 3, 'Memastikan semua terdengar'], [5, 0, 'Menyambut orang baru'], [5, 2, 'Menghubungkan orang'],
  [4, 0, 'Berani hadapi konflik'], [4, 1, 'Sabar menunggu waktu yang tepat'], [7, 1, 'Punya orang yang dipercaya'],
  [9, 0, 'Mengambil alih saat kacau'], [9, 1, 'Menenangkan kelompok'], [11, 0, 'Turun tangan langsung'], [18, 2, 'Memberi arahan']];

function login(e) {
  e.preventDefault();
  rpc('login', { p_name: document.getElementById('nm').value, p_code: document.getElementById('cd').value })
    .then(function (r) { if (!r.is_admin) throw new Error('Akun ini bukan admin'); token = r.token; setToken(r.token); return load(); })
    .catch(function (e) { toast(e.message); });
}
function load() {
  if (!token) return renderLogin();
  return rpc('admin_overview', { p_token: token }).then(function (r) { rows = r; render(); })
    .catch(function (e) { toast(e.message); renderLogin(); });
}
function renderLogin() {
  $app.innerHTML = '<div class="scr" style="max-width:420px;margin:0 auto;padding-top:60px"><h1 style="margin:0">Admin Tutup Buku 2026</h1>' +
    '<form id="f" style="display:flex;flex-direction:column;gap:14px"><div class="field"><label for="nm">Nama</label><input id="nm" class="input" required></div>' +
    '<div class="field"><label for="cd">Kode</label><input id="cd" class="input" required></div><button class="btn primary" type="submit">Masuk</button></form></div>';
  document.getElementById('f').onsubmit = login;
}
function answerText(m) {
  var out = SECS.map(function (s, si) {
    var items = s.q.map(function (q, qi) { var v = m.answers['m' + si + '-' + qi]; return v ? '<div class="qa"><div>' + esc(q[0]) + '</div><div>' + esc(v) + '</div></div>' : ''; }).join('');
    return items ? '<h3 style="margin:14px 0 4px;font-size:16px">' + (si + 1) + '. ' + esc(s.t) + '</h3>' + items : '';
  }).join('');
  m.daily.forEach(function (d) {
    out += '<h3 style="margin:14px 0 4px;font-size:16px">' + (d.kind === 'refleksi' ? 'Refleksi Malam' : 'Syukur Pagi') + ' · ' + esc(d.day) + '</h3>' +
      Object.keys(d.answers).map(function (k) { return '<div class="qa"><div>' + esc(k) + '</div><div>' + esc(d.answers[k]) + '</div></div>'; }).join('');
  });
  var an = m.animal;
  if (an) {
    var lead = LEAD.filter(function (l) { var p = an.picks[l[0]]; return p && p.indexOf(l[1]) >= 0 && (an.mode === 'deep' || l[0] < 8); }).map(function (l) { return l[2]; });
    var fb = an.feedback || {};
    out += '<h3 style="margin:14px 0 4px;font-size:16px">Kamu Hewan Apa?</h3><div class="qa"><div>Hasil (' + (an.mode === 'deep' ? 'Kenali, 20 soal' : 'Intip, 8 soal') + ')</div><div>' + esc(A[an.main].n) + (an.mode === 'deep' && an.second ? ', jiwa kedua ' + esc(A[an.second].n) : '') + '</div></div>' +
      '<div class="qa"><div>Sinyal kepemimpinan (hanya untuk kamu)</div><div>' + (lead.length ? esc(lead.join(', ')) : 'Belum terlihat') + '</div></div>' +
      (fb.rating || fb.best || fb.wrong ? '<div class="qa"><div>Feedback hasil</div><div>' + esc([fb.rating, fb.best, fb.wrong].filter(Boolean).join(' · ')) + '</div></div>' : '');
  }
  return out || '<p class="muted">Belum ada jawaban.</p>';
}
function ago(ts) {
  var d = (Date.now() - new Date(ts).getTime()) / 60000;
  if (d < 5) return 'Baru saja';
  if (d < 60) return Math.round(d) + ' menit lalu';
  if (d < 1440) return Math.round(d / 60) + ' jam lalu';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(ts));
}
function status(m) {
  if (m.score.sections_done.length === 8) return ['Selesai semua', '#E3F3EF', '#1F5E55'];
  if (m.answered || m.animal || m.daily.length) return ['Sedang mengisi', '#FCEFC7', '#6E5A1E'];
  return ['Baru daftar', '#FBE3D9', '#8F3015'];
}
function render() {
  var total = rows.reduce(function (a, m) { return a + m.score.kupon; }, 0);
  var peers = rows.filter(function (m) { return !m.is_admin; });
  var started = peers.filter(function (m) { return m.answered || m.animal || m.daily.length; }).length;
  var table = rows.map(function (m) {
    var st = status(m);
    return '<tr><td><b>' + esc(m.name) + '</b>' + (m.is_admin ? ' <span class="chip" style="background:#EDE0CF">admin</span>' : '') + '<div class="small muted">Daftar ' + ago(m.created_at) + '</div></td>' +
      '<td><span class="chip" style="background:' + st[1] + ';color:' + st[2] + '">' + st[0] + '</span></td><td>' + ago(m.last_seen) + '</td><td>' + m.score.points + '</td><td>' + m.score.sections_done.length + '/8</td><td>' + m.score.daily + '</td><td><b>' + m.score.kupon + '</b></td><td>' + (m.animal ? esc(A[m.animal.main].n) : '–') + '</td>' +
      '<td>' + (m.is_admin ? '' : '<button class="btn small" data-del="' + m.id + '" data-name="' + esc(m.name) + '" style="background:none;color:#8F3015;text-decoration:underline">Hapus</button>') + '</td></tr>';
  }).join('');
  $app.innerHTML = '<div class="scr"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px"><h1 style="margin:0">Admin Tutup Buku 2026</h1><button class="btn small muted" id="out" style="background:none;text-decoration:underline">Keluar</button></div>' +
    '<div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">' +
    [[peers.length, 'sudah daftar'], [started, 'sudah mulai mengisi'], [peers.length - started, 'baru daftar, belum mengisi']].map(function (x) { return '<div class="qcard" style="padding:16px"><div class="f" style="font-size:34px;font-weight:700">' + x[0] + '</div><div class="muted small" style="font-weight:700">' + x[1] + '</div></div>'; }).join('') + '</div>' +
    '<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0;font-size:20px">Siapa saja yang sudah masuk</h2><button class="btn small" id="refresh" style="background:none;text-decoration:underline;font-weight:800">Muat ulang</button></div>' +
    '<div class="scroll"><table><thead><tr><th>Nama</th><th>Status</th><th>Terakhir aktif</th><th>Poin</th><th>Bagian</th><th>Momen khusus</th><th>Kupon</th><th>Hewan</th><th></th></tr></thead><tbody>' + table + '</tbody></table></div>' +
    '<div class="grid2" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px">' +
    '<form id="add" class="qcard"><h2 style="margin:0;font-size:20px">Tambah anggota atau reset PIN</h2><div class="field"><label for="an">Nama (dipakai untuk login)</label><input id="an" class="input" required></div>' +
    '<div class="field"><label for="ac">PIN baru</label><div style="display:flex;gap:8px"><input id="ac" class="input" inputmode="numeric" required><button class="btn opt" type="button" id="gen" style="width:auto">Acak</button></div></div>' +
    '<span class="small muted">Anggota biasanya daftar sendiri. Pakai ini kalau ada yang lupa PIN: ketik namanya persis, isi PIN baru, lalu kirim lewat WhatsApp.</span><button class="btn primary" type="submit">Simpan anggota</button></form>' +
    '<form id="inv" class="qcard"><h2 style="margin:0;font-size:20px">Kode masuk komsel</h2><p class="muted" style="margin:0">Kode yang dibagikan ke grup untuk daftar. Ganti kalau kodenya tersebar ke luar komsel.</p>' +
    '<div class="field"><label for="ic">Kode baru</label><input id="ic" class="input" autocapitalize="characters" required></div><button class="btn primary" type="submit">Ganti kode masuk</button></form>' +
    '<div class="qcard"><h2 style="margin:0;font-size:20px">Undian voucher</h2><p class="muted" style="margin:0">Total ' + total + ' kupon. Peluang tiap orang sebanding dengan jumlah kuponnya.</p>' +
    (winner ? '<div class="f" style="font-size:28px;font-weight:700;color:#C94A28">' + esc(winner) + '</div>' : '') +
    '<button class="btn gold" id="draw"' + (total ? '' : ' disabled') + '>Undi sekarang</button></div></div>' +
    '<h2 style="margin:10px 0 0;font-size:20px">Jawaban per anggota</h2>' +
    rows.map(function (m) { return '<details><summary>' + esc(m.name) + ' · ' + m.score.kupon + ' kupon</summary>' + answerText(m) + '</details>'; }).join('') + '</div>';
  document.getElementById('refresh').onclick = load;
  document.getElementById('out').onclick = function () { setToken(null); token = null; renderLogin(); };
  document.getElementById('gen').onclick = function () { var c = ''; var a = new Uint32Array(6); crypto.getRandomValues(a); a.forEach(function (x) { c += x % 10; }); document.getElementById('ac').value = c; };
  document.getElementById('add').onsubmit = function (e) {
    e.preventDefault(); var n = document.getElementById('an').value, c = document.getElementById('ac').value;
    rpc('admin_add_member', { p_token: token, p_name: n, p_code: c }).then(function () { toast('Tersimpan: ' + n + ' · PIN ' + c); return load(); }).catch(function (e) { toast(e.message); });
  };
  document.getElementById('inv').onsubmit = function (e) {
    e.preventDefault(); var c = document.getElementById('ic').value.trim().toUpperCase();
    rpc('admin_set_invite', { p_token: token, p_invite: c }).then(function () { toast('Kode masuk sekarang: ' + c); document.getElementById('ic').value = ''; }).catch(function (e) { toast(e.message); });
  };
  document.getElementById('draw').onclick = function () {
    var pool = []; rows.forEach(function (m) { for (var i = 0; i < m.score.kupon; i++) pool.push(m.name); });
    var a = new Uint32Array(1); crypto.getRandomValues(a); winner = pool[a[0] % pool.length]; render();
  };
  $app.querySelectorAll('[data-del]').forEach(function (b) {
    b.onclick = function () {
      if (!confirm('Hapus ' + b.dataset.name + ' beserta semua jawabannya?')) return;
      rpc('admin_remove_member', { p_token: token, p_member: b.dataset.del }).then(load).catch(function (e) { toast(e.message); });
    };
  });
}
load();
