/* ============================================================
   v12.6：地形分析五項（127 號 N3～N7）
   N3 快速剖面：平面隨手畫折線 → 小視窗畫原地形（三角網）、DEM、設計後地形，標距離／高差／坡度（不存檔）
   N4 特徵線投影到縱斷面：距中心線 d m 內的特徵線依樁號畫在縱斷面（左綠右粉），DXF 圖層 PROF_BRK
   N5 設計後地形：橫斷面加完成面線（青，含放坡），快速剖面同畫；縱斷面設計線本身就是中心線上的完成面
   N6 水滴路徑：點一處，沿三角網最陡下降畫到低窪處或出界，標長度、落差、平均坡度、穿過的特徵線
   N7 依特徵線放坡：選特徵線＋側＋（平台寬、橫坡）＋挖／填坡比 → 接地線、放坡面、挖填方
   ============================================================ */
const V126 = { qp: null, qpH: null, mouse: null, wd: [], gr: [], nid: 1, proj: { on: true, d: 10 }, fin: { cross: false }, al: null, open: false, us: [], grc: {} };

/* ---------- 共用：只用可見三角形的三角網高程（不足以 DEM 補） ---------- */
function v126Tin(x, y) {
  const I = typeof stTinIndex === 'function' ? stTinIndex() : null; if (!I) return null;
  const L = I.M.get(Math.floor((y - I.y0) / I.cell) * I.nx + Math.floor((x - I.x0) / I.cell)); if (!L) return null;
  for (const i of L) {
    const t = I.T[i]; if (t.hidden) continue; const a = I.P[t.a], b = I.P[t.b], c = I.P[t.c];
    const det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(det) < 1e-9) continue;
    const l1 = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / det, l2 = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / det, l3 = 1 - l1 - l2;
    if (l1 >= -1e-4 && l2 >= -1e-4 && l3 >= -1e-4) return l1 * a.z + l2 * b.z + l3 * c.z;
  }
  return null;
}
function v126Dem(x, y) { try { const z = typeof dzDemZ === 'function' ? dzDemZ(x, y) : null; return Number.isFinite(z) && z !== 0 ? z : null; } catch (e) { return null; } }   // DEM 無資料常為 0
function v126GZ(x, y) { const z = v126Tin(x, y); return z !== null ? z : v126Dem(x, y); }

/* ---------- 中心線快取投影：(x,y) → 樁號 s、偏距 o（左負右正，與橫斷面同） ---------- */
function v126Al() {
  const A = state.alignment; if (!A || !A.segments || !A.segments.length || !(A.totalLength > 0)) return null;
  const g0 = getPointAndNormalAtStation(A.startSta), g1 = getPointAndNormalAtStation(A.startSta + A.totalLength), gm = getPointAndNormalAtStation(A.startSta + A.totalLength / 2);
  if (!g0 || !g1 || !gm) return null;
  const sig = [A.startSta, A.totalLength, A.segments.length, g0.x, g0.y, g1.x, g1.y, gm.x, gm.y].map(v => (+v).toFixed(3)).join('|');
  if (V126.al && V126.al.sig === sig) return V126.al;
  const n = Math.max(2, Math.ceil(A.totalLength / 0.5)), P = [];
  for (let i = 0; i <= n; i++) { const s = A.startSta + A.totalLength * i / n, g = getPointAndNormalAtStation(s); if (g) P.push({ s, x: g.x, y: g.y, nx: g.nx, ny: g.ny }); }
  let x0 = Infinity, y0 = Infinity; P.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); });
  const cell = 10, M = new Map(); P.forEach((p, i) => { const k = Math.floor((p.x - x0) / cell) + '_' + Math.floor((p.y - y0) / cell); let L = M.get(k); if (!L) M.set(k, L = []); L.push(i); });
  V126.al = { sig, P, x0, y0, cell, M }; return V126.al;
}
function v126Proj(x, y, maxD) {
  const A = v126Al(); if (!A) return null; const ci = Math.floor((x - A.x0) / A.cell), cj = Math.floor((y - A.y0) / A.cell);
  let best = -1, bd = Infinity;
  for (let r = 0; r <= 60; r++) {
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { if (r && i > ci - r && i < ci + r && j > cj - r && j < cj + r) continue; const L = A.M.get(i + '_' + j); if (L) L.forEach(k => { const d = Math.hypot(A.P[k].x - x, A.P[k].y - y); if (d < bd) { bd = d; best = k; } }); }
    if (best >= 0 && bd < (r - 0.5) * A.cell) break; if (maxD && r * A.cell > maxD + A.cell * 2 && best < 0) return null;
  }
  if (best < 0) return null;
  let R = null; [best - 1, best].forEach(k => { const a = A.P[k], b = A.P[k + 1]; if (!a || !b) return; const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / L2)), px = a.x + dx * t, py = a.y + dy * t, d = Math.hypot(x - px, y - py);
    if (!R || d < R.d) { const nx = a.nx + (b.nx - a.nx) * t, ny = a.ny + (b.ny - a.ny) * t; R = { s: a.s + (b.s - a.s) * t, d, o: -((x - px) * nx + (y - py) * ny), end: (k === 0 && t === 0) || (k + 1 === A.P.length - 1 && t === 1) }; } });
  return R;
}

/* ---------- N5 設計後地形：放坡面優先，其次中心線斷面的設計面（desZ）；範圍外＝null（即原地形） ---------- */
function v126SecRange() { const S = (state.sections || []).filter(s => s.samples && s.samples.length >= 2); return S.length >= 2 ? S : null; }
function v126SecZ(s, o) {
  const S = v126SecRange(); if (!S || s < S[0].sta - 1e-6 || s > S[S.length - 1].sta + 1e-6) return null;
  let lo = S[0], hi = S[S.length - 1]; for (const c of S) { if (c.sta <= s + 1e-9) lo = c; if (c.sta >= s - 1e-9) { hi = c; break; } }
  if (hi.sta - lo.sta > 60) return null;
  const inR = c => o >= c.samples[0].offset - 1e-6 && o <= c.samples[c.samples.length - 1].offset + 1e-6;
  if (!inR(lo) || !inR(hi)) return null;
  const a = secInterp(lo, o, 'desZ'), b = secInterp(hi, o, 'desZ'); if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const L = hi.sta - lo.sta; return L < 1e-9 ? a : a + (b - a) * (s - lo.sta) / L;
}
function v126FinZ(x, y) {
  const g = v126GrZ(x, y); if (g !== null) return g;
  const p = v126Proj(x, y, 200); if (!p || p.end) return null; return v126SecZ(p.s, p.o);
}

