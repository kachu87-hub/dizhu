/* ============================================================================
   v14.4（2026-12-29）整合下一步 116～119：
   116 靜水池 still：該岸有專案護岸時不做靜水池自帶的護岸牆（牆混凝土、打底、模板、鋼筋扣掉該側），
       塊石池鋪到該岸護岸前緣（有縫補、伸進護岸裁）；沒護岸那側照原設計。參數卡可關（sp.__v144w＝0）。
   117 魚道改為「護岸附屬設施」：附掛工新增種類「魚道」（V99A.kinds.fish），掛在護岸牆趾、岸別跟護岸，
       沿護岸直線往下游排；靠岸側直接用護岸牆面（不另做側牆），槽底＝各樁護岸基礎頂，外牆頂最高到護岸頂；
       範圍內每個橫斷面都畫、平面沿牆腳帶狀＋消能檻、縱斷面畫槽底線、3D、DXF、數量（混凝土、模板、鋼筋 kg/m³ 估算、
       消能檻座數、開挖概估）。舊專案的魚道結構物（fw）自動轉成護岸附屬魚道；名冊「魚道」改放附掛工。
   118 梳子壩翼牆段（溢流口以上）置中收窄（改在 steps/s144.py 原工具圖），引擎壩翼 V141.TY.comb 改用同一坡度。
   119 現地橫斷面：主結構物（專頁那座／主畫面選取那座）白色加粗＋淡光暈，其餘護岸、結構物、附掛工一律灰藍，
       地面線灰、設計線與中心線淡；主結構物開挖線與壩底把手改琥珀，洋紅只留給參數反亮。只改螢幕，出圖、DXF 不變。
       「淡化其他」開關（橫斷面工具列，localStorage dizhu.v144dim）預設開。
   ============================================================================ */
var V144 = { fl: new Map(), mode: null, stack: [], ctx: null, prim: null };

/* ======================= 116 靜水池：有護岸那岸不做自帶牆 ======================= */
function v144StillOn(st) {
  try { if (localStorage.getItem('dizhu.v144still') === '0') return false; } catch (e) { }
  return !!(st && !st.par && st.type === 'sill' && st.sty === 'still' && typeof sltOn === 'function' && sltOn(st) && +((st.sp || {}).__v144w ?? 1) !== 0);
}
// 回傳 { N:該側（局部 x<0，L_wall_L）有護岸, P:局部 x>0（L_wall_R）, srcN, srcP }
function v144StillFlags(st) {
  if (!v144StillOn(st)) return { N: 0, P: 0 };
  if (!st || !isFinite(st.sta)) return { N: 0, P: 0 };
  const dv = st.dir < 0 ? -1 : 1, off = +((st.p || {}).off) || 0, key = [st.sta, dv, off, typeof V143 !== 'undefined' ? V143.rev : 0, (state.revs || []).length].join('|');
  let f = V144.fl.get(key); if (f) return f;
  f = { N: 0, P: 0 };
  try { [[-1, 'N'], [1, 'P']].forEach(([s, k]) => { const b = dv * (s * 10 + off) >= 0 ? 'R' : 'L', F = v140Face(b, st.sta); if (F.has) { f[k] = 1; f['src' + k] = F.src; f['b' + k] = b; } }); } catch (e) { }
  if (V144.fl.size > 200) V144.fl.clear(); V144.fl.set(key, f); return f;
}
function v144StillSt(st) {   // 帶旗標的分身（快取鍵跟著護岸有無變）
  const f = v144StillFlags(st); if (!f.N && !f.P) return st;
  return Object.assign({}, st, { sp: Object.assign({}, st.sp || {}, { __nwN: f.N, __nwP: f.P }) });
}
{ const _r = sltRun; sltRun = function (st, draw) { if (st && st.sty === 'still' && !(st.sp && ('__nwN' in st.sp))) return _r.call(this, v144StillSt(st), draw); return _r.apply(this, arguments); }; }
{ const _v = sltViews; sltViews = function (st) {
    if (!st || st.sty !== 'still' || (st.sp && ('__nwN' in st.sp))) return _v.apply(this, arguments);
    const s2 = v144StillSt(st); if (s2 === st) return _v.apply(this, arguments);
    const V = _v.call(this, s2); if (!V || V._v144) return V;
    try { return v144StillFit(st, V); } catch (er) { console.warn('v144 still views', er); return V; }
  }; }
