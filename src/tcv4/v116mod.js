/* ===================== v11.6 =====================
   48 既有物改「引線＋文字」標示（平面、縱斷、橫斷、DXF、出圖包；3D 不畫）；每筆「顯示外形」開關（預設關，開了照尺寸畫）
   49 平面平移／畫線閃一下：狀態列固定一行、畫布尺寸沒變不重設、重設後立刻重畫、底圖圖磚快取改 LRU
   47 「基礎補強」「生物通道」分頁卡片對錯（依卡片 id 對應）
   =================================================== */

/* ---------------- 49 閃爍 ---------------- */
function v116RenderNow() {   // 同 renderLoop 一格（不排下一格）
  if (state.viewMode === '3D') { requestRedraw(); return; }
  ST_PK = []; needsRedraw = false; state.fontMul = state.textScale;
  if (state.viewMode === '2D') { render2DCAD(); renderMinimapRadar(); }
  else if (state.viewMode === 'PROFILE') renderFullScreenProfile();
  else if (state.viewMode === 'CROSS') renderFullScreenCrossSections();
}
resizeCanvases = function () {
  const wrap = document.getElementById('viewportWrap'), d = window.devicePixelRatio || 1, W = Math.round(wrap.clientWidth * d), H = Math.round(wrap.clientHeight * d);
  if (cadCanvas.width === W && cadCanvas.height === H) return;   // 尺寸沒變：不重設（重設會清空畫布）
  cadCanvas.width = W; cadCanvas.height = H;
  try { v116RenderNow(); } catch (e) { requestRedraw(); }   // 立刻重畫，不留空白格
};
{ const _t = dzTile; dzTile = function (z, x, y, LL) {   // 底圖圖磚：LRU（用到的移到最後；超過上限只丟最久沒用的）
    try { const L = LL || state.dzBm.layer || 'PHOTO2', url = `https://wmts.nlsc.gov.tw/wmts/${encodeURIComponent(L)}/default/GoogleMapsCompatible/${z}/${y}/${x}`, t = DZ_TILES.get(url);
      if (t) { DZ_TILES.delete(url); DZ_TILES.set(url, t); return t; }
      if (DZ_TILES.size >= 560) { let n = DZ_TILES.size - 420; for (const k of DZ_TILES.keys()) { if (n-- <= 0) break; DZ_TILES.delete(k); } }
    } catch (e) { }
    return _t.apply(this, arguments); }; }
window.addEventListener('load', () => {
  const s = document.createElement('style'); s.id = 'v116Css';
  s.textContent = `.status-bar .cmd-prompt{flex:1 1 0 !important;min-width:0 !important;}
  .status-bar .cmd-prompt #statusMsg{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;}
  .status-bar .coord-readout{flex:0 0 auto !important;font-variant-numeric:tabular-nums;white-space:nowrap;}
  .status-bar #hudTopLeft{min-width:100% !important;}`;   /* 地形統計固定在第二行：狀態列高度不再隨座標數字長短跳動 */
  document.head.appendChild(s);
  const m = document.getElementById('statusMsg'); if (m) new MutationObserver(() => { m.title = m.textContent; }).observe(m, { childList: true, characterData: true, subtree: true });
});

/* ---------------- 47 工項分頁卡片依 id 對應 ---------------- */
function v116FixEg() {
  if (typeof EARTH_GROUPS === 'undefined') return; const C = earthCards(), ix = id => C.findIndex(c => c.id === id);
  const M = { '整地': ['grdCard', 'v112PdCard'], '護岸': ['rvCard', 'v112TlCard'], '基礎補強': ['tfrCard'], '生物通道': ['bioCard'], '結構物': ['stCard'] };
  EARTH_GROUPS.forEach(g => { const ids = M[g.name]; if (!ids) return; const a = ids.map(ix).filter(i => i >= 0); if (a.length) { g.cards = a; g.open = a[0]; } });
}
{ const _e = earthShowGroup; earthShowGroup = function () { try { v116FixEg(); } catch (e) { } return _e.apply(this, arguments); }; }
window.addEventListener('load', () => setTimeout(() => { try { v116FixEg(); } catch (e) { } }, 0));

