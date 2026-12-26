/* ============================================================================
   v13.7（2026-12-26）整合：177 壩下游附屬構造沿中心線轉彎＋護坦材料＋末端巨石；
   178 第 1 組（X3 表頭避讓、X1 橫斷面資料區帶、X5 洪水位選重現期、L2 游標樁號偏距、P1 縱斷左右岸頂線）＋L1 緩和曲線
   localStorage dizhu.v137bend='0' 關閉沿中心線轉彎（回到 v13.6 直線延伸）
   ============================================================================ */
var V137 = { bend: true, band: true, bandCF: false, pfBank: { L: true, R: true }, kf: new Map() };
try { V137.bend = localStorage.getItem('dizhu.v137bend') !== '0'; const o = JSON.parse(localStorage.getItem('dizhu.v137') || '{}'); if (o.band === false) V137.band = false; if (o.bandCF) V137.bandCF = true; } catch (e) { }
function v137Save() { try { localStorage.setItem('dizhu.v137', JSON.stringify({ band: V137.band, bandCF: V137.bandCF })); } catch (e) { } }

/* ======================= 177：附屬構造沿中心線 ======================= */
// 中心線上任意樁號的點與法向（超出起訖者沿端點切線外推）
function v137PN(s) {
  const al = state.alignment; if (!al || !al.segments || !al.segments.length) return null;
  const a = al.startSta, b = al.endSta, c = Math.max(a, Math.min(b, s)), g = getPointAndNormalAtStation(c); if (!g) return null;
  if (Math.abs(c - s) < 1e-9) return g;
  const d = s - c; return Object.assign({}, g, { x: g.x + g.tx * d, y: g.y + g.ty * d });
}
// 轉彎起點 u：壩下游趾（護坦起點）；之前（壩體、側牆接壩段）維持直線
function v137BendU0(st) {
  if (!V137.bend || !st || (st.type || 'dam') !== 'dam' || !st.a) return Infinity;
  const g = st._g || null, A = g && g.acc; if (!A || !A.any) return Infinity;
  return A.toe;
}
{ const _w = stWorld; stWorld = function (st, u, x) {
    const u0 = (u > 0) ? v137BendU0(st) : Infinity; if (!(u > u0 + 1e-9)) return _w(st, u, x);
    const P0 = _w(st, u0, 0), g0 = v137PN(st.sta + st.dir * u0), g = v137PN(st.sta + st.dir * u); if (!P0 || !g0 || !g) return _w(st, u, x);
    const o = st.dir * (x + (st.p.off || 0)), dx = P0[0] - g0.x, dy = P0[1] - g0.y;
    return [g.x - g.nx * o + dx, g.y - g.ny * o + dy];
  }; }
// 沿流向單位長在世界座標的實長比（彎道內岸 <1、外岸 >1；直線＝1）
function v137Kf(st, u, x) {   // 有號：沿流向前進為正；彎道內側超過圓心（摺疊）者取 0
  const u0 = v137BendU0(st); if (!(u > u0 + 0.05)) return 1;
  const h = 0.25, ua = Math.max(u0, u - h), a = stWorld(st, ua, x), b = stWorld(st, u + h, x), g = v137PN(st.sta + st.dir * u); if (!a || !b || !g) return 1;
  return Math.max(0, ((b[0] - a[0]) * g.tx + (b[1] - a[1]) * g.ty) * st.dir / (u + h - ua));
}
function v137Ratio(st, a, b, wf, xa, xb) {   // ∫∫Kf dx du ／ ∫∫dx du；橫向 Simpson（xa、xb＝兩緣 x）
  let s1 = 0, s0 = 0; const du = 0.25; for (let u = a + du / 2; u < b; u += du) { const w = wf(u); if (!(w > 0)) continue; const x0 = xa(u), x1 = xb(u); s0 += w; s1 += w * (v137Kf(st, u, x0) + 4 * v137Kf(st, u, (x0 + x1) / 2) + v137Kf(st, u, x1)) / 6; }
  return s0 > 0 ? s1 / s0 : 1;
}