// 塊石池鋪到護岸前緣：池深範圍內逐高程（同 v143 做法，只在塊石層高程內）
function v144StillPool(st, V) {
  const E = (V && V.elev) || [], rock = E.filter(q => q.cl && String(q.c || '').toLowerCase() === '#f97316'); if (!rock.length) return null;
  const B = v143Box(rock), pl = stPlace(st), dv = st.dir < 0 ? -1 : 1, off = +st.p.off || 0, f = v144StillFlags(st), res = { ends: [], z0: B.z0, z1: B.z1 };
  [[B.x1, 1, 'P'], [B.x0, -1, 'N']].forEach(([x, s, k]) => { if (!f[k]) return; const sg = dv * (x + off) >= 0 ? 1 : -1, F = v140Face(f['b' + k], st.sta); if (!F.has) return;
    const tx = z => dv * sg * F.a(pl.zS + z) - off, zs = [];
    for (let z = B.z0; z < B.z1; z += 0.05) zs.push(z); zs.push(B.z1);
    const D = [...new Set(zs.map(z => Math.round(z * 1000) / 1000))].sort((p, q) => p - q).map(z => [z, Math.round((tx(z) - x) * s * 1000) / 1000]);
    for (let i = D.length - 2; i >= 0; i--) D[i][1] = Math.min(D[i][1], D[i + 1][1]);
    res.ends.push({ b: f['b' + k], x, s, cut: Math.min(0, ...D.map(d => d[1])), D, src: F.src }); });
  return res;
}
function v144StillFit(st, V) {
  const R = v144StillPool(st, V), o = Object.assign({}, V, { _v144: 1 }); if (!R || !R.ends.length) return o;
  const big = R.ends.some(e => e.D.some(d => Math.abs(d[1]) > 0.004)); if (!big) return o;
  o.elev = v143Elev(V.elev, R); if (V.delev) o.delev = v143Elev(V.delev, R);
  const pf = A => { if (!A) return A; let lo = -Infinity, hi = Infinity; R.ends.forEach(e => { const c = e.x + e.s * e.cut; if (e.s > 0) hi = c; else lo = c; });
    const out = (lo > -Infinity || hi < Infinity) ? v114ClipPrims(A, lo, hi, 1) : A.slice(), rk = A.filter(q => q.cl && String(q.c || '').toLowerCase() === '#f97316'); if (!rk.length) return out;
    const U = v143Box(rk.map(q => ({ p: q.p.map(p => [p[0], p[1]]) })));
    R.ends.forEach(e => { const w = v143DI(e.D, R.z1 - 0.005); if (!(w > 0.004)) return; const xi = e.x;
      out.push({ p: [[U.x0, xi], [U.x1, xi], [U.x1, xi + e.s * w], [U.x0, xi + e.s * w]], cl: true, c: '#f97316', f: 'rgba(249,115,22,0.10)', d: false, v144: 1 }); });
    return out; };
  o.plan = pf(V.plan); if (V.dplan) o.dplan = pf(V.dplan);
  o._v144R = R; return o;
}
// 原工具計算：拿掉該側牆的實體與數量
(function () {
  const S = typeof TCO_S !== 'undefined' && TCO_S.still; if (!S) return;
  const _run = S.run;
  S.run = function (R, opt) {
    const out = _run.apply(this, arguments);
    try {
      const nN = +(R && R.__nwN) || 0, nP = +(R && R.__nwP) || 0; if (!nN && !nP) return out;
      const p = out.P || {}, LL = +p.L_wall_L || 0, LR = +p.L_wall_R || 0, keep = (nN ? 0 : LL) + (nP ? 0 : LR), fac = LL + LR > 0 ? keep / (LL + LR) : 0;
      const nb = (nN ? 0 : (+p.nBarsL || 0)) + (nP ? 0 : (+p.nBarsR || 0)), nbT = +p.nBarsTot || 1;
      const sd = [nN ? '左' : '', nP ? '右' : ''].filter(Boolean).join('、'), why = `（${sd}側有專案護岸，不做該側牆）`;
      out.rows = (out.rows || []).map(x => { const nm = String(x.name || '');
        if (/支數/.test(nm)) return Object.assign({}, x, { qty: nb, formula: `${x.formula}${why}→ ${nb}` });
        if (/ø16/.test(nm) && x.unit === 'kg') return Object.assign({}, x, { qty: +(x.qty * nb / nbT).toFixed(2), formula: `${x.formula} × ${nb}/${nbT} 支${why}` });
        if (/護岸混凝土|打底|造型模板|軀體模板|ø13/.test(nm)) return Object.assign({}, x, { qty: +(x.qty * fac).toFixed(2), formula: `${x.formula} × ${+(keep / 100).toFixed(2)}/${+((LL + LR) / 100).toFixed(2)} m${why}` });
        return x; }).filter(x => !(+x.qty === 0 && /護岸混凝土|打底|模板|鋼筋/.test(String(x.name || ''))));
      out.P = Object.assign({}, p, { __nwN: nN, __nwP: nP });
      if (out.L && out.L.S) { const Sd = out.L.S.filter(o => { if (o.t !== 'su') return true; const m = (o.P || []).reduce((a, q) => a + q[0], 0) / Math.max(1, (o.P || []).length); return !((m < 0 && nN) || (m > 0 && nP)); });
        out.L = Object.assign({}, out.L, { S: Sd, V: v98Views(Sd, 0) }); }
      (out.checks || []).forEach(c => { if (/護岸牆長/.test(c.text)) { c.ok = true; c.text += why; } });
    } catch (er) { console.warn('v144 still run', er); }
    return out;
  };
  const T = SLT.still, _env = T && T.env;
  if (_env) T.env = function (P, sp) { const e = _env.apply(this, arguments); try { const n = (+(sp && sp.__nwN) || 0) + (+(sp && sp.__nwP) || 0); if (n) { const d = (P.T_top + P.H_up_A * P.m_slope) / 100; e.w = Math.max(0.5, e.w - n * d); } } catch (er) { } return e; };
})();
// 數量：塊石池鋪到護岸前緣（面積＋體積增減）
{ const _q = sltQty; sltQty = function (st) {
    const r = _q.apply(this, arguments);
    try {
      if (!r || !r.rows || !st || st.sty !== 'still' || !v144StillOn(st)) return r;
      const V = sltViews(st), R = V && V._v144R; if (!R || !R.ends.length) return r;
      const L = (+((sltRun(st).P || {}).L_basin) || 0) / 100; if (!(L > 0)) return r;
      let dA = 0, dV = 0; const dz = 0.01;
      R.ends.forEach(e => { dA += v143DI(e.D, R.z1 - 0.005) * L; for (let z = R.z0 + dz / 2; z < R.z1; z += dz) dV += v143DI(e.D, z) * dz * L; });
      if (Math.abs(dA) < 0.005 && Math.abs(dV) < 0.005) return r;
      const f = v => (Math.round(v * 100) / 100).toFixed(2);
      r.rows = r.rows.map(x => { if (!/塊石緊密排列/.test(x.it)) return x; const d = x.u === 'm²' ? dA : dV, v0 = +x.v; return Object.assign({}, x, { v: Math.round((v0 + d) * 100) / 100, fx: `${x.fx}＝${f(v0)} ${d >= 0 ? '＋' : '－'} 鋪到護岸前緣 ${f(Math.abs(d))}`, v144: d }); });
      r.Vstone = r.rows.filter(x => x.u === 'm³' && /石/.test(x.it) && !/混凝土/.test(x.it)).reduce((a, x) => a + x.v, 0);
    } catch (er) { console.warn('v144 still qty', er); }
    return r;
  }; }
