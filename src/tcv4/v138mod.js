/* ============================================================================
   v13.8（2026-12-26）整合：
   102 固床工換型式後依溪床寬（可關）＋預鑄拱型／中段缺口型／鋼構壩偏短；專頁三視圖一律回三窗、各窗以圖名記
   101 梳子壩：斜坡翼牆水平寬改由 ③ 壩翼控制、翼牆下游面坡、止滑齒牆上游／下游
   100 特徵線交叉：交叉清單、每個交點各自選高程、修剪過頭段、匯出 CSV＋檢核、不允許十字時只略過交叉段
   ============================================================================ */
var V138 = { fitDepth: 0, inAdd: 0 };

/* ======================= 102a：換型式後依溪床寬 ======================= */
// 引擎壩翼開啟時，原工具翼參數已歸零（v114 z）：fit 也要用歸零後的值，不然扣兩次翼長
function v138SpEff(sty, sp) { try { const st = { type: 'sill', sty, sp: sp || {} }; return v114Able(st) && v114On(st) ? Object.assign({}, sp, v114Cfg(sty).z || {}) : sp; } catch (e) { return sp; } }
if (typeof SLT !== 'undefined') {
  if (SLT.gcg && SLT.gcg.fit) { const _f = SLT.gcg.fit; SLT.gcg.fit = function (sp, W) { if (!v129FitOn()) return _f(sp, W); const P = TCO_S.gcg.getParams(v138SpEff('gcg', sp)); return { p_Lm: Math.max(200, Math.round(W * 100 - P.Ls - P.Lr)) }; }; }
  if (SLT.scd && SLT.scd.fit) { const _f = SLT.scd.fit; SLT.scd.fit = function (sp, W) {
      const P = TCO_S.scd.getParams(sp); if (!v129FitOn() || !v114On({ type: 'sill', sty: 'scd', sp })) return _f(sp, W);
      // 引擎壩翼：壩身＝鋼構段（(2N−1)×柱距＋2×端距），以溢流段座數湊到溪床寬
      const n = Math.round(((W * 100 - 2 * P.E_toe) / P.S_col + 1) / 2), mid = Math.max(1, Math.min(20, n - P.N_left - P.N_right));
      return Object.assign(_f(sp, W), { p_N_mid: mid });
    }; }
  if (SLT.a0608 && SLT.a0608.fit) { const _f = SLT.a0608.fit; SLT.a0608.fit = function (sp, W) {
      // L2 上限 600 cm：仍不夠時把兩岸基座加寬（上限 250 cm），總長貼近溪床寬
      const r = _f(sp, W); if (!v129FitOn()) return r; const D = TCO_S.a0608.DEF, eq = String(sp.p_LReq ?? D.p_LReq) !== '0', WC = +(sp.p_W0C ?? D.p_W0C);
      if (r.p_L2 >= 600) { const w0 = Math.max(60, Math.min(250, Math.round((W * 100 - WC - 2 * r.p_L2) / 2))); r.p_W0 = w0; r.p_W0R = w0; if (!eq) r.p_W0R = w0; }
      return r;
    }; }
}
function v138FitAfter(st) { try { if (st && !st.par && (st.type === 'sill' || st.type === 'dam' || st.type === 'sub') && v129FitOn()) v129FitSt(st, true); } catch (e) { console.warn('v138 fit', e); } }
{ const _a = stAdd; stAdd = function () { V138.inAdd++; try { return _a.apply(this, arguments); } finally { V138.inAdd--; } }; }
{ const _s = sltSetType; sltSetType = function () {
    V138.fitDepth++; let r; try { r = _s.apply(this, arguments); } finally { V138.fitDepth--; }
    if (!V138.fitDepth && !V138.inAdd) v138FitAfter(state.structs[state.structSel]); return r;
  }; }
{ const _c = stChangeType; stChangeType = function (i) {
    const st0 = state.structs[i], t0 = st0 && st0.type, y0 = st0 && st0.sty;
    V138.fitDepth++; let r; try { r = _c.apply(this, arguments); } finally { V138.fitDepth--; }
    const st = state.structs[i]; if (!V138.fitDepth && !V138.inAdd && st && (st.type !== t0 || st.sty !== y0)) { v138FitAfter(st); try { stRenderUI(); } catch (e) { } } return r;
  }; }