/* ---------------- 48 既有物引線 ---------------- */
const V116 = { hits: [], drag: null, md: null, col: '#cbd5e1' };
function v116Shp(q) { return !!(q && q.shp); }
function v116With(fn, self, args) {   // 只留「顯示外形」的既有物給舊畫法
  const E = state.exo; if (!E || !E.length || E.every(v116Shp)) return fn.apply(self, args);
  const K = E.filter(v116Shp), sel = V90X_SEL; state.exo = K; V90X_SEL = sel >= 0 ? K.indexOf(E[sel]) : -1;
  try { return fn.apply(self, args); } finally { state.exo = E; V90X_SEL = sel; }
}
function v116TW(str, h) { let w = 0; for (const ch of String(str)) w += /[⺀-￿]/.test(ch) ? h : h * 0.62; return w; }
function v116Range(q) { let s0 = v90Lo(q), s1 = q.kind === 'culv' ? v90Lo(q) : v90Hi(q);
  try { if (q.ol && q.ol.length) { const E = v101OlExt(q); if (Number.isFinite(E.s0) && Number.isFinite(E.s1)) { s0 = E.s0; s1 = E.s1; } } } catch (e) { }
  return [s0, s1]; }
function v116Near(L, p) { let best = null, bd = Infinity; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2)) : 0, x = a[0] + t * dx, y = a[1] + t * dy, d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = [x, y]; } } return best; }
function v116Plan(q) {   // 平面引線：箭頭點 A、文字點 T（世界座標）
  let A = null, sm, out = q.side === 'L' ? -1 : 1;
  const [s0, s1] = v116Range(q); sm = (s0 + s1) / 2;
  if (Array.isArray(q.ap) && q.ap.length === 2 && q.ap.every(Number.isFinite)) A = q.ap.slice();
  else if (q.ol && q.ol.length) { try { const G = v101ExGeo(q); if (G) { let b = null, bd = Infinity; G.lines.forEach(L => { const p = v116Near(L, G.lab); if (p) { const d = Math.hypot(p[0] - G.lab[0], p[1] - G.lab[1]); if (d < bd) { bd = d; b = p; } } }); A = b; } } catch (e) { } }
  const al = state.alignment; if (al && al.segments && al.segments.length) sm = Math.max(al.startSta, Math.min(al.endSta, sm));
  const g = getPointAndNormalAtStation(sm), g2 = getPointAndNormalAtStation(sm + 0.5); if (!g) return null;
  if (!A) { const [o0, o1] = v93ExOff(q, sm), o = (o0 + o1) / 2; A = [g.x - g.nx * o, g.y - g.ny * o]; }
  let T; if (Array.isArray(q.lp) && q.lp.length === 2 && q.lp.every(Number.isFinite)) T = [A[0] + q.lp[0], A[1] + q.lp[1]];
  else { const tx = g2 ? g2.x - g.x : 1, ty = g2 ? g2.y - g.y : 0, tl = Math.hypot(tx, ty) || 1; T = [A[0] - g.nx * out * 6 + tx / tl * 3, A[1] - g.ny * out * 6 + ty / tl * 3]; }
  return { A, T, txt: v93ExTxt(q) };
}
function v116Leader(x0, y0, x1, y1, txt, h, sgn) {   // 共用：引線＋肩線＋文字位置（同一座標系，y 向上為正時 up=+1）
  const w = v116TW(txt, h) + h * 0.4; return { lead: [[x0, y0], [x1, y1], [x1 + sgn * w, y1]], tx: sgn > 0 ? x1 + h * 0.2 : x1 - w + h * 0.2, w };
}
/* 平面：畫面 */
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    const r = v116With(_dp, this, arguments);
    try { V116.hits = []; if (state.viewMode !== '2D' || (typeof ST_NOPK !== 'undefined' && ST_NOPK)) return r;
      (state.exo || []).forEach((q, i) => { if (v116Shp(q)) return; const P = v116Plan(q); if (!P) return;
        const a = worldToScreen2D(P.A[0], P.A[1]), t = worldToScreen2D(P.T[0], P.T[1]), sgn = t.x >= a.x ? 1 : -1, sel = i === V90X_SEL;
        ctx.save(); ctx.font = '11px "Noto Sans TC"'; const tw = ctx.measureText(P.txt).width + 8;
        ctx.strokeStyle = sel ? '#f59e0b' : V116.col; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = sel ? 1.8 : 1.1; ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(t.x, t.y); ctx.lineTo(t.x + sgn * tw, t.y); ctx.stroke();
        ctx.beginPath(); ctx.arc(a.x, a.y, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; const x0 = sgn > 0 ? t.x + 4 : t.x - tw + 4; ctx.fillText(P.txt, x0, t.y - 2); ctx.restore();
        V116.hits.push({ i, a: [a.x, a.y], t: [t.x, t.y], box: [Math.min(t.x, t.x + sgn * tw), t.y - 16, Math.max(t.x, t.x + sgn * tw), t.y + 3] }); });
    } catch (e) { console.error('v116 plan', e); }
    return r; }; }
