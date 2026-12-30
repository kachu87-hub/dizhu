/* ============================================================================
   v14.7（2026-12-30）整合下一步 124：魚道附掛工改用完整原圖幾何。
   - 仍掛在護岸（岸別、位置跟護岸牆趾）。階數 nS≥3（2 段以上斜坡）＝原圖多階迴轉：
     各階斜坡槽＋迴轉池＋出口轉向段＋出口段（過壩段）＋不鏽鋼管全部解鎖，最上階（第二階）貼護岸、其餘各階往河側並排折返。
     階數 2（1 段斜坡）＝v14.6 沿護岸直槽（不變）。
   - 局部座標同原工具 FW_GEN 俯視圖：x（cm）沿槽、0＝下游端（迴轉池端牆）、xO＝出口段上游端；y（cm）自靠岸往河側。
     錨點＝出口端樁號 sp.__sup（往下游 sp.__dd＝±1），總長＝xO/100 由參數決定；y＝0 對齊各樁護岸牆趾（逐樁跟護岸）。
   - 靠岸側牆（sp.p_bwm）：1＝另做（原圖：頂寬 bw、背面貼護岸）；0＝用護岸牆面（不做，第二階底板直接貼護岸，數量扣除側牆）。
   - 橫斷面、平面、縱斷面、3D、DXF 都依原圖幾何（各階底板、隔牆、外側擋牆 1:mo 到基礎底 Zf、迴轉池、出口段、消能檻）。
   - 數量＝原工具 28 列（依同一組參數＝圖面幾何）＋結構物開挖（概估）；用護岸牆面時扣靠岸側牆。
   - 專頁三視圖：現地橫斷（依本系統幾何）＋原圖視圖（俯視、展開、正視、A-A～D-D，下拉切換）；標準圖頁籤＝原圖整張（實際階數）。
   ============================================================================ */
var V147 = { gen: 0, toe: new Map(), g: new Map(), std: null, cell: {} };
const V147_DZF = 793.07 - 791.78;   // 原圖入口底與外側擋牆基礎底高差（m）
const V147_CN = '一二三四五六七八九十';
const v147Stg = k => `第${V147_CN[k] || k + 1}階`;

/* ---- 參數：靠岸側牆選項、基礎底不限 700～900、反亮對應 ---- */
(function () {
  const S = TCO_S.fw, iBw = S.PR.findIndex(q => q.k === 'p_bw'), g = iBw >= 0 ? S.PR[iBw].g : 2;
  if (!S.PR.some(q => q.k === 'p_bwm')) S.PR.splice(iBw + 1, 0, { k: 'p_bwm', nm: '靠岸側牆', st: '1', min: '', max: '', def: '1', opt: [['1', '另做（原圖：頂寬 bw、背面貼護岸）'], ['0', '用護岸牆面（不做側牆）']], g });
  S.DEF.p_bwm = '1';
  const zf = S.PR.find(q => q.k === 'p_Zf'); if (zf) { zf.min = ''; zf.max = ''; zf.nm = '外側擋牆基礎底高程 m（改入口底高程時跟著平移）'; }
  const z0 = S.PR.find(q => q.k === 'p_Z0'); if (z0) z0.nm = '入口底高程 m（直槽＝下游端槽底；多階＝最下階入口）';
  const ns = S.PR.find(q => q.k === 'p_nS'); if (ns) ns.nm = '階數（第一階＝出口段；2＝沿護岸直槽，3 以上＝多階迴轉）';
  Object.assign(V145_HL, { p_nS: ['slab', 'wall', 'out', 'pool', 'exit'], p_L: ['slab', 'wall', 'out'], p_g: ['slab', 'wall', 'out'], p_dzc: ['exit'], p_pl: ['pool'], p_cg: ['exit'], p_Lo: ['exit'],
    p_npL: ['exit'], p_nps: ['exit'], p_npl: ['exit'], p_bw: ['bank'], p_bwm: ['bank'], p_Zf: ['out'], p_mo: ['wall', 'out'], p_t: ['wall', 'out', 'bank'], p_h: ['wall', 'out', 'bank', 'pool', 'exit'],
    p_s: ['slab', 'pool', 'exit'], p_b: ['ch', 'slab'], p_Z0: ['bot', 'slab', 'wall', 'out', 'pool', 'exit'], p_S: ['bot', 'slab', 'wall', 'out', 'pool', 'exit'] });
})();
const V147_NA0 = Object.assign({}, V145_NA);   // v14.6 直槽的不適用欄（已不含 p_Z0）

/* ---- 模式 ---- */
function v147NL(a) { const P = v145P(a); return Math.max(1, Math.min(6, Math.round(+P.nS) - 1)); }
function v147Full(a) { return !!(a && a.kind === 'fish' && a.host === 'rv' && a.hid && v99Rv(a) && a.sp && v147NL(a) >= 2); }
function v147NAset(a) {
  Object.keys(V145_NA).forEach(k => delete V145_NA[k]);
  if (v147Full(a)) {
    Object.assign(V145_NA, { p_side: '岸別跟所掛的護岸', p_xb: '位置＝護岸牆趾（第二階靠岸側貼護岸）' });
    if (+a.sp.p_bwm === 0) V145_NA.p_bw = '靠岸側用護岸牆面，不另做側牆';
  } else {
    Object.assign(V145_NA, V147_NA0); delete V145_NA.p_nS;
    const t = '階數 2＝沿護岸直槽，無迴轉池、出口段（階數改 3 以上才適用）';
    ['p_g', 'p_dzc', 'p_pl', 'p_cg', 'p_Lo', 'p_npL', 'p_nps', 'p_npl', 'p_Zf'].forEach(k => { V145_NA[k] = t; });
    V145_NA.p_L = '階數 2＝沿護岸直槽，長度＝附掛工起訖樁號'; V145_NA.p_bwm = '直槽靠岸側固定用護岸牆面'; V145_NA.p_bw = '直槽靠岸側用護岸牆面，不另做側牆';
  }
}