/* ======================= 102b：專頁三視圖 ======================= */
// 各窗以圖名＋角色記（不記 B0..Bn 位置編號）；找不到 → 該窗改回預設分配，不畫整張標準圖
function v138Resolve() {
  if (!V136.cells || !V136.B || !V136.B.length) return;
  const C = V136.cells, used = [];
  const cells = V136_CELLS.filter(c => C[c] && !/^L:/.test(C[c].src) && C[c].src !== 'RVPLAN');
  cells.forEach(c => { const x = C[c]; let b = null;
    if (x.nm) b = V136.B.find(q => q.nm === x.nm && !used.includes(q.id)) || null;
    if (!b && x.src !== 'ALL') { const q = v136Blk(x.src); if (q && (!x.nm || q.nm === x.nm)) b = q; }
    if (!b && x.role) b = V136.B.find(q => q.role === x.role && !used.includes(q.id)) || null;
    if (b) { used.push(b.id); if (x.src !== b.id) { x.src = b.id; x.v = null; x.user = false; } x.nm = b.nm; x.role = b.role; } else x._miss = 1; });
  cells.forEach(c => { const x = C[c]; if (!x._miss) return; delete x._miss;
    const roles = c === 'bl' ? ['plan', 'elev', 'sect', 'side'] : c === 'br' ? ['side', 'sect', 'elev', 'plan'] : ['elev', 'sect', 'side', 'plan'];
    let id = v136Pick(roles, used); if (!id) { const q = V136.B.filter(b => b.role !== 'qty' && !used.includes(b.id)).sort((a, b) => b.area - a.area)[0]; id = q ? q.id : null; }
    if (!id) return; const b = v136Blk(id); used.push(id); C[c] = { src: id, v: null, user: false, nm: b.nm, role: b.role }; });
}
{ const _e = v136Enter; v136Enter = function () { V136.max = null; const r = _e.apply(this, arguments); try { v138Resolve(); v136Head(); requestAnimationFrame(() => { v136Layout(); v136DrawAll(); }); } catch (e) { } return r; }; }
{ const _h = v136Head; v136Head = function () { try { v138Resolve(); } catch (e) { } return _h.apply(this, arguments); }; }
{ const _d = v136Defaults; v136Defaults = function () { const r = _d.apply(this, arguments); try { V136_CELLS.forEach(c => { const C = V136.cells[c], b = C && v136Blk(C.src); if (b) { C.nm = b.nm; C.role = b.role; } }); } catch (e) { } return r; }; }
{ const _s = v136SetSrc; v136SetSrc = function (cell, src) { const r = _s.apply(this, arguments); try { V136_CELLS.forEach(c => { const C = V136.cells[c], b = C && v136Blk(C.src); if (b) { C.nm = b.nm; C.role = b.role; } }); } catch (e) { } return r; }; }
{ const _l = v136Layout; v136Layout = function () { const r = _l.apply(this, arguments); try { const d = document.getElementById('v136Tri'); if (d) d.querySelectorAll('.v136-mx').forEach(b => { const mx = !!V136.max; b.textContent = mx ? '⤡ 還原三窗' : '⤢'; b.title = mx ? '回到三窗' : '放大成整個右側；再按一次還原三窗'; b.classList.toggle('v138-mx', mx); }); } catch (e) { } return r; }; }
(function () { const s = document.createElement('style'); s.textContent = '.v136-hd .v138-mx{background:#b45309!important;color:#fff!important;border-color:#f59e0b!important;font-weight:bold;padding:0 6px;}'; document.head.appendChild(s); })();

