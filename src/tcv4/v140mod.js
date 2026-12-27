/* ============================================================================
   v14.0（2026-12-27）整合：
   104 石樑固床工：石塊原尺寸，照原圖間距複製排滿（steps/s140.py）
   105 階梯式固床工（分段寬度與階數 stf）：兩端沿該岸護岸前緣（牆面＋基礎前緣）逐高程裁切、頂到底貼實；補結構物開挖
   106 丁壩：壩根貼所選岸護岸前緣、壩底＝護岸牆腳（基礎頂）、橫斷面畫斷面線切過丁壩的實際切面、數量卡無混凝土時顯示主材料
   107 魚道：靠岸側牆外緣貼牆腳、「設於 左／右岸」移到參數卡最上面；砌石階梯、防汛階梯同一套（貼護岸前緣）
   共通：新放／換型式／📏 時開「自動貼護岸」，護岸位置或高程改了自動跟著（參數卡可關；手改靠岸距離即關）
   ============================================================================ */
var V140 = { ATT: ['gro', 'fw', 'sst', 'fst'], xe: null, busy: 0, sec: null };
function v140On(st) { return !!(st && !st.par && st.type === 'sill' && typeof sltOn === 'function' && sltOn(st) && (V140.ATT.includes(st.sty) || st.sty === 'stf')); }
function v140XeI(A, y) {
  if (y <= A[0][0]) return A[0][1];
  for (let i = 1; i < A.length; i++) if (y <= A[i][0]) { const a = A[i - 1], b = A[i]; return b[0] - a[0] < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); }
  return A[A.length - 1][1];
}

/* ---------------- 某岸某樁號的護岸前緣：a(Z)＝高程 Z 處護岸實體最靠河心的位置（距中心線，m） ---------------- */
// 每岸取有效護岸（同岸重疊取起點較後者，忽略結構物截斷，與 v129Bed 相同）；沒有護岸＝設計河寬一半（垂直面）
function v140Face(b, s) {
  const B = v129Bed(s), e0 = b === 'L' ? B.eL : B.eR, zd = getDesignZ(s);
  const flat = { has: 0, src: '設計河寬', a: () => e0, amin: () => e0, Zs: [], toe: [e0, zd], e: e0 };
  let best = null;
  (state.revs || []).forEach(r => { if (r.side !== b || r.ign) return; const L = rvLim(r); if (s < L.a - 1e-6 || s > L.b + 1e-6) return; if (!best || L.a >= best.a - 1e-9) best = { r, a: L.a }; });
  if (!best) return flat;
  try {
    const R = rvAt(best.r, s, rvEDefAt(s)), zc = typeof v133Zc === 'function' ? v133Zc(R, zd) : zd, G = rvGeo(R, zc);
    const P = (G.polys || []).map(p => p.pts).filter(p => p && p.length > 2 && p.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1])));
    if (!P.length) return flat;
    let zlo = Infinity, zhi = -Infinity; const Z0 = [];
    P.forEach(p => p.forEach(q => { zlo = Math.min(zlo, q[1]); zhi = Math.max(zhi, q[1]); Z0.push(q[1]); }));
    const raw = Z => { let m = Infinity; P.forEach(p => { for (let i = 0; i < p.length; i++) { const A = p[i], C = p[(i + 1) % p.length]; if ((A[1] - Z) * (C[1] - Z) > 0) continue;
      m = Math.abs(C[1] - A[1]) < 1e-9 ? Math.min(m, A[0], C[0]) : Math.min(m, A[0] + (Z - A[1]) * (C[0] - A[0]) / (C[1] - A[1])); } }); return m; };
    const a = Z => { const v = raw(Math.max(zlo, Math.min(zhi, Z))); return Number.isFinite(v) ? v : e0; };
    const Zs = [...new Set(Z0.map(z => +z.toFixed(4)))].sort((p, q) => p - q);
    const amin = (z0, z1) => { let m = Infinity; [z0, z1, ...Zs.filter(z => z > z0 && z < z1)].forEach(z => { [z - 1e-4, z, z + 1e-4].forEach(w => { if (w >= z0 - 1e-9 && w <= z1 + 1e-9) m = Math.min(m, a(w)); }); }); return Number.isFinite(m) ? m : e0; };
    const toe = G.face && G.face[0] && Number.isFinite(G.face[0][0]) && Number.isFinite(G.face[0][1]) ? G.face[0] : [R.e, zc];
    return { has: 1, src: rvName(best.r), a, amin, Zs, zlo, zhi, toe, e: R.e };
  } catch (er) { console.warn('v140Face', er); return flat; }
}

