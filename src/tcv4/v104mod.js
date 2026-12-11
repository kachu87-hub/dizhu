/* ============================================================================
   v10.4 新標準圖 10 項（82 號）：原工具 → ormodK.js（gen_v104.py），註冊與幾何數量在本檔
   固床工型式（結構物位置）：丁壩 gro、槽式固床工 tro、梯形混凝土砌塊石固床工 tzs、複式階梯式固床工 sgs2、鋼構壩 scd、
     橫向排水 tdr、砌石階梯 sst、防汛階梯與護坡橫樑 fst
   排水溝／路面卡片（沿線）：塊狀護欄 blk（道路邊坡設施）、土袋溝與 PE 土包袋 peb（排水溝）
   數量：本系統依圖面幾何重算（原工具校正係數、寫死值改參數，預設＝原值）；支、塊、片、個、座、組取整數
   標準圖：原工具 gen() 原圖（拿掉原圖數量表）＋本系統數量表
   結構物座標：u 順水流（下游為正）、x 橫向（面向下游右正）、z 相對結構物頂 zS（m）
   ============================================================================ */
var V104 = { slt: ['gro', 'tro', 'tzs', 'scd', 'tdr', 'sst', 'fst'], all: ['gro', 'tro', 'tzs', 'sgs2', 'scd', 'tdr', 'sst', 'fst'], fac: ['blk'], dn: ['peb'] };
const v104f = (v, d) => (+v).toFixed(d === undefined ? 2 : d);
const v104A = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

/* ---- 原圖（DiZhuCase gen 的 G/T、鋼構壩 items）→ 標準圖圖元 O（cm，y 向上） ---- */
const V104_LC = { STRUC: '#e2e8f0', STRUCT: '#e2e8f0', CONC: '#e2e8f0', STRUC_THIN: '#94a3b8', THIN: '#94a3b8', COBBLE: '#cbd5e1', STONE: '#cbd5e1', FLOW: '#38bdf8', REF: '#64748b', CENTER: '#64748b', DIM: '#7dd3fc',
  TEXT: '#e2e8f0', TITLE: '#fde047', TABLE: '#94a3b8', TABLE_TXT: '#e2e8f0', STEEL: '#f97316', PILE: '#a3e635', CROSSBAR: '#fb923c', REBAR: '#f87171', HATCH: '#64748b', PC: '#facc15', GRATE: '#a5b4fc', DELIN: '#fbbf24', EXIST: '#94a3b8', GROUND: '#a16207', WATER: '#38bdf8' };
function v104Col(ly) { if (V104_LC[ly]) return V104_LC[ly]; if (/DIM/.test(ly)) return '#7dd3fc'; if (/TXT|TEXT/.test(ly)) return '#e2e8f0'; if (/TITLE/.test(ly)) return '#fde047'; return '#e2e8f0'; }
function v104G2O(G, T, skip) {
  const O = [], sk = new Set(skip || ['ORIG_REF', 'GHOST']), dash = ly => /REF|CENTER|HIDDEN|DASH/.test(ly) ? [6, 4] : [];
  (G || []).forEach(e => { const ly = e.layer || '0'; if (sk.has(ly)) return; const c = v104Col(ly), w = Math.max(0.6, (e.lw || 1) * 1.1), d = e.dash && e.dash.length ? [6, 4] : dash(ly);
    if (e.type === 'line') O.push({ k: 'L', p: [[e.x1, e.y1], [e.x2, e.y2]], c, w, d, ly });
    else if (e.type === 'poly' && e.pts && e.pts.length > 1) O.push({ k: 'P', p: e.pts.map(q => [q[0], q[1]]), c, w, f: e.fill ? 'rgba(148,163,184,0.12)' : null, cl: !!e.closed, d, ly });
    else if (e.type === 'rect') O.push({ k: 'P', p: [[e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.h], [e.x, e.y + e.h]], c, w, f: null, cl: true, d, ly });
    else if (e.type === 'hatch' && e.pts && e.pts.length > 2) O.push({ k: 'P', p: e.pts.map(q => [q[0], q[1]]), c: null, w: 0, f: 'rgba(148,163,184,0.10)', cl: true, d: [], ly });
    else if (e.type === 'circle') O.push({ k: 'C', x: e.cx, y: e.cy, r: e.r, c, f: e.fill ? c : null, w, ly });
    else if (e.type === 'dot') O.push({ k: 'C', x: e.x, y: e.y, r: e.r || 2, c, f: c, w: 1, ly });
    else if (e.type === 'arc') { const a1 = e.a1 || 0, a2 = e.a2 === undefined ? Math.PI * 2 : e.a2, n = 16, p = []; for (let i = 0; i <= n; i++) { const t = a1 + (a2 - a1) * i / n; p.push([e.cx + e.r * Math.cos(t), e.cy + e.r * Math.sin(t)]); } O.push({ k: 'L', p, c, w, d, ly }); }
    else if (e.type === 'text') O.push({ k: 'T', x: e.x, y: e.y, s: String(e.txt), h: e.size || 20, c: /TITLE/.test(ly) ? '#fde047' : (ly === 'DIM' ? '#7dd3fc' : '#f8fafc'), al: e.align === 'left' ? 'left' : (e.align === 'right' ? 'right' : 'center'), bl: e.baseline === 'top' ? 'top' : (e.baseline === 'bottom' || e.baseline === 'alphabetic' ? 'bottom' : 'middle'), rot: (e.rot || 0) * Math.PI / 180, ly: '文字' }); });
  (T || []).forEach(t => { const ly = t.layer || 'TEXT'; if (sk.has(ly)) return; O.push({ k: 'T', x: t.x, y: t.y, s: String(t.text), h: t.h || 10, c: /TITLE/.test(ly) ? '#fde047' : (/DIM/.test(ly) ? '#7dd3fc' : '#f8fafc'), al: t.align === 'right' ? 'right' : (t.align === 'center' ? 'center' : 'left'), bl: 'bottom', rot: (t.rot || 0) * Math.PI / 180, ly: '文字' }); });
  return O;
}
function v104Draw(key, P0, rows, title) {   // 原圖（不含原圖數量表）＋本系統數量表
  const g = V104O[key]; if (!g) return []; let O;
  if (key === 'scd') { const r = g.gen(P0), z = r.zones && r.zones.z5, inZ = e => { if (!z) return false; const x = e.x1 !== undefined ? e.x1 : (e.x !== undefined ? e.x : (e.cx !== undefined ? e.cx : (e.pts ? e.pts[0][0] : NaN))), y = e.y1 !== undefined ? e.y1 : (e.y !== undefined ? e.y : (e.cy !== undefined ? e.cy : (e.pts ? e.pts[0][1] : NaN))); return x >= z.minX && x <= z.maxX && y >= z.minY && y <= z.maxY; };
    O = v104G2O((r.G || []).filter(e => !inZ(e)), []); }
  else { const r = g.gen(P0, { showTable: false, showOrigOverlay: false }); O = v104G2O(r.G, r.T); }
  const R = (rows || []).map(x => ({ name: x.name, unit: x.unit, qty: x.qty, perM: null, int: v98Int(x.unit), formula: x.formula }));
  return V98G.place(O, { rows: R, title: title || '本系統數量表（依圖面幾何）' });
}
/* PR 簡寫：[k, 名稱, 預設, 步距, 群組, 選項] → v98Slt 用 S */
function v104S(GT, L) {
  const PR = L.map(([k, nm, d, st, g, opt]) => { const q = { k: 'p_' + k, nm, st: String(st || 1), min: '', max: '', def: opt ? String(d) : d, g: g || 0 }; if (opt) q.opt = opt.map(([v, t]) => [String(v), t]); return q; });
  const DEF = {}; PR.forEach(q => { DEF[q.k] = q.def; }); return { PR, GT, DEF };
}
const v104R = (no, name, unit, qty, formula, note) => v98Row(no, name, unit, qty, formula, note);
const V104_SIDE = [[1, '右岸（面向下游）'], [-1, '左岸']];
const v104Rect = (u0, u1, x0, x1) => [[u0, x0], [u1, x0], [u1, x1], [u0, x1]];
const v104RZ = (a0, a1, z0, z1) => [[a0, z0], [a1, z0], [a1, z1], [a0, z1]];

/* ---- 'lf' 實體（兩環放樣：底環、頂環，各點 [u,x,z]）：平面／正視／斷面、3D ---- */
{ const _vv = v98Views; v98Views = function (S, xs) {
    const L = (S || []).filter(s => s.t === 'lf'); if (!L.length) return _vv.apply(this, arguments);   // 保留 S 上的標記（如 stf 的 __stf）
    const V = _vv((S || []).filter(s => s.t !== 'lf'), xs);
    const pv = (p, c) => ({ p, cl: true, c, f: null, d: false });
    L.forEach(s => { const A = s.R[0], B = s.R[1], all = A.concat(B); V.plan.push(pv(A.map(q => [q[0], q[1]]), s.c)); V.plan.push(Object.assign(pv(B.map(q => [q[0], q[1]]), s.c), { cl: true }));
      const xr = v98Rg(all, 1), zr = v98Rg(all, 2); V.elev.push(pv([[xr[0], zr[0]], [xr[1], zr[0]], [xr[1], zr[1]], [xr[0], zr[1]]], s.c));
      if (xs >= xr[0] && xs <= xr[1]) { const cut = R => { const o = []; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if ((a[1] - xs) * (b[1] - xs) <= 0 && a[1] !== b[1]) { const t = (xs - a[1]) / (b[1] - a[1]); o.push([a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t]); } } return o.sort((p, q) => p[0] - q[0]); };
        const a = cut(A), b = cut(B); if (a.length >= 2 && b.length >= 2) V.sect.push(pv([a[0], a[a.length - 1], b[b.length - 1], b[0]], s.c)); } });
    return V; }; }
{ const _s3 = v98Solid3D; v98Solid3D = function (M, E, s, W, edge) {
    if (s.t !== 'lf') return _s3(M, E, s, W, edge);
    const rings = s.R.map(R => ({ xz: R.map(q => [q[0], q[1]]), w: R.map(q => W(q[0], q[1], q[2])) })); if (rings.some(r => r.w.some(v => !v))) return 0;
    v3dLoft(M, edge ? E : null, rings, v98Col(s.c)); return 1; }; }

