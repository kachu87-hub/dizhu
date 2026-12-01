/* ============================================================================
   v9.3 小項目補強（45 號 v9.3 建議）
   一、設計寬 0：clmod 全圖 DXF 路寬邊線、stamod 樁號剖線半寬、lymod 出圖取景半寬（改在各模組內，0 為有效值）
   二、縱斷面用語依內容：圖上沒有護岸、結構物，只有路面／鋪面／整地時，列名改「坡度、計畫高、原地形高」；
       路面在縱橫斷面標「路面頂／計畫路面」不標「溝底」（改在 dnmod）；縱斷面加「計畫線／既有地面線」圖例
   三、既有物（state.exo）補上平面圖與縱斷面標示（畫面＋DXF：EXIST_PLAN／EXIST_TEXT、PROF_EXIST）
   四、由兩條路邊線求中心線：點左右兩條 DXF 線 → 沿線取中點 → 簡化成 BP→IP…→EP，預覽確認後才套用
   ============================================================================ */

/* ---------- 二、用語依內容 ---------- */
function v93RoadCtx() {   // true＝道路用語（沒有護岸、結構物，且有路面／鋪面／整地）
  if ((state.revs || []).length || (state.structs || []).length) return false;
  const road = (state.dns || []).some(d => typeof v90IsRoad === 'function' && v90IsRoad(d));
  return road || (state.paves || []).length > 0 || (state.grades || []).length > 0;
}
const V93_DEF_DN = '設計溪床高';
function v93DesignName(PF) { const n = (PF && PF.designName) || ''; return (!n || n === V93_DEF_DN) && v93RoadCtx() ? '計畫高' : n; }
function v93WithName(fn, self, args) {   // 暫時把設計高列名換成依內容的用語（使用者自訂名稱不動）
  const PF = state.pf, n0 = PF.designName, n1 = v93DesignName(PF); if (n1 === n0) return fn.apply(self, args);
  PF.designName = n1; try { return fn.apply(self, args); } finally { PF.designName = n0; }
}
if (typeof lyProfRows === 'function') {
  const _lr = lyProfRows; lyProfRows = function (PF, hasRv) {
    const R = _lr.apply(this, arguments); if (!v93RoadCtx()) return R;
    const custom = PF && PF.designName && PF.designName !== V93_DEF_DN;
    return R.map(r => r.key === 'grade' && r.label === '溪床坡度' ? Object.assign({}, r, { label: '坡度' }) : r.key === 'design' && !custom ? Object.assign({}, r, { label: '計畫高' }) : r);
  };
}
function v93PfLegendTxt() { return v93RoadCtx() ? ['計畫線（計畫高）', '既有地面線（原地形高）'] : ['計畫線（' + (state.pf.designName || V93_DEF_DN) + '）', '既有地面線（原地形高）']; }
if (typeof renderFullScreenProfile === 'function') {
  const _rp = renderFullScreenProfile; renderFullScreenProfile = function () {
    const r = v93WithName(_rp, this, arguments);
    try {
      if ((state.sections || []).length >= 2) {
        const dpr = window.devicePixelRatio || 1, W = cadCanvas.width / dpr, T = v93PfLegendTxt();
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = '11px "Noto Sans TC"'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        const w = Math.max(...T.map(t => ctx.measureText(t).width)) + 44, x = Math.max(8, W - w - 18), y = 92;
        ctx.fillStyle = 'rgba(7,10,15,.82)'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1; ctx.fillRect(x, y, w, 40); ctx.strokeRect(x, y, w, 40);
        [['#3b82f6', 1.6], ['#ffffff', 1.2]].forEach(([c, lw], i) => { const yy = y + 12 + i * 16; ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + 34, yy); ctx.stroke(); ctx.fillStyle = '#e2e8f0'; ctx.fillText(T[i], x + 40, yy); });
        ctx.restore();
      }
    } catch (e) { console.error('v93PfLegend', e); }
    return r;
  };
}
if (typeof dxfProfile === 'function') {
  const _xp = dxfProfile; dxfProfile = function (D, X0, yTop) {
    const r = v93WithName(_xp, this, arguments);
    try {
      const secs = state.sections; if (secs.length >= 2 && state.profile.calc.length) {
        const L = (secs[secs.length - 1].sta - secs[0].sta) || 1, th = Math.max(1.2, Math.min(4, L / 160)), T = v93PfLegendTxt(), y = yTop - 5.3 * th;
        const x1 = X0 + L * 0.55; D.line(x1, y, 0, x1 + th * 3, y, 0, 'PROF_DESIGN', 5); D.text(x1 + th * 3.4, y, th * 0.75, T[0], 'PROF_LEGEND', 7, { valign: 'm' });
        const x2 = x1 + th * 3.4 + T[0].length * th * 0.8 + th * 2; D.line(x2, y, 0, x2 + th * 3, y, 0, 'PROF_GROUND', 7); D.text(x2 + th * 3.4, y, th * 0.75, T[1], 'PROF_LEGEND', 7, { valign: 'm' });
      }
    } catch (e) { console.error('v93PfLegendDxf', e); }
    return r;
  };
}