/* ---------------- 岸側構造（丁壩、魚道、砌石階梯、防汛階梯）：靠岸距離 xb＝所選岸護岸前緣，中心偏移 0 ---------------- */
function v140Ext(st) {
  const V = sltViews(st) || {}, A = (V.elev && V.elev.length) ? V.elev : null; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  if (A) A.forEach(q => q.p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }));
  else { (V.plan || []).forEach(q => q.p.forEach(p => { x0 = Math.min(x0, p[1]); x1 = Math.max(x1, p[1]); })); z0 = -(st.p.h3 || 0); z1 = st.p.h2 || 0; }
  return { x0, x1, z0, z1 };
}
function v140AttApply(st) {
  if (!st.sp) st.sp = {};
  const X = v140Ext(st); if (!Number.isFinite(X.x0)) return false;
  const d = st.dir < 0 ? -1 : 1, sEl = (X.x0 + X.x1) >= 0 ? 1 : -1, b = d * sEl > 0 ? 'R' : 'L', F = v140Face(b, st.sta), r3 = v => Math.round(v * 1000) / 1000;
  let ch = false, pl = stPlace(st);
  if (st.sty === 'gro' && F.has) {   // 壩底＝護岸牆腳（護岸基礎頂）
    const Zb = F.toe[1], cur = pl.zS + X.z0;
    if (Math.abs(Zb - cur) > 0.003 || st.link) { st.link = false; st.dz = 0; st.zB = r3(pl.zB + (Zb - cur)); ch = true; pl = stPlace(st); }
  }
  const a = Math.round(F.amin(pl.zS + X.z0, pl.zS + X.z1) * 100) / 100;
  if (Math.abs((+st.sp.p_xb || 0) - a) > 0.004) { st.sp = Object.assign({}, st.sp, { p_xb: a }); ch = true; }
  if (Math.abs(+st.p.off || 0) > 1e-6) { st.p.off = 0; ch = true; }
  st._v140 = { b, src: F.src, a, has: F.has };
  return ch;
}

/* ---------------- 階梯式固床工 stf：兩端逐高程貼護岸前緣 ---------------- */
// 原圖正視「自下游往上游看」：x＝0 端（xl）＝面向下游的右岸（dir<0 時反過來），x＝Wt 端（xr）＝另一岸。
// sp.p_xe＝{L:[[y, 內縮 cm]...], R:[...]}，y 為正視圖高度（cm，0＝下游趾頂、Hs＝頂），內縮量相對頂角；頂寬＝兩岸前緣在頂高的距離。
function v140StfApply(st) {
  const sp = Object.assign({}, st.sp || {}), P = TCO_S.stf.getParams(sp), pl = stPlace(st), Hs = +P.Hs, cd = +P.chn ? (+P.cd || 0) : 0, Tf = +P.Tf;
  const Z = y => pl.zS + (y - (Hs - cd)) / 100, Yof = z => (z - pl.zS) * 100 + Hs - cd, top = Z(Hs);
  const d = st.dir < 0 ? -1 : 1, s = st.sta + d * (typeof v100DropOff === 'function' ? v100DropOff(st) : 0);
  const FA = v140Face(d > 0 ? 'R' : 'L', s), FB = v140Face(d > 0 ? 'L' : 'R', s);
  const prof = F => {
    let ys = [-Tf, Hs]; F.Zs.forEach(z => { const y = Yof(z); if (y > -Tf + 0.1 && y < Hs - 0.1) ys.push(y - 0.05, y + 0.05); });
    ys = [...new Set(ys.map(y => Math.round(y * 100) / 100))].sort((p, q) => p - q);
    const at = F.a(top), A = ys.map(y => [y, Math.round((at - F.a(Z(y))) * 1000) / 10]);
    for (let i = A.length - 2; i >= 0; i--) A[i][1] = Math.max(A[i][1], A[i + 1][1]);   // 往下只可內縮（不倒懸）
    const Bq = [A[0]]; for (let i = 1; i < A.length - 1; i++) { const p = Bq[Bq.length - 1], q = A[i], r = A[i + 1], t = (q[0] - p[0]) / ((r[0] - p[0]) || 1); if (Math.abs(p[1] + t * (r[1] - p[1]) - q[1]) > 0.05) Bq.push(q); }
    Bq.push(A[A.length - 1]); return Bq;
  };
  const XL = prof(FA), XR = prof(FB), Wt = Math.round((FA.a(top) + FB.a(top)) * 100), o = v100StfFit(sp, Wt / 100), ns = Math.max(1, Math.min(8, Math.round(P.ns || 1)));
  let sw = (ns - 1) * (+P.tw || 0); for (let i = 1; i <= ns; i++) sw += +o['p_w' + i]; o['p_w' + ns] = Math.max(50, +o['p_w' + ns] + Wt - sw);   // 取整差補在最後一段
  let ch = false; Object.keys(o).forEach(k => { if (String(sp[k]) !== String(o[k])) { sp[k] = o[k]; ch = true; } });
  const xe = JSON.stringify({ L: XL, R: XR }); if (sp.p_xe !== xe) { sp.p_xe = xe; ch = true; }
  const P2 = TCO_S.stf.getParams(sp), yc = +P2.chn ? +P2.cx0 + (+P2.ck || 0) + (+P2.cb || 0) / 2 : +P2.xc, off = Math.round((FA.a(top) - yc / 100) * 1000) / 1000;
  if (ch) st.sp = sp;
  if (Math.abs((+st.p.off || 0) - off) > 0.0005) { st.p.off = off; ch = true; }
  st._v140 = { b: 'LR', src: FA.src + '／' + FB.src, has: FA.has || FB.has };
  return ch;
}
function v140Apply(st) { try { return st.sty === 'stf' ? v140StfApply(st) : v140AttApply(st); } catch (er) { console.warn('v140Apply', st && st.name, er); return false; } }

