/* ============================================================================
   v9.0 崩塌地坡面工項（slpmod.js，串在最後）　依 dizhu/v90_req/38 號方案 (a)(b)(c)
   (a) 每個崩塌地案件可有多個工項：面（m²）、線（m）、點（座）；工程內容、工項總表自動帶出
       舊專案／新案件的「整治區」自動成為第一個面狀工項（A 區），數字不變
   (b) 斜面積：實測三角網逐塊與分區多邊形相交，海龍公式（三維斜距）算每塊面積，逐塊編號（A1、A2…）
       → 數量表另一張工作表「坡面三角網面積（海龍公式）」，可人工複核；三角網未涵蓋時退回細網格
   (c) 地表粗糙係數 k：每個面狀工項一個，預設 1.0；k≠1 時圖上、表上、工程內容一律寫「A＝原面積×k＝結果」
   修正：工程內容原把崩塌地寫成「共 X m」（基準線＋擋土牆長），改為依工項 A＝／L＝／座
   ============================================================================ */
const SLP_NAMES = ['整治區', '刷坡及危木處理', '坡面整理', '噴凝土護坡', '掛網噴植', '無框架錨索護坡', '自鑽式岩栓', '自由梁護坡', '植生（撒播草籽）', '消能式落石防護網', '防落石柵', '新設護欄', '既有護欄補強', '噴漿溝', '截水溝', '警告標誌牌'];
const SLP_KIND = { area: '面', line: '線', point: '點' };
const SLP_COL = ['#f97316', '#22c55e', '#38bdf8', '#e879f9', '#facc15', '#f43f5e', '#a3e635', '#2dd4bf'];
const SLP = { open: false, showTin: false, selK: -1 };   // v9.1 selK：展開編輯的工項（其餘一行摘要）
DZ_TOOLS.push('SLP_DRAW');
const slpR2 = v => Math.round(v * 100) / 100;
const slpFmt = v => (Number.isFinite(v) ? slpR2(v).toFixed(2) : '—');

function slpGuessKind(name) { return /防護網|落石柵|護欄|溝|牆/.test(name) ? 'line' : /標誌|牌|座/.test(name) ? 'point' : 'area'; }
function slpDefItems() { return [{ id: 'I' + Math.random().toString(36).slice(2, 7), code: 'A', name: '整治區', kind: 'area', geo: 'zone', pts: [], ranges: '', measure: 'slope', calc: 'grid', k: 1, n: 0, showEL: true }]; }   // 整治區預設細網格＝v8.8 原值；新增分區預設三角網逐塊
function slpNormItem(o, i) {
  o = o || {}; const kind = SLP_KIND[o.kind] ? o.kind : 'area', k = parseFloat(o.k);
  return { id: o.id || ('I' + Math.random().toString(36).slice(2, 7)), code: String(o.code || String.fromCharCode(65 + (i % 26))), name: String(o.name || '工項'), kind,
    geo: kind === 'area' ? (o.geo === 'poly' ? 'poly' : 'zone') : kind === 'line' ? (['poly', 'cl', 'bl'].includes(o.geo) ? o.geo : 'poly') : 'pts',
    pts: Array.isArray(o.pts) ? o.pts.map(p => [+p[0], +p[1]]) : [], ranges: String(o.ranges || ''),
    measure: kind === 'area' ? (o.measure === 'plan' ? 'plan' : 'slope') : kind === 'line' ? (['plan', 'slope', 'both'].includes(o.measure) ? o.measure : 'plan') : 'count',
    calc: o.calc === 'grid' ? 'grid' : 'tin', k: Number.isFinite(k) && k > 0 ? k : 1, n: Math.max(0, Math.round(+o.n || 0)), showEL: o.showEL !== false };
}
function slpItems(c) { if (!c) return []; if (!Array.isArray(c.items)) c.items = slpDefItems(); return c.items; }

/* ---------- 幾何 ---------- */
function slpRanges(txt) {   // 「20-104, 122-170」或「0K+020～0K+104」→ [[a,b]]
  const num = t => { t = String(t).trim(); const m = t.match(/^(\d+)\s*[Kk]\s*\+\s*([\d.]+)$/); return m ? +m[1] * 1000 + parseFloat(m[2]) : parseFloat(t); };
  return String(txt || '').split(/[,，;；及、]/).map(s => s.split(/\s*[~～\-－]\s*(?=\d)/)).filter(a => a.length === 2).map(([a, b]) => [num(a), num(b)]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(b - a) > 1e-6).map(([a, b]) => [Math.min(a, b), Math.max(a, b)]);
}
function slpLinePaths(c, it) {   // 線狀工項 → 平面折線陣列（樁號區間沿中心線或基準線取樣）
  if (it.geo === 'poly') return it.pts.length > 1 ? [it.pts] : [];
  const R = slpRanges(it.ranges); if (!R.length) return [];
  if (it.geo === 'bl') { const P = c.bl || []; if (P.length < 2) return []; const L = dzPolyLen(P); return R.map(([a, b]) => dzBlSub(P, Math.max(0, a), Math.min(L, b), 0)).filter(q => q.length > 1); }
  const al = state.alignment; if (!al || !al.segments || !al.segments.length) return [];
  return R.map(([a, b]) => { a = Math.max(a, al.startSta); b = Math.min(b, al.endSta); const out = []; if (b - a < 1e-6) return out; const n = Math.max(2, Math.ceil((b - a) / 1)); for (let i = 0; i <= n; i++) { const g = getPointAndNormalAtStation(a + (b - a) * i / n); if (g) out.push([g.x, g.y]); } return out; }).filter(q => q.length > 1);
}
function slpAreaPoly(c, it) { const P = it.geo === 'zone' ? (c.zone || []) : it.pts; return P.length > 2 ? P : null; }
function slpCentroid(P) { let A = 0, x = 0, y = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], f = a[0] * b[1] - b[0] * a[1]; A += f; x += (a[0] + b[0]) * f; y += (a[1] + b[1]) * f; } return Math.abs(A) > 1e-9 ? [x / (3 * A), y / (3 * A)] : [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length]; }
function slpInPoly(P, x, y) { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) o = !o; } return o; }
function slpELRange(P) {   // 分區內最低～最高地面高：內部格點＋邊界取樣＋三角網頂點
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), N = 40; let lo = Infinity, hi = -Infinity;
  const tk = z => { if (Number.isFinite(z)) { lo = Math.min(lo, z); hi = Math.max(hi, z); } };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N, y = y0 + (y1 - y0) * j / N; if (slpInPoly(P, x, y)) tk(dzZn(x, y)); }
  P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1)); for (let k = 0; k < n; k++) tk(dzZn(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)); });
  (state.points || []).forEach(p => { if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1 && slpInPoly(P, p.x, p.y)) tk(p.z); });
  return lo <= hi ? { lo, hi } : null;
}
function slpSlopeLen(P) { let L = 0, L3 = 0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 0.5)); L += d; let za = dzZn(a[0], a[1]);
    for (let k = 1; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, zb = dzZn(x, y), dd = d / n; L3 += Number.isFinite(za) && Number.isFinite(zb) ? Math.hypot(dd, zb - za) : dd; za = zb; } }
  return { L, L3 };
}