/* ============================ 1. 丁壩（仙區 45 林班 圖號 29） ============================ */
(function () {
  const S = v104S(['放置（本系統）', '平面形狀', '高度與坡度', '材料'], [
    ['side', '設於', 1, 1, 0, V104_SIDE], ['xb', '壩根（岸側）距中心線 (m)', 6, 0.1, 0], ['mode', '丁壩方向', 0, 1, 0, [[0, '上游向（壩頭偏上游）'], [1, '垂直水流'], [2, '下游向']]],
    ['theta', '偏角 θ (°)', 35.37, 0.5, 1], ['B_root', '根部底寬 (cm)', 2200, 10, 1], ['B_head', '壩頭底寬 (cm)', 700, 10, 1], ['L_short', '短邊底長 (cm)', 1000, 10, 1],
    ['H_root', '根部高 (cm)', 300, 5, 2], ['H_head', '壩頭高 (cm)', 200, 5, 2], ['m_slope', '側坡 1:m', 0.5, 0.05, 2],
    ['D_stone', '塊石粒徑 (cm)', 65, 5, 3], ['t_eq', '漿砌塊石折算厚 (cm)', 70, 5, 3]]);
  function geo(P) {
    const S0 = V104O.gro.solveCore({ bank_side: 'right', flow_dir: 'down', spur_mode: ['upstream', 'perp', 'downstream'][+P.mode] || 'upstream', theta_deflect: P.theta, stream_rot: 0, B_root: P.B_root, B_head: P.B_head, L_short: P.L_short, H_head: P.H_head, H_root: P.H_root, m_slope: P.m_slope, D_stone: P.D_stone, t_eq: P.t_eq });
    const sg = +P.side === -1 ? -1 : 1, M = ([cx, cy], z) => [-cy / 100, sg * (P.xb + cx / 100), z];
    let b = S0.poly.bot.slice(), t = S0.poly.top.slice(); const zt = [S0.H_root, S0.H_root, S0.H_head, S0.H_head];
    let bz = b.map(q => [q[0], q[1], 0]), tz = t.map((q, i) => [q[0], q[1], zt[i]]); if (v104A(b) < 0) { bz = bz.reverse(); tz = tz.reverse(); }
    // 多面體體積（散度定理）：底面、頂面（斜）、四個側面
    const F = [], vol = tri => { const [a, b2, c] = tri; return (a[0] * (b2[1] * c[2] - b2[2] * c[1]) - a[1] * (b2[0] * c[2] - b2[2] * c[0]) + a[2] * (b2[0] * c[1] - b2[1] * c[0])) / 6; };
    const n = bz.length; F.push([bz[0], bz[2], bz[1]], [bz[0], bz[3], bz[2]], [tz[0], tz[1], tz[2]], [tz[0], tz[2], tz[3]]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([bz[i], bz[j], tz[j]], [bz[i], tz[j], tz[i]]); }
    const V = Math.abs(F.reduce((s, f) => s + vol(f), 0)) / 1e6;
    return { S0, V, bot: S0.poly.bot.map(q => M(q, 0)), top: S0.poly.top.map((q, i) => M(q, zt[i] / 100)) };
  }
  v98Slt('gro', { S, label: '丁壩（漿砌塊石，仙區 45 林班 圖號 29）', code: '丁壩',
    fit: (sp, W) => ({ p_xb: Math.round(W * 50) / 100 }), fitTxt: '依此樁號溪床寬設定壩根距中心線＝溪床寬／2（壩根貼岸）',
    note: '壩根中點置於此樁號、靠所選岸側（壩根距中心線 xb），壩身伸向河心；方向可選上游向／垂直／下游向（偏角 θ）。上游設計高＝壩底（河床）；出露高＝根部高；數量依圖面幾何（底面四邊形＋斜頂面的多面體體積）',
    xs: P => { const g = geo(P); const xr = v98Rg(g.bot, 1); return (xr[0] + xr[1]) / 2; },
    calc(P) { const g = geo(P), S0 = g.S0, A = g.V / (P.t_eq / 100), Ab = Math.abs(v104A(S0.poly.bot)) / 1e4, At = Math.abs(v104A(S0.poly.top)) / 1e4;
      const rows = [v104R(1, `漿砌塊石（粒徑 ${P.D_stone} cm 以上佔 80%）實體積`, 'm³', g.V, `多面體（底 ${v104f(Ab, 1)} m²、斜頂 ${v104f(At, 1)} m²、根高 ${v104f(S0.H_root / 100)}→頭高 ${v104f(S0.H_head / 100)} m）`),
        v104R(2, '漿砌塊石（折算面積）', 'm²', A, `${v104f(g.V)} m³ ÷ 折算厚 ${v104f(P.t_eq / 100)} m`)];
      const checks = [{ ok: S0.B_head_top >= 60 && S0.B_root_top >= 100, text: `頂寬：壩頭 ${v104f(S0.B_head_top, 0)}、根部 ${v104f(S0.B_root_top, 0)} cm（坡 1:${S0.m_slope}）` },
        { ok: S0.H_root >= S0.H_head, text: `根部高 ${S0.H_root} ≧ 壩頭高 ${S0.H_head} cm（壩頂向河心降低）` }, { ok: +P.mode === 1 || (P.theta >= 10 && P.theta <= 45), text: `偏角 ${+P.mode === 1 ? '0（垂直）' : P.theta + '°'}（上游向丁壩常用 10～45°）` },
        { ok: true, text: `原工具以校正係數 0.97374 對齊原圖 359.87 m³／514.10 m²；本系統依幾何為 ${v104f(g.V)} m³／${v104f(A)} m²（見說明差異表）` }];
      return { rows, checks, g, set: { __g: g } }; },
    env(P) { const g = P.__g || geo(P), all = g.bot.concat(g.top), xr = v98Rg(all, 1), ur = v98Rg(all, 0); return { w: xr[1] - xr[0], whL: Math.max(0.05, -xr[0]), whR: Math.max(0.05, xr[1]), h2: Math.max(0.1, g.S0.H_root / 100), h3: 0.1, d1: ur[1] - ur[0], s2: 0 }; },
    solids: (P, r) => [{ t: 'lf', c: V98.col.rock, R: [r.g.bot, r.g.top] }],
    draw: (P, r) => v104Draw('gro', { bank_side: +P.side === -1 ? 'left' : 'right', flow_dir: 'down', spur_mode: ['upstream', 'perp', 'downstream'][+P.mode] || 'upstream', theta_deflect: P.theta, stream_rot: 0, B_root: P.B_root, B_head: P.B_head, L_short: P.L_short, H_head: P.H_head, H_root: P.H_root, m_slope: P.m_slope, D_stone: P.D_stone, t_eq: P.t_eq }, r.rows) });
})();

/* ============================ 2. 槽式固床工（十文溪 圖號 17） ============================ */
(function () {
  const S = v104S(['長度（左右分開）', 'AA 斷面（U 型砌石槽＋延長底板＋齒牆）', '護岸銜接（BB 斷面）與開挖', '鋼筋（原圖每公尺鋼筋表）', '塊石'], [
    ['L_L', '左側頂長（中心線以左）(cm)', 1015, 5, 0], ['L_R', '右側頂長（中心線以右）(cm)', 1015, 5, 0],
    ['W_slot', '內槽寬 (cm)', 300, 5, 1], ['t_wall', '側牆厚 (cm)', 50, 1, 1], ['H_wall', '牆身槽深 (cm)', 150, 5, 1], ['t_base', '底板厚 (cm)', 50, 1, 1], ['L_ext', '延長底板 (cm)', 150, 5, 1], ['W_tooth', '齒牆寬 (cm)', 50, 1, 1], ['H_tooth', '齒牆深 (cm)', 100, 5, 1],
    ['m_abut_L', '左側護岸坡 1:m', 0, 0.05, 2], ['m_abut_R', '右側護岸坡 1:m', 0, 0.05, 2], ['W_bb', 'BB 斷面底板寬 (cm)', 150, 5, 2], ['m_exc', '開挖坡 1:m', 0.3, 0.05, 2],
    ['w_ex1', 'AA 開挖工作寬（每側，底板段）(cm)', 33.85, 0.05, 2], ['w_ex2', 'AA 開挖工作寬（每側，齒牆段）(cm)', 30.8, 0.05, 2], ['w_bb1', 'BB 開挖工作寬（每側，底板段）(cm)', 39.25, 0.05, 2], ['w_bb2', 'BB 開挖工作寬（每側，齒牆段）(cm)', 31, 0.05, 2],
    ['n1', '① 19ø 每公尺支數', 10, 1, 3], ['n2', '② 19ø 每公尺支數', 10, 1, 3], ['n3', '③ 16ø 每公尺支數', 5, 1, 3], ['s_dist', '④⑦ 13ø 分布筋間距 (cm)', 20, 1, 3],
    ['e1', '① 筋長加長 (cm)', 30, 1, 3], ['e2', '② 筋長加長 (cm)', 30, 1, 3], ['e3', '③ 筋長加長 (cm)', 20, 1, 3], ['e6', '⑥ 筋長加長 (cm)', 10, 1, 3],
    ['w19', '19ø 單位重 (kg/m)', 2.25, 0.01, 3], ['w16', '16ø 單位重 (kg/m)', 1.56, 0.01, 3], ['w13', '13ø 單位重 (kg/m)', 0.994, 0.001, 3], ['N_dowel', '左岸植筋支數（圖示）', 10, 1, 3],
    ['D_masonry', '砌塊石粒徑 (cm)', 65, 5, 4], ['D_riprap', '拋塊石粒徑 (cm)', 90, 5, 4], ['L_riprap_out', '外側拋石寬 (cm)', 150, 5, 4], ['t_mas', '混凝土砌塊石折算厚 (cm)', 50, 5, 4]]);
  function M(P) {
    const t = P.t_wall, Ws = P.W_slot, H = P.H_wall, tb = P.t_base, Wu = 2 * t + Ws, Wrc = Wu + P.L_ext, Wt = Math.min(P.W_tooth, P.L_ext - 10), Ht = P.H_tooth, Wr = P.L_ext + P.L_riprap_out, L1 = P.L_L + P.L_R, Lbb = H * (P.m_abut_L + P.m_abut_R);
    const Vc = (2 * t * H + Wrc * tb + Wt * Ht) / 1e4, Af = (4 * H + 2 * tb + 2 * Ht) / 100, Vm = Ws * H / 1e4, Am = Vm / (P.t_mas / 100), Ar = Wr / 100;
    const L1b = (H + tb + Wrc + P.e1) / 100, L2b = (H + P.L_ext + Ht + P.e2) / 100, L3b = (2 * H + Ws + P.e3) / 100, n4 = Math.round((L1b + L2b + L3b) / (P.s_dist / 100));
    const RA = [[1, '19ø', P.n1, L1b, P.w19], [2, '19ø', P.n2, L2b, P.w19], [3, '16ø', P.n3, L3b, P.w16], [4, '13ø', n4, 1, P.w13]], Wa = RA.reduce((s, r) => s + r[2] * r[3] * r[4], 0);
    const h1 = (H + tb) / 100, h2 = Ht / 100, b1 = (Wrc + 2 * P.w_ex1) / 100, b2 = (Wt + 2 * P.w_ex2) / 100, Vex = (b1 + h1 * P.m_exc) * h1 + (b2 + h2 * P.m_exc) * h2, Vfi = Math.max(0, Vex - Vc - Vm);
    const Vcb = (P.W_bb * tb + Wt * Ht) / 1e4, Afb = (2 * tb + 2 * Ht) / 100, L5 = (P.W_bb - Wt + Ht) / 100, L6 = (P.W_bb + Ht + P.e6) / 100, n7 = Math.round((L5 + L6) / (P.s_dist / 100));
    const RB = [[5, '19ø', P.n1, L5, P.w19], [6, '19ø', P.n2, L6, P.w19], [7, '13ø', n7, 1, P.w13]], Wb = RB.reduce((s, r) => s + r[2] * r[3] * r[4], 0);
    const bb1 = (P.W_bb + 2 * P.w_bb1) / 100, bb2 = (Wt + 2 * P.w_bb2) / 100, Vexb = (bb1 + h1 * P.m_exc) * h1 + (bb2 + h2 * P.m_exc) * h2, Vfib = Math.max(0, Vexb - Vcb);
    return { t, Ws, H, tb, Wu, Wrc, Wt, Ht, Wr, L1, Lbb, Vc, Af, Vm, Am, Ar, RA, Wa, Vex, Vfi, Vcb, Afb, RB, Wb, Vexb, Vfib, h1, h2, b1, b2 };
  }
  v98Slt('tro', { S, label: '槽式固床工（U 型砌石槽＋延長底板，十文溪 圖號 17）', code: '槽式固床工', wKey: 'p_L_L',
    fit: (sp, W) => ({ p_L_L: Math.round(W * 50), p_L_R: Math.round(W * 50) }), fitTxt: '依此樁號溪床寬設定左右頂長＝溪床寬／2',
    note: 'U 型槽上游面置於此樁號、往下游為延長底板與拋石；全長＝左頂長＋右頂長（以中心線為界，左右可不同），兩端護岸坡（1:m）下另計 BB 斷面；上游設計高＝牆頂（槽內砌石面）；基礎深＝牆深＋底板＋齒牆',
    calc(P) { const m = M(P), L = m.L1 / 100, Lb = m.Lbb / 100, f = v104f, rows = []; let no = 0; const R = (nm, u, q, fx, nt) => rows.push(v104R(++no, nm, u, q, fx, nt));
      R('挖方（AA）', 'm³', m.Vex * L, `[(${f(m.b1)}＋${f(m.h1)}×${P.m_exc})×${f(m.h1)}＋(${f(m.b2)}＋${f(m.h2)}×${P.m_exc})×${f(m.h2)}] ${f(m.Vex, 3)} m³/m × ${f(L)} m`);
      R('填方（AA）', 'm³', m.Vfi * L, `(挖方 ${f(m.Vex, 3)}－混凝土 ${f(m.Vc, 3)}－砌石 ${f(m.Vm, 3)}) × ${f(L)}`, '原工具扣砌石 ×0.953，本系統依幾何全扣');
      R('210 kgf/cm² 混凝土（AA）', 'm³', m.Vc * L, `(2×${f(m.t / 100)}×${f(m.H / 100)}＋${f(m.Wrc / 100)}×${f(m.tb / 100)}＋${f(m.Wt / 100)}×${f(m.Ht / 100)}) × ${f(L)}`);
      R('軀體模板（AA）', 'm²', m.Af * L, `(4×${f(m.H / 100)}＋2×${f(m.tb / 100)}＋2×${f(m.Ht / 100)}) × ${f(L)}`);
      R('鋼筋（AA，依原圖鋼筋表）', 'kg', m.Wa * L, m.RA.map(r => `${'①②③④'[r[0] - 1]}${r[2]}×${f(r[3])}×${r[4]}`).join('＋') + ` ＝ ${f(m.Wa)} kg/m × ${f(L)}`);
      R(`混凝土砌塊石（ø${P.D_masonry} cm）`, 'm²', m.Am * L, `槽內 ${f(m.Ws / 100)}×${f(m.H / 100)}＝${f(m.Vm, 3)} m³/m ÷ 折算厚 ${f(P.t_mas / 100)} × ${f(L)}`, `體積 ${f(m.Vm * L)} m³`);
      R(`拋塊石（ø${P.D_riprap} cm）`, 'm²', m.Ar * L, `(${f(P.L_ext / 100)}＋${f(P.L_riprap_out / 100)}) × ${f(L)}`);
      if (Lb > 0) { R('挖方（BB 護岸下）', 'm³', m.Vexb * Lb, `${f(m.Vexb, 3)} m³/m × ${f(Lb)} m（${f(m.H / 100)}×(${P.m_abut_L}＋${P.m_abut_R})）`); R('填方（BB）', 'm³', m.Vfib * Lb, `(${f(m.Vexb, 3)}－${f(m.Vcb, 3)}) × ${f(Lb)}`);
        R('210 kgf/cm² 混凝土（BB）', 'm³', m.Vcb * Lb, `(${f(P.W_bb / 100)}×${f(m.tb / 100)}＋${f(m.Wt / 100)}×${f(m.Ht / 100)}) × ${f(Lb)}`); R('軀體模板（BB）', 'm²', m.Afb * Lb, `(2×${f(m.tb / 100)}＋2×${f(m.Ht / 100)}) × ${f(Lb)}`);
        R('鋼筋（BB，依原圖鋼筋表）', 'kg', m.Wb * Lb, m.RB.map(r => `${'⑤⑥⑦'[r[0] - 5]}${r[2]}×${f(r[3])}×${r[4]}`).join('＋') + ` × ${f(Lb)}`); }
      return { rows, m, checks: [{ ok: P.D_masonry <= P.W_slot / 2, text: `砌塊石 ø${P.D_masonry} cm、槽寬 ${P.W_slot} cm` }, { ok: P.W_tooth <= P.L_ext - 10, text: `齒牆寬 ${m.Wt} cm（≦ 延長底板−10）` }, { ok: m.Lbb > 0 || true, text: m.Lbb > 0 ? `兩端護岸坡下 BB 斷面長 ${f(Lb)} m` : '兩端護岸直立（坡 0），無 BB 段' }], set: { __m: m } }; },
    env(P) { const m = P.__m || M(P); return { w: m.L1 / 100, whL: P.L_L / 100, whR: P.L_R / 100, h2: 0.1, h3: (m.H + m.tb + m.Ht) / 100 - 0.1, d1: (m.Wu + m.Wr) / 100, s2: 0 }; },
    solids(P, r) { const m = r.m, U = v => v / 100, x0 = -P.L_L / 100, x1 = P.L_R / 100, H = m.H / 100, sx = (g, c, P2) => ({ t: 'sx', g, c, P: P2, x0, x1 });
      return [sx('w1', V98.col.conc, v104RZ(0, U(m.t), -H, 0)), sx('w2', V98.col.conc, v104RZ(U(m.t + m.Ws), U(m.Wu), -H, 0)), sx('b', V98.col.conc, v104RZ(0, U(m.Wrc), -H - U(m.tb), -H)),
        sx('k', V98.col.conc, v104RZ(U(m.Wrc - m.Wt), U(m.Wrc), -H - U(m.tb + m.Ht), -H - U(m.tb))), sx('m', V98.col.rock, v104RZ(U(m.t), U(m.t + m.Ws), -H, 0)), sx('r', V98.col.rock, v104RZ(U(m.Wu), U(m.Wu + m.Wr), -H, Math.min(0, -H + P.D_riprap / 100)))]; },
    draw: (P, r) => v104Draw('tro', Object.assign({}, P, { L1: P.L_L + P.L_R }), r.rows) });
})();