/* ---- 原工具幾何（cm；z 絕對高程）與盒體 ---- */
function v147Sp(a) { return Object.assign({}, a.sp || {}, { p_side: '1', p_xb: 0 }); }
function v147G(a) {
  const k = JSON.stringify(v147Sp(a)); let o = V147.g.get(k); if (o) return o;
  const R = TCO_S.fw.run(v147Sp(a)), g = R.P.__gfw, P = R.P; o = { R, g, P, B: v147Boxes(g, P) };
  if (V147.g.size > 60) V147.g.clear(); V147.g.set(k, o); return o;
}
function v147Boxes(g, P) {   // 同 v98 魚道 solids：{xa,xb,ya,yb,A:[底,頂]@xa,B:[底,頂]@xb,r}
  const o = [], hh = g.h / 100, ss = g.s / 100, yS = +P.bwm === 0 ? g.t : 0;
  const box = (xa, xb, ya, yb, A, B, r) => { ya = Math.max(ya, yS); if (Math.abs(xb - xa) < 1e-3 || yb - ya < 1e-3) return; o.push({ xa, xb, ya, yb, A, B, r }); };
  for (let k = 1; k <= g.nL; k++) { const xa = g.xs, xb = g.xe(k), za = g.zAt(k, xa), zb = g.zAt(k, xb);
    box(xa, xb, g.y0(k), g.y1(k), [za - ss, za], [zb - ss, zb], 'slab');
    if (k === 1 && !yS) box(xa, xb, 0, g.t, [za - ss, za + hh], [zb - ss, zb + hh], 'bank');
    if (k < g.nL) { const xm = Math.min(g.xe(k), g.xe(k + 1)), a1 = g.zAt(k, xa), a2 = g.zAt(k + 1, xa), b1 = g.zAt(k, xm), b2 = g.zAt(k + 1, xm);
      box(xa, xm, g.y1(k), g.y0(k + 1), [Math.min(a1, a2) - ss, Math.max(a1, a2) + hh], [Math.min(b1, b2) - ss, Math.max(b1, b2) + hh], 'wall');
      if (g.xe(k) > xm + 1) box(xm, g.xe(k), g.y1(k), g.y0(k + 1), [g.zAt(k, xm) - ss, g.zAt(k, xm) + hh], [zb - ss, zb + hh], 'wall'); }
    else box(xa, xb, g.y1(k), g.y1(k) + g.t, [za - ss, za + hh], [zb - ss, zb + hh], 'out');
    g.baff(k).forEach(x => { const z = g.zAt(k, x), hb = (P.ha + P.hb) / 200, tw = (P.ta + P.tb) / 4; box(x - tw, x + tw, g.y0(k), g.y1(k), [z, z + hb], [z, z + hb], 'baf'); });
  }
  for (let k = 1; k < g.nL; k++) { const z = g.zlow[k], ya = g.y0(k), yb = g.y1(k + 1);   // 迴轉池（底＋端牆）
    if (k % 2) { box(g.t, g.xs, ya, yb, [z - ss, z], [z - ss, z], 'pool'); box(0, g.t, ya - g.t, yb + g.t, [z - ss, z + hh], [z - ss, z + hh], 'pool'); }
    else { box(g.xe2, g.xe2 + g.pl, ya, yb, [z - ss, z], [z - ss, z], 'pool'); box(g.xe2 + g.pl, g.xe2 + g.pl + g.t, ya - g.t, yb + g.t, [z - ss, z + hh], [z - ss, z + hh], 'pool'); } }
  const zo = g.Zo, z1 = g.zAt(1, g.xe(1));   // 出口轉向段、出口段（過壩段）
  box(g.xC0, g.xC3, g.y0(1), g.yo3, [z1 - ss, z1], [zo - ss, zo], 'exit'); box(g.xC0, g.xC1, g.t, g.yo3, [z1 - ss, zo + hh], [z1 - ss, zo + hh], 'exit'); box(g.xC2, g.xC3, 0, g.yo0, [z1 - ss, zo + hh], [z1 - ss, zo + hh], 'exit');
  box(g.xC3, g.xO, g.yo0, g.yo3, [zo - ss, zo], [zo - ss, zo], 'exit'); box(g.xC3, g.xO, g.yo0, g.yo0 + g.t, [zo - ss, zo + hh], [zo - ss, zo + hh], 'exit'); box(g.xC1, g.xO, g.yo3 - g.t, g.yo3, [zo - ss, zo + hh], [zo - ss, zo + hh], 'exit');
  return o;
}
function v147XEnt(g) { return g.nL % 2 ? g.xs : g.xe(g.nL); }   // 入口（最下階低端）

/* ---- 局部 ↔ 樁號、距中心（跟各樁護岸牆趾） ---- */
function v147Sta(a, x) { const g = v147G(a).g; return +a.sp.__sup + (+a.sp.__dd || 1) * (g.xO - x) / 100; }
function v147X(a, s) { const g = v147G(a).g; return g.xO - (+a.sp.__dd || 1) * (s - +a.sp.__sup) * 100; }
function v147Toes(a, sd) {
  const key = [V147.gen, a.hid, sd, typeof RV_SIG !== 'undefined' ? String(RV_SIG).length : 0, (state.sections || []).length].join('|'); let T = V147.toe.get(key); if (T) return T;
  T = []; (state.sections || []).forEach(sec => { try { const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null; const F = G && G.G && G.G.face; if (!F || !F[0]) return;
    const top = Math.max(...G.polys.flatMap(p => (p.pts || []).map(q => q[1]))), face = F.filter((q, i) => i === 0 || q[1] > F[i - 1][1] + 1e-6);
    T.push({ sta: sec.sta, a: F[0][0], z: F[0][1], top, face }); } catch (e) { } });
  T.sort((p, q) => p.sta - q.sta); if (V147.toe.size > 40) V147.toe.clear(); V147.toe.set(key, T); return T;
}
function v147FaceA(t, z) {   // 護岸前緣在高程 z 的距中心（牆趾以下＝牆趾，護岸頂以上＝頂前緣）
  const F = t.face || [[t.a, t.z]]; if (!Number.isFinite(z) || z <= F[0][1]) return F[0][0]; for (let i = 1; i < F.length; i++) if (z <= F[i][1]) { const A = F[i - 1], B = F[i]; return A[0] + (B[0] - A[0]) * (z - A[1]) / ((B[1] - A[1]) || 1); }
  return F[F.length - 1][0];
}
function v147ToeAt(a, sd, s, z) {   // 內插 {a（牆趾，或給 z 時為該高程護岸前緣）, z, top}；無護岸幾何時退回設計半寬
  const T = v147Toes(a, sd); if (!T.length) { const e = typeof rvEDefAt === 'function' ? rvEDefAt(s) : 5; return { a: e, z: NaN, top: NaN, none: 1 }; }
  const one = (t, out) => ({ a: z === undefined ? t.a : v147FaceA(t, z), z: t.z, top: t.top, out });
  if (s <= T[0].sta) return one(T[0], s < T[0].sta - 0.05); const n = T.length; if (s >= T[n - 1].sta) return one(T[n - 1], s > T[n - 1].sta + 0.05);
  let i = 0; while (i < n - 2 && T[i + 1].sta < s) i++; const A = T[i], B = T[i + 1], f = (s - A.sta) / ((B.sta - A.sta) || 1), aA = z === undefined ? A.a : v147FaceA(A, z), aB = z === undefined ? B.a : v147FaceA(B, z);
  return { a: aA + (aB - aA) * f, z: A.z + (B.z - A.z) * f, top: A.top + (B.top - A.top) * f };
}
function v147ZRef(a, x) { const g = v147G(a).g; return g.zAt(1, Math.max(g.xs, Math.min(g.xe(1), x))) - g.s / 100 + (+a.dz || 0); }   // 第二階底板底（靠岸側貼護岸前緣的高程）
function v147Off(a, sd, s, y) { const g = v147G(a).g, yS = +a.sp.p_bwm === 0 ? g.t : 0; return v147ToeAt(a, sd, s, v147ZRef(a, v147X(a, s))).a - (y - yS) / 100; }
function v147W(a, sd, x, y) {   // 局部 → 平面世界座標
  const s = v147Sta(a, x), gp = getPointAndNormalAtStation(s); if (!gp) return null; const q = (sd === 'L' ? -1 : 1) * v147Off(a, sd, s, y); return [gp.x - gp.nx * q, gp.y - gp.ny * q];
}

