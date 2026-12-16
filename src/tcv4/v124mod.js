/* ===================== v12.4（2026-12-16）=====================
   63 DXF 既有擋土牆看得到（124 號 A～E）
   67 橫斷面拿掉斜交字、文字避讓線（125 號）
   66 平面詳圖：實體與圖框相交就畫（跨框每張都畫）
   65＋68 縱斷縮頁、出圖包各頁排滿
   64 匯出 HEC-RAS（.prj／.g01／.f01／.p01）
   ============================================================== */
var V124 = { exPad: 3, exMax: 150 };

/* ---------- 63A 斷面讀取寬自動涵蓋既有物（偏距＋3 m） ---------- */
function v124ExReach(s, sd) {
  let r = 0; try {
    (state.exo || []).forEach(q => { const e = q.kind === 'culv' ? 0.5 : 0.02; if (!(s >= v90Lo(q) - e && s <= v90Hi(q) + e)) return;
      const [o0, o1] = v90ExOff(q, s); if (sd === 'L' && o0 < 0) r = Math.max(r, -o0 + V124.exPad); if (sd === 'R' && o1 > 0) r = Math.max(r, o1 + V124.exPad); });
  } catch (e) { }
  return Math.min(V124.exMax, r);
}
/* 顯示範圍（結構物／護岸外 +m）也含既有物位置，不然裁切模式又被切掉 */
if (typeof crossXExt === 'function') { const _ce = crossXExt; crossXExt = function (sec) { const ex = _ce.apply(this, arguments); let K = []; try { K = v116CrossItems(sec); } catch (e) { } if (!K.length) return ex;
    let lo = ex ? ex[0] : Infinity, hi = ex ? ex[1] : -Infinity; K.forEach(k => { lo = Math.min(lo, k.o); hi = Math.max(hi, k.o); }); return [lo, hi]; }; }

/* ---------- 63B 橫斷面引線文字不出框：超出斷面範圍就翻到另一邊 ---------- */
function v124Flip(k, sec, sx, ext, tw) {   // ext：肩線起點到文字尾的長度（同 sx 單位）
  const S = sec.samples || []; if (S.length < 2) return; const a = Math.min(sx(S[0].offset), sx(S[S.length - 1].offset)), b = Math.max(sx(S[0].offset), sx(S[S.length - 1].offset)), x = sx(k.o);
  if (k.sgn > 0 && x + ext + tw > b && x - ext - tw >= a) k.sgn = -1; else if (k.sgn < 0 && x - ext - tw < a && x + ext + tw <= b) k.sgn = 1;
}
function v124CrossCanvas(sec, sx, sy) {   // 取代 v11.6 畫面引線（含翻邊）
  const M = v116CrossItems(sec); if (!M.length) return; const m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
  ctx.save(); ctx.strokeStyle = V116.col; ctx.fillStyle = V116.col; ctx.lineWidth = 1.1 * u; ctx.setLineDash([]); ctx.font = `${10.5 * u}px "Noto Sans TC"`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  M.forEach(k => { const tw = ctx.measureText(k.txt).width + 6 * u; k.sgn = sx(k.o) >= sx(0) ? 1 : -1; v124Flip(k, sec, sx, 16 * u, tw);
    const x = sx(k.o), y = sy(k.z), x1 = x + k.sgn * 16 * u, y1 = y - (30 + k.row * 18) * u;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.lineTo(x1 + k.sgn * tw, y1); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 2.6 * u, 0, Math.PI * 2); ctx.fill();
    ctx.fillText(k.txt, k.sgn > 0 ? x1 + 3 * u : x1 - tw + 3 * u, y1 - 2 * u);
    try { if (window.CXL) CXL.push({ x: Math.min(x1, x1 + k.sgn * tw), y: y1 - 14 * u, w: tw, h: 14 * u }); } catch (e) { } });
  ctx.restore();
}
function v124CrossDxf(D, sec, sx, sy, TH) {
  v116CrossItems(sec).forEach(k => { const h = TH * 0.7, w = v116TW(k.txt, h) + h * 0.4; k.sgn = sx(k.o) >= sx(0) ? 1 : -1; v124Flip(k, sec, sx, TH * 1.2, w);
    const x = sx(k.o), y = sy(k.z), x1 = x + k.sgn * TH * 1.2, y1 = y + TH * (2.2 + k.row * 1.2), L = v116Leader(x, y, x1, y1, k.txt, h, k.sgn);
    D.poly(L.lead, 'SEC_EXIST', 8, 0, false); D.circle(x, y, TH * 0.12, 'SEC_EXIST', 8); D.text(L.tx, y1 + h * 0.25, h, k.txt, 'SEC_EXIST_TEXT', 8, { align: 'l', valign: 'b' }); });
}