function v144StillSet(on) {
  const st = state.structs[state.structSel]; if (!st) return; pushUndoSnapshot();
  st.sp = Object.assign({}, st.sp || {}, { __v144w: on ? 1 : 0 }); ST_SIG = ''; st._it = 0; V144.fl.clear(); rebuildAlignmentAndSections();
  try { stRenderUI(); } catch (e) { }
  updateStatus(on ? `${st.name}：有專案護岸那岸不做靜水池護岸牆，塊石池鋪到護岸前緣。` : `${st.name}：兩側護岸牆照原設計。`);
}
{ const _h = sltParamHTML; sltParamHTML = function (st) {
    const h = _h.apply(this, arguments);
    try {
      if (!st || st.sty !== 'still') return h;
      const on = v144StillOn(st), f = on ? v144StillFlags(st) : { N: 0, P: 0 };
      const t = on ? ([f.N ? `左側牆不做（${escAttr(f.srcN || '護岸')}）` : '', f.P ? `右側牆不做（${escAttr(f.srcP || '護岸')}）` : ''].filter(Boolean).join('；') || '兩岸都沒有專案護岸，兩側牆照原設計') : '兩側護岸牆照原設計';
      const box = `<div style="margin:2px 0 6px;padding:4px 6px;border:1px solid var(--border-dim);border-radius:4px;background:rgba(16,185,129,.06);font-size:11px;line-height:1.55;"><label style="display:inline-flex;gap:4px;align-items:center;"><input type="checkbox" id="v144Still"${+((st.sp || {}).__v144w ?? 1) !== 0 ? ' checked' : ''} onchange="v144StillSet(this.checked)">有專案護岸那岸不做自帶牆（塊石池鋪到護岸前緣）</label><br><span style="color:var(--text-muted);">${t}</span></div>`;
      return h.replace('\u0003', '\u0003' + box);
    } catch (er) { return h; }
  }; }

/* ======================= 118 梳子壩翼牆段置中收窄：引擎壩翼同坡 ======================= */
// 原工具圖（側視、平面、主畫面斷面／平面）改在 steps/s144.py；這裡讓 ③ 防砂壩引擎壩翼用同一組：
// 上下游面坡＝(中段寬－翼頂寬)/2÷(上段翼牆高＋加高)（預設 (280−150)/2÷650＝0.1），頂寬＝翼牆最高頂寬
if (typeof V141 !== 'undefined' && V141.TY) V141.TY.comb = P => { const H = (+P.p_H_upper + +P.p_H_wing_rise) / 100, k = H > 0 ? Math.max(0, (P.p_B_mid - P.p_B_wing_top) / 200 / H) : 0; return { T: P.p_B_wing_top / 100, sU: +k.toFixed(4), sD: +k.toFixed(4) }; };