/* ============================ 3. 梯形混凝土砌塊石固床工（#5 圖號 28） ============================ */
(function () {
  const S = v104S(['長度（左右分開）', '斷面', '開挖'], [['L_L', '左側長（中心線以左）(cm)', 2015, 5, 0], ['L_R', '右側長（中心線以右）(cm)', 2045, 5, 0],
    ['B_top', '頂寬 (cm)', 100, 5, 1], ['H', '高 (cm)', 200, 5, 1], ['m_up', '上游坡 1:m', 0.5, 0.05, 1], ['m_dn', '下游坡 1:m', 0.5, 0.05, 1], ['D_stone', '塊石粒徑 (cm)', 65, 5, 1],
    ['m_exc', '開挖坡 1:m', 0.3, 0.05, 2], ['w_work', '開挖工作寬（每側）(cm)', 30.775, 0.005, 2]]);
  const M = P => { const dxu = P.H * P.m_up, dxd = P.H * P.m_dn, Bb = dxu + P.B_top + dxd, Be = Bb + 2 * P.w_work, Bt = Be + 2 * P.H * P.m_exc, L = (P.L_L + P.L_R) / 100, A = (P.B_top + Bb) / 2 * P.H / 1e4, Ae = (Be + Bt) / 2 * P.H / 1e4; return { dxu, dxd, Bb, Be, Bt, L, A, Ae, V: A * L, Ve: Ae * L }; };
  v98Slt('tzs', { S, label: '梯形混凝土砌塊石固床工（#5，仙區 45 林班 圖號 28）', code: '梯形砌塊石固床工', wKey: 'p_L_L',
    fit: (sp, W) => ({ p_L_L: Math.round(W * 50) + 100, p_L_R: Math.round(W * 50) + 100 }), fitTxt: '依此樁號溪床寬設定左右長＝溪床寬／2＋嵌入 1 m',
    note: '頂寬中線置於此樁號；全長＝左長＋右長（以中心線為界，左右可不同）；上游設計高＝頂面；梯形斷面全高埋設（出露高取 0.1 m）；開挖為梯形（每側工作寬、1:m）',
    calc(P) { const m = M(P), f = v104f; const rows = [v104R(1, '挖方', 'm³', m.Ve, `((${f(m.Be / 100)}＋${f(m.Bt / 100)})/2×${f(P.H / 100)}) ${f(m.Ae, 3)} × ${f(m.L)}`), v104R(2, '填方', 'm³', Math.max(0, m.Ve - m.V), `${f(m.Ve)}－${f(m.V)}`),
      v104R(3, `混凝土砌塊石（ø${P.D_stone} cm）`, 'm³', m.V, `((${f(P.B_top / 100)}＋${f(m.Bb / 100)})/2×${f(P.H / 100)}) ${f(m.A, 3)} × ${f(m.L)}`, '原圖表單位標 m²，數值即體積')];
      return { rows, m, checks: [{ ok: P.B_top >= P.D_stone, text: `頂寬 ${P.B_top} ≧ 塊石粒徑 ${P.D_stone} cm` }, { ok: true, text: `底寬 ${f(m.Bb, 1)} cm、斷面積 ${f(m.A, 3)} m²` }], set: { __m: m } }; },
    env(P) { const m = P.__m || M(P); return { w: m.L, whL: P.L_L / 100, whR: P.L_R / 100, h2: 0.1, h3: Math.max(0.1, P.H / 100 - 0.1), d1: m.Bb / 100, s2: 0 }; },
    solids(P, r) { const m = r.m, u0 = -(P.B_top / 2 + m.dxu) / 100; return [{ t: 'sx', g: 'b', c: V98.col.rock, x0: -P.L_L / 100, x1: P.L_R / 100, P: [[u0, -P.H / 100], [u0 + m.Bb / 100, -P.H / 100], [P.B_top / 200, 0], [-P.B_top / 200, 0]] }]; },
    draw: (P, r) => v104Draw('tzs', Object.assign({}, P, { L_tot: P.L_L + P.L_R }), r.rows) });
})();