/* ======================= 101a：梳子壩斜坡翼牆水平寬 → 由 ③ 壩翼控制 ======================= */
// 引擎壩翼開啟時，「左／右斜坡翼牆水平寬」固定用原圖預設（不再影響壩身、標準圖、數量），翼的斜坡改由 ③ 溢洪口側坡 s1／r1 控制
const V138_LOCK = { comb: ['p_W_slope_L', 'p_W_slope_R'] };
function v138Locked(st, k) { try { return !!(st && V138_LOCK[st.sty] && V138_LOCK[st.sty].includes(k) && v114On(st)); } catch (e) { return false; } }
function v138Unlock(st) {   // 回傳是否有改
  if (!st || !V138_LOCK[st.sty] || !st.sp) return false; let ch = false;
  try { if (!v114On(st)) return false; } catch (e) { return false; }
  V138_LOCK[st.sty].forEach(k => { if (st.sp[k] !== undefined) { st.sp = Object.assign({}, st.sp); delete st.sp[k]; ch = true; } });
  return ch;
}
{ const _y = sltSync; sltSync = function (st) { try { v138Unlock(st); } catch (e) { } return _y.apply(this, arguments); }; }
{ const _d = v115IsDead; v115IsDead = function (st, k) { if (v138Locked(st, k)) return true; return _d.apply(this, arguments); }; }
{ const _w = v115Why; v115Why = function (st, k) { if (v138Locked(st, k)) return '原工具的翼已改由「③ 左右壩翼（同防砂壩）」控制：斜坡用 ③ 的溢洪口側坡 1:s1、翼長用 r1／r2'; return _w.apply(this, arguments); }; }
{ const _s = sltSet; sltSet = function (k) { const st = state.structs[state.structSel]; if (v138Locked(st, k)) { updateStatus('🔒 引擎壩翼開啟中：斜坡翼牆水平寬改由「③ 左右壩翼」控制（關掉 ③ 的「改用防砂壩壩翼」才可改）。'); try { stRenderUI(); } catch (e) { } return; } return _s.apply(this, arguments); }; }
{ const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments);
    try { const ch = (state.structs || []).filter(st => st.type === 'sill' && v138Unlock(st)); if (ch.length) { ch.forEach(st => { st._it = 0; }); ST_SIG = ''; rebuildAlignmentAndSections(); setTimeout(() => updateStatus(`🔁 v13.8：${ch.map(s => s.name).join('、')} 的斜坡翼牆水平寬改由 ③ 壩翼控制（回到原圖預設），數量可能小變。`), 0); } } catch (e) { console.warn('v138 load', e); }
    return r; }; }

