/* ============================================================================
   v10.5（2026-12-04）
   一、護岸偏移線自交：自動裁切迴圈＋最小圓角（87 號 B）；實長、數量、橫斷面 e 依裁切後的線
   二、「建議 R」：彎道內側偏距過大時建議中心線曲線半徑（87 號 C，預覽後套用）
   三、平滑化護岸：控制點精簡（87 號，手動按鈕）
   四、中心線置中：保持護岸地面位置、偏移量平滑、IP 最小間距、控制點精簡（87 號 A，配合 build105.py 字串替換）
   五、護岸清單：🗑 刪除、選取列操作列、重疊自動截開、重疊處再點換選、Delete 鍵、專頁鈕去重（86 號）
   六、置中鈕移到側欄＋調 e 後提示（下一步 26）
   七、由兩條路邊線求中心線：每側多線、Shift 帶入相連整串、缺口補接／單側推算、方向修正（85 號）
   八、塊狀護欄轉彎檢核只取護欄區間（下一步 23）
   ============================================================================ */
var V105 = { r: 1, tol: 0.05, gap: 5, gen: 0, cache: new Map(), noCorr: 0, pick: null, cyc: false, hintT: 0 };

/* ---------- 一、偏移線自交：裁切＋圓角 ---------- */
function v105SegX(a, b, c, d) {   // 線段 ab 與 cd 交點 → {t,u,x,y} 或 null
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null;
  const qx = c[0] - a[0], qy = c[1] - a[1], t = (qx * sy - qy * sx) / den, u = (qx * ry - qy * rx) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u, x: a[0] + rx * t, y: a[1] + ry * t } : null;
}
function v105Fillet(P, k, r) {   // P：[{x,y,s}]，在頂點 k 以半徑 r 修圓（兩側各退 T＝r·tan(θ/2)，不超過兩側可用長的 45%）
  const at = dir => { let acc = 0, i = k; const out = []; while (true) { const j = i + dir; if (j < 0 || j >= P.length) break; const L = Math.hypot(P[j].x - P[i].x, P[j].y - P[i].y); out.push({ i, j, acc, L }); acc += L; i = j; if (acc > 50) break; } return { segs: out, tot: acc }; };
  const B = at(-1), F = at(1); if (!B.segs.length || !F.segs.length) return P;
  const fb = B.segs.find(g => g.L > 1e-6), ff = F.segs.find(g => g.L > 1e-6); if (!fb || !ff) return P;
  const u1 = [P[k].x - P[fb.j].x, P[k].y - P[fb.j].y], u2 = [P[ff.j].x - P[k].x, P[ff.j].y - P[k].y], l1 = Math.hypot(...u1) || 1, l2 = Math.hypot(...u2) || 1;
  const cs = Math.max(-1, Math.min(1, (u1[0] * u2[0] + u1[1] * u2[1]) / l1 / l2)), th = Math.acos(cs); if (th < 0.05) return P;
  const T = Math.min(r * Math.tan(Math.min(th, 3.0) / 2), 0.45 * B.tot, 0.45 * F.tot); if (!(T > 0.02)) return P;
  const walk = (W, d) => { for (const g of W.segs) if (g.acc + g.L >= d - 1e-9) { const f = g.L ? (d - g.acc) / g.L : 0, a = P[g.i], b = P[g.j]; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, s: a.s + (b.s - a.s) * f, last: g.j }; } const g = W.segs[W.segs.length - 1]; return { x: P[g.j].x, y: P[g.j].y, s: P[g.j].s, last: g.j }; };
  const A = walk(B, T), C = walk(F, T), mid = [], n = 8;
  for (let q = 1; q < n; q++) { const t = q / n, m = 1 - t; mid.push({ x: m * m * A.x + 2 * m * t * P[k].x + t * t * C.x, y: m * m * A.y + 2 * m * t * P[k].y + t * t * C.y, s: A.s + (C.s - A.s) * t }); }   // 二次貝茲（與圓弧差 < 1%）
  const Af = { x: A.x, y: A.y, s: A.s }, Cf = { x: C.x, y: C.y, s: C.s };
  return P.slice(0, A.last + 1).concat([Af], mid, [Cf], P.slice(C.last));   // A.last：退後方向最後經過的點（索引較小），C.last 同理
}
function v105Untangle(pts, S) {   // pts：[[x,y]]、S：各點樁號 → {P:[{x,y,s}], cut:[[sa,sb]]}；無自交時 cut 為空
  let P = pts.map((p, i) => ({ x: p[0], y: p[1], s: S[i] })); const cut = [];
  const cAt = s => { const g = getPointAndNormalAtStation(s); return g ? [g.tx, g.ty] : null; };
  let from = 0;
  for (let guard = 0; guard < 20; guard++) {
    let r0 = -1, r1 = -1;
    for (let i = from; i + 1 < P.length; i++) { if (P[i + 1].s - P[i].s < 1e-9) continue; const t = cAt((P[i].s + P[i + 1].s) / 2); if (!t) continue;
      const rev = (P[i + 1].x - P[i].x) * t[0] + (P[i + 1].y - P[i].y) * t[1] <= 0;
      if (rev) { if (r0 < 0) r0 = i; r1 = i; } else if (r0 >= 0) break; }
    if (r0 < 0) break;
    const W = 250; let best = null;
    for (let i = Math.max(0, r0 - W); i <= r0; i++) for (let j = Math.max(r1, i + 2); j <= Math.min(P.length - 2, r1 + W); j++) { if (best && j - i >= best.j - best.i) break;
      const X = v105SegX([P[i].x, P[i].y], [P[i + 1].x, P[i + 1].y], [P[j].x, P[j].y], [P[j + 1].x, P[j + 1].y]); if (X) best = { i, j, X }; }
    if (!best) { P = P.slice(0, r0 + 1).concat(P.slice(r1 + 1)); cut.push([P[r0].s, P[r0 + 1] ? P[r0 + 1].s : P[r0].s]); from = r0 + 1; continue; }   // 迴圈伸出端點外：只去掉折回段
    const { i, j, X } = best, sa = P[i].s + (P[i + 1].s - P[i].s) * X.t, sb = P[j].s + (P[j + 1].s - P[j].s) * X.u;
    cut.push([sa, sb]);
    P = P.slice(0, i + 1).concat([{ x: X.x, y: X.y, s: sa }, { x: X.x, y: X.y, s: sb }], P.slice(j + 1));
    P = v105Fillet(P.slice(0, i + 2).concat(P.slice(i + 3)).map((q, k) => k === i + 1 ? Object.assign({}, q, { s: sa }) : q), i + 1, V105.r);
    from = Math.max(i + 1, P.findIndex((q, k) => k > i && q.s >= sb - 1e-9)); if (from < 0) break;
  }
  return { P, cut };
}
if (typeof rvPlanLines === 'function') {
  const _pl = rvPlanLines; rvPlanLines = function (rv, step) {
    V105.noCorr++; let R; try { R = _pl.apply(this, arguments); } finally { V105.noCorr--; } if (!R || V105.off) return R;
    try {
      let cutAll = [];
      R.pieces.forEach(pc => {
        const n = pc.toe.length - 1; if (n < 3) return; const S = []; for (let i = 0; i <= n; i++) S.push(pc.a + (pc.b - pc.a) * i / n);
        ['toe', 'top', 'back'].forEach(k => { const L = pc[k]; if (L.length !== S.length) return; const U = v105Untangle(L, S); if (!U.cut.length) return; pc[k] = U.P.map(q => [q.x, q.y]); if (k === 'toe') { pc.toeS = U.P.map(q => q.s); cutAll = cutAll.concat(U.cut); } });
        const mx = Math.max(pc.toe.length, pc.top.length, pc.back.length);   // 其他程式以同一索引取三線端點：短的補最後一點
        if (pc.toeS) ['toe', 'top', 'back'].forEach(k => { const L = pc[k]; while (L.length < mx) L.push(L[L.length - 1].slice()); }), (() => { while (pc.toeS.length < mx) pc.toeS.push(pc.toeS[pc.toeS.length - 1]); })();
        else if (pc.top.length !== pc.toe.length || pc.back.length !== pc.toe.length) ['toe', 'top', 'back'].forEach(k => { const L = pc[k]; while (L.length < mx) L.push(L[L.length - 1].slice()); });
      });
      R.cut = cutAll;
    } catch (e) { console.error('v105 untangle', e); }
    return R;
  };
}
function v105Key() { return V105.gen; }   // 快取在重建／改中心線時清除
function v105Trim(rv) {   // 裁切後趾線（頂點帶樁號）快取：{pieces:[{P}], cut}
  const k = v105Key(rv), c = V105.cache.get(rv); if (c && c.k === k) return c.v;
  const v = { pieces: [], cut: [] }; V105.noCorr++;
  try { const L = rvPlanLines(rv, 1); if (L) { L.pieces.forEach(pc => { if (pc.toeS) v.pieces.push({ P: pc.toe.map((p, i) => ({ x: p[0], y: p[1], s: pc.toeS[i] })) }); }); v.cut = L.cut || []; } } catch (e) { console.error('v105Trim', e); } finally { V105.noCorr--; }
  V105.cache.set(rv, { k, v }); return v;
}
function v105LenBetween(P, sA, sB) {   // 折線（頂點帶樁號，交點處樁號跳躍）在樁號 sA～sB 間的長度
  let len = 0; for (let i = 0; i + 1 < P.length; i++) { const a = Math.min(P[i].s, P[i + 1].s), b = Math.max(P[i].s, P[i + 1].s), L = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y);
    if (b - a < 1e-9) { if (a > sA + 1e-9 && a < sB - 1e-9) len += L; continue; } const lo = Math.max(a, sA), hi = Math.min(b, sB); if (hi > lo) len += L * (hi - lo) / (b - a); }
  return len;
}
if (typeof rvLen === 'function') {
  const _ln = rvLen; rvLen = function (rv, sA, sB) {
    const r = _ln.apply(this, arguments); if (!r.bad || V105.noCorr) return r;
    try { const T = v105Trim(rv), pc = T.pieces.find(q => q.P.length > 1 && sA >= q.P[0].s - 0.05 && sB <= q.P[q.P.length - 1].s + 0.05);
      if (pc && T.cut.length) { rv._v105cut = T.cut; return { len: v105LenBetween(pc.P, sA, sB), bad: false }; } } catch (e) { console.error('v105 rvLen', e); }
    return r;
  };
}
{ const _la = rvLenAt; rvLenAt = function (rv, a, b) {   // 標示用實長：有裁切時沿裁切後的趾線量
    try { const T = v105Trim(rv); if (T.cut.length && T.cut.some(c => Math.max(c[0], c[1]) > a && Math.min(c[0], c[1]) < b)) { const pc = T.pieces.find(q => q.P.length > 1 && a >= q.P[0].s - 0.05 && b <= q.P[q.P.length - 1].s + 0.05); if (pc) return v105LenBetween(pc.P, a, b); } } catch (e) { }
    return _la.apply(this, arguments); }; }