/* ============================ 4. 鋼構壩（鋼管構造，B-14、B-16～22） ============================ */
(function () {
  const S = v104S(['鋼構單元配置（左右分開）', '底版與基樁', '翼牆（左右分開）', '鋼構（依 B-21／B-22 鋼構明細表）', '鋼筋與附屬（依原圖配筋）'], [
    ['N_left', '左側段鋼構座數', 2, 1, 0], ['N_mid', '溢流段鋼構座數', 3, 1, 0], ['N_right', '右側段鋼構座數', 2, 1, 0], ['S_col', '柱距 (cm)', 140, 5, 0], ['E_toe', '端距 (cm)', 89, 1, 0],
    ['H_slab', '底版厚 (cm)', 150, 5, 1], ['B_slab', '底版寬（順水流）(cm)', 536, 5, 1], ['D_pile', '基樁直徑 (cm)', 80, 5, 1], ['L_pile', '基樁長 (cm)', 800, 10, 1], ['S_pile_y', '前後排樁距 (cm)', 280, 5, 1], ['N_pile_row', '每排樁數（0＝同鋼構座數）', 0, 1, 1], ['t_pc', '打底厚 (cm)', 10, 1, 1],
    ['H_wing_lo', '翼牆下段高 (cm)', 300, 10, 2], ['H_wing_hi', '翼牆上段高 (cm)', 250, 10, 2], ['W_wing_L', '左翼長 (cm)', 200, 10, 2], ['W_wing_R', '右翼長 (cm)', 420, 10, 2], ['W_top_L', '左翼頂寬 (cm)', 252, 2, 2], ['W_top_R', '右翼頂寬 (cm)', 240, 2, 2], ['dB_wing', '翼牆底寬＝底版寬－ (cm)', 178, 1, 2],
    ['H_mid', '溢流段鋼構高 (cm)', 250, 10, 3], ['H_side', '兩側段鋼構高 (cm)', 300, 10, 3], ['H_embed', '鋼管埋入底版深 (cm)', 100, 5, 3], ['N_bar_mid', '溢流段橫管層數', 2, 1, 3], ['N_bar_side', '兩側段橫管層數', 3, 1, 3],
    ['D_main', '主管徑 (cm)', 40.64, 0.01, 3, [[35.56, 'ø355.6'], [40.64, 'ø406.4'], [45.72, 'ø457.2']]], ['D_cross', '橫管徑 (cm)', 19.07, 0.01, 3, [[16.52, 'ø165.2'], [19.07, 'ø190.7'], [21.63, 'ø216.3']]],
    ['s_F12', '底版 F1/F2 19ø 間距 (cm)', 30, 1, 4], ['n_F3', '底版 F3 19ø 每公尺支數', 35, 1, 4], ['n_F4', '底版 F4 16ø 每公尺支數', 6, 1, 4], ['cov', '保護層 (cm)', 15, 1, 4], ['n_shear', '翼牆剪力筋每 6.2 m 支數', 87, 1, 4], ['L_shear', '剪力筋長 (m)', 1.2, 0.05, 4],
    ['n_rebar_p', '基樁主筋支數（25ø）', 12, 1, 4], ['s_hoop', '基樁箍筋間距 (cm)', 20, 1, 4], ['n_dw', '基樁連接筋支數（19ø）', 12, 1, 4], ['L_dw', '連接筋長 (m)', 1.5, 0.05, 4], ['n_tube', '每樁觀測管數', 4, 1, 4],
    ['w25', '25ø 單位重', 3.98, 0.01, 4], ['w19', '19ø 單位重', 2.25, 0.01, 4], ['w16', '16ø 單位重', 1.56, 0.01, 4]]);
  function M(P) {
    const g = V104O.scd, r = g.gen(Object.assign({}, g.P0, { N_left: P.N_left, N_mid: P.N_mid, N_right: P.N_right, S_col: P.S_col, E_toe: P.E_toe, H_slab: P.H_slab, B_slab: P.B_slab, H_wing_lo: P.H_wing_lo, H_wing_hi: P.H_wing_hi, W_wing_L: P.W_wing_L, W_wing_R: P.W_wing_R, W_top_L: P.W_top_L, W_top_R: P.W_top_R, D_pile: P.D_pile, L_pile: P.L_pile, S_pile_y: P.S_pile_y, N_pile_row: P.N_pile_row, n_rebar_p: P.n_rebar_p, H_mid: P.H_mid, H_side: P.H_side, H_embed: P.H_embed, N_bar_mid: P.N_bar_mid, N_bar_side: P.N_bar_side, D_main: P.D_main, D_cross: P.D_cross }));
    const S0 = r.S, Hw = P.H_wing_lo + P.H_wing_hi, dHL = Math.round(P.W_wing_L * 0.1), dHR = Math.round(P.W_wing_R * 0.1), Ls = S0.L_pile_slab / 100, wb = (P.B_slab - P.dB_wing) / 100;
    const Vs = P.B_slab / 100 * P.H_slab / 100 * Ls, AwL = 0.5 * (P.W_top_L / 100 + wb) * ((Hw + dHL * 0.5) / 100), AwR = 0.5 * (P.W_top_R / 100 + wb) * ((Hw + dHR * 0.5) / 100);
    const VwL = AwL * (P.W_wing_L + S0.W_slope * 0.5) / 100, VwR = AwR * (P.W_wing_R + S0.W_slope * 0.5) / 100, Vp1 = Math.PI * Math.pow(P.D_pile / 200, 2) * P.L_pile / 100, Vp = S0.N_piles * Vp1, Vpc = P.B_slab / 100 * Ls * P.t_pc / 100;
    const LF12 = (P.B_slab - P.cov + 2 * (P.H_slab - P.cov)) / 100, WF12 = 2 * (100 / P.s_F12) * LF12 * P.w19 * Ls, WF3 = P.n_F3 * 1 * P.w19 * Ls, LF4 = (P.H_slab - P.cov + 30 + 15) / 100, WF4 = P.n_F4 * LF4 * P.w16 * Ls;
    const nSh = Math.round(P.n_shear * (P.W_wing_L + P.W_wing_R) / 620), WSh = nSh * P.L_shear * P.w19, LMp = (P.L_pile + 50) / 100, WPm = S0.N_piles * P.n_rebar_p * LMp * P.w25;
    const nHoop = Math.ceil(P.L_pile / P.s_hoop) + 2, LH = Math.PI * (P.D_pile - P.cov) / 100 + 0.30, WPh = S0.N_piles * 2 * nHoop * LH * P.w16, WPd = S0.N_piles * P.n_dw * P.L_dw * P.w19, Ltube = S0.N_piles * P.n_tube * P.L_pile / 100;
    const Af_s = 2 * P.H_slab / 100 * (Ls + P.B_slab / 100), slw = Hw / 100 * (Math.sqrt(1 + 0.09) + Math.sqrt(1 + 0.04)), Af_w = slw * (P.W_wing_L + P.W_wing_R + S0.W_slope) / 100;
    const Wmid = P.N_mid * r.bom25.unitTotal, Wsid = (P.N_left + P.N_right) * r.bom30.unitTotal;
    return { r, S0, Hw, dHL, dHR, Ls, Vs, AwL, AwR, VwL, VwR, Vp, Vpc, LF12, WF12, WF3, LF4, WF4, nSh, WSh, LMp, WPm, nHoop, LH, WPh, WPd, Ltube, Af_s, slw, Af_w, Wmid, Wsid };
  }
  v98Slt('scd', { S, label: '鋼構壩（鋼管構造，B-14／B-16～22）', code: '鋼構壩',
    fit: (sp, W) => { const P = TCO_S.scd.getParams(sp); return { p_W_wing_L: Math.max(100, Math.round((W * 100 - ((2 * (P.N_left + P.N_mid + P.N_right) - 1) * P.S_col + 2 * P.E_toe)) / 2)), p_W_wing_R: Math.max(100, Math.round((W * 100 - ((2 * (P.N_left + P.N_mid + P.N_right) - 1) * P.S_col + 2 * P.E_toe)) / 2)) }; },
    fitTxt: '依此樁號溪床寬設定左右翼長＝(溪床寬－鋼構段寬)／2',
    note: '鋼構段中心置於此樁號（左翼在左）；上游設計高＝溢流段鋼構頂；出露高＝溢流段鋼構高；基礎深＝底版厚；順水流厚＝底版寬。鋼構重依 B-21／B-22 鋼構明細表（高度、管徑、橫管層數增減依原工具明文增量式）',
    calc(P) { const m = M(P), f = v104f, rows = []; let no = 0; const R = (nm, u, q, fx, nt) => rows.push(v104R(++no, nm, u, q, fx, nt)), S0 = m.S0;
      R('壩體底版混凝土（280 kgf/cm²）', 'm³', m.Vs, `${f(P.B_slab / 100)}×${f(P.H_slab / 100)}×${f(m.Ls)}`, 'B-14 底版');
      R('左右翼牆混凝土（280 kgf/cm²）', 'm³', m.VwL + m.VwR, `${f(m.AwL)}×${f((P.W_wing_L + S0.W_slope / 2) / 100)}＋${f(m.AwR)}×${f((P.W_wing_R + S0.W_slope / 2) / 100)}`, 'AA／BB 梯形斷面（頂寬、底寬＝底版寬－' + P.dB_wing + '）');
      R('場鑄基樁混凝土（280 kgf/cm²）', 'm³', m.Vp, `${S0.N_piles} 支×π×(${f(P.D_pile / 200)})²×${f(P.L_pile / 100)}`, 'B-16');
      R(`打底混凝土（210 kgf/cm²，t=${P.t_pc} cm）`, 'm³', m.Vpc, `${f(P.B_slab / 100)}×${f(m.Ls)}×${f(P.t_pc / 100)}`);
      R('底版普通模板', 'm²', m.Af_s, `2×${f(P.H_slab / 100)}×(${f(m.Ls)}＋${f(P.B_slab / 100)})`); R('翼牆造型模板', 'm²', m.Af_w, `${f(m.slw)}×${f((P.W_wing_L + P.W_wing_R + S0.W_slope) / 100)}`);
      R(`底版主副筋 F1/F2（19ø@${P.s_F12}）`, 'kg', m.WF12, `2×${f(100 / P.s_F12)} 支/m×${f(m.LF12)}×${P.w19}×${f(m.Ls)}`); R('底版分布筋 F3（19ø）', 'kg', m.WF3, `${P.n_F3} 支/m×1.00×${P.w19}×${f(m.Ls)}`);
      R('底版支撐筋 F4（16ø）', 'kg', m.WF4, `${P.n_F4} 支/m×${f(m.LF4)}×${P.w16}×${f(m.Ls)}`); R('翼牆剪力筋（19ø@1m）', 'kg', m.WSh, `${m.nSh} 支×${P.L_shear}×${P.w19}`);
      R(`基樁主筋（${P.n_rebar_p}-25ø）`, 'kg', m.WPm, `${S0.N_piles}×${P.n_rebar_p}×${f(m.LMp)}×${P.w25}`); R(`基樁內外箍筋（16ø@${P.s_hoop}）`, 'kg', m.WPh, `${S0.N_piles}×2×${m.nHoop}×${f(m.LH)}×${P.w16}`);
      R(`基樁連接筋（19ø×${P.n_dw}）`, 'kg', m.WPd, `${S0.N_piles}×${P.n_dw}×${P.L_dw}×${P.w19}`); R('試驗觀測管（2" PVC）', 'm', m.Ltube, `${S0.N_piles}×${P.n_tube}×${f(P.L_pile / 100)}`);
      R(`溢流段鋼構 H=${f(P.H_mid / 100)} m（含橫管）`, 'kg', m.Wmid, `${P.N_mid} 座×${f(m.r.bom25.unitTotal)}`, 'B-21 鋼構明細表'); R(`兩側段鋼構 H=${f(P.H_side / 100)} m（含橫管）`, 'kg', m.Wsid, `${P.N_left + P.N_right} 座×${f(m.r.bom30.unitTotal)}`, 'B-22 鋼構明細表');
      R('全壩鋼構總質量（STK490／SM490A／SS400）', 't', (m.Wmid + m.Wsid) / 1000, `(${f(m.Wmid)}＋${f(m.Wsid)})÷1000`); R('場鑄基樁', '支', S0.N_piles, `2 排 × ${S0.N_pile_row} 支`);
      const checks = (m.r.checks || []).map(c => ({ ok: c.lv !== 'err', text: c.txt })).concat([{ ok: true, text: `鋼構段寬 ${f(S0.W_main / 100)} m、全長 ${f(S0.L_total / 100)} m、溢流落差 ${f(S0.dH_spill / 100)} m` }]);
      return { rows, m, checks, set: { __m: m } }; },
    env(P) { const m = P.__m || M(P), S0 = m.S0, xc = (P.W_wing_L + S0.W_slope + S0.W_main / 2) / 100; return { w: S0.L_total / 100, whL: xc, whR: S0.L_total / 100 - xc, h2: P.H_mid / 100, h3: P.H_slab / 100, d1: P.B_slab / 100, s2: 0 }; },
    solids(P, r) { const m = r.m, S0 = m.S0, xc = (P.W_wing_L + S0.W_slope + S0.W_main / 2), X = v => (v - xc) / 100, B = P.B_slab / 100, zs = -P.H_mid / 100, o = [];
      const xSL = P.W_wing_L + S0.W_slope - 200, Lp = S0.L_pile_slab; o.push({ t: 'pz', c: V98.col.conc, P: v104Rect(0, B, X(xSL), X(xSL + Lp)), z0: zs - P.H_slab / 100, z1: zs }, { t: 'pz', c: V98.col.pc, P: v104Rect(-0.04, B + 0.04, X(xSL) - 0.04, X(xSL + Lp) + 0.04), z0: zs - (P.H_slab + P.t_pc) / 100, z1: zs - P.H_slab / 100 });
      const yW = zs + (P.H_wing_lo + P.H_wing_hi) / 100, xML = P.W_wing_L + S0.W_slope, xMR = xML + S0.W_main;
      [[-1, P.W_wing_L, P.W_top_L, m.dHL], [1, P.W_wing_R, P.W_top_R, m.dHR]].forEach(([sg, Ww, Wt, dH]) => { const u0 = B / 2 - Wt / 200, u1 = B / 2 + Wt / 200;
        const Pe = sg < 0 ? [[X(0), zs], [X(xML), zs], [X(xML), zs], [X(xML - S0.W_slope), yW], [X(0), yW + dH / 100]] : [[X(xMR), zs], [X(S0.L_total), zs], [X(S0.L_total), yW + dH / 100], [X(xMR + S0.W_slope), yW], [X(xMR), zs]];
        o.push({ t: 'su', c: V98.col.conc, P: Pe.filter((q, i, a) => i === 0 || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]), u0, u1 }); });
      const nT = P.N_left + P.N_mid + P.N_right, span = (2 * nT - 1) * P.S_col, c0 = xML + (S0.W_main - span) / 2, d = P.D_main / 100, uU = B / 2 - 0.99, uD = B / 2 + 0.99;
      for (let k = 0; k < nT; k++) { const mid = k >= P.N_left && k < P.N_left + P.N_mid, H = (mid ? P.H_mid : P.H_side) / 100; [c0 + 2 * k * P.S_col, c0 + (2 * k + 1) * P.S_col].forEach(xc2 => [uU, uD].forEach(u => o.push({ t: 'pz', c: V98.col.rock, P: v104Rect(u - d / 2, u + d / 2, X(xc2) - d / 2, X(xc2) + d / 2), z0: zs, z1: zs + H })));
        o.push({ t: 'pz', c: V98.col.rock, P: v104Rect(uU - 0.1, uD + 0.1, X(c0 + 2 * k * P.S_col) - 0.1, X(c0 + (2 * k + 1) * P.S_col) + 0.1), z0: zs + H - P.D_cross / 100, z1: zs + H }); }
      return o; },
    draw: (P, r) => v104Draw('scd', Object.assign({}, V104O.scd.P0, P), r.rows) });
})();