/* ---------- (b) 三角網逐塊：海龍公式 ---------- */
function slpTinTris(P) {   // 回傳 {rows:[{no, v:[i,j,k]|null, a,b,c,s,A3full,A2full,A2cut,A3cut,cut}], src, A2, A3, cover}
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys), A2poly = dzPolyArea(P), rows = [];
  const one = (V, ids) => { const a2 = Math.abs((V[1][0] - V[0][0]) * (V[2][1] - V[0][1]) - (V[2][0] - V[0][0]) * (V[1][1] - V[0][1])) / 2; if (a2 < 1e-9) return;
    const cut = tcoClip(P.map(p => [p[0], p[1]]), V.map(v => [v[0], v[1]])), ac = cut.length > 2 ? dzPolyArea(cut) : 0; if (ac < 1e-7) return;
    const E = [[V[0], V[1]], [V[1], V[2]], [V[2], V[0]]].map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])), s = (E[0] + E[1] + E[2]) / 2, A3 = dzHeron(V[0], V[1], V[2]), full = Math.abs(ac - a2) < Math.max(1e-6, a2 * 1e-6);
    rows.push({ v: ids, a: E[0], b: E[1], c: E[2], s, A3full: A3, A2full: a2, A2cut: full ? a2 : ac, A3cut: full ? A3 : ac * A3 / a2, cut: !full, cx: (V[0][0] + V[1][0] + V[2][0]) / 3, cy: (V[0][1] + V[1][1] + V[2][1]) / 3, poly: full ? V.map(v => [v[0], v[1]]) : cut }); };
  const T = state.triangles || [], Pp = state.points || []; let src = 'tin';
  T.forEach(t => { const a = Pp[t.a], b = Pp[t.b], c = Pp[t.c]; if (!a || !b || !c) return; if (Math.max(a.x, b.x, c.x) < bx0 || Math.min(a.x, b.x, c.x) > bx1 || Math.max(a.y, b.y, c.y) < by0 || Math.min(a.y, b.y, c.y) > by1) return;
    if (![a.z, b.z, c.z].every(Number.isFinite)) return; one([[a.x, a.y, a.z], [b.x, b.y, b.z], [c.x, c.y, c.z]], [t.a, t.b, t.c]); });
  let cov = rows.reduce((s, r) => s + r.A2cut, 0) / (A2poly || 1);
  if (cov < 0.005 && state.dzDem && state.dzDemOn) {   // 無實測三角網 → DEM 格網切三角形（每格兩塊）
    rows.length = 0; src = 'dem'; const h = Math.max(1, Math.abs(state.dzDem.dx) || 20), nx = Math.ceil((bx1 - bx0) / h) + 1, ny = Math.ceil((by1 - by0) / h) + 1, Z = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) Z.push(dzDemZ(bx0 + i * h, by0 + j * h));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i, X0 = bx0 + i * h, Y0 = by0 + j * h, v = [[X0, Y0, Z[k]], [X0 + h, Y0, Z[k + 1]], [X0 + h, Y0 + h, Z[k + nx + 2]], [X0, Y0 + h, Z[k + nx + 1]]];
      [[0, 1, 2], [0, 2, 3]].forEach(q => { const V = q.map(m => v[m]); if (V.every(t => t[2] !== null && Number.isFinite(t[2]))) one(V, null); }); }
    cov = rows.reduce((s, r) => s + r.A2cut, 0) / (A2poly || 1);
  }
  // 編號：由上而下（依三角形大小分列）、由左而右
  const band = Math.max(0.5, Math.sqrt(2 * rows.reduce((s, r) => s + r.A2full, 0) / Math.max(1, rows.length)));
  rows.sort((p, q) => (Math.floor(-p.cy / band) - Math.floor(-q.cy / band)) || (p.cx - q.cx)); rows.forEach((r, i) => { r.no = i + 1; });
  return { rows, src, A2: rows.reduce((s, r) => s + r.A2cut, 0), A3: rows.reduce((s, r) => s + r.A3cut, 0), cover: cov, A2poly };
}
const SLP_CACHE = new Map();
/* 整治區工項選「三角網逐塊」時，案件的斜面積（原圖標註、案件表、自由梁護坡）一併改用逐塊合計，全案數字一致 */
const SLP_CC0 = dzCaseCalc;
dzCaseCalc = function (c) { const g = SLP_CC0(c); try { const it = slpItems(c).find(q => q.kind === 'area' && q.geo === 'zone'); if (!g || !it || it.measure !== 'slope' || it.calc !== 'tin') return g; const r = slpCalc(c, it); if (!r.ok || !r.useT) return g;
  return Object.assign({}, g, { As: r.As, slope: r.slope, slpTin: r.T.rows.length, slpSrc: r.T.src, gridAs: g.As }); } catch (e) { return g; } };
