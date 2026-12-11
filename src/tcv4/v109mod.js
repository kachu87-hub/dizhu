/* ============================================================================
   v10.9：下一步清單全部待修（92 號 BUG 10＋不便 8、29 地形、30 既有壩縱斷面、31 鎖點、32 專頁樁號鈕、33 控制點）
   ============================================================================ */
var V109 = { loadHint: '', cenTol: 0.05 };   // cenTol：置中寫回護岸時，誤差超過此值（m）才補控制點（使用者 2026-12-05 決定 5 cm）

/* ---------- B1 自動截開：新端點寫入原本的實際 e，牆線不動 ---------- */
function v109EBase(rv, s) { return rvERaw(rv, s, rvEDefAt(s)) - rvWiden(rv, s); }
function v109FitE(f, a, b) {   // 依原本的 e 曲線 f(s) 在 [a,b] 重新取控制點（誤差 ≤ 2 cm，間距 ≥ 1 m）
  const n = Math.max(2, Math.ceil(b - a)), pts = []; for (let k = 0; k <= n; k++) { const s = a + (b - a) * k / n; pts.push({ s, e: f(s) }); }
  const keep = [pts[0], pts[pts.length - 1]];
  for (let it = 0; it < 200; it++) { const P = keep.slice().sort((x, y) => x.s - y.s); let w = null, wd = 0.02; pts.forEach(p => { if (keep.some(k => Math.abs(k.s - p.s) < 1)) return; const d = Math.abs(rvPchip(P, p.s) - p.e); if (d > wd) { wd = d; w = p; } }); if (!w) break; keep.push(w); }
  keep.sort((x, y) => x.s - y.s); return { e0: +keep[0].e.toFixed(3), e1: +keep[keep.length - 1].e.toFixed(3), cps: keep.slice(1, -1).map(q => ({ s: +q.s.toFixed(3), e: +q.e.toFixed(3) })) };
}
v105RvCut = function (i) {
  const rv = state.revs[i]; if (!rv) return; const ov = rvOverlaps(rv); if (!ov.length) return;
  if (rv.lk || ov.some(o => o.lk)) { updateStatus('⚠ 連動（🔗）中的護岸請先解除連動再截開。'); return; }
  pushUndoSnapshot(); const msg = [];
  ov.forEach(o => { const A0 = rvLim(rv), B0 = rvLim(o); const [A, LA, LB] = A0.a <= B0.a ? [rv, A0, B0] : [o, B0, A0];
    if (LA.b <= LB.a + 1e-6) return;
    const keepNull = A.e0 === null && A.e1 === null && !(A.cps || []).length, orig = JSON.parse(JSON.stringify(A)), f = s => v109EBase(orig, s);
    if (LA.b > LB.b + 0.05) { const c = rvNorm(JSON.parse(JSON.stringify(Object.assign({}, A, { id: null, lk: null })))); c.s0 = +LB.b.toFixed(3); c.cps = (A.cps || []).filter(q => q.s > LB.b + 1e-6).map(q => Object.assign({}, q));
      if (!keepNull) Object.assign(c, v109FitE(f, LB.b, LA.b)); c._pck = null; state.revs.push(c); msg.push(`${rvShort(A)} 拆出 ${formatStation(LB.b)}～${formatStation(LA.b)}`); }
    if (!keepNull) Object.assign(A, v109FitE(f, LA.a, LB.a)); else A.cps = (A.cps || []).filter(q => q.s < LB.a - 1e-6);
    A.s1 = +LB.a.toFixed(3); A._pck = null; msg.push(`${rvShort(A)} 迄點改 ${formatStation(LB.a)}`); });
  RV_SIG = ''; rebuildAlignmentAndSections(); updateStatus(`✂ 已截開重疊：${msg.join('；')}（截開後牆線位置不變）。Ctrl＋Z 可還原。`);
};

/* ---------- B2 Delete 鍵：平面圖任何一次點選先清「最後點的是護岸」，點到護岸才再設回 ---------- */
window.addEventListener('pointerdown', e => { const t = e.target; if (t && (t.id === 'cadCanvas' || t.id === 'axisOverlay')) V105.pick = null; }, true);
['stSel', 'dnSel', 'v90PvSel', 'stSelect'].forEach(f => { if (typeof window[f] === 'function') { const _f = window[f]; window[f] = function () { V105.pick = null; return _f.apply(this, arguments); }; } });

/* ---------- B4 設計條件改變後護岸數量重算 ---------- */
{ const _a = dcAfter; dcAfter = function () { const r = _a.apply(this, arguments); try { RV_SIG = ''; (state.revs || []).forEach(rv => { rv._q = null; }); rebuildAlignmentAndSections(); } catch (e) { } return r; }; }

/* ---------- B5 木排樁／木構柵的路邊／坡面選擇隨存檔、復原保留 ---------- */
{ const _n = dnNorm; dnNorm = function (o) { const r = _n.apply(this, arguments); if (o && (o.v106env === 'road' || o.v106env === 'stream')) r.v106env = o.v106env; return r; }; }

/* ---------- B7／U2 預覽視窗：Ctrl＋Z 時關閉；置中與建議 R 一次只開一個 ---------- */
function v109CloseCen() { if (typeof V103C !== 'undefined') V103C.pre = null; const d = document.getElementById('v103CenDlg'); if (d) d.remove(); }
function v109CloseR() { if (typeof V105 !== 'undefined') V105.rPlan = null; const d = document.getElementById('v105RDlg'); if (d) d.remove(); }
{ const _u = undoLastAction; undoLastAction = function () { const had = !!(document.getElementById('v103CenDlg') || document.getElementById('v105RDlg')); v109CloseCen(); v109CloseR(); const r = _u.apply(this, arguments); if (had) setTimeout(() => updateStatus('↩ 已復原；預覽視窗已關閉，請重新按「置中」或「建議 R」。'), 0); return r; }; }
{ const _r = v105ROpen; v105ROpen = function () { v109CloseCen(); return _r.apply(this, arguments); }; }

