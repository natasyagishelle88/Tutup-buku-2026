// Fungsi bersama: panggilan ke Supabase, escape teks, kartu hewan.
function rpc(fn, args) {
  return fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY },
    body: JSON.stringify(args || {})
  }).then(function (r) {
    return r.text().then(function (t) {
      var data = t ? JSON.parse(t) : null;
      if (!r.ok) throw new Error((data && data.message) || 'Terjadi kesalahan, coba lagi');
      return data;
    });
  });
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function getToken() { try { return localStorage.getItem('tb_token'); } catch (e) { return null; } }
function setToken(t) { try { if (t) localStorage.setItem('tb_token', t); else localStorage.removeItem('tb_token'); } catch (e) {} }
var ICON = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  check: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
  lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5E516E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  star: '<svg width="26" height="26" viewBox="0 0 24 24" fill="#F4B740" aria-hidden="true"><path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/></svg>'
};
function cardHtml(key, reveal) {
  var d = CARD[key] || CARD.naga;
  return '<button class="btn card" data-card="' + key + '" aria-label="Kartu ' + esc(d.name) + '" style="background:' + d.metal + ';box-shadow:0 16px 30px rgba(10,6,30,.5),0 0 26px ' + d.glow + '">' +
    '<div class="card-in" style="background:' + d.bg + '">' +
    '<div class="card-head"><span>' + esc(d.name) + '</span><span style="font-size:11px;font-weight:800;color:' + d.ink + '">No. ' + d.no + '</span></div>' +
    '<div class="card-art" style="border-color:' + d.ink + '"><div class="' + (reveal ? 'rv' : '') + '" style="position:absolute;inset:0"><img class="idle" src="' + d.img + '" alt="Ilustrasi ' + esc(d.name) + '"></div></div>' +
    '<div class="card-tag">' + esc(d.tag) + '</div>' +
    '<div class="kw"><span style="background:' + d.ink + '">' + esc(d.k1) + '</span><span style="background:' + d.ink + '">' + esc(d.k2) + '</span></div>' +
    '<div class="card-foot" style="color:' + d.ink + '">TUTUP BUKU 2026</div>' +
    '<div class="sh"></div></div></button>';
}
// Hitung hasil tes hewan dari pilihan. picks[qi] = [indeks pilihan 1, indeks pilihan 2]
function animalResult(picks, deep) {
  var N = deep ? Q.length : 8, sc = {};
  ORDER.forEach(function (k) { sc[k] = 0; });
  picks.forEach(function (p, qi) { if (qi >= N || !p) return; p.forEach(function (oi, r) { Q[qi][1][oi][1].forEach(function (k) { sc[k] += r === 0 ? 2 : 1; }); }); });
  var rank = ORDER.slice().sort(function (x, y) { return sc[y] - sc[x] || ORDER.indexOf(x) - ORDER.indexOf(y); });
  var m = rank[0], s = rank[1], M = A[m], S = A[s];
  var b = M.e !== S.e ? (M.e === 'R' ? BRIDGE.RT : BRIDGE.TR) : M.a !== S.a ? (M.a === 'O' ? BRIDGE.OT : BRIDGE.TO) : BRIDGE.SAME;
  var lim = deep ? 4 : 3, trig = [];
  (deep ? PRI_DEEP : PRI).forEach(function (qi) { var p = picks[qi]; if (qi < N && p && p.length && trig.length < lim) trig.push(Q[qi][1][p[0]][2]); });
  return { main: m, second: s, bridge: b, trig: trig };
}