/* ---------- 63C 平面辨識度 ---------- */
const V124_WALLC = { '00110': 1, '00130': 1, '00140': 1, '00150': 1, '00303': 1 };
function v124RawCol(poly) { const c = poly.color; return c === '#cbd5e1' ? '#f1f5f9' : c; }   // C1 ACI 7 提亮（深底）
function v124IsWallLy(poly) { if (poly._v124w !== undefined) return poly._v124w; let c = null; try { c = v103Code({ layer: poly.layer, names: [poly.lt || '', poly.blk || ''] }); } catch (e) { } return (poly._v124w = !!(c && V124_WALLC[c])); }
function v124Ticks(P, ptsW, side, col, lw) {   // P：世界座標點列 [[x,y],…]；每 1 m（螢幕間距不足 6 px 時加大）一短刻線
  const pxm = typeof dzPxM === 'function' ? dzPxM() : 1; if (!(pxm > 0)) return; const step = Math.max(1, 6 / pxm), len = Math.max(0.5, 4 / pxm);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); let carry = step / 2;
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-9) continue; const ux = dx / L, uy = dy / L, nx = -uy * side, ny = ux * side;
    let t = carry; for (; t <= L; t += step) { const x = a[0] + ux * t, y = a[1] + uy * t, p = worldToScreen2D(x, y), q = worldToScreen2D(x + nx * len, y + ny * len); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); } carry = t - L; }
  ctx.stroke(); ctx.restore();
}
function v124RawTicks() {   // C3 擋土牆類地物碼的 DXF 線畫刻線（線左側）
  try { const C = state.rawCadPolys || []; if (!C.length) return; const W = document.getElementById('cadCanvas'), wv = W ? W.clientWidth : 2000, hv = W ? W.clientHeight : 2000;
    C.forEach(pl => { if (pl.pts.length < 2 || !v124IsWallLy(pl)) return;
      let vis = false; for (const p of pl.pts) { const s = worldToScreen2D(p.x, p.y); if (s.x > -50 && s.y > -50 && s.x < wv + 50 && s.y < hv + 50) { vis = true; break; } } if (!vis) return;
      v124Ticks(pl.pts.map(p => [p.x, p.y]), 1, v124RawCol(pl), 1); });
  } catch (e) { console.error('v124 ticks', e); }
}
const V124_EXCOL = '#fb923c';
function v124ExLines(q) {   // 已指認既有物（擋土牆、水溝等沿溪者）逐樁邊線 → [[內緣點列],[外緣點列]]
  if (!Array.isArray(q.pr) || q.pr.length < 2 || q.side === 'C') return null; const A = [], B = [];
  q.pr.forEach(r => { const g = getPointAndNormalAtStation(r[0]); if (!g) return; A.push([g.x - g.nx * r[1], g.y - g.ny * r[1]]); B.push([g.x - g.nx * r[2], g.y - g.ny * r[2]]); });
  return A.length >= 2 ? [A, B] : null;
}
{ const _dp = rvDrawPlan; rvDrawPlan = function () {   // C2 已指認的既有物：沿 DXF 位置加粗橘線（擋土牆加刻線）
    const r = _dp.apply(this, arguments);
    try { if (state.viewMode !== '2D' || (typeof ST_NOPK !== 'undefined' && ST_NOPK)) return r;
      (state.exo || []).forEach(q => { if (v116Shp(q)) return; const G = v124ExLines(q); if (!G) return;
        ctx.save(); ctx.strokeStyle = V124_EXCOL; ctx.globalAlpha = 0.9; ctx.lineWidth = 2; ctx.setLineDash([]);
        G.forEach(L => { ctx.beginPath(); L.forEach((p, k) => { const s = worldToScreen2D(p[0], p[1]); if (k) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
        ctx.restore(); if (q.kind === 'wall') { const out = Math.abs(q.pr[0][1]) > Math.abs(q.pr[0][2]) ? G[0] : G[1];   // 外緣（離中心線遠側）往外畫刻線
          v124Ticks(out, v124Hand(out, q), V124_EXCOL, 1.2); } });
    } catch (e) { console.error('v124 exo plan', e); }
    return r; }; }
function v124Hand(L, q) {   // 刻線方向 ±1：使線的左法向朝外（離中心線）
  try { const a = L[0], b = L[1], nx = -(b[1] - a[1]), ny = b[0] - a[0], p = getPointAndNormalAtStation(q.pr[0][0]); if (!p) return 1; return (nx * (a[0] - p.x) + ny * (a[1] - p.y)) >= 0 ? 1 : -1; } catch (e) { return 1; }
}

/* ---------- 63D 依圖層：土坎 00110、板牆 00303 預設不轉 ---------- */
try { V103_CODES['00110'][1] = ''; V103_CODES['00303'][1] = ''; } catch (e) { }

/* ---------- 63E 擋土牆寬由兩條平行線間距取 ---------- */
function v124WallW(G) {   // 兩條以上的線：逐 1 m 樁取各線偏距，相鄰兩線間距的中位數；不像牆（<0.1 或 >3 m）回 null
  if (!G || G.length < 2) return null; const per = G.map(pl => { const M = {}; v100XSo(pl).forEach(p => { const k = Math.round(p.s); (M[k] = M[k] || []).push(p.o); }); Object.keys(M).forEach(k => { M[k] = M[k].reduce((a, b) => a + b, 0) / M[k].length; }); return M; });
  const d = []; Object.keys(per[0]).forEach(k => { const v = per.map(M => M[k]).filter(Number.isFinite).sort((a, b) => a - b); if (v.length < 2) return; for (let i = 0; i + 1 < v.length; i++) { const g = v[i + 1] - v[i]; if (g > 0.02) { d.push(g); break; } } });
  if (d.length < 3) return null; d.sort((a, b) => a - b); const w = d[Math.floor(d.length / 2)]; return w >= 0.1 && w <= 3 ? +w.toFixed(2) : null;
}
{ const _g = v101XFromGroup; v101XFromGroup = function (kind, G) {
    const q = _g.apply(this, arguments);
    try { if (kind !== 'wall' || !q || q.err || !Array.isArray(q.pr)) return q; const w = v124WallW(G); if (!w) return q;
      const so = [].concat(...G.map(v100XSo)), B = v100XBin(so), r3 = v => +v.toFixed(3);
      q.w = w; q.pr = B.map(b => { const sp = b.hi - b.lo; if (sp > 0.5 * w && sp < 2 * w) return [b.s, r3(b.lo), r3(b.hi)]; return q.side === 'L' ? [b.s, r3(b.o - w / 2), r3(b.o + w / 2)] : [b.s, r3(b.o - w / 2), r3(b.o + w / 2)]; });
      q.d = +Math.abs(q.side === 'L' ? B.reduce((a, b) => a + b.hi, 0) / B.length : B.reduce((a, b) => a + b.lo, 0) / B.length).toFixed(2);
    } catch (e) { console.error('v124 wall w', e); }
    return q; }; }

/* ---------- 67 出圖包文字避讓：字＋線、最小字距、整組移動、優先序 ----------
   出圖包（DXF_PKG）時，文字先收進佇列，D.build() 前依優先序一次擺：
   固定層（圖框、表格、標準圖）原地 → 樁號／挖填／高程 → 尺寸 → 其他說明。
   每字要同時不撞已擺的字（外擴 gap×字高）、不壓到本張線段（字框內縮後判定，字貼著自己的尺寸線不算）。 */
V118.avoid = false;   // v11.8 的逐字避讓改由這裡統一處理
Object.assign(V124, { gap: 0.15, shrink: 0.12, stat: null });
const V124_P1 = /SEC_TEXT|SEC_TAG|PROF_STA|_TAG$|STA_/, V124_P2 = /DIM/;
function v124Cw(ch) { return /[⺀-￿]/.test(ch) ? 1 : (typeof lyShx === 'function' && !lyShx() ? 0.62 : 0.8); }
function v124Box(x, y, h, s, o, pad) {
  let w = 0; for (const ch of String(s)) w += h * v124Cw(ch);
  const xa = o.align === 'c' ? -w / 2 : (o.align === 'r' ? -w : 0), ya = o.valign === 'm' ? -h / 2 : (o.valign === 't' ? -h : 0), g = pad * h;
  const r = (o.rot || 0) * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
  const C = [[xa - g, ya - g], [xa + w + g, ya - g], [xa + w + g, ya + h + g], [xa - g, ya + h + g]].map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]);
  return { C, w, x0: Math.min(...C.map(p => p[0])), x1: Math.max(...C.map(p => p[0])), y0: Math.min(...C.map(p => p[1])), y1: Math.max(...C.map(p => p[1])) };
}
function v124InQ(C, x, y) { let s = 0; for (let i = 0; i < 4; i++) { const a = C[i], b = C[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (Math.abs(c) < 1e-12) continue; const sg = c > 0 ? 1 : -1; if (!s) s = sg; else if (s !== sg) return false; } return true; }
function v124SegX(a, b, c, d) { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)) && d1 && d2 && d3 && d4; }
function v124SegBox(s, B) {   // 線段與凸四邊形相交
  if (Math.max(s[0], s[2]) < B.x0 || Math.min(s[0], s[2]) > B.x1 || Math.max(s[1], s[3]) < B.y0 || Math.min(s[1], s[3]) > B.y1) return false;
  if (v124InQ(B.C, s[0], s[1]) || v124InQ(B.C, s[2], s[3])) return true;
  for (let i = 0; i < 4; i++) if (v124SegX([s[0], s[1]], [s[2], s[3]], B.C[i], B.C[(i + 1) % 4])) return true; return false;
}
function v124Grid(cs) { const M = new Map(); return { cs, M,
  keys(x0, y0, x1, y1) { const K = [], i0 = Math.floor(x0 / cs), i1 = Math.floor(x1 / cs), j0 = Math.floor(y0 / cs), j1 = Math.floor(y1 / cs); if ((i1 - i0 + 1) * (j1 - j0 + 1) > 4000) return null; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) K.push(i + ',' + j); return K; },
  add(o, x0, y0, x1, y1) { const K = this.keys(x0, y0, x1, y1); if (!K) { (this.big = this.big || []).push(o); return; } K.forEach(k => { let a = M.get(k); if (!a) M.set(k, a = []); a.push(o); }); },
  near(x0, y0, x1, y1) { const out = new Set(this.big || []), K = this.keys(x0, y0, x1, y1) || []; K.forEach(k => (M.get(k) || []).forEach(o => out.add(o))); return out; } }; }