if (typeof rvAt === 'function') {   // 裁切區內：e＝法線與裁切後趾線的交點距離（橫斷面、數量跟著平面）
  const _at = rvAt; rvAt = function (rv, s) {
    const R = _at.apply(this, arguments); if (V105.noCorr || !rv || !R) return R;
    try { const T = v105Trim(rv); if (!T.cut.length || !T.cut.some(c => s > Math.min(c[0], c[1]) - 1e-6 && s < Math.max(c[0], c[1]) + 1e-6)) return R;
      const g = getPointAndNormalAtStation(s); if (!g) return R; const sg = rvSg(rv), dx = -g.nx * sg, dy = -g.ny * sg, F = R.e + 200, far = [g.x + dx * F, g.y + dy * F]; let best = null;
      T.pieces.forEach(pc => { for (let i = 0; i + 1 < pc.P.length; i++) { const X = v105SegX([g.x, g.y], far, [pc.P[i].x, pc.P[i].y], [pc.P[i + 1].x, pc.P[i + 1].y]); if (X) { const d = X.t * F; if (d > 0.05 && (best === null || d < best)) best = d; } } });
      if (best !== null && Math.abs(best - R.e) > 1e-3) return Object.assign({}, R, { e: best, eOrig: R.e });
    } catch (e) { console.error('v105 rvAt', e); }
    return R;
  };
}
{ const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { V105.gen++; V105.cache = new Map(); (state.revs || []).forEach(r => { r._v105cut = null; }); return _rb.apply(this, arguments); }; }
{ const _ch = computeHorizontalAlignment; computeHorizontalAlignment = function () { V105.gen++; V105.cache = new Map(); return _ch.apply(this, arguments); }; }