/* 平面：DXF（出圖包共用） */
{ const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    const r = v116With(_xp, this, arguments);
    try { if (D._v116ex) return r; D._v116ex = true; const h = 0.9;
      (state.exo || []).forEach(q => { if (v116Shp(q)) return; const P = v116Plan(q); if (!P) return; const sgn = P.T[0] >= P.A[0] ? 1 : -1, L = v116Leader(P.A[0], P.A[1], P.T[0], P.T[1], P.txt, h, sgn);
        D.poly(L.lead, 'EXIST_LEADER', 8, 0, false); D.circle(P.A[0], P.A[1], 0.2, 'EXIST_LEADER', 8); D.text(L.tx, P.T[1] + h * 0.25, h, P.txt, 'EXIST_TEXT', 8, { align: 'l', valign: 'b' }); });
    } catch (e) { console.error('v116 plan dxf', e); }
    return r; }; }
/* 縱斷面 */
function v116ProfItems(a, b) {
  const out = []; if ((state.sections || []).length < 2 || typeof groundAt !== 'function') return out;
  (state.exo || []).forEach(q => { if (v116Shp(q)) return; let [s0, s1] = v116Range(q); if (s1 < a - 1e-6 || s0 > b + 1e-6) return;
    const pt = q.kind === 'dam' || q.kind === 'culv' || s1 - s0 < 0.5, s = pt ? (s0 + s1) / 2 : (Math.max(a, s0) + Math.min(b, s1)) / 2, z = groundAt(s); if (!Number.isFinite(z)) return;
    out.push({ q, s, z, txt: v93ExTxt(q) + '　' + (pt ? formatStation(s) : formatStation(s0) + '～' + formatStation(s1)) }); });
  out.sort((p, q) => p.s - q.s); out.forEach((m, k) => { m.row = k % 3; }); return out;
}
{ const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) {
    const r = v116With(_pp, this, arguments);
    try { const M = v116ProfItems(a, b); if (!M.length) return r; const m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
      ctx.save(); ctx.strokeStyle = V116.col; ctx.fillStyle = V116.col; ctx.lineWidth = 1.1 * u; ctx.setLineDash([]); ctx.font = `${10.5 * u}px "Noto Sans TC"`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      M.forEach(k => { const x = sx(k.s), y = sy(k.z), yt = y - (34 + k.row * 16) * u, tw = ctx.measureText(k.txt).width + 6 * u;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, yt); ctx.lineTo(x + tw, yt); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 2.6 * u, 0, Math.PI * 2); ctx.fill(); ctx.fillText(k.txt, x + 3 * u, yt - 2 * u); });
      ctx.restore(); } catch (e) { console.error('v116 prof', e); }
    return r; }; }
{ const _xpp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) {
    const r = v116With(_xpp, this, arguments);
    try { v116ProfItems(a, b).forEach(k => { const h = th * 0.7, x = X(k.s), y = Y(k.z), yt = y + th * (2.6 + k.row * 1.3), L = v116Leader(x, y, x, yt, k.txt, h, 1);
        D.poly(L.lead, 'PROF_EXIST', 8, 0, false); D.circle(x, y, th * 0.12, 'PROF_EXIST', 8); D.text(L.tx, yt + h * 0.25, h, k.txt, 'PROF_EXIST', 8, { align: 'l', valign: 'b' }); });
    } catch (e) { console.error('v116 prof dxf', e); }
    return r; }; }
