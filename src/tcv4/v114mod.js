/* ============================================================================
   v11.4（105 號方案 C）：原圖型式的壩翼改由防砂壩引擎（stGeo／ST_W）畫
   - 壩身＝原工具（只留壩身：該型式翼參數歸零再跑，或以交接面裁切），壩翼＝防砂壩引擎
   - 交接面：溢洪口邊（正視圖頂緣自中央往外第一次高於溢洪口底處，或只留壩身時的壩身端）
   - 翼斷面在交接面對齊壩身斷面（上下游面），坡度 s4／s5（上）、s2／s3（下）自交接面起算
   - 數量：原圖數量扣原翼（只留壩身重算；裁切部分依正視圖面積×斷面厚比例），另列壩翼列
   ============================================================================ */
const V114 = {
  W: {   // 有壩翼型式：z＝只留壩身時歸零的翼參數；j＝交接面求法（rise：溢洪口邊／ext：只留壩身之端）；off＝預設關
    cdam: { z: { p_WtL: 0, p_WtR: 0, p_HuL: 0, p_HuR: 0 }, j: 'ext' },
    comb: { j: 'rise' },
    steel: { z: { p_L_wL: 0, p_L_wR: 0 }, j: 'rise' },
    dsr: { j: 'rise', off: 1 },
    scd: { z: { p_W_wing_L: 0, p_W_wing_R: 0 }, j: 'rise' },
    n1: { z: { inp_W_wing_L: 0, inp_W_wing_R: 0 }, j: 'rise' },
    gsp: { j: 'rise' },
    gcg: { z: { p_Ls: 0, p_Lr: 0 }, j: 'rise' },
    s0603: { z: { p_eL: 0, p_eR: 0 }, j: 'ext' }
  },
  N: ['r0607', 'e606', 'a0608', 'g604', 'f0605', 'tro', 'tzs', 'cst'],   // 原本無壩翼：選項（預設關）
  JC: new Map(), VC: new Map(), FC: new Map(), XC: new Map()
};
function v114Cfg(sty) { return V114.W[sty] || (V114.N.includes(sty) ? { j: 'ext', off: 1, nw: 1 } : null); }
function v114Able(st) { return !!(st && st.type === 'sill' && st.sty && SLT[st.sty] && typeof TCO_S !== 'undefined' && TCO_S[st.sty] && v114Cfg(st.sty)); }
function v114On(st) { if (!v114Able(st)) return false; const c = v114Cfg(st.sty), f = st.sp && st.sp.__wg; return c.off ? f === '1' : f !== '0'; }
function v114BaseSp(st) { return Object.assign({}, st.sp || {}, v114Cfg(st.sty).z || {}, { __wg: '0' }); }
function v114Ps(sty, sp) { return { type: 'sill', sty, sp, name: '', p: {}, w: { L: {}, R: {} } }; }

/* ---- 幾何小工具 ---- */
function v114Segs(A, all) { A = A || []; const W = all ? [] : A.filter(q => !q.c || /^#fff(fff)?$/i.test(q.c)), B = W.length ? W : A, s = []; B.forEach(q => { const P = q.p || []; for (let i = 0; i + 1 < P.length; i++) s.push([P[i], P[i + 1]]); if (q.cl && P.length > 2) s.push([P[P.length - 1], P[0]]); }); return s; }
function v114Top(segs, x) { let z = -Infinity; segs.forEach(([p, q]) => { const a = Math.min(p[0], q[0]), b = Math.max(p[0], q[0]); if (x < a - 1e-6 || x > b + 1e-6) return; const zz = b - a < 1e-6 ? Math.max(p[1], q[1]) : p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); z = Math.max(z, zz); }); return z; }
function v114Bot(segs, x) { let z = Infinity; segs.forEach(([p, q]) => { const a = Math.min(p[0], q[0]), b = Math.max(p[0], q[0]); if (x < a - 1e-6 || x > b + 1e-6) return; const zz = b - a < 1e-6 ? Math.min(p[1], q[1]) : p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); z = Math.min(z, zz); }); return z; }
function v114URange(segs, z) { let a = Infinity, b = -Infinity; segs.forEach(([p, q]) => { const lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]); if (z < lo - 1e-6 || z > hi + 1e-6) return; if (hi - lo < 1e-6) { a = Math.min(a, p[0], q[0]); b = Math.max(b, p[0], q[0]); return; } const u = p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]); a = Math.min(a, u); b = Math.max(b, u); }); return b >= a ? [a, b] : null; }
function v114Half(P, x0, sg) {   // Sutherland–Hodgman：保留 sg×(x−x0) ≥ 0
  const out = [], n = P.length, In = q => sg * (q[0] - x0) >= -1e-9, X = (a, b) => { const t = (x0 - a[0]) / ((b[0] - a[0]) || 1e-12); return [x0, a[1] + (b[1] - a[1]) * t]; };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ia = In(a), ib = In(b); if (ia) out.push(a); if (ia !== ib) out.push(X(a, b)); }
  return out;
}
function v114Cut(pts, lo, hi) {   // 折線保留 lo ≤ x ≤ hi 的部分 → 多段
  const out = []; let cur = null; const E = 1e-7;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], dx = b[0] - a[0]; let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-12) { if (a[0] < lo - E || a[0] > hi + E) { t0 = 1; t1 = 0; } }
    else { const ta = (lo - a[0]) / dx, tb = (hi - a[0]) / dx; t0 = Math.max(0, Math.min(ta, tb)); t1 = Math.min(1, Math.max(ta, tb)); }
    if (t1 - t0 < 1e-9) { cur = null; continue; }
    const P0 = [a[0] + dx * t0, a[1] + (b[1] - a[1]) * t0], P1 = [a[0] + dx * t1, a[1] + (b[1] - a[1]) * t1];
    if (cur && t0 < 1e-9) cur.push(P1); else { cur = [P0, P1]; out.push(cur); }
    if (t1 < 1 - 1e-9) cur = null;
  }
  return out;
}
function v114ClipPrims(A, lo, hi, ix) {   // 原圖圖元（{p,cl,c,f,d}）裁到 lo ≤ x ≤ hi（ix＝x 所在索引）
  const sw = ix ? (q => q.map(v => [v[1], v[0]])) : (q => q);
  const out = []; (A || []).forEach(q => { const P = sw(q.p || []); if (P.length < 2) return; let xmn = Infinity, xmx = -Infinity; P.forEach(v => { xmn = Math.min(xmn, v[0]); xmx = Math.max(xmx, v[0]); });
    if (xmn >= lo - 1e-7 && xmx <= hi + 1e-7) { out.push(q); return; } if (xmx < lo || xmn > hi) return;
    if (q.cl && P.length > 2) { const C = v114Half(v114Half(P, lo, 1), hi, -1); if (C.length >= 3) out.push(Object.assign({}, q, { p: sw(C) })); return; }
    v114Cut(P, lo, hi).forEach(s => out.push(Object.assign({}, q, { p: sw(s), cl: false }))); });
  return out;
}

