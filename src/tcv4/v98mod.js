/* ============================================================================
   v9.8 原工具彙整第 4 批（最後）：原工具 → ormodJ.js（gen_v98.py）
   固床工型式（放在結構物位置，跨河道）：崁石固床工、固床工（雪山坑）、階梯式固床工（雪山坑）、既有損壞防砂壩修復、靜水池、魚道
   沿線護岸設施（排水溝／路面卡片，沿中心線或畫基線）：生態槽框預鑄護岸、護坡（蜂巢格框＋乾砌石）
   數量：案例庫產生器依原圖幾何計算（本系統直接採用，與標準圖數量表一致）；靜水池同原工具；支、片、個、孔、座取整數
   3D：崁石／雪山坑／防砂壩修復取原工具切面模組（CICUT）沿壩軸逐段切出的斷面擠出；靜水池、魚道依參數建實體
   結構物座標：u 順水流（下游為正）、x 橫向（面向下游右正）、z 相對結構物頂 zS（m）
   ============================================================================ */
const V98 = { slt: ['cst', 'gcg', 'stf', 'dsr', 'still', 'fw'], fac: ['eco', 'hp'], col: { conc: '#ffffff', pc: '#facc15', rock: '#f97316', exist: '#94a3b8' } };
Object.assign(V3D_COL, { pcb: [196, 200, 206], veg: [120, 168, 92], v98pc: [222, 206, 120], v98ex: [150, 150, 150] });

/* ---- 實體清單 → 平面 (u,x)、順水流斷面 (u,z)、正視 (x,z) ----
   sx：斷面 P(u,z) 沿 x0～x1 擠出；su：正視 P(x,z) 沿 u0～u1 擠出；pz：平面 P(u,x) 由 z0～z1；bx：斜盒 u0～u1 × x0～x1，兩端高程 za、zb */
const v98Rg = (P, i) => { let a = Infinity, b = -Infinity; P.forEach(q => { a = Math.min(a, q[i]); b = Math.max(b, q[i]); }); return [a, b]; };
function v98Views(S, xs) {
  const plan = [], sect = [], elev = [], pv = (p, c) => ({ p, cl: true, c, f: null, d: false }), G = {};
  S.forEach(s => {
    if (s.t === 'sx') { (G[s.g] = G[s.g] || []).push(s); if (xs >= s.x0 - 1e-9 && xs <= s.x1 + 1e-9 && !s.noSect) sect.push(pv(s.P, s.c)); return; }
    if (s.t === 'su') { const xr = v98Rg(s.P, 0), zr = v98Rg(s.P, 1); plan.push(pv([[s.u0, xr[0]], [s.u1, xr[0]], [s.u1, xr[1]], [s.u0, xr[1]]], s.c)); elev.push(pv(s.P, s.c)); if (xs >= xr[0] && xs <= xr[1]) sect.push(pv([[s.u0, zr[0]], [s.u1, zr[0]], [s.u1, zr[1]], [s.u0, zr[1]]], s.c)); return; }
    if (s.t === 'pz') { const xr = v98Rg(s.P, 1), ur = v98Rg(s.P, 0); plan.push(pv(s.P, s.c)); elev.push(pv([[xr[0], s.z0], [xr[1], s.z0], [xr[1], s.z1], [xr[0], s.z1]], s.c)); if (xs >= xr[0] && xs <= xr[1]) sect.push(pv([[ur[0], s.z0], [ur[1], s.z0], [ur[1], s.z1], [ur[0], s.z1]], s.c)); return; }
    if (s.t === 'bx') { plan.push(pv([[s.u0, s.x0], [s.u1, s.x0], [s.u1, s.x1], [s.u0, s.x1]], s.c)); const z0 = Math.min(s.za[0], s.zb[0]), z1 = Math.max(s.za[1], s.zb[1]); elev.push(pv([[s.x0, z0], [s.x1, z0], [s.x1, z1], [s.x0, z1]], s.c));
      if (xs >= s.x0 && xs <= s.x1) sect.push(pv([[s.u0, s.za[0]], [s.u1, s.zb[0]], [s.u1, s.zb[1]], [s.u0, s.za[1]]], s.c)); }
  });
  Object.values(G).forEach(L => {   // 同一構件的逐段切片：平面取各段上下游範圍、正視取各段高程範圍，連成外框
    L.sort((a, b) => a.x0 - b.x0); const c = L[0].c, top = [], bot = [], up = [], dn = [];
    L.forEach(s => { const ur = v98Rg(s.P, 0), zr = v98Rg(s.P, 1); up.push([ur[0], s.x0], [ur[0], s.x1]); dn.push([ur[1], s.x0], [ur[1], s.x1]); top.push([s.x0, zr[1]], [s.x1, zr[1]]); bot.push([s.x0, zr[0]], [s.x1, zr[0]]); });
    plan.push(pv(up.concat(dn.reverse()), c)); elev.push(pv(top.concat(bot.reverse()), c));
  });
  return { plan, sect, elev };
}
function v98Col(c) { c = String(c || '').toLowerCase(); return c === V98.col.rock ? V3D_COL.stoneB : c === V98.col.pc ? V3D_COL.v98pc : c === V98.col.exist ? V3D_COL.v98ex : V3D_COL.body; }
function v98Solid3D(M, E, s, W, edge) {
  const col = v98Col(s.c), EE = edge ? E : null;
  if (s.t === 'sx') { const A = s.P.map(([u, z]) => W(u, s.x0, z)), B = s.P.map(([u, z]) => W(u, s.x1, z)); if (A.some(v => !v) || B.some(v => !v)) return 0; v3dLoft(M, EE, [{ xz: s.P, w: A }, { xz: s.P, w: B }], col); return 1; }
  if (s.t === 'su') { v3dSweep(M, EE, s.P, () => [s.u0, s.u1], [], W, col); return 1; }
  if (s.t === 'pz') return v95Prism(M, EE, s.P, s.z0, s.z1, W, col) ? 1 : 0;
  if (s.t === 'bx') { const R = [[s.x0, 0], [s.x1, 0], [s.x1, 1], [s.x0, 1]], ring = (u, z) => R.map(([x, k]) => W(u, x, z[k])), A = ring(s.u0, s.za), B = ring(s.u1, s.zb); if (A.some(v => !v) || B.some(v => !v)) return 0;
    const xz = R.map(([x, k]) => [x, s.za[k]]); v3dLoft(M, EE, [{ xz, w: A }, { xz, w: B }], col); return 1; }
  return 0;
}