function v124Place(T, SEG, t0, l0) {   // T：佇列；SEG：線段 [x1,y1,x2,y2,layer]
  if (!T.length) return; const hs = T.map(t => t.h).sort((a, b) => a - b), cs = Math.max(1e-3, hs[Math.floor(hs.length / 2)] * 4);
  const GS = v124Grid(cs), GB = v124Grid(cs); SEG.forEach(s => GS.add(s, Math.min(s[0], s[2]), Math.min(s[1], s[3]), Math.max(s[0], s[2]), Math.max(s[1], s[3])));
  const st = V124.stat = V124.stat || { n: 0, moved: 0, tt: 0, tl: 0 };
  // 分組：同圖層、同 x、同對齊、上下相鄰（引線兩行字）→ 一起移
  const G = []; T.forEach(t => { const L = G[G.length - 1], p = L && L[L.length - 1];
    if (p && p.layer === t.layer && !t.fix && !p.fix && Math.abs(p.x - t.x) < 1e-6 && (p.o.align || 'l') === (t.o.align || 'l') && !p.o.rot && !t.o.rot && Math.abs(p.y - t.y) <= 1.8 * Math.max(p.h, t.h)) L.push(t); else G.push([t]); });
  const E = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, ex = (x, y) => { E.x0 = Math.min(E.x0, x); E.x1 = Math.max(E.x1, x); E.y0 = Math.min(E.y0, y); E.y1 = Math.max(E.y1, y); };   // 本張內容範圍：字不移出
  SEG.forEach(q => { ex(q[0], q[1]); ex(q[2], q[3]); }); T.forEach(t => { const b = v124Box(t.x, t.y, t.h, t.str, t.o, 0); ex(b.x0, b.y0); ex(b.x1, b.y1); });
  const inE = Bs => Bs.every(b => b.x0 >= E.x0 - 1e-6 && b.x1 <= E.x1 + 1e-6 && b.y0 >= E.y0 - 1e-6 && b.y1 <= E.y1 + 1e-6);
  const pr = g => g[0].fix ? 0 : V124_P1.test(g[0].layer) ? 1 : V124_P2.test(g[0].layer) ? 2 : 3;
  G.forEach((g, i) => { g.i = i; g.p = pr(g); }); G.sort((a, b) => a.p - b.p || a.i - b.i);
  const boxes = (g, dx, dy, pad) => g.map(t => v124Box(t.x + dx, t.y + dy, t.h, t.str, t.o, pad));
  const ttHit = Bs => { for (const b of Bs) for (const q of GB.near(b.x0, b.y0, b.x1, b.y1)) if (v118Hit(b, q)) return true; return false; };
  const tlHit = Bs => { let n = 0; for (const b of Bs) for (const s of GS.near(b.x0, b.y0, b.x1, b.y1)) if (v124SegBox(s, b)) n++; return n; };
  G.forEach(g => {
    const h = Math.max(...g.map(t => t.h)), commit = (dx, dy) => { boxes(g, dx, dy, V124.gap).forEach(b => GB.add(b, b.x0, b.y0, b.x1, b.y1)); g.forEach(t => { st.n++; t0(t.x + dx, t.y + dy, t.h, t.str, t.layer, t.color, t.o); });
      if (Math.hypot(dx, dy) > h * 1.2) { st.moved++; const b = boxes(g, 0, 0, 0), nb = boxes(g, dx, dy, 0), cx = (b[0].x0 + b[0].x1) / 2, cy = (b[0].y0 + b[0].y1) / 2; let best = nb[0].C[0], bd = Infinity; nb.forEach(B => B.C.forEach(p => { const d = Math.hypot(p[0] - cx, p[1] - cy); if (d < bd) { bd = d; best = p; } })); l0(cx, cy, 0, best[0], best[1], 0, g[0].layer, g[0].color); } };
    if (g[0].fix) { commit(0, 0); return; }
    const w = Math.max(...boxes(g, 0, 0, 0).map(b => b.x1 - b.x0)), gh = (g.length - 1) * 1.35 * h, C = [[0, 0]];
    const rot = g[0].o.rot ? g[0].o.rot * Math.PI / 180 : 0, ux = Math.cos(rot), uy = Math.sin(rot), vx = -uy, vy = ux;
    for (let n = 1; n <= 6; n++) { const d = n * h * 1.35 + (n > 1 ? gh : 0); C.push([vx * d, vy * d], [-vx * d, -vy * d]); if (n <= 2) { const e = n * (w + h * 0.6); C.push([ux * e, uy * e], [-ux * e, -uy * e]); } }
    let best = null; for (const [dx, dy] of C) { if ((dx || dy) && !inE(boxes(g, dx, dy, 0))) continue; if (ttHit(boxes(g, dx, dy, V124.gap))) continue; const nl = tlHit(boxes(g, dx, dy, -V124.shrink)); const sc = nl * 10 + Math.hypot(dx, dy) / h; if (!best || sc < best.sc) best = { dx, dy, sc, nl }; if (!nl) break; }
    if (!best) { st.tt++; commit(0, 0); return; } if (best.nl) st.tl++; commit(best.dx, best.dy); });
}
{ const _mk = makeDXFWriter; makeDXFWriter = function () {
  const D = _mk.apply(this, arguments); if (!D || typeof D.text !== 'function') return D;
  const t0 = D.text, l0 = D.line, p0 = D.poly, b0 = D.build, bb = D.beginBlock, eb = D.endBlock, Q = [], SEG = []; let blk = 0;
  const on = () => window.DXF_PKG && V124.avoid !== false && !blk;
  D.beginBlock = function () { blk++; return bb.apply(this, arguments); }; D.endBlock = function () { blk = Math.max(0, blk - 1); return eb.apply(this, arguments); };
  D.line = function (x1, y1, z1, x2, y2, z2, layer) { if (on() && [x1, y1, x2, y2].every(Number.isFinite) && !V118_FIX.test(String(layer))) SEG.push([x1, y1, x2, y2, layer]); return l0.apply(this, arguments); };
  D.poly = function (pts, layer, color, elev, closed) { if (on() && Array.isArray(pts) && !V118_FIX.test(String(layer))) { const P = pts.filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])); for (let i = 0; i + 1 < P.length; i++) SEG.push([P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], layer]); if (closed && P.length > 2) SEG.push([P[P.length - 1][0], P[P.length - 1][1], P[0][0], P[0][1], layer]); } return p0.apply(this, arguments); };
  D.text = function (x, y, h, str, layer, color, o) { o = o || {};
    if (blk && window.DXF_PKG && V124.avoid !== false) { const a0 = V118.avoid; V118.avoid = true; try { return t0.apply(this, arguments); } finally { V118.avoid = a0; } }   // 圖塊內：沿用 v11.8 逐字避讓
    if (!on() || !(h > 0) || !Number.isFinite(x) || !Number.isFinite(y) || !String(str ?? '').length) return t0.apply(this, arguments);
    Q.push({ x, y, h, str: String(str), layer, color, o, fix: V118_FIX.test(String(layer)) }); };
  D.build = function () { if (Q.length) { const T = Q.splice(0); try { v124Place(T, SEG, (...a) => t0.apply(D, a), (...a) => l0.apply(D, a)); } catch (e) { console.error('v124 place', e); } } return b0.apply(this, arguments); };
  return D;
}; }