/* ---- 錨點、高程初值、範圍同步 ---- */
function v147Anchor(a) {
  if (Number.isFinite(+a.sp.__sup) && (a.sp.__dd === 1 || a.sp.__dd === -1)) return;
  const s0 = Math.min(a.s0, a.s1), s1 = Math.max(a.s0, a.s1), up = v145Up(s0, s1);   // +1＝s0 為上游端
  a.sp.__sup = up > 0 ? s0 : s1; a.sp.__dd = up > 0 ? 1 : -1;
}
function v147Sync(a) { const g = v147G(a).g, A = v147Sta(a, 0), B = v147Sta(a, g.xO); a.s0 = Math.min(A, B); a.s1 = Math.max(A, B); }
function v147Init(a, force) {
  if (!v147Full(a)) return false; v147Anchor(a);
  if (force || +a.sp.__v147 !== 1) {
    const sd = v99Sides(a)[0], g = v147G(a).g, T = v147ToeAt(a, sd, v147Sta(a, v147XEnt(g)));
    if (Number.isFinite(T.z)) { const Z0 = Math.round(T.z * 100) / 100; a.sp = Object.assign({}, a.sp, { p_Z0: Z0, p_Zf: Math.round((Z0 - V147_DZF) * 100) / 100 }); }
    if (!(+a.sp.p_S >= 1)) a.sp.p_S = TCO_S.fw.DEF.p_S;
    a.sp.__v147 = 1; a.sp.__zfix = 1;
  }
  v147Sync(a); return true;
}
{ const _i = v146Init; v146Init = function (a, force) { if (v147Full(a)) return v147Init(a, force); return _i.apply(this, arguments); }; }
{ const _d = v145Dn; v145Dn = function (a) { if (v147Full(a)) { v147Init(a); return { s: v147Sta(a, 0), d: +a.sp.__dd || 1 }; } return _d.apply(this, arguments); }; }
{ const _r = v99Ranges; v99Ranges = function (a) {
    if (!v147Full(a)) return _r.apply(this, arguments); v147Init(a);
    const al = state.alignment || {}, A0 = Number.isFinite(+al.startSta) ? +al.startSta : -1e9, A1 = Number.isFinite(+al.endSta) && +al.endSta > A0 ? +al.endSta : 1e9;
    const s0 = Math.max(A0, Math.min(a.s0, a.s1)), s1 = Math.min(A1, Math.max(a.s0, a.s1)); return s1 > s0 + 1e-3 ? [[s0, s1]] : [];
  }; }
{ const _h = v99Shape; v99Shape = function (a) { if (v147Full(a)) return []; return _h.apply(this, arguments); }; }
{ const _r = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { V147.gen++; V147.toe.clear(); return _r.apply(this, arguments); }; }

/* ---- 橫斷面切片（局部 y cm、絕對 z m） ---- */
function v147Slice(a, s) {
  const { g, P, B } = v147G(a), x = v147X(a, s), out = []; if (x < -1e-6 || x > g.xO + 1e-6) return out;
  B.forEach(b => { const x0 = Math.min(b.xa, b.xb), x1 = Math.max(b.xa, b.xb); if (x < x0 - 1e-6 || x > x1 + 1e-6) return;
    const f = (x - b.xa) / ((b.xb - b.xa) || 1), bot = b.A[0] + (b.B[0] - b.A[0]) * f, top = b.A[1] + (b.B[1] - b.A[1]) * f; let poly;
    if (b.r === 'out') { const b2 = Math.min(+P.Zf, bot), yo = b.ya + g.t + (+P.mo || 0) * (top - b2) * 100; poly = [[b.ya, b2], [yo, b2], [b.ya + g.t, top], [b.ya, top]]; }
    else if (b.r === 'bank') { poly = [[0, bot], [g.t, bot], [g.t, top], [-(Math.max(g.t, +P.bw) - g.t), top]]; }
    else poly = [[b.ya, bot], [b.yb, bot], [b.yb, top], [b.ya, top]];
    out.push({ r: b.r, poly, bot, top }); });
  // 水泥拌合現地土石回填（原圖 B-B'～D-D'）：靠岸側到最外階，各階底板底以下至外側擋牆基礎底
  const ks = []; for (let k = 1; k <= g.nL; k++) if (x >= g.xs - 1e-6 && x <= g.xe(k) + 1e-6) ks.push(k);
  if (ks.length) { const yS = +P.bwm === 0 ? g.t : 0, zs = k => g.zAt(k, x) - g.s / 100, Zf = +P.Zf, F = [[yS, zs(ks[0])]];
    ks.forEach(k => { F.push([g.y0(k), zs(k)], [g.y1(k), zs(k)]); }); const m = ks[ks.length - 1]; F.push([g.y1(m), Zf], [yS, Zf]);
    if (Math.max(...ks.map(zs)) > Zf + 0.02) out.push({ r: 'fill', poly: F, bot: Zf, top: Math.max(...ks.map(zs)) }); }
  return out;
}
{ const _sp = v99SecPolys; v99SecPolys = function (sec, a) {
    if (!v147Full(a)) return _sp.apply(this, arguments); v147Init(a); const out = [];
    v99Sides(a).forEach(sd => { const sg = sd === 'L' ? -1 : 1, dz = +a.dz || 0, S = v147Slice(a, sec.sta); if (!S.length) return;
      out.push({ sd, polys: S.map(o => o.poly.map(([y, z]) => [sg * v147Off(a, sd, sec.sta, y), z + dz])), roles: S.map(o => o.r) }); });
    return out;
  }; }