/* ---- 原工具參數表（案例庫 DEF）→ 固床工型式參數 ---- */
function v98PR(gk, hideG, hideK, extra) {
  const P0 = V98G.G[gk].P0, D = V98G.defOf(gk), PR = [], GT = [];
  D.forEach(([t, L]) => { if ((hideG || []).some(r => r.test(t))) return; const gi = GT.length; GT.push(t);
    L.forEach(([k, nm, mn, mx, st, ty]) => { if ((hideK || []).includes(k)) return; const q = { k: 'p_' + k, nm, st: String(st || 1), min: mn || mx ? String(mn) : '', max: mn || mx ? String(mx) : '', def: P0[k], g: gi };
      if (ty === 'chk') { q.opt = [['0', '否'], ['1', '是']]; q.def = String(P0[k] ? 1 : 0); } PR.push(q); }); });
  (extra || []).forEach(([t, L]) => { const gi = GT.length; GT.push(t); L.forEach(q => PR.push(Object.assign({ g: gi }, q))); });
  const DEF = {}; PR.forEach(q => { DEF[q.k] = q.def; }); return { PR, GT, DEF };
}
const v98Int = u => /^(支|處|個|塊|片|袋|組|孔|座)$/.test(u);
const v98Row = (no, name, unit, qty, formula, note) => ({ no: String(no), name, unit, qty: v98Int(unit) ? Math.round(qty) : +(+qty).toFixed(3), formula: String(formula || ''), note: note || '' });

/* ---- 固床工型式註冊 ---- */
function v98Slt(key, cfg) {
  const S = cfg.S, n = (R, k) => { const q = S.PR.find(x => x.k === k), v = R && R[k] !== undefined && R[k] !== null && R[k] !== '' ? R[k] : q.def; return q.opt ? String(v) : (Number.isFinite(parseFloat(v)) ? parseFloat(v) : parseFloat(q.def)); };
  const getParams = R => { const P = {}; S.PR.forEach(q => { const v = n(R || {}, q.k); P[q.k.slice(2)] = q.opt ? +v : v; }); return P; };
  TCO_S[key] = { DEF: S.DEF, PR: S.PR, GT: S.GT, title: cfg.label, getParams,
    run(R, opt) {
      const P = getParams(R), r = cfg.calc(P), out = { P: Object.assign(P, r.set || {}), rows: r.rows, checks: r.checks || [], O: [], L: null };
      if (opt && opt.draw) { const Sd = cfg.solids(P, r); out.L = { S: Sd, V: v98Views(Sd, cfg.xs ? cfg.xs(P, r) : 0) }; try { out.O = cfg.draw(P, r); } catch (e) { console.error('v98 draw ' + key, e); out.O = []; } }
      return out;
    } };
  SLT[key] = Object.assign({ label: cfg.label, code: cfg.code, noAutoFit: !cfg.fit, ownEx: true, env: P => cfg.env(P), note: cfg.note }, cfg.wKey ? { wKey: cfg.wKey } : {}, cfg.fit ? { fit: cfg.fit, fitTxt: cfg.fitTxt } : {});
  if (!SLT_ORDER.includes(key)) SLT_ORDER.push(key);
  SLT_VIEW[key] = (P, L) => ({ plan: L.V.plan, sect: L.V.sect, elev: L.V.elev });
}