/* ---------- 線段交點 ---------- */
function v126SegX(a, b, c, d) {
  const r = { x: b.x - a.x, y: b.y - a.y }, q = { x: d.x - c.x, y: d.y - c.y }, den = r.x * q.y - r.y * q.x; if (Math.abs(den) < 1e-12) return null;
  const t = ((c.x - a.x) * q.y - (c.y - a.y) * q.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u, x: a.x + r.x * t, y: a.y + r.y * t } : null;
}
function v126BrkLines() { return (typeof V123 !== 'undefined' && v123Opt().on) ? V123.brk.filter(L => L.on && !v123IsBnd(L) && L.pts.length >= 2) : []; }
function v126BrkHits(P) {   // 折線 P 與特徵線交點：[{d(沿 P 距離), L, z, x, y}]
  const out = []; let acc = 0;
  for (let i = 0; i < P.length - 1; i++) { const sl = Math.hypot(P[i + 1].x - P[i].x, P[i + 1].y - P[i].y);
    v126BrkLines().forEach(L => { const Q = L.closed ? L.pts.concat([L.pts[0]]) : L.pts; for (let k = 0; k < Q.length - 1; k++) { const X = v126SegX(P[i], P[i + 1], Q[k], Q[k + 1]); if (!X) continue; const z = Number.isFinite(Q[k].z) && Number.isFinite(Q[k + 1].z) ? Q[k].z + (Q[k + 1].z - Q[k].z) * X.u : null; out.push({ d: acc + sl * X.t, L, z, x: X.x, y: X.y }); } });
    acc += sl; }
  return out.sort((a, b) => a.d - b.d);
}
function v126StaTxt(x, y) { const p = v126Proj(x, y, 300); return p && !p.end && p.d < 300 ? formatStation(p.s) : ''; }

