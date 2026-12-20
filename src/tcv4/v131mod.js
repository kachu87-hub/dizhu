/* ============================================================================
   v13.1 148 號第二版：壩與固床工 B／C 項的平面、縱斷、橫斷改畫原工具標準圖本身的視圖
   - 只改「畫面／DXF／出圖包」用的顯示圖元（V.dplan／V.dsect／V.delev）；
     數量、開挖、護岸截斷、3D 仍用原本的 V.plan／V.sect／V.elev（數量不變）。
   - 取視圖：依原圖的圖名文字（平面圖、正視圖、剖面圖…）找它正上方那一群結構線
     （排除尺寸、文字、引線、表格、填充紋），所以參數改了視圖跟著變。
   - 定位：以原本顯示的視圖外框為準（橫向置中、上下以頂對齊、順水流方向置中），
     比例 1 cm＝0.01 m。
   - localStorage dizhu.v131v='0' 關閉（回到 v13.0 顯示）。
   ============================================================================ */
const V131 = {
  ANN: /^(DIM|標註|文字|字|!字|TABLE|TABLE_TEXT|QTY_TABLE|輔助線|REF_DXF|REF|中心線|HONEY|NOTE|TEXT|TITLE|LEADER|EXCAV|EXIST|FLOW|HATCH)$/i,
  DIMC: /^(#22d3ee|#38bdf8|#ffeb3b|#7dd3fc|#64748b)$/i,
  VC: new Map(),
  on() { try { return localStorage.getItem('dizhu.v131v') !== '0'; } catch (e) { return true; } },
  /* 各型式：視圖 = { t: 圖名正則, i: 第幾個符合（預設 0）, m: 軸向, al: 對齊 }
     m（輸出兩軸由原圖 x、y 而來）：plan 輸出 (u, x)；sect 輸出 (u, z)；elev 輸出 (x, z)
     'x' '-x' 'y' '-y'；al：'c' 置中、'n' 最小對齊、'x' 最大對齊（對原本顯示的外框） */
  S: {}
};
V131.S = {
  steel: { plan: { t: /^平面圖$/, m: ['-y', 'x'] }, elev: { t: /^正視圖$/, m: ['x', 'y'] }, sect: { t: /^斷面圖$/, m: ['-x', 'y'] }, noG: 1 },
  tgb: { plan: { t: /平面圖/, m: ['-y', 'x'] }, sect: { t: /剖面圖/, m: ['x', 'y'] } },
  still: { plan: { big: 0, m: ['-y', 'x'] }, elev: { t: /^A.A斷面/, m: ['x', 'y'] }, sect: null },
  fw: { plan: { t: /俯視圖/, m: ['x', 'y'] }, sect: { t: /正視圖/, m: ['x', 'y'] }, elev: { t: /^C-C' 剖面圖/, m: ['x', 'y'] } },
  stepgs: { plan: { t: /俯視圖/, m: ['-y', 'x'] }, sect: { t: /^A-A剖面圖/, m: ['-x', 'y'] }, elev: { t: /^C-C剖面圖/, m: ['x', 'y'] } },
  sgs2: { plan: { t: /俯視圖/, m: ['-y', 'x'] }, sect: { t: /^A-A剖面圖/, m: ['-x', 'y'] }, elev: { t: /^C-C剖面圖/, m: ['x', 'y'] } },
  stf: { plan: { t: /^階梯式固床工平面圖/, m: ['-y', 'x'] }, elev: { t: /^階梯式固床工正視圖/, m: ['x', 'y'] }, sect: { t: /^B－B剖面圖/, m: ['-x', 'y'], al: ['n', 'x'], ab: 'cl' } },
  dsr: { plan: { t: /^溢洪口平面圖/, m: ['-y', 'x'] }, elev: { t: /^既有損壞防砂壩修復正視圖/, m: ['x', 'y'] }, sect: { t: /^A－A剖面圖/, m: ['-x', 'y'] } },
  gro: { plan: { t: /平面圖/, m: ['-y', 'x'], al: ['n', 'x'], all: 1 }, sect: { t: /^A-A剖面圖/, m: ['x', 'y'], al: ['x', 'x'], all: 1 }, elev: { t: /^B-B剖面圖/, m: ['x', 'y'], all: 1 }, xly: /^STRUC_THIN$/ },
  tro: { plan: { t: /平面圖/, m: ['-y', 'x'] }, sect: { t: /^AA斷面圖/, m: ['x', 'y'] }, elev: { t: /立面圖/, m: ['x', 'y'] } },
  tzs: { plan: { t: /平面圖/, m: ['-y', 'x'] }, sect: { t: /縱斷面圖/, m: ['x', 'y'] }, elev: { t: /立面圖/, m: ['x', 'y'] } },
  sst: { plan: { t: /平面圖/, m: ['-y', '-x'], al: ['c', 'x'], all: 1 }, sect: { t: /^C-C 剖面圖/, m: ['x', 'y'], all: 1 }, elev: { t: /^A-A 剖面圖/, m: ['-x', 'y'], al: ['x', 'x'], all: 1 }, xly: /^STRUC_THIN$/ },
  fst: { plan: { t: /平面圖/, m: ['-y', 'x'], all: 1 }, sect: { t: /^防汛階梯正面圖/, m: ['x', 'y'], all: 1 }, elev: { t: /^防汛階梯標準斷面圖/, m: ['-x', 'y'], all: 1 } },
  cst: { plan: { t: /^俯視圖/, m: ['-y', 'x'] }, elev: { t: /^正視圖/, m: ['x', 'y'] }, sect: { t: /^側視圖/, m: ['-x', 'y'] } }
};

/* 原圖結構圖元（排除標註、文字、填充） */
function v131Items(O, sp) {
  const noLay = !O.some(o => o.k !== 'T' && o.ly), out = []; let dep = 0;
  O.forEach(o => {
    if (o.k === 'CB') { dep++; return; } if (o.k === 'CE') { dep = Math.max(0, dep - 1); return; }
    if (dep || o.k === 'T') return; const ly = o.ly || '', c = String(o.c || '');
    if (V131.ANN.test(ly) || V131.DIMC.test(c)) return;
    if (sp && sp.xly && sp.xly.test(ly)) return;
    if (noLay && ((o.k === 'P' && !o.c) || (+o.w || 1) <= 0.65 || /^#94a3b8$/i.test(c))) return;
    const pts = o.k === 'C' ? Array.from({ length: 20 }, (_, i) => [o.x + o.r * Math.cos(i * Math.PI / 10), o.y + o.r * Math.sin(i * Math.PI / 10)]) : o.p;
    if (!pts || pts.length < 2) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; pts.forEach(([x, y]) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
    out.push({ p: pts, cl: o.k === 'C' ? true : !!o.cl, c: /^#e2e8f0$|^#f8fafc$|^#ffffff$/i.test(c) || !c ? '#ffffff' : c, f: null, d: (o.d || []).length > 0, b: [x0, y0, x1, y1] });
  });
  return out;
}
/* 把圖元依外框相鄰（間距 g）分群 */
function v131Clus(A, g) {
  let C = A.map(a => ({ b: a.b.slice(), m: [a] }));
  for (let pass = 0; pass < 30; pass++) {
    const N = []; let ch = false;
    C.forEach(c => { const n = N.find(n => c.b[0] <= n.b[2] + g && n.b[0] <= c.b[2] + g && c.b[1] <= n.b[3] + g && n.b[1] <= c.b[3] + g);
      if (n) { n.b = [Math.min(n.b[0], c.b[0]), Math.min(n.b[1], c.b[1]), Math.max(n.b[2], c.b[2]), Math.max(n.b[3], c.b[3])]; n.m.push(...c.m); ch = true; } else N.push(c); });
    C = N; if (!ch) break;
  }
  return C;
}
/* 圖名正上方的那群 */
function v131Pick(O, C, vs) {
  if (vs.big !== undefined) { const S = C.filter(c => c.m.length >= 3).sort((a, b) => (b.b[2] - b.b[0]) * (b.b[3] - b.b[1]) - (a.b[2] - a.b[0]) * (a.b[3] - a.b[1])); return S[vs.big] || null; }
  const T = O.filter(o => o.k === 'T' && vs.t.test(String(o.s || ''))); const t = T[vs.i || 0]; if (!t) return null;
  let best = null, bd = Infinity;
  C.forEach(c => { if ((c.b[2] - c.b[0]) * (c.b[3] - c.b[1]) < 400) return;
    const cx = Math.max(c.b[0], Math.min(c.b[2], t.x)), dx = Math.abs(cx - t.x), dy = c.b[1] - t.y; if (dy < -80) return;
    const d = Math.max(0, dy) + dx * 2; if (d < bd) { bd = d; best = c; } });
  return best;
}
const v131BB = A => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; (A || []).forEach(q => (q.p || []).forEach(([x, y]) => { if (x < a) a = x; if (x > c) c = x; if (y < b) b = y; if (y > d) d = y; })); return a < Infinity ? [a, b, c, d] : null; };
/* 依軸向把原圖座標轉成結構物座標（m），再對齊原本顯示的外框 */
function v131Map(cl, vs, gen, view, alt) {
  const ax = s => { const sg = s[0] === '-' ? -1 : 1, i = s.slice(-1) === 'x' ? 0 : 1; return p => sg * p[i] / 100; };
  const f0 = ax(vs.m[0]), f1 = ax(vs.m[1]);
  let A = cl.m.map(q => ({ p: q.p.map(p => [f0(p), f1(p)]), cl: q.cl, c: q.c, f: q.f, d: q.d }));
  const W = A.filter(q => q.c === '#ffffff' && (vs.ab !== 'cl' || q.cl)), b = v131BB(vs.all || !W.length ? A : W); let G = v131BB(gen); if (!b) return [];
  if (!G && view === 'sect' && alt) { const E = v131BB(alt); if (E) G = [-(b[2] - b[0]) / 2, E[1], (b[2] - b[0]) / 2, E[3]]; }
  const al = vs.al || (view === 'plan' ? ['c', 'c'] : view === 'sect' ? ['c', 'x'] : ['c', 'x']);
  const off = [0, 1].map(i => { const k = al[i], lo = b[i], hi = b[i + 2];
    if (!G) return k === 'x' ? -hi : -(lo + hi) / 2;
    const glo = G[i], ghi = G[i + 2]; return k === 'n' ? glo - lo : k === 'x' ? ghi - hi : (glo + ghi) / 2 - (lo + hi) / 2; });
  if (vs.dz) off[1] += vs.dz;
  return A.map(q => Object.assign(q, { p: q.p.map(([a, c]) => [a + off[0], c + off[1]]) }));
}
function v131Disp(st, V, VB) {
  const sp = V131.S[st.sty]; if (!sp) return null;
  const k = st.sty + '|' + JSON.stringify(st.sp || {}); let D = V131.VC.get(k); if (D) return D;
  D = {};
  try {
    const R = sltRun(st, true), O = R.O || []; const A = v131Items(O, sp), C = v131Clus(A, sp.g || 25);
    ['plan', 'sect', 'elev'].forEach(vn => { const vs = sp[vn]; if (!vs) return; const cl = v131Pick(O, C, vs); if (!cl) return; D[vn] = v131Map(cl, vs, (VB || V)[vn], vn, (VB || V).elev); });
  } catch (e) { console.error('v131Disp', st.sty, e); }
  if (V131.VC.size > 60) V131.VC.clear(); V131.VC.set(k, D); return D;
}
{ const _v = sltViews; sltViews = function (st) {
    const V = _v(st); if (!V || V._v131 !== undefined || !V131.S[st.sty]) return V;
    V._v131 = 0; if (!V131.on()) return V;
    let VB = null, J = null; try { if (typeof v114On === 'function' && v114On(st)) { J = v114J(st); VB = J.VB; } } catch (e) { }
    const D = v131Disp(st, V, VB); if (!D) return V;
    const lo = J ? -J.side.L.x : null, hi = J ? J.side.R.x : null;
    if (D.plan && D.plan.length) V.dplan = J ? v114ClipPrims(D.plan, lo, hi, 1) : D.plan;
    if (D.sect && D.sect.length) V.dsect = D.sect;
    if (D.elev && D.elev.length) V.delev = J ? v114ClipPrims(D.elev, lo, hi, 0) : D.elev;
    V._v131 = 1; return V; }; }
/* steel 鋼格框潛壩：縱斷面不再疊通用壩形（壩翼斷面線） */
{ const _g = stGeo; stGeo = function (st) { const g = _g(st);
    if (st && st.sty && V131.S[st.sty] && V131.S[st.sty].noG && V131.on() && typeof sltOn === 'function' && sltOn(st) && g && g.lines && (g.lines.sect || []).length) g.lines = Object.assign({}, g.lines, { sect: [] });
    return g; }; }
/* stf 分段階梯：設計線落差移到下游趾（v10.0），壩址樁號沒有斷面 → 正視圖改畫在落差樁號的上游側斷面 */
function v131StfAt(sec, fn) {
  (state.structs || []).forEach(st => { if (st.sty !== 'stf' || !sltOn(st) || typeof v100DropOff !== 'function') return; const off = v100DropOff(st); if (!(off > 0)) return;
    const t = st.sta + (st.dir < 0 ? -1 : 1) * off; if (Math.abs(sec.sta - t) > 0.03 || sec.side === 'post' || stAtSec(sec).includes(st)) return;
    const V = sltViews(st); if (!V || !V.elev) return; fn(st, V.delev || V.elev, stPlace(st)); });
}
{ const _dc = stDrawCross; stDrawCross = function (sec, sx, sy, isLarge) { _dc.apply(this, arguments);
    try { v131StfAt(sec, (st, A, pl) => sltPaintPrims(A, ([x, z]) => [sx(st.dir * (x + (st.p.off || 0))), sy(pl.zS + z)], { lw: isLarge ? 1.3 : 0.9 })); } catch (e) { } }; }
{ const _xc = stDxfCross; stDxfCross = function (D, sec, sx, sy, TH) { _xc.apply(this, arguments);
    try { v131StfAt(sec, (st, A, pl) => sltDxfPrims(D, A, ([x, z]) => [sx(st.dir * (x + (st.p.off || 0))), sy(pl.zS + z)], 'STRUCT_ELEV', 30)); } catch (e) { } }; }
/* cst／gcg／stf 等原圖計算慢（單次 0.3～0.9 秒）：把手逐參數試算原圖，畫面一次重繪要 30 秒以上。
   原圖型式的把手試算加時間上限 0.4 秒，超過的參數這次不出把手（結果照舊快取，不會每格重算） */
{ const _j = v92Jac; v92Jac = function (C, sec) {
    if (!C || C.kind !== 'st' || !C.obj || typeof sltOn !== 'function' || !sltOn(C.obj) || !Array.isArray(C.params)) return _j.apply(this, arguments);
    const t0 = performance.now(), B = 400;
    const C2 = Object.assign({}, C, { params: C.params.map(q => Object.assign({}, q, { polysAt: v => { if (performance.now() - t0 > B) throw new Error('v131 budget'); return q.polysAt(v); } })) });
    return _j.call(this, C2, sec); }; }
/* 同一原因：「不影響圖面」標記會在背景逐參數試算原圖（每次 0.2～0.9 秒，期間畫面卡住）。
   原圖計算慢的型式（v115Slow，單次 >60 ms）略過，與 v11.5 灰欄的規則一致 */
{ const _m = v102NgMarkSlt; v102NgMarkSlt = function () {
    try { const st = state.structs[state.structSel]; if (st && typeof sltOn === 'function' && sltOn(st) && typeof v115Slow === 'function' && v115Slow(st)) return; } catch (e) { }
    return _m.apply(this, arguments); }; }
/* stf 專頁橫斷：開在畫正視圖的那個斷面（落差樁號上游側） */
{ const _si = pgSecIdx; pgSecIdx = function () {
    try { const o = pgObj(); if (PG.kind === 'st' && o && o.sty === 'stf' && typeof v100DropOff === 'function' && v100DropOff(o) > 0 && !state.sections.some(s => Math.abs(s.sta - o.sta) < 0.03)) {
        const t = o.sta + (o.dir < 0 ? -1 : 1) * v100DropOff(o), k = state.sections.findIndex(s => Math.abs(s.sta - t) < 0.03 && s.side !== 'post'); if (k >= 0) return k; } } catch (e) { }
    return _si.apply(this, arguments); }; }