/* ---- 護坦材料（混凝土／拋石／乾砌石）＋末端一排巨石 ---- */
const V137_MAT = ['混凝土', '拋石', '乾砌石'];
ST_A.push(['apron', 'mat', '護坦材料（0 混凝土、1 拋石、2 乾砌石）', 0, '', -1, null, 1], ['apron', 'bn', '末端一排巨石（0 無、1 有）', 0, '', -1, null, 1], ['apron', 'bD', '末端巨石粒徑', 1.0, 'm', 0]);
ST_A.slice(-3).forEach(q => { ST_INFO['a.' + q[0] + '.' + q[1]] = { n: ST_AG[q[0]] + q[2].replace(/（.*$/, ''), u: q[4] }; });
const V137_AK = ['mat', 'bn', 'bD'];
function v137ApMat(st) { const m = st && st.a && st.a.apron ? Math.round(+st.a.apron.mat || 0) : 0; return m >= 1 && m <= 2 ? m : 0; }
function v137Boulders(st, R) {   // 末端巨石：沿護坦末端全寬一排
  const ap = st.a.apron; if (!R.apron || !(+ap.bn > 0)) return null;
  const D = Math.max(0.3, +ap.bD || 1), W = R.xbk(R.apron.u1, -1) + R.xbk(R.apron.u1, 1), n = Math.max(1, Math.ceil(W / D - 1e-6)), sp = W / n, xs = [];
  for (let i = 0; i < n; i++) xs.push(-R.xbk(R.apron.u1, -1) + sp * (i + 0.5));
  return { D, W, n, xs, uc: R.apron.u1 + D / 2, zc: R.zAp };
}
{ const _a = stAcc; stAcc = function (st, g) {
    const R = _a(st, g), m = v137ApMat(st);
    if (R.apron) { R.apron.mat = m; if (m) { R.apron.cut = null; R.apron.tooth = null; } R.bould = v137Boulders(st, R); if (R.bould) R.uMax = Math.max(R.uMax, R.bould.uc + R.bould.D / 2); }
    return R; }; }
{ const _l = stAccLines; stAccLines = function (st, g) {
    _l(st, g); const R = g.acc; if (!R || !R.apron) return;
    const pl = g.lines.plan, se = g.lines.sect, a = R.apron, t = ['a.apron.mat'], P = (p, k, tg) => ({ p, t: tg || t, k, g: 'apron' });
    const circ = (u, x, r, n) => { const o = []; for (let i = 0; i <= n; i++) { const th = i / n * Math.PI * 2; o.push([u + r * Math.cos(th), x + r * Math.sin(th)]); } return o; };
    if (a.mat === 1) {   // 拋石：圓塊交錯
      const sp = 0.9; let row = 0;
      for (let u = a.u0 + sp / 2; u < a.u1 - 0.2; u += sp * 0.87, row++) { const xl = -R.bh(u, -1) + 0.3, xr = R.bh(u, 1) - 0.3; for (let x = xl + (row % 2 ? sp / 2 : 0); x <= xr; x += sp) pl.push(P(circ(u, x, 0.28, 8), 'hid')); }
    } else if (a.mat === 2) {   // 乾砌石：錯縫方塊
      const bu = 0.5, bx = 0.7; let row = 0;
      for (let u = a.u0 + 0.05; u + bu < a.u1; u += bu + 0.08, row++) { const xl = -R.bh(u, -1) + 0.1, xr = R.bh(u, 1) - 0.1; for (let x = xl + (row % 2 ? bx / 2 : 0); x + bx <= xr; x += bx + 0.08) { const q = [[u, x], [u + bu, x], [u + bu, x + bx], [u, x + bx], [u, x]]; pl.push(P(q, 'hid')); } }
    }
    const B = R.bould; if (B) { const tb = ['a.apron.bn', 'a.apron.bD']; B.xs.forEach(x => pl.push(P(circ(B.uc, x, B.D / 2 * 0.95, 14), 'top', tb))); se.push(P(circ(B.uc, B.zc, B.D / 2, 16).map(([u, z]) => [u, z]), 'main', tb)); }
  }; }
{ const _q = stAccQty; stAccQty = function (st, g) {
    const O = _q(st, g), R = g.acc; if (!R) return O;
    const m = R.apron ? R.apron.mat : 0, mn = V137_MAT[m];
    // 彎道修正（沿中心線弧長；內外岸長度不同）
    const u0 = v137BendU0(st), bendOn = Number.isFinite(u0) && R.apron && (R.apron.u1 > u0 + 0.05);
    let rA = 1, rW = { '-1': 1, '1': 1 };
    if (bendOn) {
      const a = R.apron; rA = v137Ratio(st, a.u0, a.u1, u => R.xbk(u, -1) + R.xbk(u, 1), u => -R.xbk(u, -1), u => R.xbk(u, 1));
      R.walls.forEach(w => { rW[w.sd] = v137Ratio(st, w.uS, w.u1, u => (stWallSec(R, w, u) ? 1 : 0), u => w.sd * w.xin(u, R.zAp), u => w.sd * w.xback(u, R.zAp)); });
    }
    const bend = (Math.abs(rA - 1) > 1e-4 || Math.abs(rW['-1'] - 1) > 1e-4 || Math.abs(rW['1'] - 1) > 1e-4);
    O.rows.forEach(r => {
      if (r.g === 'apron' && bend && Math.abs(rA - 1) > 5e-5 && (r.u === 'm³' || r.u === 'm²')) { r.v *= rA; r.fx += `；沿中心線彎道修正 ×${rA.toFixed(4)}`; }
      if (r.g === 'wall' && bend && /混凝土/.test(r.it) && (Math.abs(rW['-1'] - 1) > 5e-5 || Math.abs(rW['1'] - 1) > 5e-5)) { const m2 = r.fx.match(/左 ([\d.]+)、右 ([\d.]+)/); if (m2) { const L0 = +m2[1], R0 = +m2[2], L = L0 * rW['-1'], Rr = R0 * rW['1']; r.v *= (L0 + R0 > 0 ? (L + Rr) / (L0 + R0) : 1); r.fx += `；沿中心線彎道修正：左 ×${rW['-1'].toFixed(4)}＝${stf(L)}、右 ×${rW['1'].toFixed(4)}＝${stf(Rr)}（內外岸長度不同）`; } }
      else if (r.g === 'wall' && bend && r.u === 'm²' && Math.abs((rW['-1'] + rW['1']) / 2 - 1) > 5e-5) { const k = (rW['-1'] + rW['1']) / 2; r.v *= k; r.fx += `；彎道修正 ×${k.toFixed(4)}`; }
    });
    if (m && R.apron) {
      const nm = R.apron.water ? '水墊（底板）' : '護坦', ci = O.rows.findIndex(r => r.g === 'apron' && /混凝土$/.test(r.it)), fi = O.rows.findIndex(r => r.g === 'apron' && /模板$/.test(r.it));
      if (ci >= 0) { const r = O.rows[ci]; O.V -= r.v; r.it = `附屬：${nm}${mn}`; r.fx = r.fx.replace(/，厚/, `，${mn}層厚`) + `（${mn}，無截水牆、無模板）`; }
      if (fi >= 0) O.rows.splice(fi, 1);
    }
    const B = R.bould; if (B) { const v1 = Math.PI * B.D * B.D * B.D / 6; O.rows.push({ g: 'apron', it: `附屬：${R.apron.water ? '水墊' : '護坦'}末端巨石（φ${stf(B.D)} m）`, u: '塊', v: B.n, fx: `末端全寬 ${stf(B.W)} ÷ 粒徑 ${stf(B.D)} → ${B.n} 塊（取整）；每塊約 ${stf(v1, 3)} m³，計 ${stf(v1 * B.n)} m³` }); }
    return O; }; }