/* ================= N3 快速剖面 ================= */
function v126QPTool() { V126.qp = { pts: [], done: false }; V126.qpH = null; setTool('V126_QP'); const el = document.getElementById('hudToolTip'); if (el) el.innerHTML = '📈【快速剖面】在平面圖依序點兩點以上，雙擊、Enter 或右鍵結束；Esc 取消。結果不存檔。'; updateStatus('快速剖面：請點第 1 點。'); requestRedraw(); }
function v126QPCalc() {
  const Q = V126.qp; if (!Q || Q.pts.length < 2) return null; const P = Q.pts; let L = 0; const cum = [0]; for (let i = 1; i < P.length; i++) { L += Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); cum.push(L); }
  if (!(L > 0.01)) return null;
  const n = Math.min(800, Math.max(40, Math.ceil(L / 0.25))), S = [];
  for (let k = 0; k <= n; k++) { const d = L * k / n; let i = 0; while (i < P.length - 2 && cum[i + 1] < d) i++; const t = (d - cum[i]) / ((cum[i + 1] - cum[i]) || 1), x = P[i].x + (P[i + 1].x - P[i].x) * t, y = P[i].y + (P[i + 1].y - P[i].y) * t;
    const t0 = v126Tin(x, y); let m0 = v126Dem(x, y); if (m0 !== null && t0 !== null && Math.abs(m0 - t0) > 50) m0 = null; S.push({ d, x, y, t: t0, m: m0, f: v126FinZ(x, y) }); }
  const H = v126BrkHits(P), G = S.filter(s => s.t !== null || s.m !== null).map(s => ({ d: s.d, z: s.t !== null ? s.t : s.m }));
  let mx = 0; for (let i = 1; i < G.length; i++) { const dd = G[i].d - G[i - 1].d; if (dd > 1e-6) mx = Math.max(mx, Math.abs(G[i].z - G[i - 1].z) / dd); }
  const z0 = G.length ? G[0].z : null, z1 = G.length ? G[G.length - 1].z : null;
  return { S, L, cum, H, z0, z1, avg: G.length >= 2 ? (z1 - z0) / (G[G.length - 1].d - G[0].d || 1) : null, mx };
}
function v126QPFinish() { const Q = V126.qp; if (!Q) return; if (Q.pts.length < 2) { V126.qp = null; setTool('PAN'); requestRedraw(); updateStatus('快速剖面已取消（至少要 2 點）。'); return; } Q.done = true; setTool('PAN'); V126.qpR = v126QPCalc(); v126QPShow(); requestRedraw(); }
function v126QPClose() { V126.qp = null; V126.qpR = null; V126.qpH = null; const d = document.getElementById('v126QP'); if (d) d.remove(); requestRedraw(); }
function v126QPShow() {
  const R = V126.qpR; let d = document.getElementById('v126QP');
  if (!d) { d = document.createElement('div'); d.id = 'v126QP'; d.style.cssText = 'position:fixed;right:18px;bottom:46px;width:620px;z-index:60;background:#0f1520;border:1px solid #334155;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.5);font-size:11px;color:#e2e8f0;'; document.body.appendChild(d); }
  if (!R) { d.innerHTML = '<div style="padding:8px;">剖面線太短或不在地形範圍內。<button class="btn" onclick="v126QPClose()">關閉</button></div>'; return; }
  const f = v => v === null || !Number.isFinite(v) ? '—' : v.toFixed(2), pc = v => v === null ? '—' : (v * 100).toFixed(1) + '%';
  d.innerHTML = `<div id="v126QPHd" style="display:flex;align-items:center;gap:8px;padding:5px 8px;border-bottom:1px solid #334155;cursor:move;"><b>📈 快速剖面</b>
    <span>長 ${R.L.toFixed(2)} m</span><span>起 ${f(R.z0)}　終 ${f(R.z1)}　高差 ${R.z0 === null ? '—' : (R.z1 - R.z0 >= 0 ? '+' : '') + (R.z1 - R.z0).toFixed(2)} m</span><span>平均坡 ${pc(R.avg)}　最陡 ${pc(R.mx)}</span>
    <span style="margin-left:auto;"></span><button class="btn" style="padding:0 6px;" title="複製距離／高程表（可貼到 Excel）" onclick="v126QPCopy()">複製表</button><button class="btn" style="padding:0 6px;" onclick="v126QPClose()">✕</button></div>
    <canvas id="v126QPc" style="display:block;width:620px;height:250px;"></canvas>
    <div id="v126QPi" style="padding:3px 8px;color:#94a3b8;min-height:15px;">白＝原地形（三角網）　橘虛線＝DEM　青＝設計後地形　▲＝特徵線　｜滑鼠移到圖上看該點</div>`;
  const cv = document.getElementById('v126QPc'); cv.onmousemove = e => { const r = cv.getBoundingClientRect(); v126QPHover(e.clientX - r.left); }; cv.onmouseleave = () => { V126.qpH = null; v126QPDraw(); requestRedraw(); };
  const hd = document.getElementById('v126QPHd'); hd.onmousedown = e => { if (e.target.tagName === 'BUTTON') return; const r = d.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; const mv = ev => { d.style.left = (ev.clientX - ox) + 'px'; d.style.top = (ev.clientY - oy) + 'px'; d.style.right = 'auto'; d.style.bottom = 'auto'; }, up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); };
  v126QPDraw();
}
function v126QPGeom() {
  const R = V126.qpR, W = 620, H = 250, pl = 52, pr = 12, pt = 14, pb = 26; let z0 = Infinity, z1 = -Infinity;
  R.S.forEach(s => [s.t, s.m, s.f].forEach(z => { if (z !== null && Number.isFinite(z)) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); } })); R.H.forEach(h => { if (h.z !== null) { z0 = Math.min(z0, h.z); z1 = Math.max(z1, h.z); } });
  if (!Number.isFinite(z0)) { z0 = 0; z1 = 1; } const zr = Math.max(1, z1 - z0); z0 -= zr * 0.08; z1 += zr * 0.12;
  return { W, H, pl, pr, pt, pb, z0, z1, X: d => pl + d / R.L * (W - pl - pr), Y: z => pt + (z1 - z) / (z1 - z0) * (H - pt - pb) };
}
function v126QPDraw() {
  const cv = document.getElementById('v126QPc'), R = V126.qpR; if (!cv || !R) return; const G = v126QPGeom(), dpr = window.devicePixelRatio || 1;
  cv.width = G.W * dpr; cv.height = G.H * dpr; const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#070a0f'; c.fillRect(0, 0, G.W, G.H);
  c.font = '10px "JetBrains Mono"'; c.strokeStyle = '#162030'; c.fillStyle = '#93c5fd'; c.textAlign = 'right';
  const zs = Math.pow(10, Math.floor(Math.log10((G.z1 - G.z0) / 4))), zst = [1, 2, 5, 10].map(k => k * zs).find(v => (G.z1 - G.z0) / v <= 6) || zs * 10;
  for (let z = Math.ceil(G.z0 / zst) * zst; z <= G.z1; z += zst) { const y = G.Y(z); c.beginPath(); c.moveTo(G.pl, y); c.lineTo(G.W - G.pr, y); c.stroke(); c.fillText(z.toFixed(zst < 1 ? 1 : 0), G.pl - 4, y + 3); }
  c.textAlign = 'center'; const ds = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(v => R.L / v <= 8) || 1000;
  for (let x = 0; x <= R.L + 1e-6; x += ds) { const X = G.X(x); c.beginPath(); c.moveTo(X, G.pt); c.lineTo(X, G.H - G.pb); c.stroke(); c.fillText(x.toFixed(0), X, G.H - G.pb + 12); }
  R.cum.forEach(d => { const X = G.X(d); c.strokeStyle = '#475569'; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(X, G.pt); c.lineTo(X, G.H - G.pb); c.stroke(); c.setLineDash([]); });
  const line = (k, col, w, dash) => { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); let on = false; R.S.forEach(s => { const z = s[k]; if (z === null || !Number.isFinite(z)) { on = false; return; } const X = G.X(s.d), Y = G.Y(z); on ? c.lineTo(X, Y) : c.moveTo(X, Y); on = true; }); c.stroke(); c.setLineDash([]); };
  line('m', '#fb923c', 1, [4, 3]); line('t', '#ffffff', 1.4, []); line('f', '#22d3ee', 1.6, [7, 3]);
  R.H.forEach(h => { const z = h.z !== null ? h.z : (v126Tin(h.x, h.y)); if (z === null) return; const X = G.X(h.d), Y = G.Y(z); c.fillStyle = h.L.type === 'wall' ? '#ef4444' : '#fb923c'; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 5, Y + 9); c.lineTo(X + 5, Y + 9); c.closePath(); c.fill(); });
  if (V126.qpH) { const h = V126.qpH, X = G.X(h.d); c.strokeStyle = '#fde047'; c.beginPath(); c.moveTo(X, G.pt); c.lineTo(X, G.H - G.pb); c.stroke(); }
  c.fillStyle = '#64748b'; c.textAlign = 'left'; c.fillText('距離 (m)', G.W - 60, G.H - 3);
}
function v126QPHover(px) {
  const R = V126.qpR; if (!R) return; const G = v126QPGeom(), d = Math.max(0, Math.min(R.L, (px - G.pl) / (G.W - G.pl - G.pr) * R.L));
  let s = R.S[0]; R.S.forEach(q => { if (Math.abs(q.d - d) < Math.abs(s.d - d)) s = q; });
  const k = R.S.indexOf(s), a = R.S[Math.max(0, k - 2)], b = R.S[Math.min(R.S.length - 1, k + 2)], za = a.t ?? a.m, zb = b.t ?? b.m, sl = za !== null && zb !== null && b.d > a.d ? (zb - za) / (b.d - a.d) : null;
  V126.qpH = s; const f = v => v === null || !Number.isFinite(v) ? '—' : v.toFixed(2), st = v126StaTxt(s.x, s.y);
  const el = document.getElementById('v126QPi'); if (el) el.textContent = `距離 ${s.d.toFixed(2)} m｜原地形 ${f(s.t)}｜DEM ${f(s.m)}｜設計後 ${f(s.f)}${s.f !== null && s.t !== null ? `（${s.f - s.t >= 0 ? '填' : '挖'} ${Math.abs(s.f - s.t).toFixed(2)}）` : ''}｜坡度 ${sl === null ? '—' : (sl * 100).toFixed(1) + '%'}${st ? '｜最近樁號 ' + st : ''}`;
  v126QPDraw(); requestRedraw();
}
function v126QPCopy() { const R = V126.qpR; if (!R) return; const f = v => v === null || !Number.isFinite(v) ? '' : v.toFixed(3); const t = '距離\tX\tY\t原地形\tDEM\t設計後\n' + R.S.map(s => [s.d.toFixed(2), s.x.toFixed(3), s.y.toFixed(3), f(s.t), f(s.m), f(s.f)].join('\t')).join('\n'); try { navigator.clipboard.writeText(t).then(() => updateStatus(`已複製 ${R.S.length} 列。`), () => updateStatus('無法複製到剪貼簿（瀏覽器未允許）。')); } catch (e) { updateStatus('無法複製到剪貼簿。'); } return t; }