/* ---------- U4／U5 置中：位移很小時不再套用；預覽列出結構物橫移量 ---------- */
{ const _o = v103CenterOpen; v103CenterOpen = function () {
    v109CloseR(); const c0 = v103CenCompute(); if (!c0.err && c0.dmax < 0.5) { v109CloseCen(); updateStatus(`✅ 中心線已在兩岸中間（最大位移 ${c0.dmax.toFixed(2)} m ＜ 0.5 m），不需再置中。`); requestRedraw(); return; }
    const r = _o.apply(this, arguments);
    try { const c = V103C.pre, d = document.getElementById('v103CenDlg'); if (c && d && c.S && c.dd) { const a0 = c.S[0], dAt = s => { const k = Math.max(0, Math.min(c.S.length - 1, s - a0)), i = Math.floor(k), j = Math.min(c.S.length - 1, i + 1); return (c.dd[i] || 0) + ((c.dd[j] || 0) - (c.dd[i] || 0)) * (k - i); };
        const L = (state.structs || []).filter(s => !s.par).map(s => ({ n: s.name || '結構物', s: s.sta, d: dAt(s.sta) })).filter(q => Math.abs(q.d) >= 0.05);
        if (L.length) { const btns = d.querySelector('div[style*="margin-top:8px"]'); const h = `<div style="margin-top:6px;padding:5px 7px;border:1px solid #f59e0b;border-radius:5px;background:rgba(245,158,11,.08);"><b>⚠ 結構物會跟著新中心線橫移</b>（壩翼與兩岸銜接請再確認）：<br>${L.map(q => `${escAttr(q.n)} ${formatStation(q.s)}：橫移 ${Math.abs(q.d).toFixed(2)} m`).join('<br>')}</div>`; if (btns) btns.insertAdjacentHTML('beforebegin', h); else d.insertAdjacentHTML('beforeend', h); } } } catch (e) { }
    return r; }; }

/* ---------- B8 置中／建議 R 換算樁號：補水力分段流量、糙度分段 ---------- */
{ const _m = v103Remap; v103Remap = function (M) { const r = _m.apply(this, arguments);
    try { const F = v => (v === null || v === '' || !Number.isFinite(+v) ? v : +(+M(+v)).toFixed(3)), hy = state.hy || {};
      (hy.Q || []).forEach(q => { q.s0 = F(q.s0); q.s1 = F(q.s1); }); (hy.nseg || []).forEach(q => { q.s0 = F(q.s0); q.s1 = F(q.s1); if (q.a !== undefined) q.a = F(q.a); if (q.b !== undefined) q.b = F(q.b); }); } catch (e) { }
    return r; }; }

/* ---------- B9 木排樁／木構柵：參數 ≤ 0 時不計算，顯示參數無效 ---------- */
v97Checks = (function (_prev) { return function (d) {
  if (d && (d.type === 'lwp' || d.type === 'wcf')) { try { const p = dn2P(d), lwp = d.type === 'lwp', bad = [];
      if (!(+p.s > 0)) bad.push('樁距 s'); if (!(+p.emb > 0)) bad.push('貫入深 emb');
      if (lwp) { if (!(+p.hp > 0)) bad.push('露出高 hp'); if (!(+p.rb > 0)) bad.push('鋼軌寬 rb'); } else { if (!(+p.D > 0)) bad.push('橫木徑 D'); if (!(+p.Dp > 0)) bad.push('樁木徑 Dp'); if (!(+p.nL > 0)) bad.push('橫木層數 nL'); }
      if (bad.length) return _v106Chk(d).concat([{ ok: false, t: `安定檢核：參數無效（${bad.join('、')} 須大於 0），未計算` }]); } catch (e) { } }
  return _prev.apply(this, arguments); }; })(v97Checks);

/* ---------- U3 平滑化：控制點少時不改；端點 e 原本空白（跟設計寬）的保留空白 ---------- */
{ const _s = v105Smooth; v105Smooth = function (i) { const rv = state.revs[i === undefined ? state.rvSel : i]; if (!rv) return;
    if ((rv.cps || []).length && rv.cps.length <= 3) { updateStatus(`ℹ ${rvName(rv)} 只有 ${rv.cps.length} 個控制點，牆線已是自然曲線，不需平滑化（平滑化會增加控制點）。`); return; }
    const n0 = rv.e0 === null, n1 = rv.e1 === null; const r = _s.apply(this, arguments); if (n0) rv.e0 = null; if (n1) rv.e1 = null; if (n0 || n1) { rv._pck = null; RV_SIG = ''; rebuildAlignmentAndSections(); } return r; }; }

/* ---------- U8 舊專案有懸臂式／半重力式擋土牆：載入時提示鋼筋改依配筋表 ---------- */
{ const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments);
    try { const n = (state.revs || []).filter(rv => (rv.type === 'rwc' || rv.type === 'rwsg') && (((state.wc || {})[rv.id] || {}).rbm || 'design') === 'design').length;
      if (n) setTimeout(() => updateStatus(`ℹ 本專案有 ${n} 段懸臂式／半重力式擋土牆：鋼筋數量依配筋設計計算（v10.7 起；舊版是 kg/m³ 估算）。要沿用估算請在「配筋設計」卡右上角切換。`), 1500); } catch (e) { }
    return r; }; }