/* ---------- 66 平面詳圖：每張模型空間放整份平面，只靠視埠取景（R2000）；R12 無視埠時改用「視埠範圍相交就畫」 ----------
   v12.2 依較小取景框裁切，但中心線圖塊（含所有樁號、結構物名稱）每張整塊帶 → 在模型空間看得到「梳子壩1」樁號字卻沒有壩。 */
if (typeof lyDetailSheets === 'function') { const _ld = lyDetailSheets; lyDetailSheets = function (P, PX) {
    const out = _ld.apply(this, arguments);
    try { const A = PKG_PAPER; out.forEach(s => { if (s.kind !== 'detail' || !s.parts || !s.parts[0] || !s.F) return; const F = s.F, k = F.S / 1000;
        const R = { x0: F.x0 + A.ix0 * k, x1: F.x0 + A.ix1 * k, y0: F.y0 + (A.iy0 + PKG_TB) * k, y1: F.y0 + A.iy1 * k };
        s.parts[0].ents = P.fmt !== 'r12' ? PX.ents.slice() : lyClip(PX.ents, R, 2 * k); }); } catch (e) { console.error('v124 detail clip', e); }
    return out; }; }

/* ---------- 65 縱斷面縮頁：同張分段基準高（斷基準 datum break） ----------
   每張固定畫滿 spanMax（1/500 時 174 m）；高程放不下時不再縮短張長，而是在同張切成數段，各段自己的 DATUM，
   斷開處畫虛線＋新高程尺。段界避開結構物 ±5 m。 */