/* ---- 案例庫切面型（崁石、雪山坑、防砂壩修復）：rows、CICUT 外框、逐段切片實體 ---- */
function v98CaseRows(r) {
  const rows = [], chk = [], inc = []; let no = 0;
  (r.rows || []).forEach(q => { const v = V98G.ev(q.m), nm = String(q.n); if (!Number.isFinite(v)) return;
    if (/核對/.test(nm)) { const m = /圖面幾何\s*([\d.]+)/.exec(nm), ref = m ? +m[1] : NaN; chk.push({ ok: !(ref > 0) || Math.abs(v - ref) / ref <= 0.03, text: `${nm.replace(/（核對.*$/, '')}：切面端面積法 ${v.toFixed(2)} ${q.u}，圖面幾何 ${Number.isFinite(ref) ? ref.toFixed(2) : '—'}（差 ≦ 3%）` }); return; }
    if (/^（內含）/.test(nm)) { inc.push(`${nm.replace('（內含）', '')} ${v.toFixed(2)}`); return; }
    rows.push(v98Row(++no, nm, q.u, v, q.fxs || q.m)); });
  if (inc.length) { const b = rows.find(x => /塊石/.test(x.name) && x.unit === 'm³' && /逆坡/.test(x.name)) || rows[rows.length - 1]; b.note = '內含：' + inc.join('、'); }
  return { rows, chk };
}
function v98CaseGeo(r, P, cfg) {
  const M = r.__M; if (!M) return null; const a = M.yr[0], b = M.yr[1], N = 96, ys = [];
  for (let i = 0; i <= N; i++) ys.push(a + (b - a) * i / N);
  let y0 = Infinity, y1 = -Infinity, s0 = Infinity, s1 = -Infinity, z0 = Infinity, z1 = -Infinity; const top = [];
  ys.forEach(y => { const Sl = V98G.CICUT.slice(M, y); let zt = -Infinity, any = false;
    Sl.parts.forEach((p, pi) => p.polys.forEach(Q => { if (Q.length < 3) return; any = true; Q.forEach(([s, z]) => { s0 = Math.min(s0, s); s1 = Math.max(s1, s); z0 = Math.min(z0, z); z1 = Math.max(z1, z); if (pi === 0) zt = Math.max(zt, z); }); }));
    if (any) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); } if (zt > -Infinity) top.push([y, zt]); });
  if (!(y1 > y0)) return null;
  y0 = Math.max(a, y0 - (b - a) / N); y1 = Math.min(b, y1 + (b - a) / N);
  const zr = Math.min(...top.map(q => q[1])), mid = top.filter(q => q[1] <= zr + 1), yc = cfg.yc ? cfg.yc(P) : (mid[0][0] + mid[mid.length - 1][0]) / 2;
  const S0 = V98G.CICUT.slice(M, yc), main = (S0.parts[0] || { polys: [] }).polys.flat(), sAx = main.length ? Math.min(...main.map(q => q[0])) : s0;
  return { M, y0, y1, s0, s1, z0, z1, zRef: zr, yc, sAx };
}
function v98CaseSolids(g) {
  if (!g) return []; const M = g.M, N = Math.min(90, Math.max(16, Math.ceil((g.y1 - g.y0) / 40))), cuts = (() => { try { return V98G.CICUT.cuts(M, {}) || []; } catch (e) { return []; } })();
  let ys = []; for (let i = 0; i <= N; i++) ys.push(g.y0 + (g.y1 - g.y0) * i / N); cuts.forEach(y => { if (y > g.y0 && y < g.y1) ys.push(y); }); ys = [...new Set(ys.map(y => +y.toFixed(3)))].sort((p, q) => p - q);
  const out = [], X = y => (y - g.yc) / 100, U = s => (s - g.sAx) / 100, Z = z => (z - g.zRef) / 100;
  for (let i = 0; i + 1 < ys.length; i++) { if (ys[i + 1] - ys[i] < 0.5) continue; const Sl = V98G.CICUT.slice(M, (ys[i] + ys[i + 1]) / 2);
    Sl.parts.forEach((p, pi) => { const c = /既有/.test(p.pt.nm) ? V98.col.exist : p.pt.hatch === 'pc' ? V98.col.pc : p.pt.hatch === 'rock' ? V98.col.rock : V98.col.conc;
      p.polys.forEach((Q, qi) => { if (Q.length < 3) return; out.push({ t: 'sx', g: pi + ':' + qi, c, P: Q.map(([s, z]) => [U(s), Z(z)]), x0: X(ys[i]), x1: X(ys[i + 1]) }); }); }); }
  return out;
}
function v98CaseDraw(gk, P, r) { const rows = r.rows.map(x => ({ name: x.name, unit: x.unit, qty: x.qty, perM: null, int: v98Int(x.unit), formula: x.formula })); return V98G.place(V98G.cl2O(r.raw), { rows, title: '本系統數量表（依原圖幾何，與原圖數量表同式）' }); }
function v98CaseSlt(key, gk, cfg) {
  const S = v98PR(gk, [/^切面/, /^剖面位置/], cfg.hideK || []);
  v98Slt(key, Object.assign({ S,
    calc(P) { const raw = V98G.gen(gk, P), R = v98CaseRows(raw), g = v98CaseGeo(raw, P, cfg); const chk = [{ ok: true, text: String(raw.info || '').replace(/\s+/g, ' ').slice(0, 220) }].concat(R.chk, cfg.checks ? cfg.checks(P) : []); return { raw, rows: R.rows, checks: chk, g, set: { __g: g } }; },
    solids: (P, r) => v98CaseSolids(r.g), draw: (P, r) => v98CaseDraw(gk, P, r),
    env(P) { const g = P.__g; if (!g) return { w: 1, h2: 0.1, h3: 0.5, d1: 1, s2: 0 }; const h2 = Math.max(0.1, cfg.h2(P, g) / 100), H = (g.zRef - g.z0) / 100;
      return { w: (g.y1 - g.y0) / 100, whL: (g.yc - g.y0) / 100, whR: (g.y1 - g.yc) / 100, h2, h3: Math.max(0.1, H - h2), d1: (g.s1 - g.s0) / 100, s2: 0 }; } }, cfg));
}
(function () {
  v98CaseSlt('cst', 'CST_GEN', { label: '崁石固床工（拱形，牆頂嵌塊石）', code: '崁石', wKey: 'p_W', fit: (sp, W) => ({ p_W: Math.round(W * 100) }), fitTxt: '依此樁號溪床寬設定河寬 W',
    h2: P => 10, note: '拱冠（低水槽中心）置於此樁號，拱凸向上游；上游設計高＝低水槽底（牆頂−低水槽深）；全長＝弧端施工長＋嵌入兩岸；出露高取 0.1 m（牆頂與河床齊平，下游接逆坡段塊石）；基礎深＝至打底底；順水流厚＝打底底寬＋逆坡段',
    checks: P => [{ ok: P.Bt >= 100, text: `牆頂寬 ${P.Bt} cm（原圖 100）` }, { ok: P.dc >= 50, text: `牆頂塊石粒徑 ≧ ${P.dc} cm（原圖 ≧ 50）` }] });
  v98CaseSlt('gcg', 'GCG_GEN', { label: '固床工（雪山坑，中段缺口、塊石混凝土）', code: '雪山坑 p.10', fit: (sp, W) => { const P = TCO_S.gcg.getParams(sp); return { p_Lm: Math.max(200, Math.round(W * 100 - P.Ls - P.Lr)) }; }, fitTxt: '依此樁號溪床寬設定中段（缺口）長＝溪床寬−左右翼長',
    h2: P => P.H - P.dn - P.yb, note: '缺口中心置於此樁號（面向下游，左翼在左）；上游設計高＝缺口頂；出露高＝缺口頂−下游計畫溪床（yb）；基礎深＝其餘至底；順水流厚＝含塊石混凝土',
    checks: P => [{ ok: P.yu >= P.yb, text: `上游計畫溪床 ${P.yu} ≧ 下游 ${P.yb} cm` }, { ok: P.smin < P.smax, text: `塊石長徑 ${P.smin}～${P.smax} cm` }] });
  v98CaseSlt('stf', 'STF_GEN', { label: '階梯式固床工（雪山坑，分段寬度與階數）', code: '雪山坑 p.11～13', fit: (sp, W) => { const P = TCO_S.stf.getParams(sp), k = W * 100 / Math.max(1, P.w1 + P.w2); return { p_w1: Math.round(P.w1 * k), p_w2: Math.round(P.w2 * k) }; }, fitTxt: '依此樁號溪床寬等比例設定第 1、2 段寬',
    h2: P => P.Hs - (P.chn ? P.cd : 0), note: '低水槽（最低頂）中心置於此樁號（自下游往上游看由左至右分段）；上游設計高＝頂部平台頂（扣低水槽）；出露高＝總落差（扣低水槽深）；基礎深＝下游趾深；順水流厚＝固床工全長',
    checks: P => [{ ok: P.Hs / Math.max(1, P.n1) <= 100 && P.Hs / Math.max(1, P.n2) <= 100, text: `級高 ${(P.Hs / Math.max(1, P.n1)).toFixed(0)}／${(P.Hs / Math.max(1, P.n2)).toFixed(0)} cm（≦ 100）` }] });
  v98CaseSlt('dsr', 'DSR_GEN', { label: '既有損壞防砂壩修復（打除後重做溢洪口）', code: '防砂壩修復', wKey: 'p_B', fit: (sp, W) => ({ p_B: Math.round(W * 100) }), fitTxt: '依此樁號溪床寬設定溢洪口寬 B',
    h2: P => P.Hd - P.dc, note: '溢洪口中心置於此樁號；上游設計高＝修復後溢洪口中央頂；出露高＝壩體高−中央降低；灰色為既有壩體（不計量），修復層 280 混凝土計量；修復工程無土方開挖',
    checks: P => [{ ok: P.t >= 50, text: `修復（打除）厚 ${P.t} cm` }, { ok: P.bb1 > P.bt1 && P.bb2 > P.bt2, text: `修復底寬大於頂寬（端部 ${P.bb1}>${P.bt1}、中央 ${P.bb2}>${P.bt2}）` }] });
})();