function slpCalc(c, it) {   // → 數量與說明
  const key = JSON.stringify([it, it.geo === 'zone' ? c.zone : 0, it.geo === 'bl' ? c.bl : 0, (state.triangles || []).length, (state.points || []).length, state.dzDem ? state.dzDem.name + state.dzDem.nx : '', state.dzDemOn, state.dzCtrl, it.geo === 'cl' ? [state.clCur, (state.alignment || {}).totalLength] : 0]);
  const hit = SLP_CACHE.get(it.id); if (hit && hit.key === key) return hit.r;
  let r;
  if (it.kind === 'area') {
    const P = slpAreaPoly(c, it);
    if (!P) r = { ok: false, msg: it.geo === 'zone' ? '整治區未圈定' : '分區未畫' };
    else { const g = it.geo === 'zone' ? SLP_CC0(c) : dzSlopeArea(P), T = slpTinTris(P), useT = it.calc === 'tin' && T.rows.length && T.cover > 0.995,
        As = useT ? T.A3 : (g ? g.As : 0), A2 = g ? g.A2 : dzPolyArea(P), base = it.measure === 'plan' ? A2 : As, b2 = slpR2(base), q = slpR2(b2 * it.k), el = it.showEL ? slpELRange(P) : null;
      r = { ok: true, u: 'm²', A2, As, Agrid: g ? g.As : null, T, useT, base: b2, q, el, slope: A2 > 0 && As > 0 ? Math.acos(Math.min(1, A2 / As)) * 180 / Math.PI : 0, P,
        how: it.measure === 'plan' ? '平面積（水平投影）' : useT ? `斜面積＝${T.src === 'dem' ? 'DEM 格網' : '實測三角網'}逐塊海龍公式（${T.rows.length} 塊，見「坡面三角網面積」表）` : `斜面積＝細網格海龍公式（網格 ${g ? dzF(g.h, 2) : '—'} m）${it.calc === 'tin' ? `；三角網只涵蓋 ${dzF(T.cover * 100, 1)}%，改用細網格` : ''}` }; }
  } else if (it.kind === 'line') {
    const Ps = slpLinePaths(c, it); if (!Ps.length) r = { ok: false, msg: it.geo === 'poly' ? '線未畫' : '樁號區間未填或超出' + (it.geo === 'bl' ? '基準線' : '中心線') };
    else { let L = 0, L3 = 0; Ps.forEach(P => { const q = slpSlopeLen(P); L += q.L; L3 += q.L3; }); const base = slpR2(it.measure === 'slope' ? L3 : L); r = { ok: true, u: 'm', L, L3, base, q: base, Ps, how: it.measure === 'slope' ? '斜長（沿地面）' : '平面長' }; }
  } else { const n = it.pts.length || it.n; r = n > 0 ? { ok: true, u: '座', q: Math.round(n), base: Math.round(n), how: it.pts.length ? '平面點位數' : '手填座數' } : { ok: false, msg: '未點位置也未填座數' }; }
  SLP_CACHE.set(it.id, { key, r }); return r;
}
function slpQtyText(it, r, dxf) {   // 「A=1761.62×1.2=2113.94m2」
  const m2 = dxf ? 'm2' : 'm²'; if (!r || !r.ok) return '';
  if (it.kind === 'area') return it.k !== 1 ? `A=${slpFmt(r.base)}×${it.k}=${slpFmt(r.q)}${m2}` : `A=${slpFmt(r.q)}${m2}`;
  if (it.kind === 'line') { const t = `L=${slpFmt(r.q)}m`; return it.measure === 'both' ? `${t}（斜長=${slpFmt(r.L3)}m）` : it.measure === 'slope' ? `${t}（斜長）` : t; }
  return `${r.q}座`;
}
function slpRangeTxt(it) { if (it.kind !== 'line' || it.geo === 'poly') return ''; const R = slpRanges(it.ranges); return R.length ? `（${R.map(([a, b]) => `${formatStation(a)}～${formatStation(b)}`).join('及')}）` : ''; }
function slpLabel(c, it, r, dxf) { const el = r && r.el ? `（EL=${Math.round(r.el.lo)}～${Math.round(r.el.hi)}m）` : ''; return `${it.name}${el},${slpQtyText(it, r, dxf)}${slpRangeTxt(it)}`; }