/* ======================= 117 魚道＝護岸附屬設施（附掛工種類 fish） ======================= */
// 斷面（距中心 a、高程 z）：靠岸側＝護岸前緣（含基礎、PC，逐高程取最前緣），槽底 z0＝該樁護岸基礎頂（牆趾），
// 底板 z0−s～z0（自外牆外緣鋪到護岸前緣），外牆（河側）厚 t、頂 zw＝min(z0＋h, 護岸頂)；槽內寬 b（槽底處外牆內緣到牆趾）。
V99A.kinds.fish = { name: '魚道', col: '#0ea5e9', c3: [90, 170, 210], P: [['b', '槽內寬（槽底處）', 1.0, 'm'], ['t', '外牆厚', 0.3, 'm'], ['s', '底板厚', 0.4, 'm'], ['h', '外牆高（槽底以上）', 1.2, 'm'], ['bs', '消能檻間距', 2.0, 'm'], ['hb', '消能檻高', 0.6, 'm'], ['tb', '消能檻厚', 0.4, 'm'], ['kg', '鋼筋（估算）', 90, 'kg/m³']] };
V144.NI = 4;   // 底板靠岸邊取樣點數（3D 放樣各斷面點數須相同）
function v144FishOn() { try { return localStorage.getItem('dizhu.v144fw') !== '0'; } catch (e) { return true; } }
function v144FishGeo(sec, a, sd) {   // → { aO, aT, z0, zw, zTop, slab:[[a,z]], wall:[[a,z]], aI }
  const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null; if (!G || !G.polys || !G.G || !G.G.face || !G.G.face.length) return null;
  const P = G.polys.map(p => p.pts).filter(p => p && p.length > 2), face = G.G.face, toe = face[0]; if (!P.length || !toe) return null;
  const aI = Z => { let m = Infinity; P.forEach(p => { for (let i = 0; i < p.length; i++) { const A = p[i], C = p[(i + 1) % p.length]; if ((A[1] - Z) * (C[1] - Z) > 0) continue;
      m = Math.abs(C[1] - A[1]) < 1e-9 ? Math.min(m, A[0], C[0]) : Math.min(m, A[0] + (Z - A[1]) * (C[0] - A[0]) / (C[1] - A[1])); } }); return Number.isFinite(m) ? m : toe[0]; };
  const p = a.p, z0 = toe[1] + (+a.dz || 0), zTop = Math.max(...P[0].map(q => q[1])), aT = toe[0], aO = aT - p.b - p.t, zs = z0 - p.s, zw = Math.max(z0 + 0.05, Math.min(z0 + p.h, zTop));
  const inner = []; for (let k = 0; k <= V144.NI; k++) { const z = zs + (z0 - zs) * k / V144.NI; inner.push([Math.max(aO + 0.01, aI(z - (k === V144.NI ? 1e-4 : -1e-4))), z]); }
  const slab = [[aO, zs]].concat(inner).concat([[aO, z0]]), wall = [[aO, z0], [aO + p.t, z0], [aO + p.t, zw], [aO, zw]];
  return { aO, aT, z0, zw, zTop, slab, wall, aI, G };
}
{ const _sh = v99Shape; v99Shape = function (a) { if (a.kind !== 'fish') return _sh.apply(this, arguments); const p = a.p, n = V144.NI + 3;
    return [Array.from({ length: n }, (_, i) => [i === 0 || i === n - 1 ? p.b + p.t : 0, i < 1 ? -p.s : 0]), [[p.b, 0], [p.b + p.t, 0], [p.b + p.t, p.h], [p.b, p.h]]]; }; }
{ const _sp = v99SecPolys; v99SecPolys = function (sec, a) {
    if (a.kind !== 'fish') return _sp.apply(this, arguments);
    const out = [], inR = v99Ranges(a).some(r => sec.sta >= r[0] - 0.02 && sec.sta <= r[1] + 0.02); if (!inR) return out;
    v99Sides(a).forEach(sd => { const F = v144FishGeo(sec, a, sd); if (!F) return; const sg = sd === 'L' ? -1 : 1, m = P => P.map(([x, z]) => [sg * x, z]);
      out.push({ sd, polys: [m(F.slab), m(F.wall)], fish: F }); });
    return out;
  }; }
function v144Near(s) { return (state.sections || []).reduce((b, x) => (!b || Math.abs(x.sta - s) < Math.abs(b.sta - s) ? x : b), null); }
{ const _pl = v99Plan; v99Plan = function (a) {
    if (a.kind !== 'fish') return _pl.apply(this, arguments);
    const out = [];
    v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
      const sg = sd === 'L' ? -1 : 1, n = Math.max(2, Math.ceil((s1 - s0) / 1)), l0 = [], l1 = [], l2 = [], bf = [];
      const at = s => { const g = getPointAndNormalAtStation(s), sec = v144Near(s), F = sec && g ? v144FishGeo(sec, a, sd) : null; if (!F) return null; const P = o => { const q = sg * o; return [g.x - g.nx * q, g.y - g.ny * q]; }; return { F, P }; };
      for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, A = at(s); if (!A) continue; l0.push(A.P(A.F.aT)); l1.push(A.P(A.F.aO)); l2.push(A.P(A.F.aO + a.p.t)); }
      const bs = Math.max(0.5, +a.p.bs || 2); for (let s = s0 + bs / 2; s < s1 - 1e-6; s += bs) { const A = at(s); if (A) bf.push([A.P(A.F.aO + a.p.t), A.P(A.F.aT)]); }
      if (l0.length > 1) out.push({ l0, l1, l2, bf, sd }); }));
    return out;
  }; }