/* ---------- 三、既有物：平面與縱斷面 ---------- */
function v93ExOff(q, s) { return typeof v90ExOff === 'function' ? v90ExOff(q, s) : (q.side === 'L' ? [-(q.d + q.w), -q.d] : [q.d, q.d + q.w]); }   // 橫斷面偏距（左負右正），同 v90ExPoly
function v93ExRange(q) { if (q.kind === 'culv') { const s = v90Lo(q), h = Math.max(0.3, q.w / 2); return [s - h, s + h]; } return [v90Lo(q), v90Hi(q)]; }
function v93ExPlan(q) {   // 平面幾何（世界座標）：沿線兩條偏距線＋中點與方向
  const al = state.alignment; if (!al || !al.segments || !al.segments.length) return null;
  let [a, b] = v93ExRange(q); a = Math.max(al.startSta, a); b = Math.min(al.endSta, b); if (!(b > a + 1e-3)) return null;
  let [o0, o1] = v93ExOff(q, (a + b) / 2); const n = Math.max(2, Math.ceil((b - a) / 1)), L0 = [], L1 = [], C = [];
  for (let k = 0; k <= n; k++) { const s = a + (b - a) * k / n, g = getPointAndNormalAtStation(s); if (!g) continue; const [p0, p1] = v93ExOff(q, s), P = o => [g.x - g.nx * o, g.y - g.ny * o]; L0.push(P(p0)); L1.push(P(p1)); C.push([g.x, g.y, g.nx, g.ny]); }
  if (L0.length < 2) return null;
  const m = C[Math.floor(C.length / 2)], m2 = C[Math.min(C.length - 1, Math.floor(C.length / 2) + 1)], m1 = C[Math.max(0, Math.floor(C.length / 2) - 1)];
  const far = q.side === 'L' ? o0 : o1, lo = far + (q.side === 'L' ? -1 : 1) * 1.0;   // 標註放在外側 1 m
  return { L0, L1, near: q.side === 'L' ? L1 : L0, farL: q.side === 'L' ? L0 : L1, lab: [m[0] - m[2] * lo, m[1] - m[3] * lo], dir: [m2[0] - m1[0], m2[1] - m1[1]], a, b };
}
function v93ExTxt(q) { return `${/^既有/.test(q.name) ? '' : '既有'}${q.name}` + (q.kind === 'culv' ? ` ø${(+q.w).toFixed(2)}` : '') + `（${q.side === 'L' ? '左' : q.side === 'C' ? '中' : '右'}）`; }
function v93Ang(dx, dy) { let an = Math.atan2(dy, dx); if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI; return an; }
const V93_EXCOL = '#94a3b8';
if (typeof rvDrawPlan === 'function') {
  const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try {
      if (state.viewMode !== '2D' || (typeof ST_NOPK !== 'undefined' && ST_NOPK)) return;
      (state.exo || []).forEach((q, i) => { const G = v93ExPlan(q); if (!G) return; const S = p => worldToScreen2D(p[0], p[1]), path = P => { ctx.beginPath(); P.forEach((p, k) => { const s = S(p); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); };
        ctx.save(); ctx.strokeStyle = V93_EXCOL; ctx.lineWidth = i === (typeof V90X_SEL !== 'undefined' ? V90X_SEL : -1) ? 2.2 : 1.2;
        if (q.kind === 'wall') { ctx.setLineDash([]); path(G.near); ctx.stroke(); ctx.lineWidth = 0.8; for (let k = 0; k < G.near.length; k += 2) { const a = S(G.near[k]), b = S(G.farL[k]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } }
        else { ctx.setLineDash(q.kind === 'road' ? [8, 4] : [5, 3]); path(G.L0); ctx.stroke(); path(G.L1); ctx.stroke(); ctx.setLineDash([]);
          [0, G.L0.length - 1].forEach(k => { const a = S(G.L0[k]), b = S(G.L1[k]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }); }
        const s = S(G.lab), d0 = S([0, 0]), d1 = S(G.dir); ctx.translate(s.x, s.y); ctx.rotate(v93Ang(d1.x - d0.x, d1.y - d0.y)); ctx.fillStyle = V93_EXCOL; ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(v93ExTxt(q), 0, 0); ctx.restore(); });
    } catch (e) { console.error('v93ExPlan', e); }
  };
}
if (typeof rvDxfPlan === 'function') {
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try {
      if (D._v93ex) return; D._v93ex = true;
      (state.exo || []).forEach(q => { const G = v93ExPlan(q); if (!G) return;
        if (q.kind === 'wall') { D.poly(G.near, 'EXIST_PLAN', 8, 0, false); for (let k = 0; k < G.near.length; k += 2) D.poly([G.near[k], G.farL[k]], 'EXIST_PLAN', 8, 0, false); }
        else { D.poly(G.L0, 'EXIST_PLAN', 8, 0, false, 'DASHED'); D.poly(G.L1, 'EXIST_PLAN', 8, 0, false, 'DASHED'); [0, G.L0.length - 1].forEach(k => D.poly([G.L0[k], G.L1[k]], 'EXIST_PLAN', 8, 0, false)); }
        D.text(G.lab[0], G.lab[1], 0.9, v93ExTxt(q), 'EXIST_TEXT', 8, { align: 'c', valign: 'm', rot: v93Ang(G.dir[0], G.dir[1]) * 180 / Math.PI }); });
    } catch (e) { console.error('v93ExPlanDxf', e); }
  };
}
function v93ExProf(a, b) {   // 縱斷面：區間（樁號＋地面高）；橫向排水＝管中心高
  const out = []; if ((state.sections || []).length < 2 || typeof groundAt !== 'function') return out;
  (state.exo || []).forEach(q => { let [s0, s1] = q.kind === 'culv' ? [v90Lo(q), v90Lo(q)] : [v90Lo(q), v90Hi(q)]; if (s1 < a - 1e-6 || s0 > b + 1e-6) return; s0 = Math.max(a, s0); s1 = Math.min(b, s1);
    const n = Math.max(1, Math.ceil((s1 - s0) / 2)), G = []; for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, z = groundAt(s); if (Number.isFinite(z)) G.push([s, z]); } if (!G.length) return;
    const zmin = Math.min(...G.map(p => p[1])); out.push({ q, s0, s1, zmin, zc: q.kind === 'culv' ? G[0][1] - q.w / 2 - 0.3 : null, txt: v93ExTxt(q) }); });
  return out;
}
if (typeof rvDrawProfile === 'function') {
  const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) {
    _pp.apply(this, arguments);
    try { v93ExProf(a, b).forEach((m, k) => { ctx.save(); ctx.strokeStyle = V93_EXCOL; ctx.fillStyle = V93_EXCOL; ctx.lineWidth = 1.4; ctx.setLineDash([]); ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'center';
      if (m.q.kind === 'culv') { const x = sx(m.s0), y = sy(m.zc); ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.stroke(); ctx.textBaseline = 'top'; ctx.fillText(m.txt, x, y + 8); }
      else { const y = sy(m.zmin) + 14 + (k % 3) * 13, x0 = sx(m.s0), x1 = sx(m.s1); ctx.beginPath(); ctx.moveTo(x0, y - 5); ctx.lineTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1, y - 5); ctx.stroke(); ctx.textBaseline = 'top'; ctx.fillText(m.txt, (x0 + x1) / 2, y + 2); }
      ctx.restore(); }); } catch (e) { console.error('v93ExProf', e); }
  };
}
if (typeof rvDxfProfile === 'function') {
  const _xpp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) {
    _xpp.apply(this, arguments);
    try { v93ExProf(a, b).forEach((m, k) => {
      if (m.q.kind === 'culv') { D.circle(X(m.s0), Y(m.zc), th * 0.35, 'PROF_EXIST', 8); D.text(X(m.s0), Y(m.zc) - th * 0.6, th * 0.7, m.txt, 'PROF_EXIST', 8, { align: 'c', valign: 't' }); }
      else { const y = Y(m.zmin) - th * (1.2 + (k % 3) * 1.1); D.poly([[X(m.s0), y + th * 0.4], [X(m.s0), y], [X(m.s1), y], [X(m.s1), y + th * 0.4]], 'PROF_EXIST', 8, 0, false); D.text((X(m.s0) + X(m.s1)) / 2, y - th * 0.15, th * 0.7, m.txt, 'PROF_EXIST', 8, { align: 'c', valign: 't' }); } }); } catch (e) { console.error('v93ExProfDxf', e); }
  };
}

