/* ============================================================================
   v14.3（2026-12-28）下一步 115：全寬固床工兩端逐高程貼護岸前緣（比照 stf）
   適用：階梯式 stepgs、複式階梯式 sgs2、槽式 tro、梯形砌塊石 tzs（靜水池 still 另待決定）。
   - 該岸有護岸時，端部在每個高程都到該岸護岸前緣（牆面＋基礎前緣，v140Face）：
     有縫 → 端部補實（楔形）；伸進護岸 → 裁到護岸前緣。往下只可內縮（不倒懸）。
   - 該岸沒有護岸：照原設計（例如 tzs 嵌入岸 1 m）不動。
   - 圖：立面（elev／delev）補楔形、裁超出；平面（plan／dplan）依各高程最大外伸畫出足跡。
   - 數量：增減量＝Σ兩端 ∫ L(z)·D(z) dz（L＝該高程縱向長，取自 sect 同材料圖元；D＝端部外伸量，裁掉為負），
     加到主材料列（白＝混凝土、橘＝砌塊石），列的計算式附「端部貼護岸」。
   - 參數卡「兩端貼護岸（逐高程）」可關（sp.__v143＝0）；localStorage dizhu.v143='0' 全關。
   ============================================================================ */
var V143 = { K: ['stepgs', 'sgs2', 'tro', 'tzs'], C: new Map(), rev: 0, busy: 0 };
function v143On(st) {
  try { if (localStorage.getItem('dizhu.v143') === '0') return false; } catch (e) { }
  return !!(st && !st.par && st.type === 'sill' && V143.K.includes(st.sty) && typeof sltOn === 'function' && sltOn(st) && +((st.sp || {}).__v143 ?? 1) !== 0);
}
function v143Box(A) { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; (A || []).forEach(q => (q.p || []).forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); })); return { x0, x1, z0, z1 }; }
// 某高程 z 的弦（多邊形與水平線交點區間），回傳 [[a,b]...] 已聯集
function v143Chords(A, z) {
  const I = [];
  (A || []).forEach(q => { const P = q.p || []; if (!q.cl || P.length < 3) return; const xs = [];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] - z) * (b[1] - z) > 0 || a[1] === b[1]) continue; if (Math.max(a[1], b[1]) === z) continue; xs.push(a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])); }
    xs.sort((p, r) => p - r); for (let i = 0; i + 1 < xs.length; i += 2) I.push([xs[i], xs[i + 1]]); });
  I.sort((p, r) => p[0] - r[0]); const U = [];
  I.forEach(c => { const l = U[U.length - 1]; if (l && c[0] <= l[1] + 1e-9) l[1] = Math.max(l[1], c[1]); else U.push([c[0], c[1]]); });
  return U;
}
// 兩端外伸量剖面：{ ends:[{b, x, s, cut, D:[[z, d]...]}], z0, z1 }（elev 座標：x 橫向、z 相對 zS）
function v143Calc(st, V) {
  const E = (V && V.elev) || []; if (!E.length) return null;
  const pl = stPlace(st), dv = st.dir < 0 ? -1 : 1, off = +st.p.off || 0, B = v143Box(E);
  const key = [st.sty, st.sta, off, dv, pl.zS, JSON.stringify(st.sp || {}), B.x0, B.x1, V143.rev, (state.revs || []).length].join('|');
  if (V143.C.has(key)) return V143.C.get(key);
  const res = { ends: [], z0: B.z0, z1: B.z1 };
  [[B.x1, 1], [B.x0, -1]].forEach(([x, s]) => {
    const sg = dv * (x + off) >= 0 ? 1 : -1, b = sg > 0 ? 'R' : 'L', F = v140Face(b, st.sta); if (!F.has) return;
    const tx = z => dv * sg * F.a(pl.zS + z) - off;   // 該高程護岸前緣（elev x）
    let zs = [B.z0, B.z1]; (F.Zs || []).forEach(Z => { const z = Z - pl.zS; if (z > B.z0 + 0.01 && z < B.z1 - 0.01) zs.push(z - 0.005, z + 0.005); });
    for (let z = B.z0; z < B.z1; z += 0.25) zs.push(z);
    zs = [...new Set(zs.map(z => Math.round(z * 1000) / 1000))].sort((p, q) => p - q);
    const D = zs.map(z => [z, Math.round((tx(z) - x) * s * 1000) / 1000]);
    for (let i = D.length - 2; i >= 0; i--) D[i][1] = Math.min(D[i][1], D[i + 1][1]);   // 往下只可內縮
    const cut = Math.min(0, ...D.map(d => d[1])), mx = Math.max(...D.map(d => d[1]));
    if (Math.abs(cut) < 0.005 && mx < 0.005) return;
    res.ends.push({ b, x, s, cut, D, src: F.src });
  });
  if (V143.C.size > 120) V143.C.clear(); V143.C.set(key, res); return res;
}
function v143DI(D, z) { if (z <= D[0][0]) return D[0][1]; for (let i = 1; i < D.length; i++) if (z <= D[i][0]) { const a = D[i - 1], b = D[i]; return b[0] - a[0] < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * (z - a[0]) / (b[0] - a[0]); } return D[D.length - 1][1]; }
// 立面：裁 → 補楔形
function v143Elev(A, R, sty) {
  if (!A || !A.length || !R || !R.ends.length) return A;
  let lo = -Infinity, hi = Infinity; R.ends.forEach(e => { const c = e.x + e.s * e.cut; if (e.s > 0) hi = c; else lo = c; });
  let out = (lo > -Infinity || hi < Infinity) ? v114ClipPrims(A, lo, hi, 0) : A.slice();
  const col = (A.find(q => q.cl && !q.d) || {}).c || '#ffffff';
  R.ends.forEach(e => { const xi = e.x + e.s * e.cut, up = e.D.filter(d => d[1] - e.cut > 0.004); if (!up.length) return;
    const P = [[xi, R.z0], [xi, R.z1]]; for (let i = e.D.length - 1; i >= 0; i--) P.push([e.x + e.s * Math.max(e.cut, e.D[i][1]), e.D[i][0]]);
    out.push({ p: P, cl: true, c: col, f: 'rgba(255,255,255,0.05)', d: false, v143: 1 }); });
  return out;
}
// 平面：足跡外伸＝該縱向位置各高程的最大外伸
function v143Plan(A, R, S) {
  if (!A || !A.length || !R || !R.ends.length) return A;
  let lo = -Infinity, hi = Infinity; R.ends.forEach(e => { const c = e.x + e.s * e.cut; if (e.s > 0) hi = c; else lo = c; });
  let out = (lo > -Infinity || hi < Infinity) ? v114ClipPrims(A, lo, hi, 1) : A.slice();
  const SS = (S || []).filter(q => q.cl && !q.d), col = (A.find(q => q.cl && !q.d) || {}).c || '#ffffff';
  if (!SS.length) return out;
  const zs = []; for (let z = R.z0 + 0.01; z < R.z1; z += 0.05) zs.push(z); zs.push(R.z1 - 0.005);
  const CH = zs.map(z => v143Chords(SS, z)), Bs = v143Box(SS);
  R.ends.forEach(e => { const xi = e.x + e.s * e.cut, us = []; for (let u = Bs.x0; u <= Bs.x1 + 1e-9; u += 0.05) us.push(Math.min(u, Bs.x1));
    const W = us.map(u => { let w = e.cut; zs.forEach((z, i) => { if (CH[i].some(c => u >= c[0] - 1e-6 && u <= c[1] + 1e-6)) w = Math.max(w, v143DI(e.D, z)); }); return w; });
    if (!W.some(w => w - e.cut > 0.004)) return;
    const P = us.map((u, i) => [u, e.x + e.s * W[i]]); P.push([Bs.x1, xi], [Bs.x0, xi]);
    out.push({ p: P, cl: true, c: col, f: 'rgba(255,255,255,0.05)', d: false, v143: 1 }); });
  return out;
}
// 增減體積（依 sect 圖元顏色分材料）
function v143Vol(st) {
  if (V143.busy) return null; const V = V143.raw ? V143.raw(st) : null; if (!V) return null; let R = null; V143.busy++; try { R = v143Calc(st, V); } finally { V143.busy--; } if (!R || !R.ends.length) return null;
  const S = (V.sect || []).filter(q => q.cl && !q.d && (q.p || []).length > 2), G = {};
  S.forEach(q => { const c = String(q.c || '#ffffff').toLowerCase(); (G[c] = G[c] || []).push(q); });
  const out = {}, dz = 0.01;
  Object.keys(G).forEach(c => { let v = 0; for (let z = R.z0 + dz / 2; z < R.z1; z += dz) { const L = v143Chords(G[c], z).reduce((a, k) => a + k[1] - k[0], 0); if (!L) continue; R.ends.forEach(e => { v += L * v143DI(e.D, z) * dz; }); } out[c] = v; });
  return { R, V: out };
}
{ const _v = sltViews; V143.raw = _v; sltViews = function (st) {
    const V = _v.apply(this, arguments);
    try {
      if (!V || V._v143 || V143.busy || !v143On(st)) return V;
      let R = null; V143.busy++; try { R = v143Calc(st, V); } finally { V143.busy--; } if (!R || !R.ends.length) return V;
      const o = Object.assign({}, V, { _v143: 1, _v143R: R });
      o.elev = v143Elev(V.elev, R); if (V.delev) o.delev = v143Elev(V.delev, R);
      o.plan = v143Plan(V.plan, R, V.sect); if (V.dplan) o.dplan = v143Plan(V.dplan, R, V.sect);
      return o;
    } catch (er) { console.warn('v143 views', er); return V; }
  }; }
{ const _q = sltQty; sltQty = function (st) {
    const r = _q.apply(this, arguments);
    try {
      if (!r || !r.rows || !v143On(st)) return r;
      const Q = v143Vol(st); if (!Q) return r;
      const f = v => (Math.round(v * 100) / 100).toFixed(2), used = new Set();
      Object.keys(Q.V).forEach(c => { const dv = Q.V[c]; if (Math.abs(dv) < 0.005) return;
        const re = c === '#f97316' ? /砌塊石|塊石/ : /混凝土/;
        const i = r.rows.findIndex((x, k) => !used.has(k) && x.u === 'm³' && re.test(x.it) && !/打底|PC|模板|開挖|挖方|填方/.test(x.it)); if (i < 0) return; used.add(i);
        const x = r.rows[i], v0 = +x.v; r.rows[i] = Object.assign({}, x, { v: Math.round((v0 + dv) * 100) / 100, fx: `${x.fx ? x.fx + '＝' + f(v0) : f(v0)} ${dv >= 0 ? '＋' : '－'} 端部貼護岸 ${f(Math.abs(dv))}`, v143: dv }); });
      if (r.rows.some(x => x.v143)) { const V = r.rows.filter(x => x.u === 'm³' && /混凝土/.test(x.it)).reduce((a, x) => a + x.v, 0), Vst = r.rows.filter(x => x.u === 'm³' && /石/.test(x.it) && !/混凝土/.test(x.it)).reduce((a, x) => a + x.v, 0);
        Object.assign(r, { V, Va: V, Vs: V, Vstone: Vst, v143: Q }); }
    } catch (er) { console.warn('v143 qty', er); }
    return r;
  }; }
{ const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { V143.rev++; return _rb.apply(this, arguments); }; }
function v143Set(on) {
  const st = state.structs[state.structSel]; if (!st) return; pushUndoSnapshot();
  st.sp = Object.assign({}, st.sp || {}, { __v143: on ? 1 : 0 }); ST_SIG = ''; st._it = 0; rebuildAlignmentAndSections();
  try { stRenderUI(); } catch (e) { }
  updateStatus(on ? `${st.name}：兩端逐高程貼護岸前緣（有縫補實、伸進護岸裁掉）。` : `${st.name}：兩端照原設計（不跟護岸）。`);
}
{ const _h = sltParamHTML; sltParamHTML = function (st) {
    const h = _h.apply(this, arguments);
    try {
      if (!st || !V143.K.includes(st.sty)) return h;
      const on = v143On(st), Q = on ? v143Vol(st) : null, R = Q && Q.R;
      const t = R ? R.ends.map(e => `${escAttr(e.src || (e.b === 'L' ? '左岸' : '右岸'))}：最大補實 ${rvF(Math.max(0, ...e.D.map(d => d[1])))} m${e.cut < -0.004 ? `、裁掉 ${rvF(-e.cut)} m` : ''}`).join('；') : (on ? '兩岸都沒有護岸或已貼齊，不需調整' : '端部照原設計');
      const box = `<div style="margin:2px 0 6px;padding:4px 6px;border:1px solid var(--border-dim);border-radius:4px;background:rgba(16,185,129,.06);font-size:11px;line-height:1.55;"><label style="display:inline-flex;gap:4px;align-items:center;"><input type="checkbox" id="v143End"${+((st.sp || {}).__v143 ?? 1) !== 0 ? ' checked' : ''} onchange="v143Set(this.checked)">兩端貼護岸（逐高程）</label><br><span style="color:var(--text-muted);">${t}。</span></div>`;
      return h.replace('\u0003', '\u0003' + box);
    } catch (er) { return h; }
  }; }