/* ---- 平面（盒體外框；沿 x 每 1 m 細分以跟中心線／護岸） ---- */
function v147PlanPolys(a, sd) {
  const { B } = v147G(a), out = [];
  B.forEach(b => { const x0 = Math.min(b.xa, b.xb), x1 = Math.max(b.xa, b.xb), n = Math.max(1, Math.ceil((x1 - x0) / 100)), P = [];
    for (let k = 0; k <= n; k++) P.push(v147W(a, sd, x0 + (x1 - x0) * k / n, b.ya)); for (let k = n; k >= 0; k--) P.push(v147W(a, sd, x0 + (x1 - x0) * k / n, b.yb));
    if (P.every(Boolean)) out.push({ r: b.r, P }); });
  return out;
}
{ const _pl = v99Plan; v99Plan = function (a) { if (v147Full(a)) return []; return _pl.apply(this, arguments); }; }
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { if (state.viewMode !== '2D') return; (state.att || []).forEach((a, i) => { if (!v147Full(a)) return; v147Init(a); v99Sides(a).forEach(sd => {
      const L = v147PlanPolys(a, sd); if (!L.length) return; ctx.save(); ctx.strokeStyle = V99A.kinds.fish.col; ctx.setLineDash([]);
      L.forEach(o => { ctx.lineWidth = o.r === 'baf' ? 0.6 : (i === V99_SEL ? 1.4 : 0.8); ctx.beginPath(); o.P.forEach((q, k) => { const s = worldToScreen2D(q[0], q[1]); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.closePath(); ctx.stroke(); });
      const g = v147G(a).g, lab = (x, y, t) => { const w = v147W(a, sd, x, y); if (!w) return; const s = worldToScreen2D(w[0], w[1]); ctx.fillText(t, s.x, s.y); };
      ctx.fillStyle = V99A.kinds.fish.col; ctx.font = '11px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      lab((g.xs + g.xe(1)) / 2, g.W / 2, '魚道'); lab(v147XEnt(g), g.y0(g.nL) + g.b / 2, '入口'); lab((g.xC3 + g.xO) / 2, (g.yo0 + g.yo3) / 2, '出口');
      ctx.restore(); }); }); } catch (e) { console.error('v147 fish plan', e); }
  };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try { (state.att || []).forEach(a => { if (!v147Full(a)) return; v147Init(a); v99Sides(a).forEach(sd => { v147PlanPolys(a, sd).forEach(o => D.poly(o.P, 'ATTACH_PLAN', 30, 0, true)); }); }); } catch (e) { console.error('v147 fish dxf', e); }
  };
}

/* ---- 縱斷面：魚道路徑（入口→各階→迴轉池→出口段，正視圖各階疊合） ---- */
function v147Path(a) {
  const { g } = v147G(a), P = [], h = g.h / 100;
  for (let k = g.nL; k >= 1; k--) { const lo = k % 2 ? g.xs : g.xe(k), hi = k % 2 ? g.xe(k) : g.xs; P.push([lo, g.zlow[k]], [hi, g.zAt(k, hi)]); }
  P.push([g.xC3, g.Zo], [g.xO, g.Zo]);
  return P.map(([x, z]) => [v147Sta(a, x), z, z + h]);
}
{ const _f = v144FishProf; v144FishProf = function (a) {
    if (!v147Full(a)) return _f.apply(this, arguments); v147Init(a); const dz = +a.dz || 0;
    return v99Sides(a).map(sd => ({ sd, P: v147Path(a).map(([s, z, w]) => [s, z + dz, w + dz]) }));
  }; }

/* ---- 3D ---- */
if (typeof v95Exo === 'function') {
  const _ex = v95Exo; v95Exo = function (O, M, E) {
    let n = _ex.apply(this, arguments) || 0;
    try { (state.att || []).forEach(a => { if (!v147Full(a)) return; v147Init(a); const { g, P, B } = v147G(a), col = V99A.kinds.fish.c3, dz = +a.dz || 0;
      v99Sides(a).forEach(sd => { const sg = sd === 'L' ? -1 : 1;
        const W = (x, y, z) => { const s = v147Sta(a, x), gp = getPointAndNormalAtStation(s); if (!gp) return null; const q = sg * v147Off(a, sd, s, y); return [gp.x - gp.nx * q - O[0], gp.y - gp.ny * q - O[1], z + dz - O[2]]; };
        B.forEach(b => { const x0 = Math.min(b.xa, b.xb), x1 = Math.max(b.xa, b.xb), m = Math.max(1, Math.ceil((x1 - x0) / 100)), R = [];
          for (let k = 0; k <= m; k++) { const x = x0 + (x1 - x0) * k / m, f = (x - b.xa) / ((b.xb - b.xa) || 1), bot = b.A[0] + (b.B[0] - b.A[0]) * f, top = b.A[1] + (b.B[1] - b.A[1]) * f;
            let Q = [[b.ya, bot], [b.yb, bot], [b.yb, top], [b.ya, top]];
            if (b.r === 'out') { const b2 = Math.min(+P.Zf, bot); Q = [[b.ya, b2], [b.ya + g.t + (+P.mo || 0) * (top - b2) * 100, b2], [b.ya + g.t, top], [b.ya, top]]; }
            if (b.r === 'bank') Q = [[0, bot], [g.t, bot], [g.t, top], [-(Math.max(g.t, +P.bw) - g.t), top]];
            R.push({ xz: Q.map(([y, z]) => [y / 100, z]), w: Q.map(([y, z]) => W(x, y, z)) }); }
          v95Loft(M, E, R, col); n++; }); }); }); } catch (e) { console.error('v147 3D', e); }
    return n;
  };
}