function v124ProfRanges(a0, b0, spanMax, availZ, wL, wR) {
  const Z = (a, b) => pfZRangeIn(a, b, wL, wR), fit = (a, b) => { const z = Z(a, b); return !z || z.hi - z.lo <= availZ; }, RG = [];
  const ST = (state.structs || []).map(s => s.sta), secS = (state.sections || []).map(s => s.sta), okB = s => ST.every(t => Math.abs(t - s) > 5);
  for (let s0 = a0; s0 < b0 - 1e-6;) {
    let s1 = Math.min(b0, s0 + spanMax); if (b0 - s1 < 2) s1 = b0;
    const pn = []; let p0 = s0;
    while (p0 < s1 - 1e-6) {
      let p1 = s1; if (!fit(p0, p1)) { let lo = p0 + Math.min(25, s1 - p0), hi = s1; if (!fit(p0, lo)) p1 = lo; else { for (let it = 0; it < 30 && hi - lo > 0.5; it++) { const m = (lo + hi) / 2; if (fit(p0, m)) lo = m; else hi = m; } p1 = lo; }
        const c = secS.filter(s => s > p0 + 10 && s <= p1 + 1e-6 && okB(s)); if (c.length) p1 = c[c.length - 1]; if (s1 - p1 < 10) p1 = s1; }
      pn.push({ s0: p0, s1: p1, zr: Z(p0, p1) }); p0 = p1; if (pn.length >= 4 && p0 < s1) { pn[pn.length - 1].s1 = s1; pn[pn.length - 1].zr = Z(pn[pn.length - 1].s0, s1); break; }
    }
    const span = Math.max(...pn.map(p => p.zr ? p.zr.hi - p.zr.lo : 0)), zStep = [1, 2, 5, 10, 20].find(v => span / v <= 14) || 50, d0 = pn[0].zr ? Math.floor(pn[0].zr.lo / zStep) * zStep : 0;
    let lo = Infinity, hi = -Infinity; pn.forEach(p => { if (!p.zr) return; p.dd = Math.floor(p.zr.lo / zStep) * zStep - d0; lo = Math.min(lo, p.zr.lo - p.dd); hi = Math.max(hi, p.zr.hi - p.dd); });
    const r = [s0, s1, Number.isFinite(lo) ? { lo, hi } : Z(s0, s1)]; r.pn = pn; RG.push(r); s0 = s1;
  }
  return RG;
}
function v124DatumBreak(D, R, X, Y, datum, zStep, yB, yT, F, kH, Vs, pm, xP0) {   // yB／yT：紙上 mm；在 D 上就地包裝，依 x 所在段平移 y
  const pn = (R && R.pn) || []; if (pn.length < 2) return;
  const zr0 = pn[0].zr, d0 = zr0 ? Math.floor(zr0.lo / zStep) * zStep : datum;
  const sh = pn.map(p => (p.zr ? (Math.floor(p.zr.lo / zStep) * zStep - d0) : 0)), xb = pn.map(p => X(p.s0)), yb = F.y0 + yB * kH + 1e-6, yt = F.y0 + (yT - 4) * kH;
  const seg = x => { let j = 0; for (let i = 1; i < pn.length; i++) if (x >= xb[i] - 1e-9) j = i; return j; }, dy = j => sh[j] * 1000 / Vs * kH, mv = (x, y, j) => (y > yb && y < yt ? Math.max(yb, y - dy(j === undefined ? seg(x) : j)) : y);
  const l0 = D.line, p0 = D.poly, t0 = D.text, c0 = D.circle;
  D.line = function (x1, y1, z1, x2, y2, z2, ...r) { const a = seg(x1), b = seg(x2); if (a === b || !(Math.abs(x2 - x1) > 1e-9)) return l0.call(this, x1, mv(x1, y1, a), z1, x2, mv(x2, y2, a), z2, ...r);
    const k = a < b ? 1 : -1; let xa = x1, ya = y1; for (let j = a; j !== b; j += k) { const xc = xb[k > 0 ? j + 1 : j], t = (xc - x1) / (x2 - x1), yc = y1 + (y2 - y1) * t; l0.call(this, xa, mv(xa, ya, j), z1, xc, mv(xc, yc, j), z2, ...r); xa = xc; ya = yc; } return l0.call(this, xa, mv(xa, ya, b), z1, x2, mv(x2, y2, b), z2, ...r); };
  D.poly = function (pts, layer, color, elev, closed, ...r) { const P = (pts || []).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])); if (P.length < 2) return p0.apply(this, arguments);
    if (closed) { const cx = P.reduce((a, p) => a + p[0], 0) / P.length, j = seg(cx); return p0.call(this, P.map(p => [p[0], mv(p[0], p[1], j)]), layer, color, elev, closed, ...r); }
    let cur = [], cj = seg(P[0][0]); const flush = () => { if (cur.length >= 2) p0.call(this, cur, layer, color, elev, false, ...r); };
    cur.push([P[0][0], mv(P[0][0], P[0][1], cj)]);
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], j = seg(b[0]);
      if (j !== cj && Math.abs(b[0] - a[0]) > 1e-9) { const xc = xb[Math.max(j, cj)], t = (xc - a[0]) / (b[0] - a[0]), yc = a[1] + (b[1] - a[1]) * t; cur.push([xc, mv(xc, yc, cj)]); flush(); cur = [[xc, mv(xc, yc, j)]]; cj = j; }
      cur.push([b[0], mv(b[0], b[1], j)]); }
    flush(); };
  D.text = function (x, y, h, ...r) { return t0.call(this, x, mv(x, y), h, ...r); };
  D.circle = function (x, y, rr, ...r) { return c0.call(this, x, mv(x, y), rr, ...r); };
  // 斷基準記號：段界虛線＋本段高程尺＋DATUM
  for (let i = 1; i < pn.length; i++) { if (!pn[i].zr) continue; const x = xb[i], dj = d0 + sh[i], zt = Math.ceil(pn[i].zr.hi / zStep) * zStep, Yz = z => Y(z - sh[i]);
    l0.call(D, x, yb, 0, x, Math.min(yt, Yz(zt)), 0, 'PROF_AXIS', 7, 'DASHED');
    for (let z = dj; z <= zt + 1e-9; z += zStep) { const y = Yz(z); if (y >= yt) break; l0.call(D, x, y, 0, x + 1.5 * kH, y, 0, 'PROF_AXIS', 7); if (z > dj) t0.call(D, x + 2 * kH, y, 2.4 * kH, String(+z.toFixed(2)), 'PROF_AXIS', 7, { valign: 'm' }); }
    t0.call(D, x + 1 * kH, yb + 1 * kH, 2.6 * kH, `DATUM ${dj.toFixed(2)}`, 'PROF_AXIS', 7, {}); }
}

/* ---------- 68 出圖包各頁排滿 ---------- */
// 共用：層架式（shelf）首次適配遞減排版。units：[{w,h,…}]；回傳 [{ items:[{u,x,y(頂)}] }]，座標為可用區內（左上原點、y 向下）
function v124Shelf(units, UW, UH, gap) {
  const S = [], ord = units.map((u, i) => ({ u, i })).sort((a, b) => (b.u.h - a.u.h) || (a.i - b.i));
  ord.forEach(({ u }) => { let done = false;
    for (const s of S) { for (const L of s.L) if (u.h <= L.h + 1e-6 && L.x + u.w <= UW + 1e-6) { s.items.push({ u, x: L.x, y: L.y }); L.x += u.w + gap; done = true; break; }
      if (done) break; if (s.cy + u.h <= UH + 1e-6 && u.w <= UW + 1e-6) { const L = { y: s.cy, h: u.h, x: u.w + gap }; s.L.push(L); s.items.push({ u, x: 0, y: s.cy }); s.cy += u.h + gap; done = true; break; } }
    if (!done) { const L = { y: 0, h: u.h, x: u.w + gap }; S.push({ L: [L], cy: u.h + gap, items: [{ u, x: 0, y: 0 }] }); } });
  return S;
}
// 68a 橫斷面：出圖時左右只裁到最外側設計物＋留白（預設 5 m，state.pkg.secM 可設）；上下留白縮小
if (typeof lySecSheets === 'function') { const _ls = lySecSheets; lySecSheets = function (P) {
    const C0 = state.crossCrop, m = Number.isFinite(+((state.pkg || {}).secM)) && (state.pkg || {}).secM !== '' && (state.pkg || {}).secM != null ? Math.max(0, +state.pkg.secM) : 5;
    state.crossCrop = Object.assign({}, C0 || {}, { on: true, m });
    try { return _ls.apply(this, arguments); } finally { state.crossCrop = C0; } }; }