/* ---------- U7 新增道路邊坡設施後展開它所在的卡片 ---------- */
{ const _a = dnAdd; dnAdd = function (mode, type) { const r = _a.apply(this, arguments);
    const unf = () => { try { const p = document.getElementById('dnPanel'); if (!p) return; p.querySelectorAll('.sec-card.folded').forEach(x => x.classList.remove('folded')); } catch (e) { } }; setTimeout(unf, 500);
    setTimeout(() => { try { const p = document.getElementById('dnPanel'); if (!p) return; unf(); let c = p.closest('.sec-card, .card, .folded'); while (c) { c.classList.remove('folded'); c = c.parentElement && c.parentElement.closest('.folded'); }
        p.querySelectorAll('.folded').forEach(x => { if (x.contains(p.querySelector('.dn-sel, [data-dnsel]')) ) x.classList.remove('folded'); }); } catch (e) { } }, 120);
    return r; }; }

/* ---------- B6 兩路邊線求中心線：同側重複線略過、重疊部分截掉，不再折返 ---------- */
{ const _c = v105Chain; v105Chain = function (L) {
    if (!L || L.length < 2) return _c.apply(this, arguments);
    const pl = q => q.pts.map(p => ({ x: p.x, y: p.y })), tol = 0.3, kept = [pl(L[0])]; let dup = 0;
    const dTo = (P, x, y) => { const r = v105Proj(P, x, y); return r ? r.d : Infinity; };
    L.slice(1).forEach(q => { const Q = pl(q); if (kept.some(K => Q.every(p => dTo(K, p.x, p.y) < tol))) { dup++; return; } kept.push(Q); });
    // 每條線把落在其他已收線上的頭尾點截掉（重疊段只留一份）
    const out = [kept[0]]; kept.slice(1).forEach(Q => { let a = 0, b = Q.length - 1; const on = p => out.some(K => dTo(K, p.x, p.y) < tol);
      while (a < b - 1 && on(Q[a]) && on(Q[a + 1])) a++; while (b > a + 1 && on(Q[b]) && on(Q[b - 1])) b--; const R = Q.slice(a, b + 1); if (R.length >= 2) out.push(R); else dup++; });
    V109.chainDup = (V109.chainDup || 0) + dup;
    return _c.call(this, out.map(P => ({ pts: P })));
  }; }
/* ---------- U6 求中心線結果可反向 ---------- */
{ const _r = v93EdgeRun; v93EdgeRun = function () { V109.chainDup = 0; const r = _r.apply(this, arguments);
    try { if (V109.erev && ACL.res && ACL.mode === 'edge') { const R = ACL.res; R.path = R.path.slice().reverse(); R.ips = R.ips.slice().reverse(); const t = ACL.A; ACL.A = ACL.B; ACL.B = t; aclUI(); requestRedraw(); }
      if (V109.chainDup) setTimeout(() => updateStatus(`ℹ 已略過重複／重疊的路邊線 ${V109.chainDup} 段（同側線重畫或互相重疊時只取一份）。`), 0); } catch (e) { }
    return r; }; }
{ const _s = v93EdgeStart; v93EdgeStart = function () { V109.erev = false; return _s.apply(this, arguments); }; }
function v109EdgeRev() { V109.erev = !V109.erev; v93EdgeRun(); updateStatus(`⇄ 中心線方向已反向：起點 BP 在${V109.erev ? '另一端' : '原本那端'}（里程由 BP 往 EP 增加）。`); }
{ const _ui = aclUI; aclUI = function () { _ui.apply(this, arguments);
    try { if (ACL.mode !== 'edge' || !ACL.res) return; const box = document.getElementById('v93EdgeBox'); if (!box || box.querySelector('#v109Rev')) return;
      box.insertAdjacentHTML('beforeend', `<div style="margin-top:4px;display:flex;gap:4px;align-items:center;font-size:11px;"><button class="btn" id="v109Rev" onclick="v109EdgeRev()" title="中心線里程方向反過來（BP、EP 對調）">⇄ 反向</button><span style="color:var(--text-muted);">BP（里程 0）＝圖上綠色起點；方向不對按反向</span></div>`); } catch (e) { } }; }
/* 預覽畫方向箭頭（BP→EP） */
{ const _d = rvDrawPlan; rvDrawPlan = function () { _d.apply(this, arguments);
    try { if (state.viewMode !== '2D' || ACL.mode !== 'edge' || !ACL.res || !ACL.res.path || ACL.res.path.length < 2) return; const P = ACL.res.path, S = p => worldToScreen2D(p.x, p.y);
      ctx.save(); ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2;
      const n = Math.max(2, Math.min(8, Math.floor(P.length / 15))); for (let k = 1; k <= n; k++) { const i = Math.min(P.length - 2, Math.floor(P.length * k / (n + 1))), a = S(P[i]), b = S(P[i + 1]), an = Math.atan2(b.y - a.y, b.x - a.x);
        ctx.beginPath(); ctx.moveTo(a.x + 9 * Math.cos(an), a.y + 9 * Math.sin(an)); ctx.lineTo(a.x - 6 * Math.cos(an) + 6 * Math.sin(an), a.y - 6 * Math.sin(an) - 6 * Math.cos(an)); ctx.lineTo(a.x - 6 * Math.cos(an) - 6 * Math.sin(an), a.y - 6 * Math.sin(an) + 6 * Math.cos(an)); ctx.closePath(); ctx.fill(); }
      const q = S(P[0]); ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.font = 'bold 12px sans-serif'; ctx.fillText('BP', q.x + 8, q.y - 8); ctx.restore(); } catch (e) { } }; }