/* ---- 數量：原工具 28 列（同一組參數＝圖面幾何）＋開挖；用護岸牆面時扣靠岸側牆 ---- */
function v147Qty(a) {
  v147Init(a); const { R, g, P } = v147G(a), rows = R.rows.map(r => ({ it: '魚道 ' + r.name, u: r.unit, v: +r.qty, fx: String(r.formula || '') })), chk = [], L = g.xO / 100;
  const N = v => String(Math.round(v * 100) / 100), F2 = v => (+v).toFixed(2), hs = (g.h + g.s) / 100, tm = g.t / 100, bwm = +P.bw / 100, Lk = g.len(1) / 100, c2 = 2 * P.cv / 100;
  if (+P.bwm === 0) {   // 用護岸牆面：扣靠岸側牆（第二階）、迴轉池 1 的側牆、回填寬
    const w1 = V145_WD[P.D1] || 2.25, w2 = V145_WD[P.D2] || 0.994, f = hs - c2, dR = (f * Lk / (P.sp / 100) * w1 + (Math.floor(f / (P.lsp / 100) + 1e-6) + 1) * Lk * w2) * 1.05;
    const fix = (re, d, txt) => { const r = rows.find(x => re.test(x.it)); if (r && d > 0) { r.v = Math.max(0, r.v - d); r.fx += `－${txt}`; } };
    const s1 = v147Stg(1);
    fix(new RegExp(`^魚道 ${s1} 280kg`), (bwm + tm) / 2 * hs * Lk, `靠岸側牆 (${N(bwm)}+${N(tm)})×0.5×${N(hs)}×${N(Lk)}（用護岸牆面，不做）`);
    fix(new RegExp(`^魚道 ${s1} 鋼筋`), dR, `靠岸側牆 ${F2(dR)} kg（用護岸牆面，不做）`);
    fix(new RegExp(`^魚道 ${s1} 軀體模板`), hs * Lk, `靠岸側牆 ${N(hs)}×${N(Lk)}（用護岸牆面）`);
    fix(new RegExp(`^魚道 迴轉池 \\d+（${s1}、`), (bwm + tm) / 2 * hs * (g.t + g.pl) / 100, `靠岸側牆 (${N(bwm)}+${N(tm)})×0.5×${N(hs)}×${N((g.t + g.pl) / 100)}`);
    const sm = g.s / 100, Lc = g.len(2) / 100;
    for (let k = 1; k <= g.nL; k++) { const nm = v147Stg(k);
      if (k < g.nL) { const A = g.zAt(k, g.xs) - g.zAt(k + 1, g.xs), Bv = g.zAt(k, g.xe2) - g.zAt(k + 1, g.xe2); fix(new RegExp(`^魚道 ${nm} 水泥拌合現地土石回填$`), bwm * (A + Bv) / 2 * Lc, `靠岸側牆寬 ${N(bwm)}×(${F2(A)}+${F2(Bv)})×0.5×${N(Lc)}`); }
      else { const zs = x => Math.min(...[...Array(g.nL)].map((_, i) => g.zAt(i + 1, x))) - sm - P.Zf, A = Math.max(0, zs(g.xs)), Bv = Math.max(0, zs(g.xe(k)));
        fix(new RegExp(`^魚道 ${nm} 水泥拌合現地土石回填（`), bwm * (A + Bv) / 2 * g.len(k) / 100, `靠岸側牆寬 ${N(bwm)}×(${F2(A)}+${F2(Bv)})×0.5×${N(g.len(k) / 100)}`); } }
  }
  // 開挖（概估）：魚道範圍內各斷面，底板／基礎底以上、地面以下，最外側擋牆外緣到護岸前緣；平均斷面法
  let Vx = 0; v99Sides(a).forEach(sd => { const sg = sd === 'L' ? -1 : 1, Q = [];
    (state.sections || []).filter(x => x.sta >= a.s0 - 0.02 && x.sta <= a.s1 + 0.02).sort((x, y) => x.sta - y.sta).forEach(sec => { const S = v147Slice(a, sec.sta); if (!S.length) return;
      const ys = S.filter(o => o.r !== 'fill').flatMap(o => o.poly.map(p => p[0])), y0 = Math.max(+P.bwm === 0 ? g.t : 0, Math.min(...ys)), y1 = Math.max(...ys), zb = Math.min(...S.flatMap(o => o.poly.map(p => p[1]))) + (+a.dz || 0); let ex = 0;
      for (let k = 0; k < 12; k++) { const y = y0 + (y1 - y0) * (k + 0.5) / 12, gz = secInterp(sec, sg * v147Off(a, sd, sec.sta, y), 'groundZ'); if (Number.isFinite(gz)) ex += Math.max(0, gz - zb) * (y1 - y0) / 100 / 12; }
      Q.push({ s: sec.sta, ex }); });
    for (let i = 1; i < Q.length; i++) Vx += (Q[i].ex + Q[i - 1].ex) / 2 * (Q[i].s - Q[i - 1].s); });
  rows.push({ it: '魚道 結構物開挖（概估）', u: 'm³', v: Vx, fx: '魚道範圍內各斷面：最低底板（或外側擋牆基礎底）以上、地面以下，最外側擋牆外緣到護岸前緣（平均斷面法；未扣護岸開挖重疊）' });
  rows.forEach(r => { if (/^(孔|座|支|塊|片)$/.test(r.u)) r.v = Math.round(r.v); });
  // 檢核
  const sd = v99Sides(a)[0], rv = v99Rv(a), ent = v147ToeAt(a, sd, v147Sta(a, v147XEnt(g))), ex = v147ToeAt(a, sd, v147Sta(a, g.xO)), dz = +a.dz || 0;
  chk.push({ ok: true, text: `多階迴轉：${g.nL} 段斜坡（階數 ${Math.round(P.nS)}）＋${g.nL - 1} 座迴轉池＋出口段，總長 ${F2(L)} m（${formatStation(a.s0)}～${formatStation(a.s1)}）；入口 EL ${F2(+P.Z0 + dz)} → 出口 EL ${F2(g.Zo + dz)}` });
  chk.push({ ok: +P.S <= 10, text: `斜率 S ${P.S}%（原圖 9%）` });
  chk.push({ ok: P.bs >= 150, text: `消能檻間距 ${P.bs} cm` });
  if (Number.isFinite(ent.z)) { const d = +P.Z0 - g.s / 100 + dz - ent.z; if (d > 0.05) chk.push({ ok: false, text: `入口底板底高於護岸基礎頂 ${F2(d)} m（${formatStation(v147Sta(a, v147XEnt(g)))}）：底板下懸空，請降低入口底高程` });
    else chk.push({ ok: true, text: `入口底 EL ${F2(+P.Z0 + dz)}，該處護岸基礎頂 ${F2(ent.z)}` }); }
  let over = 0, ovS = null; v147Path(a).forEach(([s, , w]) => { const T = v147ToeAt(a, sd, s); if (Number.isFinite(T.top) && w + dz - T.top > over) { over = w + dz - T.top; ovS = s; } });
  if (over > 0.05) chk.push({ ok: false, text: `魚道牆頂高過護岸頂 ${F2(over)} m（${formatStation(ovS)}）：請降低入口底高程或斜率、減少階數` });
  if (rv) { const Q = rvLim(rv); if (a.s0 < Q.a - 0.05 || a.s1 > Q.b + 0.05) chk.push({ ok: false, text: `魚道範圍 ${formatStation(a.s0)}～${formatStation(a.s1)} 超出 ${rvName(rv)}（${formatStation(Q.a)}～${formatStation(Q.b)}）：超出段沒有護岸可貼，請移動出口端或縮短最上階斜坡長` }); }
  if (ex.out || ent.out) chk.push({ ok: false, text: '魚道部分範圍沒有橫斷面護岸幾何，位置以設計半寬估' });
  chk.push({ ok: true, text: +P.bwm === 0 ? '靠岸側用護岸牆面（不做靠岸側牆，數量已扣）' : `靠岸側牆另做：頂寬 ${P.bw} cm、底寬 ${g.t} cm，背面貼護岸` });
  return { L, rows, chk, hw: g.h / 100 };
}
{ const _q = v99Qty; v99Qty = function (a) { if (v147Full(a)) return v147Qty(a); return _q.apply(this, arguments); }; }