/* ---- 交接面（快取：型式＋原圖參數） ---- */
let _v114SV = null;   // 原 sltViews（未包裝）
function v114J(st) {
  const key = st.sty + '|' + JSON.stringify(st.sp || {}); let J = V114.JC.get(key); if (J) return J;
  const cfg = v114Cfg(st.sty), spF = Object.assign({}, st.sp || {}, { __wg: '0' }), spB = v114BaseSp(st);
  const VF = _v114SV(v114Ps(st.sty, spF)) || {}, VB = _v114SV(v114Ps(st.sty, spB)) || {};
  const RB = sltRun(v114Ps(st.sty, spB)), env = SLT[st.sty].env(RB.P, spB);
  J = { key, env, j: cfg.j, side: {} };
  const sB = v114Segs(VB.elev), sBa = v114Segs(VB.elev, true);
  let bx0 = 0, bx1 = 0; sBa.forEach(([p, q]) => { bx0 = Math.min(bx0, p[0], q[0]); bx1 = Math.max(bx1, p[0], q[0]); });
  if (cfg.j === 'ext') {   // 壩身端：各高程端點取最內者（端面斜收時不留縫；外凸部分裁掉、數量依比例扣）
    const S0 = sBa; let z0 = Infinity, z1 = -Infinity; S0.forEach(([p, q]) => { z0 = Math.min(z0, p[1], q[1]); z1 = Math.max(z1, p[1], q[1]); });
    ['L', 'R'].forEach(sd => { const sg = sd === 'L' ? -1 : 1; let x = sd === 'L' ? -bx0 : bx1;
      const M = []; if (z1 > z0) for (let i = 1; i < 40; i++) { const z = z0 + (z1 - z0) * i / 40; let m = -Infinity; S0.forEach(([p, q]) => { const lo = Math.min(p[1], q[1]), hi = Math.max(p[1], q[1]); if (z < lo - 1e-9 || z > hi + 1e-9) return; const xx = hi - lo < 1e-9 ? Math.max(sg * p[0], sg * q[0]) : sg * (p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); m = Math.max(m, xx); }); if (m > 0.3) M.push(m); }
      if (M.length) { const mx = Math.max(...M); x = Math.min(x, ...M.filter(m => m >= 0.5 * mx)); }
      if (!(x > 0.3)) x = (sd === 'L' ? (env.whL ?? env.w / 2) : (env.whR ?? env.w / 2)) || 1;
      const z = v114Top(S0, sg * (x - 0.03)); J.side[sd] = { x: +x.toFixed(3), zt: Number.isFinite(z) ? z : 0 }; });
    const zt = Math.max(J.side.L.zt, J.side.R.zt); J.h1 = Math.max(0, +zt.toFixed(3)); J.s1 = 0; J.zF = J.h1;
  } else {
    const sF = v114Segs(VF.elev); let f0 = 0, f1 = 0; sF.forEach(([p, q]) => { f0 = Math.min(f0, p[0], q[0]); f1 = Math.max(f1, p[0], q[0]); });
    const H = [];
    const zc = Math.max(0, v114Top(sF, 0));
    ['L', 'R'].forEach(sd => { const sg = sd === 'L' ? -1 : 1, ext = sd === 'L' ? -f0 : f1, dx = 0.01, T = x => v114Top(sF, sg * x); let x = 0, xj = null;
      for (; x <= ext; x += dx) { if (T(x) > zc + 0.01) { xj = Math.max(0, x - dx); break; } }
      if (xj === null) { x = 0; for (; x <= ext; x += dx) if (T(x) >= -0.01) { xj = x; break; } if (xj === null) xj = ext; H.push([0, 0]); }
      else { const sFa = v114Segs(VF.elev, true).concat(sBa), Ta = x => v114Top(sFa, sg * x); let k = 0; while (xj > dx && k < 60 && Ta(xj - dx) > zc + 0.01) { xj -= dx; k++; }   /* 非白線斜坡也算壩身升起處 */
        let x2 = xj + dx; while (x2 + dx <= ext && ((T(x2 + dx) - T(x2)) / dx > 0.35 || (x2 + 0.5 <= ext && (T(x2 + 0.5) - T(x2)) / 0.5 > 0.35))) x2 += dx; const h = T(x2); H.push(h > 0.05 ? [h, (x2 - xj) / h] : [0, 0]); }
      J.side[sd] = { x: +xj.toFixed(3), zt: 0 }; });
    J.h1 = +Math.max(H[0][0], H[1][0]).toFixed(2); J.s1 = J.h1 > 0 ? +((H[0][1] + H[1][1]) / 2).toFixed(2) : 0; J.zF = 0;
  }
  // 斷面（順水流）：壩身於交接高程的上下游面、基礎最寬處
  const sS = v114Segs(VB.sect); let sTop = -Infinity; sS.forEach(([p, q]) => { sTop = Math.max(sTop, p[1], q[1]); });
  const zbt = -((+env.h2 || 0) + (+env.h3 || 0)), zF = Math.min(J.zF, sTop) - 0.02, r0 = v114URange(sS, zF);
  if (r0 && r0[1] - r0[0] > 0.2 && sTop >= Math.min(J.zF, 0) - 0.3) J.top = { z: zF, a: r0[0], b: r0[1] };
  else { const rt = v114URange(sS, sTop - 0.02); J.top = { z: Math.min(J.zF, 0), a: (rt ? (rt[0] + rt[1]) / 2 : 0) - 1.1, b: (rt ? (rt[0] + rt[1]) / 2 : 0) + 1.1, def: 1 }; }   // 原圖斷面不到交接高程：翼頂厚用防砂壩預設 d1 2.2 m，置中
  let best = null; for (let i = 1; i <= 40; i++) { const z = Math.min(-0.05, zF) + (zbt + 0.02 - Math.min(-0.05, zF)) * i / 40, r = v114URange(sS, z); if (r && (!best || r[1] - r[0] > best.b - best.a + 1e-6)) best = { z, a: r[0], b: r[1] }; }
  if (best && best.z < -0.04) J.bot = best;
  J.VB = VB; J.zbt = zbt;
  if (V114.JC.size > 80) V114.JC.clear(); V114.JC.set(key, J); return J;
}
/* 引擎參數（每次 stGeo 前）：交接位置、h1／s1、d1 與 u 偏移 c、s2／s3 */
function v114Fit(st) {
  const J = v114J(st), p = st.p, sp = st.sp || {}, e = J.env;
  p.wsp = 1; st._wspSlt = 1; st.w.L.wh = J.side.L.x; st.w.R.wh = J.side.R.x;
  const n = (v, d) => (v !== undefined && v !== null && v !== '' && Number.isFinite(+v)) ? +v : d;
  p.h1 = Math.max(0, n(sp.__h1, J.h1)); p.s1 = Math.max(0, n(sp.__s1, J.s1));
  const s4 = +p.s4 || 0, s5 = +p.s5 || 0; let d1 = +e.d1 || p.d1, c = 0, s2 = 0, s3 = 0;
  if (J.top) { const zf = Math.max(0, J.top.z), t = J.top.b - J.top.a, m = (J.top.a + J.top.b) / 2; d1 = t + (s4 + s5) * zf; c = m - (s5 - s4) * zf / 2; }
  if (J.bot && J.top) { s3 = Math.max(0, Math.min(3, (J.bot.a - (c - d1 / 2)) / J.bot.z)); s2 = Math.max(0, Math.min(3, (J.bot.b - (c + d1 / 2)) / (-J.bot.z))); }
  const r4 = v => Math.round(v * 1e4) / 1e4;
  Object.assign(p, { d1: r4(Math.max(0.1, d1)), s2: r4(s2), s3: r4(s3), v114c: r4(c) });
  if (e.h2 !== undefined) p.h2 = r4(e.h2); if (e.h3 !== undefined) p.h3 = r4(e.h3); if (e.w !== undefined) p.w = r4(e.w);
  return J;
}
function v114WDef() { const d = stDefaults(); return { L: Object.assign({}, d.w.L), R: Object.assign({}, d.w.R) }; }