/* ---- 靜水池（原工具）：平面梯形塊石池＋兩側護岸牆（A-A、B-B 斷面） ---- */
(function () {
  const O0 = V98STILL.ORIG, NM = { W_A: '上游端 A-A 溪床寬', W_B: '下游端 B-B 溪床寬', L_basin: '靜水池長', T_apron: '塊石層厚', D_stone: '塊石粒徑 ≧', H_drop: '上下游固床工落差（圖面）', W_wing: '翼牆寬（圖面）', L_wall_L: '左護岸牆長', L_wall_R: '右護岸牆長', H_up_A: 'A-A 牆高（溪床以上）', H_up_B: 'B-B 牆高（溪床以上）', H_emb: '牆埋入深', T_top: '牆頂寬', B_base_A: 'A-A 牆底寬', B_base_B: 'B-B 牆底寬', m_slope: '臨水面坡 1:m', t_pc: '打底厚', rebar_sp: '鋼筋間距' };
  const G0 = ['W_A', 'W_B', 'L_basin', 'T_apron', 'D_stone', 'H_drop', 'W_wing'], G1 = ['L_wall_L', 'L_wall_R', 'H_up_A', 'H_up_B', 'H_emb', 'T_top', 'B_base_A', 'B_base_B', 'm_slope', 't_pc'];
  const PR = G0.map(k => ({ k: 'p_' + k, nm: NM[k] + ' (cm)', st: '1', min: '', max: '', def: O0[k], g: 0 })).concat(G1.map(k => ({ k: 'p_' + k, nm: NM[k] + (k === 'm_slope' ? '' : ' (cm)'), st: k === 'm_slope' ? '0.05' : '1', min: '', max: '', def: O0[k], g: 1 })),
    [{ k: 'p_rebar_sp', nm: '鋼筋間距 (cm)', st: '5', min: '10', max: '', def: O0.rebar_sp, g: 2 }, { k: 'p_w16', nm: 'ø16 單位重 (kg/m)', st: '0.001', min: '', max: '', def: 1.56, g: 2 }, { k: 'p_w13', nm: 'ø13 單位重 (kg/m)', st: '0.001', min: '', max: '', def: 0.995, g: 2 }]);
  const S = { PR, GT: ['靜水池（塊石層）', '兩側護岸牆', '鋼筋（原工具估算式）'], DEF: {} }; PR.forEach(q => { S.DEF[q.k] = q.def; });
  const wall = (p, W, Hup, B, sg) => { const T = p.T_top, xb = sg * (W / 2 + T + Hup * p.m_slope), P = [[xb, Hup], [xb - sg * T, Hup], [xb - sg * B, -p.H_emb], [xb, -p.H_emb]].map(([x, z]) => [x / 100, z / 100]);
    return { P: sg < 0 ? P : P.reverse(), pc: [[xb + sg * 4, -p.H_emb - p.t_pc], [xb - sg * (B + 4), -p.H_emb - p.t_pc], [xb - sg * (B + 4), -p.H_emb], [xb + sg * 4, -p.H_emb]].map(([x, z]) => [x / 100, z / 100]) }; };
  v98Slt('still', { S, label: '靜水池（塊石池＋兩側護岸牆）', code: '靜水池', fit: (sp, W) => ({ p_W_A: Math.round(W * 100), p_W_B: Math.round(W * 100) }), fitTxt: '依此樁號溪床寬設定 A-A、B-B 溪床寬',
    note: '池上游端（上游固床工下游面）置於此樁號，往下游 L；上游設計高＝塊石池面（溪床）；出露高取 0.1 m；基礎深＝塊石層厚；全長＝溪床寬＋兩側護岸牆；上下游固床工另以固床工設置（原圖數量表亦不含）',
    calc(P) { const p = V98STILL.params(P), R = (n, nm, u, q, fx) => v98Row(n, nm, u, q, fx);
      const rows = [R(1, `粒徑 ≧ ${p.D_stone} cm 塊石緊密排列（面積）`, 'm²', p.q_boulder_area, p.formula_boulder_area), R(2, `粒徑 ≧ ${p.D_stone} cm 塊石緊密排列（體積）`, 'm³', p.q_boulder_vol, p.formula_boulder_vol),
        R(3, '210 kgf/cm² 護岸混凝土', 'm³', p.q_conc_wall, p.formula_conc_wall), R(4, `210 kgf/cm² 混凝土打底 t=${p.t_pc} cm`, 'm³', p.q_pc_base, p.formula_pc_base), R(5, `造型模板（臨水 1:${p.m_slope}）`, 'm²', p.q_form_styled, p.formula_form_styled),
        R(6, '軀體模板（牆背）', 'm²', p.q_form_body, p.formula_form_body), R(7, `鋼筋 ø16 @${p.rebar_sp}（${p.nBarsTot} 支）`, 'kg', p.q_rebar16, p.formula_rebar16), R(8, `鋼筋 ø13 @${p.rebar_sp}`, 'kg', p.q_rebar13, p.formula_rebar13), R(9, '鋼筋 ø16 支數', '支', p.nBarsTot, `左 ${p.nBarsL}＋右 ${p.nBarsR}（floor(牆長/${p.rebar_sp})＋1）`)];
      return { p, rows, checks: [{ ok: p.L_wall_L >= p.L_basin && p.L_wall_R >= p.L_basin, text: `護岸牆長 ${p.L_wall_L}／${p.L_wall_R} ≧ 池長 ${p.L_basin} cm` }, { ok: p.T_apron >= p.D_stone, text: `塊石層厚 ${p.T_apron} ≧ 粒徑 ${p.D_stone} cm` }, { ok: true, text: '數量同原工具算式（鋼筋為原工具估算式：ø16 每支長＝(牆高＋埋入＋底寬)、ø13 依排數×牆長）' }], set: { __p: p } }; },
    env(P) { const p = V98STILL.params(P), wa = (p.W_A + 2 * (p.T_top + p.H_up_A * p.m_slope)) / 100; return { w: wa, h2: 0.1, h3: Math.max(0.1, p.T_apron / 100 - 0.1), d1: p.L_basin / 100, s2: 0 }; },
    solids(P, r) { const p = r.p, L = p.L_basin / 100, o = []; o.push({ t: 'pz', c: V98.col.rock, P: [[0, -p.W_A / 200], [L, -p.W_B / 200], [L, p.W_B / 200], [0, p.W_A / 200]], z0: -p.T_apron / 100, z1: 0 });
      [[-1, p.L_wall_L], [1, p.L_wall_R]].forEach(([sg, Lw]) => { const h = Lw / 200; [[0, h, p.W_A, p.H_up_A, p.B_base_A], [h, 2 * h, p.W_B, p.H_up_B, p.B_base_B]].forEach(([u0, u1, W, H, B]) => { const w = wall(p, W, H, B, sg); o.push({ t: 'su', c: V98.col.conc, P: w.P, u0, u1 }, { t: 'su', c: V98.col.pc, P: w.pc, u0, u1 }); }); });
      return o; },
    draw: P => V98STILL.draw(P) });
})();