/* ============ 29 地形：匯入保留中心線、復原時測點與底圖一起還原、無地面提示、由底圖 3D 等高線重建 ============ */
/* ⑤ 已有中心線的專案再匯入地形：保留中心線（只有空專案才自動產生預設中心線） */
V109.keepAxis = 0;
{ const _r = resetDefaultAxisFromBounds; resetDefaultAxisFromBounds = function () { if (V109.keepAxis > 0 && (state.axisNodes || []).length >= 2) { V109.keptAxis = true; return; } return _r.apply(this, arguments); }; }
/* ③ 復原：快照同時記住當時的底圖（以參照保存，不複製大陣列） */
V109.rawStack = []; V109.rawOverride = null;
{ const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { const n0 = state.undoStack.length, top0 = state.undoStack[n0 - 1]; const r = _pu.apply(this, arguments); const n1 = state.undoStack.length;
    if (n1 > n0 || (n1 === n0 && state.undoStack[n1 - 1] !== top0)) { const o = V109.rawOverride || { raw: state.rawCadPolys, txt: state.rawCadTexts }; V109.rawStack.push(o); while (V109.rawStack.length > n1) V109.rawStack.shift(); }
    return r; }; }
{ const _u = undoLastAction; undoLastAction = function () { const n = state.undoStack.length, o = n && V109.rawStack.length === n ? V109.rawStack[n - 1] : null; const r = _u.apply(this, arguments);
    if (o) { V109.rawStack.length = state.undoStack.length; if (o.raw !== state.rawCadPolys) { state.rawCadPolys = o.raw || []; state.rawCadTexts = o.txt || []; requestRedraw(); } } else if (V109.rawStack.length > state.undoStack.length) V109.rawStack.length = state.undoStack.length;
    return r; }; }
{ const _ap = applyProject; applyProject = function () { V109.rawStack = []; return _ap.apply(this, arguments); }; }
['parseDXFToSurveyPoints', 'parseCSVPoints'].forEach(f => { const _f = window[f]; if (typeof _f !== 'function') return;
  window[f] = function () { const had = (state.axisNodes || []).length >= 2; V109.keepAxis++; V109.keptAxis = false; V109.rawOverride = { raw: state.rawCadPolys, txt: state.rawCadTexts };
    let nU = -1; if (had) { try { pushUndoSnapshot(); nU = state.undoStack.length; } catch (e) { } }
    try { return _f.apply(this, arguments); } finally { V109.keepAxis--;
      if (nU > 0 && state.undoStack.length > nU) { state.undoStack.length = nU; V109.rawStack.length = Math.min(V109.rawStack.length, nU); }   // 匯入過程的中間快照併成一步 V109.rawOverride = null;
      if (had && V109.keptAxis) { try { rebuildAlignmentAndSections(); } catch (e) { } setTimeout(() => updateStatus(`✅ 地形已匯入（${state.points.length} 點）；已保留原本的中心線（${state.axisNodes.length} 個 IP）。Ctrl＋Z 會連同底圖一起退回匯入前。`), 80); } } };
  if (f === 'parseDXFToSurveyPoints') parseDXFToSurveyPoints = window[f]; else parseCSVPoints = window[f]; });
/* ① 無測點但底圖有 3D 等高線：一鍵重建地形 */
function v109BasePts() { if (V109.bpRef === state.rawCadPolys && V109.bp) return V109.bp; const c = []; V109.bpRef = state.rawCadPolys; V109.bp = c; (state.rawCadPolys || []).forEach(q => { const P = q.pts || []; if (P.length < 2) return; for (let k = 0; k < P.length; k++) { const p = P[k], z = +p.z || +q.z || 0; if (!(z > 0.5)) continue; c.push({ id: '', x: p.x, y: p.y, z, code: 'CONT' });
      if (k < P.length - 1) { const p2 = P[k + 1], z2 = +p2.z || +q.z || 0, L = Math.hypot(p2.x - p.x, p2.y - p.y); if (z2 > 0.5 && L > 5 && L < 750) { const n = Math.floor(L / 5); for (let s = 1; s < n; s++) { const t = s * 5 / L; c.push({ id: '', x: p.x + t * (p2.x - p.x), y: p.y + t * (p2.y - p.y), z: z + t * (z2 - z), code: 'DENS' }); } } } } }); return c.slice(); }
function v109RebuildFromBase(silent) {
  const c = v109BasePts(); if (c.length < 3) { if (!silent) alert('底圖沒有帶高程的線（3D 等高線或高程點），無法重建地形。請重新匯入含高程的 DXF 或測點檔。'); return false; }
  const P = filterSpatialAndElevationOutliers(c, true, true); if (P.length < 3) { if (!silent) alert('底圖的高程點不足 3 點，無法重建地形。'); return false; }
  pushUndoSnapshot(); state.points = P.map((p, i) => ({ id: String(i + 1), x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), code: p.code }));
  onPointsUpdated(`⛰ 已由底圖 3D 等高線重建地形：${state.points.length} 點（中心線不變；Ctrl＋Z 可還原）。`); rebuildAlignmentAndSections(); return true;
}
{ const _g = v90ProfileFromGround; v90ProfileFromGround = function (tol, dz) {
    if (state.alignment && (state.alignment.segments || []).length && v90GroundPts().length < 2) {
      const n = v109BasePts().length;
      if (n >= 3) { if (!confirm(`目前沒有地形測點（三角網），所以取不到地面高程。\n\n底圖裡有帶高程的等高線（約 ${n} 點）。要由底圖 3D 等高線重建地形，再依地面產生設計線嗎？\n（中心線不會改變；Ctrl＋Z 可還原）`)) return false;
        if (!v109RebuildFromBase(true) || v90GroundPts().length < 2) { alert('重建後仍取不到中心線上的地面高程：請確認中心線在等高線範圍內。'); return false; } }
      else { alert('沒有可用的地面高程：目前沒有地形測點，底圖也沒有帶高程的線。\n\n請到「匯入」重新匯入含 3D 等高線或測點的 DXF／CSV（已有中心線會保留），再按一次。'); return false; } }
    return _g.apply(this, arguments); }; }
