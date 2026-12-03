/* ============================================================================
   v10.1 整合版（v101mod.js，接在 v100mod 後）
   一、彈出選單定位（67 號）：座標扣 zoom、量實際尺寸、碰底往上翻、超高捲動
   ============================================================================ */
/* 共用：把 position:fixed（可能帶 CSS zoom）的彈出放在錨點旁，永遠留在視窗內。
   mode：'right'＝錨點右側、上緣對齊；'below-right'＝錨點下方、右緣對齊；'below'＝下方左對齊 */
function v101Zoom(el) { const z = parseFloat(getComputedStyle(el).zoom); return Number.isFinite(z) && z > 0 ? z : 1; }
function v101Place(el, r, mode) {
  if (!el) return;
  r = r || { left: 60, right: 60, top: 200, bottom: 240 };
  const z = v101Zoom(el), vw = window.innerWidth, vh = window.innerHeight, pad = 6;
  const sb = document.querySelector('.status-bar, #statusBar'); const bot = sb ? Math.min(vh, sb.getBoundingClientRect().top || vh) : vh;
  el.style.maxHeight = Math.max(80, (bot - 2 * pad)) / z + 'px';
  el.style.top = '0px'; el.style.left = '0px';
  const b = el.getBoundingClientRect(), w = b.width, h = b.height;
  let L, T;
  if (mode === 'right') { L = r.right + pad; T = r.top - 8; if (L + w > vw - pad) L = Math.max(pad, r.left - w - pad); }
  else if (mode === 'below') { L = r.left; T = r.bottom + 4; }
  else { L = r.right - w; T = r.bottom + 4; }
  if (T + h > bot - pad) { const up = (mode === 'right' ? r.bottom + 8 : r.top - 4) - h; T = up >= pad ? up : bot - pad - h; }
  T = Math.max(pad, T); L = Math.max(pad, Math.min(L, vw - w - pad));
  el.style.left = L / z + 'px'; el.style.top = T / z + 'px';
}

/* ============================================================================
   二、既有物（68 號）：DXF 依圖層「同圖層且線相連」成組＝一座；存真實輪廓 q.ol
   ・q.ol＝[[ [樁號, 偏距], … ], …]（偏距左負右正，同 q.pr）；跟中心線走、反向時一起翻
   ・平面：輪廓＋淡斜線；橫斷面：斷面線與輪廓求交（沒穿過就不畫）；起迄、左右寬由輪廓算
   ・游標移過去先黃色預覽整組線＋顯示圖層；Shift＋點＝加進上一座，Ctrl＋點＝從上一座移除
   ・依圖層批次：先依相連分群，一群一座；「👁」把整層亮起來並縮放過去
   ・入口：平面圖上方工具列「既有物」；清單卡片搬到「平面」分頁
   ============================================================================ */