/* ---------- 二、建議 R ---------- */
function v105RNeed() {   // → [{node, sta, r, need, rv}]
  const al = state.alignment, N = state.axisNodes || [], out = []; if (!al || !al.segments) return out;
  al.segments.forEach(sg => {
    if (sg.type === 'LINE' || !(sg.r > 0)) return; const sm = (sg.startSta + sg.endSta) / 2, gm = getPointAndNormalAtStation(sm); if (!gm) return;
    let ni = -1, nd = 1e18; N.forEach((n, i) => { if (i === 0 || i === N.length - 1) return; const d = Math.hypot(n.x - gm.x, n.y - gm.y); if (d < nd) { nd = d; ni = i; } }); if (ni < 0) return;
    let need = 0, who = null;
    (state.revs || []).forEach(rv => { if (!rvVis(rv)) return; const L = rvLim(rv); if (L.b < sg.startSta || L.a > sg.endSta) return; const sgn = rvSg(rv);
      for (let s = Math.max(sg.startSta, L.a); s <= Math.min(sg.endSta, L.b) + 1e-9; s += 0.5) { const g = getPointAndNormalAtStation(s); if (!g) continue;
        const inner = ((sg.cx - g.x) * (-g.nx * sgn) + (sg.cy - g.y) * (-g.ny * sgn)) > 0; if (!inner) continue;
        V105.noCorr++; let R, G; try { R = rvAt(rv, s, rvEDefAt(s)); G = rvGeo(R, 0); } finally { V105.noCorr--; }
        const o = Math.max(R.e, G.a0 || 0, G.a0b || 0); if (o + V105.r > need) { need = o + V105.r; who = rv; } } });
    if (need > sg.r + 1e-6) out.push({ node: ni, sta: sm, r: sg.r, need: Math.ceil(need), rv: who });
  });
  return out;
}
function v105ROpen() {
  const L = v105RNeed(); const old = document.getElementById('v105RDlg'); if (old) old.remove();
  if (!L.length) { updateStatus('✅ 各彎道內側護岸偏距都小於曲線半徑，不需放大 R。'); return; }
  const save = (state.axisNodes || []).map(n => Object.assign({}, n)); let res = [];
  try { L.forEach(q => { state.axisNodes[q.node].r = q.need; }); computeHorizontalAlignment();
    res = L.map(q => { const n = state.axisNodes[q.node]; let ok = false; (state.alignment.segments || []).forEach(sg => { if (sg.type !== 'LINE' && Math.abs(sg.r - q.need) < 0.01) { const gm = getPointAndNormalAtStation((sg.startSta + sg.endSta) / 2); if (gm && Math.hypot(n.x - gm.x, n.y - gm.y) < q.need * 2 + 5) ok = true; } }); return Object.assign({}, q, { ok }); });
  } finally { state.axisNodes = save; computeHorizontalAlignment(); }
  V105.rPlan = res;
  const d = document.createElement('div'); d.id = 'v105RDlg';
  d.style.cssText = 'position:fixed;right:18px;top:90px;z-index:9999;background:#0f172a;color:#e2e8f0;border:1px solid #22d3ee;border-radius:6px;padding:8px 10px;font-size:12px;max-width:460px;box-shadow:0 4px 18px rgba(0,0,0,.5);';
  d.innerHTML = `<b>📐 建議曲線半徑（彎道內側護岸最大偏距＋${V105.r} m）</b>
    <table class="pt-table" style="font-size:11px;margin-top:4px;"><thead><tr><th>IP</th><th>樁號</th><th>現在 R</th><th>建議 R</th><th>護岸</th><th></th></tr></thead><tbody>${res.map(q => `<tr><td>IP${q.node}</td><td>${formatStation(q.sta)}</td><td>${q.r.toFixed(2)}</td><td><b>${q.need}</b></td><td>${q.rv ? rvShort(q.rv) : ''}</td><td>${q.ok ? '✓' : '<span style="color:#fb923c;" title="前後 IP 太近，切線長放不下">放不下</span>'}</td></tr>`).join('')}</tbody></table>
    <div style="font-size:10.5px;color:#94a3b8;margin-top:4px;line-height:1.5;">放大 R 會改變中心線長度：結構物、護岸、加樁、縱斷面都依新樁號重新對應（與「中心線置中」相同）。「放不下」的 IP 不改。Ctrl＋Z 可一次還原。</div>
    <div style="display:flex;gap:6px;margin-top:6px;justify-content:flex-end;"><button class="btn primary" onclick="v105RApply()" ${res.some(q => q.ok) ? '' : 'disabled'}>套用</button><button class="btn" onclick="document.getElementById('v105RDlg').remove()">取消</button></div>`;
  document.body.appendChild(d);
}
function v105RemapRun(change) {   // 改中心線後，依世界座標把所有以樁號記錄的資料重新對應
  const al = state.alignment, a0 = al.startSta, b0 = al.endSta, old = [];
  for (let s = a0; s < b0 + 1e-9; s += 1) { const ss = Math.min(s, b0), g = getPointAndNormalAtStation(ss); if (g) old.push([ss, g.x, g.y]); }
  change(); computeHorizontalAlignment();
  const knots = old.map(([s, x, y]) => { const pr = projectWorldPointToAlignment(x, y); return [s, pr ? pr.sta : s]; });
  for (let i = 1; i < knots.length; i++) if (knots[i][1] < knots[i - 1][1]) knots[i][1] = knots[i - 1][1];
  const M = v => { if (v <= knots[0][0]) return v + (knots[0][1] - knots[0][0]); const K = knots[knots.length - 1]; if (v >= K[0]) return v + (K[1] - K[0]); const i = Math.max(0, Math.min(knots.length - 2, Math.floor(v - knots[0][0]))), A = knots[i], B = knots[i + 1]; return A[1] + (B[1] - A[1]) * (v - A[0]) / ((B[0] - A[0]) || 1); };
  if (typeof v103Remap === 'function') v103Remap(M);
}
function v105RApply() {
  const P = (V105.rPlan || []).filter(q => q.ok); const d = document.getElementById('v105RDlg'); if (d) d.remove(); if (!P.length) return;
  pushUndoSnapshot(); if (typeof V103 !== 'undefined') V103.mute++;
  try { v105RemapRun(() => { P.forEach(q => { if (state.axisNodes[q.node]) state.axisNodes[q.node].r = q.need; }); }); RV_SIG = ''; if (typeof ST_SIG !== 'undefined') ST_SIG = ''; } finally { if (typeof V103 !== 'undefined') V103.mute--; }
  rebuildAlignmentAndSections(); updateStatus(`✅ 已放大 ${P.length} 個 IP 的曲線半徑（${P.map(q => 'IP' + q.node + '→' + q.need + ' m').join('、')}），中心線長 ${(+state.alignment.totalLength).toFixed(2)} m。Ctrl＋Z 可還原。`);
}