// 數量：範圍內各斷面（含起迄）平均斷面法
function v144FishQty(a) {
  const p = a.p, R = v99Ranges(a), rows = [], L = v99Len(a); if (!(L > 0.05)) return { L: 0, rows };
  const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; s += A[0] * B[1] - B[0] * A[1]; } return Math.abs(s) / 2; };
  let Vs = 0, Vw = 0, Af = 0, Vx = 0, nB = 0, hS = 0, nS = 0;
  R.forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
    const S = (state.sections || []).filter(x => x.sta >= s0 - 0.02 && x.sta <= s1 + 0.02).sort((x, y) => x.sta - y.sta), Q = [];
    S.forEach(sec => { const F = v144FishGeo(sec, a, sd); if (!F) return; const sg = sd === 'L' ? -1 : 1, zb = F.z0 - p.s; let ex = 0;
      for (let k = 0; k < 10; k++) { const aa = F.aO + (F.aT - F.aO) * (k + 0.5) / 10, g = secInterp(sec, sg * aa, 'groundZ'); if (Number.isFinite(g)) ex += Math.max(0, g - zb) * (F.aT - F.aO) / 10; }
      Q.push({ s: Math.max(s0, Math.min(s1, sec.sta)), as: area(F.slab), aw: area(F.wall), hw: F.zw - F.z0, ex }); hS += F.zw - F.z0; nS++; });
    if (Q.length === 1) Q.push(Object.assign({}, Q[0], { s: Q[0].s === s0 ? s1 : s0 }));
    for (let i = 1; i < Q.length; i++) { const d = Q[i].s - Q[i - 1].s; if (!(d > 0)) continue; Vs += (Q[i].as + Q[i - 1].as) / 2 * d; Vw += (Q[i].aw + Q[i - 1].aw) / 2 * d; Af += ((Q[i].hw + Q[i - 1].hw) + p.s) * d; Vx += (Q[i].ex + Q[i - 1].ex) / 2 * d; }
    nB += Math.max(0, Math.floor((s1 - s0) / Math.max(0.5, p.bs) + 1e-9)); }));
  const Vb = nB * p.b * p.hb * p.tb, V = Vs + Vw + Vb, f2 = v => (+v).toFixed(2), Afb = nB * (2 * p.b * p.hb + p.b * p.tb);
  rows.push({ it: '魚道 280 kgf/cm² 混凝土', u: 'm³', v: V, fx: `底板 ${f2(Vs)}＋外牆 ${f2(Vw)}（各斷面平均斷面法）＋消能檻 ${nB}×${p.b}×${p.hb}×${p.tb}＝${f2(Vb)}；靠岸側用護岸牆面，不另做側牆` });
  rows.push({ it: '魚道模板', u: 'm²', v: Af + Afb, fx: `外牆兩面＋底板外緣 ${f2(Af)}＋消能檻 ${f2(Afb)}` });
  rows.push({ it: '魚道鋼筋（以 kg/m³ 估算）', u: 'kg', v: V * p.kg, fx: `${f2(V)} m³ × ${p.kg} kg/m³（無配筋表，估算）` });
  rows.push({ it: '魚道消能檻', u: '座', v: nB, fx: `每段 floor(長÷${p.bs})` });
  rows.push({ it: '魚道結構物開挖（概估）', u: 'm³', v: Vx, fx: '底板底以上、地面以下、外牆外緣到護岸前緣（平均斷面法；未扣護岸開挖重疊）' });
  return { L, rows, hw: nS ? hS / nS : 0 };
}
{ const _q = v99Qty; v99Qty = function (a) { return a.kind === 'fish' ? v144FishQty(a) : _q.apply(this, arguments); }; }
// 平面：靠岸線、外緣（v99 已畫）＋外牆內緣、消能檻
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { if (state.viewMode !== '2D') return; (state.att || []).forEach((a, i) => { if (a.kind !== 'fish') return; v99Plan(a).forEach(G => {
      ctx.save(); ctx.strokeStyle = V99A.kinds.fish.col; ctx.lineWidth = i === V99_SEL ? 1.6 : 0.9; ctx.setLineDash([]);
      ctx.beginPath(); G.l2.forEach((q, k) => { const s = worldToScreen2D(q[0], q[1]); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke();
      ctx.beginPath(); G.bf.forEach(([p, q]) => { const A = worldToScreen2D(p[0], p[1]), B = worldToScreen2D(q[0], q[1]); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); }); ctx.stroke();
      if (G.l1.length > 1) { const m = G.l1[Math.floor(G.l1.length / 2)], s = worldToScreen2D(m[0], m[1]); ctx.fillStyle = V99A.kinds.fish.col; ctx.font = '11px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.fillText('魚道', s.x, s.y - 4); }
      ctx.restore(); }); }); } catch (e) { console.error('v144 fish plan', e); }
  };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try { (state.att || []).forEach(a => { if (a.kind !== 'fish') return; v99Plan(a).forEach(G => { D.poly(G.l2, 'ATTACH_PLAN', 30, 0, false); G.bf.forEach(([p, q]) => D.poly([p, q], 'ATTACH_PLAN', 30, 0, false)); }); }); } catch (e) { console.error('v144 fish dxf', e); }
  };
}
// 縱斷面：槽底線
function v144FishProf(a) {
  const out = []; v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => { const P = [];
    (state.sections || []).filter(x => x.sta >= s0 - 0.02 && x.sta <= s1 + 0.02).sort((x, y) => x.sta - y.sta).forEach(sec => { const F = v144FishGeo(sec, a, sd); if (F) P.push([Math.max(s0, Math.min(s1, sec.sta)), F.z0, F.zw]); });
    if (P.length > 1) out.push({ sd, P }); }));
  return out;
}
{ const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a0, b0) {
    _pp.apply(this, arguments);
    try { (state.att || []).forEach((a, i) => { if (a.kind !== 'fish') return; v144FishProf(a).forEach(L => { L.P = L.P.filter(p => p[0] >= a0 - 1e-6 && p[0] <= b0 + 1e-6); if (L.P.length < 2) return;
      ctx.save(); ctx.strokeStyle = V99A.kinds.fish.col; ctx.lineWidth = i === V99_SEL ? 2 : 1.2; ctx.setLineDash([]); ctx.beginPath(); L.P.forEach((p, k) => (k ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1])))); ctx.stroke();
      ctx.setLineDash([3, 3]); ctx.beginPath(); L.P.forEach((p, k) => (k ? ctx.lineTo(sx(p[0]), sy(p[2])) : ctx.moveTo(sx(p[0]), sy(p[2])))); ctx.stroke();
      ctx.fillStyle = V99A.kinds.fish.col; ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'left'; ctx.fillText(`魚道槽底（${L.sd === 'L' ? '左' : '右'}岸）`, sx(L.P[0][0]) + 4, sy(L.P[0][1]) + 12); ctx.restore(); }); }); } catch (e) { console.error('v144 fish prof', e); }
  };
  const _xf = rvDxfProfile; rvDxfProfile = function (D, X, Y, a0, b0, th) {
    _xf.apply(this, arguments);
    try { (state.att || []).forEach(a => { if (a.kind !== 'fish') return; v144FishProf(a).forEach(L => { const P = L.P.filter(p => p[0] >= a0 - 1e-6 && p[0] <= b0 + 1e-6); if (P.length < 2) return;
      D.poly(P.map(p => [X(p[0]), Y(p[1])]), 'PROF_FISH', 5, 0, false); D.poly(P.map(p => [X(p[0]), Y(p[2])]), 'PROF_FISH', 5, 0, false, 'DASHED');
      D.text(X(P[0][0]) + th * 0.3, Y(P[0][1]) - th * 1.2, th * 0.8, `魚道槽底（${L.sd === 'L' ? '左' : '右'}岸）`, 'PROF_FISH', 5); }); }); } catch (e) { console.error('v144 fish prof dxf', e); }
  };
}
// 新增魚道：掛在目前選取（或此樁號所在）的護岸，自此樁號往下游 20 m
function v144FishAdd(rvIdx) {
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return; }
  const revs = state.revs || []; if (!revs.length) { updateStatus('魚道是護岸附屬設施：請先放護岸，再在護岸卡片按「＋ 魚道」。'); return; }
  const sec = (state.sections || [])[state.selectedStaIdx], s = sec ? sec.sta : null;
  let rv = revs[rvIdx ?? state.rvSel] || null;
  if (!rv && s !== null) rv = revs.find(r => { const L = rvLim(r); return s >= L.a && s <= L.b; }) || null;
  if (!rv) rv = revs[0];
  const L = rvLim(rv), dir = getDesignZ(L.b) <= getDesignZ(L.a) ? 1 : -1;   // 往下游（設計高較低那端）
  let s0 = s !== null && s >= L.a && s <= L.b ? s : L.a, s1 = s0 + dir * 20; s1 = Math.max(L.a, Math.min(L.b, s1)); if (Math.abs(s1 - s0) < 1) { s1 = Math.max(L.a, Math.min(L.b, s0 - dir * 20)); }
  pushUndoSnapshot(); state.att = state.att || []; state.att.push(v99Norm({ host: 'rv', hid: rv.id, at: 'toe', kind: 'fish', s0: Math.min(s0, s1), s1: Math.max(s0, s1) }));
  V99_SEL = state.att.length - 1; V99_OPEN = true; rebuildAlignmentAndSections();
  try { const w = V91W.find(x => x.k === 'rv'); if (w) { V91.work.add('rv'); v91RailApply(); v91WGo(w); } } catch (e) { }
  v99UI(true); setTimeout(() => { const b = document.getElementById('v99Att'); if (b) b.scrollIntoView({ block: 'center' }); }, 80);
  updateStatus(`🐟 已在「${rvName(rv)}」牆趾新增魚道（${formatStation(Math.min(s0, s1))}～${formatStation(Math.max(s0, s1))}）：靠岸側用護岸牆、槽底＝護岸基礎頂、外牆頂不超過護岸頂；起訖、槽寬、牆高在護岸分頁「附掛工」改。`);
}
{ const _ak = v100AttAddKind; v100AttAddKind = function (kind) { if (kind === 'fish') return v144FishAdd(); return _ak.apply(this, arguments); }; }
// 附掛工清單：魚道只能掛護岸牆趾；加「＋ 魚道」鈕
{ const _ui = v99UI; v99UI = function (force) {
    (state.att || []).forEach(a => { if (a.kind === 'fish') { a.host = 'rv'; a.at = 'toe'; } });
    const r = _ui.apply(this, arguments);
    try { const box = document.getElementById('v99Att'); if (box && !box.querySelector('.v144fish')) { const b = box.querySelector('button.btn.primary'); if (b) b.insertAdjacentHTML('afterend', ' <button class="btn v144fish" onclick="v144FishAdd()" title="魚道是護岸附屬設施：掛在選取的護岸牆趾，沿護岸往下游；靠岸側用護岸牆">🐟 ＋ 魚道</button>'); } } catch (e) { }
    return r;
  }; }
{ const _st = v99Set; v99Set = function (i, k, el) { const a = (state.att || [])[i]; if (a && a.kind === 'fish' && (k === 'host' || k === 'at')) { updateStatus('魚道只能掛在護岸牆趾（護岸附屬設施）。'); v99UI(true); return; } const r = _st.apply(this, arguments); const b = (state.att || [])[i]; if (b && b.kind === 'fish') { b.host = 'rv'; b.at = 'toe'; } return r; }; }
// 名冊：「魚道」改成附掛工（舊的固床工式魚道不再列出）
{ const _ci = catItems; catItems = function () { const A0 = _ci.apply(this, arguments); if (!v144FishOn()) return A0; const A = A0.filter(it => it.id !== 'sl:fw');
    if (!A.some(it => it.id === 'att:fish')) A.push({ id: 'att:fish', g: '9', name: '魚道（護岸附屬設施）', sub: '掛在護岸牆趾，沿護岸往下游；靠岸側用護岸牆、槽底＝護岸基礎頂', code: '附掛工', mat: ['混凝土'], kind: 'att', type: 'fish', alias: '魚道 魚梯 附掛 fw' });
    return A; }; }