/* ---- 參數卡：不適用欄依模式；改階數切換模式；改入口底高程時基礎底跟著平移 ---- */
{ const _h = v145ParamHTML; v145ParamHTML = function (i) { const a = (state.att || [])[i]; if (a) { if (v147Full(a)) v147Init(a); v147NAset(a); } return _h.apply(this, arguments); }; }
{ const _s = v145Set; v145Set = function (i, k, el) {
    const a = (state.att || [])[i]; if (!a || a.kind !== 'fish') return _s.apply(this, arguments); v147NAset(a);
    const f0 = v147Full(a), z0 = +((a.sp || {}).p_Z0), bw0 = +((a.sp || {}).p_bwm ?? 1); if (f0) v147Init(a);
    const r = _s.apply(this, arguments); const b = state.att[i]; if (!b || !b.sp) return r;
    const f1 = v147Full(b); let re = false;
    if (f1 && !f0) { b.sp.__v147 = 0; delete b.sp.__sup; delete b.sp.__dd; v147Init(b, true); re = true; updateStatus(`🐟 魚道改為多階迴轉（${v147NL(b)} 段斜坡）：出口端在 ${formatStation(+b.sp.__sup)}、往下游排，總長 ${(v147G(b).g.xO / 100).toFixed(2)} m；入口底高程取該處護岸基礎頂`); }
    else if (!f1 && f0) { v146Init(b, true); re = true; updateStatus('🐟 魚道改為沿護岸直槽（階數 2）：起訖沿用目前範圍、槽底依護岸基礎頂重設'); }
    else if (f1) { if (k === 'p_Z0' && Number.isFinite(z0)) b.sp.p_Zf = Math.round((+b.sp.p_Zf + (+b.sp.p_Z0 - z0)) * 100) / 100; v147Sync(b); re = true; }
    if (re) { rebuildAlignmentAndSections(); v99UI(true); }
    if (V145.pg && V145.pg.i === i && (re && (f0 !== f1 || k === 'p_bwm' || bw0 !== +b.sp.p_bwm))) { v145PgLeft(); v145PgRefresh(); }
    else if (V145.pg && V145.pg.i === i && re) v145PgRefresh();
    return r;
  }; }
// 側欄起訖：多階時長度由參數決定，只移動位置（改的是出口端就移出口端；改下游端就整座平移）
{ const _s = v99Set; v99Set = function (i, k, el) {
    const a = (state.att || [])[i]; if (!(v147Full(a) && (k === 's0' || k === 's1'))) return _s.apply(this, arguments);
    v147Init(a); const sup = +a.sp.__sup, oldK = a[k], up0 = Math.abs(oldK - sup) < 1e-3, r = _s.apply(this, arguments), b = state.att[i]; if (!b) return r;
    const v = b[k], L = v147G(b).g.xO / 100; if (Number.isFinite(v) && Math.abs(v - oldK) > 1e-6) { b.sp.__sup = up0 ? v : v - (+b.sp.__dd || 1) * L; v147Sync(b); rebuildAlignmentAndSections(); v99UI(true);
      updateStatus(`🐟 多階魚道長度由參數決定（${L.toFixed(2)} m），起訖只移動位置：出口端 ${formatStation(+b.sp.__sup)}`); }
    return r;
  }; }
function v147SetUp(i, el) {   // 專頁：出口端樁號
  const a = (state.att || [])[i]; if (!v147Full(a)) return; const v = typeof rvParseSta === 'function' ? rvParseSta(el.value) : parseFloat(el.value); if (!Number.isFinite(v)) { el.value = formatStation(+a.sp.__sup); return; }
  pushUndoSnapshot(); a.sp.__sup = v; v147Sync(a); rebuildAlignmentAndSections(); v99UI(true); if (V145.pg) { v145PgLeft(); v145PgRefresh(); }
}
// 新增魚道：自此樁號（出口端）往下游
{ const _a = v144FishAdd; v144FishAdd = function () { const r = _a.apply(this, arguments); try { const a = state.att[state.att.length - 1]; if (v147Full(a)) { v147Init(a, true); rebuildAlignmentAndSections(); v99UI(true);
      updateStatus(`🐟 已在「${rvName(v99Rv(a))}」牆趾新增魚道（原圖 ${v147NL(a)} 段斜坡多階迴轉）：出口端 ${formatStation(+a.sp.__sup)}、往下游到 ${formatStation(v147Sta(a, 0))}，總長 ${(v147G(a).g.xO / 100).toFixed(2)} m；專頁可改階數、長度、靠岸側牆（階數 2＝沿護岸直槽）。`); } } catch (e) { console.warn('v147 add', e); } return r; }; }