/* ---------- 三、平滑化護岸（控制點精簡） ---------- */
function v105Simplify(pts, tol, gap) {   // pts：[{s,e}] → 保留點（含兩端）：PCHIP 誤差 > tol 逐點加入，且與已保留點間距 ≥ gap
  const keep = [pts[0], pts[pts.length - 1]];
  for (let it = 0; it < 80; it++) { const P = keep.slice().sort((a, b) => a.s - b.s); let w = null, wd = tol;
    pts.forEach(p => { if (keep.some(k => Math.abs(k.s - p.s) < gap)) return; const d = Math.abs(rvPchip(P, p.s) - p.e); if (d > wd) { wd = d; w = p; } }); if (!w) break; keep.push(w); }
  return keep.sort((a, b) => a.s - b.s);
}
function v105Smooth(i) {
  const rv = state.revs[i === undefined ? state.rvSel : i]; if (!rv) return;
  if (!(rv.cps || []).length) { updateStatus('ℹ 這段護岸沒有控制點，不需要平滑化。'); return; }
  const L = rvLim(rv), n = Math.max(2, Math.ceil(L.b - L.a)), raw = [];
  for (let k = 0; k <= n; k++) { const s = L.a + (L.b - L.a) * k / n; raw.push({ s, e: rvERaw(rv, s, rvEDefAt(s)) - rvWiden(rv, s) }); }
  const sm = raw.map((p, k) => { if (k === 0 || k === raw.length - 1) return p; let a = 0, c = 0; for (let j = Math.max(0, k - 2); j <= Math.min(raw.length - 1, k + 2); j++) { a += raw[j].e; c++; } return { s: p.s, e: a / c }; });
  const keep = v105Simplify(sm, V105.tol, V105.gap), n0 = rv.cps.length;
  let dmax = 0; raw.forEach(p => { dmax = Math.max(dmax, Math.abs(rvPchip(keep, p.s) - p.e)); });
  pushUndoSnapshot(); rv.e0 = +keep[0].e.toFixed(3); rv.e1 = +keep[keep.length - 1].e.toFixed(3); rv.cps = keep.slice(1, -1).map(q => ({ s: +q.s.toFixed(3), e: +q.e.toFixed(3) })); rv._pck = null;
  RV_SIG = ''; rebuildAlignmentAndSections();
  updateStatus(`〰 ${rvName(rv)}：控制點 ${n0} → ${rv.cps.length} 個，牆線最大移動 ${dmax.toFixed(2)} m。Ctrl＋Z 可還原。`);
}

/* ---------- 四、中心線置中（build105.py 把 v103CenCompute／Apply 內對應句改呼叫以下函式） ---------- */
function v105IpGap(r) { return Math.max(10, r || 0); }   // 新增 IP 與既有 IP 的最小樁號間距
if (typeof v103CenSmoothD === 'function') {
  const _sd = v103CenSmoothD; v103CenSmoothD = function (raw, step) {   // 再做 ±10 m 移動平均：護岸交界不跳階
    const d = _sd.apply(this, arguments), h = Math.max(1, Math.round(10 / (step || 1))), o = d.slice();
    for (let i = 0; i < d.length; i++) { let a = 0, c = 0; for (let j = Math.max(0, i - h); j <= Math.min(d.length - 1, i + h); j++) { a += d[j]; c++; } o[i] = a / c; }
    return o;
  };
}
function v105CenOld(rv, s, base, eFb) {   // 舊中心線：護岸趾線（不含拉寬）的世界座標
  const g = getPointAndNormalAtStation(s), sg = rvSg(rv); if (!g) return [s, eFb];
  return [s, eFb, g.x - g.nx * sg * base, g.y - g.ny * sg * base];
}
function v105CenPt(rv, s, eFb, wx, wy, M) {   // 新中心線：投影世界座標得新樁號與 e；失敗退回舊算法
  if (!Number.isFinite(wx)) return { s: M(s), e: eFb };
  const pr = projectWorldPointToAlignment(wx, wy); if (!pr) return { s: M(s), e: eFb };
  const al = state.alignment; let t = pr.sta;
  for (let it = 0; it < 4; it++) { const g = getPointAndNormalAtStation(t); if (!g) break; const ds = (wx - g.x) * g.tx + (wy - g.y) * g.ty; t = Math.max(al.startSta, Math.min(al.endSta, t + ds)); if (Math.abs(ds) < 1e-4) break; }
  const g = getPointAndNormalAtStation(t); if (!g) return { s: M(s), e: eFb };
  const e = -rvSg(rv) * ((wx - g.x) * g.nx + (wy - g.y) * g.ny);
  return e > 0.05 && Number.isFinite(e) ? { s: t, e } : { s: M(s), e: eFb };
}