/* ---- 魚道（案例庫）：各階斜坡 U 形槽、迴轉池、出口轉向段＋過壩段、消能檻 ---- */
(function () {
  const gk = 'FW_GEN', S = v98PR(gk, [], [], [['放置（本系統）', [{ k: 'p_side', nm: '設於', st: '1', min: '', max: '', def: '1', opt: [['1', '右岸側（面向下游）'], ['-1', '左岸側']] }, { k: 'p_xb', nm: '靠岸側牆外緣距中心 (m)', st: '0.1', min: '', max: '', def: 6 },
    { k: 'p_nSW', nm: '側面封牆座數', st: '1', min: '0', max: '', def: 1 }, { k: 'p_nTR', nm: '排石深槽座數', st: '1', min: '0', max: '', def: 1 }]]]);
  function geo(P) {   // 同原工具俯視圖幾何（cm；xf 沿槽、yf 自靠岸往河側、z 為絕對高程 m）
    const nL = Math.max(1, Math.min(6, Math.round(P.nS) - 1)), b = P.b, t = P.t, h = P.h, s = P.s, pl = P.pl, Sx = P.S / 100, xs = t + pl, Lg = P.L, Ls = Math.max(50, P.L - P.g), xe2 = xs + Ls;
    const len = k => k === 1 ? Lg : Ls, xe = k => xs + len(k), W = t + nL * (b + t), y0 = k => t + (k - 1) * (b + t), y1 = k => y0(k) + b, zlow = [], zhigh = [];
    { let z = P.Z0; for (let k = nL; k >= 1; k--) { zlow[k] = z; z += Sx * len(k) / 100; zhigh[k] = z; } }
    const Zo = zhigh[1] + P.dzc / 100, zAt = (k, x) => { x = Math.max(xs, Math.min(xe(k), x)); return k % 2 ? zlow[k] + Sx * (x - xs) / 100 : zlow[k] + Sx * (xe(k) - x) / 100; };
    const xC0 = xs + Lg, xC1 = xC0 + t, xC2 = xC1 + b, xC3 = xC2 + t, yo0 = W + P.cg, yo3 = yo0 + 2 * t + b, xO = xC3 + P.Lo;
    const baff = k => { const a = []; for (let j = 0; j < 200; j++) { const d = P.b0 + j * P.bs; if (d > len(k) - P.tb / 2 + 1e-6) break; a.push(k % 2 ? xe(k) - d : xs + d); } return a; };
    return { nL, b, t, h, s, pl, xs, xe, xe2, len, W, y0, y1, zlow, zAt, Zo, xC0, xC1, xC2, xC3, yo0, yo3, xO, baff };
  }
  function solids(P) {
    const g = geo(P), sg = +P.side === -1 ? -1 : 1, U = x => (g.xO - x) / 100, X = y => sg * (P.xb - y / 100), Z = z => z - g.Zo, o = [], hh = g.h / 100, ss = g.s / 100;
    const box = (xa, xb, ya, yb, za, zb) => { const u0 = U(Math.max(xa, xb)), u1 = U(Math.min(xa, xb)), A = xa > xb ? za : zb, B = xa > xb ? zb : za, x0 = Math.min(X(ya), X(yb)), x1 = Math.max(X(ya), X(yb)); if (u1 - u0 < 1e-4 || x1 - x0 < 1e-4) return; o.push({ t: 'bx', c: V98.col.conc, u0, u1, x0, x1, za: [Z(A[0]), Z(A[1])], zb: [Z(B[0]), Z(B[1])] }); };
    for (let k = 1; k <= g.nL; k++) { const xa = g.xs, xb = g.xe(k), za = g.zAt(k, xa), zb = g.zAt(k, xb);
      box(xa, xb, g.y0(k), g.y1(k), [za - ss, za], [zb - ss, zb]);   // 底板
      if (k === 1) box(xa, xb, 0, g.t, [za - ss, za + hh], [zb - ss, zb + hh]);   // 靠岸側牆
      if (k < g.nL) { const xm = Math.min(g.xe(k), g.xe(k + 1)), a1 = g.zAt(k, xa), a2 = g.zAt(k + 1, xa), b1 = g.zAt(k, xm), b2 = g.zAt(k + 1, xm); box(xa, xm, g.y1(k), g.y0(k + 1), [Math.min(a1, a2) - ss, Math.max(a1, a2) + hh], [Math.min(b1, b2) - ss, Math.max(b1, b2) + hh]);
        if (g.xe(k) > xm + 1) box(xm, g.xe(k), g.y1(k), g.y0(k + 1), [g.zAt(k, xm) - ss, g.zAt(k, xm) + hh], [zb - ss, zb + hh]); }
      else box(xa, xb, g.y1(k), g.y1(k) + g.t, [za - ss, za + hh], [zb - ss, zb + hh]);   // 河側外牆
      g.baff(k).forEach(x => { const z = g.zAt(k, x), hb = (P.ha + P.hb) / 200, tw = (P.ta + P.tb) / 4; box(x - tw, x + tw, g.y0(k), g.y1(k), [z, z + hb], [z, z + hb]); });   // 消能檻
    }
    for (let k = 1; k < g.nL; k++) { const z = g.zlow[k], ya = g.y0(k), yb = g.y1(k + 1);   // 迴轉池（底＋端牆）
      if (k % 2) { box(g.t, g.xs, ya, yb, [z - ss, z], [z - ss, z]); box(0, g.t, ya - g.t, yb + g.t, [z - ss, z + hh], [z - ss, z + hh]); }
      else { box(g.xe2, g.xe2 + g.pl, ya, yb, [z - ss, z], [z - ss, z]); box(g.xe2 + g.pl, g.xe2 + g.pl + g.t, ya - g.t, yb + g.t, [z - ss, z + hh], [z - ss, z + hh]); } }
    const zo = g.Zo, z1 = g.zAt(1, g.xe(1));   // 出口轉向段、過壩段
    box(g.xC0, g.xC3, g.y0(1), g.yo3, [z1 - ss, z1], [zo - ss, zo]); box(g.xC0, g.xC1, g.t, g.yo3, [z1 - ss, zo + hh], [z1 - ss, zo + hh]); box(g.xC2, g.xC3, 0, g.yo0, [z1 - ss, zo + hh], [z1 - ss, zo + hh]);
    box(g.xC3, g.xO, g.yo0, g.yo3, [zo - ss, zo], [zo - ss, zo]); box(g.xC3, g.xO, g.yo0, g.yo0 + g.t, [zo - ss, zo + hh], [zo - ss, zo + hh]); box(g.xC1, g.xO, g.yo3 - g.t, g.yo3, [zo - ss, zo + hh], [zo - ss, zo + hh]);
    return o;
  }
  v98Slt('fw', { S, label: '魚道（階段式迴轉，接防砂壩過壩段）', code: '魚道',
    note: '過壩段上游端（出口）置於此樁號，各階斜坡槽順水流方向往下游折返；設於右岸或左岸側，以靠岸側牆外緣距中心線定位；上游設計高＝出口段底；外包斷面以魚道橫向範圍概示',
    xs: P => { const g = geo(P), sg = +P.side === -1 ? -1 : 1; return sg * (P.xb - (g.y0(1) + g.b / 2) / 100); },
    calc(P) { const raw = V98G.gen(gk, P), rows = []; let no = 0; const nBaf = (() => { const q = raw.rows.find(x => /消能檻 座數/.test(x.n)); return q ? V98G.ev(q.m) : 0; })();
      raw.rows.forEach(q => { const v = V98G.ev(q.m), nm = String(q.n); if (!Number.isFinite(v)) return;
        if (/^魚道本體/.test(nm)) return;   // 合計列（與各階重複）
        if (/^消能檻 每座/.test(nm)) { if (/混凝土|鋼筋$/.test(nm)) return; rows.push(v98Row(++no, nm.replace('每座', '合計'), q.u, v * nBaf, `每座 ${v.toFixed(2)} × ${nBaf} 座`)); return; }
        if (/^側面封牆 每座/.test(nm)) { rows.push(v98Row(++no, nm.replace('每座', `（${P.nSW} 座）`), q.u, v * P.nSW, `每座 ${v.toFixed(2)} × ${P.nSW} 座（${q.fxs || q.m}）`)); return; }
        if (/^排石深槽 每座/.test(nm)) { rows.push(v98Row(++no, nm.replace('每座', `（${P.nTR} 座）`), q.u, v * P.nTR, `每座 ${v.toFixed(2)} × ${P.nTR} 座（${q.fxs || q.m}）`)); return; }
        rows.push(v98Row(++no, nm, q.u, v, q.fxs || q.m)); });
      const g = geo(P); return { raw, rows, checks: [{ ok: P.S <= 10, text: `斜率 S ${P.S}%（原圖 9%）` }, { ok: P.bs >= 150, text: `消能檻間距 ${P.bs} cm、共 ${nBaf} 座` }, { ok: true, text: `出口段底 EL ${g.Zo.toFixed(2)}、入口底 EL ${(+P.Z0).toFixed(2)} m（高差 ${(g.Zo - P.Z0).toFixed(2)} m）` }], set: { __gfw: g } }; },
    env(P) { const g = geo(P), sg = +P.side === -1 ? -1 : 1, xa = sg * P.xb, xb = sg * (P.xb - Math.max(g.W, g.yo3) / 100), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
      return { w: x1 - x0, whL: Math.max(0.05, -x0), whR: Math.max(0.05, x1), h2: 0.1, h3: Math.max(0.1, (g.Zo - P.Z0) + g.s / 100), d1: (g.xO) / 100, s2: 0 }; },
    solids: P => solids(P), draw: (P, r) => v98CaseDraw(gk, P, r) });
})();