if (typeof lySecPads === 'function') { const _lp = lySecPads; lySecPads = function (grid) { const p = _lp.apply(this, arguments); return grid ? p : Object.assign({}, p, { t: 17, b: 15 }); }; }
// 68c 小張標準圖（護岸詳圖等）併張：相鄰小張若在較粗的比例（最多差 1.34 倍，如 1/150→1/200）下排得進一張就合併
function v124MergeStd(out) {
  try { const A = PKG_PAPER, U = PKG_U, res = [];
    const small = s => s && s.kind === 'std' && !s.parts && s.ents && s.ents.length && s.F && !s.warn;
    const lay = G => { const S = Math.max(...G.map(q => q.F.S)); if (G.some(q => q.F.S * 1.34 < S)) return null; const k = S / 1000, UW = (U.x1 - U.x0 - 6) * k, UH = (U.y1 - U.y0 - 6) * k, gap = 5 * k;
      const units = G.map(q => { const b = pkgBB(q.ents); return b ? { q, b, w: b.x1 - b.x0, h: b.y1 - b.y0 } : null; }); if (units.some(u => !u)) return null;
      const L = v124Shelf(units, UW, UH, gap); return L.length === 1 ? { S, k, UW, UH, sh: L[0] } : null; };
    const emit = G => { if (G.length < 2) { res.push(...G); return; } const r = lay(G), { S, k, UW, UH, sh } = r, ux0 = (U.x0 + 3) * k, uy1 = (U.y1 - 3) * k;
      const tw = Math.max(...sh.items.map(t => t.x + t.u.w)), th = Math.max(...sh.items.map(t => t.y + t.u.h)), ox = ux0 + (UW - tw) / 2, oy = uy1 - (UH - th) / 2;
      const parts = sh.items.map(t => ({ X: t.u.q.X, ents: t.u.q.ents, dx: ox + t.x - t.u.b.x0, dy: oy - t.y - t.u.b.y1 }));
      res.push({ kind: 'std', title: G.map(q => q.title).join('、'), X: G[0].X, ents: [], parts, F: { x0: 0, y0: 0, w: A.W * k, h: A.H * k, S }, scale: pkgSc(S), warn: '' }); };
    let G = [];
    out.forEach(s => { if (!small(s)) { emit(G); G = []; res.push(s); return; } if (G.length && lay(G.concat([s]))) G.push(s); else { emit(G); G = [s]; } });
    emit(G); return res; } catch (e) { console.error('v124 merge std', e); return out; }
}
if (typeof pkgSheets === 'function') { const _ps = pkgSheets; pkgSheets = function (P) { const out = _ps.apply(this, arguments); return (state.pkg || {}).noMerge ? out : v124MergeStd(out); }; }

/* ---------- 64 匯出 HEC-RAS（.prj／.g01／.f01／.p01，HEC-RAS 6.x 文字格式，SI 單位） ----------
   斷面＝目前斷面（設計後斷面）；HEC 站距由「面向下游的左岸」起算；RS＝自下游端起算的沿中心線距離。
   壩、副壩轉內嵌堰（Inline Structure）：堰頂＝溢洪口底、寬＝溢洪口底寬、兩側 1:s1 斜到壩頂。 */