/* ---------- 四、由兩條路邊線求中心線 ---------- */
const V93E = { A: null, B: null, ds: 2, tol: 0.3 };
function v93ProjPoly(P, x, y) {   // 點到折線最近點：{x,y,d,t（0～1 沿全長比例）,end（落在端點）}
  let best = null, acc = 0, tot = 0; for (let i = 1; i < P.length; i++) tot += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y);
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, L = Math.sqrt(L2); let t = L2 ? ((x - a.x) * dx + (y - a.y) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t, py = a.y + dy * t, d = Math.hypot(x - px, y - py); if (!best || d < best.d) best = { x: px, y: py, d, s: acc + L * t, ux: L ? dx / L : 0, uy: L ? dy / L : 0 }; acc += L; }
  if (best) { best.t = tot ? best.s / tot : 0; const atEnd = best.s < 1e-3 || best.s > tot - 1e-3, cos = best.d > 1e-6 ? Math.abs(((x - best.x) * best.ux + (y - best.y) * best.uy) / best.d) : 0; best.end = atEnd && cos > 0.05; } return best;   // 端點：剛好垂直對邊端點仍算重疊
}
function v93EdgeMid(PA, PB, ds) {   // 沿 A 每 ds 取樣、找 B 最近點取中點；兩端 A 超出 B 範圍（投影落在 B 端點）的部分略去
  const A = aclResample(PA.map(p => ({ x: p.x, y: p.y })), ds), M = [], W = [];
  A.forEach(p => { const q = v93ProjPoly(PB, p.x, p.y); if (!q || q.end) return; M.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }); W.push(q.d); });
  return { M, W };
}
function v93MergeIPs(Q, gap) {   // 轉角處中點線會被切角：相鄰兩個 IP 距離 < gap 時，以前後切線交點合併成一個 IP
  const P = Q.map(p => ({ x: p.x, y: p.y }));
  for (let it = 0; it < 200; it++) { let k = -1;
    for (let i = 1; i + 2 < P.length; i++) if (Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y) < gap) { k = i; break; }
    if (k < 0) break; const a = P[k - 1], b = P[k], c = P[k + 1], d = P[k + 2], d1x = b.x - a.x, d1y = b.y - a.y, d2x = d.x - c.x, d2y = d.y - c.y, den = d1x * d2y - d1y * d2x;
    let X = { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
    if (Math.abs(den) > 1e-9) { const t = ((c.x - a.x) * d2y - (c.y - a.y) * d2x) / den, I = { x: a.x + d1x * t, y: a.y + d1y * t }; if (Math.hypot(I.x - X.x, I.y - X.y) < gap * 2) X = I; }
    P.splice(k, 2, X); }
  return P;
}
function v93EdgeStart() {
  if (!(state.rawCadPolys || []).some(p => p.pts.length >= 2)) { alert('目前沒有已匯入的 DXF 線。請先在「匯入資料」開啟含左右路邊線的 AutoCAD DXF。'); return; }
  if (state.viewMode !== '2D') setViewMode('2D');
  ACL.A = ACL.B = null; ACL.res = null; ACL.mode = 'edge'; V93E.A = V93E.B = null; setTool('PICK_EDGES');
  document.getElementById('hudToolTip').innerHTML = '🛣【由兩條路邊線求中心線】：先點左路邊線（DXF 線，變洋紅色），再點右路邊線；兩線中點連成建議中心線（虛線），確認才套用。Esc 取消。';
  updateStatus('🛣 請點第一條路邊線（DXF 線）。'); aclUI();
}
function v93EdgeRun() {
  const A = V93E.A, B = V93E.B; if (!A || !B) return;
  const PA = A.pts.map(p => ({ x: p.x, y: p.y })), PB = B.pts.map(p => ({ x: p.x, y: p.y }));
  let r1 = v93EdgeMid(PA, PB, V93E.ds), r2 = v93EdgeMid(PB, PA, V93E.ds);   // 以較長的重疊段為準
  let R = r1.M.length >= r2.M.length ? r1 : r2; if (R.M.length < 2) { updateStatus('⚠ 兩條線沒有重疊段（找不到對邊），請改點平行的左右路邊線。'); ACL.res = null; aclUI(); requestRedraw(); return; }
  // 方向：與第一條線（A）同向
  const M = R === r1 ? R.M : R.M.slice().reverse(), Wd = R === r1 ? R.W : R.W.slice().reverse();
  const Ms = aclSmooth(M, 1); Ms[0] = M[0]; Ms[Ms.length - 1] = M[M.length - 1];
  const Q = v93MergeIPs(aclDP(Ms, Math.max(0.05, V93E.tol)), Math.max(5, V93E.ds * 3)), ips = aclIPs(Q); let len = 0; for (let i = 1; i < Ms.length; i++) len += Math.hypot(Ms[i].x - Ms[i - 1].x, Ms[i].y - Ms[i - 1].y);
  const wAvg = Wd.reduce((s, v) => s + v, 0) / Wd.length, wMin = Math.min(...Wd), wMax = Math.max(...Wd);
  ACL.A = { x: M[0].x, y: M[0].y }; ACL.B = { x: M[M.length - 1].x, y: M[M.length - 1].y };
  ACL.res = { path: Ms, ips, len, segs: [], ms: 0, eps: V93E.tol, dev: aclMaxDev(Ms, ips), edge: { wAvg, wMin, wMax } };
  updateStatus(`🛣 由兩條路邊線求得建議中心線：長約 ${len.toFixed(1)} m，BP＋${ips.length - 2} 個 IP＋EP，路寬 ${wMin.toFixed(2)}～${wMax.toFixed(2)} m（平均 ${wAvg.toFixed(2)} m）。確認後按「套用為中心線」。`);
  aclUI(); requestRedraw();
}
function v93EdgeSet(k, v) { const x = parseFloat(v); if (Number.isFinite(x) && x > 0) V93E[k] = x; if (V93E.A && V93E.B) v93EdgeRun(); }
function v93EdgeApplyW() {   // 把平均路寬寫入「設計寬」（可選）
  const r = ACL.res; if (!r || !r.edge) return; const w = +r.edge.wAvg.toFixed(2);
  ['corridorWidth', 'desWidth'].forEach(id => { const el = document.getElementById(id); if (el) { el.value = w; el.dispatchEvent(new Event('change', { bubbles: true })); el.dispatchEvent(new Event('input', { bubbles: true })); } });
  updateStatus(`✅ 設計寬已設為平均路寬 ${w} m。`); requestRedraw();
}
(function () {
  const _ui = aclUI; aclUI = function () {
    _ui.apply(this, arguments);
    try {
      const box = document.getElementById('aclBox'); if (!box) return;
      if (ACL.mode !== 'edge') return;
      if (!box.firstElementChild) { if (state.activeTool !== 'PICK_EDGES') return; box.innerHTML = '<div></div>'; }
      const r = ACL.res, f = (k, nm, u, st, tip) => `<span title="${tip}">${nm}</span><span><input type="number" class="input-num" style="width:56px;" step="${st}" value="${V93E[k]}" onchange="v93EdgeSet('${k}',this.value)"> ${u}</span>`;
      box.innerHTML = `<div id="v93EdgeBox" style="margin-top:5px;padding:5px 6px;border:1px solid #0e7490;border-radius:5px;background:rgba(14,116,144,.08);font-size:11px;line-height:1.5;">
        <b style="color:#22d3ee;">🛣 由兩條路邊線求中心線</b>　${!V93E.A ? '請點第一條路邊線' : !V93E.B ? '請點第二條路邊線' : r ? `長 ${r.len.toFixed(1)} m｜BP＋${r.ips.length - 2} IP＋EP｜路寬 ${r.edge.wMin.toFixed(2)}～${r.edge.wMax.toFixed(2)} m（平均 ${r.edge.wAvg.toFixed(2)}）` : ''}
        <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;margin-top:3px;align-items:center;">${f('ds', '取樣間距', 'm', 0.5, '沿一側邊線每隔多少公尺取一點，找另一側最近點取中點')}${f('tol', 'IP 簡化容許誤差', 'm', 0.1, '中點連線轉成 IP 折線時允許的最大偏差；越大 IP 越少')}
        <span title="各 IP 半徑，空間不足時自動縮小">預設曲線半徑</span><span><input type="number" class="input-num" style="width:56px;" step="1" value="${ACL.p.R}" onchange="aclSet('R',this.value);if(ACL.res)aclRedev();"> m</span></div>
        ${r ? `<div style="margin-top:3px;">與中點線最大偏離 <b style="color:${r.dev > 1 ? '#fb923c' : '#4ade80'};">${r.dev.toFixed(2)}</b> m。預覽上可拖曳 IP 圓點、Shift＋點刪除。</div>` : ''}
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">${r ? '<button class="btn primary" onclick="aclApply()">✅ 套用為中心線</button><button class="btn" onclick="v93EdgeApplyW()" title="把兩邊線的平均距離寫入設計寬">↔ 設計寬＝平均路寬</button>' : ''}<button class="btn" onclick="v93EdgeStart()">重新點選</button><button class="btn" onclick="aclCancel()">取消</button></div>
        <div style="color:var(--text-muted);font-size:10.5px;margin-top:3px;">虛線＝建議中心線（未套用）；只取兩線重疊的區段。中心線方向與第一條點選的線相同。</div></div>`;
    } catch (e) { console.error('v93EdgeUI', e); }
  };
  const _st = aclStart; aclStart = function () { ACL.mode = ''; return _st.apply(this, arguments); };
  const _ca = aclCancel; aclCancel = function () { ACL.mode = ''; V93E.A = V93E.B = null; if (state.activeTool === 'PICK_EDGES') setTool('PAN'); return _ca.apply(this, arguments); };
  const _ap = aclApply; aclApply = function () { const e = ACL.mode === 'edge'; const r = _ap.apply(this, arguments); if (e && !ACL.res) { ACL.mode = ''; V93E.A = V93E.B = null; aclUI(); } return r; };
  const _ru = aclRun; aclRun = function () { if (ACL.mode === 'edge') return v93EdgeRun(); return _ru.apply(this, arguments); };
  // 覆蓋層：游標下 DXF 線變洋紅；已選第一條以青色顯示
  const _oa = dzOvActive; dzOvActive = function () { return state.activeTool === 'PICK_EDGES' || _oa.apply(this, arguments); };
  const _od = dzOvDraw; dzOvDraw = function (oc) {
    if (state.activeTool !== 'PICK_EDGES') return _od.apply(this, arguments);
    const m = AXOV_LAST; const line = (pl, c, w) => { oc.strokeStyle = c; oc.lineWidth = w; oc.beginPath(); pl.pts.forEach((p, i) => { const s = worldToScreen2D(p.x, p.y); i ? oc.lineTo(s.x, s.y) : oc.moveTo(s.x, s.y); }); oc.stroke(); };
    if (V93E.A) line(V93E.A, '#22d3ee', 3); if (m) { const pl = dzNearPoly(m.x, m.y); if (pl && pl !== V93E.A) line(pl, '#ff00ff', 3); }
  };
  window.addEventListener('mousedown', e => {
    if (state.activeTool !== 'PICK_EDGES' || state.viewMode !== '2D' || e.button !== 0) return; if (e.target && e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay') return;
    e.preventDefault(); e.stopImmediatePropagation(); const rc = cadCanvas.getBoundingClientRect(), pl = dzNearPoly(e.clientX - rc.left, e.clientY - rc.top);
    if (!pl) { updateStatus('⚠ 游標附近沒有 DXF 線，請靠近線再點。'); return; }
    if (!V93E.A) { V93E.A = pl; updateStatus(`🛣 已選第一條路邊線（圖層 ${pl.layer || '0'}）；請點另一側路邊線。`); aclUI(); requestRedraw(); if (typeof axisOvDraw === 'function') axisOvDraw(); return; }
    if (pl === V93E.A) { updateStatus('⚠ 這條線已選過，請點另一側路邊線。'); return; }
    V93E.B = pl; state.activeTool = 'PAN'; setTool('PAN'); v93EdgeRun();
  }, true);
  window.addEventListener('keydown', e => { if (state.activeTool === 'PICK_EDGES' && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); aclCancel(); updateStatus('已取消「由兩條路邊線求中心線」。'); } }, true);
  // 按鈕：放在「📐 由 DXF 線轉中心線」旁
  const _cu = clUI; clUI = function () {
    _cu.apply(this, arguments);
    try { const b = [...document.querySelectorAll('button')].find(x => /由 DXF 線轉中心線/.test(x.textContent)); if (b && !document.getElementById('v93EdgeBtn')) b.insertAdjacentHTML('afterend', '<button class="btn" id="v93EdgeBtn" onclick="v93EdgeStart()" title="點左右兩條路邊線（已匯入的 DXF 線），沿線取兩線中點，簡化成 BP→IP…→EP；先顯示虛線預覽，確認才套用">🛣 由兩條路邊線求中心線</button>'); } catch (e) { }
  };
  window.addEventListener('load', () => { try { clUI(); } catch (e) { } });
})();