/* 橫斷面 */
function v116CrossItems(sec) {
  const out = []; (state.exo || []).forEach(q => { if (v116Shp(q)) return; const e = q.kind === 'culv' ? 0.5 : 0.02, [s0, s1] = [v90Lo(q), v90Hi(q)]; if (!(sec.sta >= s0 - e && sec.sta <= s1 + e)) return;
    const [o0, o1] = v90ExOff(q, sec.sta), o = (o0 + o1) / 2, z = secInterp(sec, o, 'groundZ'); if (!Number.isFinite(z)) return; out.push({ q, o, z, txt: v93ExTxt(q) }); });
  out.sort((p, q) => p.o - q.o); out.forEach((m, k) => { m.row = k % 3; }); return out;
}
{ const _dc = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) {
    const r = v116With(_dc, this, arguments);
    try { const M = v116CrossItems(sec); if (!M.length) return r; const m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
      ctx.save(); ctx.strokeStyle = V116.col; ctx.fillStyle = V116.col; ctx.lineWidth = 1.1 * u; ctx.setLineDash([]); ctx.font = `${10.5 * u}px "Noto Sans TC"`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      M.forEach(k => { k.sgn = sx(k.o) >= sx(0) ? 1 : -1; const x = sx(k.o), y = sy(k.z), x1 = x + k.sgn * 16 * u, y1 = y - (30 + k.row * 18) * u, tw = ctx.measureText(k.txt).width + 6 * u;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.lineTo(x1 + k.sgn * tw, y1); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 2.6 * u, 0, Math.PI * 2); ctx.fill();
        ctx.fillText(k.txt, k.sgn > 0 ? x1 + 3 * u : x1 - tw + 3 * u, y1 - 2 * u); });
      ctx.restore(); } catch (e) { console.error('v116 cross', e); }
    return r; }; }
{ const _dx = rvDxfCross; rvDxfCross = function (D, sec, sx, sy, TH) {
    const r = v116With(_dx, this, arguments);
    try { v116CrossItems(sec).forEach(k => { k.sgn = sx(k.o) >= sx(0) ? 1 : -1; const h = TH * 0.7, x = sx(k.o), y = sy(k.z), x1 = x + k.sgn * TH * 1.2, y1 = y + TH * (2.2 + k.row * 1.2), L = v116Leader(x, y, x1, y1, k.txt, h, k.sgn);
        D.poly(L.lead, 'SEC_EXIST', 8, 0, false); D.circle(x, y, TH * 0.12, 'SEC_EXIST', 8); D.text(L.tx, y1 + h * 0.25, h, k.txt, 'SEC_EXIST_TEXT', 8, { align: 'l', valign: 'b' }); });
    } catch (e) { console.error('v116 cross dxf', e); }
    return r; }; }
/* 3D：只畫「顯示外形」的 */
if (typeof v95Exo === 'function') { const _x3 = v95Exo; v95Exo = function () { return v116With(_x3, this, arguments); }; }
/* 點選：引線文字／箭頭優先，其餘照外形 */
{ const _h = v102ExHit; v102ExHit = function (w, tolPx) {
    try { const s = worldToScreen2D(w.x, w.y), t = tolPx || 7; for (let k = V116.hits.length - 1; k >= 0; k--) { const H = V116.hits[k], B = H.box;
        if (s.x >= B[0] - 2 && s.x <= B[2] + 2 && s.y >= B[1] - 2 && s.y <= B[3] + 2) return H.i; if (Math.hypot(s.x - H.a[0], s.y - H.a[1]) < t) return H.i; } } catch (e) { }
    const E = state.exo || [], i = v116With(_h, this, arguments); if (i < 0 || E.every(v116Shp)) return i; const K = E.filter(v116Shp); return K[i] ? E.indexOf(K[i]) : -1; }; }