/* ============================ 5. 橫向排水（截水溝＋集水井＋TGB 市售格柵） ============================ */
(function () {
  const TG = ['TGB-30', 'TGB-35', 'TGB-40', 'TGB-45', 'TGB-50', 'TGB-55', 'TGB-60'];
  const S = v104S(['格柵與溝身', '集水井（設於一端）與塊狀護欄', '前後銜接 RC 路面', '鋼筋（依原圖配筋，D16@15、D13@30）'], [
    ['tgb', 'TGB 市售格柵型號', 6, 1, 0, TG.map((t, i) => [i, t])], ['N_grate', '格柵板片數', 4, 1, 0], ['skew_deg', '橫向斜交角 (°)', 0, 1, 0], ['H_in_up', '上游端溝淨深 (cm)', 60, 5, 0], ['H_in_dn', '集水井端溝淨深 (cm)', 70, 5, 0], ['t_wall', '溝壁厚 (cm)', 25, 1, 0], ['t_bot', '溝底版厚 (cm)', 25, 1, 0],
    ['cb_side', '集水井位置', 1, 1, 1, [[1, '右端（面向下游）'], [-1, '左端']]], ['cb_W_in', '集水井內寬（沿路）(cm)', 115, 5, 1], ['cb_L_in', '集水井內長（垂直路）(cm)', 100, 5, 1], ['cb_t', '集水井壁厚 (cm)', 35, 1, 1], ['cb_D', '集水井深 (cm)', 145, 5, 1],
    ['N_barrier', '塊狀護欄', 2, 1, 1, [[2, '2 座'], [0, '不設']]], ['barL', '護欄長 (cm)', 75, 1, 1], ['barH', '護欄高 (cm)', 50, 1, 1], ['barW', '護欄厚 (cm)', 30, 1, 1],
    ['L_apron', '前後銜接路面長（每側）(cm)', 180, 10, 2], ['t_apron', '銜接路面厚 (cm)', 15, 1, 2],
    ['S_main', 'D16 主筋間距 (cm)', 15, 1, 3], ['S_dist', 'D13 分布筋間距 (cm)', 30, 1, 3], ['c_m', '主筋扣減（保護層）(cm)', 10, 1, 3], ['c_w', '主筋底部扣減 (cm)', 15, 1, 3], ['hk', '主筋彎鉤加長 (cm)', 36, 1, 3], ['loss', '鋼筋損耗 (%)', 5, 0.5, 3], ['w16', 'D16 單位重', 1.56, 0.01, 3], ['w13', 'D13 單位重', 0.994, 0.001, 3]]);
  function M(P) {
    const r = V104O.tdr.solveCore(Object.assign({}, V104O.tdr.P0, P, { tgb_type: TG[+P.tgb] || 'TGB-60', N_barrier: +P.N_barrier })), s = r;
    const volBar = (+P.N_barrier ? 2 : 0) * P.barL * P.barH * P.barW / 1e6, Vc = s.volTrench + s.volCB + volBar, formBar = (+P.N_barrier ? 2 : 0) * 2 * (P.barL + P.barW) * P.barH / 1e4, Af = s.formTrench + s.formCB + formBar;
    const nMain = Math.floor(s.L_culv / P.S_main) + 1, lenMain = (2 * (s.H_out_avg - P.c_m) + (s.W_out - P.c_w) + P.hk) / 100, w16 = nMain * lenMain * P.w16, nDist = Math.floor((2 * s.H_out_avg + s.W_out) / P.S_dist) + 2, w13 = nDist * ((s.L_culv - P.c_w) / 100) * P.w13;
    const per = 2 * (s.cb_W_out + s.cb_L_out) / 100, wcb = Math.floor(per * 100 / P.S_dist) * (s.cb_D / 100) * P.w16 + Math.floor(s.cb_D / P.S_dist) * per * P.w13, Wr = (w16 + w13 + wcb) * (1 + P.loss / 100);
    return { s, volBar, Vc, formBar, Af, nMain, lenMain, w16, nDist, w13, wcb, Wr, Aap: s.areaApron, Vap: s.volApron };
  }
  v98Slt('tdr', { S, label: '橫向排水（截水溝＋集水井＋TGB 市售格柵）', code: '橫向排水',
    fit: (sp, W) => ({ p_N_grate: Math.max(2, Math.min(10, Math.round(W))) }), fitTxt: '依此樁號路寬設定格柵片數＝路寬（每片 1 m）',
    note: '橫越道路設置：截水溝中點置於此樁號（溝軸垂直中心線），集水井設於所選一端；頂面齊路面（出露高 0）；基礎深＝集水井深；順路面方向厚＝前後銜接路面＋溝寬。斜交角只影響原圖與銜接路面投影（3D 依正交繪製）',
    calc(P) { const m = M(P), s = m.s, f = v104f, rows = []; let no = 0; const R = (nm, u, q, fx, nt) => rows.push(v104R(++no, nm, u, q, fx, nt));
      R('截水溝＋集水井＋護欄 210 kgf/cm² 混凝土', 'm³', m.Vc, `溝身 ${f(s.volTrench, 3)}（U 斷面 ${f(s.areaU_cm2 / 1e4, 4)} m²×${f(s.L_culv / 100)}）＋集水井 ${f(s.volCB, 3)}${m.volBar ? `＋護欄 ${f(m.volBar, 3)}` : ''}`);
      R('普通模板', 'm²', m.Af, `溝身 ${f(s.formTrench)}＋集水井 ${f(s.formCB)}${m.formBar ? `＋護欄 ${f(m.formBar)}` : ''}`);
      R(`竹節鋼筋 SD280W（含 ${P.loss}% 損耗）`, 'kg', m.Wr, `(溝身 D16 ${m.nMain}×${f(m.lenMain)}×${P.w16}＋D13 ${m.nDist}×${f((s.L_culv - P.c_w) / 100)}×${P.w13}＋集水井 ${f(m.wcb, 1)})×${f(1 + P.loss / 100, 2)}`, '依原圖配筋');
      R(`${s.spec.code} 熱浸鍍鋅格柵板（市售）`, '片', P.N_grate, `${P.N_grate} 片 × ${f(s.spec.wt_tot, 1)} kg（蓋 ${s.spec.wt_cover}＋框 ${s.spec.wt_frame}）`, `共 ${f(P.N_grate * s.spec.wt_tot, 1)} kg`);
      if (+P.N_barrier) R(`附屬塊狀護欄（${P.barL}×${P.barH}×${P.barW} cm）`, '座', 2, '集水井出口兩側各 1 座', '混凝土、模板已併入第 1、2 項');
      R('前後銜接 210 kgf/cm² 混凝土路面', 'm³', m.Vap, `2 側×${f(s.L_culv_x / 100)}×${f(P.L_apron / 100)}×${f(P.t_apron / 100)}`); R('10×10 cm 銲接鋼線網（ø6 mm）', 'm²', m.Aap, `2 側×${f(s.L_culv_x / 100)}×${f(P.L_apron / 100)}`);
      return { rows, m, checks: [{ ok: s.H_in_dn >= s.H_in_up, text: `溝深 ${s.H_in_up}→${s.H_in_dn} cm（往集水井加深，坡 ${f(s.slope_pct, 1)}%）` }, { ok: s.cb_D - s.t_bot > s.H_in_dn, text: `集水井底比溝底低 ${f(s.cb_D - s.t_bot - s.H_in_dn, 0)} cm（沉砂）` }, { ok: Math.abs(s.skew_deg) <= 30, text: `斜交角 ${s.skew_deg}°` }], set: { __m: m } }; },
    env(P) { const m = P.__m || M(P), s = m.s, Lx = s.L_culv / 100, Lc = s.cb_L_out / 100, sg = +P.cb_side === -1 ? -1 : 1; return { w: Lx + Lc, whL: sg > 0 ? Lx / 2 : Lx / 2 + Lc, whR: sg > 0 ? Lx / 2 + Lc : Lx / 2, h2: 0, h3: s.cb_D / 100, d1: (s.W_out + 2 * P.L_apron) / 100, s2: 0 }; },
    solids(P, r) { const s = r.m.s, sg = +P.cb_side === -1 ? -1 : 1, Lh = s.L_culv / 200, wo = s.W_out / 200, wi = s.W_in / 200, H = s.H_in_avg / 100, tb = s.t_bot / 100, o = [];
      o.push({ t: 'sx', g: 'tr', c: V98.col.conc, x0: -Lh, x1: Lh, P: [[-wo, 0], [-wo, -H - tb], [wo, -H - tb], [wo, 0], [wi, 0], [wi, -H], [-wi, -H], [-wi, 0]] });
      const xa = sg * Lh, xb = sg * (Lh + s.cb_L_out / 100), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), uw = s.cb_W_out / 200, ct = s.cb_t / 100, D = s.cb_D / 100;
      o.push({ t: 'pz', c: V98.col.conc, P: v104Rect(-uw, uw, x0, x1), z0: -D, z1: -D + tb });
      [[-uw, -uw + ct, x0, x1], [uw - ct, uw, x0, x1], [-uw, uw, x0, x0 + ct], [-uw, uw, x1 - ct, x1]].forEach(([a, b, c, d]) => o.push({ t: 'pz', c: V98.col.conc, P: v104Rect(a, b, c, d), z0: -D + tb, z1: 0 }));
      if (+P.N_barrier) [-1, 1].forEach(k => { const u0 = k < 0 ? -uw : uw - P.barW / 100; o.push({ t: 'pz', c: V98.col.conc, P: v104Rect(u0, u0 + P.barW / 100, x1 - P.barL / 100 * (sg > 0 ? 1 : 0) - (sg < 0 ? 0 : 0), x1 + (sg < 0 ? P.barL / 100 : 0)), z0: 0, z1: P.barH / 100 }); });
      [[-wo - P.L_apron / 100, -wo], [wo, wo + P.L_apron / 100]].forEach(([a, b]) => o.push({ t: 'pz', c: V98.col.pc, P: v104Rect(a, b, -Lh, Lh), z0: -P.t_apron / 100, z1: 0 }));
      return o; },
    draw: (P, r) => v104Draw('tdr', Object.assign({}, V104O.tdr.P0, P, { tgb_type: TG[+P.tgb] || 'TGB-60', N_barrier: +P.N_barrier }), r.rows) });
})();

/* ============================ 6. 砌石階梯（半圓弧扇形，P.28） ============================ */
(function () {
  const S = v104S(['放置（本系統）', '扇形階梯', '中央斜坡段與坡趾', '材料'], [
    ['side', '設於', 1, 1, 0, V104_SIDE], ['xb', '扇形圓心（岸邊）距中心線 (m)', 6, 0.1, 0],
    ['N_step', '階數', 7, 1, 1], ['fan_deg', '扇形圓心角 (°)', 180, 10, 1], ['R_top', '頂部平台半徑 (cm)', 87, 1, 1], ['tread', '單階踏寬 (cm)', 60, 5, 1], ['riser', '單階踏高 (cm)', 30, 1, 1],
    ['W_ramp', '中央斜坡段寬 (cm)', 85, 5, 2], ['H_ramp', '斜坡段起點頂高 (cm)', 200, 5, 2], ['H_embed', '坡趾嵌入溪床深 (cm)', 50, 5, 2], ['b_toe', '坡趾基礎寬 (cm)', 33.3, 0.1, 2], ['H_weir', '下方固床工主體高（圖示）(cm)', 250, 10, 2], ['H_weir_base', '固床工基礎深（圖示）(cm)', 150, 10, 2],
    ['D_stone', '砌塊石粒徑 (cm)', 30, 1, 3], ['t_conc', '底層 210 混凝土厚（不組模）(cm)', 20, 1, 3]]);
  function M(P) {
    const N = Math.max(1, Math.round(P.N_step)), ph = P.fan_deg * Math.PI / 180, Rt = P.R_top, tr = P.tread, Lr = N * tr, R = Rt + Lr, W = P.W_ramp, Hs = N * P.riser, f = v104f;
    const steps = []; for (let k = 1; k <= N; k++) { const a = Rt + (k - 1) * tr, b = a + tr; steps.push({ k, a, b, len: Math.max(0, ph * (a + b) / 2 - W) / 100, A: Math.max(0, ph / 2 * (b * b - a * a) - W * tr) / 1e4, riserL: Math.max(0, ph * a - W) / 100 }); }
    const Atop = Math.max(0, ph / 2 * Rt * Rt - W * Rt) / 1e4, Atr = steps.reduce((s, x) => s + x.A, 0), Ari = steps.reduce((s, x) => s + x.riserL, 0) * P.riser / 100, Lt = Math.max(0, ph * R - W) / 100, Atoe = Lt * P.H_embed / 100;
    const Am = Atop + Atr + Ari + Atoe, Ltot = steps.reduce((s, x) => s + x.len, 0), sec = Math.hypot(Lr, Hs) / Lr, Vl = (Atop + Atr) * P.t_conc / 100 * sec;
    const Aside = (Rt * P.H_ramp + 0.5 * Lr * P.H_ramp) / 1e4, Vr = W / 100 * Aside, Fr = 2 * Aside, Vt = Lt * P.H_embed / 100 * P.b_toe / 100;
    return { N, ph, Rt, tr, Lr, R, W, Hs, steps, Atop, Atr, Ari, Lt, Atoe, Am, Ltot, sec, Vl, Aside, Vr, Fr, Vt, f };
  }
  function arc(cx, sg, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o.push([r * Math.sin(t), sg * (cx - r * Math.cos(t))]); } return o; }
  v98Slt('sst', { S, label: '砌石階梯（半圓弧扇形＋中央斜坡段，P.28）', code: '砌石階梯',
    fit: (sp, W) => ({ p_xb: Math.round(W * 50) / 100 }), fitTxt: '依此樁號溪床寬設定扇形圓心距中心線＝溪床寬／2（貼岸）',
    note: '扇形圓心（岸邊頂部平台中心）置於此樁號、靠所選岸側，階梯向河心展開；上游設計高＝溪床（坡趾頂）；出露高＝階數×踏高；基礎深＝坡趾嵌入深。數量依圖面幾何（扇環面積、各階弧長扣斜坡段寬）',
    calc(P) { const m = M(P), f = m.f, rows = []; let no = 0; const R = (nm, u, q, fx, nt) => rows.push(v104R(++no, nm, u, q, fx, nt));
      R('210 kgf/cm² 混凝土（中央斜坡段）', 'm³', m.Vr, `寬 ${f(m.W / 100)}×側面 ${f(m.Aside, 3)}（平台 ${f(m.Rt / 100)}×${f(P.H_ramp / 100)}＋三角 ½×${f(m.Lr / 100)}×${f(P.H_ramp / 100)}）`);
      R('210 kgf/cm² 混凝土（坡趾基礎）', 'm³', m.Vt, `外緣弧長 ${f(m.Lt)}×嵌入 ${f(P.H_embed / 100)}×寬 ${f(P.b_toe / 100)}`);
      R(`210 kgf/cm² 混凝土（階梯底層 t=${P.t_conc} cm，不組模）`, 'm³', m.Vl, `(平台 ${f(m.Atop)}＋踏面 ${f(m.Atr)}) m²×${f(P.t_conc / 100)}×斜長係數 ${f(m.sec, 3)}`, '原工具未列');
      R('基礎模板（中央斜坡段兩側面）', 'm²', m.Fr, `2×${f(m.Aside, 3)}`);
      R(`砌塊石（長徑 20～40 cm 佔 70% 以上，ø${P.D_stone}）`, 'm²', m.Am, `平台 ${f(m.Atop)}＋踏面 ${f(m.Atr)}＋踢面 ${f(m.Ari)}＋坡趾面 ${f(m.Atoe)}（扇角 ${P.fan_deg}°，扣斜坡段寬）`);
      R(`各階砌石階梯長度合計（${m.N} 階）`, 'm', m.Ltot, m.steps.map(s => f(s.len, 1)).join('＋'), '各階中線弧長扣斜坡段寬');
      return { rows, m, checks: [{ ok: P.tread / P.riser >= 1.5, text: `踏寬／踏高 ${f(P.tread / P.riser)}（≧ 1.5 利於親水通行）` }, { ok: P.D_stone >= 20 && P.D_stone <= 40, text: `砌塊石 ${P.D_stone} cm（原圖 20～40）` }, { ok: P.H_ramp >= m.Hs, text: `斜坡段頂高 ${P.H_ramp} cm、階梯總落差 ${m.Hs} cm` }], set: { __m: m } }; },
    env(P) { const m = P.__m || M(P), sg = +P.side === -1 ? -1 : 1, xa = sg * P.xb, xc = sg * (P.xb - m.R / 100), x0 = Math.min(xa, xc), x1 = Math.max(xa, xc); return { w: x1 - x0, whL: Math.max(0.05, -x0), whR: Math.max(0.05, x1), h2: Math.max(0.1, m.Hs / 100), h3: P.H_embed / 100, d1: 2 * m.R / 100 * Math.min(1, Math.sin(Math.min(Math.PI / 2, m.ph / 2))), s2: 0 }; },
    solids(P, r) { const m = r.m, sg = +P.side === -1 ? -1 : 1, xb = P.xb, h = m.ph / 2, rw = m.W / 200, o = [], Hs = m.Hs / 100, ri = P.riser / 100, nA = Math.max(6, Math.round(m.ph * 8));
      const ring = (a, b, s0, s1) => { const A = arc(xb, sg, a / 100, s0, s1, nA), B = arc(xb, sg, b / 100, s0, s1, nA); return A.concat(B.reverse()); };
      const gap = r0 => Math.min(h, Math.asin(Math.min(1, rw / Math.max(rw, r0 / 100))));
      o.push({ t: 'pz', c: V98.col.rock, P: ring(1, m.Rt, -h, -gap(m.Rt)), z0: Hs - ri, z1: Hs }, { t: 'pz', c: V98.col.rock, P: ring(1, m.Rt, gap(m.Rt), h), z0: Hs - ri, z1: Hs });
      m.steps.forEach(s => { const z1 = Hs - s.k * ri, g = gap(s.a); o.push({ t: 'pz', c: V98.col.rock, P: ring(s.a, s.b, -h, -g), z0: Math.max(-P.H_embed / 100, z1 - ri), z1 }, { t: 'pz', c: V98.col.rock, P: ring(s.a, s.b, g, h), z0: Math.max(-P.H_embed / 100, z1 - ri), z1 }); });
      const X = rr => sg * (xb - rr / 100), Pe = [[X(0), Hs], [X(m.Rt), Hs], [X(m.R), Math.max(0, Hs - P.H_ramp / 100)], [X(m.R), -P.H_embed / 100], [X(0), -P.H_embed / 100]];
      o.push({ t: 'su', c: V98.col.conc, P: sg > 0 ? Pe.slice().reverse() : Pe, u0: -rw, u1: rw });
      return o; },
    draw: (P, r) => v104Draw('sst', Object.assign({}, V104O.sst.P0, P), r.rows) });
})();