// 護坦卡片：材料下拉＋末端巨石
{ const _h = stAccGroupHTML; stAccGroupHTML = function (sel, k) {
    const keep = ST_A.slice(); for (let i = ST_A.length - 1; i >= 0; i--) if (ST_A[i][0] === 'apron' && V137_AK.includes(ST_A[i][1])) ST_A.splice(i, 1);
    let h; try { h = _h(sel, k); } finally { ST_A.length = 0; keep.forEach(q => ST_A.push(q)); }
    if (k !== 'apron' || !sel || !sel.a || !sel.a.apron) return h;
    const ap = sel.a.apron, m = v137ApMat(sel), on = +ap.bn > 0;
    return h + `<div class="v137-ap" style="display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin-top:6px;font-size:12px;">
      <span title="拋石、乾砌石：不設截水牆、不計模板，數量改列拋石／乾砌石 m³">護坦材料</span><select id="v137ApMat" class="input-select" onchange="v137ApSet('mat',+this.value)">${V137_MAT.map((t, i) => `<option value="${i}"${i === m ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <span title="護坦末端沿全寬排一列巨石（塊數取整）">末端巨石</span><span><label class="chk-item" style="display:inline-flex;gap:4px;"><input type="checkbox" id="v137ApBn"${on ? ' checked' : ''} onchange="v137ApSet('bn',this.checked?1:0)"> 一排</label>
      粒徑 <input id="v137ApBD" type="number" class="input-num" style="width:58px" step="0.1" min="0.3" value="${+ap.bD || 1}" onchange="v137ApSet('bD',+this.value)"${on ? '' : ' disabled'}> m</span></div>`;
  }; }
function v137ApSet(k, v) {
  const st = state.structs[state.structSel]; if (!st || !st.a || !st.a.apron) return;
  if (k === 'bD' && !(v >= 0.3)) { updateStatus('⚠ 巨石粒徑需 ≥ 0.3 m'); ST_SIG = ''; stRenderUI(); return; }
  pushUndoSnapshot(); st.a.apron[k] = v; st._it = 0; st._boost = 0; ST_SIG = ''; rebuildAlignmentAndSections();
  updateStatus(`🏗 ${stAccName(st, 'apron')}：${k === 'mat' ? '材料改為' + V137_MAT[v] : k === 'bn' ? (v ? '加入末端一排巨石' : '取消末端巨石') : '巨石粒徑 ' + v + ' m'}`);
}

/* ======================= 178 X3：橫斷面表頭避讓 ======================= */
function v137Hdr(sec, bw, isLarge, ppm) {
  const fL = isLarge ? 'bold 13px "JetBrains Mono"' : 'bold 11px "JetBrains Mono"', fI = isLarge ? '12px "JetBrains Mono"' : '10px "JetBrains Mono"';
  const W = (t, f) => { const o = ctx.font; ctx.font = f; const w = ctx.measureText(t).width; ctx.font = o; return w; };
  const ex = typeof dzSecCFtxt === 'function' ? dzSecCFtxt(sec, '㎡') : '', info0 = `GL=${sec.groundCenter.toFixed(2)}  DL=${sec.desCenterZ.toFixed(2)}  ${ex}`;
  const avail = bw - 16 - (ppm ? 24 : 18);
  let lbl = `樁號: ${sec.staLabel}`, info = info0, ifont = fI;
  const fits = () => W(lbl, fL) + W(info, ifont) <= avail;
  if (!fits()) lbl = String(sec.staLabel);
  if (!fits()) info = info.replace(/挖填：.*開挖另計/, '開挖另計').replace(/（[^）]*開挖另計）/, '（另計）');
  if (!fits()) info = info.replace(/GL=/, '').replace(/DL=/, '／');
  if (!fits()) lbl = String(sec.staLabel).replace(/\s*[（(].*$/, '');
  if (!fits() && !isLarge) ifont = '9px "JetBrains Mono"';
  if (!fits()) { const room = Math.max(20, avail - W(lbl, fL)); while (info.length > 4 && W(info + '…', ifont) > room) info = info.slice(0, -1); info += '…'; }
  return { lbl, info, ifont, full: lbl !== `樁號: ${sec.staLabel}` || info !== info0 };
}
// 「開挖另計」引線：不壓表頭、不出框、加底色
{ const _x = dzExLeader; dzExLeader = function (sec, sx, sy, dxf, TH) {
    if (dxf || !V137.box) return _x.apply(this, arguments);
    const e = dzExclAt(sec.sta); if (!e) return; const B = V137.box, x0 = sx(0), y0 = sy(sec.desCenterZ), txt = `${e.name}開挖另計`;
    ctx.save(); ctx.font = 'bold 12px "Microsoft JhengHei", sans-serif'; const w = ctx.measureText(txt).width, top = B.y + 24 + 18;
    let y1 = y0 - 46; if (y1 < top) y1 = top; if (y1 > y0 - 14) y1 = Math.min(y0 + 40, B.y + B.h - 8);
    let sg = 1; if (x0 + 34 + w + 10 > B.x + B.w - 4) sg = -1; const x1 = x0 + sg * 34, xe = x1 + sg * (w + 8);
    ctx.strokeStyle = '#fb923c'; ctx.fillStyle = '#fb923c'; ctx.lineWidth = 1.2; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineTo(xe, y1); ctx.stroke(); ctx.beginPath(); ctx.arc(x0, y0, 2.5, 0, Math.PI * 2); ctx.fill();
    const tx = sg > 0 ? x1 + 4 : xe + 4; ctx.fillStyle = 'rgba(11,16,24,0.88)'; ctx.fillRect(tx - 2, y1 - 16, w + 4, 14);
    ctx.fillStyle = '#fb923c'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(txt, tx, y1 - 2); ctx.restore();
  }; }

/* ======================= 178 X1：橫斷面資料區帶 ======================= */
const V137_BAND = [['o', '偏距'], ['g', '地面高'], ['d', '設計高'], ['c', '挖填深']];
function v137BandRows() { return V137.band ? V137_BAND.filter(r => r[0] !== 'c' || V137.bandCF) : []; }
function v137BandPts(S, minOff, maxOff) {   // 折點：中心、設計線坡度轉折、兩端；回傳依優先序
  const n = S.length, C = []; if (n < 2) return C;
  const add = (o, p) => { if (o < minOff - 1e-6 || o > maxOff + 1e-6) return; if (C.some(c => Math.abs(c.o - o) < 0.3)) { const c = C.find(c => Math.abs(c.o - o) < 0.3); c.p = Math.min(c.p, p); return; } C.push({ o, p }); };
  add(0, 0);
  for (let i = 1; i < n - 1; i++) { const a = S[i - 1], b = S[i], c = S[i + 1], d1 = b.offset - a.offset, d2 = c.offset - b.offset; if (d1 < 0.02 || d2 < 0.02) continue; const k1 = (b.desZ - a.desZ) / d1, k2 = (c.desZ - b.desZ) / d2; if (Math.abs(k2 - k1) > 0.05) add(b.offset, 1); }
  add(S[0].offset, 2); add(S[n - 1].offset, 2);
  const iz = (o, k) => { if (o <= S[0].offset) return S[0][k]; if (o >= S[n - 1].offset) return S[n - 1][k]; let i = 0; while (i < n - 2 && o > S[i + 1].offset) i++; const a = S[i], b = S[i + 1]; return a[k] + (b[k] - a[k]) * (o - a.offset) / ((b.offset - a.offset) || 1); };
  C.forEach(c => { c.g = iz(c.o, 'groundZ'); c.d = iz(c.o, 'desZ'); c.c = c.g - c.d; });
  return C.sort((a, b) => a.p - b.p || Math.abs(a.o) - Math.abs(b.o));
}
function v137BandTxt(c, k) { if (k === 'o') return (c.o > 1e-6 ? '+' : '') + (Math.abs(c.o) < 1e-6 ? '0.00' : c.o.toFixed(2)); if (k === 'c') return (c.c >= 0 ? '+' : '') + c.c.toFixed(2); return (k === 'g' ? c.g : c.d).toFixed(2); }
function v137Pick(C, X, wOf, lo, hi) {   // 依優先序挑不重疊的點（X：偏距→座標；wOf：字寬；lo／hi：字不出框）
  const ok = []; C.forEach(c => { const w = wOf(c); let x = X(c.o); if (lo !== undefined) x = Math.max(lo + w / 2 + 1, Math.min(hi - w / 2 - 1, x)); if (ok.every(q => Math.abs(q.x - x) >= (q.w + w) / 2 + 2)) ok.push({ c, x, w }); }); return ok.sort((a, b) => a.x - b.x);
}
const V137_BH = l => (l ? 14 : 10);
{ const _p = crossPads; crossPads = function (isLarge) { const p = _p.apply(this, arguments), n = V137.skip ? 0 : v137BandRows().length; return n ? Object.assign({}, p, { padB: p.padB + n * V137_BH(isLarge) + 6 }) : p; }; }
{ const _r = drawSingleCrossSectionBox_raw; drawSingleCrossSectionBox_raw = function (sec, bx, by, bw, bh, isLarge, isSelected, _idx, ppm) {
    V137.box = { x: bx, y: by, w: bw, h: bh }; V137.skip = false;
    if (!ppm && v137BandRows().length) { V137.skip = true; const p0 = crossPads(isLarge); V137.skip = false; const p1 = crossPads(isLarge); if (bh - p1.padT - p1.padB < 40) V137.skip = true; void p0; }
    let out; try { out = _r.apply(this, arguments); } finally { V137.box = null; }
    try { if (!V137.skip) v137DrawBand(sec, bx, by, bw, bh, isLarge, ppm); } catch (e) { console.error('v137 band', e); } finally { V137.skip = false; }
    return out; }; }
function v137DrawBand(sec, bx, by, bw, bh, isLarge, ppm) {
  const rows = v137BandRows(); if (!rows.length || !sec.samples || sec.samples.length < 2) return;
  const { padL, padR, padT, padB } = crossPads(isLarge), { minOff, maxOff, minZ, maxZ } = crossRange(sec, !!ppm);
  const pw = ppm ? (maxOff - minOff) * ppm : Math.max(40, bw - padL - padR), ph = ppm ? (maxZ - minZ) * ppm : Math.max(30, bh - padT - padB);
  const sx = o => bx + padL + (o - minOff) / ((maxOff - minOff) || 1) * pw, rh = V137_BH(isLarge), y0 = by + padT + ph + (isLarge ? 18 : 14), x0 = bx + 2, x1 = bx + padL + pw;
  const fs = isLarge ? 10.5 : 9; ctx.save(); ctx.font = `${fs}px "JetBrains Mono"`;
  ctx.strokeStyle = '#334155'; ctx.lineWidth = 0.8; ctx.setLineDash([]);
  ctx.beginPath(); for (let i = 0; i <= rows.length; i++) { ctx.moveTo(x0, y0 + i * rh); ctx.lineTo(x1, y0 + i * rh); } ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + rows.length * rh); ctx.moveTo(bx + padL - 2, y0); ctx.lineTo(bx + padL - 2, y0 + rows.length * rh); ctx.moveTo(x1, y0); ctx.lineTo(x1, y0 + rows.length * rh); ctx.stroke();
  ctx.fillStyle = '#93c5fd'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const lf = isLarge ? 10.5 : 8.5; ctx.font = `${lf}px "Noto Sans TC"`;
  rows.forEach((r, i) => ctx.fillText(r[1], x0 + 2, y0 + (i + 0.5) * rh, padL - 6));
  ctx.font = `${fs}px "JetBrains Mono"`;
  const C = v137BandPts(sec.samples, minOff, maxOff), P = v137Pick(C, sx, c => Math.max(...rows.map(r => ctx.measureText(v137BandTxt(c, r[0])).width)), bx + padL, x1);
  ctx.textAlign = 'center';
  P.forEach(({ c, x }) => {
    ctx.strokeStyle = 'rgba(148,163,184,0.45)'; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 + 3); ctx.stroke();
    rows.forEach((r, i) => { ctx.fillStyle = r[0] === 'g' ? '#f1f5f9' : r[0] === 'd' ? '#7db4ff' : r[0] === 'c' ? (c.c >= 0 ? '#ffe600' : '#ff6b88') : '#cbd5e1'; ctx.fillText(v137BandTxt(c, r[0]), x, y0 + (i + 0.5) * rh + 0.5); });
  });
  ctx.restore();
}
// DXF（全圖 DXF 橫斷面，圖面單位 m）
function v137BandDx() { const n = v137BandRows().length; return n ? n * 0.9 + 0.3 : 0; }
function v137DxfBand(D, SS, r, sx, bx, yb, TH) {
  const rows = v137BandRows(); if (!rows.length || SS.length < 2) return; const rh = 0.9, xa = bx + 0.2, xl = bx + 4.8, xe = sx(r.maxOff);
  for (let i = 0; i <= rows.length; i++) D.line(xa, yb + i * rh, 0, xe, yb + i * rh, 0, 'SEC_BAND', 8);
  [xa, xl, xe].forEach(x => D.line(x, yb, 0, x, yb + rows.length * rh, 0, 'SEC_BAND', 8));
  rows.forEach((q, i) => D.text(xa + 0.15, yb + (rows.length - i - 0.5) * rh, TH * 0.8, q[1], 'SEC_BAND', 7, { valign: 'm' }));
  const C = v137BandPts(SS, r.minOff, r.maxOff), P = v137Pick(C, sx, c => Math.max(...rows.map(q => v137BandTxt(c, q[0]).length)) * TH * 0.62, xl, xe);
  P.forEach(({ c, x }) => rows.forEach((q, i) => D.text(x, yb + (rows.length - i - 0.5) * rh, TH * 0.72, v137BandTxt(c, q[0]), 'SEC_BAND', q[0] === 'd' ? 5 : 7, { align: 'c', valign: 'm' })));
}
// 出圖包橫斷面（mm）
const V137_BMM = 3.2;
if (typeof lySecPads === 'function') { const _lp = lySecPads; lySecPads = function (grid) { const p = _lp.apply(this, arguments), n = v137BandRows().length; return n ? Object.assign({}, p, { b: p.b + n * V137_BMM + 1 }) : p; }; }
if (typeof lyDrawSec === 'function') { const _ld = lyDrawSec; lyDrawSec = function (D, pm, sec, d, bx, by, S, grid, EW, pad) {
    const out = _ld.apply(this, arguments);
    try { const rows = v137BandRows(); if (rows.length) {
      const q = 1000 / S, r = d.r, ox = bx + pad.l, oy = by + pad.b, xm = o => ox + (o - r.minOff) * q, SS = secCropSamples(sec, r.minOff, r.maxOff);
      const yT = oy - (grid ? 4 : 1), yB = yT - rows.length * V137_BMM, xa = ox - Math.min(pad.l - 0.5, 10), xb = xm(r.maxOff);
      for (let i = 0; i <= rows.length; i++) pm.L(xa, yT - i * V137_BMM, xb, yT - i * V137_BMM, 'SEC_BAND');
      [xa, xb, ox].forEach(x => pm.L(x, yT, x, yB, 'SEC_BAND'));
      rows.forEach((w, i) => pm.T(xa + 0.4, yT - (i + 0.5) * V137_BMM, 1.8, w[1], { valign: 'm' }, 'SEC_BAND'));
      const C = v137BandPts(SS, r.minOff, r.maxOff), P = v137Pick(C, xm, c => Math.max(...rows.map(w => v137BandTxt(c, w[0]).length)) * 1.8 * 0.62, ox, xb);
      P.forEach(({ c, x }) => { rows.forEach((w, i) => pm.T(x, yT - (i + 0.5) * V137_BMM, 1.8, v137BandTxt(c, w[0]), { align: 'c', valign: 'm' }, 'SEC_BAND')); });
    } } catch (e) { console.error('v137 pkg band', e); }
    return out; }; }

/* ======================= 178 X5：橫斷面洪水位（選重現期） ======================= */
V137.xK = 'all'; try { const k = localStorage.getItem('dizhu.v137xK'); if (k) V137.xK = k; } catch (e) { }
function v137WithXK(fn) { return function () {
    const k = V137.xK; if (k === 'off') return; if (k === 'all' || !state.hyRes) return fn.apply(this, arguments);
    const R = state.hyRes, L0 = hyLay, F0 = hyFbKeys, sc = state.hy.show.cross, kk = String(k);
    state.hy.show.cross = true; hyLay = () => ({ keys: R.runs[kk] ? [kk] : [], i: () => 0, n: 1 }); hyFbKeys = () => [kk];
    try { return fn.apply(this, arguments); } finally { hyLay = L0; hyFbKeys = F0; state.hy.show.cross = sc; } }; }
if (typeof hyDrawCross === 'function') { hyDrawCross = v137WithXK(hyDrawCross); hyDxfCross = v137WithXK(hyDxfCross); }
function v137SetXK(k) {
  V137.xK = k; try { localStorage.setItem('dizhu.v137xK', k); } catch (e) { }
  if (k !== 'off' && (!state.hyRes || state.hyStale) && typeof hyRun === 'function') { try { hyRun(); } catch (e) { console.error(e); } if (!state.hyRes) updateStatus('⚠ 洪水位需先在「水力」輸入設計流量 Q 後計算。'); }
  if (k !== 'off' && state.hy && state.hy.show) state.hy.show.cross = true;
  v137XKUI(); requestRedraw();
  if (state.hyRes && k !== 'off') updateStatus(`🌊 橫斷面洪水位：${k === 'all' ? '依水力卡勾選的重現期' : hyNm(k)}${k !== 'all' ? '（含出水高）' : ''}`);
}

/* ---- 橫斷面工具列：區帶、挖填深、洪水位 ---- */
function v137XKUI() {
  const bar = document.getElementById('crossFloatingBar'); if (!bar) return;
  let w = document.getElementById('v137XBar'); if (!w) { w = document.createElement('span'); w.id = 'v137XBar'; w.style.cssText = 'display:inline-flex;gap:8px;align-items:center;font-size:12px;color:#cbd5e1;'; bar.appendChild(w); }
  const K = typeof hyKeys === 'function' ? hyKeys() : [];
  w.innerHTML = `<label class="chk-item" style="display:inline-flex;gap:3px;align-items:center;" title="橫斷面下方加資料區帶：偏距、地面高、設計高（單樁、矩陣、DXF、出圖包同步）"><input type="checkbox" id="v137Band"${V137.band ? ' checked' : ''} onchange="V137.band=this.checked;v137Save();rebuildAlignmentAndSections();"> 區帶</label>` +
    `<label class="chk-item" style="display:inline-flex;gap:3px;align-items:center;" title="區帶加一列挖填深（地面高－設計高，＋挖／－填）"><input type="checkbox" id="v137BandCF"${V137.bandCF ? ' checked' : ''}${V137.band ? '' : ' disabled'} onchange="V137.bandCF=this.checked;v137Save();rebuildAlignmentAndSections();"> 挖填深</label>` +
    `<label style="display:inline-flex;gap:3px;align-items:center;" title="橫斷面畫計畫洪水位線與出水高（取水面線該樁值；未計算時自動計算）">洪水位 <select id="v137XK" class="input-select" style="width:auto;" onchange="v137SetXK(this.value)">` +
    [['off', '不顯示'], ...K.map(k => [String(k), hyNm(k)]), ['all', '全部（依水力卡）']].map(([v, t]) => `<option value="${v}"${String(V137.xK) === v ? ' selected' : ''}>${t}</option>`).join('') + `</select></label>`;
}

/* ======================= 178 L2：平面游標樁號／偏距 ======================= */
(function () {
  const z = document.getElementById('mouseZ'); if (!z || document.getElementById('v137Sta')) return;
  const sp = document.createElement('span'); sp.title = '游標到中心線的垂足樁號與偏距（面向里程增加方向：左／右）'; sp.innerHTML = '樁號: <b id="v137Sta" style="color:#a7f3d0;display:inline-block;min-width:150px;">--</b>';
  z.parentNode.parentNode.appendChild(sp);
})();
document.addEventListener('mousemove', () => {
  const el = document.getElementById('v137Sta'); if (!el) return;
  if (state.viewMode !== '2D' || !state.mouseWorld || typeof v126Proj !== 'function') { if (el.textContent !== '--') el.textContent = '--'; return; }
  const W = state.mouseWorld; if (V137.lmw && V137.lmw.x === W.x && V137.lmw.y === W.y) return; V137.lmw = { x: W.x, y: W.y };
  let p = null; try { p = v126Proj(W.x, W.y, 200); } catch (e) { }
  el.textContent = p && !p.end && p.d <= 200 ? `${formatStation(p.s)} ${p.o < 0 ? '左' : '右'}${Math.abs(p.o).toFixed(2)}` : '--';
});

/* ======================= 178 P1：縱斷面左右岸頂線 ======================= */
try { const o = JSON.parse(localStorage.getItem('dizhu.v137pf') || '{}'); if (o.L === false) V137.pfBank.L = false; if (o.R === false) V137.pfBank.R = false; } catch (e) { }
function v137BankPts(sd, a, b) {   // 有護岸取護岸頂，否則取左右側高擷取距離處地面
  const P = state.pf || {}, off = sd === 'L' ? -(P.offL || 6) : (P.offR || 6), out = [], seen = new Set();
  (state.sections || []).forEach(sec => {
    const s = sec.sta; if (s < a - 1e-6 || s > b + 1e-6 || !sec.samples || sec.samples.length < 2) return; const key = s.toFixed(2); if (seen.has(key)) return; seen.add(key);
    let z = NaN, src = 'g'; const rv = typeof rvActive === 'function' ? rvActive(sd, s) : null;
    if (rv) { try { const R = rvAt(rv, s, 7), zd = (typeof v133Zc === 'function' ? v133Zc(R, getDesignZ(s)) : getDesignZ(s)); z = zd + R.H; src = 'r'; } catch (e) { } }
    if (!Number.isFinite(z)) z = secInterp(sec, off, 'groundZ');
    if (Number.isFinite(z)) out.push([s, z, src]);
  });
  return out.sort((p, q) => p[0] - q[0]);
}
const V137_BK = { L: { c: '#4ade80', n: '左岸頂', aci: 3 }, R: { c: '#f472b6', n: '右岸頂', aci: 6 } };
{ const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) { const r = _pp.apply(this, arguments);
    try { ['L', 'R'].forEach((sd, k) => { if (!V137.pfBank[sd]) return; const P = v137BankPts(sd, a, b); if (P.length < 2) return; const B = V137_BK[sd];
      ctx.save(); ctx.strokeStyle = B.c; ctx.lineWidth = 1.3; ctx.setLineDash([10, 3, 2, 3]); ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1]))); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '10.5px "Noto Sans TC"'; ctx.fillStyle = B.c; ctx.textAlign = 'right'; const q = P[P.length - 1]; ctx.fillText(B.n, sx(q[0]) - 4, sy(q[1]) - 5 - k * 12); ctx.restore(); }); } catch (e) { console.error('v137 bank', e); }
    return r; }; }
{ const _xp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) { const r = _xp.apply(this, arguments);
    try { ['L', 'R'].forEach((sd, k) => { if (!V137.pfBank[sd]) return; const P = v137BankPts(sd, a, b); if (P.length < 2) return; const B = V137_BK[sd], pts = P.map(p => [X(p[0]), Y(p[1])]);
      D.poly(pts, 'PROF_BANK', B.aci, 0, false, 'DASHDOT'); const q = pts[pts.length - 1]; D.text(q[0] - th * 0.3, q[1] + th * (0.3 + k * 1.1), th * 0.8, B.n, 'PROF_BANK', B.aci, { align: 'r' }); }); } catch (e) { console.error('v137 bank dxf', e); }
    return r; }; }
(function () {
  const a = document.getElementById('pfRvBR'); if (!a || document.getElementById('v137PfBL')) return; const box = a.closest('div');
  [['L', '左岸頂線（無護岸段取左側高處地面）'], ['R', '右岸頂線（無護岸段取右側高處地面）']].forEach(([sd, t]) => { const l = document.createElement('label'); l.className = 'chk-item'; l.title = '縱斷面畫岸頂線：有護岸取護岸頂，沒有護岸取「左／右側高」擷取距離處的地面高（DXF 同步）'; l.innerHTML = `<input type="checkbox" id="v137PfB${sd}"${V137.pfBank[sd] ? ' checked' : ''} onchange="V137.pfBank['${sd}']=this.checked;try{localStorage.setItem('dizhu.v137pf',JSON.stringify(V137.pfBank))}catch(e){};requestRedraw();"> ${t}`; box.appendChild(l); });
})();

/* ======================= 178 L1：緩和曲線（回旋曲線 A 值） ======================= */
// IP 節點 A>0 且 R>0：TS—(回旋 Ls＝A²/R)—SC—(圓曲線)—CS—(回旋)—ST；回旋段以 0.5 m 小圓弧（曲率取段中值）組成，各圖、DXF、偏移皆沿用圓弧處理
function v137SpiralXY(A, Ls) {   // 回旋起點局部座標（x 沿切線、y 向曲線內側）之 SC 點與段資料
  const N = Math.max(4, Math.ceil(Ls / 0.5)), ds = Ls / N; let x = 0, y = 0, h = 0; const P = [];
  for (let i = 0; i < N; i++) { const k = (i + 0.5) * ds / (A * A), r = 1 / k, dh = ds * k; const cx = x - Math.sin(h) * r, cy = y + Math.cos(h) * r; P.push({ ds, r, h0: h }); h += dh; x = cx + Math.sin(h) * r; y = cy - Math.cos(h) * r; }
  return { x, y, h, P, N, ds };
}
{ const _ch = computeHorizontalAlignment; computeHorizontalAlignment = function () {
    const out = _ch.apply(this, arguments);
    try { if ((state.axisNodes || []).some((n, i, a) => i > 0 && i < a.length - 1 && +n.A > 0 && +n.r > 0)) { v137BuildSpiral(); renderIPSidebarTable(); } } catch (e) { console.error('v137 spiral', e); }
    return out; }; }
function v137BuildSpiral() {
  const nodes = state.axisNodes, al = state.alignment, L = al.ipList, n = L.length, startSta = al.startSta; if (n < 3) return;
  for (let i = 1; i < n - 1; i++) {
    const ip = L[i], A = +nodes[i].A || 0, R = ip.r; ip.spiral = false; ip.A = A; if (!(A > 0 && R > 0.05 && ip.deflRad > 1e-4)) continue;
    const Ls = A * A / R, ths = Ls / (2 * R), D = ip.deflRad;
    if (2 * ths >= D - 1e-6) { ip.spConflict = true; ip.conflict = true; continue; }   // 回旋過長（Δ < 2θs）→ 只畫圓曲線並標衝突
    const S = v137SpiralXY(A, Ls), p = S.y - R * (1 - Math.cos(ths)), k = S.x - R * Math.sin(ths), Ts = (R + p) * Math.tan(D / 2) + k, Lc = R * (D - 2 * ths);
    const pP = L[i - 1], pN = L[i + 1], u1 = [(ip.x - pP.x), (ip.y - pP.y)], u2 = [(pN.x - ip.x), (pN.y - ip.y)], l1 = Math.hypot(...u1) || 1e-9, l2 = Math.hypot(...u2) || 1e-9;
    u1[0] /= l1; u1[1] /= l1; u2[0] /= l2; u2[1] /= l2;
    Object.assign(ip, { spiral: true, Ls, ths, p, k, Lc, tl: Ts, cl: 2 * Ls + Lc, sl: (R + p) / Math.cos(D / 2) - R, ccw: ip.turnDir === 'L', u1, u2, sp: S,
      bcPt: { x: ip.x - u1[0] * Ts, y: ip.y - u1[1] * Ts }, ecPt: { x: ip.x + u2[0] * Ts, y: ip.y + u2[1] * Ts } });
  }
  // 重建段落（直線＋回旋小弧＋圓弧）
  const segs = []; let cum = startSta; L.forEach(ip => { ip.conflict = !!ip.spConflict || false; });
  const arcSeg = (x, y, h, r, len, ccw, ipIndex, tag) => {   // 由起點、切線方位 h（rad）建圓弧段，回傳終點與新方位
    const sg = ccw ? 1 : -1, cx = x - sg * Math.sin(h) * r, cy = y + sg * Math.cos(h) * r, sa = Math.atan2(y - cy, x - cx);
    segs.push({ type: 'ARC', ipIndex, startSta: cum, endSta: cum + len, len, cx, cy, r, startAngle: sa, deflRad: len / r, ccw, spiral: tag });
    cum += len; const ea = sa + sg * len / r; return { x: cx + Math.cos(ea) * r, y: cy + Math.sin(ea) * r, h: h + sg * len / r, cx, cy, sa };
  };
  for (let i = 0; i < n - 1; i++) {
    const c = L[i], nx = L[i + 1], dist = c.distToNext;
    if (c.tl + nx.tl > dist + 1e-3) { c.conflict = true; nx.conflict = true; }
    const ls = i === 0 ? { x: c.x, y: c.y } : c.ecPt, le = (i + 1 === n - 1) ? { x: nx.x, y: nx.y } : nx.bcPt;
    const dux = dist > 1e-9 ? (nx.x - c.x) / dist : 0, duy = dist > 1e-9 ? (nx.y - c.y) / dist : 0, sl = (le.x - ls.x) * dux + (le.y - ls.y) * duy;
    if (sl < -1e-3) { c.conflict = true; nx.conflict = true; }
    if (sl > 1e-5) { segs.push({ type: 'LINE', startSta: cum, endSta: cum + sl, len: sl, x1: ls.x, y1: ls.y, x2: le.x, y2: le.y }); cum += sl; }
    if (i + 1 < n - 1) {
      const ip = nx; ip.bcSta = cum; ip.ipSta = cum + ip.tl;
      if (ip.spiral) {
        const sg = ip.ccw ? 1 : -1; let q = { x: ip.bcPt.x, y: ip.bcPt.y, h: Math.atan2(ip.u1[1], ip.u1[0]) };
        ip.sp.P.forEach(o => { q = arcSeg(q.x, q.y, q.h, o.r, o.ds, ip.ccw, i + 1, 'in'); });
        ip.scSta = cum; ip.scPt = { x: q.x, y: q.y };
        if (ip.Lc > 1e-6) { const a = arcSeg(q.x, q.y, q.h, ip.r, ip.Lc, ip.ccw, i + 1, ''); ip.centerPt = { x: a.cx, y: a.cy }; ip.startAngle = a.sa; ip.endAngle = a.sa + sg * ip.Lc / ip.r; q = a; }
        else { ip.centerPt = { x: q.x - sg * Math.sin(q.h) * ip.r, y: q.y + sg * Math.cos(q.h) * ip.r }; }
        ip.csSta = cum; ip.csPt = { x: q.x, y: q.y };
        for (let j = ip.sp.P.length - 1; j >= 0; j--) { const o = ip.sp.P[j]; q = arcSeg(q.x, q.y, q.h, o.r, o.ds, ip.ccw, i + 1, 'out'); }
        ip.ecSta = cum; ip.mcSta = ip.bcSta + ip.cl / 2;
        ip.ecPt = { x: q.x, y: q.y };   // 數值積分終點（與解析 ST 差 <1 mm）
      } else if (ip.cl > 1e-5 && ip.centerPt) {
        ip.mcSta = cum + ip.cl / 2; ip.ecSta = cum + ip.cl;
        segs.push({ type: 'ARC', ipIndex: i + 1, startSta: cum, endSta: cum + ip.cl, len: ip.cl, cx: ip.centerPt.x, cy: ip.centerPt.y, r: ip.r, startAngle: ip.startAngle, deflRad: ip.deflRad, ccw: ip.ccw });
        cum += ip.cl;
      } else { ip.mcSta = cum; ip.ecSta = cum; }
    } else { nx.bcSta = cum; nx.mcSta = cum; nx.ecSta = cum; nx.ipSta = cum; }
  }
  state.alignment = Object.assign(al, { segments: segs, totalLength: Math.max(0, cum - startSta), endSta: cum });
  L.forEach(ip => { if (ip.spiral) { const g = getPointAndNormalAtStation(ip.mcSta); if (g) ip.mcPt = { x: g.x, y: g.y }; } });
}
function v137SetA(i, v) {
  const N = state.axisNodes; if (!N[i] || i <= 0 || i >= N.length - 1) return; const a = Math.max(0, parseFloat(v) || 0);
  pushUndoSnapshot(); if (a > 0) N[i].A = a; else delete N[i].A;
  rebuildAlignmentAndSections(); const ip = state.alignment.ipList[i];
  updateStatus(a > 0 ? (ip && ip.spiral ? `🌀 ${ip.label} 緩和曲線 A=${a}：Ls=${ip.Ls.toFixed(2)} m，TS ${formatStation(ip.bcSta)}、SC ${formatStation(ip.scSta)}、CS ${formatStation(ip.csSta)}、ST ${formatStation(ip.ecSta)}` : `⚠ ${ip ? ip.label : 'IP'} A=${a} 無法設置（R=0、偏角太小或回旋過長 Ls＝A²/R 使 Δ<2θs），只畫圓曲線`) : `${ip ? ip.label : 'IP'} 已取消緩和曲線`);
}
// IP 表加 A 欄
function v137IpCols() {
  const L = state.alignment.ipList || [], N = state.axisNodes || [];
  const tip = ip => ip.spiral ? `TS ${formatStation(ip.bcSta)}／SC ${formatStation(ip.scSta)}／CS ${formatStation(ip.csSta)}／ST ${formatStation(ip.ecSta)}，Ls=${ip.Ls.toFixed(2)} m` : '回旋曲線參數 A（m），0＝不設緩和曲線；Ls＝A²/R';
  const cell = (i, w, cls) => { const end = i === 0 || i === L.length - 1, ip = L[i]; if (end) return `<span style="color:var(--text-muted)">-</span>`; return `<input class="${cls}" type="number" min="0" step="5" style="width:${w}px;" value="${+(N[i] && N[i].A) || 0}" title="${escAttr(tip(ip))}" onclick="event.stopPropagation()" onchange="v137SetA(${i},this.value)">`; };
  const sb = document.getElementById('ipTableBody');
  if (sb) { const tb = sb.closest('table'), hr = tb && tb.querySelector('thead tr'); if (hr && !hr.querySelector('.v137A')) { const th = document.createElement('th'); th.className = 'v137A'; th.textContent = 'A'; th.title = '緩和曲線回旋參數 A'; hr.insertBefore(th, hr.children[2] || null); }
    [...sb.children].forEach((tr, i) => { if (tr.querySelector('.v137Acell')) return; const td = document.createElement('td'); td.className = 'v137Acell'; td.innerHTML = cell(i, 52, 'ip-r-input'); tr.insertBefore(td, tr.children[2] || null); if (L[i] && L[i].spiral) { tr.children[7] && (tr.children[7].title = 'TS'); tr.children[9] && (tr.children[9].title = 'ST'); } }); }
  const eb = document.getElementById('ipeBody');
  if (eb && eb.children.length) { const tb = eb.closest('table'), hr = tb && tb.querySelector('thead tr'); if (hr && !hr.querySelector('.v137A')) { const th = document.createElement('th'); th.className = 'v137A'; th.textContent = 'A（回旋）'; hr.insertBefore(th, hr.children[5] || null); }
    [...eb.children].forEach((tr, i) => { if (tr.querySelector('.v137Acell')) return; const td = document.createElement('td'); td.className = 'v137Acell'; td.innerHTML = cell(i, 60, 'vip-in'); tr.insertBefore(td, tr.children[5] || null);
      const ip = L[i]; if (ip && ip.spiral) { const c = tr.children[10], e = tr.children[12]; if (c) c.insertAdjacentHTML('beforeend', `<div style="font-size:9.5px;color:#fbbf24;">TS／SC ${formatStation(ip.scSta)}</div>`); if (e) e.insertAdjacentHTML('beforeend', `<div style="font-size:9.5px;color:#4ade80;">CS ${formatStation(ip.csSta)}／ST</div>`); } }); }
}
{ const _a = renderIPSidebarTable; renderIPSidebarTable = function () { const r = _a.apply(this, arguments); try { v137IpCols(); } catch (e) { console.error('v137 ipcols', e); } return r; }; }
{ const _b = renderIPEditor; renderIPEditor = function () { const r = _b.apply(this, arguments); try { v137IpCols(); } catch (e) { console.error('v137 ipcols', e); } return r; }; }
// 平面：TS／SC／CS／ST 點與標籤
{ const _dp = stDrawPlan; stDrawPlan = function () { const r = _dp.apply(this, arguments);
    try { if (state.viewMode === '2D') (state.alignment.ipList || []).forEach((ip, i) => { if (!ip.spiral) return; ctx.save(); ctx.font = 'bold 10.5px "JetBrains Mono"'; ctx.textAlign = 'left';
        [[ip.bcPt, 'TS'], [ip.scPt, 'SC'], [ip.csPt, 'CS'], [ip.ecPt, 'ST']].forEach(([p, t]) => { if (!p) return; const s = worldToScreen2D(p.x, p.y); ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(s.x, s.y, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(8,12,18,.8)'; const w = ctx.measureText(t + i).width; ctx.fillRect(s.x + 5, s.y - 15, w + 4, 13); ctx.fillStyle = '#fbbf24'; ctx.fillText(t + i, s.x + 7, s.y - 5); });
        ctx.restore(); }); } catch (e) { }
    return r; }; }
// 載入／新開專案後補 UI
{ const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments); try { v137XKUI(); } catch (e) { } return r; }; }
setTimeout(() => { try { v137XKUI(); } catch (e) { } }, 0);