/* ======================= 100：特徵線交叉（F1～F5） ======================= */
// F1 交叉清單（點列跳交點）  F2 每個交點各自選高程（平均／較高／較低／先／後／新高程；存 opt.xo）
// F3 修剪過頭段  F4 匯出 CSV＋列入檢核  F5 「允許十字特徵線」關閉時只略過交叉的那一段
V138.xl = []; V138.hx = null;
const V138_XM = { avg: '平均', hi: '較高', lo: '較低', first: '先加入者', last: '後加入者', new: '新高程' };
function v138XKey(a, b, x, y) { const i = Math.min(a.id, b.id), j = Math.max(a.id, b.id); return i + '-' + j + '@' + Math.round(x / 0.5) + ',' + Math.round(y / 0.5); }
function v138TrimL() { const O = v123Opt(); return Number.isFinite(+O.trimL) && +O.trimL > 0 ? +O.trimL : 3; }
function v138PolyPos(L, x, y) {   // 點在原始折線上的位置：{i, t, s（自起點沿線長）, len}
  const P = L.pts; let s = 0, best = null, acc = 0;
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), l2 = l * l || 1e-12, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / l2)), d = Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
    if (!best || d < best.d) best = { i, t, d, s: acc + l * t }; acc += l; }
  return best ? Object.assign(best, { len: acc }) : null;
}
function v138Over(L, x, y) {   // 交點到最近端點的沿線長（封閉線無過頭）
  if (L.closed || L.pts.length < 2) return null; const p = v138PolyPos(L, x, y); if (!p || p.d > 0.05) return null;
  const a = p.s, b = p.len - p.s; return a <= b ? { v: a, end: 0 } : { v: b, end: 1 };
}
v123Before = function () {
  v123Strip(); V123.segs = []; V123.prep = null; V138.xl = [];
  const O = v123Opt(), st = { ok: 0, skip: [], warn: [], ptsAdd: 0, n2: 0, ed: 0, xn: 0, xw: 0, xs: 0 }; V123.stat = st;
  if (!O.on || !V123.brk.length || (state.points || []).length < 3) return;
  const XO = O.xo || {}, dSup = Math.max(0.2, +O.dSup || 2);
  const lines = [];
  V123.brk.forEach((L, li) => {
    if (!L.on) return; if (v123IsBnd(L)) return;
    if (L.pts.length < 2) { st.skip.push(`${L.name}：少於 2 點`); return; }
    if (L.pts.some(q => !Number.isFinite(q.z))) { st.skip.push(`${L.name}：有頂點沒有高程（按「重新取高程」或手動輸入）`); return; }
    const P = L.pts.map(q => ({ x: q.x, y: q.y, z: q.z })); if (L.closed) P.push(Object.assign({}, P[0]));
    lines.push({ li, L, P });
    if (L.type === 'wall') { const W = v123Offset(P, L.wall.side, 0.05).map(p => Object.assign(p, { z: p.z + (+L.wall.dz || 0) })); lines.push({ li, L, P: W, wall: 1 }); }
  });
  lines.forEach(ln => {
    const out = [];
    for (let i = 0; i < ln.P.length - 1; i++) { const a = ln.P[i], b = ln.P[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / dSup)); for (let k = 0; k < n; k++) { const t = k / n; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }); } }
    out.push(ln.P[ln.P.length - 1]); ln.P = out.filter((p, i) => i === 0 || Math.hypot(p.x - out[i - 1].x, p.y - out[i - 1].y) > 1e-3);
  });
  const segXi = (a, b, c, d) => { const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null; const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den, e = 1e-7; return t > -e && t < 1 + e && u > -e && u < 1 + e ? { t: Math.min(1, Math.max(0, t)), u: Math.min(1, Math.max(0, u)) } : null; };
  const setV = (P, x, y, z) => {   // 交點加頂點（已有頂點就改高程）
    for (let i = 0; i < P.length; i++) if (Math.hypot(P[i].x - x, P[i].y - y) < 1e-6) { P[i].z = z; return; }
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1e-12, t = ((x - a.x) * dx + (y - a.y) * dy) / l2; if (t <= 0 || t >= 1) continue; if (Math.hypot(a.x + dx * t - x, a.y + dy * t - y) < 1e-6) { P.splice(i + 1, 0, { x, y, z }); return; } }
  };
  const keep = [];
  lines.forEach(ln => {
    const hits = [], done = new Set();
    for (const kp of keep) {
      if (kp.li === ln.li) continue;
      for (let i = 0; i < ln.P.length - 1; i++) for (let j = 0; j < kp.P.length - 1; j++) {
        const X = segXi(ln.P[i], ln.P[i + 1], kp.P[j], kp.P[j + 1]); if (!X) continue;
        const a = ln.P[i], b = ln.P[i + 1], x = a.x + (b.x - a.x) * X.t, y = a.y + (b.y - a.y) * X.t, dk = keep.indexOf(kp) + ':' + Math.round(x * 1000) + ',' + Math.round(y * 1000);
        if (done.has(dk)) continue; done.add(dk);
        const c = kp.P[j], d = kp.P[j + 1]; hits.push({ i, kp, x, y, zn: a.z + (b.z - a.z) * X.t, zk: c.z + (d.z - c.z) * X.u });
      }
    }
    const rec = (h, extra) => { if (ln.wall || h.kp.wall) return; const key = v138XKey(ln.L, h.kp.L, h.x, h.y); if (V138.xl.some(e => e.key === key)) return; V138.xl.push(Object.assign({ key, A: h.kp.L, B: ln.L, x: h.x, y: h.y, za: h.zk, zb: h.zn, dz: Math.abs(h.zn - h.zk) }, extra)); };
    if (!O.cross && hits.length) {   // F5：只略過交叉的那幾段
      const bad = new Set(hits.map(h => h.i)), pcs = []; let cur = [ln.P[0]];
      for (let i = 0; i < ln.P.length - 1; i++) { if (bad.has(i)) { if (cur.length >= 2) pcs.push(cur); cur = [ln.P[i + 1]]; } else cur.push(ln.P[i + 1]); }
      if (cur.length >= 2) pcs.push(cur);
      pcs.forEach(P => keep.push({ li: ln.li, L: ln.L, P, wall: ln.wall }));
      if (!ln.wall) { st.xs += bad.size; st.warn.push(`${ln.L.name}：與其他特徵線交叉，只略過交叉的 ${bad.size} 段（「允許十字特徵線」已關），其餘 ${pcs.length} 段照常套用`); }
      hits.forEach(h => rec(h, { skip: true, z: null, m: 'skip' }));
      return;
    }
    hits.forEach(h => {
      const key = v138XKey(ln.L, h.kp.L, h.x, h.y), o = XO[key], m = o && V138_XM[o.m] ? o.m : (O.xz || 'avg');
      let z = m === 'first' ? h.zk : m === 'last' ? h.zn : m === 'hi' ? Math.max(h.zn, h.zk) : m === 'lo' ? Math.min(h.zn, h.zk) : (h.zn + h.zk) / 2;
      if (m === 'new' && o && Number.isFinite(+o.z)) z = +o.z;
      setV(ln.P, h.x, h.y, z); setV(h.kp.P, h.x, h.y, z);
      rec(h, { z, m, user: !!(o && V138_XM[o.m]) });
    });
    keep.push(ln);
  });
  V138.xl.forEach(e => { e.oa = v138Over(e.A, e.x, e.y); e.ob = v138Over(e.B, e.x, e.y); if (!e.skip) { st.xn++; if (e.dz > 0.05) st.xw++; } });
  // 頂點對應到測點（1 cm 內共用）或新增 brk 點
  const grid = new Map(), G = 0.5, gk = (x, y) => Math.floor(x / G) + ':' + Math.floor(y / G);
  state.points.forEach((p, i) => { const k = gk(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  const find = (x, y, r) => { const gx = Math.floor(x / G), gy = Math.floor(y / G); let best = -1, bd = r; for (let ix = gx - 1; ix <= gx + 1; ix++) for (let iy = gy - 1; iy <= gy + 1; iy++) { const A = grid.get(ix + ':' + iy); if (!A) continue; for (const i of A) { const p = state.points[i], d = Math.hypot(p.x - x, p.y - y); if (d <= bd) { bd = d; best = i; } } } return best; };
  const used = new Set();
  keep.forEach(ln => {
    const idx = ln.P.map((q, k) => {
      const end = k === 0 || k === ln.P.length - 1;
      let i = find(q.x, q.y, end ? 0.01 : 0.05);
      if (i < 0) { i = state.points.length; state.points.push({ id: '', x: q.x, y: q.y, z: +q.z.toFixed(3), code: 'BRK', brk: 1 }); const g = gk(q.x, q.y); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(i); st.ptsAdd++; }
      else if (state.points[i].brk) state.points[i].z = +q.z.toFixed(3);
      return i;
    });
    for (let k = 0; k < idx.length - 1; k++) if (idx[k] !== idx[k + 1]) V123.segs.push([idx[k], idx[k + 1]]);
    if (!used.has(ln.li)) { used.add(ln.li); st.ok++; }
  });
};

// ---- 操作 ----
function v138XSet(key, m, z) {
  const O = v123Opt(); pushUndoSnapshot(); O.xo = Object.assign({}, O.xo || {});
  if (!m || m === 'def') delete O.xo[key]; else { const e = V138.xl.find(q => q.key === key); O.xo[key] = { m, z: m === 'new' ? (Number.isFinite(+z) ? +(+z).toFixed(3) : (e ? +((e.za + e.zb) / 2).toFixed(3) : 0)) : undefined }; }
  V138.hx = key; v123Rebuild();
}
function v138XGo(key) {
  const e = V138.xl.find(q => q.key === key); if (!e) return; V138.hx = key;
  try { if (state.viewMode !== '2D') setViewMode('2D'); focusWorldPos(e.x, e.y); } catch (er) { }
  try { v123UI(); } catch (er) { } requestRedraw();
  updateStatus(`交點 ${e.A.name} × ${e.B.name}：${e.A.name} ${e.za.toFixed(3)}、${e.B.name} ${e.zb.toFixed(3)}（高差 ${e.dz.toFixed(3)} m）${e.skip ? '，此處交叉段已略過' : `，採 ${V138_XM[e.m] || e.m} ${(+e.z).toFixed(3)}`}。`);
}
function v138TrimLine(L, x, y, lim) {   // 修剪 L 在交點外、長度 ≤ lim 的那一端；回傳剪掉的長度
  const ov = v138Over(L, x, y); if (!ov || ov.v < 0.01 || ov.v > lim + 1e-9) return 0;
  const p = v138PolyPos(L, x, y), a = L.pts[p.i], b = L.pts[p.i + 1], zi = Number.isFinite(a.z) && Number.isFinite(b.z) ? +(a.z + (b.z - a.z) * p.t).toFixed(3) : null;
  const X = { x: +(+x).toFixed(3), y: +(+y).toFixed(3), z0: null, z: zi, zs: zi === null ? '' : (a.zs === 'man' || b.zs === 'man' ? 'man' : (ov.end ? a.zs : b.zs) || 'tin') };
  if (ov.end) { L.pts = L.pts.slice(0, p.i + 1); if (Math.hypot(L.pts[L.pts.length - 1].x - X.x, L.pts[L.pts.length - 1].y - X.y) > 1e-3) L.pts.push(X); }
  else { L.pts = L.pts.slice(p.i + 1); if (Math.hypot(L.pts[0].x - X.x, L.pts[0].y - X.y) > 1e-3) L.pts.unshift(X); }
  return ov.v;
}
function v138Trim(key) {   // key 省略＝全部可修剪的交點
  const lim = v138TrimL(), E = key ? V138.xl.filter(e => e.key === key) : V138.xl.filter(e => (e.oa && e.oa.v >= 0.01 && e.oa.v <= lim) || (e.ob && e.ob.v >= 0.01 && e.ob.v <= lim));
  if (!E.length) { updateStatus(`沒有過頭 ≤ ${lim} m 的線段可修剪。`); return; }
  pushUndoSnapshot(); let n = 0, s = 0;
  E.forEach(e => { [e.A, e.B].forEach(L => { const v = v138TrimLine(L, e.x, e.y, lim); if (v) { n++; s += v; } }); });
  v123Rebuild(); updateStatus(n ? `已修剪 ${n} 處過頭段，共 ${s.toFixed(2)} m（Ctrl＋Z 復原）。` : `沒有過頭 ≤ ${lim} m 的線段可修剪。`);
}
function v138XCsv() {
  const q = s => '"' + String(s).replace(/"/g, '""') + '"', f = (v, k) => Number.isFinite(+v) ? (+v).toFixed(k) : '';
  const L = [['#', '特徵線A（先加入）', '特徵線B（後加入）', 'X', 'Y', 'A 高程', 'B 高程', '高差', '採用方式', '採用高程', 'A 過頭(m)', 'B 過頭(m)', '備註'].map(q).join(',')];
  V138.xl.forEach((e, i) => L.push([i + 1, e.A.name, e.B.name, f(e.x, 3), f(e.y, 3), f(e.za, 3), f(e.zb, 3), f(e.dz, 3), e.skip ? '略過交叉段' : (V138_XM[e.m] || e.m), e.skip ? '' : f(e.z, 3), e.oa ? f(e.oa.v, 2) : '', e.ob ? f(e.ob.v, 2) : '', e.dz > 0.05 ? '高差 >5 cm' : ''].map(q).join(',')));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.join('\r\n')], { type: 'text/csv' })); a.download = '特徵線交叉清單.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  updateStatus(`已匯出特徵線交叉清單 ${V138.xl.length} 筆。`);
}
function v138Set(k, v) { const O = v123Opt(); pushUndoSnapshot(); if (k === 'trimL') O.trimL = Math.max(0.1, +v || 3); v123UI(); }
// ---- 卡片內交叉清單 ----
function v138XHTML() {
  const S = V123.stat || {}, E = V138.xl, esc = s => (typeof escAttr === 'function' ? escAttr(s) : String(s)), lim = v138TrimL();
  if (!E.length) return `<div id="v138x" style="font-size:10.5px;color:var(--text-muted);">交叉清單：目前沒有特徵線互相交叉。</div>`;
  const nTrim = E.filter(e => (e.oa && e.oa.v >= 0.01 && e.oa.v <= lim) || (e.ob && e.ob.v >= 0.01 && e.ob.v <= lim)).length;
  const ov = (o, nm) => o && o.v >= 0.01 && o.v <= lim ? `<span style="color:#fbbf24;" title="${esc(nm)} 在交點外還有 ${o.v.toFixed(2)} m 就結束（${o.end ? '終點' : '起點'}端），可能是畫過頭">${o.v.toFixed(1)}</span>` : '';
  const rows = E.map((e, i) => {
    const lo = e.za <= e.zb ? 'a' : 'b', cA = e.dz > 0.005 ? (lo === 'a' ? '#f87171' : '#60a5fa') : '', cB = e.dz > 0.005 ? (lo === 'b' ? '#f87171' : '#60a5fa') : '', sel = V138.hx === e.key;
    const opts = ['def'].concat(Object.keys(V138_XM)).map(k => `<option value="${k}"${(k === 'def' ? !e.user : (e.user && e.m === k)) ? ' selected' : ''}>${k === 'def' ? `預設（${V138_XM[v123Opt().xz] || '平均'}）` : V138_XM[k]}</option>`).join('');
    return `<tr style="${sel ? 'background:rgba(251,146,60,.2);' : ''}${e.dz > 0.05 && !e.skip ? 'outline:1px solid rgba(248,113,113,.5);' : ''}">
      <td><a href="#" onclick="v138XGo('${e.key}');return false;" style="color:var(--cad-amber);" title="跳到交點">${i + 1}</a></td>
      <td style="white-space:nowrap;"><a href="#" onclick="v138XGo('${e.key}');return false;" style="color:inherit;">${esc(e.A.name)} × ${esc(e.B.name)}</a></td>
      <td style="color:${cA};text-align:right;">${e.za.toFixed(2)}</td><td style="color:${cB};text-align:right;">${e.zb.toFixed(2)}</td>
      <td style="text-align:right;${e.dz > 0.05 ? 'color:#f87171;font-weight:bold;' : ''}">${e.dz > 0.05 ? '⚠' : ''}${e.dz.toFixed(2)}</td>
      <td>${e.skip ? '<span style="color:var(--text-muted);">略過</span>' : `<select class="input-select" style="font-size:10px;max-width:92px;" onchange="v138XSet('${e.key}',this.value)">${opts}</select>${e.m === 'new' ? `<input class="input-num" type="number" step="0.01" style="width:60px;" value="${(+e.z).toFixed(3)}" onchange="v138XSet('${e.key}','new',this.value)">` : `<span style="margin-left:2px;">${(+e.z).toFixed(2)}</span>`}`}</td>
      <td style="white-space:nowrap;">${ov(e.oa, e.A.name)}${e.oa && e.ob && ov(e.oa) && ov(e.ob) ? '／' : ''}${ov(e.ob, e.B.name)}${ov(e.oa) || ov(e.ob) ? `<button class="btn" style="padding:0 3px;margin-left:2px;" title="剪掉交點外的過頭段" onclick="v138Trim('${e.key}')">✂</button>` : ''}</td></tr>`;
  }).join('');
  return `<div id="v138x" style="border-top:1px solid var(--border-color,#334155);padding-top:4px;margin-top:2px;">
    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;font-weight:600;">交叉清單 <span style="font-weight:normal;font-size:10.5px;">${E.length} 處${S.xw ? `，<b style="color:#f87171;">⚠ ${S.xw} 處高差 >5 cm</b>（請逐一確認採用高程）` : ''}${S.xs ? `，略過交叉段 ${S.xs} 段` : ''}</span>
      <span style="margin-left:auto;display:flex;gap:3px;"><button class="btn" style="padding:0 5px;" onclick="v138XCsv()" title="匯出交叉清單 CSV">⇩ CSV</button><button class="btn" style="padding:0 5px;" onclick="v138Trim()"${nTrim ? '' : ' disabled'} title="把所有過頭 ≤ 修剪長度的線段剪到交點">✂ 全部修剪${nTrim ? `（${nTrim}）` : ''}</button></span></div>
    <div style="display:flex;gap:4px;align-items:center;font-size:10.5px;color:var(--text-muted);">點列跳到交點；高程<span style="color:#f87171;">紅＝較低</span>、<span style="color:#60a5fa;">藍＝較高</span>；過頭 ≤ <input class="input-num" type="number" step="0.5" style="width:40px;" value="${lim}" onchange="v138Set('trimL',this.value)"> m 標黃可修剪</div>
    <div style="max-height:190px;overflow:auto;"><table style="width:100%;font-size:10.5px;border-collapse:collapse;"><tr><th>#</th><th style="text-align:left;">A × B</th><th>A 高</th><th>B 高</th><th>高差</th><th style="text-align:left;">採用</th><th>過頭</th></tr>${rows}</table></div></div>`;
}
{ const _u = v123UI; v123UI = function () { const r = _u.apply(this, arguments);
    try { const box = document.getElementById('v123card'); if (box && V123.brk.length) { const old = box.querySelector('#v138x'); if (old) old.remove(); const hd = [...box.querySelectorAll('div')].find(d => d.textContent.trim() === '地形編輯'); const h = v138XHTML(); if (hd) hd.insertAdjacentHTML('beforebegin', h); else box.insertAdjacentHTML('beforeend', h); } } catch (e) { console.error('v138 ui', e); }
    return r; }; }