/* ============================ 7. 防汛階梯與護坡橫樑（P.38） ============================ */
(function () {
  const S = v104S(['放置（本系統）', '階梯', '鋪石與襯砌', '護坡橫樑', '基礎', '鋼筋與附屬（依原圖配筋）'], [
    ['side', '設於', 1, 1, 0, V104_SIDE], ['xb', '基礎前緣（臨水）距中心線 (m)', 6, 0.1, 0],
    ['m_slope', '階梯／護坡斜率（水平:1）', 2, 0.1, 1], ['N_tier', '分段數', 2, 1, 1], ['riser', '單階踏步高 (cm)', 20, 1, 1], ['W_stair', '防汛階梯淨寬 (cm)', 500, 10, 1], ['N_step1', '第 1 段階數', 5, 1, 1], ['N_step2', '第 2 段階數', 10, 1, 1], ['N_step3', '第 3 段階數', 5, 1, 1], ['N_step4', '第 4 段階數', 5, 1, 1], ['N_step5', '第 5 段階數', 5, 1, 1],
    ['L_top', '頂部平台寬 (cm)', 100, 10, 1], ['L_mid', '中段平台寬 (cm)', 100, 10, 1],
    ['t_stone', '卵塊石鋪面法向厚 (cm)', 40, 5, 2], ['t_conc', '階梯襯砌混凝土法向厚 (cm)', 40, 5, 2], ['D_stone', '卵塊石平均粒徑 (cm)', 21, 1, 2], ['H_key_top', '頂部背側齒牆深 (cm)', 80, 5, 2],
    ['N_beam', '護坡橫樑道數', 2, 1, 3, [[0, '不設'], [1, '1 道'], [2, '2 道（兩側）']]], ['T_beam', '護坡橫樑厚 (cm)', 30, 5, 3],
    ['H_base', '基礎總高 (cm)', 200, 10, 4], ['W_toe', '坡趾平台頂寬 (cm)', 50, 5, 4], ['B_base', '基礎底寬 (cm)', 130, 5, 4], ['m_front', '迎水面斜率', 0.3, 0.05, 4], ['t_pc', '基礎底部墊層厚 (cm)', 10, 5, 4], ['W_exc', '開挖底寬退縮（圖示）(cm)', 50, 5, 4],
    ['S_rebar', '鋼筋間距 (cm)', 30, 5, 5], ['cov', '保護層扣減 (cm)', 15, 1, 5], ['e_A', 'A 筋（基礎 L 型）加長 (cm)', 50, 1, 5], ['e_Ab', 'A 筋（橫樑）加長 (cm)', 60, 1, 5], ['w16', 'D16 單位重', 1.56, 0.01, 5], ['w13', 'D13 單位重', 0.994, 0.001, 5],
    ['L_bag', 'PE 土袋包單包長 (cm)', 60, 5, 5], ['n_bagS', '階梯頂部土袋排數', 2, 1, 5], ['n_bagB', '橫樑頂部土袋排數', 3, 1, 5]]);
  function M(P) {
    const S0 = V104O.fst.solveCore(Object.assign({}, V104O.fst.P0, P, { N_beam: +P.N_beam })), f = v104f, W = S0.W_stair / 100, Tb = S0.T_beam / 100, nb = S0.N_beam, Wt = (S0.W_stair + nb * S0.T_beam) / 100;
    const Ac = S0.areaConcCm2 / 1e4, Afu = S0.areaFullCm2 / 1e4, Vc = Ac * W, Lp = (S0.L_top + S0.S_stairs + S0.L_mid_tot) / 100, As = Lp * W, Vs = As * S0.t_stone / 100, Vb = Afu * Tb * nb;
    const Lf = Math.hypot(S0.H_base, S0.X_front) / 100, Ao = (S0.H_key_top / 100 + Lf) * Wt, Lbe = (S0.L_top + S0.S_stairs + S0.L_mid_tot + S0.W_toe) / 100, Afr = Lbe * Tb * nb;
    const nA = Math.floor(S0.W_stair / P.S_rebar) + 1, LA = ((S0.H_base - P.cov) + (S0.B_base - P.cov) + P.e_A) / 100, nAb = nb > 0 ? Math.max(2, Math.floor(S0.T_beam / P.S_rebar) + 1) : 0, LAb = (S0.L_top + S0.S_stairs + S0.L_mid_tot + (S0.H_base - P.cov) + (S0.B_base - P.cov) + P.e_Ab) / 100;
    const W16 = (nA * LA + nb * nAb * LAb) * P.w16, nB = Math.floor((S0.H_base + S0.B_base - 2 * P.cov) / P.S_rebar) + 1, LB = Math.max(0.5, (S0.W_stair - P.cov) / 100), nBb = nb > 0 ? Math.floor((S0.L_top + S0.S_stairs + S0.L_mid_tot + S0.H_base + S0.B_base) / P.S_rebar) + 1 : 0, LBb = Math.max(0.2, (S0.T_beam - 10) / 100);
    const W13 = (nB * LB + nb * nBb * LBb) * P.w13, Vpc = S0.B_base / 100 * Wt * S0.t_pc / 100, bag = P.n_bagS * Math.ceil(S0.W_stair / P.L_bag) + (nb > 0 ? P.n_bagB * nb * Math.ceil(S0.T_beam / P.L_bag) : 0);
    return { S0, f, W, Tb, nb, Wt, Ac, Afu, Vc, Lp, As, Vs, Vb, Lf, Ao, Lbe, Afr, nA, LA, nAb, LAb, W16, nB, LB, nBb, LBb, W13, Vpc, bag };
  }
  v98Slt('fst', { S, label: '防汛階梯與護坡橫樑（P.38）', code: '防汛階梯',
    fit: (sp, W) => ({ p_xb: Math.round(W * 50) / 100 }), fitTxt: '依此樁號溪床寬設定基礎前緣距中心線＝溪床寬／2（貼岸）',
    note: '階梯沿岸坡由岸頂往河心下降，寬度方向順水流（階梯中線置於此樁號）；基礎前緣（臨水）距中心線 xb；上游設計高＝坡趾平台頂（溪床）；出露高＝階梯總高；基礎深＝基礎總高。護坡橫樑設於階梯兩側（0～2 道）',
    calc(P) { const m = M(P), S0 = m.S0, f = m.f, rows = []; let no = 0; const R = (nm, u, q, fx, nt) => rows.push(v104R(++no, nm, u, q, fx, nt));
      R('防汛階梯 210 kgf/cm² 混凝土', 'm³', m.Vc, `斷面淨面積 ${f(m.Ac, 3)} m²（多邊形量測，扣鋪石）× 寬 ${f(m.W)}`);
      R('砌排石工，鋪石，卵塊石（面積）', 'm²', m.As, `(${f(S0.L_top / 100)}＋斜長 ${f(S0.S_stairs / 100)}${S0.L_mid_tot > 0 ? `＋中平台 ${f(S0.L_mid_tot / 100)}` : ''}) × ${f(m.W)}`, `長徑 15～40 cm 佔 80% 以上（ø${S0.D_stone}）`);
      R('砌排石工，鋪石，卵塊石（體積）', 'm³', m.Vs, `${f(m.As)} × 鋪石厚 ${f(S0.t_stone / 100)}`);
      if (m.nb) R('護坡橫樑 210 kgf/cm² 混凝土', 'm³', m.Vb, `全斷面 ${f(m.Afu, 3)} m² × ${f(m.Tb)} × ${m.nb} 道`);
      R('普通模板（齒牆背側＋基礎迎水面）', 'm²', m.Ao, `(${f(S0.H_key_top / 100)}＋${f(m.Lf)}) × 總寬 ${f(m.Wt)}`);
      if (m.nb) R('清水模板（護坡橫樑外露面）', 'm²', m.Afr, `展開長 ${f(m.Lbe)} × ${f(m.Tb)} × ${m.nb} 道`);
      R(`竹節鋼筋 SD280W（A 筋 D16@${P.S_rebar}）`, 'kg', m.W16, `(${m.nA}×${f(m.LA)}＋${m.nb * m.nAb}×${f(m.LAb)}) × ${P.w16}`, '依原圖配筋');
      R(`竹節鋼筋 SD280W（B 筋 D13@${P.S_rebar}）`, 'kg', m.W13, `(${m.nB}×${f(m.LB)}＋${m.nb * m.nBb}×${f(m.LBb)}) × ${P.w13}`, '依原圖配筋');
      if (S0.t_pc > 0) R(`基礎底部墊層（t=${S0.t_pc} cm）`, 'm³', m.Vpc, `${f(S0.B_base / 100)}×${f(m.Wt)}×${f(S0.t_pc / 100)}`);
      R('基礎開挖支撐鋼板（澆置後抽離）', 'm²', S0.H_base / 100 * m.Wt, `基礎背壁高 ${f(S0.H_base / 100)} × 總寬 ${f(m.Wt)}`, '臨時支撐');
      R('PE 土袋包（頂部平鋪）', '個', m.bag, `階梯 ${P.n_bagS}×⌈${S0.W_stair}/${P.L_bag}⌉${m.nb ? `＋橫樑 ${P.n_bagB}×${m.nb}×⌈${S0.T_beam}/${P.L_bag}⌉` : ''}`);
      return { rows, m, checks: [{ ok: S0.riser <= 20, text: `踏步高 ${S0.riser} cm、踏寬 ${f(S0.tread, 1)} cm（1:${S0.m_slope}）` }, { ok: S0.N_step_tot >= 1, text: `共 ${S0.N_tier} 段 ${S0.N_step_tot} 階、總高 ${f(S0.H_stairs / 100)} m` }, { ok: S0.B_base >= 100, text: `基礎 ${S0.H_base}×${S0.B_base} cm` }], set: { __m: m } }; },
    env(P) { const m = P.__m || M(P), S0 = m.S0, sg = +P.side === -1 ? -1 : 1, xa = sg * P.xb, xc = sg * (P.xb + S0.L_tot / 100), x0 = Math.min(xa, xc), x1 = Math.max(xa, xc); return { w: x1 - x0, whL: Math.max(0.05, -x0), whR: Math.max(0.05, x1), h2: Math.max(0.1, S0.H_stairs / 100), h3: S0.H_base / 100, d1: m.Wt, s2: 0 }; },
    solids(P, r) { const m = r.m, S0 = m.S0, sg = +P.side === -1 ? -1 : 1, X = xs => sg * (P.xb + (S0.L_tot - xs) / 100), Z = y => (y - S0.H_base) / 100, MP = Q => { const o = Q.map(([x, y]) => [X(x), Z(y)]); return v104A(o) < 0 ? o.reverse() : o; }, o = [];
      const hw = m.W / 2; o.push({ t: 'su', c: V98.col.conc, P: MP(S0.polyConc), u0: -hw, u1: hw });
      const top = S0.polyFull.slice(0, S0.polyFull.findIndex(q => q[0] === S0.x_toe_R && q[1] === S0.H_base) + 1), ct = S0.polyConc.slice(0, S0.polyConc.findIndex(q => q[0] === S0.x_toe_L && q[1] === S0.H_base) + 1);
      if (top.length > 2 && ct.length > 2) { const st = top.filter(q => q[0] <= S0.x_toe_L + 1e-6).concat(ct.slice().reverse()); o.push({ t: 'su', c: V98.col.rock, P: MP(st), u0: -hw, u1: hw }); }
      for (let i = 0; i < m.nb; i++) { const k = i ? 1 : -1; o.push({ t: 'su', c: V98.col.conc, P: MP(S0.polyFull), u0: k < 0 ? -hw - m.Tb : hw, u1: k < 0 ? -hw : hw + m.Tb }); }
      return o; },
    draw: (P, r) => v104Draw('fst', Object.assign({}, V104O.fst.P0, P, { N_beam: +P.N_beam }), r.rows) });
})();