/* ================= N6 水滴路徑 ================= */
function v126WDTool() { setTool('V126_WD'); const el = document.getElementById('hudToolTip'); if (el) el.innerHTML = '💧【水滴路徑】在平面圖點起點，沿地形最陡方向往下流到低窪處或出界；可連續點多處，Esc 結束。'; updateStatus('水滴路徑：請點起點。'); }
function v126Drop(x, y, o) {
  o = o || {}; const step = o.step || 0.5, maxL = o.maxL || 3000; let z = v126Tin(x, y); if (z === null) return null;
  const P = [{ x, y, z }]; let L = 0, why = '低窪處', dir = null;
  for (let it = 0; it < 20000; it++) {
    let best = null;
    for (const r of [step, step * 2, step * 4, step * 8]) {
      for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2, qx = x + Math.cos(a) * r, qy = y + Math.sin(a) * r, qz = v126Tin(qx, qy); if (qz === null) continue; const s = (z - qz) / r; if (s > 1e-5 && (!best || s > best.s)) best = { x: qx, y: qy, z: qz, s, r }; }
      if (best) break;
    }
    if (!best) { let out = 0; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; if (v126Tin(x + Math.cos(a) * step, y + Math.sin(a) * step) === null) out++; } why = out ? '出界（三角網邊緣）' : '低窪處'; break; }
    L += best.r; x = best.x; y = best.y; z = best.z; P.push({ x, y, z }); dir = best;
    if (L > maxL) { why = '超過 ' + maxL + ' m 停止'; break; }
  }
  void dir;
  const simp = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = simp[simp.length - 1], b = P[i + 1], m = P[i]; if (distToSegment(m.x, m.y, a.x, a.y, b.x, b.y) > 0.05) simp.push(m); } if (P.length > 1) simp.push(P[P.length - 1]);
  const dz = P[0].z - P[P.length - 1].z, H = v126BrkHits(simp);
  return { id: V126.nid++, pts: simp.map(q => ({ x: +q.x.toFixed(3), y: +q.y.toFixed(3), z: +q.z.toFixed(3) })), L: +L.toFixed(2), dz: +dz.toFixed(3), slope: L > 0 ? dz / L : 0, why, hits: H.map(h => ({ x: h.x, y: h.y, name: h.L.name, sta: v126StaTxt(h.x, h.y) })) };
}
function v126WDAdd(x, y) { const W = v126Drop(x, y); if (!W) { updateStatus('這裡不在三角網範圍內。'); return null; } pushUndoSnapshot(); V126.wd.push(W); v126UI(); requestRedraw(); updateStatus(`水滴路徑 ${W.id}：長 ${W.L.toFixed(1)} m、落差 ${W.dz.toFixed(2)} m、平均坡 ${(W.slope * 100).toFixed(1)}%，止於${W.why}${W.hits.length ? `；穿過特徵線 ${W.hits.length} 處` : ''}。`); return W; }
function v126WDDel(i) { pushUndoSnapshot(); if (i < 0) V126.wd = []; else V126.wd.splice(i, 1); v126UI(); requestRedraw(); }