// 舊專案（或其他方式產生）的魚道結構物 fw → 轉成護岸附屬魚道（該岸有護岸時）
function v144FwConvert() {
  if (!v144FishOn()) return 0; const L = (state.structs || []).filter(st => st.type === 'sill' && st.sty === 'fw' && !st.par); if (!L.length) return 0;
  let n = 0; const msg = [];
  L.forEach(st => { try {
    const P = TCO_S.fw.getParams(st.sp || {}), d = st.dir < 0 ? -1 : 1, rs = +P.side === -1 ? -1 : 1, b = (rs > 0) === (d > 0) ? 'R' : 'L';
    let rv = null; (state.revs || []).forEach(r => { if (r.side !== b || r.ign) return; const Q = rvLim(r); if (st.sta >= Q.a - 1e-6 && st.sta <= Q.b + 1e-6) rv = rv || r; });
    if (!rv) return;
    const Ln = Math.max(2, +st.p.d1 || 20), Q = rvLim(rv), s0 = st.sta, s1 = Math.max(Q.a, Math.min(Q.b, st.sta + d * Ln));
    const p = { b: (+P.b || 100) / 100, t: (+P.t || 30) / 100, h: (+P.h || 120) / 100, s: (+P.s || 40) / 100, bs: (+P.bs || 200) / 100, hb: ((+P.ha || 50) + (+P.hb || 70)) / 200, tb: ((+P.ta || 30) + (+P.tb || 50)) / 200, kg: 90 };
    state.att = state.att || []; state.att.push(v99Norm({ host: 'rv', hid: rv.id, at: 'toe', kind: 'fish', s0: Math.min(s0, s1), s1: Math.max(s0, s1), p }));
    const i = state.structs.indexOf(st); if (i >= 0) state.structs.splice(i, 1); n++; msg.push(`${st.name}→${rvName(rv)} 魚道`);
  } catch (e) { console.warn('v144 fw convert', e); } });
  if (n) { state.structSel = -1; V144.fwMsg = `🐟 魚道改為護岸附屬設施：${msg.join('、')}（護岸分頁「附掛工」可改起訖與尺寸）`; }
  return n;
}
// 只在開舊專案時轉（作業中不動結構物清單）
function v144FwConvertNow() {
  if (V144.cv) return 0; V144.cv = 1; let n = 0;
  try { n = v144FwConvert(); if (n) { ST_SIG = ''; rebuildAlignmentAndSections(); setTimeout(() => { try { updateStatus(V144.fwMsg); v99UI(true); stRenderUI(); } catch (e) { } }, 50); } } finally { V144.cv = 0; }
  return n;
}
{ const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments); try { v144FwConvertNow(); } catch (e) { console.warn('v144 fw', e); } return r; }; }