// ---- 平面：交點標記 ----
{ const _d = v123DrawPlan; v123DrawPlan = function () { const r = _d.apply(this, arguments);
    try { if (!V138.xl.length || !v123Opt().on) return r; ctx.save();
      V138.xl.forEach(e => { const p = worldToScreen2D(e.x, e.y), sel = V138.hx === e.key, w = e.dz > 0.05 && !e.skip;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - 5); ctx.lineTo(p.x + 5, p.y); ctx.lineTo(p.x, p.y + 5); ctx.lineTo(p.x - 5, p.y); ctx.closePath();
        ctx.fillStyle = e.skip ? '#64748b' : (w ? '#ef4444' : '#fde047'); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a'; ctx.stroke();
        if (sel) { ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.lineWidth = 2.5; ctx.strokeStyle = '#f97316'; ctx.stroke(); ctx.font = '11px "Noto Sans TC"'; ctx.fillStyle = '#fde68a'; ctx.fillText(`${e.A.name}×${e.B.name}  ${e.skip ? '略過' : (+e.z).toFixed(2)}`, p.x + 13, p.y - 8); } });
      ctx.restore(); } catch (e) { console.error('v138 plan', e); }
    return r; }; }
// ---- 檢核清單 ----
{ const _ck = chkCollect; chkCollect = function () { const out = _ck.apply(this, arguments);
    try { const go = e => ({ view: '2D', tab: 'tab-tin', card: 'v123card', sel: () => v138XGo(e.key) });
      V138.xl.forEach(e => { if (e.skip) out.push({ sev: 'info', cat: '特徵線', obj: `${e.A.name} × ${e.B.name}`, msg: '交叉（「允許十字特徵線」已關），交叉段未套用', go: go(e) });
        else if (e.dz > 0.05 && !e.user) out.push({ sev: 'warn', cat: '特徵線', obj: `${e.A.name} × ${e.B.name}`, msg: `交點高差 ${e.dz.toFixed(2)} m（${e.za.toFixed(2)}／${e.zb.toFixed(2)}），目前採${V138_XM[e.m] || '平均'} ${(+e.z).toFixed(2)}；請在交叉清單確認`, go: go(e) }); });
    } catch (e) { } return out; }; }

/* ======================= 101b：梳子壩翼牆段下游面 1:S_wdn ======================= */
// 引擎壩翼開啟時，壩身數量只留溢流段（翼由 ③ 防砂壩引擎計），翼牆段加厚不重複計入
try { if (V114 && V114.W && V114.W.comb) V114.W.comb.z = Object.assign({}, V114.W.comb.z || {}, { p_wdn_on: '0' }); } catch (e) { }