/* ---- 掛上：開挖（案例自帶開挖列）、3D、型錄、總表類別 ---- */
(function () {
  const _sq = sltQty; sltQty = function (st, q) { const r = _sq(st, q); if (!V98.slt.includes(st.sty)) return r; r.rows = r.rows.filter(x => !/^結構物開挖/.test(x.it)); r.ex = r.rows.filter(x => /^開挖/.test(x.it) && x.u === 'm³').reduce((a, x) => a + x.v, 0); return r; };
  const _vs = v3dStruct; v3dStruct = function (st, O, M, E, MP) {
    if (!(st && st.type === 'sill' && V98.slt.includes(st.sty))) return _vs(st, O, M, E, MP);
    let n = 0; try { if (getPointAndNormalAtStation(st.sta)) { const pl = stPlace(st), W = (u, x, z) => { const w = stWorld(st, u, x); return w ? [w[0] - O[0], w[1] - O[1], pl.zS + z - O[2]] : null; }, Sd = sltRun(st, true).L.S, seen = {};
      Sd.forEach((s, i) => { const k = s.g || i, e = !seen[k] || i === Sd.length - 1 || s.t !== 'sx'; seen[k] = 1; n += v98Solid3D(M, E, s, W, e); }); } } catch (e) { console.error('v98 3D', st && st.name, e); }
    if (!n) return _vs(st, O, M, E, MP); V3D.stat.st++;
  };
  const CATG = { cst: '2', gcg: '2', stf: '2', dsr: '1', still: '3', fw: '36' }, MAT = { cst: ['混凝土', '鋼筋', '塊石'], stf: ['混凝土', '鋼筋', '混凝土砌石'], gcg: ['混凝土', '鋼筋', '塊石混凝土'], dsr: ['混凝土', '鋼筋'], still: ['塊石', '混凝土', '鋼筋'], fw: ['混凝土', '鋼筋'] },
    ALIAS = { cst: '崁石 嵌石 拱形固床工 逆坡段 塊石', stf: '階梯式固床工 階梯 雪山坑 踏面 級高 低水槽', gcg: '雪山坑 固床工 缺口 塊石混凝土', dsr: '防砂壩修復 既有壩 打除 溢洪口 修復 植石 仿岩', still: '靜水池 消能池 塊石池 水墊', fw: '魚道 生物通道 消能檻 迴轉池 過壩' };
  const _ci = catItems; catItems = function () { const A = _ci(); A.forEach(it => { const k = it.id.slice(3); if (it.id.startsWith('sl:') && CATG[k]) Object.assign(it, { g: CATG[k], mat: MAT[k], alias: ALIAS[k], sub: '原圖移植（數量依原圖幾何）' }); if (it.id === 'dn:eco') Object.assign(it, { g: '6', sub: '沿線設施（護岸）' }); if (it.id === 'dn:hp') Object.assign(it, { g: '8', sub: '沿線設施（護坡）' }); }); return A; };
  if (typeof ttWorks === 'function') { const _tw = ttWorks, CN = { still: '靜水池', fw: '魚道', dsr: '防砂壩修復' };
    ttWorks = function (curOnly) { const W = _tw(curOnly); try { const FL = new Set(V98.fac.map(k => DN_TYPES[k].label)); W.forEach(w => { const k = Object.keys(CN).find(k => SLT[k].label === w.sub); if (w.cat === '固床工' && k) w.cat = CN[k]; if (FL.has(w.sub)) w.cat = '護岸／護坡（沿線設施）'; }); } catch (e) { console.error(e); } return W; }; }
})();