if (typeof TCO_S !== 'undefined' && TCO_S.stf && typeof V98G !== 'undefined' && V98G.G && V98G.G.STF_GEN) {
  const STF_GEN = V98G.G.STF_GEN;
  const _r = TCO_S.stf.run; TCO_S.stf.run = function (R) {
    let X = null; try { X = R && R.p_xe ? JSON.parse(R.p_xe) : null; if (X && !(X.L && X.R && X.L.length > 1 && X.R.length > 1)) X = null; } catch (e) { X = null; }
    const o = V140.xe; V140.xe = X; try { return _r.apply(this, arguments); } finally { V140.xe = o; }
  };
  const _g = STF_GEN.gen; STF_GEN.gen = function (P) { if (V140.xe && P) P.__xe = V140.xe; return _g.apply(this, arguments); };
  const _l = v100StfLay; v100StfLay = function (P) {
    const Y = _l.apply(this, arguments), X = V140.xe || (P && P.__xe); if (!X) return Y;
    const xl = y => v140XeI(X.L, y), xr = y => Y.Wt - v140XeI(X.R, y);
    return Object.assign(Y, { xl, xr, sL: (s, y) => s.i === 1 ? xl(y) : Math.max(s.x0, xl(y)), sR: (s, y) => s.i === Y.ns ? xr(y) : Math.min(s.x1, xr(y)), oL: xl(0), oR: Y.Wt - xr(0) });
  };
  // 105：補結構物開挖（依地形，外包斷面平均斷面法）
  const _q = sltQty; sltQty = function (st, q) {
    const r = _q.apply(this, arguments);
    try { if (st && st.sty === 'stf' && q && !r.rows.some(x => /開挖/.test(x.it) && x.u === 'm³')) { const e = (q.rows || []).find(x => /^結構物開挖/.test(x.it)); if (e) { r.rows.push(Object.assign({}, e, { it: '結構物開挖（依地形；外包斷面概估，平均斷面法，含邊坡）' })); r.ex = q.ex; } } } catch (e) { }
    return r;
  };
}