/* ---------- 五、護岸清單：刪除、操作列、截開、去重 ---------- */
function v105RvDel(i) { if (!state.revs[i]) return; state.rvSel = i; rvDel(); }
function v105RvCut(i) {   // 與同岸重疊的段：起點較前者的迄點改到另一段起點；完全包住時拆成前後兩段
  const rv = state.revs[i]; if (!rv) return; const ov = rvOverlaps(rv); if (!ov.length) return;
  if (rv.lk || ov.some(o => o.lk)) { updateStatus('⚠ 連動（🔗）中的護岸請先解除連動再截開。'); return; }
  pushUndoSnapshot(); const msg = [];
  ov.forEach(o => { const A0 = rvLim(rv), B0 = rvLim(o); const [A, LA, LB] = A0.a <= B0.a ? [rv, A0, B0] : [o, B0, A0];
    if (LA.b <= LB.a + 1e-6) return;
    if (LA.b > LB.b + 0.05) { const c = rvNorm(JSON.parse(JSON.stringify(Object.assign({}, A, { id: null, lk: null })))); c.s0 = +LB.b.toFixed(3); c.cps = (A.cps || []).filter(q => q.s > LB.b); state.revs.push(c); msg.push(`${rvShort(A)} 拆出 ${formatStation(LB.b)}～${formatStation(LA.b)}`); }
    A.s1 = +LB.a.toFixed(3); A.cps = (A.cps || []).filter(q => q.s < LB.a); msg.push(`${rvShort(A)} 迄點改 ${formatStation(LB.a)}`); });
  RV_SIG = ''; rebuildAlignmentAndSections(); updateStatus(`✂ 已截開重疊：${msg.join('；')}。Ctrl＋Z 可還原。`);
}
{ const _r = rvRenderUI; rvRenderUI = function () {
    const x = _r.apply(this, arguments);
    try {
      const box = document.getElementById('rvBox');
      if (box) {
        box.querySelectorAll('div[onclick^="rvSel("]').forEach(r => {
          const m = /rvSel\((\d+)\)/.exec(r.getAttribute('onclick')); if (!m) return; const i = +m[1], rv = state.revs[i]; if (!rv) return;
          const pgs = [...r.querySelectorAll('button')].filter(b => /pgOpen\('rv'/.test(b.getAttribute('onclick') || '') && !b.closest('.v105-ops')); if (pgs.length > 1) pgs.slice(1).forEach(b => b.remove());
          const f = r.firstElementChild;
          if (f && !r.querySelector('.v105-del')) { const b = document.createElement('button'); b.className = 'btn v105-del'; b.textContent = '🗑'; b.title = '刪除這段護岸（Ctrl＋Z 可還原）'; b.style.cssText = 'padding:0 5px;font-size:10.5px;color:#dc2626;'; b.setAttribute('onclick', `event.stopPropagation();v105RvDel(${i})`); f.appendChild(b); }
          if (rvOverlaps(rv).length && !r.querySelector('.v105-cut')) { const w = [...r.children].find(c => /範圍重疊/.test(c.textContent)); if (w) w.insertAdjacentHTML('beforeend', ` <button class="btn v105-cut" style="padding:0 5px;font-size:10px;" onclick="event.stopPropagation();v105RvCut(${i})" title="起點較前那段的迄點改到另一段起點（完全包住時拆成前後兩段）">✂ 自動截開</button>`); }
          if (i === state.rvSel && !r.querySelector('.v105-ops')) r.insertAdjacentHTML('beforeend', `<div class="v105-ops" style="display:flex;gap:3px;flex-wrap:wrap;margin-top:3px;" onclick="event.stopPropagation()"><button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="pgOpen('rv',${i})">✎ 專頁</button><button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="rvStdOpen()">標準圖</button><button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="rvCopyOpp()">複製到對岸</button>${(rv.cps || []).length ? `<button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="v105Smooth(${i})" title="控制點精簡（誤差 5 cm、間距 ≥ 5 m）並平滑折角">〰 平滑化</button>` : ''}<button class="btn" style="padding:0 6px;font-size:10.5px;color:#dc2626;" onclick="v105RvDel(${i})">🗑 刪除</button></div>`);
        });
        if (!document.getElementById('v105CenBtn')) { const g = box.querySelector('.clbtns'); if (g) { const two = state.revs.some(r => r.side === 'L') && state.revs.some(r => r.side === 'R');
          g.insertAdjacentHTML('afterend', `<div style="display:flex;gap:4px;margin-top:4px;"><button class="btn" id="v105CenBtn" style="flex:1 1 auto;" ${two ? '' : 'disabled'} onclick="v103CenterOpen()" title="${two ? '把中心線移到左右護岸中間（先預覽，可還原）' : '左右兩岸都要有護岸才能置中'}">⇔ 中心線置中到兩岸中間</button><button class="btn" id="v105RBtn" onclick="v105ROpen()" title="彎道內側護岸偏距大於曲線半徑時，建議放大 IP 半徑（先預覽）">📐 建議 R</button></div>`); } }
      }
      document.querySelectorAll('.rv-detail').forEach(card => { if (card.querySelector('.v105-note')) return; const rv = state.revs[state.rvSel]; if (!rv || !(rv._v105cut || []).length) return;
        const rg = rv._v105cut.map(c => `${formatStation(Math.min(c[0], c[1]))}～${formatStation(Math.max(c[0], c[1]))}`).join('、');
        const del = [...card.querySelectorAll('button')].find(b => /刪除/.test(b.textContent)), host = del ? del.parentElement : null;
        const h = `<div class="v105-note" style="margin-top:6px;color:#0369a1;font-size:11px;line-height:1.5;">ℹ ${rg} 彎道內側偏移線自相交叉，已自動裁切並修圓（r＝${V105.r} m）；實長、數量、橫斷面 e 依修圓後的線計算。<button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="v105ROpen()">📐 建議 R</button></div>`;
        if (host) host.insertAdjacentHTML('afterend', h); else card.insertAdjacentHTML('beforeend', h); });
    } catch (e) { console.error('v105 rvUI', e); }
    return x;
  }; }
/* 重疊處再點換選；Delete 鍵刪護岸 */
rvHitTest = function (wpt) {
  if (!state.revs || !state.revs.length) return -1;
  const proj = projectWorldPointToAlignment(wpt.x, wpt.y); if (!proj) return -1;
  const d = (wpt.x - proj.x) * proj.nx + (wpt.y - proj.y) * proj.ny, side = d > 0 ? 'L' : 'R', ao = Math.abs(d), tol = 6 * rvPxW(), H = [];
  state.revs.forEach((r, i) => {
    if (r.side !== side || !rvVis(r) || !rvPiecesInfo(r).some(pc => proj.sta >= pc.a - 1e-6 && proj.sta <= pc.b + 1e-6)) return;
    const R = rvAt(r, proj.sta, rvEDefAt(proj.sta)); if (ao >= R.e - tol && ao <= rvGeo(R, 0).a0b + tol) H.push(i);
  });
  V105.lastHits = H; if (!H.length) return -1;
  const k = H.indexOf(state.rvSel); if (k < 0) return H[H.length - 1];
  return V105.cyc ? H[(k + 1) % H.length] : state.rvSel;
};
{ const _md = rvMouseDown; rvMouseDown = function () {
    V105.cyc = true; V105.lastHits = []; let r; try { r = _md.apply(this, arguments); } finally { V105.cyc = false; }
    const H = V105.lastHits || []; V105.pick = (r || H.length) && state.revs[state.rvSel] ? 'rv' : null;
    if (!r && H.length > 1 && state.revs[state.rvSel]) updateStatus(`🧱 此處 ${H.length} 段重疊（${H.map(i => rvShort(state.revs[i])).join('／')}），已選「${rvName(state.revs[state.rvSel])}」；再點一次切換。Delete 鍵可刪除。`);
    return r;
  }; }
{ const _sl = rvSel; rvSel = function () { const r = _sl.apply(this, arguments); V105.pick = 'rv'; return r; }; }
window.addEventListener('keydown', e => {
  if (e.key !== 'Delete' || e.defaultPrevented || state.viewMode !== '2D') return;
  if (e.target && (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable)) return;
  if (e.ctrlKey || e.metaKey || e.altKey || V105.pick !== 'rv' || !state.revs[state.rvSel]) return;
  e.preventDefault(); V105.pick = null; rvDel();
});
window.addEventListener('mousedown', e => { const t = e.target; if (t && t.id !== 'cadCanvas' && t.id !== 'axisOverlay' && !(t.closest && t.closest('#rvBox'))) V105.pick = null; }, true);

/* ---------- 六、調 e 後提示置中 ---------- */
function v105CenHint() {
  try { if (!(state.revs.some(r => r.side === 'L') && state.revs.some(r => r.side === 'R'))) return; const now = Date.now(); if (now - V105.hintT < 1500) return; V105.hintT = now;
    let d = document.getElementById('v105CenHint'); if (d) d.remove(); d = document.createElement('div'); d.id = 'v105CenHint';
    d.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:9998;background:#0f172a;color:#e2e8f0;border:1px solid #a855f7;border-radius:6px;padding:6px 10px;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,.45);display:flex;gap:8px;align-items:center;';
    d.innerHTML = '已調整護岸 e。要把中心線置中到兩岸中間嗎？<button class="btn" onclick="this.parentElement.remove();v103CenterOpen()">⇔ 置中預覽</button><button class="btn" onclick="this.parentElement.remove()">✕</button>';
    document.body.appendChild(d); setTimeout(() => { if (d.parentElement) d.remove(); }, 10000);
  } catch (e) { }
}
{ const _x = rvXSet; rvXSet = function () { const r = _x.apply(this, arguments); v105CenHint(); return r; }; }
{ const _c = rvCpSet; rvCpSet = function (k, f) { const r = _c.apply(this, arguments); if (f === 'e') v105CenHint(); return r; }; }
{ const _s = rvSet; rvSet = function (el) { const r = _s.apply(this, arguments); try { if (/^e[01]$/.test(el.getAttribute('data-rv') || '')) v105CenHint(); } catch (e) { } return r; }; }
{ const _de = rvDragEnd; rvDragEnd = function () { const D = state.rvDrag, cp = !!(D && D.cp !== undefined && D.moved); const r = _de.apply(this, arguments); if (cp) v105CenHint(); return r; }; }

/* ---------- 七、由兩條路邊線求中心線：多線 ---------- */
var V105E = { S: [[], []], ph: 0, gap: 10, res: null };
function v105ChainAuto(pl, used) {   // Shift：同圖層、端點在缺口容許內、方向順接的整串（分岔取最順者）
  const out = [pl], pool = (state.rawCadPolys || []).filter(q => q !== pl && q.pts.length >= 2 && (q.layer || '0') === (pl.layer || '0') && !used.includes(q));
  const unit = (a, b) => { const v = [b.x - a.x, b.y - a.y], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l]; };
  const grow = (cur, dv) => {
    for (let g = 0; g < 500; g++) { let best = null;
      pool.forEach(q => { if (out.includes(q)) return; const P = q.pts, n = P.length;
        [[P[0], P[1], P[n - 1], P[n - 2]], [P[n - 1], P[n - 2], P[0], P[1]]].forEach(([s, s2, e, e2]) => { const d = Math.hypot(s.x - cur.x, s.y - cur.y); if (d > V105E.gap) return; const v = unit(s, s2), c = v[0] * dv[0] + v[1] * dv[1]; if (c < 0.5) return; const sc = d - 5 * c; if (!best || sc < best.sc) best = { q, e, e2, sc }; }); });
      if (!best) break; out.push(best.q); cur = best.e; dv = unit(best.e2, best.e); } };
  const P = pl.pts, n = P.length; grow(P[n - 1], unit(P[n - 2], P[n - 1])); grow(P[0], unit(P[1], P[0]));
  return out;
}
function v105Chain(L) {   // 同側多條 → 依端點串接成一條（第一條保持原方向）：{P:[{x,y,br}], gaps}
  if (!L.length) return null; const rest = L.slice(1).map(q => q.pts.map(p => ({ x: p.x, y: p.y }))); let P = L[0].pts.map(p => ({ x: p.x, y: p.y })); const gaps = [];
  const near = pt => { let best = null; rest.forEach((q, i) => { [[q[0], false], [q[q.length - 1], true]].forEach(([e, rv]) => { const d = Math.hypot(e.x - pt.x, e.y - pt.y); if (!best || d < best.d) best = { i, rv, d }; }); }); return best; };
  while (rest.length) {
    const h = near(P[P.length - 1]), t = near(P[0]), useH = h.d <= t.d, b = useH ? h : t; let q = rest.splice(b.i, 1)[0]; const big = b.d > V105E.gap;
    if (useH) { if (b.rv) q = q.slice().reverse(); if (b.d > 1e-3) { gaps.push({ a: P[P.length - 1], b: q[0], len: b.d, big }); q[0] = Object.assign({}, q[0], { br: big ? 'big' : 'gap' }); } P = P.concat(q); }
    else { if (!b.rv) q = q.slice().reverse(); if (b.d > 1e-3) { gaps.push({ a: q[q.length - 1], b: P[0], len: b.d, big }); P[0] = Object.assign({}, P[0], { br: big ? 'big' : 'gap' }); } P = q.concat(P); }
  }
  return { P, gaps };   // P[k].br：P[k-1]→P[k] 是補接段（'big'＝超過缺口容許）
}
function v105Resample(P, ds) {
  const out = []; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(L / ds)), big = b.br === 'big';
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, big: big && k > 0 && k < n }); }
  return out;
}
function v105Proj(P, x, y) {   // 點到折線最近點（含所在段是否大缺口、是否落在端點外）
  let best = null, tot = 0; for (let i = 1; i < P.length; i++) tot += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); let acc = 0;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, L = Math.sqrt(L2); let t = L2 ? ((x - a.x) * dx + (y - a.y) * dy) / L2 : 0; t = Math.max(0, Math.min(1, t));
    const px = a.x + dx * t, py = a.y + dy * t, d = Math.hypot(x - px, y - py); if (!best || d < best.d) best = { x: px, y: py, d, s: acc + L * t, ux: L ? dx / L : 0, uy: L ? dy / L : 0, big: b.br === 'big' && t > 1e-6 && t < 1 - 1e-6 }; acc += L; }
  if (best) { const atEnd = best.s < 1e-3 || best.s > tot - 1e-3, cos = best.d > 1e-6 ? Math.abs(((x - best.x) * best.ux + (y - best.y) * best.uy) / best.d) : 0; best.end = atEnd && cos > 0.05; } return best;
}
function v105Mid(CA, CB, ds) {   // 沿 A 取樣：兩側都有線＝中點；有一側在大缺口＝另一側＋平均路寬／2
  const A = v105Resample(CA.P, ds), raw = A.map(p => ({ p, q: v105Proj(CB.P, p.x, p.y) }));
  const ws = raw.filter(o => o.q && !o.q.end && !o.q.big && !o.p.big).map(o => o.q.d), w = ws.length ? ws.reduce((a, b) => a + b, 0) / ws.length : null;
  const M = [], W = []; let nSingle = 0;
  raw.forEach(({ p, q }) => { if (!q || q.end) return;
    if (!p.big && !q.big) { M.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }); W.push(q.d); return; }
    if (w === null || (p.big && q.big) || !(q.d > 1e-6)) return; nSingle++;
    if (p.big) M.push({ x: q.x + (p.x - q.x) / q.d * w / 2, y: q.y + (p.y - q.y) / q.d * w / 2 });
    else M.push({ x: p.x + (q.x - p.x) / q.d * w / 2, y: p.y + (q.y - p.y) / q.d * w / 2 }); });
  return { M, W, nSingle };
}
v93EdgeStart = function () {
  if (!(state.rawCadPolys || []).some(p => p.pts.length >= 2)) { alert('目前沒有已匯入的 DXF 線。請先在「匯入資料」開啟含左右路邊線的 AutoCAD DXF。'); return; }
  if (state.viewMode !== '2D') setViewMode('2D');
  ACL.A = ACL.B = null; ACL.res = null; ACL.mode = 'edge'; V93E.A = V93E.B = null; V105E.S = [[], []]; V105E.ph = 0; V105E.res = null; setTool('PICK_EDGES2');
  const tip = document.getElementById('hudToolTip'); if (tip) tip.innerHTML = '🛣【由兩條路邊線求中心線】第一側：點一下＝加入／再點＝移除，Shift＋點＝帶入同圖層相連整串；Enter＝換第二側，第二側 Enter＝計算；Backspace＝退一條；Esc 取消。';
  updateStatus('🛣 第一側：請點路邊線（可多條，Shift＋點帶入相連整串）。'); aclUI();
};
v93EdgeRun = function () {
  const SA = V105E.S[0].length ? V105E.S[0] : (V93E.A ? [V93E.A] : []), SB = V105E.S[1].length ? V105E.S[1] : (V93E.B ? [V93E.B] : []); if (!SA.length || !SB.length) return;
  const CA = v105Chain(SA), CB = v105Chain(SB), r1 = v105Mid(CA, CB, V93E.ds), r2 = v105Mid(CB, CA, V93E.ds);
  const R = r1.M.length >= r2.M.length ? r1 : r2; if (R.M.length < 2) { updateStatus('⚠ 兩側沒有重疊段（找不到對邊），請改點平行的左右路邊線。'); ACL.res = null; V105E.res = null; aclUI(); requestRedraw(); return; }
  const a0 = CA.P[0], a1 = CA.P[CA.P.length - 1], m0 = R.M[0], m1 = R.M[R.M.length - 1], rev = (m1.x - m0.x) * (a1.x - a0.x) + (m1.y - m0.y) * (a1.y - a0.y) < 0;   // 方向＝第一側（內積判斷）
  const M = rev ? R.M.slice().reverse() : R.M, Wd = R.W.length ? R.W : [0];
  const Ms = aclSmooth(M, 1); Ms[0] = M[0]; Ms[Ms.length - 1] = M[M.length - 1];
  const Q = v93MergeIPs(aclDP(Ms, Math.max(0.05, V93E.tol)), Math.max(5, V93E.ds * 3)), ips = aclIPs(Q); let len = 0; for (let i = 1; i < Ms.length; i++) len += Math.hypot(Ms[i].x - Ms[i - 1].x, Ms[i].y - Ms[i - 1].y);
  const wAvg = Wd.reduce((s, v) => s + v, 0) / Wd.length, wMin = Math.min(...Wd), wMax = Math.max(...Wd);
  ACL.A = { x: M[0].x, y: M[0].y }; ACL.B = { x: M[M.length - 1].x, y: M[M.length - 1].y };
  ACL.res = { path: Ms, ips, len, segs: [], ms: 0, eps: V93E.tol, dev: aclMaxDev(Ms, ips), edge: { wAvg, wMin, wMax } };
  V105E.res = { CA, CB, gaps: CA.gaps.concat(CB.gaps), nSingle: R.nSingle };
  V93E.A = SA[0]; V93E.B = SB[0];   // 讓面板標題顯示結果
  const g = V105E.res.gaps, gb = g.filter(x => x.big);
  updateStatus(`🛣 建議中心線：長約 ${len.toFixed(1)} m，BP＋${ips.length - 2} 個 IP＋EP，路寬 ${wMin.toFixed(2)}～${wMax.toFixed(2)} m（平均 ${wAvg.toFixed(2)} m）${g.length ? `；缺口 ${g.length} 處（${g.map(x => x.len.toFixed(1)).join('、')} m）` : ''}${gb.length ? `，其中 ${gb.length} 處超過 ${V105E.gap} m，改用單側＋平均路寬推算` : ''}。確認後按「套用為中心線」。`);
  aclUI(); requestRedraw();
};
{ const _ui = aclUI; aclUI = function () {
    _ui.apply(this, arguments);
    try { if (ACL.mode !== 'edge') return; let box = document.getElementById('v93EdgeBox'); const picking = state.activeTool === 'PICK_EDGES2';
      if (!box && picking) { const ab = document.getElementById('aclBox'); if (ab) { ab.innerHTML = '<div></div>'; state.activeTool = 'PICK_EDGES'; try { _ui.apply(this, arguments); } finally { state.activeTool = 'PICK_EDGES2'; } box = document.getElementById('v93EdgeBox'); } }
      if (!box) return; const S = V105E.S;
      const head = box.querySelector('b'); if (head && head.nextSibling && picking) head.nextSibling.textContent = `　${V105E.ph === 0 ? '第一側' : '第二側'}：已選 ${S[V105E.ph].length} 條`;
      const tot = L => L.reduce((s, q) => { let a = 0; for (let i = 1; i < q.pts.length; i++) a += Math.hypot(q.pts[i].x - q.pts[i - 1].x, q.pts[i].y - q.pts[i - 1].y); return s + a; }, 0);
      const r = V105E.res, gl = r && ACL.res ? r.gaps : [];
      const hint = box.lastElementChild; if (hint && /只取兩線重疊/.test(hint.textContent)) hint.textContent = '虛線＝建議中心線（未套用）；紅虛線＝缺口補接。中心線方向與第一側相同。';
      box.insertAdjacentHTML('beforeend', `<div class="v105e" style="margin-top:4px;font-size:10.5px;line-height:1.6;">第一側 ${S[0].length} 條／${tot(S[0]).toFixed(1)} m　第二側 ${S[1].length} 條／${tot(S[1]).toFixed(1)} m${gl.length ? `<br>缺口 ${gl.length} 處：${gl.map(x => `<span style="color:${x.big ? '#f87171' : '#fb923c'};">${x.len.toFixed(1)} m${x.big ? '（單側推算）' : ''}</span>`).join('、')}` : ''}
        <div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;align-items:center;"><span title="同側兩段之間的缺口小於此值用直線補接；大於此值改用另一側＋平均路寬推算。Shift＋點自動帶入也用此距離">缺口容許</span><span><input type="number" class="input-num" style="width:56px;" step="1" value="${V105E.gap}" onchange="V105E.gap=Math.max(0.5,+this.value||10);if(ACL.res)v93EdgeRun();else aclUI();"> m</span></div>
        ${picking ? `<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;">${V105E.ph === 0 ? `<button class="btn" onclick="v105ENext()" ${S[0].length ? '' : 'disabled'}>下一側 ▶（Enter）</button>` : `<button class="btn primary" onclick="v105ENext()" ${S[1].length ? '' : 'disabled'}>計算（Enter）</button>`}<button class="btn" onclick="v105EBack()">退一條（Backspace）</button></div>` : ''}</div>`);
    } catch (e) { console.error('v105 edgeUI', e); }
  }; }
{ const _ca = aclCancel; aclCancel = function () { if (state.activeTool === 'PICK_EDGES2') setTool('PAN'); V105E.S = [[], []]; V105E.ph = 0; V105E.res = null; return _ca.apply(this, arguments); }; }
{ const _ap = aclApply; aclApply = function () { const e = ACL.mode === 'edge'; const r = _ap.apply(this, arguments); if (e && !ACL.res) { V105E.S = [[], []]; V105E.ph = 0; V105E.res = null; } return r; }; }
{ const _oa = dzOvActive; dzOvActive = function () { return state.activeTool === 'PICK_EDGES2' || _oa.apply(this, arguments); }; }
{ const _od = dzOvDraw; dzOvDraw = function (oc) {
    if (state.activeTool !== 'PICK_EDGES2') return _od.apply(this, arguments);
    const m = AXOV_LAST, line = (pl, c, w) => { oc.strokeStyle = c; oc.lineWidth = w; oc.beginPath(); pl.pts.forEach((p, i) => { const s = worldToScreen2D(p.x, p.y); i ? oc.lineTo(s.x, s.y) : oc.moveTo(s.x, s.y); }); oc.stroke(); };
    V105E.S[0].forEach(pl => line(pl, '#22d3ee', 3)); V105E.S[1].forEach(pl => line(pl, '#facc15', 3));
    if (m) { const pl = dzNearPoly(m.x, m.y); if (pl) line(pl, '#ff00ff', 3); }
  }; }
{ const _dp = rvDrawPlan; rvDrawPlan = function () {   // 計算後預覽：兩側串接線（淡色）＋缺口（紅虛線）
    _dp.apply(this, arguments);
    try { const r = V105E.res; if (!r || ACL.mode !== 'edge' || !ACL.res || state.viewMode !== '2D') return; const S = p => worldToScreen2D(p.x, p.y);
      ctx.save(); [[r.CA, 'rgba(34,211,238,.55)'], [r.CB, 'rgba(250,204,21,.55)']].forEach(([C, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.setLineDash([]); ctx.beginPath(); C.P.forEach((p, i) => { const q = S(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke(); });
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.setLineDash([5, 3]); r.gaps.forEach(g => { const a = S(g.a), b = S(g.b); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }); ctx.restore(); } catch (e) { }
  }; }
function v105ENext() { const S = V105E.S; if (V105E.ph === 0) { if (!S[0].length) return; V105E.ph = 1; updateStatus(`🛣 第一側 ${S[0].length} 條；請點第二側路邊線（可多條），Enter 計算。`); aclUI(); if (typeof axisOvDraw === 'function') axisOvDraw(); return; }
  if (!S[1].length) return; setTool('PAN'); v93EdgeRun(); }
function v105EBack() { const S = V105E.S; if (!S[V105E.ph].length && V105E.ph === 1) V105E.ph = 0; else S[V105E.ph].pop(); aclUI(); requestRedraw(); if (typeof axisOvDraw === 'function') axisOvDraw(); }
window.addEventListener('mousedown', e => {
  if (state.activeTool !== 'PICK_EDGES2' || state.viewMode !== '2D' || e.button !== 0) return; if (e.target && e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay') return;
  e.preventDefault(); e.stopImmediatePropagation(); const rc = cadCanvas.getBoundingClientRect(), pl = dzNearPoly(e.clientX - rc.left, e.clientY - rc.top);
  if (!pl) { updateStatus('⚠ 游標附近沒有 DXF 線，請靠近線再點。'); return; }
  const S = V105E.S, me = S[V105E.ph], ot = S[1 - V105E.ph];
  if (ot.includes(pl)) { updateStatus('⚠ 這條線已在另一側。'); return; }
  if (e.shiftKey) { const ch = v105ChainAuto(pl, ot); let n = 0; ch.forEach(q => { if (!me.includes(q)) { me.push(q); n++; } }); updateStatus(`🛣 Shift：帶入同圖層相連 ${n} 條（本側共 ${me.length} 條）。`); }
  else { const k = me.indexOf(pl); if (k >= 0) { me.splice(k, 1); updateStatus(`🛣 已移除 1 條（本側 ${me.length} 條）。`); } else { me.push(pl); updateStatus(`🛣 ${V105E.ph === 0 ? '第一側' : '第二側'}已選 ${me.length} 條（圖層 ${pl.layer || '0'}）；Enter ${V105E.ph === 0 ? '換第二側' : '計算'}。`); } }
  aclUI(); requestRedraw(); if (typeof axisOvDraw === 'function') axisOvDraw();
}, true);
window.addEventListener('keydown', e => {
  if (state.activeTool !== 'PICK_EDGES2') return; if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); aclCancel(); updateStatus('已取消「由兩條路邊線求中心線」。'); }
  else if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); v105ENext(); }
  else if (e.key === 'Backspace') { e.preventDefault(); e.stopImmediatePropagation(); v105EBack(); }
}, true);

/* ---------- 八、塊狀護欄：轉彎檢核只取護欄區間 ---------- */
{ const _ck = v97Checks; v97Checks = function (d) {
    const o = _ck.apply(this, arguments); if (!d || d.type !== 'blk') return o;
    try { const p = dn2P(d), Lt = dnLen(d), s0 = d.mode === 'A' ? Math.min(d.s0, d.s1) : 0; let Rm = Infinity;
      const at = u => dnAt(d, s0 + Math.max(0, Math.min(Lt, u)));
      for (let u = 2; u <= Lt - 2 + 1e-9; u += 1) { const a = at(u - 2), b = at(u), c = at(u + 2); if (!a || !b || !c) continue;
        const A = Math.hypot(b.x - c.x, b.y - c.y), B = Math.hypot(a.x - c.x, a.y - c.y), C = Math.hypot(a.x - b.x, a.y - b.y), cr = Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)); if (cr < 1e-9) continue; const R = A * B * C / (2 * cr); if (R < Rm) Rm = R; }
      if (Rm > 1000) Rm = Infinity; const gi = Number.isFinite(Rm) ? p.G_gap - p.W_blk * p.L_blk / (Rm * 100) : p.G_gap, f = (v, n) => (+v).toFixed(n === undefined ? 2 : n);
      const k = o.findIndex(x => /^轉彎段內側淨距|^座間淨距/.test(x.t)), it = { ok: gi > 10, t: Number.isFinite(Rm) ? `轉彎段內側淨距約 ${f(gi, 1)} cm（本段最小半徑 ${f(Rm, 1)} m）` : `座間淨距 ${p.G_gap} cm（本段為直線）` };
      if (k >= 0) o[k] = it; } catch (e) { console.error('v105 blk', e); }
    return o;
  }; }

/* ---------- 九、復原後停留在原來的側欄分組（v10.4 起 Ctrl＋Z 會跳回結構物組，護岸卡片消失） ---------- */
if (typeof undoLastAction === 'function') {
  const _u = undoLastAction; undoLastAction = function () {
    const g0 = typeof earthGrp !== 'undefined' ? earthGrp : null, tb = document.querySelector('.panel-tab[data-tab="tab-earth"]'), on = !!(tb && tb.classList.contains('active'));
    const r = _u.apply(this, arguments);
    try { if (on && g0 !== null && earthGrp !== g0 && typeof earthShowGroup === 'function') { const t = () => { if (earthGrp !== g0) earthShowGroup(g0); }; t(); setTimeout(t, 60); setTimeout(t, 400); } } catch (e) { }
    return r;
  };
}