/* ---------- v9.3.1 橫斷面拖曳把手：未設定編輯類別時自動依選取物件 ----------
   v9.2 的把手只在 V92.kind（護岸／排水溝／防砂壩）已設定時才畫；剛新增護岸、開專案、直接進橫斷面時 V92.kind 為空 → 沒有把手。
   改為：單樁圖重畫前，若 V92.kind 為空或該類在此斷面沒有選取中的物件，依序改用護岸 → 排水溝 → 防砂壩中第一個在此斷面有選取物件者。 */
function v931PickKind() {
  if (state.viewMode !== 'CROSS' || state.crossDisplayMode !== 'SINGLE' || (V92.drag)) return;
  const sec = state.sections && state.sections[state.selectedStaIdx]; if (!sec) return;
  const has = k => { try { return !!v92Ctx(sec, k); } catch (e) { return false; } };
  if (V92.kind && has(V92.kind)) return;
  const k = ['rv', 'dn', 'st'].find(has); if (k && k !== V92.kind) { V92.kind = k; V92.focusK = null; }
}
if (typeof renderFullScreenCrossSections === 'function') {
  const _rc = renderFullScreenCrossSections; renderFullScreenCrossSections = function () { try { v931PickKind(); } catch (e) { } return _rc.apply(this, arguments); };
}
{ const _a = rvAdd; rvAdd = function () { const r = _a.apply(this, arguments); V92.kind = 'rv'; return r; }; }
if (typeof dnAdd === 'function') { const _a = dnAdd; dnAdd = function () { const r = _a.apply(this, arguments); V92.kind = 'dn'; return r; }; }