/* ---- 專頁：左欄（出口端樁號＋總長）、三視圖（現地橫斷＋原圖視圖）、標準圖 ---- */
{ const _l = v145PgLeft; v145PgLeft = function () {
    _l.apply(this, arguments);
    try { const a = v145A(), L = document.getElementById('v145L'); if (!a || !L || !v147Full(a)) return; const i = V145.pg.i, g = v147G(a).g;
      const row = [...L.querySelectorAll('div')].find(d => d.querySelector('input[onchange^="v145SetRange"]'));
      if (row) row.innerHTML = `<span>出口端</span><input class="input-num" style="width:84px;" value="${formatStation(+a.sp.__sup)}" onchange="v147SetUp(${i},this)" title="出口段上游端樁號；魚道自此往下游排"><span>→ 下游端 ${formatStation(v147Sta(a, 0))}</span><span style="color:#64748b;">總長 ${(g.xO / 100).toFixed(2)} m（由參數）</span><span>高程微調</span><input class="input-num" style="width:44px;" value="${a.dz}" onchange="v145SetRange(${i},'dz',this)"><span>m</span>`;
      L.querySelectorAll('div').forEach(d => { if (!d.childElementCount && /^槽底＝/.test(d.textContent)) d.textContent = `原圖多階迴轉：${g.nL} 段斜坡＋${g.nL - 1} 座迴轉池＋出口轉向段＋出口段。第二階（最上階）靠岸側貼護岸牆趾，其餘各階往河側並排折返；入口在最下階低端（EL＝入口底高程），各階依斜率 S 升高。階數改 2＝沿護岸直槽。點欄位時圖上相關線條亮洋紅。`; });
      const zr = document.getElementById('v146Zr'); if (zr) { zr.textContent = '↺ 入口底高程依護岸基礎頂重設'; zr.title = '入口底高程＝入口處護岸基礎頂，外側擋牆基礎底跟著平移'; if (zr.nextElementSibling) zr.nextElementSibling.textContent = `入口 ${(+a.sp.p_Z0).toFixed(2)} m、S ${a.sp.p_S}%、出口 ${g.Zo.toFixed(2)} m`; }
    } catch (e) { console.warn('v147 pgLeft', e); }
  }; }