/* 拖曳文字位置（存 q.lp，世界座標偏移） */
window.addEventListener('load', () => {
  const cv = document.getElementById('cadCanvas'); if (!cv) return;
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hitBox = p => { for (let k = V116.hits.length - 1; k >= 0; k--) { const B = V116.hits[k].box; if (p[0] >= B[0] - 2 && p[0] <= B[2] + 2 && p[1] >= B[1] - 2 && p[1] <= B[3] + 2) return V116.hits[k]; } return null; };
  window.addEventListener('mousedown', e => {
    try { if (e.target !== cv) return; V116.md = (() => { const p = at(e), w = screenToWorld2D(p[0], p[1]); return { x: w.x, y: w.y, t: Date.now() }; })();
      if (e.button !== 0 || e.shiftKey || state.viewMode !== '2D' || (state.activeTool && !/^(PAN|SELECT|NONE)?$/.test(state.activeTool)) || state.panMode) return;
      const p = at(e), H = hitBox(p); if (!H) return; const q = state.exo[H.i]; if (!q) return;
      e.preventDefault(); e.stopImmediatePropagation(); V116.drag = { i: H.i, p0: p, t0: H.t.slice(), moved: false };
    } catch (err) { } }, true);
  window.addEventListener('mousemove', e => { const D = V116.drag; if (!D) return; e.preventDefault(); e.stopImmediatePropagation();
    const p = at(e); if (!D.moved && Math.hypot(p[0] - D.p0[0], p[1] - D.p0[1]) < 3) return; const q = state.exo[D.i], P = q && v116Plan(q); if (!P) return;
    if (!D.moved) { pushUndoSnapshot(); D.moved = true; }
    const w = screenToWorld2D(D.t0[0] + p[0] - D.p0[0], D.t0[1] + p[1] - D.p0[1]); q.lp = [+(w.x - P.A[0]).toFixed(3), +(w.y - P.A[1]).toFixed(3)]; requestRedraw(); }, true);
  window.addEventListener('mouseup', e => { const D = V116.drag; if (!D) return; V116.drag = null; e.preventDefault(); e.stopImmediatePropagation();
    V90X_SEL = D.i; V90P_OPEN.ex = true; const c = document.getElementById('v101ExCard'); if (c) c.classList.remove('folded'); v90PvUI(true); requestRedraw();
    updateStatus(D.moved ? `🧱 已移動「${v93ExTxt(state.exo[D.i])}」的引線文字（Ctrl＋Z 可還原；卡片「文字位置還原」回預設）` : `🧱 已選取既有物「${v93ExTxt(state.exo[D.i])}」`); }, true);
});
/* 平面指認：記下點選位置當引線箭頭點 */
{ const _p = v100XPush; v100XPush = function (arr) {
    try { const M = V116.md; if (arr && arr.length === 1 && M && Date.now() - M.t < 3000 && !arr[0].ap) arr[0].ap = [+M.x.toFixed(3), +M.y.toFixed(3)]; } catch (e) { }
    return _p.apply(this, arguments); }; }
/* 存檔／復原保留新欄位 */
{ const _n = v90ExNorm; v90ExNorm = function (o) { const r = _n.apply(this, arguments);
    try { if (o && o.shp) r.shp = true; ['ap', 'lp'].forEach(k => { if (o && Array.isArray(o[k]) && o[k].length === 2 && o[k].every(v => Number.isFinite(+v))) r[k] = o[k].map(Number); }); } catch (e) { } return r; }; }
/* 手動改位置（樁號、左右、距中心）時，箭頭點改回依尺寸計算 */
{ const _s = v90ExSet; v90ExSet = function (i, k) { const q = state.exo[i]; if (q && ['s0', 's1', 'side', 'd', 'wL', 'wR', 'w', 'kind'].includes(k)) delete q.ap; return _s.apply(this, arguments); }; }
function v116SetShp(i, on) { const q = state.exo[i]; if (!q) return; pushUndoSnapshot(); if (on) q.shp = true; else delete q.shp; rebuildAlignmentAndSections(); v90PvUI(true); requestRedraw();
  updateStatus(on ? `🧱「${v93ExTxt(q)}」改畫外形：可在卡片改寬、高、距中心，平面／縱橫斷面／3D／DXF 跟著變` : `🧱「${v93ExTxt(q)}」改回引線標示`); }