/* ④ 縱斷面沒有地面線時在圖上標示 */
window.addEventListener('load', () => { const b = document.createElement('div'); b.id = 'v109NoGround'; b.style.cssText = 'position:fixed;z-index:50;display:none;background:rgba(220,38,38,.92);color:#fff;font-size:12px;padding:5px 10px;border-radius:6px;pointer-events:auto;cursor:pointer;';
  b.title = '按一下：有底圖 3D 等高線時由底圖重建地形'; b.onclick = () => { if (v109BasePts().length >= 3) { if (confirm('由底圖 3D 等高線重建地形？（中心線不變；Ctrl＋Z 可還原）')) v109RebuildFromBase(); } else alert('底圖沒有帶高程的線，請重新匯入含高程的 DXF 或測點檔。'); };
  document.body.appendChild(b);
  setInterval(() => { try { const cv = document.getElementById('cadCanvas'); const no = (state.viewMode === 'PROFILE' || state.viewMode === 'CROSS') && !(state.triangles || []).length && (state.alignment.segments || []).length && !(typeof PG !== 'undefined' && PG.on && PG.view === 'STD');
      if (no && cv) { const r = cv.getBoundingClientRect(); b.style.left = (r.left + 12) + 'px'; b.style.top = (r.top + 52) + 'px'; b.textContent = `⚠ 沒有地形資料（測點 ${state.points.length}）：${state.viewMode === 'PROFILE' ? '縱斷面' : '橫斷面'}沒有地面線。${v109BasePts().length >= 3 ? '按這裡由底圖等高線重建' : '請重新匯入地形'}`; b.style.display = 'block'; } else b.style.display = 'none'; } catch (e) { } }, 1000); });

/* ============ 30 縱斷面既有防砂壩：只標位置（直立虛線＋編號），不畫壩體 ============ */
{ const _x = v102ExProf; v102ExProf = function (a, b) { const o = _x.apply(this, arguments);
    try { const all = _x.call(this, -1e9, 1e9).dam.slice().sort((p, q) => p.sc - q.sc); o.mark = o.dam.map(d => { const k = all.findIndex(q => Math.abs(q.sc - d.sc) < 1e-6); return { s: d.sc, n: k + 1, txt: d.txt }; }); o.dam = []; } catch (e) { o.mark = []; }
    return o; }; }
function v109ExMarkList(M) { return M.map(m => `既${m.n} ${formatStation(m.s)} ${m.txt.replace(/^既有/, '')}`).join('；'); }
{ const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) { _pp.apply(this, arguments);
    try { const M = (v102ExProf(a, b).mark || []); if (!M.length) return; const m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
      let zl = Infinity, zh = -Infinity; for (let s = a; s <= b; s += Math.max(1, (b - a) / 200)) { const z = groundAt(s); if (Number.isFinite(z)) { zl = Math.min(zl, z); zh = Math.max(zh, z); } }
      ctx.save(); ctx.strokeStyle = V93_EXCOL; ctx.fillStyle = V93_EXCOL; ctx.lineWidth = 1.2 * u; ctx.setLineDash([5 * u, 4 * u]); ctx.font = `bold ${10.5 * u}px "Noto Sans TC"`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      M.forEach(k => { const x = sx(k.s), zg = groundAt(k.s), yt = sy((Number.isFinite(zg) ? zg : zh) + 4), yb = sy(zl) + 8 * u; ctx.beginPath(); ctx.moveTo(x, yt); ctx.lineTo(x, yb); ctx.stroke(); ctx.fillText('既' + k.n, x, yt - 2 * u); });
      ctx.setLineDash([]); ctx.font = `${10 * u}px "Noto Sans TC"`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('既有防砂壩（只標位置）：' + v109ExMarkList(M), sx(a), sy(zl) + 10 * u);
      ctx.restore(); } catch (e) { console.error('v109ExMark', e); } }; }
{ const _xp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) { _xp.apply(this, arguments);
    try { const M = (v102ExProf(a, b).mark || []); if (!M.length) return; let zl = Infinity, zh = -Infinity; for (let s = a; s <= b; s += Math.max(1, (b - a) / 200)) { const z = groundAt(s); if (Number.isFinite(z)) { zl = Math.min(zl, z); zh = Math.max(zh, z); } }
      M.forEach(k => { const x = X(k.s), zg = groundAt(k.s), yt = Y((Number.isFinite(zg) ? zg : zh) + 4); D.line(x, yt, 0, x, Y(zl) - th * 0.5, 0, 'PROF_EXIST', 8); D.text(x, yt + th * 0.2, th * 0.7, '既' + k.n, 'PROF_EXIST', 8, { align: 'c', valign: 'b' }); });
      D.text(X(a), Y(zl) - th * 0.8, th * 0.6, '既有防砂壩（只標位置）：' + v109ExMarkList(M), 'PROF_EXIST', 8, { align: 'l', valign: 't' }); } catch (e) { console.error('v109ExMarkDxf', e); } }; }

/* ============ 31 平面鎖點：樁號（中心線上的樁位）、結構物（壩軸） ============ */
state.snapCfg = Object.assign({ sta: true, st: true }, state.snapCfg || {});
{ const _n = ipxNorm; ipxNorm = function (o) { const r = _n.apply(this, arguments); o = o || {}; r.sta = o.sta !== false; r.st = o.st !== false; return r; }; }
V109.mw = null; V109.snap = null;
window.addEventListener('mousemove', e => { try { const cv = document.getElementById('cadCanvas'); if (!cv || state.viewMode !== '2D') return; const r = cv.getBoundingClientRect(); V109.mw = screenToWorld2D(e.clientX - r.left, e.clientY - r.top); V109.alt = e.altKey; } catch (er) { } }, true);
function v109StaCands() { const c = []; (state.sections || []).forEach(s => { if (Number.isFinite(s.sta)) c.push({ s: s.sta, t: 'sta', n: s.staLabel || formatStation(s.sta) }); });
  (state.structs || []).forEach(st => { if (!st.par && Number.isFinite(st.sta)) c.push({ s: st.sta, t: 'st', n: st.name || '結構物' }); }); return c; }