// 原圖整張（實際參數）＋本系統數量表；切圖塊
function v147Std(a) {
  const k = JSON.stringify(v147Sp(a)) + v99Len(a).toFixed(2); if (V147.std && V147.std.k === k) return V147.std;
  const Q = v99Qty(a), P = TCO_S.fw.getParams(v147Sp(a)), rows = Q.rows.map(r => ({ name: r.it, unit: r.u, qty: r.v, perM: null, int: v98Int(r.u), formula: r.fx }));
  let raw = [], O = [], B = [], bb = null;
  try { const D = V98G.place(V98G.cl2O(V98G.gen('FW_GEN', P)), { rows, title: '本系統數量表（依圖面幾何、原工具算式）' }); raw = tcoStdPrims(D, 0.01, 0, 0, 'STD_');
    O = raw.map(p => p.t === 't' ? { t: 1, x: p.x, y: p.y, s: p.s, c: p.c, h: p.h, al: p.al, va: p.va, rot: p.rot } : (p.t === 'f' ? null : { l: p.p, c: p.c === '#ffffff' ? '#e2e8f0' : p.c, w: p.w >= 0.5 ? 1.1 : 0.8, d: p.d ? [6, 4] : null, cl: p.cl }));
    bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }; raw.forEach(p => { (p.t === 'l' ? p.p : (p.t === 't' ? [[p.x, p.y]] : [])).forEach(v => { bb.x0 = Math.min(bb.x0, v[0]); bb.x1 = Math.max(bb.x1, v[0]); bb.y0 = Math.min(bb.y0, v[1]); bb.y1 = Math.max(bb.y1, v[1]); }); });
    const AL = [['俯視圖', '俯視平面圖'], ['展開圖', '展開立面圖']], al = raw.map(p => p.t === 't' && /俯視圖|展開圖/.test(String(p.s)) ? Object.assign({}, p, { s: AL.reduce((t, [x, y]) => t.replace(x, y), String(p.s)) }) : p);
    B = typeof v136Blocks === 'function' ? v136Blocks(al, bb) : []; B.forEach(b => { b.nm = AL.reduce((t, [x, y]) => t.replace(y, x), String(b.nm)); }); } catch (e) { console.error('v147 std', e); }
  V147.std = { k, raw, O, B, bb }; return V147.std;
}
function v147BlkPrims(S, id) {
  const b = S.B.find(x => x.id === id); if (!b) return S.O.filter(Boolean); const m = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.01, inn = v => v[0] >= b.x0 - m && v[0] <= b.x1 + m && v[1] >= b.y0 - m && v[1] <= b.y1 + m;
  return S.raw.map((p, j) => { const o = S.O[j]; if (!o) return null; if (p.t === 't') return inn([p.x, p.y]) ? o : null; const v = p.p[Math.floor(p.p.length / 2)]; return v && inn(v) && inn(p.p[0]) ? o : null; }).filter(Boolean);
}
function v147Pick(S, cell) {
  const sel = V147.cell[cell]; if (sel && S.B.some(b => b.id === sel)) return sel;
  const f = re => (S.B.find(b => re.test(b.nm.replace(/\s+/g, ''))) || {}).id;
  return cell === 'p' ? (f(/俯視/) || f(/平面/) || (S.B[0] || {}).id) : (f(/正視/) || f(/展開/) || f(/立面/) || (S.B[1] || S.B[0] || {}).id);
}
function v147CellSet(cell, id) { V147.cell[cell] = id; if (V145.pg) { delete V145.pg.V[cell]; v145PgDraw(); } }
function v147Heads(a) {
  const el = document.getElementById('v145Pg'); if (!el) return; const full = v147Full(a), S = full ? v147Std(a) : null;
  [['p', '本體平面', '橫軸＝樁號、縱軸＝距中心；青箭頭＝水流、灰帶＝護岸'], ['z', '縱斷立面', null]].forEach(([c, t0, s0]) => { const hd = el.querySelector(`.v145c[data-c="${c}"] .hd`); if (!hd) return;
    if (full) { const id = v147Pick(S, c); const html = `原圖視圖<select class="input-select" style="font-size:11px;max-width:260px;" onchange="v147CellSet('${c}',this.value)">${S.B.map(b => `<option value="${b.id}"${b.id === id ? ' selected' : ''}>${escAttr(b.nm)}</option>`).join('')}</select><span>依實際參數重畫（滾輪縮放、拖曳平移、雙擊全圖）</span>`;
      if (hd.dataset.v147 !== html) { hd.innerHTML = html; hd.dataset.v147 = html; } }
    else if (hd.dataset.v147) { hd.innerHTML = c === 'p' ? `${t0}<span>${s0}</span>` : `${t0}<span id="v145Zs"></span>`; delete hd.dataset.v147; } });
  const sh = el.querySelector('.v145c[data-c="s"] .hd span'); if (sh) sh.textContent = full ? `原工具魚道標準圖（實際 ${Math.round(v145P(a).nS)} 階：${v147NL(a)} 段斜坡）；數量表＝本系統數量` : '原工具魚道標準圖（沿護岸直走：1 段斜坡）；數量表＝本系統數量';
}
{ const _d = v145PgDraw; v145PgDraw = function () {
    const a = v145A(); if (!a || !V145.pg) return _d.apply(this, arguments); v147Heads(a); if (!v147Full(a)) return _d.apply(this, arguments);
    v147Init(a); const el = document.getElementById('v145Pg'), VV = V145.pg.V, cv = k => el.querySelector(`.v145c[data-c="${k}"] canvas`);
    if (V145.pg.tab === 'std') { v145Paint(cv('s'), v145PrimsS(a), VV.s = VV.s || {}, 's'); return; }
    const sec = state.sections[V145.pg.si], xs = document.getElementById('v145Xs'); if (xs) xs.textContent = sec ? `${formatStation(sec.sta)}（依里程方向看：畫面左＝中心線左側）` : '';
    const S = v147Std(a);
    v145Paint(cv('x'), v145PrimsX(a), VV.x = VV.x || {}, 'x'); v145Paint(cv('p'), v147BlkPrims(S, v147Pick(S, 'p')), VV.p = VV.p || {}, 'p'); v145Paint(cv('z'), v147BlkPrims(S, v147Pick(S, 'z')), VV.z = VV.z || {}, 'z');
  }; }
{ const _s = v145PrimsS; v145PrimsS = function (a) { if (!v147Full(a)) return _s.apply(this, arguments); return v147Std(a).O.filter(Boolean); }; }
{ const _x = v145PrimsX; v145PrimsX = function (a) {
    if (!v147Full(a)) return _x.apply(this, arguments); v147Init(a);
    const sec = state.sections[V145.pg.si], O = []; if (!sec) return O; const sd = v99Sides(a)[0] || 'L', sg = sd === 'L' ? -1 : 1, X = o => sg * o, { g, P } = v147G(a), dz = +a.dz || 0;
    const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null, T = v147ToeAt(a, sd, sec.sta), S = v147Slice(a, sec.sta);
    const yMax = Math.max(g.W, g.yo3) + (+P.mo || 0) * 300, ex = [T.a - yMax / 100 - 2, G ? Math.max(...G.polys.flatMap(p => p.pts.map(q => q[0]))) + 2 : T.a + 3];
    const xs = [Math.min(X(ex[0]), X(ex[1])), Math.max(X(ex[0]), X(ex[1]))], gl = [], dl = [];
    for (let x = xs[0]; x <= xs[1] + 1e-6; x += 0.2) { const gz = secInterp(sec, x, 'groundZ'), d = secInterp(sec, x, 'desZ'); if (Number.isFinite(gz)) gl.push([x, gz]); if (Number.isFinite(d)) dl.push([x, d]); }
    if (gl.length > 1) O.push({ l: gl, c: '#94a3b8', w: 1 }); if (dl.length > 1) O.push({ l: dl, c: '#ff6b88', w: 0.8, d: [5, 3] });
    if (G) G.polys.forEach(p => O.push({ l: p.pts.map(q => [X(q[0]), q[1]]), c: '#526174', w: 1, cl: 1, f: 'rgba(82,97,116,.18)' }));
    if (!S.length) { O.push({ t: 1, x: X((ex[0] + ex[1]) / 2), y: (gl[0] || [0, 0])[1] + 2, s: '此斷面不在魚道範圍', c: '#fbbf24', h: 13, px: 1 }); return O; }
    const off = y => X(v147Off(a, sd, sec.sta, y)), gm = { slab: 'slab', wall: 'wall', out: 'out', bank: 'bank', baf: 'baf', pool: 'pool', exit: 'exit' };
    S.forEach(o => O.push(o.r === 'fill' ? { l: o.poly.map(([y, z]) => [off(y), z + dz]), c: '#a8a29e', w: 0.8, d: [3, 3], cl: 1, f: 'rgba(168,162,158,.16)', g: 'fill' } : { l: o.poly.map(([y, z]) => [off(y), z + dz]), c: '#ffffff', w: o.r === 'baf' ? 1 : 1.8, cl: 1, f: o.r === 'baf' ? 'rgba(56,189,248,.25)' : 'rgba(14,165,233,.22)', g: gm[o.r] }));
    if (S.some(o => o.r === 'fill')) { const Fo = S.find(o => o.r === 'fill'); O.push({ t: 1, x: off((Fo.poly[0][0] + Fo.poly[Fo.poly.length - 3][0]) / 2), y: (Fo.bot + Fo.top) / 2 + dz, s: '水泥拌合現地土石回填', c: '#d6d3d1', h: 10.5, px: 1 }); }
    const f2 = v => (+v).toFixed(2), x = v147X(a, sec.sta);
    for (let k = 1; k <= g.nL; k++) { if (x < g.xs - 1e-6 || x > g.xe(k) + 1e-6) continue; const z = g.zAt(k, x) + dz, yc = g.y0(k) + g.b / 2;
      O.push({ t: 1, x: off(yc), y: z + 0.18, s: `${v147Stg(k)} ${f2(z)}`, c: '#7dd3fc', h: 11, px: 1, g: 'slab' }); }
    if (x >= g.xC3 - 1e-6) O.push({ t: 1, x: off((g.yo0 + g.yo3) / 2), y: g.Zo + dz + 0.18, s: `出口段 ${f2(g.Zo + dz)}`, c: '#7dd3fc', h: 11, px: 1, g: 'exit' });
    const ent = v147XEnt(g); if (Math.abs(x - ent) < 60) O.push({ t: 1, x: off(g.y0(g.nL) + g.b / 2), y: +P.Z0 + dz - 0.5, s: `入口 EL ${f2(+P.Z0 + dz)}`, c: '#e2e8f0', h: 11, px: 1 });
    const top = Math.max(...S.map(o => o.top)) + dz; O.push({ t: 1, x: off(Math.max(...S.flatMap(o => o.poly.map(p => p[0])))) + sg * -0.4, y: top + 0.35, s: `牆頂 EL ${f2(top)}`, c: '#e2e8f0', h: 11, px: 1, al: sg < 0 ? 'l' : 'r' });
    return O;
  }; }