/* ---------- 平面圖（畫面） ---------- */
(function () {
  const _dp = dzDrawPlan; dzDrawPlan = function () { _dp.apply(this, arguments); try { slpDrawPlan(); } catch (e) { console.error('slpDrawPlan', e); } };
})();
function slpDrawPlan() {
  if (state.viewMode !== '2D') return; const S = (x, y) => worldToScreen2D(x, y);
  const path = (P, cl) => { ctx.beginPath(); P.forEach((p, i) => { const s = S(p[0], p[1]); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); if (cl) ctx.closePath(); };
  const txt = (t, x, y, col, b) => { ctx.font = `${b ? 'bold ' : ''}11px "Noto Sans TC"`; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,10,15,0.9)'; ctx.strokeText(t, x, y); ctx.fillStyle = col; ctx.fillText(t, x, y); };
  state.dzCases.forEach((c, ci) => { const sel = ci === state.dzSel;
    slpItems(c).forEach((it, k) => { const r = slpCalc(c, it), col = SLP_COL[k % SLP_COL.length]; if (!r.ok) return; ctx.save();
      if (it.kind === 'area') { const zoneDef = it.geo === 'zone' && it.name === '整治區' && it.k === 1;   // 預設整治區：原圖已畫，只補 EL 與係數
        if (!zoneDef) { path(r.P, true); ctx.fillStyle = col + '22'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = sel ? 2 : 1.4; ctx.setLineDash([6, 3]); ctx.stroke(); ctx.setLineDash([]); }
        const zd = it.geo === 'zone' && it.name === '整治區', m = zd ? [r.P.reduce((a, p) => a + p[0], 0) / r.P.length, r.P.reduce((a, p) => a + p[1], 0) / r.P.length] : slpCentroid(r.P), s = S(m[0], m[1]); let y = s.y + (zd ? 23 : 0);   // 整治區：原圖已有名稱與面積，只補係數算式與 EL
        if (!zoneDef) { txt(`${it.code}區 ${it.name},${slpQtyText(it, r)}`, s.x, y, col, true); y += 14; } if (r.el) txt(`EL=${Math.round(r.el.lo)}～${Math.round(r.el.hi)}m`, s.x, y, col);
        if (SLP.showTin && sel && r.useT) { const px = Math.sqrt(r.T.A2 / Math.max(1, r.T.rows.length)) * dzPxM(); ctx.strokeStyle = col + 'aa'; ctx.lineWidth = 0.7; r.T.rows.forEach(q => { path(q.poly, true); ctx.stroke(); if (px > 26) { const a = S(q.cx, q.cy); ctx.font = '9px sans-serif'; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(it.code + q.no, a.x, a.y + 3); } }); }
      } else if (it.kind === 'line') { ctx.strokeStyle = col; ctx.lineWidth = sel ? 3.2 : 2.4; r.Ps.forEach(P => { path(P, false); ctx.stroke(); const L = dzPolyLen(P); ctx.lineWidth = 1; for (let s0 = 0; s0 < L; s0 += Math.max(1, L / 40)) { const g = dzBlAt(P, s0), a = S(g.x, g.y); ctx.beginPath(); ctx.arc(a.x, a.y, 1.6, 0, Math.PI * 2); ctx.stroke(); } ctx.lineWidth = sel ? 3.2 : 2.4; });
        const P = r.Ps[0], g = dzBlAt(P, dzPolyLen(P) / 2), s = S(g.x + g.nx * 3, g.y + g.ny * 3); txt(slpLabel(c, it, r), s.x, s.y, col, true);
      } else { it.pts.forEach(p => { const s = S(p[0], p[1]); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(s.x, s.y - 8); ctx.lineTo(s.x - 6, s.y + 4); ctx.lineTo(s.x + 6, s.y + 4); ctx.closePath(); ctx.fill(); });
        if (it.pts.length) { const s = S(it.pts[0][0], it.pts[0][1]); txt(`${it.name} ${r.q}座`, s.x, s.y - 12, col, true); } }
      ctx.restore(); }); });
}
/* ---------- DXF（全圖平面） ---------- */
(function () {
  const _dx = dzDxfPlan; dzDxfPlan = function (D) { const first = !D._dz; _dx(D); if (!first || D._slp) return; D._slp = true; try { slpDxfPlan(D); } catch (e) { console.error('slpDxf', e); } };
})();
function slpDxfPlan(D) {
  state.dzCases.forEach(c => slpItems(c).forEach((it, k) => { const r = slpCalc(c, it); if (!r.ok) return; const col = [30, 3, 4, 6, 2, 1, 3, 4][k % 8];
    if (it.kind === 'area') { const zoneDef = it.geo === 'zone' && it.name === '整治區' && it.k === 1; if (!zoneDef) D.poly(r.P, 'DZ_ITEM', col, 0, true, 'DASHED'); const m = slpCentroid(r.P);
      if (!zoneDef || it.k !== 1 || r.el) { D.text(m[0], m[1] - (zoneDef ? 3.6 : 0), 1.2, `${it.code}區 ${it.name},${slpQtyText(it, r, true)}`, 'DZ_ITEM_TEXT', col, { align: 'c' }); if (r.el) D.text(m[0], m[1] - (zoneDef ? 5.4 : 1.8), 1.0, `EL=${Math.round(r.el.lo)}~${Math.round(r.el.hi)}m`, 'DZ_ITEM_TEXT', col, { align: 'c' }); } }
    else if (it.kind === 'line') { r.Ps.forEach(P => D.poly(P, 'DZ_ITEM', col)); const P = r.Ps[0], g = dzBlAt(P, dzPolyLen(P) / 2); D.text(g.x + g.nx * 3, g.y + g.ny * 3, 1.1, slpLabel(c, it, r, true).replace(/～/g, '~'), 'DZ_ITEM_TEXT', col, { align: 'c' }); }
    else { it.pts.forEach(p => D.poly([[p[0], p[1] + 1.2], [p[0] - 0.9, p[1] - 0.6], [p[0] + 0.9, p[1] - 0.6]], 'DZ_ITEM', col, 0, true)); if (it.pts.length) D.text(it.pts[0][0], it.pts[0][1] + 1.8, 1.0, `${it.name} ${r.q}座`, 'DZ_ITEM_TEXT', col, { align: 'c' }); } }));
}

/* ---------- 繪製工具（沿用崩塌地的點選／鎖點／Backspace／Esc；Enter、雙擊或面板「完成」結束） ---------- */
function slpDraw(k) { const c = dzCase(), it = slpItems(c)[k]; if (!it) return; SLP.selK = k; if (state.viewMode !== '2D') setViewMode('2D'); setTool('SLP_DRAW'); state.dzTool = { cid: c.id, kind: 'slp', k }; state.dzTmp = [];
  document.getElementById('hudToolTip').innerHTML = `✏【${escAttr(it.name)}】${it.kind === 'area' ? '依序點選分區頂點（至少 3 點）' : it.kind === 'line' ? '依序點選線的頂點（至少 2 點）' : '點選每一座的位置'}；Enter／雙擊結束；Backspace 退回；Esc 取消。`; dzPanelUI(); }
(function () {
  const _ck = dzClick; dzClick = function (w) { if (state.activeTool !== 'SLP_DRAW') return _ck.apply(this, arguments); const q = state.dzTmp[state.dzTmp.length - 1]; if (!q || Math.hypot(q[0] - w.x, q[1] - w.y) * dzPxM() > 4) state.dzTmp.push([+w.x.toFixed(3), +w.y.toFixed(3)]); requestRedraw(); };
  const _fn = dzFinish; dzFinish = function () { if (state.activeTool !== 'SLP_DRAW') return _fn.apply(this, arguments); slpFinish(); };
  window.addEventListener('dblclick', e => { if (e.target && e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay') return; if (state.activeTool === 'SLP_DRAW') { e.preventDefault(); e.stopImmediatePropagation(); slpFinish(); } }, true);
})();
function slpFinish() {
  const T = state.dzTool || {}, c = state.dzCases.find(q => q.id === T.cid), it = c && slpItems(c)[T.k], P = state.dzTmp.slice(); if (!it) { state.dzTmp = []; setTool('PAN'); return; }
  const need = it.kind === 'area' ? 3 : it.kind === 'line' ? 2 : 1; if (P.length < need) { updateStatus(`⚠ ${it.name}至少要 ${need} 點。`); return; }
  pushUndoSnapshot(); it.pts = P; if (it.kind === 'area') it.geo = 'poly'; if (it.kind === 'line') it.geo = 'poly';
  state.dzTmp = []; setTool('PAN'); dzPanelUI(); requestRedraw(); const r = slpCalc(c, it); updateStatus(`✅ ${c.name}：${it.name} ${slpQtyText(it, r)}`);
}

/* ---------- 左側面板卡片（預設摺疊） ---------- */
function slpSet(k, f, v) { const c = dzCase(), L = slpItems(c), it = L[k]; if (!it) return; pushUndoSnapshot();
  if (f === 'name') { it.name = String(v).trim() || it.name; } else if (f === 'code') it.code = String(v).trim().slice(0, 4) || it.code;
  else if (f === 'kind') { it.kind = SLP_KIND[v] ? v : 'area'; L[k] = slpNormItem(Object.assign({}, it, { geo: it.kind === 'area' ? 'zone' : it.kind === 'line' ? 'poly' : 'pts', measure: '', pts: [] }), k); }
  else if (f === 'k') { const x = parseFloat(v); it.k = Number.isFinite(x) && x > 0 ? x : 1; } else if (f === 'n') it.n = Math.max(0, Math.round(+v || 0));
  else if (f === 'showEL') it.showEL = !!v; else it[f] = v;
  L[k] = slpNormItem(L[k], k); SLP_CACHE.delete(it.id); dzPanelUI(); requestRedraw(); }
function slpAdd() { const c = dzCase(); if (!c) return; pushUndoSnapshot(); const L = slpItems(c); let i = L.length; const used = new Set(L.map(q => q.code)); while (used.has(String.fromCharCode(65 + (i % 26)))) i++;
  L.push(slpNormItem({ code: String.fromCharCode(65 + (i % 26)), name: '噴凝土護坡', kind: 'area', geo: 'poly' }, i)); SLP.open = true; SLP.selK = L.length - 1; dzPanelUI(); }
function slpDel(k) { const c = dzCase(); if (!c) return; pushUndoSnapshot(); slpItems(c).splice(k, 1); SLP.selK = -1; dzPanelUI(); requestRedraw(); }
function slpMove(k, d) { const L = slpItems(dzCase()), j = k + d; if (j < 0 || j >= L.length) return; pushUndoSnapshot(); [L[k], L[j]] = [L[j], L[k]]; if (SLP.selK === k) SLP.selK = j; dzPanelUI(); requestRedraw(); }
function slpAllK() { const c = dzCase(); if (!c) return; const v = prompt('全部面狀工項的地表粗糙係數（1.0＝不乘）', '1.2'); if (v === null) return; const x = parseFloat(v); if (!(x > 0)) return; pushUndoSnapshot(); slpItems(c).forEach(it => { if (it.kind === 'area') it.k = x; }); dzPanelUI(); requestRedraw(); }
function slpUI(c) {
  const L = slpItems(c), sel = (k, f, cur, O) => `<select class="input-select" style="max-width:78px;" onchange="slpSet(${k},'${f}',this.value)">${O.map(([v, t]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  const drawK = state.activeTool === 'SLP_DRAW' && state.dzTool ? state.dzTool.k : -1;
  const rows = L.map((it, k) => { const r = slpCalc(c, it), col = SLP_COL[k % SLP_COL.length];
    if (k !== SLP.selK && k !== drawK) return `<div class="v91-sumrow slp-row" onclick="SLP.selK=${k};dzPanelUI();" title="點選展開編輯" style="border-left:3px solid ${col};padding:2px 0 2px 6px;margin-top:4px;font-size:11px;cursor:pointer;display:flex;gap:5px;align-items:center;"><span style="color:var(--text-muted);">▸</span><b>${escAttr(it.code)}</b><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escAttr(it.name)}<span style="color:var(--text-muted);">（${SLP_KIND[it.kind]}）</span></span>${r.ok ? `<b style="color:${col};margin-left:auto;white-space:nowrap;">${escAttr(slpQtyText(it, r))}</b>` : `<span style="color:#b45309;margin-left:auto;white-space:nowrap;max-width:45%;overflow:hidden;text-overflow:ellipsis;">${escAttr(r.msg)}</span>`}</div>`;
    const geo = it.kind === 'area' ? sel(k, 'geo', it.geo, [['zone', '整治區'], ['poly', '自畫分區']]) : it.kind === 'line' ? sel(k, 'geo', it.geo, [['poly', '自畫線'], ['cl', '中心線樁號'], ['bl', '基準線樁號']]) : '點位／座數';
    const meas = it.kind === 'area' ? sel(k, 'measure', it.measure, [['slope', '斜面積'], ['plan', '平面積']]) : it.kind === 'line' ? sel(k, 'measure', it.measure, [['plan', '平面長'], ['slope', '斜長'], ['both', '平面長（註斜長）']]) : '';
    const extra = it.kind === 'area' ? `<span>係數 k</span><input type="number" class="input-num" style="width:54px;" step="0.05" min="0.1" value="${it.k}" onchange="slpSet(${k},'k',this.value)"> <label><input type="checkbox"${it.showEL ? ' checked' : ''} onchange="slpSet(${k},'showEL',this.checked)">標 EL</label>${it.measure === 'slope' ? ` ${sel(k, 'calc', it.calc, [['tin', '三角網逐塊'], ['grid', '細網格']])}` : ''}`
      : it.kind === 'line' && it.geo !== 'poly' ? `<span>樁號區間</span><input class="input-text" style="width:150px;" placeholder="20-104, 122-170" value="${escAttr(it.ranges)}" onchange="slpSet(${k},'ranges',this.value)">`
      : it.kind === 'point' ? `<span>座數（未點位置時）</span><input type="number" class="input-num" style="width:54px;" step="1" min="0" value="${it.n}" onchange="slpSet(${k},'n',this.value)">` : '';
    const canDraw = it.kind === 'point' || it.geo === 'poly' || (it.kind === 'area' && it.geo === 'poly');
    const res = r.ok ? `<b style="color:${col};">${escAttr(slpQtyText(it, r))}</b>${r.el ? `　EL=${Math.round(r.el.lo)}～${Math.round(r.el.hi)}m` : ''}${it.kind === 'area' ? `<br><span style="color:var(--text-muted);">平面 ${slpFmt(r.A2)} m²｜斜面 ${slpFmt(r.As)} m²${r.useT && Number.isFinite(r.Agrid) ? `（細網格對照 ${slpFmt(r.Agrid)}，差 ${dzF((r.As - r.Agrid) / (r.Agrid || 1) * 100, 2)}%）` : ''}｜${escAttr(r.how)}</span>` : it.kind === 'line' ? `<br><span style="color:var(--text-muted);">平面長 ${slpFmt(r.L)} m｜斜長 ${slpFmt(r.L3)} m</span>` : ''}` : `<span style="color:#b45309;">${escAttr(r.msg)}</span>`;
    return `<div class="slp-row slp-open" style="border-left:3px solid ${col};padding:3px 0 3px 6px;margin-top:4px;font-size:11px;line-height:1.6;background:rgba(14,116,144,.05);">
      <div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;"><span title="收合" style="color:var(--text-muted);cursor:pointer;" onclick="SLP.selK=-1;dzPanelUI();">▾</span><input class="input-text" style="width:26px;" value="${escAttr(it.code)}" title="分區代號（三角形編號前綴）" onchange="slpSet(${k},'code',this.value)"><input class="input-text" style="width:108px;" list="slpNames" value="${escAttr(it.name)}" onchange="slpSet(${k},'name',this.value)">${sel(k, 'kind', it.kind, [['area', '面 m²'], ['line', '線 m'], ['point', '點 座']])}
        <button class="btn" style="padding:0 4px;" title="上移" onclick="slpMove(${k},-1)">↑</button><button class="btn" style="padding:0 4px;" title="下移" onclick="slpMove(${k},1)">↓</button><button class="btn" style="padding:0 4px;" title="刪除" onclick="slpDel(${k})">✕</button></div>
      <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:2px;">${geo}${meas}${canDraw ? `<button class="btn${state.activeTool === 'SLP_DRAW' && state.dzTool && state.dzTool.k === k ? ' active' : ''}" style="padding:0 6px;" onclick="slpDraw(${k})">✏ ${it.pts.length ? '重畫' : '畫'}</button>` : ''}${state.activeTool === 'SLP_DRAW' && state.dzTool && state.dzTool.k === k ? `<button class="btn primary" style="padding:0 6px;" onclick="slpFinish()">完成</button>` : ''}</div>
      <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:2px;">${extra}</div><div>${res}</div></div>`; }).join('');
  const anyK = L.some(it => it.kind === 'area' && it.k !== 1);
  return `<details class="slp-card" style="margin-top:8px;padding:6px 8px;border:1px solid var(--border-dim);border-radius:4px;"${SLP.open ? ' open' : ''} ontoggle="SLP.open=this.open"><summary style="cursor:pointer;"><b>📋 坡面工項（${L.length}）</b><span style="font-size:10.5px;color:var(--text-muted);">　面積、長度、座數自動帶出工程內容</span></summary>
    <datalist id="slpNames">${SLP_NAMES.map(n => `<option value="${n}">`).join('')}</datalist>
    <div style="font-size:10.5px;color:var(--text-muted);line-height:1.5;margin-top:3px;">每個工項：面（m²，斜面積或平面積）、線（m，自畫或沿中心線／基準線樁號區間，可多段：20-104, 122-170）、點（座，取整數）。斜面積預設用實測三角網逐塊（海龍公式），數量表另附逐塊編號表可複核。係數 k 預設 1.0；不等於 1.0 時圖上、表上寫出「原面積×k」。</div>
    ${anyK ? '<div style="font-size:10.5px;color:#b45309;margin-top:3px;">⚠ 有工項乘了粗糙係數：請確認契約或單價分析有此規定，並避免與材料搭接損耗重複計價。</div>' : ''}
    ${rows}
    <div style="display:flex;gap:4px;margin-top:5px;flex-wrap:wrap;"><button class="btn" onclick="slpAdd()">＋ 新增工項</button><button class="btn" onclick="slpAllK()">全部面狀套用係數…</button><label style="font-size:11px;"><input type="checkbox"${SLP.showTin ? ' checked' : ''} onchange="SLP.showTin=this.checked;requestRedraw();"> 平面顯示三角網編號</label></div></details>`;
}
(function () {
  const _pu = dzPanelUI; dzPanelUI = function () { _pu.apply(this, arguments); try { const c = dzCase(), box = document.getElementById('dzPanel'); if (!c || !box || box.querySelector('.slp-card')) return; const d = document.createElement('div'); d.innerHTML = slpUI(c); const card = box.querySelector('.sec-card'); (card || box).appendChild(d);
    const a = dzCaseCalc(c); if (a && a.slpTin) box.querySelectorAll('span').forEach(sp => { if (/^斜面積＝網格/.test(sp.textContent)) sp.textContent = `斜面積＝${a.slpSrc === 'dem' ? 'DEM 格網' : '實測三角網'}逐塊 ${a.slpTin} 塊，以海龍公式算 3D 面積後加總（細網格對照 ${dzF(a.gridAs, 2)} m²）；逐塊表見數量表「坡面三角網面積」。`; });
  } catch (e) { console.error('slpUI', e); } };
  const _ac = dzAddCase; dzAddCase = function () { _ac.apply(this, arguments); const c = dzCase(); if (c && !Array.isArray(c.items)) { c.items = slpDefItems(); dzPanelUI(); } };
  const _cn = dzCaseNorm; dzCaseNorm = function (c) { const o = _cn(c); o.items = Array.isArray(c && c.items) ? c.items.map(slpNormItem) : slpDefItems(); return o; };
  const _cc = dzCaseClean; dzCaseClean = function (c) { const o = _cc(c); o.items = slpItems(c).map((it, i) => { const q = slpNormItem(it, i); return { id: q.id, code: q.code, name: q.name, kind: q.kind, geo: q.geo, pts: q.pts, ranges: q.ranges, measure: q.measure, calc: q.calc, k: q.k, n: q.n, showEL: q.showEL }; }); return o; };
})();

/* ---------- 工項總表、工程內容（修正：不再寫成基準線長度） ---------- */
(function () {
  const _tw = ttWorks; ttWorks = function (curOnly) { const W = _tw.apply(this, arguments); try {
    for (let i = W.length - 1; i >= 0; i--) if (W[i].cat === '崩塌地整治' && W[i].sub === '整治區') W.splice(i, 1);
    (state.dzCases || []).forEach(c => slpItems(c).forEach(it => { const r = slpCalc(c, it); if (!r.ok) return;
      const itn = it.geo === 'zone' && it.name === '整治區' ? (it.measure === 'plan' ? '整治區平面積' : '整治區斜面積') : it.name;
      W.push({ cat: '崩塌地整治', name: `${c.name} ${it.code}區 ${it.name}`, sub: `${SLP_KIND[it.kind]}狀工項`, a: null, b: null, L: null, slp: { c, it, r },
        rows: [{ it: itn, u: r.u, v: r.q, fx: it.kind === 'area' ? `${r.how}${it.k !== 1 ? `；×地表粗糙係數 ${it.k}` : ''}` : r.how }] }); }));
  } catch (e) { console.error('slpWorks', e); } return W; };
  const _lw = lyWorksAuto; lyWorksAuto = function () { try { const B = ttBuild(false), out = []; const multi = (state.dzCases || []).length > 1;
      B.types.forEach(T => { if (T.cat !== '崩塌地整治') { out.push(`${T.cat}${T.hasL ? ` 共 ${(+T.L).toFixed(1)} m` : ` 共 ${T.works.length} 處`}`); return; }
        T.works.filter(w => w.slp).concat(T.works.filter(w => !w.slp)).forEach(w => { const pre = multi ? `${w.name.split(' ')[0]} ` : '';
          if (w.slp) out.push(pre + slpLabel(w.slp.c, w.slp.it, w.slp.r, true).replace(/～/g, '~'));
          else if (Number.isFinite(w.L) && w.L > 0) out.push(`${pre}${multi ? w.name.split(' ').slice(1).join(' ') : w.name.replace(/^\S+\s/, '')},L=${(+w.L).toFixed(1)}m`); }); });
      return out.map((t, i) => `${i + 1}. ${t}`); } catch (e) { console.error('slpWorksAuto', e); return _lw.apply(this, arguments); } };
  const _cs = dzCaseSheet; dzCaseSheet = function () { const S = _cs.apply(this, arguments); try { if (!S) return S; S.rows.push([], [{ v: '坡面工項（工程內容依此帶出）', s: 5 }]);
    (state.dzCases || []).forEach(c => slpItems(c).forEach(it => { const r = slpCalc(c, it); S.rows.push([{ v: c.name, s: 2 }, { v: `${it.code}區 ${it.name}（${SLP_KIND[it.kind]}）`, s: 2 }, { v: '', s: 2 }, { v: '', s: 2 }, { v: r.ok ? r.q : '', s: 3 }, { v: r.ok ? r.u : '', s: 2 },
      { v: r.ok ? `${slpQtyText(it, r)}；${r.how}${it.kind === 'area' ? `；平面 ${slpFmt(r.A2)} m²、斜面 ${slpFmt(r.As)} m²${r.el ? `；EL ${dzF(r.el.lo)}～${dzF(r.el.hi)} m` : ''}` : it.kind === 'line' ? `；平面長 ${slpFmt(r.L)} m、斜長 ${slpFmt(r.L3)} m${slpRangeTxt(it)}` : ''}` : r.msg, s: 10 }]); })); } catch (e) { console.error('slpSheet', e); } return S; };
  const _bk = stQtyBook; stQtyBook = function () { const B = _bk.apply(this, arguments); try { const T = slpTinSheet(); if (T) { B.sheets.push(T); B.n += 1; } } catch (e) { console.error('slpTinSheet', e); } return B; };
})();
function slpTinSheet() {   // 坡面三角網面積（海龍公式）逐塊表
  const rows = [[{ v: '坡面三角網面積計算（海龍公式）', s: 5 }], ['每塊三角形取三頂點的三維座標算三邊斜距 a、b、c，s＝(a＋b＋c)/2，面積＝√[s(s−a)(s−b)(s−c)]；被分區邊界切到的三角形，計入面積＝切下的平面積 × 該塊（斜面積／平面積）'], []];
  let any = false;
  (state.dzCases || []).forEach(c => slpItems(c).forEach(it => { if (it.kind !== 'area' || it.measure !== 'slope') return; const r = slpCalc(c, it); if (!r.ok || !r.T.rows.length) return; any = true; const T = r.T;
    rows.push([{ v: `${c.name}　${it.code}區 ${it.name}：海龍公式計算 Area＝${slpFmt(T.A3)} m²${it.k !== 1 ? `，A＝${slpFmt(T.A3)}×${it.k}＝${slpFmt(slpR2(slpR2(T.A3) * it.k))} m²` : ''}（${T.src === 'dem' ? 'DEM 格網' : '實測三角網'} ${T.rows.length} 塊，涵蓋 ${dzF(T.cover * 100, 2)}%${r.useT ? '' : it.calc === 'grid' ? '；本工項數量採細網格 ' + slpFmt(r.As) + ' m²，本表供對照' : '；涵蓋不足，數量改用細網格 ' + slpFmt(r.As) + ' m²'}）`, s: 5 }]);
    rows.push(['編號', '頂點', 'a (m)', 'b (m)', 'c (m)', 's (m)', '整塊面積 (m²)', '計入面積 (m²)', '備註'].map(v => ({ v, s: 1 })));
    const pn = i => { const p = (state.points || [])[i]; return p && (p.name || p.id) ? String(p.name || p.id) : String(i + 1); };
    T.rows.forEach(q => rows.push([{ v: it.code + q.no, s: 2 }, { v: q.v ? q.v.map(pn).join('-') : 'DEM', s: 2 }, { v: +q.a.toFixed(3), s: 3 }, { v: +q.b.toFixed(3), s: 3 }, { v: +q.c.toFixed(3), s: 3 }, { v: +q.s.toFixed(3), s: 3 }, { v: +q.A3full.toFixed(3), s: 3 }, { v: +q.A3cut.toFixed(3), s: 3 }, { v: q.cut ? '邊界裁切' : '', s: 2 }]));
    rows.push([{ v: `${it.code}區 小計`, s: 1 }, '', '', '', '', '', '', { v: +T.A3.toFixed(3), s: 3 }, '']); rows.push([]); }));
  return any ? { name: '坡面三角網面積', cols: [10, 18, 10, 10, 10, 10, 13, 13, 12], rows, freeze: 0, merges: ['A1:I1'] } : null;
}

/* ---------- 檢核 ---------- */
(function () {
  if (typeof chkCollect !== 'function') return;
  const _ck = chkCollect; chkCollect = function () { const out = _ck.apply(this, arguments); try {
    (state.dzCases || []).forEach((c, i) => { const go = { tab: 'tab-dz', sel: () => { state.dzSel = i; SLP.open = true; dzPanelUI(); }, xy: null, view: '2D' };
      slpItems(c).forEach(it => { const r = slpCalc(c, it), nm = `${c.name} ${it.code}區 ${it.name}`;
        if (!r.ok && !(it.geo === 'zone' && it.name === '整治區')) out.push({ sev: 'warn', cat: '崩塌地', obj: nm, msg: r.msg, go });
        if (it.kind === 'area' && it.k !== 1) out.push({ sev: 'info', cat: '崩塌地', obj: nm, msg: `斜面積乘以地表粗糙係數 ${it.k}：請確認契約或單價分析有此規定，避免與材料搭接損耗重複計價`, go });
        if (r.ok && it.kind === 'area' && it.measure === 'slope' && it.calc === 'tin' && !r.useT) out.push({ sev: 'info', cat: '崩塌地', obj: nm, msg: `三角網只涵蓋分區 ${dzF(r.T.cover * 100, 1)}%，斜面積改用細網格計算，逐塊表不完整`, go }); });
      const A = slpItems(c).filter(q => q.kind === 'area' && q.name !== '整治區'), seen = {}; A.forEach(q => { if (seen[q.name]) out.push({ sev: 'warn', cat: '崩塌地', obj: `${c.name} ${q.name}`, msg: '同名面狀工項有兩個以上，請確認是否重複計量', go }); seen[q.name] = 1; }); });
  } catch (e) { console.error('slpChk', e); } return out; };
})();