/* ======================= 119 現地橫斷面：主結構物上色、其餘一律灰 ======================= */
// 範圍：專頁那座結構物的現地橫斷窗、主畫面選取結構物時的大橫斷面（只有該結構物所在樁號）。只改螢幕，出圖／DXF 不變。
function v144DimOn() { try { return localStorage.getItem('dizhu.v144dim') !== '0'; } catch (e) { return true; } }
function v144DimSet(on) { try { localStorage.setItem('dizhu.v144dim', on ? '1' : '0'); } catch (e) { } document.querySelectorAll('.v144-dim').forEach(c => { c.checked = !!on; }); requestRedraw(); }
function v144Prim() {
  try { if (typeof PG !== 'undefined' && PG.on) { if (PG.kind !== 'st') return null; const o = pgObj(); return o || null; } } catch (e) { }
  const st = (state.structs || [])[state.structSel]; return st || null;
}
function v144AtSec(st, sec) {   // 該結構物畫在這個斷面（含落差點在下游趾的型式，例 stf）
  if (stAtSec(sec).includes(st)) return true;
  try { const d = st.dir < 0 ? -1 : 1, o = typeof v100DropOff === 'function' ? v100DropOff(st) : 0; return Math.abs(sec.sta - (st.sta + d * o)) < 0.03; } catch (e) { return false; }
}
function v144Rgba(c) {
  if (typeof c !== 'string') return null; let m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]; }
  m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(c);
  return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
}
const V144C = { dimS: [82, 97, 116], dimT: [100, 116, 139], amber: [251, 191, 36] };
function v144Col(c, mode, kind) {
  const q = v144Rgba(c); if (!q || q[3] === 0) return c; const [r, g, b, a] = q, near = (x, y, z, t) => Math.abs(r - x) <= t && Math.abs(g - y) <= t && Math.abs(b - z) <= t, rg = (v, al) => `rgba(${v[0]},${v[1]},${v[2]},${al})`;
  if (mode === 'bg') {
    if (r >= 215 && g >= 215 && b >= 215) return rg([139, 151, 168], a);
    if (near(59, 130, 246, 6)) return rg([59, 130, 246], +(a * 0.45).toFixed(3));
    if (near(255, 107, 136, 8)) return rg([148, 163, 184], +(a * 0.45).toFixed(3));
    return c;
  }
  if (mode === 'dim') {
    if (kind === 'f') return rg(V144C.dimS, a < 0.5 ? Math.min(a, 0.06) : 0.5);
    if (kind === 't') return rg(V144C.dimT, Math.min(1, a));
    return rg(V144C.dimS, Math.min(1, a));
  }
  if (mode === 'main') {
    if (near(255, 79, 216, 6) || near(255, 122, 224, 8) || near(217, 70, 239, 6)) return rg(V144C.amber, a);
    if (near(226, 232, 240, 3)) return rg([255, 255, 255], a);
  }
  return c;
}
function v144Install() {
  const cv = document.getElementById('cadCanvas'); if (!cv) return null; const c = cv.getContext('2d'); if (c._v144) return c; c._v144 = 1;
  const S0 = c.stroke, F0 = c.fill, T0 = c.fillText, ST0 = c.strokeText, FR0 = c.fillRect, SR0 = c.strokeRect;
  const act = t => V144.on && V144.mode && t === V144.ctx;
  c.stroke = function () {
    if (!act(this)) return S0.apply(this, arguments);
    const ss = this.strokeStyle, lw = this.lineWidth, T = this.getTransform(), s = (Math.hypot(T.a, T.b) / (window.devicePixelRatio || 1)) || 1;
    if (ss === '#ff4fd8' && !this.getLineDash().length && lw * s >= 1.2) return S0.apply(this, arguments);   // 參數反亮：照舊洋紅
    const m = V144.mode, n = v144Col(ss, m, 's');
    if (m === 'main') { const th = typeof V102T !== 'undefined' ? V102T.on : null, sb = this.shadowBlur, sc = this.shadowColor, big = lw * s >= 0.85;
      if (th !== null) V102T.on = false; this.strokeStyle = n;
      if (big) { const ws = typeof v102ThinMap === 'function' && th ? v102ThinMap(lw * s) : lw * s; this.lineWidth = Math.max(1.4, ws * 1.7) / s; this.shadowColor = 'rgba(255,255,255,0.35)'; this.shadowBlur = 3; }
      try { return S0.apply(this, arguments); } finally { if (th !== null) V102T.on = th; this.strokeStyle = ss; this.lineWidth = lw; this.shadowBlur = sb; this.shadowColor = sc; } }
    this.strokeStyle = n; try { return S0.apply(this, arguments); } finally { this.strokeStyle = ss; }
  };
  const wrapF = (F, kind, prop) => function () { if (!act(this)) return F.apply(this, arguments); const o = this[prop], n = v144Col(o, V144.mode, kind); if (n === o) return F.apply(this, arguments); this[prop] = n; try { return F.apply(this, arguments); } finally { this[prop] = o; } };
  c.fill = wrapF(F0, 'f', 'fillStyle'); c.fillRect = wrapF(FR0, 'f', 'fillStyle'); c.fillText = wrapF(T0, 't', 'fillStyle');
  c.strokeText = wrapF(ST0, 's', 'strokeStyle'); c.strokeRect = wrapF(SR0, 's', 'strokeStyle');
  return c;
}
function v144With(mode, f, self, args) { if (!V144.on) return f.apply(self, args); const o = V144.mode; V144.mode = mode; try { return f.apply(self, args); } finally { V144.mode = o; } }
{ const _r = drawSingleCrossSectionBox_raw; drawSingleCrossSectionBox_raw = function (sec, bx, by, bw, bh, isLarge) {
    let st = null; try { st = isLarge && !V144.on && v144DimOn() && state.viewMode === 'CROSS' ? v144Prim() : null; if (st && !(sec && v144AtSec(st, sec))) st = null; } catch (e) { st = null; }
    if (!st) return _r.apply(this, arguments);
    const c = v144Install(); if (!c || c !== ctx) return _r.apply(this, arguments);
    V144.on = 1; V144.ctx = ctx; V144.prim = st; V144.mode = 'bg';
    try { return _r.apply(this, arguments); } finally { V144.on = 0; V144.mode = null; V144.prim = null; }
  }; }
{ const _d = rvDrawCross; rvDrawCross = function () { return v144With('dim', _d, this, arguments); }; }
{ const _d = stDrawCross; stDrawCross = function () { if (!V144.on) return _d.apply(this, arguments); V144.inSt = (V144.inSt || 0) + 1; try { return v144With('dim', _d, this, arguments); } finally { V144.inSt--; } }; }
{ const _p = stPlace; stPlace = function (st) { if (V144.on && V144.inSt > 0 && V144.mode && V144.mode !== 'bg') V144.mode = st === V144.prim ? 'main' : 'dim'; return _p.apply(this, arguments); }; }
if (typeof dzExLeader === 'function') { const _d = dzExLeader; dzExLeader = function () { return v144With('dim', _d, this, arguments); }; }
if (typeof v102Paint === 'function') { const _d = v102Paint; v102Paint = function () { return v144With(null, _d, this, arguments); }; }
if (typeof v92Hook === 'function') { const _d = v92Hook; v92Hook = function (k) { return v144With(k === 'st' ? 'main' : 'dim', _d, this, arguments); }; }
function v144SetUI() {
  const pop = document.getElementById('uimSetPop'); if (!pop || pop.querySelector('.v144-dim')) return;
  const d = document.createElement('div');
  d.innerHTML = `<label class="uim-row" style="gap:6px;cursor:pointer;padding:2px;color:#0f172a;font-size:13px;" title="選取結構物（或開它的專頁）時，現地橫斷面只把它畫成白色加粗，其餘護岸、結構物、附掛工一律灰；洋紅只留給參數反亮。只影響螢幕，出圖與 DXF 不變。"><input type="checkbox" class="v144-dim"${v144DimOn() ? ' checked' : ''} onchange="v144DimSet(this.checked)"> 現地橫斷淡化其他（主結構物突顯）</label>`;
  pop.appendChild(d);
}
window.addEventListener('load', () => { [200, 1400, 3200].forEach(t => setTimeout(() => { try { v144SetUI(); } catch (e) { } }, t)); });
if (typeof uimPop === 'function') { const _up = uimPop; uimPop = function () { try { v144SetUI(); } catch (e) { } return _up.apply(this, arguments); }; }