/* ---- 沿線護岸設施（排水溝卡片，同 v9.7 道路邊坡設施）：生態槽框預鑄護岸、護坡（蜂巢格框＋乾砌石） ---- */
(function () {
  const f = dn2f, ce = v => Math.ceil(v - 1e-9), FLIP = ['flip', '方向（臨水面）', '', 1, 1, 'sel', [[1, '臨水面朝中心線（基線左側）'], [-1, '臨水面朝外（基線右側）']]];
  const bb = L => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity; L.forEach(P => P.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); })); return { x0, x1, z0 }; };
  function out(p, parts, Q) { const k = +p.flip === -1 ? -1 : 1, b = bb(parts.map(q => q[1])), dx = -(b.x0 + b.x1) / 2, polys = parts.map(q => q[1].map(([x, z]) => [(x + dx) * k, z - b.z0])), W = b.x1 - b.x0;
    return { polys, inner: [], Q, W, H: 0, Wb: W, Wt: W, zb: 0, hyd: { B: 0, m: 0 }, exA: 0, ov: {}, d3: { sweep: parts.map((q, i) => ({ m: q[0], P: polys[i], on: true })), k, dx } }; }
  const PRof = (gk, skip, over) => { const P0 = V98G.G[gk].P0, o = []; V98G.defOf(gk).forEach(([t, L]) => L.forEach(([k, nm, mn, mx, st, ty]) => { if (skip.includes(k)) return; const d = over && over[k] !== undefined ? over[k] : P0[k]; o.push(ty === 'chk' ? [k, nm, '', 1, d ? 1 : 0, 'sel', [[0, '否'], [1, '是']]] : [k, nm, unitOf(k, nm), st || 1, d]); })); o.push(FLIP); return o; };
  const unitOf = (k, nm) => /kg\/m/.test(nm) ? 'kg/m' : /kg/.test(nm) ? 'kg' : /每 m² 支數/.test(nm) ? '支/m²' : /mm/.test(nm) ? 'mm' : /（m）|\(m\)/.test(nm) ? 'm' : /層數|數（|支數|%|係數|比例|1:m|坡度|號數|^D|鋼筋號數|斜率/.test(nm) ? '' : 'cm';
  const per = (r, re, Lm) => { const q = r.rows.find(x => re.test(x.n)); return q ? V98G.ev(q.m) / Lm : 0; };
  const fxOf = (r, re) => { const q = r.rows.find(x => re.test(x.n)); return q ? String(q.fxs || '').replace(/× 全長 [\d.]+m/, '').replace(/（每延公尺[^）]*）/, '') : ''; };
  const REG = (key, def) => dn2Reg(key, Object.assign({ n: 0.015, sub: true, exQ: true, fac: true }, def));
  /* 生態槽框預鑄護岸：基礎（210 含打底，凹槽放基礎板預鑄塊）＋魚巢塊（下）／植生塊（上）沿 1:m 疊放＋頂端蓋板 */
  function ecoM(p) {
    const bw = p.ht + p.mf * p.hf, th = Math.atan(p.m), cs = Math.cos(th), sn = Math.sin(th), stB = p.hb - p.lap, nL = Math.round(p.np) + Math.round(p.nf);
    const Pk = k => [p.fx0 + stB * sn * k, p.y0 + stB * cs * k], Wp = (q, a, b) => [q[0] + a * cs + b * sn, q[1] - a * sn + b * cs];
    const fnd = [[-p.ht, 0], [-p.nw, 0], [-p.nw, -p.nh], [0, -p.nh], [0, -p.hf], [-bw, -p.hf]], lev = [[-bw, -p.hf - p.tb], [0, -p.hf - p.tb], [0, -p.hf], [-bw, -p.hf]];
    const slab = [[-p.nw, -p.nh], [0, -p.nh], [0, -(p.nh - p.sc)], [-p.nw + p.st1 + 35.5, -(p.nh - p.sc)], [-p.nw + p.st1, 0], [-p.nw, 0]];
    const blocks = []; for (let k = 0; k < nL; k++) { const q = Pk(k); blocks.push({ plant: k >= Math.round(p.nf), P: [Wp(q, 0, 0), Wp(q, p.d0, 0), Wp(q, p.Wt, p.hb), Wp(q, 0, p.hb)] }); }
    const cF = Pk(nL), cap = [cF, Wp(cF, p.ca, 0), Wp(cF, p.ca, p.cr), Wp(cF, 0, p.cl)];
    return { fnd, lev, slab, blocks, cap, nL, bw };
  }
  REG('eco', { alias: '生態槽框 預鑄護岸 魚巢 植生塊 生態護岸', label: '生態槽框預鑄護岸', mat: ['混凝土', '預鑄塊', '鋼筋'],
    PR: PRof('ECO_GEN', ['nU']),
    geo(p) {
      const m = ecoM(p), r = V98G.gen('ECO_GEN', Object.assign({}, p, { nU: 4 })), Lm = 4 * p.LU / 100, nB = L => ce(L * 100 / p.LB), PM = re => per(r, re, Lm);
      const Q = [
        { it: '210 kgf/cm² 混凝土基礎（含打底）', u: 'm³', v: PM(/混凝土基礎/), fx: fxOf(r, /混凝土基礎/) },
        { it: '模板（基礎前後側）', u: 'm²', v: PM(/^模板/), fx: fxOf(r, /^模板/) },
        { it: `鋼筋 D${p.D1}@${p.sp}`, u: 'kg', v: PM(/^鋼筋/), fx: fxOf(r, /^鋼筋/) },
        { it: `基礎板預鑄塊（L=${f(p.LU / 100)} m，${p.ws} kg）`, u: '片', fn: L => ce(L * 100 / p.LU), fx: L => `ceil(${f(L)} / ${f(p.LU / 100)})` },
        { it: '水中魚巢預鑄塊', u: '個', fn: L => Math.round(p.nf) * nB(L), fx: L => `${Math.round(p.nf)} 層 × ceil(${f(L)} / ${f(p.LB / 100)})` },
        { it: '植生預鑄塊', u: '個', fn: L => Math.round(p.np) * nB(L), fx: L => `${Math.round(p.np)} 層 × ceil(${f(L)} / ${f(p.LB / 100)})` },
        { it: `頂端蓋板預鑄塊（${p.wc} kg）`, u: '個', fn: nB, fx: L => `ceil(${f(L)} / ${f(p.LB / 100)})` },
        { it: '填裝土壤（植生塊內腔）', u: 'm³', v: PM(/填裝土壤/), fx: fxOf(r, /填裝土壤/) },
        { it: '填裝卵石（魚巢塊內腔，5≦ø≦15 cm）', u: 'm³', v: PM(/填裝卵石/), fx: fxOf(r, /填裝卵石/) },
        { it: '鋪不織布（沿塊後緣）', u: 'm²', v: PM(/不織布/), fx: fxOf(r, /不織布/) },
        { it: `開挖（基礎，外放 ${p.ox} cm、1:${p.em}）`, u: 'm³', v: PM(/^開挖/), fx: fxOf(r, /^開挖/) },
        { it: '回填（基礎前後側）', u: 'm³', v: PM(/^回填/), fx: fxOf(r, /^回填/) }];
      return out(p, [['conc', m.fnd], ['conc', m.lev], ['pcb', m.slab]].concat(m.blocks.map(b => [b.plant ? 'veg' : 'pcb', b.P]), [['pcb', m.cap]]), Q);
    } });
  /* 護坡（蜂巢格框＋乾砌石）：坡趾埋入 E、乾砌石段 H2、蜂巢格框段 H1，坡度 1:m */
  function hpM(p) {
    const c = Math.hypot(1, p.m), n = [1 / c, -p.m / c], z1 = p.E + p.H2, z2 = z1 + p.H1, T = (p.dmin + p.dmax) / 2, pt = z => [p.m * z, z], off = (q, d) => [q[0] + n[0] * d, q[1] + n[1] * d];
    const stone = [pt(0), pt(z1), off(pt(z1), T), off(pt(0), T)], hc = [pt(z1), pt(z2), off(pt(z2), p.hc), off(pt(z1), p.hc)];
    return { stone, hc, c, kf: p.r18 ? Math.round(c * 10) / 10 : c };
  }
  REG('hp', { alias: '護坡 蜂巢格框 乾砌石 錨釘 噴植 坡面保護', label: '護坡（蜂巢格框＋乾砌石）', mat: ['乾砌石', '蜂巢格框', '錨釘'],
    PR: PRof('HP_GEN', ['Lv', 'Lw', 'hs'], { r18: 0 }),
    geo(p) {
      const m = hpM(p), fS = (p.H2 + p.E) / 100 * m.kf, fG = p.H1 / 100 * m.kf, nA = L => ce(p.rho * fG * L), aLen = 2 * (p.aL - p.aW / 2) + Math.PI * p.aW / 2, kfs = p.r18 ? String(m.kf) : f(m.kf, 4);
      const Q = [
        { it: `乾砌石（長徑 ${p.dmin}～${p.dmax} cm 佔 ${p.pct}%）`, u: 'm²', v: fS, fx: `(${f(p.H2 / 100)}＋${f(p.E / 100)}) × 坡長係數 ${kfs}` },
        { it: '蜂巢格框', u: 'm²', v: fG, fx: `${f(p.H1 / 100)} × ${kfs}` },
        { it: '噴植法植生', u: 'm²', v: fG, fx: `${f(p.H1 / 100)} × ${kfs}` },
        { it: `錨釘 ø${p.aD} mm（原表未列）`, u: '支', fn: nA, fx: L => `ceil(${p.rho} 支/m² × ${f(fG, 3)} × ${f(L)})` },
        { it: `錨釘鋼筋 ø${p.aD} mm（含損耗 ${p.loss}%）`, u: 'kg', fn: L => nA(L) * aLen / 100 * p.aU * (1 + p.loss / 100), fx: L => `${nA(L)} 支 × ${f(aLen / 100, 4)} m × ${p.aU} × ${f(1 + p.loss / 100)}` }];
      if (p.bfq) { const Ht = p.E + p.H2 + p.H1, r = V98G.gen('HP_GEN', Object.assign({}, p, { Lw: 1 })); Q.push({ it: `回填壓實（壓實度 ≧ ${p.cmp}%）`, u: 'm³', v: per(r, /^回填壓實/, 1), fx: `坡頂平台＋坡面三角（總高 ${f(Ht / 100)} m）` }); }
      return out(p, [['stoneB', m.stone], ['veg', m.hc]], Q);
    } });
  V98.fac.forEach(k => { if (!V97.fac.includes(k)) V97.fac.push(k); });
  // 名稱、檢核
  const NM = { eco: '生態槽框', hp: '護坡' };
  const _add = dnAdd; dnAdd = function (mode, type) { const n0 = state.dns.length; _add(mode, type); const d = state.dns[state.dns.length - 1]; if (state.dns.length === n0 || !d || !NM[d.type]) return;
    let k = 1; while (state.dns.some(x => x !== d && x.name === NM[d.type] + k)) k++; d.name = NM[d.type] + k; d._k = null; dnPanelUI(); };
  const _ck = v97Checks; v97Checks = function (d) { const o = _ck(d), p = dn2P(d);
    if (d.type === 'eco') o.push({ ok: Math.abs(p.LU / p.LB - Math.round(p.LU / p.LB)) < 1e-6, t: `基礎板長 ${p.LU} 為預鑄塊長 ${p.LB} 的整數倍` }, { ok: p.lap <= p.hb * 0.1, t: `疊合量 ${p.lap} cm（≦ 塊高 10%）` }, { ok: p.np + p.nf >= 1, t: `預鑄塊 ${p.nf}＋${p.np} 層` });
    if (d.type === 'hp') o.push({ ok: p.Bt >= 200, t: `坡頂平台寬 ${p.Bt} cm（≧ 200）` }, { ok: p.E >= 60, t: `乾砌石埋入 ${p.E} cm（≧ 60）` }, { ok: p.dmin < p.dmax, t: `砌石長徑 ${p.dmin}～${p.dmax} cm` });
    return o; };
  // 3D 統計：道路邊坡設施與沿線護岸分開列
  const _inf = v3dInfo; v3dInfo = function () { _inf(); const s = document.getElementById('v3dStat'); if (!s) return; const on = d => !(typeof dnOn === 'function') || dnOn(d), D = (state.dns || []).filter(d => v97IsFac(d) && on(d)), a = D.filter(d => !V98.fac.includes(d.type)).length, b = D.length - a;
    let t = s.textContent.replace(/[；、]道路邊坡設施 \d+ 處/, '').replace(/[；、]沿線護岸 \d+ 處/, ''); const add = x => { t += (/；/.test(t) ? '、' : '；') + x; }; if (a > 0) add(`道路邊坡設施 ${a} 處`); if (b > 0) add(`沿線護岸 ${b} 處`); if (s.textContent !== t) s.textContent = t; };
})();