const V109_STA_TOOLS = ['ADD_STRUCT', 'ADD_STA', 'ADD_REV'];
{ const _p = projectWorldPointToAlignment; projectWorldPointToAlignment = function (wx, wy) { const r = _p.apply(this, arguments);
    try { const cfg = state.snapCfg || {}; if (!r || V109.alt || !V109_STA_TOOLS.includes(state.activeTool) || state.viewMode !== '2D' || !V109.mw || Math.hypot(wx - V109.mw.x, wy - V109.mw.y) > 2 / dzPxM()) return r;
      const tol = 12 / dzPxM(); let best = null; v109StaCands().forEach(q => { if ((q.t === 'sta' && cfg.sta === false) || (q.t === 'st' && cfg.st === false)) return; const d = Math.abs(q.s - r.sta); if (d < tol && (!best || d < best.d - 1e-9 || (Math.abs(d - best.d) < 1e-9 && q.t === 'st'))) best = Object.assign({ d }, q); });
      V109.snap = best ? { sta: best.s, t: best.t, n: best.n } : null; if (!best) return r;
      const g = getPointAndNormalAtStation(best.s); return Object.assign({}, r, { sta: +best.s.toFixed(2), x: g ? g.x : r.x, y: g ? g.y : r.y, snapped: best.t }); } catch (e) { return r; } }; }
{ const _d = rvDrawPlan; rvDrawPlan = function () { _d.apply(this, arguments);
    try { const s = V109.snap; if (!s || !V109_STA_TOOLS.includes(state.activeTool) || state.viewMode !== '2D') return; const g = getPointAndNormalAtStation(s.sta); if (!g) return; const q = worldToScreen2D(g.x, g.y);
      ctx.save(); ctx.setLineDash([]); ctx.lineWidth = 2; ctx.strokeStyle = s.t === 'st' ? '#f59e0b' : '#22d3ee'; ctx.strokeRect(q.x - 7, q.y - 7, 14, 14);
      ctx.font = 'bold 11px "Noto Sans TC"'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; const t = (s.t === 'st' ? '鎖結構物 ' : '鎖樁號 ') + s.n; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,10,15,.9)'; ctx.strokeText(t, q.x + 9, q.y + 10); ctx.fillStyle = s.t === 'st' ? '#f59e0b' : '#22d3ee'; ctx.fillText(t, q.x + 9, q.y + 10); ctx.restore(); } catch (e) { } }; }
{ const _t = setTool; setTool = function () { V109.snap = null; return _t.apply(this, arguments); }; }
function v109SnapBtns() { const mid = document.getElementById('snapMid'); if (!mid || document.getElementById('snapSta')) return;
  mid.insertAdjacentHTML('afterend', `<button class="btn" id="snapSta" onclick="ipxSet('sta', !(state.snapCfg.sta !== false))" title="樁號：放置結構物、加樁、護岸起迄時，吸到中心線上的樁位（整樁、加樁、曲線點）；按住 Alt＝暫時不吸" style="padding:0 5px;min-width:0;">▮樁</button><button class="btn" id="snapSt" onclick="ipxSet('st', !(state.snapCfg.st !== false))" title="結構物：放置時吸到既有結構物（壩軸）的樁號；按住 Alt＝暫時不吸" style="padding:0 5px;min-width:0;">▣構</button>`); ipxSyncUI(); try { v86FitPlan(); } catch (e) { } }
{ const _s = ipxSet; ipxSet = function (k, v) { if (k === 'sta' || k === 'st') { state.snapCfg[k] = !!v; ipxSyncUI(); requestRedraw(); return; } return _s.apply(this, arguments); }; }
{ const _y = ipxSyncUI; ipxSyncUI = function () { const r = _y.apply(this, arguments); try { v109SnapBtns(); const c = state.snapCfg || {}; [['snapSta', c.sta !== false], ['snapSt', c.st !== false]].forEach(([id, a]) => { const b = document.getElementById(id); if (b) b.classList.toggle('active', a); }); } catch (e) { } return r; }; }
window.addEventListener('load', () => setTimeout(() => { try { ipxSyncUI(); } catch (e) { } }, 1500));

/* ============ 32 專頁樁號欄 ◀ ▾ ▶：找按鈕旁邊的輸入框（原本只找側欄 #rvBox） ============ */
V109.staInp = null;
window.addEventListener('mousedown', e => { const sp = e.target && e.target.closest && e.target.closest('.rvsta'); if (sp) V109.staInp = sp.querySelector('input[data-rv]'); }, true);
{ const _i = rvStaInput; rvStaInput = function (path, rvi) { const el = V109.staInp; if (el && el.isConnected && el.dataset.rv === path && (rvi === null || rvi === undefined || el.dataset.rvi === undefined || +el.dataset.rvi === +rvi)) return el;
    const r = _i.apply(this, arguments); if (r) return r; const sel = rvi === null || rvi === undefined ? `input[data-rv="${path}"]:not([data-rvi])` : `input[data-rv="${path}"][data-rvi="${rvi}"]`; return document.querySelector('#pgBody ' + sel) || document.querySelector('#pgLeft ' + sel) || document.querySelector(sel); }; }

/* ============ 33 護岸控制點：拖曳優先（不被斷面微調搶走）、側欄控制點列、圖上加點、雙擊加點、右鍵刪除 ============ */
function v109RvHandleHit(mx, my) { const rv = state.revs && state.revs[state.rvSel]; if (!rv || !rvVis(rv) || state.viewMode !== '2D') return null;
  for (let k = 0; k < (rv.cps || []).length; k++) { const hp = rvCpPt(rv, rv.cps[k]); if (!hp) continue; const q = worldToScreen2D(hp.x, hp.y); if (Math.hypot(q.x - mx, q.y - my) <= 9) return { t: 'cp', k }; }
  for (const wh of ['s0', 's1']) { const hp = rvHandlePt(rv, wh); if (!hp) continue; const q = worldToScreen2D(hp.x, hp.y); if (Math.abs(q.x - mx) <= 8 && Math.abs(q.y - my) <= 8) return { t: 'end', wh }; }
  return null; }
{ const _h = xpHit; xpHit = function (mx, my) { if (state.activeTool === 'PAN' && v109RvHandleHit(mx, my)) return null; return _h.apply(this, arguments); }; }
function v109CvXY(e) { const cv = document.getElementById('cadCanvas'), r = cv.getBoundingClientRect(); return { mx: e.clientX - r.left, my: e.clientY - r.top }; }
function v109CpAt(rv, w) { const pr = projectWorldPointToAlignment(w.x, w.y); if (!pr) return null; const L = rvLim(rv); let s = pr.sta; if (s <= L.a + 0.1 || s >= L.b - 0.1) return { err: '控制點須在護岸起迄樁號之間。' };
  s = Math.round(s * 2) / 2; const g = getPointAndNormalAtStation(s); if (!g) return null; let e = -((w.x - g.x) * g.nx + (w.y - g.y) * g.ny) * rvSg(rv) - rvWiden(rv, s); e = Math.max(0.1, Math.round(e * 10) / 10); return { s, e }; }
function v109CpInsert(rv, c) { pushUndoSnapshot(); rv.cps = (rv.cps || []).filter(q => Math.abs(q.s - c.s) > 0.25).concat([{ s: +c.s.toFixed(2), e: +c.e.toFixed(3) }]).sort((a, b) => a.s - b.s); rv._pck = null; RV_SIG = ''; rebuildAlignmentAndSections();
  updateStatus(`📍 ${rvName(rv)}：於 ${formatStation(c.s)} 加控制點（e＝${rvF(c.e)} m）。拖曳可移動、右鍵刪除；Ctrl＋Z 可還原。`); }
function v109CpPick() { const rv = state.revs[state.rvSel]; if (!rv) { updateStatus('⚠ 請先選一段護岸。'); return; } if (state.viewMode !== '2D') setViewMode('2D'); if (state.activeTool !== 'PAN') setTool('PAN');
  V109.cpPick = true; updateStatus(`📍 請在平面圖點「${rvName(rv)}」要加控制點的位置（點的位置＝新的牆線位置；Esc 取消）。`); }
window.addEventListener('keydown', e => { if (e.key === 'Escape' && V109.cpPick) { V109.cpPick = false; updateStatus('已取消加控制點。'); } }, true);
window.addEventListener('pointerdown', e => { if (!V109.cpPick || e.button !== 0 || !e.target || e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay') return;
  const rv = state.revs[state.rvSel]; V109.cpPick = false; if (!rv) return; e.preventDefault(); e.stopImmediatePropagation(); const { mx, my } = v109CvXY(e), c = v109CpAt(rv, screenToWorld2D(mx, my));
  if (!c) return; if (c.err) { updateStatus('⚠ ' + c.err); return; } v109CpInsert(rv, c); }, true);
window.addEventListener('dblclick', e => { try { if (state.viewMode !== '2D' || !e.target || (e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay')) return; const rv = state.revs[state.rvSel]; if (!rv || !rvVis(rv)) return;
    const { mx, my } = v109CvXY(e); if (v109RvHandleHit(mx, my)) return; const w = screenToWorld2D(mx, my); if (rvHitTest(w) !== state.rvSel) return; const c = v109CpAt(rv, w); if (!c || c.err) { if (c && c.err) updateStatus('⚠ ' + c.err); return; }
    e.preventDefault(); e.stopImmediatePropagation(); v109CpInsert(rv, c); } catch (er) { } }, true);
window.addEventListener('contextmenu', e => { try { if (!e.target || (e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay')) return; const { mx, my } = v109CvXY(e), h = v109RvHandleHit(mx, my); if (!h || h.t !== 'cp') return;
    e.preventDefault(); e.stopImmediatePropagation(); const rv = state.revs[state.rvSel], c = rv.cps[h.k]; pushUndoSnapshot(); rv.cps.splice(h.k, 1); rv._pck = null; RV_SIG = ''; rebuildAlignmentAndSections(); updateStatus(`🗑 ${rvName(rv)}：已刪除 ${formatStation(c.s)} 的控制點。Ctrl＋Z 可還原。`); } catch (er) { } }, true);
/* 右鍵在 mousedown（button 2）時不要觸發其他動作 */
window.addEventListener('mousedown', e => { if (e.button === 2 && e.target && e.target.id === 'cadCanvas') { const { mx, my } = v109CvXY(e), h = v109RvHandleHit(mx, my); if (h && h.t === 'cp') e.stopImmediatePropagation(); } }, true);
/* 側欄護岸卡片：控制點列 */
{ const _r = rvRenderUI; rvRenderUI = function () { const x = _r.apply(this, arguments);
    try { const box = document.getElementById('rvBox'), rv = state.revs[state.rvSel]; if (!box || !rv) return x; const row = [...box.querySelectorAll('div[onclick^="rvSel("]')].find(r => { const m = /rvSel\((\d+)\)/.exec(r.getAttribute('onclick')); return m && +m[1] === state.rvSel; });
      if (row && !row.querySelector('.v109-cp')) { const n = (rv.cps || []).length; const h = `<div class="v109-cp" style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;margin-top:3px;font-size:10.5px;" onclick="event.stopPropagation()"><span style="color:#0369a1;font-weight:700;">控制點 ${n} 個</span><button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="v109CpPick()" title="在平面圖點一下加控制點（也可在選取中的護岸線上雙擊）">＋ 圖上加點</button><button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="v109CpTable()" title="控制點表格（在專頁）">表格</button><span style="color:var(--text-muted);">拖曳移動／雙擊加點／右鍵刪除</span></div>`;
        const ops = row.querySelector('.v105-ops'); if (ops) ops.insertAdjacentHTML('beforebegin', h); else row.insertAdjacentHTML('beforeend', h); } } catch (e) { }
    return x; }; }

/* ---------- B3 補：置中後端點 —— 超出新中心線兩端的取樣點不用，端點改用法線與舊趾線交點 ---------- */
function v109CenClip(rv, old, pts) {
  try {
    const al = state.alignment, lo = al.startSta, hi = al.endSta, sg = rvSg(rv);
    const W = old.filter(o => Number.isFinite(o[2])).map(o => [o[2], o[3]]);
    const resid = p => { const g = getPointAndNormalAtStation(p.s); return g ? Math.abs((p.wx - g.x) * g.tx + (p.wy - g.y) * g.ty) : 0; };
    // 重新配對：pts 已排序，用世界座標殘差判斷是否被夾在端點
    const Q = old.map(([s, e, wx, wy]) => { const p = v105CenPt(rv, s, e, wx, wy, v => v); p.wx = wx; p.wy = wy; return p; }).filter(p => Number.isFinite(p.wx));
    if (Q.length < 2) return pts;
    const ok = Q.filter(p => resid(p) < 0.05).sort((a, b) => a.s - b.s);
    // 自由端（同側沒有相接的護岸）：起迄樁號改用舊趾線端點在新中心線上的投影，不用中心線對應
    const nb = state.revs.filter(o => o !== rv && o.side === rv.side), near = (v, f) => nb.some(o => o[f] !== null && Math.abs(o[f] - v) < 0.05);
    if (ok.length >= 2) {
      if (rv.s1 !== null && !near(rv.s1, 's0') && resid(Q[Q.length - 1]) < 0.05) rv.s1 = +ok[ok.length - 1].s.toFixed(3);
      if (rv.s0 !== null && !near(rv.s0, 's1') && resid(Q[0]) < 0.05) rv.s0 = +ok[0].s.toFixed(3);
    }
    const cut = st => { const g = getPointAndNormalAtStation(st); if (!g) return null; let best = null;
      for (let i = 0; i + 1 < W.length; i++) { const A = W[i], B = W[i + 1], dx = B[0] - A[0], dy = B[1] - A[1];
        const den = g.tx * dx + g.ty * dy; if (Math.abs(den) < 1e-9) continue; const u = -((A[0] - g.x) * g.tx + (A[1] - g.y) * g.ty) / den; if (u < -1e-6 || u > 1 + 1e-6) continue;
        const X = A[0] + dx * u, Y = A[1] + dy * u, e = -sg * ((X - g.x) * g.nx + (Y - g.y) * g.ny); if (e > 0.05 && (!best || e < best.e)) best = { s: st, e }; }
      return best; };
    let out = ok.map(p => ({ s: p.s, e: p.e }));
    if (Q.some(p => resid(p) >= 0.05)) {
      if (!out.length || out[0].s > lo + 0.3) { const c = cut(lo); if (c && Q[0].s <= lo + 1e-6) out.unshift(c); }
      if (!out.length || out[out.length - 1].s < hi - 0.3) { const c = cut(hi); if (c && Q[Q.length - 1].s >= hi - 1e-6) out.push(c); }
    }
    return out.length >= 2 ? out : pts;
  } catch (e) { return pts; }
}

/* ---------- ③按鈕掃描找到：直線段平移／延伸距離空白或 0 時按了沒反應 → 提示 ---------- */
{ const _t = segTranslate; segTranslate = function (sign) { const v = Math.abs(parseFloat((document.getElementById('segOff') || {}).value) || 0); if (!v) { updateStatus('⚠ 請先在「平移距離」輸入大於 0 的距離（m），再按平移。'); const e = document.getElementById('segOff'); if (e) e.focus(); return; } return _t.apply(this, arguments); }; }
{ const _e = segExtend; segExtend = function (w) { const v = parseFloat((document.getElementById('segExt') || {}).value) || 0; if (!v) { updateStatus('⚠ 請先在「延伸距離」輸入距離（m，負值＝縮短），再按延伸。'); const e = document.getElementById('segExt'); if (e) e.focus(); return; } return _e.apply(this, arguments); }; }
function v109CpPickPg() { try { if (typeof PG !== 'undefined' && PG.on && PG.view !== '2D') pgView('2D'); } catch (e) { } v109CpPick(); }

function v109CpTable() { pgOpen('rv', state.rvSel); }
/* 窄螢幕（< 1500 px）：鎖點列改短字，讓工具列放得下新加的「樁」「構」兩顆 */
function v109SnapCompact() { try { const n = innerWidth < 1500, r = document.getElementById('ipxRow'); if (!r) return;
    const set = (id, a, b) => { const e = document.getElementById(id); if (!e) return; if (!e.dataset.v109t) e.dataset.v109t = e.textContent; e.textContent = n ? b : e.dataset.v109t; e.style.padding = n ? '0 4px' : ''; };
    set('snapEnd', '', '□端'); set('snapMid', '', '△中');
    [...r.children].forEach(c => { if (!c.id && c.textContent.trim() === '吸附') c.style.display = n ? 'none' : ''; });
    try { v86FitPlan(); } catch (e) { } } catch (e) { } }
window.addEventListener('load', () => setTimeout(v109SnapCompact, 1700)); window.addEventListener('resize', () => { clearTimeout(V109.cpT); V109.cpT = setTimeout(v109SnapCompact, 200); });