/* ---- 原工具：只留壩身 ---- */
{ const _r = sltRun; sltRun = function (st, draw) { return v114On(st) ? _r(v114Ps(st.sty, v114BaseSp(st)), draw) : _r(st, draw); }; }
_v114SV = sltViews;
{ const _v = sltViews; sltViews = function (st) {
    if (!v114On(st)) return _v(st);
    const J = v114J(st), k = J.key; let V = V114.VC.get(k); if (V) return V;
    const B = J.VB; V = { plan: B.plan, sect: B.sect, elev: B.elev, P: B.P, e: B.e };
    { const lo = -J.side.L.x, hi = J.side.R.x; V.elev = v114ClipPrims(B.elev, lo, hi, 0); V.plan = v114ClipPrims(B.plan, lo, hi, 1);
      if (J.j === 'rise') V.sect = (B.sect || []).filter(q => !(!q.cl && /^#94a3b8$/i.test(String(q.c || '')) && (q.p || []).every(v => v[1] >= -0.01))); }   // 原翼的側視隱藏線
    if (V114.VC.size > 60) V114.VC.clear(); V114.VC.set(k, V); return V; }; }

/* ---- 同步：外包斷面＋防砂壩壩翼 ---- */
{ const _s = sltSync; sltSync = function (st) {
    if (!v114On(st)) { if (st.p && st.p.v114c !== undefined) delete st.p.v114c; return _s(st); }
    if (st.sp.__wg === undefined) { st.sp = Object.assign({}, st.sp, { __wg: '1' }); const w = v114WDef(); st.w = { L: Object.assign(st.w.L || {}, w.L), R: Object.assign(st.w.R || {}, w.R) }; st.p.s4 = 0.1; st.p.s5 = 0.1; }
    Object.assign(st.p, { hq: 0, k: 0, k1: 0, dh: 0, nh: 0 });
    ['L', 'R'].forEach(s => { st.w[s].ns = 0; });
    v114Fit(st);
  }; }
{ const _e = stEff; stEff = function (st, side) { const e = _e(st, side); if (v114On(st) && st.w[side] && st.w[side].wh > 0) e.wh = st.w[side].wh; return e; }; }
{ const _w = v113WM; v113WM = function (st) { return v114On(st) ? null : _w(st); }; }
{ const _nw = stNoWing; stNoWing = function (st, g) { if (v114On(st)) return false; return _nw.apply(this, arguments); }; }

/* ---- stGeo：只留壩翼線（裁到交接面外），u 平移對齊壩身 ---- */
{ const _g = stGeo; stGeo = function (st) {
    if (!v114On(st)) return _g(st);
    const J = v114Fit(st), g = _g(st); if (g._v114) return g;
    const c = +st.p.v114c || 0, lo = -J.side.L.x, hi = J.side.R.x, su = a => a.map(q => [q[0] + c, q[1]]);
    const uU0 = g.uU, uD0 = g.uD; g.uU = z => uU0(z) + c; g.uD = z => uD0(z) + c; g.uUpB += c; g.uDnB += c; g.plan = su(g.plan);
    const src = g._sltLines || g.lines, keepG = Object.keys(g.lines || {}).reduce((o, k) => { o[k] = (g.lines[k] || []).filter(l => l.g); return o; }, {});
    const out = (l, ix) => { const sw = ix ? (q => q.map(v => [v[1], v[0]])) : (q => q), P = sw(l.p); return v114Cut(P, -Infinity, lo).concat(v114Cut(P, hi, Infinity)).map((s, i) => Object.assign({}, l, { p: sw(s), dim: i ? null : l.dim })); };
    const pl = [], el = [], se = [];
    (src.plan || []).forEach(l => { if (l.g) return; const t = l.t || []; if (t.includes('w') || t.includes('d1') || (t.includes('h1') && l.k !== 'step')) return; out(l, 1).forEach(q => pl.push(Object.assign(q, { p: su(q.p) }))); });
    (src.elev || []).forEach(l => { if (l.g || l.k === 'ref') return; const t = l.t || []; if (t.includes('w') && !t.includes('h1')) return; out(l, 0).forEach(q => el.push(q)); });
    (src.sect || []).forEach(l => { if (l.g) return; if (l.k === 'wing' || l.k === 'wing2') se.push(Object.assign({}, l, { p: su(l.p) })); });
    const P = (a, t, k) => ({ p: a, t, k });
    [[g.L, -1, J.side.L.x], [g.R, 1, J.side.R.x]].forEach(([S, sg, xj]) => { const bz = g.botZ(sg * xj); if (bz < -1e-6) el.push(P([[sg * xj, bz], [sg * xj, 0]], ['h1', 'v114j'], 'main')); });
    g.lines = { plan: pl.concat(keepG.plan || []), sect: se.concat(keepG.sect || []), elev: el.concat(keepG.elev || []) };
    // 壩翼正視多邊形（左右）＋DXF 外框（左翼→底→右翼）
    const wp = (S, sg, xj) => { const T = x => (x <= xj + 1e-9 ? g.topZ(sg * (xj + 1e-7)) : g.topZ(sg * x)), top = [...new Set([xj, S.x2, S.x3, S.x4].filter(x => x >= xj - 1e-9).map(x => +x.toFixed(6)))].sort((a, b) => a - b);
      const bot = [...new Set([S.x6, S.x7].filter(x => x > xj + 1e-6 && x < S.x4 - 1e-6).map(x => +x.toFixed(6)))].sort((a, b) => b - a);
      const A = [[xj, g.botZ(sg * xj)]].concat(top.map(x => [x, T(x)])).concat([[S.x4, S.zP5]]).concat(bot.map(x => [x, g.botZ(sg * x)])).concat([[xj, g.botZ(sg * xj)]]);
      return A.map(([x, z]) => [sg * x, z]); };
    const WL = wp(g.L, -1, J.side.L.x), WR = wp(g.R, 1, J.side.R.x);
    g.v114 = { J, c, WL, WR, lo, hi };
    const E0 = WL.concat([WR[0]]).concat(WR.slice(1)).concat([WL[0]]);
    g.fills = Object.assign({}, g.fills, { plan: [g.plan], sect: (g.fills.sect || []).map(su), elev: [E0].concat((g.fills.elev || []).slice(1)) });
    g._v114 = 1; return g; }; }

/* ---- 壩翼數量（防砂壩算式：斷面積沿壩軸 Simpson 積分） ---- */
function v114WingQ(st) {
  const g = stGeo(st), p = st.p, V = g.v114; if (!V) return null; const SQ = v => Math.sqrt(1 + v * v), res = {};
  [['L', g.L, -1, V.J.side.L.x], ['R', g.R, 1, V.J.side.R.x]].forEach(([sd, S, sg, xj]) => {
    const bk = [...new Set([xj, S.x2, S.x3, S.x4, S.x6, S.x7].filter(x => x >= xj - 1e-9 && x <= S.x4 + 1e-9).map(x => +x.toFixed(6)))].sort((a, b) => a - b);
    let Vv = 0, F = 0;
    for (let i = 0; i + 1 < bk.length; i++) { const a = bk[i], b = bk[i + 1], n = 24, h = (b - a) / n; if (h <= 0) continue;
      for (let k = 0; k <= n; k++) { const x = a + h * k, xx = sg * Math.min(b - 1e-7, Math.max(a + 1e-7, x)), w = (k === 0 || k === n) ? 1 : (k % 2 ? 4 : 2), top = g.topZ(xx), bot = g.botZ(xx);
        Vv += w * g.A(xx) * h / 3; const hu = Math.max(0, top - Math.max(bot, 0)), hd = Math.max(0, Math.min(top, 0) - bot); F += w * (hu * (SQ(p.s4) + SQ(p.s5)) + hd * (SQ(p.s2) + SQ(p.s3))) * h / 3; } }
    const endA = Math.max(0, g.I(S.zW) - g.I(S.zP5)); F += endA;
    res[sd] = { V: Vv, F, x0: xj, x4: S.x4, end: endA };
  });
  return res;
}
function v114Frac(st, VB, lo, hi) {   // 原圖（只留壩身）正視圖中 x 在 [lo,hi] 外的比例：fV（×斷面厚）、fA（面積）、樁數
  const k = st.sty + '|' + JSON.stringify(st.sp || {}) + '|' + lo + '|' + hi; let r = V114.FC.get(k); if (r) return r;
  const W = (VB.elev || []).filter(q => q.cl && (q.p || []).length >= 3), Pw = W.filter(q => !q.c || /^#fff(fff)?$/i.test(q.c)), polys = (Pw.length ? Pw : W).map(q => q.p);
  const sS = v114Segs(VB.sect); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  polys.forEach(P => P.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }));
  const piles = W.filter(q => { const xs = q.p.map(v => v[0]), zs = q.p.map(v => v[1]); return Math.max(...xs) - Math.min(...xs) <= 1.2 && Math.max(...zs) - Math.min(...zs) >= 2 && Math.max(...zs) <= z0 + (z1 - z0) * 0.6; });
  const pIn = piles.filter(q => { const xs = q.p.map(v => v[0]), xc = (Math.max(...xs) + Math.min(...xs)) / 2; return xc >= lo && xc <= hi; }).length;
  r = { fV: 0, fA: 0, nP: piles.length, pIn };
  if (polys.length && x1 > x0 && z1 > z0) {
    const bb = polys.map(P => { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; P.forEach(([x, z]) => { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }); return [a, b, c, d]; });
    const NX = 360, NZ = 120, dx = (x1 - x0) / NX, dz = (z1 - z0) / NZ; let tV = 0, oV = 0, tA = 0, oA = 0;
    for (let j = 0; j < NZ; j++) { const z = z0 + (j + 0.5) * dz, ur = v114URange(sS, z), t = ur ? Math.max(0.05, ur[1] - ur[0]) : 1;
      for (let i = 0; i < NX; i++) { const x = x0 + (i + 0.5) * dx; let inside = false;
        for (let m = 0; m < polys.length && !inside; m++) { const B = bb[m]; if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; const P = polys[m]; let c = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { if (((P[a][1] > z) !== (P[b][1] > z)) && (x < (P[b][0] - P[a][0]) * (z - P[a][1]) / ((P[b][1] - P[a][1]) || 1e-12) + P[a][0])) c = !c; } inside = c; }
        if (!inside) continue; tV += t; tA += 1; if (x < lo || x > hi) { oV += t; oA += 1; } } }
    r.fV = tV ? oV / tV : 0; r.fA = tA ? oA / tA : 0;
  }
  if (V114.FC.size > 80) V114.FC.clear(); V114.FC.set(k, r); return r;
}
var V114_EX0 = (typeof V114_EX0 !== 'undefined') ? V114_EX0 : null;
function v114WingEx(st) {   // 壩翼開挖＝引擎開挖（含翼）－引擎開挖（翼歸零）
  if (!V114_EX0) return null; const pl = stPlace(st), S = stSecAt(st);
  const key = JSON.stringify([st.sty, st.p, st.w, st.eq, st.sta, st.dir, pl.zS, st._bedKey || '', (S.pre || {}).sta, (S.post || {}).sta, (state.sections || []).length]); let v = V114.XC.get(key); if (v !== undefined) return v;
  const mk = w => { const t = Object.assign(Object.create(Object.getPrototypeOf(st)), st, { w, _g: null, _gk: null }); return t; };
  const z = s => Object.assign({}, st.w[s], { r1: 0, r2: 0, r3: 0, r4: 0, r5: 0, auto: false });
  try { const a = V114_EX0(mk({ L: Object.assign({}, stW(st, 'L'), { r1: stEff(st, 'L').r1, auto: false }), R: Object.assign({}, stW(st, 'R'), { r1: stEff(st, 'R').r1, auto: false, wh: st.w.R.wh }) }), true), b = V114_EX0(mk({ L: z('L'), R: z('R') }), true);
    v = a && b && a.ok && b.ok ? Math.max(0, a.V - b.V) : null; } catch (e) { console.error('v114 ex', e); v = null; }
  if (V114.XC.size > 100) V114.XC.clear(); V114.XC.set(key, v); return v;
}
{ const _sq = sltQty; sltQty = function (st, q) {
    const r = _sq(st, q); if (!v114On(st)) return r;
    try {
      const J = v114J(st), g = stGeo(st), lo = -J.side.L.x, hi = J.side.R.x, pct = v => stf(v * 100, 1) + '%';
      { const F = v114Frac(st, J.VB, lo, hi), rP = F.nP ? F.pIn / F.nP : 1;
        r.rows.forEach(x => { if (/^壩翼|結構物開挖/.test(x.it)) return; let f = null, tag = '';
          if (/樁/.test(x.it)) { if (F.nP && rP < 1) { x.v = x.u === '支' ? (Math.abs(x.v - F.nP) < 0.5 ? F.pIn : Math.round(x.v * rP)) : x.v * rP; x.fx = `${x.fx}；v11.4 只計壩身範圍的樁 ${F.pIn}／${F.nP} 支`; } return; }
          if (x.u === 'm³' && /混凝土/.test(x.it)) { f = F.fV; tag = '體積'; } else if (/模板/.test(x.it)) { f = F.fA; tag = '面積'; } else if ((x.u === 'kg' || x.u === 't') && /筋/.test(x.it)) { f = F.fV; tag = '體積'; } else if (/植筋/.test(x.it) || (/^開挖|^挖方/.test(x.it) && x.u === 'm³')) { f = F.fA; tag = '面積'; }
          if (f && f > 1e-4) { x.v = x.u === '孔' ? Math.round(x.v * (1 - f)) : x.v * (1 - f); x.fx = `${x.fx}；v11.4 扣原翼 ${pct(f)}（原圖正視${tag}在交接面外的比例）`; } });
        r.v114f = F; }
      const Q = v114WingQ(st), grade = ((r.rows.find(x => x.u === 'm³' && /混凝土/.test(x.it)) || {}).it || '').match(/(\d{3})\s*(kgf?\/cm²)?/), gtxt = grade ? grade[1] + 'kgf/cm²' : '';
      const VL = Q.L.V, VR = Q.R.V, FL = Q.L.F, FR = Q.R.F, SL = g.L, SR = g.R;
      const shp = (S, sd) => `r1=${stf(S.r1)} 1:${stf(S.rs, 0)}、r2=${stf(S.r2)}、r3=${stf(S.r3)}、r4=${stf(S.r4)}、r5=${stf(S.r5)}`;
      r.rows.push({ it: `壩翼 ${gtxt}混凝土（防砂壩式，左＋右）`, u: 'm³', v: VL + VR, fx: `左 ${stf(VL, 3)}＋右 ${stf(VR, 3)}；∫A(x)dx 自交接面（左 ${stf(J.side.L.x)}、右 ${stf(J.side.R.x)} m）至翼端，A＝∫厚度 dz（上游面 1:${st.p.s5}、下游面 1:${st.p.s4}；溢洪口底以下 1:${st.p.s3}／1:${st.p.s2}），Simpson；左翼 ${shp(SL)}；右翼 ${shp(SR)}；h1=${stf(st.p.h1)} 1:${st.p.s1}` });
      r.rows.push({ it: '壩翼模板（上下游面＋翼端面）', u: 'm²', v: FL + FR, fx: `左 ${stf(FL)}＋右 ${stf(FR)}；上下游面＝∫面高×√(1+s²)dx，翼端面＝翼端斷面積（左 ${stf(Q.L.end)}、右 ${stf(Q.R.end)} m²）` });
      const isC = x => x.u === 'm³' && /混凝土/.test(x.it) && !/樁|水中|打底|PC|^壩翼/.test(x.it), isR = x => (x.u === 'kg' || x.u === 't') && /鋼筋/.test(x.it) && !/樁/.test(x.it);
      const Vc = r.rows.filter(isC).reduce((a, x) => a + x.v, 0), RB = r.rows.filter(isR);
      if (RB.length && Vc > 1e-6) { const kg = RB.reduce((a, x) => a + x.v * (x.u === 't' ? 1000 : 1), 0), ratio = kg / Vc, u = RB[0].u, wv = ratio * (VL + VR);
        r.rows.push({ it: '壩翼鋼筋（依本型式壩身鋼筋量 kg/m³ 估算）', u, v: u === 't' ? wv / 1000 : wv, fx: `壩身鋼筋 ${stf(kg, 1)} kg ÷ 壩身混凝土 ${stf(Vc, 3)} m³ ＝ ${stf(ratio, 2)} kg/m³ × 壩翼混凝土 ${stf(VL + VR, 3)} m³（原圖無壩翼鋼筋表，以 kg/m³ 估算）` }); }
      const hasEx = r.rows.some(x => /^結構物開挖/.test(x.it));
      if (!hasEx || st.sty === 'cdam') { const ex = v114WingEx(st); if (ex !== null) { r.rows.push({ it: '壩翼開挖（防砂壩式，依地形，含邊坡）', u: 'm³', v: ex, fx: `＝防砂壩引擎開挖（含左右壩翼）－（壩翼歸零），網格法；邊坡 1:${st.p.kx}、外放 ${st.p.km} m` }); r.ex = (r.ex || 0) + ex; } }
      r.V = r.rows.filter(x => x.u === 'm³' && /混凝土/.test(x.it)).reduce((a, x) => a + x.v, 0); r.Va = r.Vs = r.V;
      r.tSeg = [['項目', '數量']].concat(r.rows.filter(x => !/^結構物開挖|^壩翼開挖/.test(x.it)).map(x => [String(x.it).slice(0, 18), `${rvF(+x.v)} ${x.u}`]));
      r.v114 = { VL, VR, FL, FR };
    } catch (e) { console.error('v114 qty', e); }
    return r; }; }

/* ---- 翼頂資訊（附掛工、v102 等） ---- */
{ const _w = v102SltWing; v102SltWing = function (st) {
    if (!v114On(st)) return _w(st); const g = stGeo(st), m = z => (g.uU(z) + g.uD(z)) / 2, f = S => ({ x2: S.x2, x3: S.x3, x4: S.x4, zW: S.zW, zIn: S.zW, zOut: S.zW });
    return { L: f(g.L), R: f(g.R), uC: m(Math.max(g.L.zW, g.R.zW)) }; }; }

/* ---- 橫斷面：h1 由壩身決定（改 h1 請用③欄位），不放 h1 把手 ---- */
{ const _h = stHandle; stHandle = function (hd) { if (hd && hd.kind === 'h1' && v114On(hd.st)) return; return _h.apply(this, arguments); }; }

/* ---- 3D：壩翼實體 ---- */
if (typeof v3dStruct === 'function') { const _v = v3dStruct; v3dStruct = function (st, O, M, E, MP) {
    const r = _v.apply(this, arguments);
    try { if (v114On(st) && getPointAndNormalAtStation(st.sta)) { const g = stGeo(st), pl = stPlace(st), W = (u, x, z) => { const w = stWorld(st, u, x); return w ? [w[0] - O[0], w[1] - O[1], pl.zS + z - O[2]] : null; };
        [g.v114.WL, g.v114.WR].forEach(P => v3dSweep(M, E, P.slice(0, -1), z => [g.uU(z), g.uD(z)], [0], W, V3D_COL.body)); } } catch (e) { console.error('v114 3d', e); }
    return r; }; }

/* ---- 標準圖：原圖（只留壩身）＋右側「壩翼（防砂壩式）」正視／平面 ---- */
{ const _sp = sltStdPrims; sltStdPrims = function (st) {
    const R = _sp(st); if (!v114On(st)) return R;
    try { const sx = st.sp && st.sp.__mir ? -1 : 1, g = stGeo(st), V = sltViews(st), P = R.P, bb = R.bb, W = Math.max(1, (g.xmax - g.xmin)), TH = Math.max(0.12, W / 90), ox = bb.x1 + W * 0.25 - (sx > 0 ? g.xmin : -g.xmax), oyE = bb.y1 - (g.maxW + 2 * TH * 3), zmin = g.zbt;
      const L = (p, c, a, ly, d) => P.push({ t: 'l', p, c, a, ly, d: d ? 1 : 0, w: 1, cl: false }), T = (x, y, s, h, c) => P.push({ t: 't', x, y, h: h || TH, s, c: c || '#ffd08a', a: 30, ly: 'STD_TEXT', al: 'c', va: 'b', rot: 0 });
      (V.elev || []).forEach(q => L((q.cl ? q.p.concat([q.p[0]]) : q.p).map(([x, z]) => [ox + sx * x, oyE + z]), '#94a3b8', 8, 'STD_STRUCT', 0));
      g.lines.elev.forEach(l => { L(l.p.map(([x, z]) => [ox + sx * x, oyE + z]), '#ffffff', 7, 'STD_STRUCT', l.k === 'hid'); if (l.dim) { const a = l.p[0], b = l.p[l.p.length - 1]; T(ox + sx * (a[0] + b[0]) / 2, oyE + (a[1] + b[1]) / 2 + TH * 0.4, l.dim, TH * 0.8, '#22d3ee'); } });
      T(ox + sx * (g.xmin + g.xmax) / 2, oyE + g.maxW + TH * 3, '壩翼（防砂壩式）正視圖：白線＝壩翼，灰線＝原圖壩身', TH * 1.3);
      T(ox + sx * (g.xmin + g.xmax) / 2, oyE + zmin - TH * 2.5, `交接面 左 ${stf(-g.v114.lo)} m／右 ${stf(g.v114.hi)} m；h1=${stf(st.p.h1)} 1:${st.p.s1}；壩翼參數同防砂壩（r1～r5、rs、s4、s5）；原圖中的壩翼以本圖為準`, TH * 0.9, '#fde047');
      const ux = Math.max(...g.plan.map(q => q[0])) - Math.min(...g.plan.map(q => q[0])), oyP = oyE + zmin - TH * 6 - ux;
      (V.plan || []).forEach(q => L((q.cl ? q.p.concat([q.p[0]]) : q.p).map(([u, x]) => [ox + sx * x, oyP - u]), '#94a3b8', 8, 'STD_STRUCT', 0));
      g.lines.plan.forEach(l => L(l.p.map(([u, x]) => [ox + sx * x, oyP - u]), '#ffffff', 7, 'STD_STRUCT', l.k === 'hid' || l.k === 'base'));
      T(ox + sx * (g.xmin + g.xmax) / 2, oyP + TH * 2 + Math.max(...g.plan.map(q => -q[0])), '壩翼（防砂壩式）平面圖', TH * 1.1);
      bb.x1 = Math.max(bb.x1, ox + (sx > 0 ? g.xmax : -g.xmin) + TH * 4); bb.y0 = Math.min(bb.y0, oyP - ux - TH * 4);
    } catch (e) { console.error('v114 std', e); }
    return R; }; }

/* ---- 左側卡片：③ 左右壩翼（防砂壩式） ---- */
function v114SetWg(on) {
  const st = state.structs[state.structSel]; if (!v114Able(st)) return; pushUndoSnapshot(); const sp = Object.assign({}, st.sp || {});
  if (on) { sp.__wg = '1'; let s = null; try { s = sp.__wgw ? JSON.parse(sp.__wgw) : null; } catch (e) { s = null; } const d = v114WDef(); st.w = { L: Object.assign({}, st.w.L, (s && s.w && s.w.L) || d.L), R: Object.assign({}, st.w.R, (s && s.w && s.w.R) || d.R) }; st.p.s4 = s && Number.isFinite(s.s4) ? s.s4 : 0.1; st.p.s5 = s && Number.isFinite(s.s5) ? s.s5 : 0.1; if (s && s.eq !== undefined) st.eq = !!s.eq; }
  else { if (v114On(st)) sp.__wgw = JSON.stringify({ w: st.w, s4: st.p.s4, s5: st.p.s5, eq: st.eq }); sp.__wg = '0'; st.eq = false; }
  st.sp = sp; sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections();
  updateStatus(`🧱 ${st.name}：壩翼${on ? '改由防砂壩引擎畫（參數同防砂壩，左右各自）' : '恢復原工具'}。`);
}
function v114SetHS(k, el) {
  const st = state.structs[state.structSel]; if (!v114On(st)) return; const v = parseFloat(el.value); pushUndoSnapshot(); const sp = Object.assign({}, st.sp);
  if (el.value === '' || !Number.isFinite(v)) delete sp['__' + k]; else sp['__' + k] = Math.max(0, v);
  st.sp = sp; sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections();
}
function v114CardHTML(st) {
  const cfg = v114Cfg(st.sty); if (!cfg) return ''; const on = v114On(st);
  const tog = `<label style="font-size:11px;display:flex;gap:6px;align-items:center;margin-top:3px;" title="勾選：壩翼由防砂壩引擎畫（r1～r5、rs、s4、s5、依地面、右翼＝左翼、翼頂把手、反亮、開挖與數量全同防砂壩）；取消：${cfg.nw ? '無壩翼' : '恢復原工具的翼'}"><input type="checkbox" ${on ? 'checked' : ''} onchange="v114SetWg(this.checked)"> ${cfg.nw ? '加壩翼（防砂壩式，左右各自）' : '壩翼用防砂壩式（取消＝原工具的翼）'}</label>`;
  if (!on) return `\u0001v114w\u0002③ 壩翼（防砂壩式）\u0003` + tog + `<div style="font-size:10px;color:var(--text-muted);margin-top:2px;line-height:1.5;">${cfg.nw ? '此型式原本沒有壩翼；勾選後兩岸長出與防砂壩相同的左右壩翼（預設 r1 10 m、1:10、r2 5 m…），接在壩身兩端。' : (cfg.off ? '此型式預設維持原工具的翼（修復壩的翼是加在既有壩頂的薄層，改成防砂壩式會長出到基礎的實心翼）；需要時再勾選。' : '目前使用原工具的翼（見上方對照卡）。')}</div>`;
  const g = stGeo(st), J = g.v114 && g.v114.J, sel = st, f2 = v => +(+v).toFixed(3);
  const one = (k, v, step, tip) => `<input type="number" class="input-num" style="width:62px;" step="${step}" value="${f2(v)}" title="${escAttr(tip)}" onchange="v114SetHS('${k}',this)">`;
  const rows = [{ lab: '溢洪口側高 h1', tip: '壩身溢洪口邊起，壩翼內側線高（預設＝原圖溢洪口側高；空白＝預設）', one: one('h1', st.p.h1, 0.1, `預設 ${J ? J.h1 : ''} m`) },
    { lab: '溢洪口側坡 1:s1', tip: '溢洪口側線斜率（預設＝原圖；空白＝預設）', one: one('s1', st.p.s1, 0.05, `預設 1:${J ? J.s1 : ''}`) }];
  ['r1', 'rs', 'r2', 'r3', 'r4', 'r5'].forEach(k => { const q = ST_W.find(x => x[0] === k), nm = q[1].replace(/　.*$/, '').replace('壩翼', '').replace('壩體', '體'), st1 = k === 'rs' ? 1 : 0.1;
    const cell = sd => (sel.eq && sd === 'R') ? `<span style="opacity:.6;font-size:10.5px;color:var(--text-muted);">＝左</span>` : stInp('w.' + sd + '.' + k, st1, 62, (sd === 'L' ? '左翼' : '右翼') + nm);
    rows.push({ lab: nm, tip: q[1], L: cell('L'), R: cell('R') });
    if (k === 'r1') { const ck = sd => (sel.eq && sd === 'R') ? '' : `<label style="font-size:10px;color:var(--text-muted);display:flex;gap:3px;align-items:center;" title="r1 依地面自動"><input type="checkbox" ${sel.w[sd].auto ? 'checked' : ''} onchange="stSetFlag('w.${sd}.auto',this.checked)">自動 <span id="stAuto_${sd}" style="color:var(--cad-amber);"></span></label>`;
      rows.push({ lab: '<span style="font-weight:400;">r1 依地面</span>', tip: 'r1 依地面自動', L: ck('L'), R: ck('R') }); } });
  rows.push({ lab: '翼下游面坡 1:s4', tip: ST_P.find(x => x[0] === 's4')[1], one: stInp('p.s4', 0.05, 62, '壩翼下游斜率 s4') }, { lab: '翼上游面坡 1:s5', tip: ST_P.find(x => x[0] === 's5')[1], one: stInp('p.s5', 0.05, 62, '壩翼上游斜率 s5') });
  return `\u0001wing\u0002③ 左右壩翼（同防砂壩）\u0003` + tog +
    `<label style="font-size:11px;color:var(--text-muted);display:flex;gap:6px;align-items:center;margin-top:3px;"><input type="checkbox" ${sel.eq ? 'checked' : ''} onchange="stSetFlag('eq',this.checked)"> 右翼＝左翼（全部參數同左）</label>` +
    stLRTable(rows, '左翼', `右翼${sel.eq ? '（同左）' : ''}`) +
    `<div style="font-size:10px;color:var(--text-muted);margin-top:3px;line-height:1.5;">面向下游。壩身照原圖，兩端自交接面（左 ${J ? stf(J.side.L.x) : ''} m、右 ${J ? stf(J.side.R.x) : ''} m，溢洪口邊）起接防砂壩壩翼；翼斷面在交接面對齊壩身上下游面（基礎坡 1:${st.p.s3}／1:${st.p.s2} 依壩身反算）。r1＝翼頂斜段（1:rs 緩升）、r2＝翼頂水平、r3＝翼端面高、r4＝翼端退階、r5＝壩體退階。橫斷面可拖「左翼頂／右翼頂」把手。</div>`;
}
{ const _p = sltParamHTML; sltParamHTML = function (st) { const h = _p.apply(this, arguments); try { return h + v114CardHTML(st); } catch (e) { console.error('v114 card', e); return h; } }; }