/* ---------------- 何時套用：新放／換型式／📏、護岸或高程改了（自動貼護岸開著時） ---------------- */
{ const _f = v129FitSt; v129FitSt = function (st) {
    const b = _f.apply(this, arguments);
    try { if (v140On(st)) { st.sp = Object.assign({}, st.sp, { __att: 1 }); if (v140Apply(st)) { ST_SIG = ''; st._it = 0; rebuildAlignmentAndSections(); } } } catch (e) { console.warn('v140 fit', e); }
    return b;
  };
}
{ const _w = sltFitW; sltFitW = function () {
    const r = _w.apply(this, arguments);
    try { const st = state.structs[state.structSel]; if (v140On(st) && !V140.busy) { st.sp = Object.assign({}, st.sp, { __att: 1 }); if (v140Apply(st)) { ST_SIG = ''; st._it = 0; rebuildAlignmentAndSections(); } try { stRenderUI(); } catch (e) { } } } catch (e) { console.warn('v140 fitW', e); }
    return r;
  };
}
{ const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () {
    const r = _rb.apply(this, arguments);
    if (V140.busy) return r;
    let ch = 0; try { (state.structs || []).forEach(st => { if (v140On(st) && st.sp && +st.sp.__att === 1 && v140Apply(st)) { ch++; st._it = 0; } }); } catch (e) { console.warn('v140 sync', e); }
    if (ch) { V140.busy = 1; try { ST_SIG = ''; _rb.apply(this, arguments); } finally { V140.busy = 0; } }
    return r;
  };
}
// 手改靠岸距離／段寬時關掉自動（使用者接手）
{ const _s = sltSet; sltSet = function (k, el) {
    const st = state.structs[state.structSel];
    try { if (v140On(st) && st.sp && +st.sp.__att === 1 && (st.sty === 'stf' ? /^p_(w\d|xc|cx0|cb|tw|ns)$/.test(k) : k === 'p_xb')) st.sp = Object.assign({}, st.sp, { __att: 0 }); } catch (e) { }
    return _s.apply(this, arguments);
  };
}
function v140SetAtt(on) {
  const st = state.structs[state.structSel]; if (!v140On(st)) return; pushUndoSnapshot();
  st.sp = Object.assign({}, st.sp, { __att: on ? 1 : 0 }); if (on) v140Apply(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); try { stRenderUI(); } catch (e) { }
  updateStatus(on ? `${st.name}：自動貼護岸（${st.sty === 'stf' ? '兩端沿護岸前緣' : '靠岸側緣＝護岸前緣'}，護岸改了會跟著）。` : `${st.name}：已關閉自動貼護岸，位置照目前參數。`);
}
{ const _h = sltParamHTML; sltParamHTML = function (st) {
    const s = _h.apply(this, arguments); if (!v140On(st)) return s;
    const on = st.sp && +st.sp.__att === 1, I = st._v140 || {}, i = s.indexOf('\u0003'); if (i < 0) return s;
    const sideTxt = st.sty === 'stf' ? '' : (() => { try { const q = TCO_S[st.sty].PR.find(x => x.k === 'p_side'), v = String((st.sp || {}).p_side ?? (q ? q.def : '')); const o = q && q.opt ? q.opt.find(x => String(x[0]) === v) : null; return o ? `設於 <b>${escAttr(o[1])}</b>｜` : ''; } catch (e) { return ''; } })();
    const info = on ? (st.sty === 'stf' ? `兩端沿 ${escAttr(I.src || '護岸')} 前緣（牆面＋基礎前緣）逐高程裁切` : `靠岸側緣＝${escAttr(I.src || '護岸')} 前緣 ${Number.isFinite(I.a) ? rvF(I.a) + ' m' : ''}${st.sty === 'gro' ? '，壩底＝護岸牆腳高' : ''}`) : '位置照目前參數（不跟護岸）';
    const box = `<div style="margin:2px 0 6px;padding:4px 6px;border:1px solid var(--border-dim);border-radius:4px;background:rgba(16,185,129,.06);font-size:11px;line-height:1.55;">${sideTxt}<label style="display:inline-flex;gap:4px;align-items:center;"><input type="checkbox" id="v140Att"${on ? ' checked' : ''} onchange="v140SetAtt(this.checked)">自動貼護岸</label><br><span style="color:var(--text-muted);">${info}；護岸位置或高程改了會自動跟著，手改${st.sty === 'stf' ? '段寬' : '靠岸距離'}即關閉。</span></div>`;
    return s.slice(0, i + 1) + box + s.slice(i + 1);
  };
}

/* ---------------- 107 魚道：「放置（本系統）」（設於左／右岸）移到參數卡最上面 ---------------- */
['fw'].forEach(k => {
  const S = typeof TCO_S !== 'undefined' && TCO_S[k]; if (!S || !S.GT) return; const gi = S.GT.findIndex(t => /放置/.test(t)); if (gi <= 0) return;
  S.GT = [S.GT[gi]].concat(S.GT.filter((t, j) => j !== gi));
  S.PR.forEach(q => { q.g = q.g === gi ? 0 : (q.g < gi ? q.g + 1 : q.g); });
  S.PR.sort((a, b) => a.g - b.g);
});