var V101X = { tol: 0.3, hov: null, hovKey: null, hovLayer: '', mk: { sh: false, ct: false }, lit: null, lastIdx: -1 };
window.addEventListener('mousedown', e => { V101X.mk = { sh: e.shiftKey, ct: e.ctrlKey || e.metaKey }; }, true);
function v101BB(pl) { if (pl._bb) return pl._bb; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; (pl.pts || []).forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }); return (pl._bb = [x0, y0, x1, y1]); }
function v101Touch(a, b, tol) {   // a 的端點落在 b 的任一線段上（或反之）＝相連
  const A = v101BB(a), B = v101BB(b); if (A[0] > B[2] + tol || B[0] > A[2] + tol || A[1] > B[3] + tol || B[1] > A[3] + tol) return false;
  const ends = P => { const p = P.pts; return p.length ? [p[0], p[p.length - 1]] : []; };
  const onPl = (q, pl) => { const P = pl.pts; if (P.length === 1) return Math.hypot(P[0].x - q.x, P[0].y - q.y) <= tol; for (let i = 0; i + 1 < P.length; i++) { const u = P[i], v = P[i + 1], dx = v.x - u.x, dy = v.y - u.y, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((q.x - u.x) * dx + (q.y - u.y) * dy) / L2)) : 0; if (Math.hypot(u.x + t * dx - q.x, u.y + t * dy - q.y) <= tol) return true; } return false; };
  return ends(a).some(q => onPl(q, b)) || ends(b).some(q => onPl(q, a));
}
function v101Group(pl, max) {   // 同圖層、相連（容許 0.3 m）的整組線；同一個圖塊實體展開的線也算一組
  if (!pl) return []; max = max || 400;
  const L = pl.layer || '0', C = (state.rawCadPolys || []).filter(p => (p.layer || '0') === L && p.pts && p.pts.length);
  const G = [pl], seen = new Set([pl]); let k = 0;
  while (k < G.length && G.length < max) { const a = G[k++]; C.forEach(b => { if (!seen.has(b) && G.length < max && ((a.ins && a.ins === b.ins) || v101Touch(a, b, V101X.tol))) { seen.add(b); G.push(b); } }); }
  return G;
}
function v101Groups(layer) {   // 整個圖層依相連分群
  const C = (state.rawCadPolys || []).filter(p => (p.layer || '0') === layer && p.pts && p.pts.length >= 2), done = new Set(), out = [];
  C.forEach(p => { if (done.has(p)) return; const g = v101Group(p, 2000); g.forEach(x => done.add(x)); out.push(g); });
  return out;
}
function v101SoPts(pl) {   // 一條線 → [[s,o],…]（每 ≤1 m 一點；不在中心線範圍內的點略過）
  const P = (pl.pts || []).map(p => [p.x, p.y]), out = [], al = state.alignment || {};
  const add = (x, y) => { const pr = projectWorldPointToAlignment(x, y); if (!pr || pr.dist > 80) return; const g = getPointAndNormalAtStation(pr.sta); if (!g) return; if (pr.sta < al.startSta - 0.01 || pr.sta > al.endSta + 0.01) return; out.push([+pr.sta.toFixed(3), +(-((x - g.x) * g.nx + (y - g.y) * g.ny)).toFixed(3)]); };
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1)); for (let k = 0; k < n; k++) add(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); }
  if (P.length) add(P[P.length - 1][0], P[P.length - 1][1]); return out;
}
function v101OlExt(q) { let s0 = Infinity, s1 = -Infinity, o0 = Infinity, o1 = -Infinity; (q.ol || []).forEach(L => L.forEach(([s, o]) => { s0 = Math.min(s0, s); s1 = Math.max(s1, s); o0 = Math.min(o0, o); o1 = Math.max(o1, o); })); return { s0, s1, o0, o1 }; }
function v101OlFit(q) {   // 起迄樁號、左右寬由輪廓算出
  const E = v101OlExt(q); if (!Number.isFinite(E.s0)) return q;
  const r2 = v => +v.toFixed(2); q.s0 = r2(E.s0); q.s1 = r2(Math.max(E.s1, E.s0 + 0.05));
  if (q.kind === 'dam' || q.kind === 'road') { q.side = 'C'; q.wL = r2(Math.max(0, -E.o0)); q.wR = r2(Math.max(0, E.o1)); q.w = r2(Math.max(0.05, E.s1 - E.s0)); }
  else if (q.kind === 'culv') { q.s0 = q.s1 = r2((E.s0 + E.s1) / 2); q.side = (E.o0 + E.o1) / 2 < 0 ? 'L' : 'R'; q.d = r2(E.o0 * E.o1 < 0 ? 0 : Math.min(Math.abs(E.o0), Math.abs(E.o1))); }
  return q;
}
function v101OlCut(q, s) {   // 斷面樁號 s 與輪廓的交點偏距範圍
  let lo = Infinity, hi = -Infinity;
  (q.ol || []).forEach(L => { for (let i = 0; i + 1 < L.length; i++) { const [sa, oa] = L[i], [sb, ob] = L[i + 1]; if ((sa - s) * (sb - s) > 0) continue; if (Math.abs(sb - sa) < 1e-9) { lo = Math.min(lo, oa, ob); hi = Math.max(hi, oa, ob); continue; } const o = oa + (ob - oa) * (s - sa) / (sb - sa); lo = Math.min(lo, o); hi = Math.max(hi, o); } });
  return Number.isFinite(lo) && hi - lo > 0.02 ? [lo, hi] : null;
}
{ const _o = v90ExOff; v90ExOff = function (q, s) { if (q && q.ol && q.ol.length && (q.kind === 'dam' || q.kind === 'culv') && Number.isFinite(s)) { const c = v101OlCut(q, s); if (c) return c; } return _o.apply(this, arguments); }; }
{ const _p = v90ExPoly; v90ExPoly = function (sec, q) { if (q && q.ol && q.ol.length && (q.kind === 'dam' || q.kind === 'culv') && !v101OlCut(q, sec.sta)) return null; return _p.apply(this, arguments); }; }
{ const _e = v93ExPlan; v93ExPlan = function (q) { if (q && q.ol && q.ol.length) return null; return _e.apply(this, arguments); }; }   // 有輪廓的改由下面畫
function v101OlWorld(L) { const out = []; L.forEach(([s, o]) => { const g = getPointAndNormalAtStation(s); if (g) out.push([g.x - g.nx * o, g.y - g.ny * o]); }); return out; }
function v101Hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; p.forEach(q => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }); p.slice().reverse().forEach(q => { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }); return lo.slice(0, -1).concat(up.slice(0, -1)); }
function v101ExGeo(q) {   // 有輪廓的既有物：世界座標線、外框、斜線、標註位置
  const lines = (q.ol || []).map(v101OlWorld).filter(L => L.length >= 2); if (!lines.length) return null;
  const all = [].concat(...lines), hull = v101Hull(all); let cx = 0, cy = 0; all.forEach(p => { cx += p[0]; cy += p[1]; }); cx /= all.length; cy /= all.length;
  const E = v101OlExt(q), sm = (E.s0 + E.s1) / 2, g = getPointAndNormalAtStation(sm), g2 = getPointAndNormalAtStation(sm + 0.5);
  const sp = Math.max(0.4, Math.min(1.5, Math.sqrt(Math.abs(v101Area(hull))) / 12));
  return { lines, hull, hatch: hull.length >= 3 ? v90Hatch(hull, sp, 45) : [], lab: [cx, cy], dir: g && g2 ? [g2.x - g.x, g2.y - g.y] : [1, 0] };
}
function v101Area(P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; a += p[0] * r[1] - r[0] * p[1]; } return a / 2; }
if (typeof rvDrawPlan === 'function') {
  const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try {
      if (state.viewMode !== '2D' || (typeof ST_NOPK !== 'undefined' && ST_NOPK)) return;
      const S = p => worldToScreen2D(p[0], p[1]);
      (state.exo || []).forEach((q, i) => { if (!q.ol || !q.ol.length) return; const G = v101ExGeo(q); if (!G) return; const sel = i === (typeof V90X_SEL !== 'undefined' ? V90X_SEL : -1);
        ctx.save(); ctx.strokeStyle = V93_EXCOL; ctx.globalAlpha = 0.35; ctx.lineWidth = 0.8; G.hatch.forEach(([a, b]) => { const A = S(a), B = S(b); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); });
        ctx.globalAlpha = 1; ctx.lineWidth = sel ? 2.4 : 1.4; G.lines.forEach(L => { ctx.beginPath(); L.forEach((p, k) => { const s = S(p); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
        const s = S(G.lab), d0 = S([0, 0]), d1 = S(G.dir); ctx.translate(s.x, s.y); ctx.rotate(v93Ang(d1.x - d0.x, d1.y - d0.y)); ctx.fillStyle = V93_EXCOL; ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(v93ExTxt(q), 0, 0); ctx.restore(); });
      // 依圖層「👁」亮起來
      if (V101X.lit && V101X.lit.length) { ctx.save(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; V101X.lit.forEach(pl => { ctx.beginPath(); pl.pts.forEach((p, k) => { const s = worldToScreen2D(p.x, p.y); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); }); ctx.restore(); }
    } catch (e) { console.error('v101ExPlan', e); }
  };
}
if (typeof rvDxfPlan === 'function') {
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try { if (D._v101ex) return; D._v101ex = true;
      (state.exo || []).forEach(q => { if (!q.ol || !q.ol.length) return; const G = v101ExGeo(q); if (!G) return;
        G.lines.forEach(L => D.poly(L, 'EXIST_PLAN', 8, 0, false)); G.hatch.forEach(([a, b]) => D.poly([a, b], 'EXIST_PLAN_HATCH', 9, 0, false));
        D.text(G.lab[0], G.lab[1], 0.9, v93ExTxt(q), 'EXIST_TEXT', 8, { align: 'c', valign: 'm', rot: v93Ang(G.dir[0], G.dir[1]) * 180 / Math.PI }); });
    } catch (e) { console.error('v101ExDxf', e); }
  };
}
if (typeof v90Reverse === 'function') { const _vr = v90Reverse; v90Reverse = function () { const al = state.alignment, S = al ? +al.startSta + +al.endSta : 0; const ok = _vr.apply(this, arguments); if (ok) (state.exo || []).forEach(q => { if (Array.isArray(q.ol)) q.ol = q.ol.map(L => L.map(([s, o]) => [+(S - s).toFixed(3), -o])); }); return ok; }; }
/* 由一組 DXF 線建立既有物 */
function v101XFromGroup(kind, G) {
  const src = [...new Set(G.map(p => p.layer || '0'))].join('、'), K = V90P.exK[kind];
  if (kind === 'dam' || kind === 'culv') {
    const ol = G.map(v101SoPts).filter(L => L.length >= 2); if (!ol.length) return { err: '這組線不在中心線兩側 80 m 內或超出起迄樁號。' };
    const q = v90ExNorm({ kind, side: kind === 'dam' ? 'C' : 'R', w: K.w, h: K.h, src, ol, ...(kind === 'dam' ? { name: '既有防砂壩' } : {}) });
    v101OlFit(q); return q;
  }
  if (kind === 'road') return v100XFrom('road', G);
  // 擋土牆、水溝：相連的短線合成一條再算逐樁偏距
  const so = [].concat(...G.map(v100XSo)); if (!so.length) return { err: '這組線不在中心線兩側 60 m 內或超出起迄樁號。' };
  const B = v100XBin(so); if (B.length < 2) return { err: '這組線沿中心線方向太短（不到 1 m）。' };
  const r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3), mean = f => B.reduce((a, b) => a + f(b), 0) / B.length;
  const sd = mean(b => b.o) < 0 ? 'L' : 'R', w = K.w, pr = B.map(b => sd === 'L' ? [b.s, r3(b.o - w), r3(b.o)] : [b.s, r3(b.o), r3(b.o + w)]);
  return v90ExNorm({ kind, s0: B[0].s, s1: B[B.length - 1].s, side: sd, d: r2(Math.abs(mean(b => b.o))), w, pr, src });
}
{
  const _ck = dzClick; dzClick = function (w) {
    if (state.activeTool !== 'V100_PICK' || V100X.kind === 'road') return _ck.apply(this, arguments);
    const pl = v100XNear(w); if (!pl) { updateStatus('⚠ 游標附近沒有 DXF 線，請靠近線再點。'); return; }
    const G = v101Group(pl), k = V100X.kind, last = state.exo[V101X.lastIdx];
    if ((V101X.mk.sh || V101X.mk.ct) && last && last.ol) {   // Shift 加、Ctrl 減（作用在上一座）
      pushUndoSnapshot(); const add = V101X.mk.sh, L = v101SoPts(pl);
      if (add) { if (L.length >= 2) last.ol.push(L); }
      else { const key = JSON.stringify(L[0] || []); const i = last.ol.findIndex(x => JSON.stringify(x[0]) === key); if (i >= 0) last.ol.splice(i, 1); else last.ol.pop(); }
      if (!last.ol.length) { state.exo.splice(V101X.lastIdx, 1); V101X.lastIdx = -1; } else v101OlFit(last);
      rebuildAlignmentAndSections(); v90PvUI(true); requestRedraw(); updateStatus(add ? `➕ 已把一條線加進「${last.name}」（共 ${last.ol.length} 條）。` : `➖ 已從上一座移除一條線。`); return;
    }
    const q = v101XFromGroup(k, G); if (!q || q.err) { updateStatus('⚠ ' + ((q && q.err) || '無法指認。')); return; }
    v100XPush([q]); V101X.lastIdx = state.exo.length - 1;
    updateStatus(`✅ 已指認${q.name}：${formatStation(v90Lo(q))}～${formatStation(v90Hi(q))}（圖層「${q.src}」，${G.length} 條相連的線）。Shift＋點＝加一條、Ctrl＋點＝減一條；右鍵或 Esc 結束。`);
  };
}
/* 游標預覽：同圖層、相連的整組線亮黃色＋圖層名稱 */
if (typeof dzOvDraw === 'function') {
  const _od = dzOvDraw; dzOvDraw = function (oc) {
    _od.apply(this, arguments);
    try {
      if (state.activeTool !== 'V100_PICK' || !AXOV_LAST) return;
      const w = screenToWorld2D(AXOV_LAST.x, AXOV_LAST.y), pl = v100XNear(w);
      if (!pl) { V101X.hov = null; V101X.hovKey = null; return; }
      if (V101X.hovKey !== pl) { V101X.hovKey = pl; V101X.hov = V100X.kind === 'road' ? [pl] : v101Group(pl); }
      oc.save(); oc.lineJoin = 'round'; oc.lineCap = 'round';   // v10.2：深色外框＋5 px 黃線，等高線密處也看得清楚
      [['rgba(15,23,42,.9)', 8.5, 1], ['#facc15', 5, 1]].forEach(([c, w, a]) => { oc.strokeStyle = c; oc.lineWidth = w; oc.globalAlpha = a;
        V101X.hov.forEach(p => { oc.beginPath(); p.pts.forEach((v, k) => { const s = worldToScreen2D(v.x, v.y); k ? oc.lineTo(s.x, s.y) : oc.moveTo(s.x, s.y); }); oc.stroke(); }); });
      const t = `圖層：${pl.layer || '0'}　${V101X.hov.length} 條相連`; oc.font = 'bold 12px "Noto Sans TC"'; const tw = oc.measureText(t).width;
      oc.fillStyle = 'rgba(15,23,42,.88)'; oc.fillRect(AXOV_LAST.x + 14, AXOV_LAST.y + 10, tw + 12, 20); oc.fillStyle = '#facc15'; oc.textBaseline = 'middle'; oc.fillText(t, AXOV_LAST.x + 20, AXOV_LAST.y + 20); oc.restore();
    } catch (e) { }
  };
}
/* 依圖層批次：先依相連分群，一群一座 */
v100XLayerRun = function (map) {
  if (!map) { map = {}; document.querySelectorAll('#v100XDlg .v100x-ly').forEach(s => { map[s.dataset.l] = s.value; }); }
  try { const mp = JSON.parse(localStorage.getItem('dz_exo_laymap') || '{}'); Object.assign(mp, map); localStorage.setItem('dz_exo_laymap', JSON.stringify(mp)); } catch (e) { }
  const out = [], skip = { n: 0 }, C = state.rawCadPolys || [];
  Object.keys(map).forEach(L => { const k = map[L]; if (!k) return;
    if (k === 'road') { const q = v100XFrom('road', C.filter(p => (p.layer || '0') === L)); if (q && !q.err) out.push(q); else skip.n++; return; }
    v101Groups(L).forEach(G => {
      if (k === 'dam' || k === 'culv') { const so = [].concat(...G.map(v100XSo)); if (!so.length || !(Math.min(...so.map(p => p.o)) < 0 && Math.max(...so.map(p => p.o)) > 0)) { skip.n++; return; } }
      const q = v101XFromGroup(k, G); if (q && !q.err) out.push(q); else skip.n++; }); });
  v100XPush(out); const msg = `已轉成既有物 ${out.length} 筆（同圖層且相連的線合成一筆）${skip.n ? `，略過 ${skip.n} 組（離中心線太遠、太短或沒橫越）` : ''}。`;
  const m = document.getElementById('v100XMsg'); if (m) m.textContent = msg; updateStatus('✅ ' + msg); return out.length;
};
function v101XShowLayer(L) {   // 👁：整層亮起來並縮放過去
  const C = (state.rawCadPolys || []).filter(p => (p.layer || '0') === L); if (!C.length) return;
  if (V101X.litL === L) { V101X.lit = null; V101X.litL = null; requestRedraw(); return; }
  V101X.lit = C; V101X.litL = L; let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; C.forEach(p => { const b = v101BB(p); x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); });
  if (state.viewMode !== '2D') setViewMode('2D');
  try { const cv = document.getElementById('cadCanvas'), W = cv.width / devicePixelRatio, H = cv.height / devicePixelRatio; state.cam2D.cx = (x0 + x1) / 2; state.cam2D.cy = (y0 + y1) / 2; state.cam2D.scale = Math.max(0.05, Math.min(200, 0.8 * Math.min(W / Math.max(1, x1 - x0), H / Math.max(1, y1 - y0)))); } catch (e) { }
  requestRedraw(); updateStatus(`👁 圖層「${L}」共 ${C.length} 條線已亮起來（黃色），再按一次取消。`);
}
{ const _u = v100XLayerUI; v100XLayerUI = function () { const r = _u.apply(this, arguments); try { document.querySelectorAll('#v100XDlg .v100x-ly').forEach(s => { const td = s.parentElement, b = document.createElement('button'); b.className = 'btn'; b.style.cssText = 'padding:0 6px;margin-left:3px;'; b.textContent = '👁'; b.title = '在圖上把這一層亮起來並縮放過去（看圖認層）'; b.onclick = () => v101XShowLayer(s.dataset.l); td.appendChild(b); }); } catch (e) { } return r; }; }
/* 入口：平面圖上方工具列「既有物」小選單；清單卡片搬到「平面」分頁 */
function v101XMenu(btn) {
  let m = document.getElementById('v101XPop'); if (m) { m.remove(); return; }
  m = document.createElement('div'); m.id = 'v101XPop'; m.className = 'v101-pop';
  m.innerHTML = `<div class="v101-ph">🧱 既有物</div><div style="display:flex;flex-direction:column;gap:3px;">${Object.keys(V100X_K).map(k => `<label style="display:flex;gap:4px;align-items:center;cursor:pointer;"><input type="radio" name="v101xk" value="${k}"${k === V100X.kind ? ' checked' : ''} onchange="V100X.kind=this.value;var s=document.getElementById('v100XKind');if(s)s.value=this.value;">${V90P.exK[k].name}</label>`).join('')}</div>
    <div style="display:flex;gap:4px;margin-top:6px;flex-wrap:wrap;"><button class="btn" onclick="document.getElementById('v101XPop').remove();v100XStart()">🖱 點選</button><button class="btn" onclick="document.getElementById('v101XPop').remove();v100XLayerUI()">📚 依圖層</button><button class="btn" onclick="document.getElementById('v101XPop').remove();v101XList()">📋 清單</button></div>
    <div style="font-size:10.5px;color:#64748b;margin-top:4px;max-width:230px;">點選：游標移到 DXF 線上會亮出同圖層、相連的整組線，點一下就是一座；Shift＋點加一條、Ctrl＋點減一條。</div>`;
  document.body.appendChild(m); v101Place(m, btn.getBoundingClientRect(), 'below');
}
document.addEventListener('mousedown', e => { const m = document.getElementById('v101XPop'); if (m && !m.contains(e.target) && !e.target.closest('#v101XBtn')) m.remove(); }, true);
function v101XList() { if (state.viewMode !== '2D') setViewMode('2D'); const t = document.querySelector('.panel-tab[data-tab="tab-align"]'); switchSideTab('tab-align', t); const c = document.getElementById('v101ExCard'); if (c) { c.classList.remove('folded'); V90P_OPEN.ex = true; v90PvUI(true); setTimeout(() => c.scrollIntoView({ block: 'start' }), 50); } }
function v101XBtn() {
  const bar = document.getElementById('v86PlanBar'); if (!bar || document.getElementById('v101XBtn')) return !!bar;
  const b = document.createElement('button'); b.className = 'btn'; b.id = 'v101XBtn'; b.title = '既有物：從 DXF 指認（點選／依圖層）或開清單';
  b.onclick = e => { e.stopPropagation(); v101XMenu(b); };
  if (typeof V83_IC !== 'undefined') V83_IC.exo = '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>';
  if (typeof v83SetBtn === 'function') v83SetBtn(b, 'exo', '既有物'); else b.textContent = '🧱 既有物';
  const rv = document.getElementById('toolAddRev'); if (rv && rv.parentElement === bar) rv.insertAdjacentElement('afterend', b); else bar.appendChild(b);
  b.dataset.v83o = rv && rv.dataset.v83o ? +rv.dataset.v83o + 0.5 : 99;
  return true;
}
function v101ExCard() {   // 「平面」分頁的既有物卡片
  let c = document.getElementById('v101ExCard'); if (c) return c;
  const tab = document.getElementById('tab-align'); if (!tab) return null;
  c = document.createElement('div'); c.className = 'sec-card acc folded'; c.id = 'v101ExCard';
  c.innerHTML = `<div class="sec-title"><span>🧱 既有物</span><span class="sm" id="v101ExN" style="margin-left:auto;font-size:10.5px;color:var(--text-muted);"></span></div><div id="v101ExHost"></div>`;
  tab.appendChild(c);
  c.querySelector('.sec-title').addEventListener('click', e => { if (e.target.closest('button, input, select, a, textarea')) return; clAccToggle(tab, c, e.ctrlKey || e.shiftKey || e.metaKey); });
  return c;
}

/* ============================================================================
   六、路面、基礎補強、生物通道獨立分頁（70 號）
   ・路面＝真分頁 tab-pv（平面）：路面型式（rcrd、gvrd）＋道路邊坡設施＋鋪面區間＋道路規範；資料仍在 state.dns／paves
     （排水分頁只列排水溝；兩分頁共用同一個面板程式，依分頁過濾）
   ・基礎補強、生物通道＝斷面子頁（三視圖），卡片 #tfrCard、#bioCard 接在 tab-earth 最後
   ・既有物卡片搬到「平面」分頁（68 號）；附掛工留護岸；魚道留結構物
   ============================================================================ */
var V101P = { mode: 'dn' };
function v101DnIsPv(d) { return !!(d && typeof DN2 !== 'undefined' && DN2[d.type] && (DN2[d.type].road || DN2[d.type].fac)); }
if (typeof UIM_EG_ICON !== 'undefined') {
  UIM_EG_ICON['基礎補強'] = ['基礎補強', '<path d="M3 20h18"/><path d="M5 20v-5h14v5M5 15l3-8h8l3 8"/><path d="M9 15v5M15 15v5"/>'];
  UIM_EG_ICON['生物通道'] = ['生物通道', '<path d="M4 20l5-8 4 3 7-11"/><circle cx="17" cy="16" r="2"/><path d="M15 19c1-1 3-1 4 0"/>'];
}
// 「＋工項」：新增路面、基礎補強、生物通道；排水只看非路面、護岸不含基礎補強
if (typeof V91W !== 'undefined') {
  const rv = V91W.find(w => w.k === 'rv'); if (rv) rv.has = () => (state.revs || []).length > 0;
  const dn = V91W.find(w => w.k === 'dn'); if (dn) { dn.name = '排水'; }
  const i = V91W.findIndex(w => w.k === 'dn');
  V91W.splice(i + 1, 0, { k: 'pv', name: '路面', tab: 'tab-pv', has: () => (state.dns || []).some(v101DnIsPv) || (state.paves || []).length > 0 });
  const j = V91W.findIndex(w => w.k === 'rv');
  V91W.splice(j + 1, 0, { k: 'tfr', name: '基礎補強', eg: '基礎補強', has: () => (state.tfrs || []).length > 0 }, { k: 'bio', name: '生物通道', eg: '生物通道', has: () => (state.revs || []).some(r => (r.bios || []).length > 0) });
}
// 側欄：路面分頁時把 #dnPanel 搬進來
{ const _s = switchSideTab; switchSideTab = function (id) {
    const r = _s.apply(this, arguments);
    try { const pv = document.getElementById('tab-pv'); if (pv) pv.style.display = id === 'tab-pv' ? 'flex' : 'none';
      if (id === 'tab-pv' || id === 'tab-dn') { const m = id === 'tab-pv' ? 'pv' : 'dn'; const p = document.getElementById('dnPanel'), host = id === 'tab-pv' ? document.getElementById('pvPanel') : document.getElementById('tab-dn');
        if (p && host && (p.parentElement !== host || V101P.mode !== m)) { V101P.mode = m; if (id === 'tab-dn') host.insertBefore(p, host.firstChild); else host.appendChild(p); try { dnPanelUI(); } catch (e) { } }
        v101PvMove(); }
    } catch (e) { console.error('v101 tab', e); }
    return r; }; }
{ const _ui = dnPanelUI; dnPanelUI = function () {
    const D = state.dns || [], cur = D[state.dnSel], other = cur && (V101P.mode === 'pv') !== v101DnIsPv(cur), sv = state.dnSel;
    if (other) state.dnSel = -1;
    try { _ui.apply(this, arguments); } finally { if (other) state.dnSel = sv; }
    try { const box = document.getElementById('dnPanel'); if (!box || !box.firstElementChild) return; const pv = V101P.mode === 'pv';
      const tb = box.querySelector('.sec-card > .pt-table-wrap table'); let shown = 0;
      if (tb) tb.querySelectorAll('tbody tr').forEach(tr => { const m = /state\.dnSel===(\d+)/.exec(tr.getAttribute('onclick') || ''); if (!m) return; const ok = v101DnIsPv(D[+m[1]]) === pv; tr.style.display = ok ? '' : 'none'; if (ok) shown++; });
      if (tb && !shown) tb.closest('.pt-table-wrap').style.display = 'none';
      const hide = (el, h) => { if (el) el.style.display = h ? 'none' : ''; };
      const gA = box.querySelector('button[onclick="dnAdd(\'A\')"]'); hide(gA && gA.parentElement, pv); hide(box.querySelector('#v100DnType') && box.querySelector('#v100DnType').closest('label'), pv);
      hide(box.querySelector('#v87RoadAdd'), !pv); hide(box.querySelector('#v97FacAdd'), !pv);
      const t = box.querySelector('.sec-title span'); if (t) t.textContent = pv ? '🛣 路面／道路邊坡設施' : '🟦 排水溝';
      box.querySelectorAll('.sec-card > div').forEach(el => { if (el.childElementCount === 0 && /^A＝沿中心線一側/.test(el.textContent)) el.textContent = pv ? '路面型式（RC 路面、級配複式斷面路面）沿中心線新增，偏距 0、頂面齊地面；道路邊坡設施（紐澤西護欄、落石防護柵、木排樁擋土牆、木構擋土柵）可沿中心線或畫基線。數量列入「匯出數量表」。' : el.textContent; });
    } catch (e) { console.error('v101 dnUI', e); }
  }; }
// 新增路面或道路設施後自動切到路面分頁；新增排水溝切回排水
{ const _add = dnAdd; dnAdd = function (mode, type) { const n0 = (state.dns || []).length; const r = _add.apply(this, arguments); try { const d = state.dns[state.dns.length - 1]; if (state.dns.length > n0 && d) { const want = v101DnIsPv(d) ? 'tab-pv' : 'tab-dn'; if (uimCurTab() !== want && state.viewMode === '2D') switchSideTab(want, document.querySelector(`.panel-tab[data-tab="${want}"]`)); } } catch (e) { } return r; }; }
// 鋪面區間 → 路面分頁；既有物 → 平面分頁卡片
function v101PvMove() {
  const box = document.getElementById('v90Pv'); if (!box || !box.children.length) return;
  const dets = [...box.children].filter(e => e.tagName === 'DETAILS'); if (dets.length < 2) return;
  const pvH = document.getElementById('pvPanel'); let ph = document.getElementById('v101PvHost');
  if (pvH && !ph) { ph = document.createElement('div'); ph.id = 'v101PvHost'; ph.style.marginTop = '8px'; pvH.parentElement.appendChild(ph); }
  const card = v101ExCard(), eh = document.getElementById('v101ExHost');
  if (ph) { ph.innerHTML = ''; ph.appendChild(dets[0]); }
  if (eh) { eh.innerHTML = ''; dets[1].open = true; dets[1].classList.add('v101-ex'); eh.appendChild(dets[1]); }
  const n = document.getElementById('v101ExN'); if (n) n.textContent = (state.exo || []).length ? `${state.exo.length} 筆` : '';
  if (card && (state.exo || []).length && V90P_OPEN.ex && card.classList.contains('folded') && V101X.wantOpen) { card.classList.remove('folded'); V101X.wantOpen = false; }
}
{ const _u = v90PvUI; v90PvUI = function (force) {
    const act = document.activeElement, hs = [document.getElementById('v101PvHost'), document.getElementById('v101ExHost')];
    if (!force && act && hs.some(h => h && h.contains(act)) && (act.tagName === 'INPUT' || act.tagName === 'SELECT')) return;
    const eb = document.getElementById('v100XBar'); if (eb) eb.remove();   // 讓 v10.0 每次重新插入「從 DXF 指認」列
    const r = _u.apply(this, arguments); try { v101PvMove(); } catch (e) { console.error('v101PvMove', e); } return r; }; }
{ const _p = v100XPush; v100XPush = function () { V101X.wantOpen = true; return _p.apply(this, arguments); }; }
// 檢核「前往」：鋪面區間、路面型式改到路面分頁
if (typeof chkCollect === 'function') { const _ck = chkCollect; chkCollect = function () { const out = _ck.apply(this, arguments); try { out.forEach(c => { if (!c.go || c.go.tab !== 'tab-dn') return; if (c.cat === '鋪面區間') c.go.tab = 'tab-pv'; else { const m = /^(.*)$/.exec(c.obj || ''); const d = (state.dns || []).find(x => x.name === (m && m[1])); if (d && v101DnIsPv(d)) c.go.tab = 'tab-pv'; } }); } catch (e) { } return out; }; }
// 基礎補強、生物通道搬到自己的卡片
function v101Badge(id, n) { const b = document.getElementById(id); if (b) b.textContent = n + ' 處'; }
if (typeof tfrUI === 'function') { const _t = tfrUI; tfrUI = function () { const r = _t.apply(this, arguments); try { const d = document.getElementById('tfrBox'), h = document.getElementById('tfrHost'); if (d && h && d.parentElement !== h) h.appendChild(d); if (d) { const x = d.querySelector('details.rvacc'); if (x && !x.open) { x.open = true; TFR_OPEN = true; } } v101Badge('tfrBadge', (state.tfrs || []).length); } catch (e) { } return r; }; }
if (typeof bioUI === 'function') { const _b = bioUI; bioUI = function () { const r = _b.apply(this, arguments); try { const d = document.getElementById('bioBox'), h = document.getElementById('bioHost'); if (d && h && d.parentElement !== h) h.appendChild(d); if (d) { const x = d.querySelector('details.rvacc'); if (x && !x.open) { x.open = true; BIO_OPEN = true; } }
      const n = (state.revs || []).reduce((a, r) => a + ((r.bios || []).length), 0); v101Badge('bioBadge', n);
      let w = document.getElementById('v101BioNo'); if (!(state.revs || []).length) { if (!w && h) { w = document.createElement('div'); w.id = 'v101BioNo'; w.style.cssText = 'font-size:11px;color:#b45309;margin:4px 0;'; w.innerHTML = '生物通道附掛在護岸上，需先有護岸。<button class="btn" style="margin-left:6px;" onclick="v101GoEg(\'護岸\')">前往護岸</button>'; h.prepend(w); } } else if (w) w.remove(); } catch (e) { } return r; }; }
function v101GoEg(name) { const i = EARTH_GROUPS.findIndex(g => g.name === name); if (i < 0) return; const tb = document.querySelector('.panel-tab[data-tab="tab-earth"]'); if (tb) switchSideTab('tab-earth', tb); earthShowGroup(i); const c = earthCards().find(c => +c.dataset.grp === i); if (c) c.classList.remove('folded'); }
// 名冊：生物通道、基礎補強導到新子頁；路面導到路面分頁
if (typeof catPick === 'function') { const _cp = catPick; catPick = function (id) { const mode = typeof CAT !== 'undefined' && CAT ? CAT.mode : 'add', it = (typeof catItems === 'function' ? catItems() : []).find(x => x.id === id); const r = _cp.apply(this, arguments);
    try { if (!it || mode === 'swap') return r; if (it.kind === 'bio') setTimeout(() => v101GoEg('生物通道'), 30);
      else if (it.kind === 'tfr') setTimeout(() => v101GoEg('基礎補強'), 30);
      else if (it.kind === 'dn' && typeof DN2 !== 'undefined' && DN2[it.type] && (DN2[it.type].road || DN2[it.type].fac)) setTimeout(() => { if (state.viewMode !== '2D') setViewMode('2D'); switchSideTab('tab-pv', document.querySelector('.panel-tab[data-tab="tab-pv"]')); }, 30);
    } catch (e) { } return r; }; }
// 斷面子頁按鈕順序：基礎補強、生物通道排在護岸後面
function v101EgOrder() { const tabs = document.querySelector('.side-panel > .panel-tabs'); if (!tabs) return; const b6 = tabs.querySelector('.panel-tab.uim-eg[data-eg="6"]'); if (!b6) return; ['7', '8'].forEach(k => { const b = tabs.querySelector(`.panel-tab.uim-eg[data-eg="${k}"]`); if (b && b.nextElementSibling !== b6 && !(k === '7' && b.nextElementSibling && b.nextElementSibling.dataset.eg === '8')) b6.before(b); }); }
{ const _r = uimRail; uimRail = function () { const r = _r.apply(this, arguments); try { v101EgOrder(); } catch (e) { } return r; }; }
window.addEventListener('load', () => setTimeout(() => { try { v101XBtn(); v101ExCard(); v90PvUI(true); tfrUI(); bioUI(); uimRail(); } catch (e) { console.error('v101 init', e); } }, 60));
setInterval(() => { try { if (!document.getElementById('v101XBtn')) v101XBtn(); } catch (e) { } }, 1500);
(function () { const s = document.createElement('style'); s.textContent = `
  #tfrHost details.rvacc > summary, #bioHost details.rvacc > summary, #v101ExHost details.rvacc > summary { display:none; }
  #tfrHost details.rvacc, #bioHost details.rvacc, #v101ExHost details.rvacc { border:none; margin:0; }
  .sec-card.folded > #tfrHost, .sec-card.folded > #bioHost, .sec-card.folded > #v101ExHost { display:none; }
  .v101-pop { position:fixed; z-index:9999; background:#fff; color:#1e293b; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 8px 24px rgba(15,23,42,.18); padding:8px 10px; font-size:12px; zoom:var(--ts); overflow:auto; }
  .v101-pop .v101-ph { font-weight:700; color:#0e7490; margin-bottom:4px; }
`; document.head.appendChild(s); })();

/* ============================================================================
   三、九、圖上拖曳改尺寸（71、74 號）
   ・71：把手快取簽章改比對座標內容（v92drag 已改）；把手平時淡化，滑鼠靠近、點欄位或拖曳時才完整；可關
   ・74 第 1 期：原圖移植的 21 種固床工／壩類（梳子壩、#1 固床工…）接橫斷面把手；防砂壩、副壩、固床工與原圖型式加縱斷面把手
   ・74 第 2 期：件數類（層數、顆數、排數）用外框法、拖一格＝±1；附掛工、生物通道、護坡基礎補強接橫斷面把手
   ============================================================================ */
var V101H = { on: true };
try { V101H.on = localStorage.getItem('dizhu.v101hd') !== '0'; } catch (e) { }
function v101HSet(on) { V101H.on = !!on; try { localStorage.setItem('dizhu.v101hd', on ? '1' : '0'); } catch (e) { } document.querySelectorAll('.v101-hdck').forEach(c => { c.checked = V101H.on; }); requestRedraw(); updateStatus(on ? '✥ 已顯示尺寸拖曳把手（平常淡色，滑鼠靠近結構物才完整顯示）。' : '已隱藏尺寸拖曳把手（仍可在左側表格改尺寸）。'); }
function v101BBox(F0, F1, dd) {   // 外框法：頂點數改變時，取移動最多的外框邊中點
  const bb = F => [Math.min(...F.map(p => p[0])), Math.max(...F.map(p => p[0])), Math.min(...F.map(p => p[1])), Math.max(...F.map(p => p[1]))];
  if (!F0.length || !F1.length) return null; const A = bb(F0), B = bb(F1), d = A.map((v, i) => (B[i] - v) / dd); let k = 0; d.forEach((v, i) => { if (Math.abs(v) > Math.abs(d[k])) k = i; });
  if (Math.abs(d[k]) < 1e-6) return null; const cx = (A[0] + A[1]) / 2, cz = (A[2] + A[3]) / 2;
  const p = k === 0 ? [A[0], cz] : k === 1 ? [A[1], cz] : k === 2 ? [cx, A[2]] : [cx, A[3]], v = k < 2 ? [d[k], 0] : [0, d[k]];
  return { p, v, m: Math.abs(d[k]) };
}
const V101_CNTK = /^(p_)?N_|層數|列數|排數|袋數|顆數|座數|格數|踏步數|階數|根數|孔數|支數/;
function v101SltParams(st, geoOf) {   // 原圖參數（cm）
  const S = TCO_S[st.sty], T = SLT[st.sty], sp = st.sp || {};
  return S.PR.filter(q => !q.opt && q.k !== 'p_k_gap' && !(T.hide || []).includes(q.k)).map(q => {
    const val = +(sp[q.k] ?? q.def); if (!Number.isFinite(val)) return null; const cnt = V101_CNTK.test(q.k) || V101_CNTK.test(q.nm || ''), step = cnt ? 1 : (+q.st > 0 && +q.st < 1 ? +q.st : 1);
    return { k: q.k, nm: String(q.nm || q.k).replace(/[（(].*$/, '').trim(), u: cnt ? '' : 'cm', step, val, min: Number.isFinite(+q.min) ? +q.min : 0, max: Number.isFinite(+q.max) && +q.max > 0 ? +q.max : 1e9,
      polysAt: v => geoOf(Object.assign({}, sp, { [q.k]: v })),
      commit: v => { sltSet(q.k, { value: String(v) }); },
      field: () => [...document.querySelectorAll('#stBox input, #pgBody input, .side-panel input')].find(e => (e.getAttribute('onchange') || '').indexOf(`sltSet('${q.k}'`) >= 0),
      hl: () => { } };
  }).filter(Boolean);
}
function v101SltCtx(sec, st) {   // 原圖移植型式：橫斷面＝正視圖 elev
  if (st.sty === 'e606' || !SLT_VIEW[st.sty] || !stAtSec(sec).includes(st) || st.par) return null;
  const S = stSecAt(st), dir = st.dir, isUp = (S.pre && S.post) ? (dir > 0 ? sec === S.pre : sec === S.post) : true; if (!isUp) return null;
  const pl = stPlace(st), off = st.p.off || 0;
  const geoOf = sp => { const V = sltViews(Object.assign({}, st, { sp })); return ((V && V.elev) || []).map(o => o.p.map(([x, z]) => [dir * (x + off), pl.zS + z])); };
  return { kind: 'st', view: 'CROSS', obj: st, id: st.id + '|slt', name: st.name, polys: () => geoOf(st.sp || {}), params: v101SltParams(st, geoOf), sta: sec.sta };
}
function v101ProfCtx(st) {   // 縱斷面：防砂壩類用 stGeo 斷面；原圖型式用 sect 視圖
  if (!st || st.par) return null; const pl = stPlace(st), dir = st.dir;
  if (sltOn(st)) { if (!SLT_VIEW[st.sty]) return null;
    const geoOf = sp => { const V = sltViews(Object.assign({}, st, { sp })); return ((V && V.sect) || []).map(o => o.p.map(([u, z]) => [st.sta + dir * u, pl.zS + z])); };
    return { kind: 'st', view: 'PROFILE', obj: st, id: st.id + '|sltP', name: st.name, polys: () => geoOf(st.sp || {}), params: v101SltParams(st, geoOf), sta: -1 }; }
  const lines = () => { const g = stGeo(st); return (g.lines.sect || []).filter(l => l.k !== 'ref').map(l => l.p.map(([u, z]) => [st.sta + dir * u, pl.zS + z])); };
  const snap = () => JSON.stringify({ p: st.p, w: st.w, a: st.a, zB: st.zB, zT: st._zT }), rest = s => { const o = JSON.parse(s); Object.assign(st.p, o.p); Object.assign(st.w.L, o.w.L); Object.assign(st.w.R, o.w.R); if (o.a && st.a) Object.keys(o.a).forEach(k => { if (st.a[k]) Object.assign(st.a[k], o.a[k]); }); st.zB = o.zB; st._zT = o.zT; st._gk = null; };
  const paths = stFieldPaths(st).filter(p => p !== 'zB' && !/^w\./.test(p) && !/^p\.(wsp|nh|dh|hsp|hcl|hb|hwx|kx|km|w|off)$/.test(p));
  const params = paths.map(path => { const tag = stTagOf(path), inf = ST_INFO[tag] || ST_INFO[path] || { n: tag, u: '' }, val = stGetPath(st, path); if (!Number.isFinite(+val) || val === null) return null;
    const isInt = /^a\.sill\.n$/.test(path), step = v92Step(inf.u === 'm' ? 'm' : inf.u, isInt);
    return { k: path, nm: inf.n, u: inf.u === 'm' ? 'm' : (V92_CNT.test(inf.u || '') ? inf.u : ''), step, val: +val, min: Math.max(stMinOf(path) + (stMinOf(path) >= 0 ? step : 0), -1e9), max: 1e9,
      polysAt: v => { const s0 = snap(); try { stApplyVal(st, path, v); st._gk = null; return lines(); } finally { rest(s0); } },
      commit: v => { pushUndoSnapshot(); stApplyVal(st, path, v); stCommitMove(st); st._it = 0; st._boost = 0; ST_SIG = ''; rebuildAlignmentAndSections(); },
      field: () => document.querySelector(`input[data-path="${path}"]`),
      hl: on => { try { on ? stHLset(tag) : stHLclr(tag); } catch (e) { } } }; }).filter(Boolean);
  return { kind: 'st', view: 'PROFILE', obj: st, id: st.id + '|P', name: st.name, polys: lines, params, sta: -1 };
}
function v101AttCtx(sec) {
  const i = typeof V99_SEL !== 'undefined' ? V99_SEL : -1, a = (state.att || [])[i]; if (!a) return null;
  const G0 = v99SecPolys(sec, a); if (!G0.length) return null; const sd = G0[0].sd, at = p => { const o = a.p; a.p = p; try { const G = v99SecPolys(sec, a).find(g => g.sd === sd); return G ? G.polys : []; } finally { a.p = o; } };
  const params = V99A.kinds[a.kind].P.map(q => { const val = +a.p[q[0]]; if (!Number.isFinite(val)) return null; const cnt = !!q[4];
    return { k: q[0], nm: q[1].replace(/[（(].*$/, ''), u: cnt ? q[3] : (q[3] === 'm' ? 'm' : ''), step: cnt ? 1 : 0.01, val, min: cnt ? 1 : (/^(u0|sb)$/.test(q[0]) ? 0 : 0.01), max: 1e9,
      polysAt: v => at(Object.assign({}, a.p, { [q[0]]: v })), commit: v => v99Set(i, 'p.' + q[0], { value: String(v) }),
      field: () => [...document.querySelectorAll('#v99Att input')].find(e => (e.getAttribute('onchange') || '').indexOf(`'p.${q[0]}'`) >= 0), hl: () => { } }; }).filter(Boolean);
  return { kind: 'att', view: 'CROSS', obj: a, id: a.id, name: V99A.kinds[a.kind].name, polys: () => at(a.p), params, sta: sec.sta };
}
function v101BioCtx(sec) {
  const f = (typeof bioFind === 'function' && bioFind(BIO_SEL)) || (bioAll()[0]); if (!f) return null; const { b } = f;
  const at = p => { const o = b.p; b.p = p; try { const K = bioSecItems(sec).find(K => K.b === b); return K ? [K.poly.map(([x, z]) => [K.sg * x, z])] : []; } finally { b.p = o; } };
  if (!at(b.p).length) return null;
  const params = BIO_PR.filter(q => !/^(nf|cb|rt)$/.test(q[0])).map(q => { const val = +b.p[q[0]]; if (!Number.isFinite(val)) return null;
    return { k: q[0], nm: q[1].replace(/[（(].*$/, ''), u: q[2] === 'cm' ? 'cm' : '', step: q[2] === 'cm' ? 1 : 0.1, val, min: 0, max: 1e9, polysAt: v => at(Object.assign({}, b.p, { [q[0]]: v })), commit: v => bioSet('p.' + q[0], v),
      field: () => [...document.querySelectorAll('#bioBox input')].find(e => (e.getAttribute('onchange') || '').indexOf(`bioSet('p.${q[0]}'`) >= 0), hl: () => { } }; }).filter(Boolean);
  return { kind: 'bio', view: 'CROSS', obj: b, id: b.id, name: b.name, polys: () => at(b.p), params, sta: sec.sta };
}
function v101TfrCtx(sec) {
  const t = (typeof tfrFind === 'function' && tfrFind(TFR_SEL)) || tfrList()[0]; if (!t) return null;
  const at = sp => { const o = t.sp; t.sp = sp; try { const K = tfrSecItems(sec).find(K => K.t === t); if (!K) return []; return K.walls.map(([a0, a1]) => [[K.sg * a0, K.zb], [K.sg * a1, K.zb], [K.sg * a1, K.zt], [K.sg * a0, K.zt]]); } finally { t.sp = o; } };
  if (!at(t.sp).length) return null;
  const params = TCO_S.tfr.PR.filter(q => !q.opt).map(q => { const val = +((t.sp || {})[q.k] ?? q.def); if (!Number.isFinite(val)) return null; const cnt = /N_/.test(q.k);
    return { k: q.k, nm: String(q.nm || q.k).replace(/[（(].*$/, ''), u: cnt ? '' : 'cm', step: 1, val, min: cnt ? 1 : 0, max: 1e9, polysAt: v => at(Object.assign({}, t.sp, { [q.k]: v })), commit: v => tfrSet('p.' + q.k, v),
      field: () => [...document.querySelectorAll('#tfrBox input')].find(e => (e.getAttribute('onchange') || '').indexOf(`tfrSet('p.${q.k}'`) >= 0), hl: () => { } }; }).filter(Boolean);
  return { kind: 'tfr', view: 'CROSS', obj: t, id: t.id, name: t.name, polys: () => at(t.sp), params, sta: sec.sta };
}
{ const _c = v92Ctx; v92Ctx = function (sec, kind) {
    try {
      if (kind === 'st') { const st = state.structs && state.structs[state.structSel]; if (st && sltOn(st)) return sec ? v101SltCtx(sec, st) : null; }
      if (kind === 'att') return sec ? v101AttCtx(sec) : null;
      if (kind === 'bio') return sec ? v101BioCtx(sec) : null;
      if (kind === 'tfr') return sec ? v101TfrCtx(sec) : null;
    } catch (e) { console.warn('v101 ctx', e); return null; }
    return _c.apply(this, arguments); }; }
Object.assign(V92_COL, { att: '#eab308', bio: '#4ade80', tfr: '#38bdf8' });
{ const _r = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) { const r = _r.apply(this, arguments); ['att', 'bio', 'tfr'].forEach(k => { if (V92.kind === k || (V92.drag && V92.drag.kind === k) || (V92.ghost && V92.ghost.kind === k)) v92Hook(k, sec, sx, sy, isLarge); }); return r; }; }
// 縱斷面把手
{ const _p = stDrawProfile; stDrawProfile = function (sx, sy, minSta, maxSta) {
    V92.H = V92.H.filter(h => h.view !== 'PROFILE');
    const r = _p.apply(this, arguments);
    try {
      V101H.pm = { sx, sy };
      if (state.viewMode !== 'PROFILE') return r; const st = state.structs[state.structSel]; if (!st || st.sta < minSta - 1e-6 || st.sta > maxSta + 1e-6) return r;
      const c = state.cams.PROFILE, sc = 1 / Math.max(1e-6, c.k), X = a => sx(a), Y = z => sy(z), dsx = sx(1) - sx(0), dsy = sy(1) - sy(0), col = V92_COL.st;
      ctx.save(); ctx.setLineDash([]);
      const G = V92.ghost; if (G && G.kind === 'st' && G.sk === 'PROF' && Date.now() - G.t < 12000) { ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.3 * sc; ctx.setLineDash([5 * sc, 3 * sc]); v92Path(G.polys, X, Y); ctx.stroke(); ctx.setLineDash([]); }
      const D = V92.drag;
      if (D && D.kind === 'st' && D.h.view === 'PROFILE') { let P = []; try { P = D.q.polysAt(D.val); } catch (e) { } ctx.strokeStyle = col; ctx.lineWidth = 1.6 * sc; v92Path(P, X, Y); ctx.stroke();
        const hp = [X(D.j.p[0] + D.j.v[0] * (D.val - D.q.val)), Y(D.j.p[1] + D.j.v[1] * (D.val - D.q.val))], dv = D.val - D.q.val; ctx.fillStyle = col; ctx.fillRect(hp[0] - 4 * sc, hp[1] - 4 * sc, 8 * sc, 8 * sc);
        ctx.translate(hp[0], hp[1]); ctx.scale(sc, sc); v92Tag(12, -10, `${D.q.nm} = ${v92Fmt(D.val, D.q.u, D.q.step)}（${dv >= 0 ? '+' : ''}${v92Fmt(dv, '', D.q.step)}）`, col); }
      else if (V92.kind === 'st' && !D) { const C = v101ProfCtx(st); if (C && C.params.length) v92Draw(C, 'st', X, Y, dsx, dsy, 'PROFILE', 'PROF', () => v101ProfCtx(state.structs[state.structSel]), sc); }
      ctx.restore();
    } catch (e) { console.warn('v101 prof handles', e); }
    return r; }; }
// 欄位聚焦：原圖參數、附掛工、生物通道、基礎補強也切換把手對象
{ const _f = v92FieldInfo; v92FieldInfo = function (el) {
    const r = _f.apply(this, arguments); if (r || !el || !/^(INPUT|SELECT)$/.test(el.tagName)) return r; const oc = el.getAttribute('onchange') || '';
    let m = /sltSet\('(\w+)'/.exec(oc); if (m) return { kind: 'st', k: m[1] };
    m = /v99Set\(\d+,\s*'p\.(\w+)'/.exec(oc); if (m) return { kind: 'att', k: m[1] };
    m = /bioSet\('p\.(\w+)'/.exec(oc); if (m) return { kind: 'bio', k: m[1] };
    m = /tfrSet\('p\.(\w+)'/.exec(oc); if (m) return { kind: 'tfr', k: m[1] };
    return r; }; }
{ const _e = earthShowGroup; earthShowGroup = function (i) { const r = _e.apply(this, arguments); try { const n = EARTH_GROUPS[i] && EARTH_GROUPS[i].name; const K = { '結構物': 'st', '護岸': 'rv', '基礎補強': 'tfr', '生物通道': 'bio' }[n]; if (K) { V92.kind = K; requestRedraw(); } } catch (e) { } return r; }; }
{ let last = -2; setInterval(() => { try { if (typeof V99_SEL !== 'undefined' && V99_SEL !== last) { last = V99_SEL; if (V99_SEL >= 0) { V92.kind = 'att'; requestRedraw(); } } } catch (e) { } }, 500); }
// 「設定」選單與橫斷／縱斷浮動工具列：顯示拖曳把手開關（預設開）
function v101HdUI() {
  const pop = document.getElementById('uimSetPop');
  if (pop && !pop.querySelector('.v101-hdck')) { const d = document.createElement('div'); d.innerHTML = `<div class="uim-hd">圖面</div><label class="uim-row" style="gap:6px;cursor:pointer;padding:2px;color:#0f172a;font-size:13px;"><input type="checkbox" class="v101-hdck"${V101H.on ? ' checked' : ''} onchange="v101HSet(this.checked)"> 顯示尺寸拖曳把手（縱、橫斷面）</label>`; pop.appendChild(d); }
  ['crossFloatingBar', 'profFloatingBar', 'profileFloatingBar'].forEach(id => { const b = document.getElementById(id); if (b && !b.querySelector('.v101-hdck')) { const l = document.createElement('label'); l.title = '顯示／隱藏結構物尺寸拖曳把手（平常淡色，滑鼠靠近才完整顯示）'; l.style.cssText = 'display:inline-flex;gap:3px;align-items:center;font-size:11px;white-space:nowrap;cursor:pointer;'; l.innerHTML = `<input type="checkbox" class="v101-hdck"${V101H.on ? ' checked' : ''} onchange="v101HSet(this.checked)">把手`; l.style.cssText += 'padding:0 8px;color:#e2e8f0;'; const z = b.querySelector('#btnCrossSingleMode') || b.querySelector('#btnProfSingleMode'); if (z && z.nextSibling) b.insertBefore(l, z.nextSibling); else if (b.children[1]) b.insertBefore(l, b.children[1]); else b.appendChild(l); } });
}
window.addEventListener('load', () => { [120, 1200, 3000].forEach(t => setTimeout(() => { try { v101HdUI(); } catch (e) { } }, t)); });
if (typeof uimPop === 'function') { const _up = uimPop; uimPop = function () { try { v101HdUI(); } catch (e) { } return _up.apply(this, arguments); }; }

function v101FitProf(onlyIfSmall) {   // 縱斷面：放大到選取的結構物（太小看不到把手時）
  const st = state.structs[state.structSel], M = V101H.pm; if (state.viewMode !== 'PROFILE' || !st || !M) return false;
  const C = v101ProfCtx(st); if (!C) return false; const F = v92Flat(C.polys()); if (!F.length) return false;
  const xs = F.map(p => M.sx(p[0])), ys = F.map(p => M.sy(p[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), c = state.cams.PROFILE;
  if (onlyIfSmall && Math.max(x1 - x0, y1 - y0) * c.k >= 60) return false;
  const T = state.textScale, d = window.devicePixelRatio || 1, W = cadCanvas.width / d / T, H = cadCanvas.height / d / T;
  const k = Math.max(0.05, Math.min(40, 0.45 * W / Math.max(1e-6, x1 - x0), 0.45 * H / Math.max(1e-6, y1 - y0)));
  try { camSave('PROFILE', true); } catch (e) { } c.k = k; c.tx = W / 2 - k * (x0 + x1) / 2; c.ty = H / 2 - k * (y0 + y1) / 2; requestRedraw(); return true;
}
document.addEventListener('focusin', e => { try { const f = v92FieldInfo(e.target); if (f && f.kind === 'st' && state.viewMode === 'PROFILE') setTimeout(() => v101FitProf(true), 30); } catch (er) { } }, true);

/* ============================================================================
   八、固床工子型式的類別（73 號，方案 A）
   梳子壩等 21 種原圖型式資料上仍是 type 'sill'；另依型式推出「類別」stCls：dam（防砂壩類）、cul（涵／截水）、pool（靜水池）、fish（魚道）、sill
   檢核、命名、縮寫、高程卡標題、報表分類改看類別；幾何引擎仍看 type（不影響畫圖與數量）
   ============================================================================ */
var V101C = { cls: { comb: 'dam', cdam: 'dam', steel: 'dam', rockc: 'dam', dsr: 'dam', bcul: 'cul', tgb: 'cul', still: 'pool', fw: 'fish' },
  nm: { comb: ['梳子壩', '梳'], cdam: ['曲型副壩', '曲'], steel: ['鋼格框潛壩', '鋼'], rockc: ['攔石工', '攔'], dsr: ['壩修復', '修'], bcul: ['箱涵', '涵'], tgb: ['截水溝', '截'], still: ['靜水池', '池'], fw: ['魚道', '魚'] },
  cat: { dam: '防砂壩類（原圖型式）', cul: '箱涵／橫向截水', pool: '靜水池', fish: '魚道' } };
function stCls(st) { if (!st) return 'dam'; if (st.type !== 'sill') return st.type || 'dam'; return (st.sty && V101C.cls[st.sty]) || 'sill'; }
function v101Base(st) { if (st && st.type === 'sill' && V101C.nm[st.sty]) return V101C.nm[st.sty][0]; return stTypeLabel(st ? st.type : 'dam'); }
function v101Abbr(st) { return st && st.type === 'sill' && V101C.nm[st.sty] ? V101C.nm[st.sty][1] : null; }
function v101TypeLabel(st) { return st && st.type === 'sill' && st.sty && SLT[st.sty] && st.sty !== 'gen' ? (V101C.nm[st.sty] ? V101C.nm[st.sty][0] : '固床工（' + SLT[st.sty].code + '）') : stTypeLabel(st.type); }
function v101Cat(s) { const c = stCls(s); if (s.sty === 'cdam') return '曲型副壩'; if (s.sty === 'bcul') return '場鑄箱涵'; const TN = { tgb: '橫向截水溝', steel: '潛壩', dsr: '防砂壩修復' }; if (TN[s.sty]) return TN[s.sty]; return c === 'sill' ? '固床工' : (V101C.nm[s.sty] ? V101C.nm[s.sty][0] : V101C.cat[c]); }
const V101_AUTO = new RegExp('^(防砂壩|副壩|固床工|' + Object.values(V101C.nm).map(x => x[0]).join('|') + ')\\d+$');
function v101Rename(st) {   // 名稱是「類別名＋數字」才改（自訂名稱保留）
  if (!st || st.par || !V101_AUTO.test(String(st.name || ''))) return false; const b = v101Base(st); if (new RegExp('^' + b + '\\d+$').test(st.name)) return false;
  let k = 1; while (state.structs.some(q => q !== st && q.name === b + k)) k++; st.name = b + k; return true;
}
if (typeof SLT !== 'undefined' && SLT.comb) SLT.comb.noAutoFit = false;   // 梳子壩新增／換型式時依溪床寬縮溢流段（原圖預設全寬約 127 m）
{ const _s = sltSetType; sltSetType = function (v) {
    const st = state.structs[state.structSel]; const r = _s.apply(this, arguments);
    try { if (st && st.type === 'sill') { const ren = v101Rename(st); if (ren) { ST_SIG = ''; try { stRenderUI(); } catch (e) { } }
        const c = stCls(st); updateStatus(`🧱 ${st.name}：型式改為「${SLT[st.sty] ? SLT[st.sty].label : '固床工'}」${c !== 'sill' ? `（類別：${V101C.cat[c] || c}；不套固床工 1.0 m 規定）` : ''}。`); } } catch (e) { }
    return r; }; }
{ const _c = stChangeType; stChangeType = function (i, type, sty) { const r = _c.apply(this, arguments); try { const st = state.structs[i]; if (st && st.type === 'sill' && sty && sty !== 'gen' && SLT[sty] && st.sty !== sty) { state.structSel = i; sltSetType(sty); } else if (st) v101Rename(st); } catch (e) { } return r; }; }

/* ============================================================================
   四、參數欄名兩行＋括號說明收進提示與灰字、↺ 只在改過才出現（72 號方案 B）；三欄排法也套到護岸卡片
   ============================================================================ */
function v101Lab(span, inp) {   // 欄名：括號說明移到滑鼠提示與輸入框灰字
  if (!span || span.dataset.v101) return; span.dataset.v101 = 1;
  const full = span.textContent.trim(); if (!span.title) span.title = full;
  const m = /^(.*?)\s*[（(]([^）)]*)[）)]\s*(.*)$/.exec(full);
  if (m && m[1].trim()) { span.textContent = (m[1] + (m[3] ? ' ' + m[3] : '')).replace(/\s+/g, ' ').trim(); if (inp && inp.tagName === 'INPUT' && !inp.placeholder) inp.placeholder = m[2].slice(0, 16); }
}
function v101StLabels() { const b = document.getElementById('stBox'); if (!b || !b.classList.contains('v100c')) return; b.querySelectorAll('label > span:first-child').forEach(s => v101Lab(s, s.parentElement.querySelector('input'))); }
{ const _a = v100CompactApply; v100CompactApply = function () { const r = _a.apply(this, arguments); try { v101StLabels(); v101RvCompact(); } catch (e) { } return r; }; }
function v101RvCompact() {   // 護岸卡片參數：每個「名稱＋輸入＋單位」包成一格，緊湊時多欄排列
  const on = v100Compact(); document.querySelectorAll('#rvBox .rvg, #v99Att .rvg').forEach(g => {
    g.classList.toggle('v101c', on); if (!on || g.dataset.v101) return; g.dataset.v101 = 1;
    const kids = [...g.children]; let i = 0;
    while (i < kids.length) { const a = kids[i], b = kids[i + 1], c = kids[i + 2];
      if (a && a.tagName === 'SPAN' && b && /^(INPUT|SELECT)$/.test(b.tagName)) { const cell = document.createElement('label'); cell.className = 'v101-cell'; g.insertBefore(cell, a); cell.appendChild(a); const w = document.createElement('span'); w.className = 'v101-iw'; w.appendChild(b); if (c && c.classList && c.classList.contains('rvu')) { w.appendChild(c); i++; } cell.appendChild(w); v101Lab(a, b); i += 2; }
      else i++; } });
}
if (typeof rvRenderUI === 'function') { const _r = rvRenderUI; rvRenderUI = function () { const r = _r.apply(this, arguments); try { v101RvCompact(); } catch (e) { } return r; }; }
(function () { const s = document.createElement('style'); s.textContent = `
  #stBox.v100c div[style*="grid-template-columns:1fr;"], #stBox.v100c div[style*="grid-template-columns:1fr 1fr;gap:1px 10px"] { grid-template-columns:repeat(auto-fill,minmax(74px,1fr)) !important; }
  #stBox.v100c div[style*="grid-template-columns:1fr;"] > label > span:first-child, #stBox.v100c div[style*="grid-template-columns:1fr 1fr;gap:1px 10px"] > label > span:first-child { white-space:normal !important; text-overflow:clip !important; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; line-height:1.2; min-height:2.4em; word-break:break-all; }
  #stBox .stmk { min-width:0 !important; }
  #stBox .stmk:empty { display:none !important; }
  #stBox.v100c label > span:last-child { position:relative; }
  #stBox.v100c .stmk:not(:empty) { position:absolute; right:1px; top:-11px; background:var(--bg-panel,#fff); border-radius:3px; padding:0 2px; line-height:1.2; z-index:1; }
  .rvg.v101c { grid-template-columns:repeat(auto-fill,minmax(74px,1fr)) !important; gap:3px 6px !important; }
  .rvg.v101c > .v101-cell { display:flex; flex-direction:column; gap:1px; min-width:0; font-size:10.5px; }
  .rvg.v101c > .v101-cell > span:first-child { color:var(--text-muted); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; line-height:1.2; min-height:2.4em; word-break:break-all; }
  .rvg.v101c .v101-iw { display:flex; align-items:center; gap:2px; min-width:0; }
  .rvg.v101c .v101-iw input, .rvg.v101c .v101-iw select { width:100% !important; min-width:0; box-sizing:border-box; height:22px; font-size:11px; padding:1px 4px; }
  .rvg.v101c > :not(.v101-cell) { grid-column:1 / -1; }
`; document.head.appendChild(s); })();

/* ============================================================================
   五、型式下拉改「圖卡面板」（69 號）：縮圖＋名稱、依類別分組、可打字搜尋；原下拉保留（隱藏）當資料來源
   套用：排水溝型式、道路邊坡設施、排水溝卡片斷面型式、護岸／擋土牆型式、固床工型式、附掛工種類、生物通道型式
   名冊縮圖：重複或太簡單的重畫；平面圖例補齊（共用清單：畫面、DXF、出圖包）
   ============================================================================ */
const V101PK = [['#v100DnType', 'dn'], ['#v97FacType', 'dn'], ['select[onchange*="dnSet(\'type\'"]', 'dn'], ['select[data-rv="type"]', 'rv'], ['select[onchange*="sltSetType("]', 'sl'], ['#v99Att select[onchange*="\'kind\'"]', 'att'], ['#bioBox select[onchange*="bioSet(\'type\'"]', 'bio']];
function v101PkThumb(pre, v) { try { const it = catItems().find(x => x.id === pre + ':' + v); return it ? catThumb(it) : ''; } catch (e) { return ''; } }
function v101PkOpts(sel) { return [...sel.options].filter(o => !o.disabled || o.value).map(o => ({ v: o.value, t: o.textContent.trim(), g: o.parentElement && o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : '', dis: o.disabled })); }
function v101PkBtn(sel) {
  const pre = sel.dataset.v101pk, o = sel.options[sel.selectedIndex], th = o ? v101PkThumb(pre, o.value) : '';
  let b = sel.nextElementSibling; if (!b || !b.classList.contains('v101-pkb')) { b = document.createElement('button'); b.type = 'button'; b.className = 'btn v101-pkb'; sel.insertAdjacentElement('afterend', b); b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); v101PkOpen(sel, b); }); }
  b.title = (o ? o.textContent.trim() : '') + '（點開看圖選型式）'; b.innerHTML = (th ? `<img src="${th}" alt="">` : '') + `<span>${escAttr(o ? o.textContent.trim() : '（請選擇）')}</span><i>▾</i>`;
  if (sel.style.width) b.style.maxWidth = ''; 
}
function v101PkEnhance(root) {
  V101PK.forEach(([q, pre]) => (root || document).querySelectorAll(q).forEach(sel => {
    if (sel.tagName !== 'SELECT') return;
    if (!sel.dataset.v101pk) { sel.dataset.v101pk = pre; sel.classList.add('v101-pks'); sel.addEventListener('change', () => v101PkBtn(sel)); }
    const b = sel.nextElementSibling; if (!b || !b.classList.contains('v101-pkb') || b.dataset.v !== sel.value) { v101PkBtn(sel); sel.nextElementSibling.dataset.v = sel.value; }
  }));
}
function v101PkOpen(sel, btn) {
  let m = document.getElementById('v101PkPop'); if (m) { const same = m._sel === sel; m.remove(); if (same) return; }
  m = document.createElement('div'); m.id = 'v101PkPop'; m.className = 'v101-pop v101-pk'; m._sel = sel; const pre = sel.dataset.v101pk, L = v101PkOpts(sel);
  const draw = q => { q = (q || '').trim().toLowerCase(); const G = {}; L.filter(o => !q || o.t.toLowerCase().includes(q) || o.v.toLowerCase().includes(q)).forEach(o => { (G[o.g] = G[o.g] || []).push(o); });
    m.querySelector('.v101-pkl').innerHTML = Object.keys(G).map(g => (g ? `<div class="v101-pkg">${escAttr(g)}</div>` : '') + `<div class="v101-pkc">${G[g].map(o => { const th = v101PkThumb(pre, o.v); return `<div class="v101-pkk${o.v === sel.value ? ' on' : ''}${o.dis ? ' dis' : ''}" data-v="${escAttr(o.v)}" title="${escAttr(o.t)}">${th ? `<img src="${th}" alt="">` : '<div class="v101-pkn">—</div>'}<span>${escAttr(o.t)}</span></div>`; }).join('')}</div>`).join('') || '<div style="padding:8px;color:#64748b;">找不到符合的型式</div>'; };
  m.innerHTML = `<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;"><b style="color:#0e7490;">選擇型式</b><input class="v101-pkq" placeholder="搜尋型式名稱…" style="flex:1;min-width:0;font-size:12px;padding:2px 6px;border:1px solid #cbd5e1;border-radius:4px;"><button class="btn" style="padding:0 7px;" onclick="document.getElementById('v101PkPop').remove()">✕</button></div><div class="v101-pkl"></div>`;
  document.body.appendChild(m); draw('');
  const sp = document.querySelector('.side-panel'), w = sp ? sp.getBoundingClientRect().width : 360; m.style.width = Math.max(280, Math.min(560, w - 10)) / v101Zoom(m) + 'px';
  v101Place(m, btn.getBoundingClientRect(), 'below');
  const qi = m.querySelector('.v101-pkq'); qi.addEventListener('input', () => draw(qi.value)); qi.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') m.remove(); if (e.key === 'Enter') { const k = m.querySelector('.v101-pkk:not(.dis)'); if (k) k.click(); } }); setTimeout(() => qi.focus(), 0);
  m.addEventListener('click', e => { const k = e.target.closest('.v101-pkk'); if (!k || k.classList.contains('dis')) return; m.remove(); if (sel.value !== k.dataset.v) { sel.value = k.dataset.v; sel.dispatchEvent(new Event('change', { bubbles: true })); } v101PkBtn(sel); });
}
document.addEventListener('mousedown', e => { const m = document.getElementById('v101PkPop'); if (m && !m.contains(e.target) && !e.target.closest('.v101-pkb')) m.remove(); }, true);
window.addEventListener('load', () => { const sp = document.querySelector('.side-panel'); if (!sp) return; let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => { try { v101PkEnhance(sp); } catch (e) { } }, 30); }).observe(sp, { childList: true, subtree: true }); setTimeout(() => v101PkEnhance(sp), 200); });
(function () { const s = document.createElement('style'); s.textContent = `
  select.v101-pks { display:none !important; }
  .v101-pkb { display:inline-flex !important; align-items:center; gap:5px; max-width:100%; min-width:0; padding:1px 6px !important; height:auto !important; text-align:left; justify-content:flex-start !important; background:#fff; }
  .v101-pkb img { width:38px; height:21px; object-fit:contain; background:#f8fafc; border:1px solid #e2e8f0; border-radius:2px; flex:0 0 auto; }
  .v101-pkb span { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11px; }
  .v101-pkb i { font-style:normal; color:#64748b; font-size:10px; }
  .v101-pk { max-height:70vh; }
  .v101-pk .v101-pkg { font-weight:700; color:#475569; font-size:11px; margin:6px 0 3px; border-bottom:1px solid #e2e8f0; }
  .v101-pk .v101-pkc { display:grid; grid-template-columns:repeat(auto-fill,minmax(112px,1fr)); gap:6px; }
  .v101-pk .v101-pkk { border:1px solid #e2e8f0; border-radius:6px; padding:4px; cursor:pointer; display:flex; flex-direction:column; gap:3px; background:#fff; }
  .v101-pk .v101-pkk:hover { border-color:#0e7490; box-shadow:0 0 0 1px #0e7490; }
  .v101-pk .v101-pkk.on { border-color:#f59e0b; box-shadow:0 0 0 2px rgba(245,158,11,.5); }
  .v101-pk .v101-pkk.dis { opacity:.45; cursor:default; }
  .v101-pk .v101-pkk img, .v101-pk .v101-pkn { width:100%; height:58px; object-fit:contain; background:#f8fafc; border-radius:3px; display:flex; align-items:center; justify-content:center; color:#94a3b8; }
  .v101-pk .v101-pkk span { font-size:11px; line-height:1.3; color:#1e293b; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
`; document.head.appendChild(s); })();
/* 名冊縮圖重畫：重複（重力式／半重力式擋土牆、三種格框護坡）與太簡單（一般固床工、靜水池、壩修復、RC 路面、落石防護柵） */
function v101ThumbOf(P) {
  const c = document.createElement('canvas'); c.width = 220; c.height = 120; const g = c.getContext('2d'); g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 220, 120);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; P.forEach(q => q.p.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  const s = Math.min(200 / ((x1 - x0) || 1), 100 / ((y1 - y0) || 1)), ox = 110 - (x0 + x1) / 2 * s, oy = 60 + (y0 + y1) / 2 * s;
  P.forEach(q => { g.beginPath(); g.setLineDash(q.d ? [4, 3] : []); g.lineWidth = q.w || 1; q.p.forEach(([x, y], i) => { const X = ox + x * s, Y = oy - y * s; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); if (q.cl) { g.closePath(); if (q.f) { g.fillStyle = q.f; g.fill(); } } g.strokeStyle = q.c || '#334155'; g.stroke(); });
  return c.toDataURL('image/png');
}
function v101ThumbFix() {
  if (typeof CAT_TH === 'undefined') return; const R = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], C = '#475569', F = 'rgba(71,85,105,0.14)', S = '#c2410c', FS = 'rgba(194,65,12,0.14)', G = '#16a34a', FG = 'rgba(22,163,74,0.12)', E = '#a16207', W = '#0891b2';
  const ground = (a, b, y) => ({ p: [[a, y], [b, y]], c: E }), soil = (pts) => ({ p: pts, c: E, d: 1 });
  const D = {
    'rv:rwg': [{ p: [[0, 0], [2.6, 0], [2.6, 0.5], [2.2, 0.5], [1.6, 4], [1.1, 4], [1.1, 0.5], [0, 0.5]], cl: 1, c: C, f: F }, soil([[1.6, 4], [3.6, 4.6]]), ground(-0.8, 0.9, 0.5), { p: [[2.6, 0.5], [3.6, 0.5]], c: E }],
    'rv:rwsg': [{ p: [[0, 0], [3.4, 0], [3.4, 0.45], [1.5, 0.45], [1.35, 4], [1.0, 4], [0.95, 0.45], [0, 0.45]], cl: 1, c: C, f: F }, { p: [[1.4, 0.2], [3.2, 0.2]], c: '#dc2626', d: 1 }, { p: [[1.2, 0.3], [1.2, 3.8]], c: '#dc2626', d: 1 }, soil([[1.35, 4], [3.8, 4.6]]), ground(-0.6, 0.95, 0.45)],
    'dz:frb': [{ p: [[0, 0], [6, 3]], c: E }].concat([0, 1, 2, 3].map(i => ({ p: [[i * 1.5, i * 0.75], [i * 1.5 + 0.4, i * 0.75 + 0.2]], c: G, w: 2 })), [0.8, 2.3, 3.8].map(x => ({ p: [[x - 0.6, x / 2 + 0.2], [x + 0.9, x / 2 + 0.95]], c: G, w: 2 }))),
    'dz:fix': [{ p: [[0, 0], [6, 3]], c: E }].concat([[0.5, 2.5], [3, 5]].map(([a, b]) => ({ p: [[a, a / 2], [b, b / 2], [b, b / 2 + 0.5], [a, a / 2 + 0.5]], cl: 1, c: C, f: F }))),
    'dz:pcf': [{ p: [[0, 0], [6, 3]], c: E }].concat([0, 1, 2, 3, 4].map(i => { const a = 0.4 + i * 1.1; return { p: [[a, a / 2 + 0.05], [a + 1, a / 2 + 0.55], [a + 1, a / 2 + 0.95], [a, a / 2 + 0.45]], cl: 1, c: G, f: FG }; })),
    'sl:gen': [{ p: [[-3, 0], [3, 0], [3, 1], [-3, 1]], cl: 1, c: C, f: F }, { p: [[-1.5, 0], [-1.5, -1.2], [-0.9, -1.2], [-0.9, 0]], cl: 1, c: C, f: F }, { p: [[-6, 1], [-3, 1]], c: W }, { p: [[3, 0.3], [6, 0.3]], c: W }, { p: [[-6, 0.2], [-3, 0], [3, 0], [6, 0]], c: E, d: 1 }],
    'sl:still': [{ p: R(0, 0, 6, 3.2), cl: 1, c: C, f: 'rgba(8,145,178,0.10)' }, { p: R(0.35, 0.35, 5.65, 2.85), cl: 1, c: S, f: FS }, { p: [[-1.5, 1.6], [0, 1.6]], c: W }, { p: [[6, 1.6], [7.5, 1.6]], c: W }],
    'sl:dsr': [{ p: [[0, 0], [5, 0], [3.4, 3.2], [2.2, 3.2]], cl: 1, c: C, f: F }, { p: [[2.2, 3.2], [2.0, 3.8], [2.5, 3.6], [2.9, 4.1], [3.2, 3.6], [3.4, 3.2]], c: '#dc2626', d: 1 }, { p: [[2.35, 3.2], [3.25, 3.2], [3.15, 3.0], [2.45, 3.0]], cl: 1, c: S, f: FS }],
    'dn:rcrd': [{ p: [[0, 0.2], [3, 0.35], [6, 0.2], [6, 0], [3, 0.15], [0, 0]], cl: 1, c: C, f: F }, { p: [[0, -0.05], [3, 0.1], [6, -0.05], [6, -0.35], [3, -0.2], [0, -0.35]], cl: 1, c: E, f: 'rgba(161,98,7,0.12)' }, { p: [[0.2, 0.1], [5.8, 0.1]], c: '#dc2626', d: 1 }],
    'dn:rff': [{ p: [[0, 0], [7, 0]], c: E }].concat([0.5, 2.5, 4.5, 6.5].map(x => ({ p: [[x, 0], [x, 3]], c: C, w: 2 })), [[0.5, 3], [6.5, 3]].map(() => ({ p: [[0.5, 2.6], [6.5, 2.6]], c: '#64748b' })), [0.8, 1.4, 2.0].map(y => ({ p: [[0.5, y], [6.5, y]], c: '#94a3b8', d: 1 })), [{ p: [[0.5, 3], [-0.8, 0]], c: '#dc2626' }, { p: [[6.5, 3], [7.8, 0]], c: '#dc2626' }])
  };
  Object.keys(D).forEach(id => { try { CAT_TH.set(id, v101ThumbOf(D[id])); } catch (e) { } });
}
window.addEventListener('load', () => setTimeout(() => { try { v101ThumbFix(); } catch (e) { } }, 50));
/* 平面圖例：共用清單（依內容顯示）＝畫面右上「圖例」、匯出 DXF 平面圖、出圖包全區平面配置圖 */
const V101LG = [
  { k: 'st', nm: '防砂壩／固床工等橫向結構物', css: 'background:none;border:1.5px solid #7dd3fc;height:6px;', aci: 4, has: () => (state.structs || []).length > 0, scr: 1 },
  { k: 'wall', nm: '擋土牆', css: 'background:#f8fafc;height:2px;box-shadow:0 3px 0 -1px #f8fafc;', aci: 7, has: () => (state.revs || []).some(r => typeof TC_TYPES !== 'undefined' && TC_TYPES[r.type] && TC_TYPES[r.type].cat === 'wall') || (state.dns || []).some(d => /^(lwp|wcf)$/.test(d.type)) },
  { k: 'rv', nm: '護岸', css: '', aci: 7, has: () => (state.revs || []).length > 0, dxfOnly: 1 },
  { k: 'dn', nm: '排水溝（外線實線、內線虛線）', css: 'background:none;border-top:1.5px solid #22d3ee;border-bottom:1.5px dashed #22d3ee;height:4px;', aci: 4, has: () => (state.dns || []).some(d => !v101DnIsPv(d)) },
  { k: 'fac', nm: '道路邊坡設施（護欄、落石柵等）', css: 'background:#fb923c;height:2px;', aci: 30, has: () => (state.dns || []).some(d => typeof DN2 !== 'undefined' && DN2[d.type] && DN2[d.type].fac) },
  { k: 'att', nm: '附掛工（木樁、石籠、土包袋、拋石）', css: 'background:none;border:1.5px solid #a16207;height:5px;', aci: 32, has: () => (state.att || []).length > 0 },
  { k: 'bio', nm: '生物通道', css: 'background:none;border:1.5px dashed #4ade80;height:6px;', aci: 3, has: () => (state.revs || []).some(r => (r.bios || []).length) },
  { k: 'tfr', nm: '護坡基礎補強', css: 'background:none;border:1.5px solid #38bdf8;height:6px;', aci: 5, has: () => (state.tfrs || []).length > 0 },
  { k: 'grd', nm: '整地（挖填方坡、平台）', css: 'background:#84cc16;height:2px;', aci: 3, has: () => (state.grades || []).length > 0 },
  { k: 'dz', nm: '崩塌地範圍／格框護坡', css: 'background:none;border:1.5px solid #f97316;height:6px;', aci: 30, has: () => (state.dzCases || []).length > 0 },
  { k: 'exo', nm: '既有物', css: '', aci: 8, has: () => (state.exo || []).length > 0, dxfOnly: 1 }
];
function v101LegOn() { return V101LG.filter(L => { try { return L.has(); } catch (e) { return false; } }); }
if (typeof v90Legend === 'function') { const _l = v90Legend; v90Legend = function () { const r = _l.apply(this, arguments);
    try { const lg = document.getElementById('hudLegend'); if (!lg) return r; const on = new Set(v101LegOn().filter(L => !L.dxfOnly).map(L => L.k));
      V101LG.forEach(L => { if (L.dxfOnly) return; const ex = lg.querySelector(`[data-lgk="v101_${L.k}"]`); if (on.has(L.k) && !ex) lg.insertAdjacentHTML('beforeend', `<div class="legend-row" data-lgk="v101_${L.k}"><span class="legend-line" style="${L.css}"></span> ${L.nm}</div>`); else if (!on.has(L.k) && ex) ex.remove(); });
    } catch (e) { } return r; }; }
function v101LegDxf() { return v101LegOn().filter(L => L.k !== 'st').map(L => ['l', L.aci, L.k === 'bio' || L.k === 'exo' ? 'DASHED' : null, L.nm]); }
function v101LegPkg() { return v101LegOn().filter(L => !['st', 'rv'].includes(L.k)).map(L => ['x:' + L.k, L.nm]); }
/* 排水／路面共用 #dnPanel：卡片標題會依分頁改名，摺疊記憶改用固定鍵（分頁＋dnPanel） */
if (typeof v91Key === 'function') { const _k = v91Key; v91Key = function (c) { try { if (c && c.parentElement && c.parentElement.id === 'dnPanel') { const b = v91Body(c); return (b ? b.id : '?') + '|dnPanel'; } } catch (e) { } return _k(c); }; }