/* ============================ 8. 複式階梯式固床工（#2 新版：加深增階／加寬多分格／入水側與 S 型折返） ============================ */
Object.assign(SLT, {
  sgs2: { label: '複式階梯式固床工（加深增階／加寬多分格）', code: '複式階梯式固床工', noAutoFit: true,
    env: P => ({ w: P.W_total_cm / 100, whL: P.W_total_cm / 200, whR: P.W_total_cm / 200, h2: (P.yTop - P.H_s1) / 100, h3: P.H_s1 / 100, d1: P.D_total / 100, s2: 0 }),
    note: '左右對稱（全寬＝淨寬＋2×側牆）；左右端分格寬可分別設定；入水口可選左／右側、流向自動交替（S 型折返）；上游設計高＝頂部胸牆頂；出露高＝胸牆頂至第 1 階頂；基礎深＝第 1 階高；漿排塊石護坦左右分開',
    fitTxt: '依此樁號溪床寬設定本體淨寬＝溪床寬−2×側牆厚',
    fit(sp, W) { const P = TCO_S.sgs2.getParams(sp); return { p_L_net: Math.max(300, Math.round(W * 100 - 2 * P.t_wall)) }; } }
});
{ const i = SLT_ORDER.indexOf('stepgs'); SLT_ORDER.splice(i < 0 ? SLT_ORDER.length : i + 1, 0, 'sgs2'); SLT_VIEW.sgs2 = (P, L) => ({ plan: L.V.plan, sect: L.V.sect, elev: L.V.elev }); }
V98.slt.push(...V104.slt);
if (typeof V102PRE !== 'undefined') Object.assign(V102PRE, {
  sgs2: { STD: ['標準（原圖，3 階 4 格）', {}], TIERS_4: ['加深增階（4 階）', { p_N_tiers: 4 }], BAYS_6: ['加寬多分格（6 格）', { p_L_net: 1600, p_N_bay: 6, p_W_inlet: 700, p_X_inlet: 900 }], LEFT_IN: ['左側入水', { p_inlet_side: 'LEFT', p_X_inlet: 0, p_W_inlet: 500, p_N_outlet_bays: 2 }] },
  sst: { STD: ['原圖標準（7 階 180°）', {}], SMALL: ['小型親水（5 階 180°）', { p_N_step: 5, p_H_ramp: 150, p_H_drop: 180 }], HIGH: ['高岸大型（9 階 180°）', { p_N_step: 9, p_H_ramp: 280, p_H_weir: 330 }], NARROW: ['收斂扇形（7 階 120°）', { p_fan_deg: 120 }] }
});

/* ============================ 9. 塊狀護欄（P.45，沿線；含轉彎段） ============================ */
(function () {
  const f = dn2f, FLIP = ['flip', '方向（正面）', '', 1, 1, 'sel', [[1, '正面朝中心線（基線左側）'], [-1, '正面朝外（基線右側）']]];
  dn2Reg('blk', { n: 0.015, sub: true, exQ: true, fac: true, alias: '塊狀護欄 護欄 路邊護欄 混凝土塊 轉彎 反光導標 P.45', label: '塊狀護欄（P.45，含轉彎段配置）', mat: ['混凝土', '鋼筋', '油漆'],
    PR: [['L_blk', '單座底長', 'cm', 5, 100], ['W_blk', '單座底厚', 'cm', 1, 25], ['H_blk', '單座總高', 'cm', 5, 50], ['c_cham', '頂緣倒角', 'cm', 1, 3], ['G_gap', '中心線淨距（座間）', 'cm', 5, 50],
      ['delin', '反光導標', '', 1, 1, 'sel', [[1, '每座 1 只'], [2, '依間距'], [0, '不設']]], ['S_delin', '反光導標間距', 'cm', 50, 200], ['H_embed', '主筋伸入構造物深', 'cm', 5, 45], ['S_rebar', '鋼筋間距', 'cm', 5, 25], ['cov', '保護層', 'cm', 0.5, 5], ['L_hook', '垂直筋彎鉤餘量', 'cm', 2, 38],
      ['w16', 'D16 單位重', 'kg/m', 0.01, 1.56], ['w13', 'D13 單位重', 'kg/m', 0.001, 0.994], FLIP],
    geo(p) {
      const L = p.L_blk, W = p.W_blk, H = p.H_blk, c = Math.max(0, Math.min(p.c_cham, Math.min(L, W, H) * 0.3)), pitch = L + p.G_gap, N = Lm => Math.max(Lm > 0 ? 1 : 0, Math.floor((Lm * 100 + p.G_gap) / pitch + 1e-9));
      const Vn = (L * W * H - (c > 0 ? c * c / 2 * (2 * L + 2 * W - 4 * c) : 0)) / 1e6, Af = 2 * (L + W) * H / 1e4, Apt = Af + L * W / 1e4;
      const nv = Math.max(2, Math.floor((L - 2 * p.cov) / p.S_rebar) + 1), Lv = (H - p.cov + p.H_embed + p.L_hook) / 100, nh = Math.max(2, Math.floor((H - 2 * p.cov) / p.S_rebar) + 1), Lh = (L - 2 * p.cov) / 100, wk = nv * Lv * p.w16 + nh * Lh * p.w13;
      const nD = Lm => +p.delin === 1 ? N(Lm) : (+p.delin === 2 ? (() => { const k = Math.max(1, Math.round(p.S_delin / pitch)); return Math.ceil(N(Lm) / k); })() : 0);
      const k = +p.flip === -1 ? -1 : 1, sec = [[-W / 2, 0], [W / 2, 0], [W / 2, H - c], [W / 2 - c, H], [-W / 2 + c, H], [-W / 2, H - c]].map(([x, z]) => [x * k, z]);
      const Q = [
        { it: '塊狀護欄', u: '座', fn: N, fx: Lm => `floor((${f(Lm)}＋${f(p.G_gap / 100)}) ÷ ${f(pitch / 100)})（每座 ${L} cm＋淨距 ${p.G_gap} cm）` },
        { it: '210 kgf/cm² 混凝土', u: 'm³', fn: Lm => N(Lm) * Vn, fx: Lm => `${N(Lm)} 座 × ${f(Vn, 4)}（${L}×${W}×${H} cm 扣倒角 ${c} cm）` },
        { it: '清水模板（鋼製模板）', u: 'm²', fn: Lm => N(Lm) * Af, fx: Lm => `${N(Lm)} × 2×(${f(L / 100)}＋${f(W / 100)})×${f(H / 100)}` },
        { it: '鋼筋 SD280（垂直 D16＋水平 D13）', u: 'kg', fn: Lm => N(Lm) * wk, fx: Lm => `${N(Lm)} × (${nv}×${f(Lv)}×${p.w16}＋${nh}×${f(Lh)}×${p.w13}) ＝ ${f(wk)} kg/座` },
        { it: '外觀一底二度白色油性油漆', u: 'm²', fn: Lm => N(Lm) * Apt, fx: Lm => `${N(Lm)} × (側面 ${f(Af)}＋頂面 ${f(L * W / 1e4)})` }];
      if (+p.delin) Q.push({ it: '反光導標', u: '只', fn: nD, fx: Lm => +p.delin === 1 ? `每座 1 只 × ${N(Lm)}` : `每 ${Math.max(1, Math.round(p.S_delin / pitch))} 座 1 只` });
      return { polys: [sec], inner: [], Q, W, H: 0, Wb: W, Wt: W, zb: 0, hyd: { B: 0, m: 0 }, exA: 0, ov: {}, d3: { sweep: [], k, dx: 0, blk: { L, W, H, pitch } } };
    } });
  if (!V97.fac.includes('blk')) V97.fac.push('blk');
  // 3D：逐座方塊（曲線段沿線轉向，座間內外側淨距隨半徑變化）
  const _vf = v97Fac; v97Fac = function (O, M, E, d) {
    const G = dn2Geo(d); if (!(G.d3 && G.d3.blk)) return _vf(O, M, E, d);
    const b = G.d3.blk, Lt = dnLen(d); if (!(Lt > 0.05)) return 0; const s0 = d.mode === 'A' ? Math.min(d.s0, d.s1) : 0, at = u => dnAt(d, s0 + Math.max(0, Math.min(Lt, u)));
    const n = Math.max(1, Math.floor((Lt * 100 + (b.pitch - b.L)) / b.pitch + 1e-9)), off = (Lt * 100 - (n * b.pitch - (b.pitch - b.L))) / 200;
    for (let i = 0; i < n; i++) { const u0 = off + i * b.pitch / 100, u1 = u0 + b.L / 100, Wf = (u, v, z) => { const q = at(u); return q && Number.isFinite(q.zi) ? [q.x + q.nx * v - O[0], q.y + q.ny * v - O[1], q.zi + z - O[2]] : null; };
      v95Box(M, E, Wf, u0, u1, -b.W / 200, b.W / 200, 0, b.H / 100, V3D_COL.nj, 0.5); }
    return 1;
  };
  const _ck = v97Checks; v97Checks = function (d) { const o = _ck(d); if (d.type !== 'blk') return o; const p = dn2P(d), Lm = dnLen(d), pitch = p.L_blk + p.G_gap;
    let Rm = Infinity; try { const st = (state.alignment && state.alignment.ipList) || []; st.forEach((ip, i) => { if (i > 0 && i < st.length - 1 && ip && +ip.r > 0) Rm = Math.min(Rm, +ip.r); }); } catch (e) { }
    const gi = Number.isFinite(Rm) ? p.G_gap - p.W_blk * p.L_blk / (Rm * 100) : p.G_gap;
    o.push({ ok: p.H_blk >= 50, t: `護欄高 ${p.H_blk} cm（原圖 50）` }, { ok: gi > 10, t: Number.isFinite(Rm) ? `轉彎段內側淨距約 ${f(gi, 1)} cm（最小半徑 ${f(Rm, 1)} m）` : `座間淨距 ${p.G_gap} cm（直線段）` }, { ok: Lm >= pitch / 100, t: `本段 ${f(Lm)} m 可排 ${Math.max(1, Math.floor((Lm * 100 + p.G_gap) / pitch))} 座` });
    return o; };
})();