function v116ResetLp(i) { const q = state.exo[i]; if (!q || !q.lp) return; pushUndoSnapshot(); delete q.lp; v90PvUI(true); requestRedraw(); }
{ const _a = v90ExAdd; v90ExAdd = function () { const r = _a.apply(this, arguments); try { updateStatus('已新增既有物：平面、縱斷、橫斷面以引線＋文字標示（DXF 圖層 EXIST_LEADER／PROF_EXIST／SEC_EXIST）；要畫外形請勾「顯示外形」。'); } catch (e) { } return r; }; }
/* 卡片：顯示外形開關＋文字位置還原 */
function v116CardUI() {
  document.querySelectorAll('select[onchange^="v90ExSet("]').forEach(sl => { if (!/'kind'/.test(sl.getAttribute('onchange'))) return; const row = sl.parentElement; if (!row || row.querySelector('.v116shp')) return;
    const i = +/v90ExSet\((\d+)/.exec(sl.getAttribute('onchange'))[1], q = state.exo[i]; if (!q) return; const d = document.createElement('div'); d.className = 'v116shp';
    d.style.cssText = 'flex:1 1 100%;display:flex;gap:8px;align-items:center;font-size:10.5px;margin-top:2px;';
    d.innerHTML = `<label title="不勾＝只畫引線＋文字（底圖 DXF 本身就是真實外形）；勾選＝依下列尺寸畫示意外形"><input type="checkbox" ${q.shp ? 'checked' : ''} onchange="v116SetShp(${i},this.checked)"> 顯示外形</label>`
      + `<span style="color:var(--text-muted);">${q.shp ? '寬、高、距中心改了，各圖跟著變' : '目前：引線標示（平面可拖文字）'}</span>`
      + (q.lp ? `<button class="btn" style="padding:0 6px;font-size:10px;margin-left:auto;" onclick="v116ResetLp(${i})">文字位置還原</button>` : '');
    row.appendChild(d); });
  document.querySelectorAll('div').forEach(el => { if (!el.children.length && /^依種類畫示意斷面/.test(el.textContent)) el.textContent = '預設以引線＋文字標示（平面、縱斷、橫斷、DXF、出圖包；3D 不畫）：箭頭指在指認位置，平面可拖曳文字。需要時每筆可勾「顯示外形」，依寬、高、距中心畫示意外形（圖層 SEC_EXIST、SEC_EXIST_HATCH）。'; });
}
{ const _u = v90PvUI; v90PvUI = function () { const r = _u.apply(this, arguments); try { v116CardUI(); } catch (e) { console.error('v116 card', e); } return r; }; }

/* ---------------- 45a 新放結構物：只沿用「同型式」選取物的參數 ----------------
   原本只比 type（sill 底下 21 種原圖型式都算同類），會把別種型式的 w（含 wh）複製過來，使開挖隨選取而變 */
{ const _sa = stAdd; stAdd = function (sta, typeId) {
    const it = state.stPick, cur = state.structs[state.structSel], sel = state.structSel;
    let blk = false; try { blk = !!(it && cur && cur.type === (typeId || 'dam') && !cur.par && (it.type === (typeId || 'dam')) && String(it.sty || '') !== String(cur.sty || '')); } catch (e) { }
    if (blk) state.structSel = -1;
    try { return _sa.apply(this, arguments); } finally { if (blk && state.structSel === -1) state.structSel = sel; } }; }

/* ---------------- 46 剩：n1 不作用欄位也灰掉 ----------------
   n1 單次完整簽章約 70 ms（略超過 v11.5 的 60 ms 門檻）被整個略過。改為：先用數量列（約 3 ms）比，數量有變就判定作用；
   數量不變的欄位才做完整圖元比對。cst、gcg（單次 > 400 ms）仍略過。 */
{ const _sl = v115Slow; v115Slow = function (st) { if (st && st.sty === 'n1') return false; return _sl.apply(this, arguments); }; }
{ const _d = v115IsDead; v115IsDead = function (st, k) {
    try { if (st && st.sty === 'n1' && sltOn(st)) { const q = TCO_S[st.sty].PR.find(x => x.k === k); if (!q || q.opt) return false;
        const sp = st.sp || {}, key = st.sty + '|' + k + '|' + (typeof v114On === 'function' && v114On(st) ? 1 : 0) + '|' + JSON.stringify(sp); if (V115.dead.has(key)) return V115.dead.get(key);
        const rs = s => { try { return JSON.stringify(sltRun(Object.assign({}, st, { sp: s }), false).rows || ''); } catch (e) { return 'E'; } }, r0 = rs(sp), v0 = sp[k] ?? q.def;
        if (v115Tries(q, v0).some(v1 => rs(Object.assign({}, sp, { [k]: v1 })) !== r0)) { V115.dead.set(key, false); return false; } } } catch (e) { }
    return _d.apply(this, arguments); }; }