/* ================= N7 依特徵線放坡 ================= */
function v126GrLine(G) { return V123.brk.find(L => L.id === G.li) || null; }
function v126GrKey(G, L) { const T = state.triangles; return [T ? T.length : 0, (state.points || []).length, G.side, G.w, G.pct, G.nc, G.nf, L ? L.pts.map(q => q.x.toFixed(2) + ',' + q.y.toFixed(2) + ',' + (+q.z || 0).toFixed(3)).join(';') : ''].join('|'); }
function v126GrCalc(G) {
  const L = v126GrLine(G); if (!L) return { err: '找不到特徵線' }; const key = v126GrKey(G, L), C = V126.grc[G.id]; if (C && C.key === key && C.T === state.triangles) return C.r;
  const P = L.pts.filter(q => Number.isFinite(q.z)); let r;
  if (P.length < 2) r = { err: '特徵線沒有高程' };
  else {
    const sg = G.side === 'R' ? -1 : 1, nn = P.map((q, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return { x: -dy / l * sg, y: dx / l * sg }; });
    const top = [], plat = [], day = []; let miss = 0;
    P.forEach((q, i) => { const n = nn[i], w = Math.max(0, +G.w || 0), z0 = q.z - w * (+G.pct || 0) / 100, b = { x: q.x + n.x * w, y: q.y + n.y * w, z: z0 };
      top.push({ x: q.x, y: q.y, z: q.z }); plat.push(b);
      const g0 = v126GZ(b.x, b.y); let D = null;
      if (g0 !== null) { const fill = g0 < z0, nr = Math.max(0.01, fill ? +G.nf : +G.nc); let prev = { t: 0, e: fill ? z0 - g0 : g0 - z0 };
        for (let t = 0.1; t <= 300; t += 0.1) { const x = b.x + n.x * t, y = b.y + n.y * t, g = v126GZ(x, y); if (g === null) break; const zd = fill ? z0 - t / nr : z0 + t / nr, e = fill ? zd - g : g - zd;
          if (e <= 0) { const tt = prev.t + (t - prev.t) * prev.e / ((prev.e - e) || 1); D = { x: b.x + n.x * tt, y: b.y + n.y * tt, z: fill ? z0 - tt / nr : z0 + tt / nr, k: fill ? 'F' : 'C' }; break; } prev = { t, e }; } }
      if (!D) { miss++; D = { x: b.x, y: b.y, z: z0, k: '?' }; } day.push(D); });
    const rows = (+G.w > 0) ? [top, plat, day] : [top, day], tris = [];
    for (let r0 = 0; r0 < rows.length - 1; r0++) for (let i = 0; i < P.length - 1; i++) { const A = rows[r0][i], B = rows[r0][i + 1], C2 = rows[r0 + 1][i + 1], D2 = rows[r0 + 1][i]; tris.push([A, B, C2], [A, C2, D2]); }
    const poly = top.concat(day.slice().reverse()); let area = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; area += a.x * b.y - b.x * a.y; } area = Math.abs(area) / 2;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; poly.forEach(q => { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); });
    const cs = Math.max(0.2, Math.sqrt(Math.max(1, area) / 60000)); let cut = 0, fill = 0, ar = 0;
    for (let x = x0 + cs / 2; x < x1; x += cs) for (let y = y0 + cs / 2; y < y1; y += cs) { const zd = v126TrisZ(tris, x, y); if (zd === null) continue; const g = v126GZ(x, y); if (g === null) continue; ar += cs * cs; if (zd > g) fill += (zd - g) * cs * cs; else cut += (g - zd) * cs * cs; }
    r = { top, plat, day, tris, poly, area: ar, cut, fill, miss, bb: [x0, y0, x1, y1] };
  }
  V126.grc[G.id] = { key, T: state.triangles, r }; return r;
}
function v126TrisZ(T, x, y) {
  for (const t of T) { const [a, b, c] = t, det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(det) < 1e-12) continue;
    const l1 = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / det, l2 = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / det, l3 = 1 - l1 - l2;
    if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) return l1 * a.z + l2 * b.z + l3 * c.z; }
  return null;
}
function v126GrZ(x, y) {
  for (const G of V126.gr) { if (!G.on) continue; const r = v126GrCalc(G); if (!r || r.err || x < r.bb[0] || x > r.bb[2] || y < r.bb[1] || y > r.bb[3]) continue; const z = v126TrisZ(r.tris, x, y); if (z !== null) return z; }
  return null;
}
function v126GrAdd(li, side, w, pct, nc, nf) {
  const L = V123.brk[li]; if (!L) { updateStatus('請先選一條特徵線。'); return null; } if (v123IsBnd(L)) { updateStatus('邊界線不能放坡。'); return null; }
  pushUndoSnapshot(); const G = { id: V126.nid++, li: L.id, name: '放坡' + (V126.gr.length + 1), side: side === 'R' ? 'R' : 'L', w: +w || 0, pct: +pct || 0, nc: +nc || 0.5, nf: +nf || 1.5, on: true };
  V126.gr.push(G); const r = v126GrCalc(G); v126UI(); requestRedraw();
  if (r.err) updateStatus('放坡失敗：' + r.err); else updateStatus(`${G.name}：挖方 ${r.cut.toFixed(1)} m³、填方 ${r.fill.toFixed(1)} m³、面積 ${r.area.toFixed(1)} m²${r.miss ? `；${r.miss} 點未接到地面（出三角網）` : ''}。`);
  return G;
}
function v126GrSet(i, k, v) { const G = V126.gr[i]; if (!G) return; pushUndoSnapshot(); if (k === 'del') V126.gr.splice(i, 1); else G[k] = k === 'on' ? !!v : (k === 'side' ? v : +v); v126UI(); requestRedraw(); }