/* ============================ 10. 土袋溝與 PE 土包袋（P.22） ============================ */
(function () {
  const f = dn2f, KD = { 1: [40, 50, 1.0, 20], 2: [30, 30, 0.5, 15], 3: [30, 30, 0.5, 15] };
  dn2Reg('peb', { n: 0.035, alias: '土袋溝 PE 土包袋 土包袋 太空包 輔助釘 P.22', label: '土袋溝與 PE 土包袋（P.22）', mat: ['PE 土包袋', '鋼筋（輔助釘）'],
    PR: [['kind', '型式', '', 1, 1, 'sel', [[1, '#1 土袋溝（設輔助釘）'], [2, '#2 土袋溝－平台段（免設釘）'], [3, '#2 土袋溝－斜坡段（設輔助釘）']]],
      ['B', '溝底內寬', 'cm', 5, 40], ['H', '溝內深', 'cm', 5, 50], ['m', '邊坡斜率 1:m', '', 0.1, 1.0], ['t_bag', '單袋壓實厚', 'cm', 1, 10], ['w_bag', '斷面土袋寬（壓實）', 'cm', 1, 26], ['bw', '溝底單袋寬', 'cm', 1, 25], ['e_bot', '溝底排外伸（合計）', 'cm', 1, 20], ['H_sh', '設路肩袋之溝深', 'cm', 5, 45],
      ['rows', '縱向每米排數', '排/m', 0.1, 3.0], ['pin_step', '輔助釘垂直間距', 'cm', 5, 20], ['pin_L', '輔助釘總長', 'cm', 5, 30], ['pin_W', '輔助釘彎頭寬', 'cm', 1, 5], ['pin_hk', '輔助釘彎鉤', 'cm', 1, 5], ['w13', 'φ13 單位重', 'kg/m', 0.001, 0.994]],
    geo(p) {
      const B = p.B, H = p.H, m = p.m, t = p.t_bag, w = p.w_bag, T = B + 2 * m * H, pin = +p.kind !== 2, nL = Math.max(1, Math.round(H / t)), nB = Math.max(2, Math.ceil((B + p.e_bot) / p.bw)), nS = H >= p.H_sh ? 1 : 0, nSec = nB + 2 * (nL + nS);
      const bpm = Math.round(nSec * p.rows), nPs = 2 * Math.ceil(H / p.pin_step) + 2, ppm = pin ? Math.round(nPs * p.rows) : 0, pe = (p.pin_L + p.pin_W + p.pin_hk) / 100, Ae = ((T + 2 * w) + (B + 2 * w)) / 2 * (H + t) / 1e4;
      const ring = [[-T / 2 - w, H], [-B / 2 - w, -t], [B / 2 + w, -t], [T / 2 + w, H], [T / 2, H], [B / 2, 0], [-B / 2, 0], [-T / 2, H]], ce = v => Math.ceil(v - 1e-9);
      const Q = [{ it: 'PE 土包袋（45×60 cm 綠色）', u: '個', fn: L => ce(bpm * L), fx: L => `${bpm} 個/m（每斷面 ${nSec} 袋：底 ${nB}＋兩側 2×(${nL} 層${nS ? '＋路肩 1' : ''})，×${p.rows} 排）× ${f(L)}` }];
      if (pin) Q.push({ it: 'φ13 輔助釘', u: '支', fn: L => ce(ppm * L), fx: L => `${ppm} 支/m（每斷面 2×⌈${H}/${p.pin_step}⌉＋2＝${nPs}，×${p.rows} 排）× ${f(L)}` },
        { it: 'φ13 輔助釘鋼筋重', u: 'kg', fn: L => ce(ppm * L) * pe * p.w13, fx: L => `${ce(ppm * L)} 支 × 展開長 ${f(pe)} m × ${p.w13}` });
      Q.push({ it: '開挖整地土方', u: 'm³', v: Ae, fx: `梯形外包斷面 ((${f((T + 2 * w) / 100)}＋${f((B + 2 * w) / 100)})/2×${f((H + t) / 100)}) ＝ ${f(Ae, 4)} m²/m` });
      return { polys: [ring], inner: [[-T / 2, H], [-B / 2, 0], [B / 2, 0], [T / 2, H]], Q, W: B, H, m, Wb: B + 2 * w, Wt: T + 2 * w, zb: -t, hyd: { B, m }, ov: { T_cm: T, nSec, bpm, ppm } };
    } });
  // 換型式時溝寬／深／坡帶入該型式原圖值（#1：40/50/1:1.0；#2：30/30/1:0.5）
  const _set = dnSet; dnSet = function (fk, v) {
    const d = state.dns && state.dns[state.dnSel]; const r = _set.apply(this, arguments);
    try { if (d && d.type === 'peb' && /kind/.test(String(fk))) { const k = KD[+v] || KD[1]; d.p.B = k[0]; d.p.H = k[1]; d.p.m = k[2]; d.p.e_bot = k[3]; d._g = null; if (typeof dnPanelUI === 'function') dnPanelUI(); if (typeof requestRedraw === 'function') requestRedraw(); } } catch (e) { }
    return r; };
})();

/* ============================ 掛上：類別、型錄、總表、命名 ============================ */
(function () {
  Object.assign(V101C.cls, { gro: 'groin', tro: 'sill', tzs: 'sill', sgs2: 'sill', scd: 'dam', tdr: 'cul', sst: 'stair', fst: 'stair' });
  Object.assign(V101C.nm, { gro: ['丁壩', '丁'], scd: ['鋼構壩', '鋼構'], tdr: ['橫向排水', '排'], sst: ['砌石階梯', '階'], fst: ['防汛階梯', '汛'] });
  Object.assign(V101C.cat, { groin: '丁壩', stair: '階梯（動物通道類）' });
  const CATG = { gro: '4', tro: '2', tzs: '2', sgs2: '2', scd: '1', tdr: '15', sst: '36', fst: '36' };
  const MAT = { gro: ['漿砌塊石'], tro: ['混凝土', '鋼筋', '混凝土砌塊石', '拋塊石'], tzs: ['混凝土砌塊石'], sgs2: ['混凝土', '鋼筋', '漿排塊石'], scd: ['混凝土', '鋼管', '鋼筋', '基樁'], tdr: ['混凝土', '鋼筋', 'TGB 格柵板'], sst: ['砌塊石', '混凝土'], fst: ['混凝土', '卵塊石', '鋼筋', '土袋'] };
  const ALIAS = { gro: '丁壩 挑流 導流 漿砌塊石 仙區 圖號29', tro: '槽式固床工 U型 砌石槽 延長底板 齒牆 拋石 十文溪 圖號17', tzs: '梯形 固床工 混凝土砌塊石 #5 圖號28', sgs2: '複式階梯式固床工 階梯 加深 增階 加寬 多分格 S型 折返 入水口 #2',
    scd: '鋼構壩 鋼管 透過性壩 B-14 B-16 B-21 B-22 防砂壩 基樁', tdr: '橫向排水 截水溝 集水井 TGB 格柵 路面排水 橫向集水', sst: '砌石階梯 扇形 半圓弧 親水 階梯 動物通道 P.28', fst: '防汛階梯 護坡橫樑 階梯 卵塊石 動物通道 P.38' };
  const _ci = catItems; catItems = function () { const A = _ci(); A.forEach(it => { const k = it.id.slice(3); if (it.id.startsWith('sl:') && CATG[k]) Object.assign(it, { g: CATG[k], mat: MAT[k], alias: ALIAS[k], sub: 'v10.4 新標準圖（數量依圖面幾何）' });
    if (it.id === 'dn:blk') Object.assign(it, { g: '29', sub: '路面（道路邊坡設施）' }); if (it.id === 'dn:peb') Object.assign(it, { sub: '排水溝（PE 土包袋）' }); }); return A; };
  Object.assign(CAT_VIEW, { gro: 'plan', sst: 'plan', fst: 'sect', tro: 'sect', tzs: 'sect', scd: 'elev', tdr: 'plan' });
  const _vc = v101Cat; v101Cat = function (s) { const TN = { gro: '丁壩', scd: '鋼構壩', tdr: '橫向排水', sst: '砌石階梯', fst: '防汛階梯', sgs2: '固床工', tro: '固床工', tzs: '固床工' }; if (s && s.type === 'sill' && TN[s.sty]) return TN[s.sty]; return _vc(s); };
  if (typeof ttWorks === 'function') { const _tw = ttWorks, CN = { gro: '丁壩', scd: '鋼構壩', tdr: '橫向排水', sst: '砌石階梯', fst: '防汛階梯' };
    ttWorks = function (curOnly) { const W = _tw(curOnly); try { W.forEach(w => { const k = Object.keys(CN).find(k => SLT[k] && SLT[k].label === w.sub); if (k) w.cat = CN[k]; }); } catch (e) { console.error(e); } return W; }; }
  const _add = dnAdd; dnAdd = function (mode, type) { const n0 = state.dns.length; _add(mode, type); const d = state.dns[state.dns.length - 1]; const NM = { blk: '塊狀護欄', peb: '土袋溝' };
    if (state.dns.length === n0 || !d || !NM[d.type]) return; let k = 1; while (state.dns.some(x => x !== d && x.name === NM[d.type] + k)) k++; d.name = NM[d.type] + k; d._k = null; dnPanelUI(); };
})();

/* 開挖：有本身「挖方」列者以其為開挖量；無者保留依地形之結構物開挖概估 */
{ const _sq4 = sltQty; sltQty = function (st, q) { const r = _sq4(st, q); if (!V104.all.includes(st.sty)) return r;
    const own = r.rows.filter(x => /^挖方/.test(x.it) && x.u === 'm³');
    if (own.length) r.ex = own.reduce((a, x) => a + x.v, 0);
    else if (['gro', 'sst', 'fst'].includes(st.sty)) r.ex = 0;   // 岸側構造（丁壩、階梯）：原圖無開挖項，依地形外包概估會失真，不計
    else { const exr = (q.rows || []).find(x => /^結構物開挖/.test(x.it)); if (exr && !r.rows.some(x => /^結構物開挖/.test(x.it))) { r.rows.push(Object.assign({}, exr, { it: '結構物開挖（依地形；外包斷面概估，平均斷面法，含邊坡）' })); r.ex = q.ex; } }
    return r; }; }

/* 岸側構造（丁壩、砌石階梯、防汛階梯）不在縱斷面產生落差：連動關閉、落差 0（使用者仍可在「獨立」模式自設） */
{ const _sd = stSyncDrops; stSyncDrops = function () { (state.structs || []).forEach(st => { if (st && st.type === 'sill' && ['gro', 'sst', 'fst'].includes(st.sty) && st.link) { st.link = false; st.dz = 0; if (st.zB === undefined) st.zB = null; } }); return _sd.apply(this, arguments); }; }

/* 排水／設施分頁「標準圖」與 DXF 標準圖：塊狀護欄、土袋溝用原圖＋本系統數量表 */
TCO_D['blk'] = { run(R, o) { let Rm = Infinity; try { const L = (state.alignment && state.alignment.ipList) || []; L.forEach((ip, i) => { if (i > 0 && i < L.length - 1 && +ip.r > 0) Rm = Math.min(Rm, +ip.r); }); } catch (e) { }
    const P = Object.assign({}, V104O.blk.P0, { L_blk: R.L_blk, W_blk: R.W_blk, H_blk: R.H_blk, c_cham: R.c_cham, G_gap: R.G_gap, S_delin: R.S_delin, H_embed: R.H_embed, S_rebar: R.S_rebar, cov: R.cov, L_hook_extra: R.L_hook,
      delin_mode: +R.delin === 0 ? 'none' : (+R.delin === 2 ? 'spacing' : 'each'), L_route: Math.round(Math.min(R.L_run || 15, 15) * 100), align_mode: Number.isFinite(Rm) ? 'curve' : 'straight', R_curve: Number.isFinite(Rm) ? Math.round(Rm * 100) : 2000 });
    return v104Draw('blk', P, o.rows, o.title); } };
TCO_D['peb'] = { run(R, o) { const L0 = +R.L_run || +R.L_tot_m || 10, k = +R.kind || 1, Lc = Math.round(L0 * 10) / 10;
    if (!o || !o.rows) { const G = DN2.peb.geo(R); o = { rows: G.Q.map(q => { const v = q.fn ? q.fn(L0) : q.v * L0, fx = typeof q.fx === 'function' ? q.fx(L0) : q.fx; return { name: q.it, unit: q.u, qty: v, formula: fx }; }), title: `本段數量表（L＝${dn2f(L0)} m，依圖面幾何×長度）` }; }
    const P = Object.assign({}, V104O.pebag.P0, { t_bag: R.t_bag, rows_per_m: R.rows, pin_step_h: R.pin_step, pin_L: R.pin_L });
    if (k === 1) Object.assign(P, { B1: R.B, H1: R.H, m1: R.m, L1: Lc }); else Object.assign(P, { B2: R.B, H2: R.H, m2: R.m }, k === 2 ? { L2_flat: Lc } : { L2_slope: Lc });
    return v104Draw('pebag', P, o.rows, o.title); } };