const V124H = { river: 'DiZhu', reach: 'Main' };
function v124F(v, w, d) { let s = Number.isFinite(+v) ? (+v).toFixed(d) : ''; if (s.length > w) s = (+v).toPrecision(Math.max(1, w - 2)); if (s.startsWith('0.')) s = s.slice(1); else if (s.startsWith('-0.')) s = '-' + s.slice(2); return s.padStart(w).slice(-w); }
function v124Rows(vals, per, w, d) { const out = []; for (let i = 0; i < vals.length; i += per) out.push(vals.slice(i, i + per).map(v => v124F(v, w, d)).join('')); return out; }
function v124RS(v) { return (+v).toFixed(2).replace(/\.?0+$/, '') || '0'; }
function v124HecData() {
  const secs = (state.sections || []).filter(s => s.samples && s.samples.length > 1); if (secs.length < 2) return { err: '斷面不足 2 個，請先建立中心線與斷面。' };
  const dir = hyFlowDir(), al = state.alignment, a0 = al.startSta, b0 = al.endSta, RSof = s => (dir > 0 ? b0 - s : s - a0);
  const ord = s => (s.side === 'post' || s.side === 'dn' ? 1 : 0), S = secs.slice().sort((a, b) => dir * (a.sta - b.sta) || dir * (ord(a) - ord(b)));   // 上游 → 下游
  const XS = [], used = new Set();
  S.forEach(sec => { if (!sec.side && S.some(q => q !== sec && q.side && Math.abs(q.sta - sec.sta) < 0.03)) return;   // 壩址有上／下游斷面時，壩身中間那個不寫
    const g = hyGeoSec(sec), P = getPointAndNormalAtStation(sec.sta); if (!P) return;
    const L2H = o => (dir > 0 ? o : -o);   // 本系統偏距（左負右正）→ 面向下游由左而右遞增
    let pts = g.off.map((o, i) => [L2H(o), g.z[i]]).sort((a, b) => a[0] - b[0]); const o0 = pts[0][0]; pts = pts.map(p => [p[0] - o0, p[1]]).filter((p, i, A) => !i || p[0] - A[i - 1][0] > 1e-3);
    const bL = dir > 0 ? -g.bl : g.br, bR = dir > 0 ? g.br : -g.bl, BL = Math.min(L2H(-g.bl), L2H(g.br)) - o0, BR = Math.max(L2H(-g.bl), L2H(g.br)) - o0; void bL; void bR;
    const nLft = dir > 0 ? g.nL : g.nR, nRgt = dir > 0 ? g.nR : g.nL;
    let rs = RSof(sec.sta); const k = v124RS(rs); if (used.has(k)) rs += (ord(sec) ? -0.05 : 0.05) * (dir > 0 ? 1 : 1); used.add(v124RS(rs));
    const w0 = [P.x - P.nx * (dir > 0 ? o0 : -o0), P.y - P.ny * (dir > 0 ? o0 : -o0)], oE = pts[pts.length - 1][0] + o0, w1 = [P.x - P.nx * (dir > 0 ? oE : -oE), P.y - P.ny * (dir > 0 ? oE : -oE)];
    XS.push({ sec, rs, pts, BL: Math.max(pts[0][0], Math.min(BL, BR)), BR: Math.min(pts[pts.length - 1][0], Math.max(BL, BR)), n: [nLft, g.nM, nRgt], cut: [w0, w1], o0, dir }); });
  // 壩：前後斷面（同樁號）拉開成「壩頂寬＋各 0.5 m」，好放內嵌堰
  const D = (typeof hyDams === 'function' ? hyDams() : []).map(st => ({ st, rs: RSof(st.sta), cw: Math.max(0.5, +st.p.b || 1.5) }));
  D.forEach(d => XS.forEach(x => { if (Math.abs(RSof(x.sec.sta) - d.rs) < 0.06) x.rs = d.rs + (ord(x.sec) ? -1 : 1) * (d.cw / 2 + 0.5); }));
  XS.sort((a, b) => b.rs - a.rs); for (let i = 1; i < XS.length; i++) if (XS[i].rs >= XS[i - 1].rs - 0.009) XS[i].rs = XS[i - 1].rs - 0.01;
  XS.forEach((x, i) => { x.L = i < XS.length - 1 ? Math.max(0, x.rs - XS[i + 1].rs) : 0; });
  // 內嵌堰（壩、副壩）：堰頂＝溢洪口底，寬＝溢洪口底寬，兩側 1:s1 至壩頂
  const IW = []; D.forEach(({ st, rs, cw }) => { const up = XS.filter(x => x.rs > rs + 1e-6).pop(), dn = XS.find(x => x.rs < rs - 1e-6); if (!up || !dn) return;
    const pl = stPlace(st), w = Math.max(0.1, +st.p.w || 1), s1 = Math.max(0, +st.p.s1 || 0), zt = Math.max(pl.zWL || pl.zTop, pl.zWR || pl.zTop, pl.zS + 0.3), c = (up.dir > 0 ? 1 : -1) * (st.dir || 1) * (st.p.off || 0) - up.o0;
    const a = up.pts[0][0], b = up.pts[up.pts.length - 1][0], h = zt - pl.zS, se = [[a, zt], [c - w / 2 - s1 * h, zt], [c - w / 2, pl.zS], [c + w / 2, pl.zS], [c + w / 2 + s1 * h, zt], [b, zt]].filter((p, i, A) => p[0] >= a - 1e-6 && p[0] <= b + 1e-6 && (!i || p[0] > A[i - 1][0] + 1e-3));
    const wd = Math.min(cw, Math.max(0.1, up.L - 0.2)), dist = Math.max(0, Math.min(up.rs - rs - wd / 2, up.L - wd - 0.1));
    IW.push({ st, rs: up.rs - dist - wd / 2, se, wd, dist }); });
  // 中心線（上游 → 下游）
  const reach = []; for (let i = 0; i <= 200; i++) { const s = dir > 0 ? a0 + (b0 - a0) * i / 200 : b0 - (b0 - a0) * i / 200, p = getPointAndNormalAtStation(s); if (p) reach.push([p.x, p.y]); }
  return { XS, IW, reach, dir };
}
function v124HecFiles(base) {
  const H = v124HecData(); if (H.err) return H; const R = V124H, nl = '\r\n', rr = R.river.padEnd(16) + ',' + R.reach.padEnd(16);
  const G = [`Geom Title=${base} DiZhu`, 'Program Version=6.60'];
  const xs = H.reach.map(p => p[0]), ys = H.reach.map(p => p[1]); G.push(`Viewing Rectangle= ${Math.min(...xs)} , ${Math.max(...xs)} , ${Math.max(...ys)} , ${Math.min(...ys)} `, '');
  G.push(`River Reach=${rr}`, `Reach XY= ${H.reach.length} `); for (let i = 0; i < H.reach.length; i += 2) G.push(H.reach.slice(i, i + 2).map(p => v124F(p[0], 16, 6) + v124F(p[1], 16, 6)).join(''));
  const mid = H.reach[Math.floor(H.reach.length / 2)]; G.push(`Rch Text X Y=${mid[0]},${mid[1]}`, 'Reverse River Text= 0 ', '');
  const nodes = H.XS.map(x => ({ t: 1, x })).concat(H.IW.map(w => ({ t: 5, w }))).sort((a, b) => (b.t === 1 ? b.x.rs : b.w.rs) - (a.t === 1 ? a.x.rs : a.w.rs));
  nodes.forEach(nd => { if (nd.t === 1) { const x = nd.x;
      G.push(`Type RM Length L Ch R = 1 ,${v124RS(x.rs).padEnd(8)},${x.L.toFixed(2)},${x.L.toFixed(2)},${x.L.toFixed(2)}`, 'BEGIN DESCRIPTION:', `DiZhu ${formatStation(x.sec.sta)}${x.sec.side ? ' ' + x.sec.side : ''}`, 'END DESCRIPTION:');
      G.push('XS GIS Cut Line=2', v124F(x.cut[0][0], 16, 6) + v124F(x.cut[0][1], 16, 6) + v124F(x.cut[1][0], 16, 6) + v124F(x.cut[1][1], 16, 6));
      G.push(`#Sta/Elev= ${x.pts.length} `, ...v124Rows([].concat(...x.pts), 10, 8, 2));
      const BL = +x.BL.toFixed(2), BR = +x.BR.toFixed(2), M = [[x.pts[0][0], x.n[0]], [BL, x.n[1]], [BR, x.n[2]]].filter((m, i, A) => !i || m[0] > A[i - 1][0] + 1e-3);
      G.push(`#Mann= ${M.length} , 0 , 0 `, ...v124Rows([].concat(...M.map(m => [m[0], m[1], 0])), 9, 8, 3));
      G.push(`Bank Sta=${BL},${BR}`, 'XS Rating Curve= 0 ,0', 'Exp/Cntr=0.3,0.1', ''); }
    else { const w = nd.w; G.push(`Type RM Length L Ch R = 5 ,${v124RS(w.rs).padEnd(8)},,,`, 'BEGIN DESCRIPTION:', `DiZhu dam ${formatStation(w.st.sta)}`, 'END DESCRIPTION:');
      G.push(`IW Dist,WD,Coef,Skew,MaxSub,Min_El,Is_Ogee,SpillHt,DesHd= ${w.dist.toFixed(2)} ,${w.wd.toFixed(2)} ,${(2 / 3 * (+state.hy.weirC || 0.6) * Math.sqrt(2 * 9.81)).toFixed(3)} ,0 ,.95 ,,0,,`);
      G.push(`#Inline Weir SE= ${w.se.length} `, ...v124Rows([].concat(...w.se), 10, 8, 2), 'IW Pilot Flow=0', ''); } });
  G.push('Use User Specified Reach Order=0', 'GIS Ratio Cuts To Invert=-1', 'GIS Limit At Bridges=0', 'Composite Channel Slope=5', '');
  // 流量
  const K = hyKeys(), up = H.XS[0], F = [`Flow Title=${base} DiZhu`, 'Program Version=6.60', `Number of Profiles= ${K.length} `, 'Profile Names=' + K.map(k => String(hyNm(k)).replace(/,/g, ' ')).join(',')];
  let last = null; H.XS.forEach(x => { const q = K.map(k => hyQAt(x.sec.sta, k)); const sg = q.join(','); if (sg !== last && (q.some(v => v > 0) || last === null)) { F.push(`River Rch & RM=${R.river},${R.reach.padEnd(16)},${v124RS(x.rs).padEnd(8)}`, ...v124Rows(q, 10, 8, 2)); last = sg; } }); void up;
  const dn = H.XS[H.XS.length - 1], sAt = (a, b) => Math.abs((a.sec.desCenterZ - b.sec.desCenterZ) / ((a.rs - b.rs) || 1));
  const sUp = Math.max(0.001, sAt(H.XS[0], H.XS[Math.min(3, H.XS.length - 1)])), sDn = Math.max(0.001, sAt(H.XS[Math.max(0, H.XS.length - 4)], dn));
  K.forEach((k, i) => { const b = (state.hy.bc || {})[k] || {}, Su = hyNum(b.Su) > 0 ? +b.Su : sUp; F.push(`Boundary for River Rch & Prof#=${R.river},${R.reach.padEnd(16)}, ${i + 1} `, 'Up Type= 3 ', `Up Slope=${(+Su).toFixed(4)}`);
    if (b.m === 'wse' && hyNum(b.w) !== null && Number.isFinite(+b.w)) F.push('Dn Type= 1 ', `Dn Known WS=${(+b.w).toFixed(3)}`); else if (b.m === 'crit') F.push('Dn Type= 2 '); else F.push('Dn Type= 3 ', `Dn Slope=${(hyNum(b.S) > 0 ? +b.S : sDn).toFixed(4)}`); });
  F.push('');
  const PL = [`Plan Title=${base} DiZhu`, 'Program Version=6.60', `Short Identifier=${(base + ' DiZhu').slice(0, 24).padEnd(80)}`, 'Simulation Date=,,,', 'Geom File=g01', 'Flow File=f01', 'Mixed Flow', 'K Sum by GR= 0 ', 'Std Step Tol= 0.003 ', 'Critical Tol= 0.003 ', 'Num of Std Step Trials= 20 ', 'Max Error Tol= 0.1 ', 'Flow Tol Ratio= 0.001 ', 'Friction Slope Method= 1 ', 'Parabolic Critical Depth', 'Run HTab= 1 ', 'Run UNet= 0 ', 'Run Sediment= 0 ', 'Run PostProcess= 0 ', 'Run WQNet= 0 ', 'Run RASMapper= 0 ', ''];
  const PR = [`Proj Title=${base}`, 'Current Plan=p01', 'Default Exp/Contr=0.3,0.1', 'SI Units', 'Geom File=g01', 'Flow File=f01', 'Plan File=p01', 'Y Axis Title=Elevation', 'X Axis Title(PF)=Main Channel Distance', 'X Axis Title(XS)=Station', 'BEGIN DESCRIPTION:', 'Exported by DiZhu', 'END DESCRIPTION:', ''];
  const j = L => L.join(nl);
  const noQ = !H.XS.some(x => K.some(k => hyQAt(x.sec.sta, k) > 0));
  return { noQ, files: [{ name: base + '.prj', data: j(PR) }, { name: base + '.g01', data: j(G) }, { name: base + '.f01', data: j(F) }, { name: base + '.p01', data: j(PL) }], nXS: H.XS.length, nIW: H.IW.length };
}
function v124HecExport() {
  const base = (String((state.pkg && state.pkg.proj) || '') .replace(/[^A-Za-z0-9_]/g, '') || 'DiZhu').slice(0, 16), R = v124HecFiles(base);
  if (R.err) { updateStatus('⚠ ' + R.err); return; }
  downloadBlob(xlZip(R.files), base + '_HEC-RAS.zip', 'application/zip');
  updateStatus(`📤 已匯出 HEC-RAS：${R.nXS} 個斷面、${R.nIW} 座壩（內嵌堰）、${hyKeys().length} 個流量剖面。解壓後用 HEC-RAS 開 ${base}.prj。` + (R.noQ ? '　⚠ 水力卡尚未輸入流量，流量檔寫 0，請先在水力卡填 Q 再匯出。' : ''));
}
{ const _hp = hyPanelUI; hyPanelUI = function () { const r = _hp.apply(this, arguments);
    try { const b = document.querySelector('button[onclick="hyClear()"]'); if (b && !document.getElementById('v124HecBtn')) b.insertAdjacentHTML('afterend', '<button id="v124HecBtn" class="btn" style="width:100%;margin-top:4px;" title="寫出 HEC-RAS 專案（.prj／.g01 斷面＋岸點＋曼寧 n＋壩內嵌堰／.f01 各重現期流量＋邊界／.p01），HEC-RAS 直接開 .prj" onclick="v124HecExport()">📤 匯出 HEC-RAS（.prj／.g01／.f01／.p01）</button>'); } catch (e) { }
    return r; }; }

/* 說明書下載（設定選單）：網站上的 PDF 隨每版更新 */
const V124_MAN = (/github\.io$/.test(location.hostname) ? new URL('DiZhu_manual.pdf', location.href).href : 'https://kachu87-hub.github.io/dizhu/DiZhu_manual.pdf');
function v124ManUI() {
  const pop = document.getElementById('uimSetPop'); if (!pop || pop.querySelector('#v124Man')) return;
  const d = document.createElement('div');
  d.innerHTML = `<a id="v124Man" class="uim-row" href="${V124_MAN}" target="_blank" rel="noopener" download style="gap:6px;padding:4px 2px;color:#0e7490;font-size:13px;font-weight:600;text-decoration:none;display:flex;" title="下載最新版操作說明書（PDF，需網路）">📖 操作說明書（PDF 下載）</a>`;
  pop.appendChild(d);
}
window.addEventListener('load', () => { [200, 1400, 3200].forEach(t => setTimeout(() => { try { v124ManUI(); } catch (e) { } }, t)); });
if (typeof uimPop === 'function') { const _up4 = uimPop; uimPop = function () { try { v124ManUI(); } catch (e) { } return _up4.apply(this, arguments); }; }