/* ================= 平面圖繪製 ================= */
function v126DrawPlan() {
  const S = (x, y) => worldToScreen2D(x, y); ctx.save();
  V126.gr.forEach(G => { if (!G.on) return; const r = v126GrCalc(G); if (!r || r.err) return;
    ctx.fillStyle = 'rgba(180,120,60,0.16)'; ctx.beginPath(); r.poly.forEach((q, k) => { const s = S(q.x, q.y); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.closePath(); ctx.fill();
    for (let i = 0; i < r.day.length - 1; i++) { const a = S(r.day[i].x, r.day[i].y), b = S(r.day[i + 1].x, r.day[i + 1].y); ctx.strokeStyle = r.day[i].k === 'F' ? '#4ade80' : (r.day[i].k === 'C' ? '#f59e0b' : '#94a3b8'); ctx.lineWidth = 1.5; ctx.setLineDash([6, 3]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.setLineDash([]); ctx.strokeStyle = 'rgba(226,232,240,0.55)'; ctx.lineWidth = 1; const E = r.plat;
    r.day.forEach((d, i) => { const a = S(E[i].x, E[i].y), b = S(d.x, d.y), t = i % 2 ? 0.45 : 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); ctx.stroke(); });
    const m = r.day[Math.floor(r.day.length / 2)], ms = S(m.x, m.y); ctx.fillStyle = '#fbbf24'; ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.fillText(`${G.name} 挖 ${r.cut.toFixed(0)} 填 ${r.fill.toFixed(0)} m³`, ms.x, ms.y - 6); });
  V126.wd.forEach(W => { if (W.pts.length < 2) return; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.setLineDash([]); ctx.beginPath(); W.pts.forEach((q, k) => { const s = S(q.x, q.y); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke();
    let acc = 0; for (let i = 1; i < W.pts.length; i++) { const a = W.pts[i - 1], b = W.pts[i], l = Math.hypot(b.x - a.x, b.y - a.y); acc += l; if (acc >= 15 || i === W.pts.length - 1) { acc = 0; const sa = S(a.x, a.y), sb = S(b.x, b.y), an = Math.atan2(sb.y - sa.y, sb.x - sa.x); ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(sb.x, sb.y); ctx.lineTo(sb.x - 8 * Math.cos(an - 0.4), sb.y - 8 * Math.sin(an - 0.4)); ctx.lineTo(sb.x - 8 * Math.cos(an + 0.4), sb.y - 8 * Math.sin(an + 0.4)); ctx.closePath(); ctx.fill(); } }
    const p0 = S(W.pts[0].x, W.pts[0].y); ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(p0.x, p0.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.font = '10px "JetBrains Mono"'; ctx.textAlign = 'left'; ctx.fillText(`💧${W.id} ${W.L.toFixed(0)}m ${(W.slope * 100).toFixed(1)}%`, p0.x + 6, p0.y - 6);
    W.hits.forEach(h => { const s = S(h.x, h.y); ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.stroke(); }); });
  const Q = V126.qp; if (Q && Q.pts.length) { ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2; ctx.setLineDash(Q.done ? [] : [5, 3]); ctx.beginPath(); Q.pts.forEach((q, k) => { const s = S(q.x, q.y); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); if (!Q.done && V126.mouse && state.activeTool === 'V126_QP') { const s = S(V126.mouse.x, V126.mouse.y); ctx.lineTo(s.x, s.y); } ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e879f9'; Q.pts.forEach((q, k) => { const s = S(q.x, q.y); ctx.fillRect(s.x - 3, s.y - 3, 6, 6); if (k === 0) { ctx.font = '10px "JetBrains Mono"'; ctx.fillText('A', s.x + 5, s.y - 5); } });
    if (V126.qpH) { const s = S(V126.qpH.x, V126.qpH.y); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.stroke(); } }
  ctx.restore();
}

/* ================= N4 特徵線投影到縱斷面 ================= */
function v126ProjLines(a, b) {
  const out = []; if (!V126.proj.on) return out; const dMax = Math.max(0, +V126.proj.d || 0);
  v126BrkLines().forEach(L => { let cur = null; const P = L.closed ? L.pts.concat([L.pts[0]]) : L.pts;
    const flush = () => { if (cur && cur.pts.length >= 2) out.push(cur); cur = null; };
    P.forEach(q => { if (!Number.isFinite(q.z)) { flush(); return; } const p = v126Proj(q.x, q.y, dMax + 20); if (!p || p.end || Math.abs(p.o) > dMax || p.s < a - 1e-6 || p.s > b + 1e-6) { flush(); return; }
      const sd = p.o < 0 ? 'L' : 'R'; if (cur && cur.sd !== sd) { flush(); } if (!cur) cur = { L, sd, pts: [], o: 0 }; cur.pts.push([p.s, q.z]); cur.o = Math.max(cur.o, Math.abs(p.o)); });
    flush(); });
  out.forEach(c => { if (c.pts[0][0] > c.pts[c.pts.length - 1][0]) c.pts.reverse(); });
  return out;
}
function v126DrawProfile(sx, sy, a, b) {
  const Ls = v126ProjLines(a, b); if (!Ls.length) return; ctx.save();
  Ls.forEach((c, k) => { const col = c.sd === 'L' ? '#a3e635' : '#f472b6'; ctx.strokeStyle = col; ctx.lineWidth = 1.3; ctx.setLineDash(c.L.type === 'wall' ? [2, 2] : [8, 3, 2, 3]); ctx.beginPath(); c.pts.forEach((p, i) => { const x = sx(p[0]), y = sy(p[1]); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col; c.pts.forEach(p => { ctx.fillRect(sx(p[0]) - 1.5, sy(p[1]) - 1.5, 3, 3); });
    const p = c.pts[0]; ctx.font = '10px "Noto Sans TC"'; ctx.textAlign = 'left'; ctx.fillText(`${c.L.name}（${c.sd === 'L' ? '左' : '右'} ${c.o.toFixed(1)} m）`, sx(p[0]) + 4, sy(p[1]) - 4 - (k % 3) * 11); });
  ctx.restore();
}
function v126DxfProfile(D, X, Y, a, b, th) {
  v126ProjLines(a, b).forEach(c => { const pts = c.pts.map(p => [X(p[0]), Y(p[1])]); if (pts.length < 2) return; D.poly(pts, 'PROF_BRK', c.sd === 'L' ? 3 : 6, 0, false, 'DASHED'); D.text(pts[0][0] + th * 0.3, pts[0][1] + th * 0.4, th * 0.7, `${c.L.name}(${c.sd === 'L' ? '左' : '右'})`, 'PROF_BRK', c.sd === 'L' ? 3 : 6); });
}

/* ================= N5 橫斷面設計後地形線 ================= */
function v126DrawCross(sec, sx, sy) {
  if (!V126.fin.cross || !sec || !sec.samples || sec.samples.length < 2 || !Number.isFinite(sec.lx)) return;
  const L0 = Math.hypot(sec.lx - sec.cx, sec.ly - sec.cy); if (!(L0 > 1e-6)) return; const nx = (sec.lx - sec.cx) / L0, ny = (sec.ly - sec.cy) / L0, S = sec.samples, o0 = S[0].offset, o1 = S[S.length - 1].offset, n = Math.min(400, Math.max(40, Math.ceil((o1 - o0) / 0.2)));
  ctx.save(); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.6; ctx.setLineDash([7, 3]); ctx.beginPath(); let on = false;
  for (let k = 0; k <= n; k++) { const o = o0 + (o1 - o0) * k / n, x = sec.cx - nx * o, y = sec.cy - ny * o; let z = v126GrZ(x, y); if (z === null) z = secInterp(sec, o, 'desZ'); const gz = secInterp(sec, o, 'groundZ'); if (!Number.isFinite(z) || (Number.isFinite(gz) && Math.abs(z - gz) < 0.01)) { on = false; continue; } const X = sx(o), Y = sy(z); on ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); on = true; }
  ctx.stroke(); ctx.restore();
}

/* ================= DXF（全圖平面） ================= */
function v126Dxf(D) {
  if (typeof V123 !== 'undefined' && V123.pkg) return;
  V126.gr.forEach(G => { if (!G.on) return; const r = v126GrCalc(G); if (!r || r.err) return; const P = r.day; for (let i = 0; i < P.length - 1; i++) D.line(P[i].x, P[i].y, P[i].z, P[i + 1].x, P[i + 1].y, P[i + 1].z, 'GRADING_DAYLIGHT', P[i].k === 'F' ? 3 : 30);
    r.day.forEach((d, i) => D.line(r.plat[i].x, r.plat[i].y, r.plat[i].z, d.x, d.y, d.z, 'GRADING_SLOPE', 8)); if (+G.w > 0) for (let i = 0; i < r.plat.length - 1; i++) D.line(r.plat[i].x, r.plat[i].y, r.plat[i].z, r.plat[i + 1].x, r.plat[i + 1].y, r.plat[i + 1].z, 'GRADING_SLOPE', 8); });
  V126.wd.forEach(W => { for (let i = 0; i < W.pts.length - 1; i++) D.line(W.pts[i].x, W.pts[i].y, W.pts[i].z, W.pts[i + 1].x, W.pts[i + 1].y, W.pts[i + 1].z, 'WATER_DROP', 5); });
}

/* ================= 左側卡片 ================= */
function v126UI() {
  const host = document.getElementById('tab-tin'); if (!host) return;
  let box = document.getElementById('v126card'); if (!box) { box = document.createElement('div'); box.id = 'v126card'; box.className = 'sec-card folded'; const ref = document.getElementById('v123card'); if (ref && ref.parentNode === host) ref.after(box); else host.appendChild(box); }
  const esc = s => (typeof escAttr === 'function' ? escAttr(s) : String(s)), lines = (typeof V123 !== 'undefined' ? V123.brk : []).map((L, i) => ({ L, i })).filter(o => !v123IsBnd(o.L) && o.L.pts.length >= 2);
  const lopt = lines.map(o => `<option value="${o.i}"${o.i === V123.sel ? ' selected' : ''}>${esc(o.L.name)}</option>`).join('');
  const wdRows = V126.wd.map((W, i) => `<div style="display:flex;gap:4px;align-items:flex-start;border-bottom:1px dashed rgba(148,163,184,.2);padding:2px 0;"><span style="color:#38bdf8;white-space:nowrap;">💧${W.id}</span><span style="flex:1;">長 ${W.L.toFixed(1)} m・落差 ${W.dz.toFixed(2)} m・平均坡 ${(W.slope * 100).toFixed(1)}%<br><span style="color:var(--text-muted);font-size:9.5px;">止於${esc(W.why)}${W.hits.length ? `；穿過 ${W.hits.slice(0, 3).map(h => esc(h.name) + (h.sta ? '@' + h.sta : '')).join('、')}${W.hits.length > 3 ? ` 等 ${W.hits.length} 處` : ''}` : ''}</span></span><button class="btn" style="padding:0 4px;" title="刪除" onclick="v126WDDel(${i})">✕</button></div>`).join('');
  const grRows = V126.gr.map((G, i) => { const r = v126GrCalc(G), L = v126GrLine(G); return `<tr><td><input type="checkbox"${G.on ? ' checked' : ''} onchange="v126GrSet(${i},'on',this.checked)"></td><td>${esc(G.name)}</td><td style="font-size:9.5px;">${L ? esc(L.name) : '（線已刪）'}・${G.side === 'L' ? '左' : '右'}・${G.w > 0 ? `平台${G.w}m ${G.pct}%・` : ''}挖1:${G.nc} 填1:${G.nf}</td><td>${r.err ? `<span style="color:#f87171;">${esc(r.err)}</span>` : `挖 ${r.cut.toFixed(1)}<br>填 ${r.fill.toFixed(1)}`}</td><td>${r.err ? '' : r.area.toFixed(0)}</td><td><button class="btn" style="padding:0 4px;" onclick="v126GrSet(${i},'del')">✕</button></td></tr>`; }).join('');
  const wasOpen = V126.open;
  box.className = 'sec-card' + (wasOpen ? '' : ' folded');
  box.innerHTML = `<div class="sec-title" style="cursor:pointer;" onclick="this.parentNode.classList.toggle('folded');V126.open=!this.parentNode.classList.contains('folded');"><span>📐 地形分析</span><span style="font-size:10px;color:var(--text-muted);margin-left:auto;">剖面・水滴・放坡</span></div>
  <div class="sec-body" style="font-size:11px;display:flex;flex-direction:column;gap:6px;">
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;"><button class="btn" id="v126QPBtn" onclick="v126QPTool()" title="平面上點兩點以上，看沿線地面剖面（不存檔）">📈 快速剖面</button><button class="btn" id="v126WDBtn" onclick="v126WDTool()" title="點一處看水往哪裡流">💧 水滴路徑</button></div>
    ${V126.wd.length ? `<div style="font-size:10px;">${wdRows}<div style="text-align:right;"><button class="btn" style="padding:0 6px;" onclick="v126WDDel(-1)">清除全部水滴路徑</button></div></div>` : ''}
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;"><label><input type="checkbox" id="v126Proj"${V126.proj.on ? ' checked' : ''} onchange="V126.proj.on=this.checked;requestRedraw();"> 特徵線投影到縱斷面</label>，距中心線 <input class="input-num" id="v126ProjD" type="number" step="1" min="0" style="width:48px!important;min-width:0!important;flex:0 0 48px;padding:0 3px;" value="${V126.proj.d}" onchange="V126.proj.d=+this.value||0;requestRedraw();"> m 內</div>
    <div><label><input type="checkbox" id="v126Fin"${V126.fin.cross ? ' checked' : ''} onchange="V126.fin.cross=this.checked;requestRedraw();"> 橫斷面畫設計後地形線（青虛線，只畫與原地形不同處，含放坡）</label></div>
    <div style="border-top:1px solid var(--border-color,#334155);padding-top:5px;"><b>依特徵線放坡</b>
      ${lines.length ? `<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:3px;"><select class="input-select" id="v126GL" style="max-width:120px;flex:0 1 120px;">${lopt}</select>
        <select class="input-select" id="v126GS" title="沿線前進方向的左側或右側"><option value="L">左側</option><option value="R">右側</option></select>
        平台 <input class="input-num" id="v126GW" type="number" step="0.1" min="0" value="0" style="width:42px!important;min-width:0!important;flex:0 0 42px;padding:0 3px;">m 橫坡 <input class="input-num" id="v126GP" type="number" step="0.5" value="2" style="width:38px!important;min-width:0!important;flex:0 0 38px;padding:0 3px;">%</div>
        <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:3px;">挖 1:<input class="input-num" id="v126GC" type="number" step="0.1" min="0.01" value="0.5" style="width:42px!important;min-width:0!important;flex:0 0 42px;padding:0 3px;"> 填 1:<input class="input-num" id="v126GF" type="number" step="0.1" min="0.01" value="1.5" style="width:42px!important;min-width:0!important;flex:0 0 42px;padding:0 3px;">
        <button class="btn" id="v126GAdd" onclick="v126GrAdd(+v126GL.value,v126GS.value,v126GW.value,v126GP.value,v126GC.value,v126GF.value)">新增放坡</button></div>` : '<div style="color:var(--text-muted);">先在上方「特徵線」加一條有高程的線。</div>'}
      ${V126.gr.length ? `<table style="width:100%;font-size:10px;margin-top:3px;"><tr><th></th><th>名稱</th><th>條件</th><th>m³</th><th>m²</th><th></th></tr>${grRows}</table>` : ''}
    </div>
  </div>`;
}

/* ================= 滑鼠／鍵盤 ================= */
function v126Down(e) {
  const t = state.activeTool; if ((t !== 'V126_QP' && t !== 'V126_WD') || state.viewMode !== '2D') return;
  const cv = document.getElementById('cadCanvas'); if (e.target !== cv || e.button === 1) return;
  e.stopImmediatePropagation(); e.preventDefault(); const w = v123WorldFromEvent(e);
  if (t === 'V126_WD') { if (e.button === 2) { setTool('PAN'); return; } v126WDAdd(w.x, w.y); return; }
  const Q = V126.qp || (V126.qp = { pts: [], done: false }); if (Q.done) { Q.pts = []; Q.done = false; }
  if (e.button === 2) { v126QPFinish(); return; }
  if (e.detail >= 2) { v126QPFinish(); return; }
  Q.pts.push({ x: w.x, y: w.y }); updateStatus(`快速剖面：已點 ${Q.pts.length} 點${Q.pts.length >= 2 ? '，雙擊、Enter 或右鍵結束' : ''}。`); requestRedraw();
}

/* ================= 掛上 ================= */
try { const _cp6 = collectProject; collectProject = function () { const o = _cp6.apply(this, arguments); try { if (o && o.data) o.data.v126 = { wd: JSON.parse(JSON.stringify(V126.wd)), gr: JSON.parse(JSON.stringify(V126.gr)), proj: Object.assign({}, V126.proj), fin: Object.assign({}, V126.fin), nid: V126.nid }; } catch (e) { } return o; };
  const _ap6 = applyProject; applyProject = function (obj) { try { const Z = obj && obj.data && obj.data.v126; V126.wd = Z && Z.wd ? Z.wd : []; V126.gr = Z && Z.gr ? Z.gr : []; V126.proj = Object.assign({ on: true, d: 10 }, Z && Z.proj); V126.fin = Object.assign({ cross: false }, Z && Z.fin); V126.nid = (Z && Z.nid) || 1; V126.grc = {}; V126.qp = null; V126.qpR = null; const d = document.getElementById('v126QP'); if (d) d.remove(); } catch (e) { } return _ap6.apply(this, arguments); }; } catch (e) { console.error('v126 proj', e); }
window.addEventListener('load', () => {
  try { const _dp6 = dzDrawPlan; dzDrawPlan = function () { const r = _dp6.apply(this, arguments); try { v126DrawPlan(); } catch (e) { console.error('v126 plan', e); } return r; }; } catch (e) { }
  try { const _dd6 = dzDxfPlan; dzDxfPlan = function (D) { const r = _dd6.apply(this, arguments); try { v126Dxf(D); } catch (e) { console.error('v126 dxf', e); } return r; }; } catch (e) { }
  try { const _rp6 = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) { const r = _rp6.apply(this, arguments); try { v126DrawProfile(sx, sy, a, b); } catch (e) { console.error('v126 prof', e); } return r; }; } catch (e) { }
  try { const _rx6 = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) { const r = _rx6.apply(this, arguments); try { v126DxfProfile(D, X, Y, a, b, th); } catch (e) { console.error('v126 dxfprof', e); } return r; }; } catch (e) { }
  try { const _rc6 = rvDrawCross; rvDrawCross = function (sec, sx, sy) { const r = _rc6.apply(this, arguments); try { v126DrawCross(sec, sx, sy); } catch (e) { console.error('v126 cross', e); } return r; }; } catch (e) { }
  try { const _u6 = v123UI; v123UI = function () { const r = _u6.apply(this, arguments); try { v126UI(); } catch (e) { console.error('v126 ui', e); } return r; }; } catch (e) { }
  try { const _pu6 = pushUndoSnapshot; pushUndoSnapshot = function () { const r = _pu6.apply(this, arguments); V126.us.push(JSON.stringify({ wd: V126.wd, gr: V126.gr })); if (V126.us.length > state.undoStack.length) V126.us.splice(0, V126.us.length - state.undoStack.length); return r; };
    const _un6 = undoLastAction; undoLastAction = function () { const s = state.undoStack.length > 0 && V126.us.length ? V126.us.pop() : undefined; if (s !== undefined) { const o = JSON.parse(s); V126.wd = o.wd; V126.gr = o.gr; V126.grc = {}; } const r = _un6.apply(this, arguments); try { v126UI(); } catch (e) { } return r; }; } catch (e) { console.error('v126 undo', e); }
  window.addEventListener('mousedown', v126Down, true);
  window.addEventListener('mousemove', e => { if (state.activeTool !== 'V126_QP' || !V126.qp || V126.qp.done) return; const cv = document.getElementById('cadCanvas'); if (!cv || e.target !== cv) return; V126.mouse = v123WorldFromEvent(e); requestRedraw(); }, true);
  window.addEventListener('dblclick', e => { if (state.activeTool === 'V126_QP' && e.target && e.target.id === 'cadCanvas') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener('contextmenu', e => { if (/^V126_/.test(state.activeTool) && e.target && e.target.id === 'cadCanvas') e.preventDefault(); }, true);
  window.addEventListener('keydown', e => { const t = state.activeTool; if (t === 'V126_QP') { if (e.key === 'Enter') { e.preventDefault(); v126QPFinish(); } else if (e.key === 'Escape') { V126.qp = null; setTool('PAN'); requestRedraw(); } } else if (t === 'V126_WD' && e.key === 'Escape') setTool('PAN'); }, true);
});