/* ---------------- 106 丁壩橫斷面：斷面線切過丁壩多面體的實際切面 ---------------- */
function v140GroCut(st, sec) {
  const R = sltRun(st), g = R && R.P && R.P.__g; if (!g || !g.bot || !g.top) return null;
  const u0 = (sec.sta - st.sta) * (st.dir < 0 ? -1 : 1), B = g.bot, T = g.top, n = B.length, E = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; E.push([B[i], B[j]], [T[i], T[j]], [B[i], T[i]]); }
  const pts = []; E.forEach(([p, q]) => { const a = p[0] - u0, c = q[0] - u0; if (a * c > 0 || Math.abs(q[0] - p[0]) < 1e-9) return; const t = (u0 - p[0]) / (q[0] - p[0]); pts.push([p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])]); });
  if (pts.length < 3) return null;
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  P.forEach(p => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
  P.slice().reverse().forEach(p => { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
  const H = lo.slice(0, -1).concat(up.slice(0, -1)); if (H.length < 3) return null;
  return [{ p: H, cl: true, c: '#f97316', f: 'rgba(249,115,22,0.16)', d: false }];
}
{ const _sv = sltViews; sltViews = function (st) {
    const V = _sv.apply(this, arguments);
    if (V && V140.sec && st && st.sty === 'gro') { const c = v140GroCut(st, V140.sec); return Object.assign({}, V, { delev: c || [] }); }
    return V;
  };
  const cutAt = (sec, fn) => (state.structs || []).forEach(st => { if (!st || st.sty !== 'gro' || !sltOn(st) || stAtSec(sec).includes(st)) return; const c = v140GroCut(st, sec); if (!c) return; const pl = stPlace(st), d = st.dir; fn(c, ([x, z]) => [d * (x + (st.p.off || 0)), pl.zS + z]); });
  const _dc = stDrawCross; stDrawCross = function (sec, sx, sy, isLarge) {
    const o = V140.sec; V140.sec = sec; try { _dc.apply(this, arguments); } finally { V140.sec = o; }
    try { cutAt(sec, (c, m) => sltPaintPrims(c, q => { const [a, z] = m(q); return [sx(a), sy(z)]; }, { lw: isLarge ? 1.3 : 0.9 })); } catch (e) { console.warn('v140 gro cut', e); }
  };
  const _xc = stDxfCross; stDxfCross = function (D, sec, sx, sy, TH) {
    const o = V140.sec; V140.sec = sec; try { _xc.apply(this, arguments); } finally { V140.sec = o; }
    try { cutAt(sec, (c, m) => sltDxfPrims(D, c, q => { const [a, z] = m(q); return [sx(a), sy(z)]; }, 'STRUCT_ELEV', 30)); } catch (e) { console.warn('v140 gro cut dxf', e); }
  };
}

/* ---------------- 106 數量卡：沒有混凝土時顯示主材料（量最大的 m³ 材料列） ---------------- */
function v140Mat(q, f) {
  f = f || (v => Number.isFinite(+v) ? (+v).toFixed(2) : '－');
  if (!q) return ''; if (+q.V > 0.005 || !q.rows) return `混凝土 ${f(q.V)} m³`;
  const m = q.rows.filter(r => r.u === 'm³' && !/開挖|回填|挖方|填方|土方/.test(r.it) && +r.v > 0).sort((a, b) => b.v - a.v)[0];
  return m ? `${String(m.it).replace(/[（(].*$/, '').trim()} ${f(m.v)} m³` : `混凝土 ${f(q.V)} m³`;
}

/* ---------------- 105 階梯式固床工開挖：落差在下游趾，結構物樁號上沒有前後斷面 → 用最近的斷面估地面高度範圍 ---------------- */
{ const _ex = stExcav; stExcav = function (st) {
    if (st && st.sty === 'stf' && typeof sltOn === 'function' && sltOn(st) && !stSecAt(st).any) {
      let near = null, dd = 1e9; (state.sections || []).forEach(x => { const k = Math.abs(x.sta - st.sta); if (k < dd) { dd = k; near = x; } });
      if (near && dd < 20) { const o = stSecAt; stSecAt = () => ({ pre: near, post: near, any: near }); try { return _ex.apply(this, arguments); } finally { stSecAt = o; } }
    }
    return _ex.apply(this, arguments);
  };
}

/* 106 專頁 KPI：無混凝土的型式第一格改顯示主材料 */
{ const _k = pgKpis; pgKpis = function (o, kind) {
    const r = _k.apply(this, arguments);
    try { if (kind === 'st' && r && r[0]) { const q = o._q || {}; if (!(+q.V > 0.005) && q.rows) { const s = v140Mat(q); const m = s.match(/^(.*) (\S+) m³$/); if (m && !/^混凝土$/.test(m[1])) r[0] = [m[2], m[1] + ' m³']; } } } catch (e) { }
    return r;
  };
}
